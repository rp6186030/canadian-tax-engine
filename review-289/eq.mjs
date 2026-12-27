import {engine,t4} from './new/load.mjs';
const D='/private/tmp/claude-501/s289';const SEED=+process.argv[2],N=+process.argv[3];const A=await engine(D+'/old'),B=await engine(D+'/new');
let seed=SEED;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const d=c=>(c<0?'-':'')+Math.floor(Math.abs(c)/100)+'.'+String(Math.abs(c)%100).padStart(2,'0');
const Z='0.00',half=x=>Math.sign(x)*Math.floor((Math.abs(x)+1)/2),pos=x=>Math.max(0,x);
const st={},bad={};const fail=(k,i,x)=>{(bad[k]??=[]).push([i,x])};let cl=0,denied=0,rec=0,amt=0,edge={hi:0,at:0};
const L=(a,l,f='T1',p)=>a.result?.lines.find(r=>r.ref.form===f&&r.ref.line===l&&r.ref.part===p)?.value.amount;
for(let i=0;i<N;i++){const senior=rnd()<.4,by=senior?1950:1990;const scale=[300000,3000000,12000000,40000000][ri(0,3)];
 const wage=rnd()<.5?ri(1,9000000):0;const oas=senior?ri(1,880000):0,gis=senior&&rnd()<.4?ri(1,900000):0;
 const sales=Array.from({length:ri(0,4)},()=>{const loss=rnd()<.55;const p=ri(0,scale);const o=rnd()<.5?0:ri(0,3000);const a=loss?p-(rnd()<.2?0:o)+ri(1,scale):ri(0,p);const c=loss&&(a+o>p)?['none','fullSelf','fullAffiliate','fullRegistered',undefined][ri(0,4)]:undefined;return{type:['shares','bonds','crypto'][ri(0,2)],p,a:rnd()<.1&&o?p:a,o,c,j:rnd()<.2}}).map(s=>s.p-s.a-s.o<0?s:{...s,c:rnd()<.5?undefined:'none'});
 const isD=s=>s.c?.startsWith('full');const ps=rnd()<.6?Array.from({length:ri(1,3)},()=>ri(-scale>>1,scale)):[];const t5=rnd()<.4?[ri(0,scale)]:[],tp=rnd()<.4?[ri(-scale>>1,scale)]:[],t3=rnd()<.3?[ri(0,scale)]:[];
 denied+=sales.filter(isD).length;const sum=a=>a.reduce((x,y)=>x+y,0);
 const g=sales.map(s=>isD(s)?0:s.p-s.a-s.o);const s197=sum(g)+sum(ps)+sum(t5)+sum(tp)+sum(t3);const l199=half(s197),l127=pos(l199);
 let nl=null;const mode=rnd();if(mode<.5){const lim=l127;const av=rnd()<.5?ri(0,lim+500000):lim+ri(0,1);const cap=Math.min(av,lim);const claim=rnd()<.2?cap+1:rnd()<.4?cap:ri(0,cap);nl={av,claim,cap,conv:rnd()<.7}}
 const common={birthYear:by,t4Slips:wage?[t4(wage)]:[],t4aOas:oas?{box18:d(oas),box20:null,box21:gis?d(gis):null,box22:null}:null,jointInvestmentConditions:true,t5013Conditions:true,t3Conditions:true,
  t3Slips:t3.map(x=>({box21:d(x),hasOtherBoxesOrCodes:false})),t5013Slips:tp.map(x=>({box002:'0',box151:d(x),hasOtherBoxesOrCodes:false}))};
 const mk=neu=>({...common,t5Slips:t5.map(x=>({box18:d(x),hasOtherBoxesOrCodes:false})),
  capitalGains:sales.length?{meetsConditions:true,dispositions:sales.map(s=>({type:s.type,...(s.j?{joint:true}:{}),proceeds:d(s.p),adjustedCostBase:d(neu||!isD(s)?s.a:s.p),outlaysAndExpenses:d(neu||!isD(s)?s.o:0),...(neu&&s.c?{superficialLoss:s.c}:{}),...(neu&&isD(s)?{replacementConfirmed:true}:{})}))}:null,
  netCapitalLosses:nl?{available:d(nl.av),claimed:d(nl.claim),meetsConditions:true,...(neu&&nl.conv?{convertedAbil:[{year:by>2004?2010:2004+ri(0,5),craConfirmed:true},{year:2014,craConfirmed:true}]}:{})}:null,
  ...(neu?(ps.length?{t4psSlips:ps.map(x=>({box34:d(x),hasOtherAmounts:false}))}:{}):{t5013Slips:[...common.t5013Slips,...ps.map(x=>({box002:'0',box151:d(x),hasOtherBoxesOrCodes:false}))]})});
 const b=B.run(mk(true)),a=A.run(mk(false));st[b.status]=(st[b.status]??0)+1;
 if(nl&&nl.claim>nl.cap){edge.hi++;if(b.status!=='invalid')fail('over limit accepted',i,nl);if(a.status!==b.status)fail('status',i,[a.status,b.status]);continue}
 if(b.status!=='estimate'||a.status!=='estimate'){fail('status '+a.status+'>'+b.status,i,(b.problems??b.reasons)?.[0]);continue}
 if(nl&&nl.claim===nl.cap&&nl.cap)edge.at++;
 const eq=(k,x,y)=>{if((x??0)!==(y??0))fail(k,i,[x,y])};
 const by3=t=>sales.filter(s=>s.type===t);
 for(const [t,pl,gl] of [['shares','13199','13200'],['bonds','15199','15300'],['crypto',null,'15301']]){const r=by3(t);eq('gain '+t,L(b,gl,'Schedule 3'),sum(r.map(s=>isD(s)?0:s.p-s.a-s.o)));if(pl)eq('proceeds '+t,L(b,pl,'Schedule 3'),sum(r.map(s=>s.p)))}
 sales.forEach((s,j)=>eq('denied row',L(b,String(j+1),'Schedule 3','BrightTax superficial losses'),isD(s)?s.a+s.o-s.p:undefined));
 eq('17400',L(b,'17400','Schedule 3'),sum(ps)+sum(t5)+sum(tp));eq('19700',L(b,'19700','Schedule 3'),s197);eq('19900',L(b,'19900','Schedule 3'),l199);eq('12700',L(b,'12700'),l127);
 const claim=nl?.claim??0;eq('25300',L(b,'25300'),claim);if(claim)cl++;
 const tot=wage+oas+gis+l127;eq('15000',L(b,'15000'),tot);
 const cpp=(L(b,'22200')??0)+(L(b,'22215')??0);const l234=pos(tot-cpp);const r=oas?Math.min(Math.floor((pos(l234-9345400)*15+50)/100),oas+gis):0;if(r)rec++;
 eq('23500',L(b,'23500'),r);eq('23600',L(b,'23600'),l234-r);const l26=pos(l234-r-gis+ (gis?Math.max(0,0):0)-claim);if(!gis)eq('26000',L(b,'26000'),l26);
 // everything else equal to main with an equivalent existing entry
 const norm=a=>a.result.lines.filter(x=>!(x.ref.form==='Schedule 3'&&/^(BrightTax superficial losses)$/.test(x.ref.part??''))).map(x=>[x.ref.form,x.ref.part??'',x.ref.line,x.value.kind,x.value.amount??JSON.stringify(x.value)].join('|')).sort();
 const na=norm(a),nb=norm(b);if(na.length!==nb.length)fail('lines',i,[na.filter(x=>!nb.includes(x)).slice(0,3),nb.filter(x=>!na.includes(x)).slice(0,3)]);else for(let j=0;j<na.length;j++)if(na[j]!==nb[j]){fail('line value',i,[na[j],nb[j]]);break}
 if(JSON.stringify(a.benefits??a.result.benefits)!==JSON.stringify(b.benefits??b.result.benefits))fail('benefits',i,'');
 const ck=x=>x.checklist.map(y=>y.code+y.message).sort().join('~');if(ck(a)!==ck(b))fail('checklist',i,[a.checklist.map(x=>x.code).filter(c=>!b.checklist.some(y=>y.code===c)),b.checklist.map(x=>x.code).filter(c=>!a.checklist.some(y=>y.code===c))]);
 if(b.result.lines.some(x=>x.ref.form==='T691'))amt++;
}
console.log(SEED,JSON.stringify(st),{cl,denied,rec,amt,...edge});for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,600));await A.close();await B.close();
