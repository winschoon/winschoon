export function socialProductScore(p:{price_cents:number;cj_cost_cents:number|null;cj_shipping_cents:number|null;cj_stock:number|null;delivery_days:number|null}){return (p.price_cents-(p.cj_cost_cents??p.price_cents)-(p.cj_shipping_cents??0))+Math.min(p.cj_stock??0,100)*10-(p.delivery_days??90)*10;}
export function nextSocialSlot(importDay:string){
  const next=new Date(importDay+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);const day=next.toISOString().slice(0,10);
  const slot=new Date(day+'T16:00:00Z');const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Amsterdam',hour:'2-digit',hourCycle:'h23'}).format(slot));if(hour!==18)slot.setUTCHours(17);
  return {day,scheduledAt:slot.toISOString()};
}