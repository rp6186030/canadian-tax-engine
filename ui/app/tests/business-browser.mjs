import { enterPensions } from './pension-browser.mjs';
import assert from 'node:assert/strict';
import {start,last} from './sales-browser.mjs';

export async function businessReview(open,controls) {
  for (const who of ['driver','cleaner','shop','consultant']) {
    const page=await open(390);
    const {field,type,next,select,radio,fit}=controls(page);
    const owner='selfEmployment.', car='businessVehicle.';
    const check=async name=>{
      const ticks=await page.locator('[name^="'+name+'meetsConditions-"]').all();
      assert.ok(ticks.length,(await page.locator('main').innerText()).slice(-350));
      for (const box of ticks) await box.click();
      await fit();
      await next();
    };
    const values=async (path,items)=>{
      for(const [key,text] of Object.entries(items)) await type(path+key,text);
    };
    try {
      const office=who==='consultant',driver=who==='driver',shop=who==='shop';
      await start(page,controls,office?['t4aSlips']:driver?['selfEmployment','businessVehicle']:['selfEmployment']);
      if(office) await enterPensions(page,{t4aSlips:[{box048:'6000'}]},controls(page));
      await radio(owner+'one',true);
      await select(owner+'kind',office?'professional':'business');
      await select(owner+'gst',shop?'regular':'none');
      if(office) await type(owner+'t4aReportedEarlier','1500');
      await values(owner,{sales:office?'4500':'40000',otherIncome:'0'});
      if(!office) await radio(owner+'stock',shop);
      await radio(owner+'home',office);
      await fit();
      await next();
      if(shop) {
        await values(owner+'goodsSold.',{openingInventory:'1000',purchases:'5000',directWages:'900',subcontracts:'0',otherCosts:'0',closingInventory:'1500'});
        await next();
      }
      if(who==='cleaner') await values(owner+'expenses.',{supplies:'145',meals:'110'});
      await field(owner+'confirm').click();
      await next();
      if(office) {
        await values(owner+'homeOffice.',{heat:'0',electricity:'0',insurance:'0',maintenance:'0',mortgageInterest:'0',propertyTaxes:'0',
          other:'12000',personalPart:'11000',carriedForward:'200'});
        await next();
      }
      await check(owner);
      if(driver) {
        await radio(car+'runningOnly',true);
        await values(car,{businessKm:'3000',totalKm:'12000',fuel:'1000',insurance:'200',licence:'0',maintenance:'0',electricity:'0',
          other:'0',parking:'40',supplementaryInsurance:'60'});
        await radio(car+'loan',true);
        await select(car+'interest.vehicle','passengerAfter2023');
        await values(car+'interest.',{amount:'500',days:'30'});
        await next();
        await check(car);
      }
      await last(page,next);
      await next();
      // Driver deducts (1,200 + 350) / 4 + 100. Cleaner deducts 145 + 55.
      // Stock costs 1,000 + 5,000 + 900 - 1,500. Consultant uses 1,000 + 200.
      const net={driver:'$39,512.50',cleaner:'$39,800.00',shop:'$34,600.00',consultant:'$3,300.00'};
      assert.equal(await page.locator('[data-form="T2125"][data-line="9946"] strong').textContent(),net[who]);
      console.log('Invented T2125',who,net[who]);
    } catch(error) {
      console.error(who,(await page.locator('main').innerText()).slice(-700));
      throw error;
    } finally {await page.close();}
  }
}
