/* eslint-disable @typescript-eslint/no-require-imports */
// Run with node tests/beta.cjs after npm ci.
const ts=require('typescript');
const fs=require('node:fs');
const assert=require('node:assert/strict');
require.extensions['.ts']=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}
}).outputText,file);
const {checkBusiness}=require('../lib/verification.ts');
const {sample}=require('../lib/markets.ts');
const {buyerCountries,destination}=require('../lib/entry.ts');
const {createSeedStore}=require('../lib/seed.ts');
const {createReport,deliverBrief}=require('../lib/brief.ts');
const {passesHardFilters}=require('../lib/matching.ts');
const {profiles,leads}=createSeedStore();
const [seller,tier0,buyer]=profiles;
assert.equal(buyerCountries.length,6);
const suppliers=profiles.filter(p=>p.role==='seller' && p.tier===1);
assert.ok(new Set(suppliers.map(p=>p.country)).size>=4);
assert.equal(suppliers.filter(p=>p.country==='India').length,2);
for(const p of suppliers.filter(p=>p.country!=='India')){
 assert.ok(p.ship_countries.includes('India') && !p.ship_countries.includes(p.country));
 assert.ok(new Set(p.ship_countries).size>=3);
}
assert.ok(leads.filter(l=>l.country==='India' && l.status==='Open').length>=2);
for(const l of leads){
 const origins=new Set(l.supplier_country_allowed.split(','));
 assert.ok(origins.size>=2 && !origins.has(l.country));
}
for(const country of buyerCountries){
 const data=new FormData();
 const fields={...sample(country),country,authority:"on",consent:"on",bank_name:sample(country).company,pan:"ABCDE0000A",gstin:"00ABCDE0000A0Z0",iec:"ABCDE0000A",bank_account:"0000",ifsc:"DEMO0000000",business_email:'desk@demo.test',phone:'+00 12345678',website:'https://buyer.demo.test'};
 for(const [k,v] of Object.entries(fields))data.set(k,v);
 const p={...buyer,country,tier:0,verified_status:'Unverified'};
 assert.equal(checkBusiness(p,data).profile.verified_status,'Manual Review',country);
 data.set("catalog","151311"); data.set("terms","DP"); data.set("countries","UK,India");
 assert.equal(checkBusiness({...p,role:"seller"},data).profile.verified_status,'Manual Review',country);
 assert.equal(checkBusiness({...p,email:"test@auth.invalid"},data).profile.verified_status,'Manual Review');
 data.set("authority",""); assert.equal(checkBusiness(p,data).profile.verified_status,'Needs fix');data.set("authority","on");
 data.set('country',"Unsupported");
 assert.throws(()=>checkBusiness(p,data));
 data.set('country',country);
 const selected=checkBusiness({...p,country:country==='UK'?'India':'UK'},data).profile;
 assert.equal(selected.country,country);
 assert.equal(selected.tier,0);
 assert.equal(selected.verified_status,'Manual Review');
 data.set('registry','!');
 assert.equal(checkBusiness(p,data).profile.verified_status,'Needs fix');
}
const form=new FormData();
for(const [k,v] of Object.entries({...sample('India'),country:'India',authority:'on',consent:'on',bank_name:sample('India').company,pan:'ABCDE0000A',gstin:'00ABCDE0000A0Z0',iec:'ABCDE0000A',bank_account:'0000',ifsc:'DEMO0000000',catalog:'151311',terms:'TT',countries:'USA'}))form.set(k,v);
assert.equal(checkBusiness(tier0,form).profile.verified_status,'Manual Review');
form.set('ifsc','BAD');
assert.equal(checkBusiness(tier0,form).profile.verified_status,'Needs fix');
assert.equal(destination('//bad.example'),'');
assert.equal(destination('/buyer/post'),'/buyer/post');
assert.equal(destination('/leads/lead-01'),'/leads/lead-01');
assert.equal(leads.filter(l=>passesHardFilters(l,seller)).length,2);
assert.equal(passesHardFilters({...leads[0],buyer_profile_id:null},seller),false);
for(const from of buyerCountries)for(const to of buyerCountries){
 const need={...leads[0],country:to,supplier_country_allowed:from};
 const exporter={...seller,country:from,ship_countries:[to]};
 assert.equal(passesHardFilters(need,exporter),from!==to);
 assert.equal(passesHardFilters(need,{...exporter,ship_countries:[]}),false);
 assert.equal(passesHardFilters({...need,supplier_country_allowed:""},exporter),false);
}
const supplier={...leads[0],supplier_profile_id:seller.id,country:'India',port:'USA, UK'};
assert.equal(createReport(leads[0],[supplier]).suppliers.length,1);
assert.equal(createReport(leads[0],[{...supplier,hs_code:'151319'}]).suppliers.length,0);
(async()=>{
 const payment={metadata:{brief_lead:'lead-01'},client_reference_id:buyer.id,livemode:false,payment_status:'paid',currency:'usd',amount_total:1900,id:'cs_test_example'};
 for(const change of [{livemode:true},{currency:'inr'},{amount_total:1490},{payment_status:'unpaid'},{id:'cs_live_invalid'}])
   await assert.rejects(deliverBrief({...payment,...change}),/Invalid brief payment/);
 console.log('PASS: six markets, both roles, 36 country pairs, mismatched records, redirects, matching, sourcing, rejected payments');
})();
