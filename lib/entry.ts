import {catalog,countries} from "./catalog";
export const buyerCountries=countries;
export const launchCountries=(role:string)=>role==="seller"?["India",...countries.filter(c=>c!=="India")]:buyerCountries;
export const businessTypes=(role:string)=>role==="seller"?["Proprietor","Company","LLP"]:["Importer","Distributor","Retailer","Wholesaler"];
export const ports:Record<string,string[]>={India:["Nhava Sheva","Mundra","Chennai","Kolkata","Cochin"],USA:["Los Angeles","New York","Houston"],UAE:["Jebel Ali","Khalifa"],UK:["Felixstowe","London Gateway"],Netherlands:["Rotterdam","Amsterdam"],Singapore:["Singapore"],Bangladesh:["Chattogram","Mongla"],"Sri Lanka":["Colombo"],Nepal:["Birgunj","Bhairahawa"],"Saudi Arabia":["Jeddah","Dammam"],Malaysia:["Port Klang","Penang"],Indonesia:["Tanjung Priok","Surabaya"],Vietnam:["Ho Chi Minh City","Haiphong"]};
const subs:Record<string,[string,string][]>={
 "1006":[["Rice","1006"],["Milled rice","100630"]],"0910":[["Spices","0910"],["Turmeric","091030"]],
 "1513":[["Coconut oil crude","151311"],["Coconut oil refined","151319"]],
 "5208":[["Cotton fabrics","5208"]]
};
export const options=catalog.flatMap(c=>(subs[c.hs]??[[c.name,c.hs]]).map(([name,hs])=>({name,hs,category:c.hs})));
export const validHs=(code:string)=>options.some(o=>o.hs===code);
export function destination(value:unknown){if(typeof value!=="string")return "";if(["/buyer/post","/needs","/needs?view=suppliers","/seller/dashboard"].includes(value))return value;return /^\/leads\/[a-z0-9-]{1,80}$/i.test(value)?value:"";}
