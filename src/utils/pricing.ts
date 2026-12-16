// Independently implemented from public pricing facts dated 2026-12-16.
// Not a live billing quote or the original algorithm.
export type Plan={name:string;base:number;included:number;extraCents:number|null};
export const plans:Plan[]=[{name:'Free',base:0,included:30,extraCents:null},{name:'Starter',base:12,included:50,extraCents:16},{name:'Explorer',base:49,included:250,extraCents:14},{name:'Growth',base:299,included:2000,extraCents:12},{name:'Professional',base:999,included:8000,extraCents:11}];
export function estimateCents(plan:Plan,minutes:number):number|null{
 if(!Number.isSafeInteger(minutes)||minutes<0||minutes>1000000)throw new RangeError('Invalid minute count');
 const over=Math.max(0,minutes-plan.included);
 if(over>0&&plan.extraCents===null)return null;
 return plan.base*100+over*(plan.extraCents??0);
}
export function cheapest(minutes:number){return plans.map(plan=>({plan,cents:estimateCents(plan,minutes)})).filter((item):item is {plan:Plan;cents:number}=>item.cents!==null).sort((a,b)=>a.cents-b.cents)[0];}
