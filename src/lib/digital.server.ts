import { generateResponse } from './gemini.server';
import {PDFDocument,StandardFonts} from 'pdf-lib';
import {z} from 'zod';
const output=z.object({title:z.string().min(1).max(200),description:z.string().max(2000),content:z.string().min(20).max(100000)});
export async function generateDigital(input:{prompt:string;format:'pdf'|'app';language:string}){
 const res=await generateResponse({model:'google/gemini-3.1-flash-lite',instructions:'Create complete, original digital products, never just descriptions. Do not copy existing books. For PDF use clear plain text with headings, exercises, fill-in lines and actual useful content. For app return a complete standalone HTML document with CSS and vanilla JS, no network requests, no external scripts, no storage, no forms sending data, no downloads, no navigation. Content language follows the request. Return the title, short product description, and full content.',input:[{role:'user',content:`Language: ${input.language}. Format: ${input.format}. Product requested: ${input.prompt}`}],text:{format:{type:'json_schema',name:'digital_product',strict:true,schema:{type:'object',additionalProperties:false,required:['title','description','content'],properties:{title:{type:'string'},description:{type:'string'},content:{type:'string'}}}}}});
 const text=res.output.flatMap(o=>o.type==='message'?o.content:[]).map(c=>c.type==='output_text'?c.text:'').join('');
 return output.parse(JSON.parse(text));
}
export async function printablePdf(title:string,content:string){
 const pdf=await PDFDocument.create();const font=await pdf.embedFont(StandardFonts.Helvetica);pdf.setTitle(title);
 let page=pdf.addPage([595.28,841.89]);let y=790;
 const safe=(s:string)=>s.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,'-').replace(/[^\x20-\x7E\u00A0-\u00FF]/g,' ');
 for(const paragraph of safe(`${title}\n\n${content}`).split('\n')){
  const words=paragraph.split(' ');let line='';const lines:string[]=[];
  for(const word of words){const next=line?`${line} ${word}`:word;if(font.widthOfTextAtSize(next,11)>490&&line){lines.push(line);line=word;}else line=next;}lines.push(line);
  for(const text of lines){if(y<55){page=pdf.addPage([595.28,841.89]);y=790;}page.drawText(text,{x:50,y,size:11,font});y-=17;}
  y-=5;
 }
 return pdf.save();
}
