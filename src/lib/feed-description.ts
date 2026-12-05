/** Catalogue descriptions must contain product facts, not checkout/advertising or external destinations. */
export function factualDescription(description:string|null,title:string){
 const text=(description??'').replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi,'').replace(/<\/(?:p|div|li|h[1-6])>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
 const lines=text.split(/\n+|(?<=[.!?])\s+/).filter(line=>!/(?:https?:\/\/|www\.|\b[\w-]+\.(?:nl|com|be|eu)\b|\b(?:betaal|betalen|betaling|ideal|bancontact|checkout|korting|bestel nu|koop nu|shop nu|ontdek nu|gratis verzending|schoonwin|winschoon)\b)/i.test(line));
 return lines.join(' ').replace(/\s+/g,' ').trim().slice(0,5000)||title;
}
