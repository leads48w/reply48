// Illustrative business evidence only. Never accept personal identifiers here.
export const markets:Record<string,{prefix:string;registry:string;tax:string;trade:string}> = {
 USA:{prefix:"US",registry:"State registry number",tax:"Business EIN",trade:"CBP importer number"},
 UAE:{prefix:"AE",registry:"Trade licence",tax:"Tax registration number (TRN)",trade:"Emirate customs code"},
 UK:{prefix:"GB",registry:"Companies House number",tax:"VAT registration",trade:"EORI number"},
 Netherlands:{prefix:"NL",registry:"KVK registration",tax:"VAT identification",trade:"EORI number"},
 Singapore:{prefix:"SG",registry:"ACRA registration (UEN)",tax:"GST registration (if applicable)",trade:"Activated Customs Account (UEN)"},
 India:{prefix:"IN",registry:"Udyam, CIN or LLPIN",tax:"PAN and GSTIN",trade:"IEC"},
 Bangladesh:{prefix:"BD",registry:"Business registration number",tax:"Tax identification number",trade:"Trade licence or customs ID"},
 "Sri Lanka":{prefix:"LK",registry:"Business registration number",tax:"Tax identification number",trade:"Trade licence or customs ID"},
 Nepal:{prefix:"NP",registry:"Business registration number",tax:"PAN or tax ID",trade:"Trade licence or customs ID"},
 "Saudi Arabia":{prefix:"SA",registry:"Commercial registration",tax:"VAT or tax ID",trade:"Customs ID"},
 Malaysia:{prefix:"MY",registry:"Company registration number",tax:"Tax identification number",trade:"Trade licence or customs ID"},
 Indonesia:{prefix:"ID",registry:"Business registration number (NIB)",tax:"Tax identification number (NPWP)",trade:"Trade licence or customs ID"},
 Vietnam:{prefix:"VN",registry:"Enterprise registration number",tax:"Tax code",trade:"Trade licence or customs ID"},
};
// Synthetic examples for the sandbox, never proof of registration.
export function sample(country:string) {
 const examples:Record<string,string[]>={
   India:["EXAMPLE-01","ABCDE0000A","ABCDE0000A"],
   USA:["EXAMPLE-0000","00-0000000",""],
   UK:["SC000000","GB000000000","GB000000000000"],
   Netherlands:["00000000","NL000000000B00","NL000000000"],
   UAE:["EXAMPLE-0000","000000000000000","TEST-0000"],
   Singapore:["000000000X","",""],
 };
 const [registry,tax,trade]=examples[country]??["EXAMPLE-0000","EXAMPLE-TAX-0000","EXAMPLE-TRADE-0000"];
 return {company:"Example Export Company",registry,tax,trade};
}
