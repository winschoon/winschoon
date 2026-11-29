import {parseDocument} from 'htmlparser2';
import {isReadUrl} from './library';
import {isOriginalAudio,readingFamily,readingTimelineSchema,type ReadingSegment} from './library-audio';
type Node={type:string;name?:string;attribs?:Record<string,string>;data?:string;children?:Node[]};
function walk(node:Node,visit:(node:Node)=>void){visit(node);for(const child of node.children??[])walk(child,visit);}
function text(node:Node):string{if(node.type==='text')return node.data??'';if(node.name==='script'||node.name==='style')return '';if(node.name==='br')return '\n';return (node.children??[]).map(text).join('');}
export function parseOriginalReading(html:string,pageUrl:string){
 const root=parseDocument(html) as Node;let reader:Node|undefined;let content:Node|undefined;let audio:Node|undefined;const segments:ReadingSegment[]=[];const parts=new Set<string>();
 walk(root,n=>{if(n.attribs?.['id']==='wl-lezer')reader=n;});
 if(reader)walk(reader,n=>{if(n.attribs?.['class']?.split(/\s+/).includes('wl-tekst'))content=n;});
 walk(root,n=>{if(n.name==='audio'&&n.attribs?.['data-sync']!==undefined&&!audio)audio=n;});
 if(content)walk(content,n=>{if(n.name==='p'||n.name==='h2'||n.name==='li')segments.push({tag:n.name,text:text(n).trim()});});
 if(reader)walk(reader,n=>{if(n.name!=='a'||!n.attribs?.['href'])return;try{const u=new URL(n.attribs['href'],pageUrl).href;if(isReadUrl(u)&&readingFamily(u)===readingFamily(pageUrl))parts.add(u);}catch{/* Invalid external link. */}});
 const raw=audio?.attribs?.['src']??audio?.children?.find(n=>n.name==='source')?.attribs?.['src']??'';
 const audioUrl=isOriginalAudio(raw)?raw:null;
 let parsed:unknown=[];try{parsed=JSON.parse(audio?.attribs?.['data-sync']??'[]');}catch{/* Never substitute synthesized speech. */}
 const result=readingTimelineSchema.safeParse(parsed);
 const timeline=result.success&&result.data.every((c,i,a)=>c.e.every(e=>e<segments.length)&&(i===0||c.s>=(a[i-1]?.s??0)))?result.data:[];
 return {audio_url:audioUrl,segments,timeline,parts:[...parts]};
}