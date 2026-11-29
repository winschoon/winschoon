import {useEffect,useRef,useState} from 'react';
import {useSuspenseQuery} from '@tanstack/react-query';
import {Button} from '@/components/ui/button';
import {libraryAudioQuery} from '@/lib/library-queries';
import {activeReadingCue,isOriginalAudio,readingPart,readingSegmentSchema,readingTimelineSchema} from '@/lib/library-audio';
import type {ReadLang} from '@/lib/library';

export function ReadAlongPlayer({productId,language,pageUrl}:{productId:string;language:ReadLang;pageUrl:string}){
 const {data}=useSuspenseQuery(libraryAudioQuery(productId));
 const parts=data.filter(r=>r.language===language);
 const [selected,setSelected]=useState(pageUrl);
 const [time,setTime]=useState(0);
 const [failed,setFailed]=useState(false);
 const audio=useRef<HTMLAudioElement>(null);
 const text=useRef<HTMLDivElement>(null);
 const recording=parts.find(r=>r.page_url===selected)??parts.find(r=>r.page_url===pageUrl);
 const segmentsResult=readingSegmentSchema.array().safeParse(recording?.segments);
 const timelineResult=readingTimelineSchema.safeParse(recording?.timeline);
 const segments=segmentsResult.success?segmentsResult.data:[];
 const timeline=timelineResult.success?timelineResult.data:[];
 const cue=activeReadingCue(timeline,time);
 const active=timeline[cue]?.e??[];
 const src=recording?.audio_url&&isOriginalAudio(recording.audio_url)?recording.audio_url:null;
 const words={nl:{missing:'Stem komt binnenkort',part:'Deel',error:'De opname is nu niet bereikbaar.',source:'Originele leespagina'},en:{missing:'Voice coming soon',part:'Part',error:'The recording is currently unavailable.',source:'Original reading page'},ps:{missing:'غږ به ژر راشي',part:'برخه',error:'غږ اوس نه شي پرانیستل کېدای.',source:'اصلي لوستپاڼه'}}[language];
 useEffect(()=>{setSelected(pageUrl);setTime(0);setFailed(false);},[pageUrl,language]);
 useEffect(()=>{
  if(audio.current?.paused)return;
  const first=timeline[cue]?.e[0];if(first===undefined)return;
  const element=text.current?.querySelector(`[data-segment="${first}"]`);if(!element)return;
  const bounds=element.getBoundingClientRect();
  if(bounds.top<160||bounds.bottom>window.innerHeight-80)element.scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 },[cue,selected,timeline]);
 return <section className="mt-6" aria-label={language==='nl'?'Lees- en luisterspeler':'Read-along player'} dir={language==='ps'?'rtl':'ltr'}>
  {parts.length>1&&<div className="mb-4 flex flex-wrap gap-2">{parts.map(r=><Button key={r.page_url} variant={recording?.page_url===r.page_url?'default':'outline'} size="sm" aria-pressed={recording?.page_url===r.page_url} onClick={()=>{audio.current?.pause();setSelected(r.page_url);setTime(0);setFailed(false);}}>{words.part} {readingPart(r.page_url)}</Button>)}</div>}
  <div className="sticky top-4 z-10 border-y border-border bg-background py-3">
   {src?<audio key={src} ref={audio} src={src} controls preload="metadata" className="h-12 w-full" aria-label={language==='nl'?'Originele stemopname':'Original voice recording'} onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onSeeked={e=>setTime(e.currentTarget.currentTime)} onError={()=>setFailed(true)} onEnded={()=>{const next=parts[parts.findIndex(r=>r.page_url===recording?.page_url)+1];if(next){setSelected(next.page_url);setTime(0);setFailed(false);}}}/>:<p role="status" className="py-2 font-medium">{words.missing}</p>}
   {failed&&<p role="status" className="mt-2 text-sm text-destructive">{words.error}</p>}
  </div>
  <div ref={text} className="mx-auto mt-6 max-w-3xl space-y-4 text-lg leading-relaxed">{segments.map((segment,index)=>{
   const Tag=segment.tag;
   return <Tag key={index} data-segment={index} className={`scroll-mt-36 whitespace-pre-wrap rounded-sm px-3 py-2 ${segment.tag==='h2'?'text-2xl font-bold':''} ${active.includes(index)?'bg-reading-highlight text-reading-foreground':''}`}>{segment.text}</Tag>;
  })}</div>
  <a className="mt-6 inline-block text-sm text-muted-foreground underline" href={recording?.page_url??pageUrl} target="_blank" rel="noopener noreferrer">{words.source}</a>
 </section>;
}