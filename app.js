'use strict';
const el=id=>document.getElementById(id);
const form=el('inputs');
const num=(v,d=2)=>v.toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=v=>num(100*v)+'%';
const link=(text,url)=>{
 const a=document.createElement('a');a.textContent=text;a.href=url;
 a.target='_blank';a.rel='noopener noreferrer';return a;
};
function table(id,rows){
 const t=el(id);t.replaceChildren();
 for(const row of rows){
  const tr=t.insertRow();
  for(const entry of row){
   const cell=tr.insertCell();
   if(typeof entry==='object')cell.append(entry);else cell.textContent=entry;
  }
 }
}
function draw(){
 const [x,y,z,n]=['q1','q2','q3','n'].map(k=>form.elements[k].valueAsNumber);
 const q=[x,y,z],r=estimate(q,n);
 const winner=r.mape[0]<=r.mape[1]?'A':'B';
 el('winner').textContent='Основной прогноз по модели '+winner+(winner==='A'?' (линейный тренд).':' (математическое ожидание).');
 const wins=r.test.filter(t=>winner==='A'?t.ea<t.eb:t.eb<t.ea).length;
 el('accuracy').textContent='Модель '+winner+' дала меньшую ошибку в '+wins+' из '+r.test.length+' проверок.'+(r.test.every(t=>t.A<t.fact&&t.B<t.fact)?' Обе модели каждый раз занижали индекс.':'');
 const real=q.every((v,i)=>v===source.items[i][0]);
 el('status').textContent=real?'ИСХОДНЫЙ КОНТРАКТ · 2026':'ПОЛЬЗОВАТЕЛЬСКИЙ СЦЕНАРИЙ · 2026';
 el('amount').textContent=num(r.base)+' ₽';
 el('info').textContent='Объём посадок, шт. '+num(x+y+z,0)+' · Прогонов '+num(n,0);
 const bars=el('bars');bars.replaceChildren();
 for(const p of r.forecast.slice(1)){
  const b=document.createElement('b'),value=document.createElement('span');
  b.textContent=p.year+'   ';value.textContent=num(p.point)+' ₽';b.append(value);
  const bar=document.createElement('div');bar.style.width=(r.base?p.point/r.forecast[3].point*100:0)+'%';
  bars.append(b);bars.append(bar);
 }
 table('results',r.forecast.map(p=>[p.year,...[p.b,p.a,p.mean,p.q90].map(v=>num(v))]));
 table('first',r.paths[0].map((p,i)=>[2027+i,2017+p.i,num(source.rates[p.i])+'%',num(p.v)]));
 el('explain').textContent='Для 2030 года как минимум 90% сумм в выбранных прогонах не превышают '+num(r.forecast[3].q90)+' ₽. После сортировки это позиция '+Math.ceil(n*0.9)+' из '+num(n,0)+'.';
 el('a').textContent=pct(r.mape[0]);el('b').textContent=pct(r.mape[1]);
 table('tests',r.test.map(t=>[t.start+'-'+(t.start+t.h),num(t.fact,4),num(t.A,4),num(t.B,4),pct(t.ea),pct(t.eb)]));
}
const contract=estimate(),mu=average(source.rates),c=contract.cross;
const equation=(fit,variable)=>num(fit.a,6)+variable+(fit.b<0?' − ':' + ')+num(Math.abs(fit.b),6);
const courtyardX=contract.limit/1e6;
const courtyardFit=c.a*courtyardX+c.b;
const extendedFit=contract.crossWithLot29;
const discount=source.lots.map(l=>100*(1-l[4]/l[3]));
el('opening').textContent=num(contract.limit)+' ₽';
el('contract').textContent=num(contract.base)+' ₽';
el('quantity').textContent=num(source.items.reduce((s,i)=>s+i[0],0),0)+' шт.';
function defaults(){
 source.items.forEach(([q,,price],i)=>{
  const input=form.elements['q'+(i+1)];
  input.defaultValue=String(q); input.valueAsNumber=q;
  el('label'+(i+1)).textContent='№ '+(i+1)+' · '+num(price)+' ₽';
 });
}
defaults();
el('mu').textContent='Средний годовой темп за десять октябрей составил '+num(mu,3)+'%.';
el('growth').textContent=num(1+mu/100,5);
el('lineA').textContent='Модель A даёт Îᴬ = '+equation(contract.reg,'t')+'. Индекс октября 2026 года равен '+num(contract.index.at(-1),4)+'.';
el('lotsFit').textContent='Для лотов ГБУ «Мосремонт» получаем Ŷ = '+equation(c,'X')+' при R² = '+num(c.r2,4)+'.';
el('checkLot').textContent='В этой серии снижение составило от '+num(Math.min(...discount),1)+' до '+num(Math.max(...discount),1)+'%, в Новокосине '+pct(1-contract.base/contract.limit)+'. Для исходного двора регрессия даёт '+num(courtyardFit)+' млн ₽ при договорной цене '+num(contract.base/1e6)+' млн ₽.';
table('lots',source.lots.map(([n,id,dt,x,y,url])=>[n,link(id,url),dt,num(x),num(y)]));
const lot29Check=extendedFit.a*courtyardX+extendedFit.b;
el('lot29').append(
 'После несостоявшегося конкурса по лоту 29 '+lot29.date+' заключили ',
 link('контракт',lot29.url),
 '. Начальная цена составляла '+num(lot29.initial)+' ₽, цена договора - '+num(lot29.contract)+' ₽. При проверке по 11 лотам оценка для двора меняется с '+num(courtyardFit)+' до '+num(lot29Check)+' млн ₽.'
);
['Извещение','Контракт','Банк России','ЕИС','Процедура по лоту 29'].forEach((label,i)=>el('sources').append(link(label,source.urls[i])));
el('sources').append(link('Контракт по лоту 29',lot29.url));
source.rates.forEach((v,i)=>{const s=document.createElement('span');s.textContent=String(2017+i)+' · '+num(v)+'%';el('rates').append(s)});
form.addEventListener('submit',e=>{e.preventDefault();draw()});
el('reset').addEventListener('click',()=>{HTMLFormElement.prototype.reset.call(form);defaults();draw()});
draw();
