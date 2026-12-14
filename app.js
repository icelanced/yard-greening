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
 table('results',r.forecast.map(p=>[p.year,...[p.point,p.a,p.mean,p.q90].map(v=>num(v))]));
 table('first',r.paths[0].map((p,i)=>[2027+i,2017+p.i,num(source.rates[p.i])+'%',num(p.v)]));
 el('explain').textContent='Для 2030 года как минимум 90% сумм в выбранных прогонах не превышают '+num(r.forecast[3].q90)+' ₽. После сортировки это позиция '+Math.ceil(n*0.9)+' из '+num(n,0)+'.';
 el('a').textContent=pct(r.mape[0]);el('b').textContent=pct(r.mape[1]);
 table('tests',r.test.map(t=>[t.start+'-'+(t.start+t.h),num(t.fact,4),num(t.A,4),num(t.B,4),pct(t.ea),pct(t.eb)]));
}
table('lots',source.lots.map(([n,id,dt,x,y,url])=>[n,link(id,url),dt,num(x),num(y)]));
['Извещение','Контракт','Банк России','ЕИС','Лот 29 без контракта'].forEach((label,i)=>el('sources').append(link(label,source.urls[i])));
source.rates.forEach((v,i)=>{const s=document.createElement('span');s.textContent=String(2017+i)+' · '+num(v)+'%';el('rates').append(s)});
form.addEventListener('submit',e=>{e.preventDefault();draw()});
el('reset').addEventListener('click',()=>{HTMLFormElement.prototype.reset.call(form);draw()});
draw();
