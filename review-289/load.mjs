import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
export async function engine(root){
  const server=await createServer({root,configFile:false,logLevel:'error',appType:'custom',cacheDir:root+'/.vc'+process.pid,optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,ws:false,watch:null}});
  const l=p=>server.ssrLoadModule(p);
  const {calculateReturn}=await l('/engine/return.ts');const {parseRateFile}=await l('/engine/rate-file.ts');
  const {NO_ENTRIES}=await l('/engine/input/sections/index.ts');const {QUESTIONS}=await l('/engine/input/scope.ts');const {checkInput}=await l('/engine/input/check-input.ts');
  const r=n=>parseRateFile(JSON.parse(readFileSync(`${root}/data/2025/${n}.json`,'utf8')));
  const files={federal:r('federal'),saskatchewan:r('saskatchewan')};
  const q=Object.fromEntries(Object.keys(QUESTIONS).map(k=>[k,false]));
  const run=(c)=>calculateReturn({...NO_ENTRIES,taxYear:2025,birthYear:1980,birthMonth:6,maritalStatus:'single',hasDependants:false,residentOfSaskatchewanAllYear:true,...c,questions:{...q,...c.questions}},files);
  return {run,close:()=>server.close(),checkInput,NO_ENTRIES,q};
}
const z='0.00';
export const d=c=>(c<0?'-':'')+Math.floor(Math.abs(c)/100)+'.'+String(Math.abs(c)%100).padStart(2,'0');
export const exp={advertising:z,meals:z,badDebts:z,insurance:z,interestAndBankCharges:z,taxesLicencesMemberships:z,office:z,supplies:z,professionalFees:z,management:z,rent:z,repairs:z,salaries:z,propertyTaxes:z,travel:z,utilities:z,fuel:z,delivery:z,other:z};
export const biz=net=>({kind:'business',sales:d(Math.max(net,0)),otherIncome:z,expenses:{...exp,supplies:d(Math.max(-net,0))},goodsSold:null,homeOffice:null,meetsConditions:true});
export const t4=(b14,b16=null,b16A=null,b26=null,x={})=>({box10:'SK',box14:b14===null?null:d(b14),box16:b16===null?null:d(b16),box16A:b16A===null?null:d(b16A),box18:null,box20:null,box22:null,box24:null,box26:b26===null?null:d(b26),box28:{cppQpp:false,ei:false,ppip:false},box44:null,box52:null,box55:null,hasOtherBoxesOrCodes:false,...x});
export const p=(x)=>({box14:null,box15:null,box16:null,box18:null,box19:null,box20:null,box22:null,...x});
