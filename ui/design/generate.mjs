import {createServer} from 'vite'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {groups,attached,samples} from './catalog.mjs'
import {fields} from './fields.mjs'
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true}})
const load=path=>server.ssrLoadModule('/engine/'+path+'.ts')
const scope=await load('input/scope')
const {SECTION_IDS}=await load('input/sections/index')
const modules={}
for(const file of readdirSync('engine/input/sections').sort()) {
 const id=file.split('.')[0]
 modules[id]=await load('input/sections/'+id)
}
const reasons={...scope,...await load("federal/minimum-tax"),...modules.t4,...modules.t5,...modules.partner}
const checks={}
for(const file of readdirSync("engine/input/questions").sort()){const group=file.split(".")[0];for(const set of Object.values(await load("input/questions/"+group)))for(const [key,q] of Object.entries(set))checks[key]={group,ask:q.ask,message:q.message}}
await server.close()
const titles=Object.assign({about:'About you'},...Object.values(groups))
assert.deepEqual([...SECTION_IDS].sort(),[...Object.keys(titles).slice(1),...Object.keys(attached)].sort())
assert.deepEqual(Object.keys(checks).sort(),Object.keys(scope.QUESTIONS).sort())
const prompts={}
function add(screen,id,value){
 if(!value)return
 if(typeof value==='object'&&!Array.isArray(value)){
 for(const [key,v] of Object.entries(value))add(screen,id+'.'+key,v)
 }else{
 assert(titles[screen],screen)
 const text=Array.isArray(value)?value.join('\n'):value
 assert.equal(typeof text,'string',id)
 ;(prompts[screen]??={})[id]=text
 }
}
const screens={adultCare:'otherDependants','benefit-questions':'benefits',childDisability:'dependentChildren',dividends:'dividendsWithoutSlip',eiSocialBenefits:'t4eSlips',pensions:'pensionFromSpouseDeath',rentalCca:'rentalIncome',seniors:'cppElection',t3:'t3Slips',t4:'t4Slips',t4a:'t4aSlips',t4rsp:'t4rspSlips',t5:'t5Slips'}
for(const [file,m] of Object.entries(modules))for(const [id,v] of Object.entries(m)){
 if(id==='EMPLOYMENT_EXPENSE_GROUPS'){for(const g of v)add(file,id+'.'+g.title,g.statements);continue}
 if(!/QUESTIONS?$|HELP$|_CONDITIONS$|^EMPLOYEE_GST_AMOUNTS$|^OTHER_BOXES$|^OTHER_AMOUNTS$|^TURNED_18$|^omitRentalCca$/.test(id))continue
 if(id==='PARTNER_QUESTIONS'){
 for(const [key,text] of Object.entries(v))add(['maritalStatus','statusChangedIn2025','hasDependants'].includes(key)?'about':'partner',id+'.'+key,text)
 }else add(id==='AWARD_CONDITIONS'?'scholarships':id==='T5007_BOX11_QUESTION'?'t5007Slips':screens[file]??file,id,v)
}
// Render conditional wording at build time only. Keep variants separate.
const b=modules['benefit-questions']
for(const partner of [true,false])for(const key of ['ccbConditions','cgebConditions','ccbChildConditions','cgebChildConditions']){
 add('benefits',key+'.'+(partner?'couple':'single'),b[key](partner,true))
}
const filled=keys=>Object.fromEntries(keys.map(k=>[k,1]))
const classes=ids=>ids.map(n=>({class:n,openingUcc:1,additions:1,claim:1}))
const s=modules.selfEmployment,r=modules.rentalIncome,cca=modules.rentalCca
for(const kind of fields.selfEmployment.kind)add('selfEmployment','selfEmploymentConditionsQuestion.'+kind,s.selfEmploymentConditionsQuestion({kind,expenses:filled(s.costKeys),goodsSold:filled(s.goodsKeys),homeOffice:filled(s.homeKeys),otherIncome:1},[{box020:1,box048:1}]))
for(const days of [365,100])add('businessCca','businessCcaConditionsQuestion.'+(days===365?'full':'partial'),modules.businessCca.businessCcaConditionsQuestion({days,classes:classes(['8','12','50'])}))
const vehicle={electricity:1,other:1,parking:1,supplementaryInsurance:1,totalKm:2,businessKm:1}
for(const [key,options] of Object.entries({
 running:{},lease:{lease:{year:2024}},...Object.fromEntries(fields.businessVehicle.interest.vehicle.map(vehicle=>[vehicle,{interest:{vehicle}}])),
 ...Object.fromEntries(['10','10.1','54'].flatMap(n=>[true,false].filter(passenger=>passenger||n!=='10.1').flatMap(passenger=>[true,false].map(opening=>['Class '+n+(passenger?' passenger':' other')+(opening?' opening':' purchase'),{cca:{class:n,passenger,openingUcc:opening?1:0,days:365,costBeforeTax:1}}]))))
}))add('businessVehicle','businessVehicleConditionsQuestion.'+key,modules.businessVehicle.businessVehicleConditionsQuestion({...vehicle,...options}))
add('rentalIncome','rentalConditionsQuestion',r.rentalConditionsQuestion({expenses:filled(r.expenseKeys),otherIncome:1,personalPortion:1}))
const numbers=fields.rentalIncome.cca.classes.repeat.class
for(const n of numbers)add('rentalIncome','rentalCcaFieldHelp.'+n,cca.rentalCcaFieldHelp(n))
add('rentalIncome','rentalCcaConditionsQuestion',cca.rentalCcaConditionsQuestion({classes:classes(numbers),landAdditions:1}))
add('rentalIncome','rentalCcaConditionsQuestion.opening',cca.rentalCcaConditionsQuestion({classes:[{class:'1',openingUcc:1}]}))
add('movingExpenses','movingWorkQuestion',modules.movingExpenses.movingWorkQuestion(true,true,true))
add('t3Slips','t3ConditionsQuestion',modules.t3.t3ConditionsQuestion([filled(Object.keys(fields.t3Slips.repeat))]))
const payment={total:2,childSupport:1}
add('supportPayments','supportConditionsQuestion',modules.supportPayments.supportConditionsQuestion(payment,payment))
const examples=Object.entries(samples).map(([path,title])=>{
 const {input,lines,benefitLines,expect}=JSON.parse(readFileSync('tests/returns/'+path+'.json'))
 return {title,path,input,lines:expect?[]:lines,benefitLines,stop:expect&&reasons[expect].message}
})
const excluded={t4Slips:[...Object.keys(modules.t4.OUT_OF_SCOPE_BOXES),'box55'],t5Slips:Object.keys(modules.t5.OUT_OF_SCOPE_T5_BOXES),t3Slips:Object.keys(fields.t3Slips.repeat).filter(k=>/^box/.test(k)&&!/^box(21|23|25|26|32|34|39|42|49|50|51)$/.test(k))}
const stops=Object.fromEntries(Object.entries(reasons).filter(([,r])=>r?.message).map(([id,r])=>[id,r.message]))
const data={statusReason:modules.partner.statusChangedIn2025.reasons(true,'statusChangedIn2025')[0].message,groups,titles,fields,prompts,checks,examples,excluded,stops,info:modules.t4.INFO_BOXES}
const output=(path,text)=>{
 const file='ui/design/'+path
 if(process.argv.includes('--check'))assert(readFileSync(file,'utf8')===text,'Stale '+file+' — run node ui/design/generate.mjs')
 else writeFileSync(file,text)
}
output('preview.js','// Generated by generate.mjs. Do not edit.\nconst preview = '+JSON.stringify(data,null,2)+';\n')
const rows=[]
const row=(id,screen,when)=>rows.push('| `'+id+'` | '+screen+' | '+when+' |')
const when=id=>id==='about'?'Before the picker':id==='partner'?'Married or common-law':Object.keys(groups).find(g=>id in groups[g])+' selection'
for(const id of SECTION_IDS){
 const page=attached[id]??id
 row(id,titles[page],when(page))
}
for(const [page,items] of Object.entries(prompts))for(const key of Object.keys(items))row(key,titles[page],when(page))
for(const [id,q] of Object.entries(checks))row('questions.'+id,id==='livedOutsideSaskatchewanAtEndOf2024'?titles.about:'Remaining questions · '+q.group,id==='livedOutsideSaskatchewanAtEndOf2024'?'Before the picker':'After entries, expand group')
const marker='<!-- coverage -->'
output('README.md',readFileSync('ui/design/README.md','utf8').split(marker)[0]+marker+'\n\n| Entry or question | Screen | When |\n| --- | --- | --- |\n'+rows.join('\n')+'\n')
console.log(SECTION_IDS.length,'sections,',Object.keys(checks).length,'scope checks,',rows.length,'mapped rows')
