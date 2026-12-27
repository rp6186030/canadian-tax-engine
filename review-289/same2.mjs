import {engine,t4} from './new/load.mjs';import {readdirSync,readFileSync} from 'node:fs';
const D='/private/tmp/claude-501/s289';const A=await engine(D+'/old'),B=await engine(D+'/new');
const walk=x=>readdirSync(x,{withFileTypes:true}).flatMap(f=>f.isDirectory()?walk(x+'/'+f.name):f.name.endsWith('.json')?[x+'/'+f.name]:[]);
let seed=289;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));const m=(p,f,z)=>rnd()<p?f():z;
const d=c=>(c<0?'-':'')+Math.floor(Math.abs(c)/100)+'.'+String(Math.abs(c)%100).padStart(2,'0');
const st={},diff={};const sig=r=>r.reasons?.map(x=>x.code).join()??'';
const cmp=(n,c)=>{const g=e=>{try{return e.run(c)}catch(x){return{status:'threw',m:x.message}}};const a=g(A),b=g(B);st[a.status]=(st[a.status]??0)+1;if(a.status==='invalid'||a.status==='threw')st['why '+JSON.stringify(a.problems?.[0]?.field??a.m).slice(0,60)]=(st['why '+JSON.stringify(a.problems?.[0]?.field??a.m).slice(0,60)]??0)+1;if(JSON.stringify(a)!==JSON.stringify(b)){const k=a.status+'>'+b.status+' '+sig(a);(diff[k]??=[]).push(n)}};
let n=0;for(const f of walk(D+'/old/tests/returns')){const j=JSON.parse(readFileSync(f,'utf8'));if(!j.input)continue;n++;const{t4Slips=[],...r}=j.input;cmp(f.split('/returns/')[1],{...r,t4Slips:t4Slips.map(s=>({...t4(null),...s}))})}
console.log('fixtures',n,JSON.stringify(st),Object.fromEntries(Object.entries(diff).map(([k,v])=>[k,v.length+' '+v.slice(0,3)])));
for(const k in st)delete st[k];for(const k in diff)delete diff[k];
for(let i=0;i<2500;i++){const by=[1950,1953,1980,1990][ri(0,3)];const c={birthYear:by,
 t4Slips:m(.5,()=>[t4(ri(100000,3000000))],[]),
 capitalGains:m(.8,()=>({meetsConditions:rnd()<.95,dispositions:Array.from({length:ri(0,4)},()=>({...(rnd()<.15?{joint:true}:{}),type:['shares','bonds','crypto'][ri(0,2)],proceeds:d(ri(0,9000000)),adjustedCostBase:d(ri(0,9000000)),outlaysAndExpenses:d(ri(0,5000))}))}),null),jointInvestmentConditions:true,
 t5Slips:m(.4,()=>[{box18:d(ri(0,4000000)),hasOtherBoxesOrCodes:false}],[]),
 t5013Conditions:true,t5013Slips:m(.4,()=>[{box002:'0',box151:d(ri(-3000000,3000000)),hasOtherBoxesOrCodes:false}],[]),
 t3Conditions:true,t3Slips:m(.3,()=>[{box21:d(ri(0,2000000)),hasOtherBoxesOrCodes:false}],[]),
 netCapitalLosses:m(.4,()=>{const c=rnd()<.3?0:ri(1,800000);return{available:d(c+ri(0,900000)),claimed:d(c),meetsConditions:rnd()<.9}},null)};
 cmp('g'+i,c)}
console.log('random',JSON.stringify(st),Object.fromEntries(Object.entries(diff).map(([k,v])=>[k,v.length+' '+v.slice(0,3)])));
await A.close();await B.close();
