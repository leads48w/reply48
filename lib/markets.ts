// Illustrative business evidence only. Never accept personal identifiers here.
export const markets:Record<string,{prefix:string;registry:string;tax:string;trade:string}> = {
 USA:{prefix:"US",registry:"State business registration",tax:"Business EIN",trade:"CBP importer number"},
 UAE:{prefix:"AE",registry:"Trade licence",tax:"Tax registration (TRN) or review",trade:"Emirate customs code"},
 UK:{prefix:"GB",registry:"Companies House number",tax:"VAT registration or review",trade:"EORI number"},
 Netherlands:{prefix:"NL",registry:"KVK registration",tax:"VAT identification or review",trade:"EORI number"},
 Singapore:{prefix:"SG",registry:"ACRA registration (UEN)",tax:"GST registration (if applicable)",trade:"Activated Customs Account (UEN)"},
 India:{prefix:"IN",registry:"Udyam, CIN or LLPIN",tax:"PAN and GSTIN",trade:"IEC"},
};
export function sample(country:string) {
 const key=markets[country].prefix;
 return country==="India"
   ? {company:"Demo Export Desk",registry:"DEMO-SELL-01",tax:"ABCDE0000A",trade:"ABCDE0000A"}
   : {company:"Buyer Desk",registry:"DEMO-"+key+"-REG",tax:"DEMO-"+key+"-TAX",trade:"DEMO-"+key+"-TRADE"};
}
