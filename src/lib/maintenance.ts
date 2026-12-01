import {z} from 'zod';
export const jobKind=z.enum(['doctor','seo']);
export const flagSchema=z.object({path:z.string(),reason:z.string()});
export const faqSchema=z.array(z.object({question:z.string().min(5).max(300),answer:z.string().min(10).max(1000)})).max(5);
export function maintenancePeriod(kind:'doctor'|'seo',date=new Date()){
 if(kind==='doctor')return date.toISOString().slice(0,10);
 const day=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()));day.setUTCDate(day.getUTCDate()-((day.getUTCDay()+6)%7));return day.toISOString().slice(0,10);
}
export function confirmedBroken(status:number){return status===404||status===410;}
export function safeShopUrl(value:string,base:string){try{const url=new URL(value,base);const home=new URL(base);return url.protocol==='https:'&&url.origin===home.origin&&url.pathname.startsWith(home.pathname+'/')?url.href:null;}catch{return null;}}
export function faqJsonLd(faq:z.infer<typeof faqSchema>){return {'@context':'https://schema.org','@type':'FAQPage',mainEntity:faq.map(f=>({'@type':'Question',name:f.question,acceptedAnswer:{'@type':'Answer',text:f.answer}}))};}
