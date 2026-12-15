'use strict';
const source={"items":[[3802,6560.02,3280.01,12470598.02],[265,6575.8,3287.9,871293.5],[1,6585.77,3292.88,3292.88]],"base":13345184.4,"limit":26690368.81,"urls":["https://gosanalitika.ru/zakupki/uslugi-vysazhivanie-zelenyh-0373200006226001416/","https://gosanalitika.ru/zakupki/kontrakt-vysazhivanie-zelenyh-2771978879226000536/","https://www.cbr.ru/hd_base/infl/?UniDbQuery.From=01.01.2016&UniDbQuery.Posted=True","https://zakupki.gov.ru/epz/contract/contractCard/common-info.html?reestrNumber=2771978879226000536","https://gosanalitika.ru/zakupki/postavki-meropriyatiy-0373500002826000017/"],"rates":[2.7,3.5,3.8,4,8.13,12.63,6.69,8.54,7.71,6.87],"lots":[[20,"2770744792826000030","23.10.2026",29967058.24,29068046.49,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000030/"],[21,"2770744792826000031","23.10.2026",22105631.39,21442462.45,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000031/"],[22,"2770744792826000033","26.10.2026",21495595.29,20420815.52,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000033/"],[23,"2770744792826000032","23.10.2026",28799305.04,27935325.89,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000032/"],[24,"2770744792826000028","20.10.2026",28562065.44,27133962.16,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000028/"],[25,"2770744792826000029","23.10.2026",26859877.92,26054081.58,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000029/"],[26,"2770744792826000035","26.10.2026",23732536.84,21359283.16,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000035/"],[27,"2770744792826000036","26.10.2026",20838732.07,18754858.86,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000036/"],[28,"2770744792826000040","27.10.2026",29772383.8,28283764.61,"https://gosanalitika.ru/zakupki/postavki-meropriyatiy-0373500002826000016/"],[30,"2770744792826000034","26.10.2026",29774314.78,28285599,"https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000034/"]]};
const lot29={
 date:'27.10.2026',
 initial:29241269.56,
 contract:27779206.00,
 url:'https://gosanalitika.ru/zakupki/kontrakt-meropriyatiy-2770744792826000039/'
};
const average=v=>v.reduce((x,y)=>x+y,0)/v.length;
function fit(points){
 const n=points.length;
 const x=average(points.map(([u])=>u)),y=average(points.map(([,v])=>v));
 let sumXX=0,sumXY=0,sumYY=0;
 for(const [u,v] of points){
  sumXX+=u*u;
  sumXY+=u*v;
  sumYY+=v*v;
 }
 const varianceX=sumXX/n-x*x,varianceY=sumYY/n-y*y;
 const moment=sumXY/n-x*y;
 const a=moment/varianceX,b=y-a*x,r=moment/(Math.sqrt(varianceX)*Math.sqrt(varianceY));
 return {a,b,r,r2:r*r};
}
function estimate(q=source.items.map(r=>r[0]),n=1000){
 if(q.length!==3||!q.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000)||!Number.isInteger(n)||n<1||n>1000)throw new Error('Проверьте параметры расчёта');
 const amt=k=>q.reduce((s,v,i)=>s+v*Math.round(100*source.items[i][k]),0)/100;
 const base=amt(2),limit=amt(1),rates=source.rates.map(v=>v/100),index=[100];
 for(const r of rates)index.push(index.at(-1)*(1+r));
 const trend=i=>fit(index.slice(0,i+1).map((v,x)=>[x,v]));
 const lotPoints=source.lots.map(([,,,initial,price])=>[initial/1e6,price/1e6]);
 const cross=fit(lotPoints),reg=trend(10);
 const crossWithLot29=fit([...lotPoints,[lot29.initial/1e6,lot29.contract/1e6]]);
 const test=[];
 for(let i=5;i<=8;i++)for(let h=2;h<=4&&i+h<=rates.length;h++){
  const {a,b}=trend(i),mu=average(rates.slice(0,i)),fact=index[i+h],A=a*(i+h)+b,B=index[i]*(1+mu)**h;
  test.push({start:2016+i,h,a,b,mu,fact,A,B,ea:Math.abs(A/fact-1),eb:Math.abs(B/fact-1)});
 }
 const score=v=>[average(v.map(r=>r.ea)),average(v.map(r=>r.eb))];
 const mape=score(test),byH=[2,3,4].map(h=>score(test.filter(v=>v.h===h)));
 let state=241327;
 const paths=Array.from({length:n},()=>{let v=base;return Array.from({length:4},()=>{
  state=state*16807%2147483647;
  const i=Math.floor(rates.length*(state/2147483647));
  v*=1+rates[i];return {state,i,v};
 })});
 const forecast=[1,2,3,4].map(h=>{
  const sample=paths.map(p=>p[h-1].v).sort((a,b)=>a-b);
  const a=base*(reg.a*(10+h)+reg.b)/index[10],b=base*(1+average(rates))**h;
  return {year:2026+h,a,b,mean:average(sample),q90:sample[Math.ceil(.9*n)-1],min:sample[0],max:sample.at(-1),point:mape[0]<=mape[1]?a:b};
 });
 return {base,limit,cross,crossWithLot29,reg,index,test,mape,byH,forecast,paths};
}
if(typeof module!=='undefined')module.exports={estimate,source,lot29};
