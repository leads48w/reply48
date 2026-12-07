import type {Profile} from "./types";
export const steps = {
 PAN:"Use your business tax identifier to match its registered name.",
 Udyam:"Record your small-business registration if it applies.",
 IEC:"Identify the business that will export the goods.",
 GST:"Check that your tax registration is active.",
 Bank:"Prepare the business bank account used for export payments."
};
export function afterLogin(p:Profile){
 if(!p.role)return "/role";
 if(p.role==="buyer")return "/buyer/post";
 if(p.onboarding_pending)return "/onboarding";
 return "/seller/dashboard";
}
