import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';
import { loadZorgkastReading } from '@/lib/zorgkast-reading';
import { zorgkastReadingFamilies } from '@/lib/zorgkast-readings';
import { activeReadingCue, readingPart } from '@/lib/library-audio';
import type { LibraryProduct, ReadLang } from '@/lib/library';
import { LibraryDownloadButton } from './LibraryDownloadButton';

const words = {
  nl:{title:'Gratis lezen en luisteren',part:'Deel',book:'Boek',loading:'Bestaande leesversie laden…',error:'De bestaande leesversie is nu niet bereikbaar.',retry:'Opnieuw proberen',missing:'Geen bestaande opname gevonden voor dit leesdeel.',back:'Terug naar het boek',audioError:'De bestaande opname is nu niet bereikbaar.',source:'Originele leesversie'},
  en:{title:'Read and listen for free',part:'Part',book:'Book',loading:'Loading the existing reading edition…',error:'The existing reading edition is currently unavailable.',retry:'Try again',missing:'No existing recording found for this part.',back:'Back to the book',audioError:'The existing recording is currently unavailable.',source:'Original reading edition'},
  ps:{title:'وړیا لوستل او اورېدل',part:'برخه',book:'کتاب',loading:'شته لوستپاڼه راځي…',error:'شته لوستپاڼه اوس نه شي پرانیستل کېدای.',retry:'بیا هڅه وکړئ',missing:'د دې برخې شته غږیزه ثبت ونه موندل شوه.',back:'کتاب ته بېرته',audioError:'شته غږیزه ثبت اوس نه شي پرانیستل کېدای.',source:'اصلي لوستپاڼه'},
};
export function ZorgkastReader({product}:{product:LibraryProduct}) {
  const {lang}=useLang();
  const [language,setLanguage]=useState<ReadLang>(lang==='fa'?'nl':lang);
  const [book,setBook]=useState(0);const [part,setPart]=useState(1);
  const [time,setTime]=useState(0);const [audioFailed,setAudioFailed]=useState(false);
  const audio=useRef<HTMLAudioElement>(null);
  const families=zorgkastReadingFamilies(product.title);const family=families[book]!;
  const copy=words[language];
  const query=useQuery({queryKey:['zorgkast-reading',family,language,part],queryFn:()=>loadZorgkastReading(family,language,part),staleTime:3600000,retry:false,enabled:!!family&&typeof window!=='undefined'});
  const data=query.data;const cue=activeReadingCue(data?.timeline??[],time);const active=data?.timeline[cue]?.e??[];
  useEffect(()=>{setTime(0);setAudioFailed(false);},[family,language,part]);
  const parts=[...new Set([part,...(data?.parts??[]).map(readingPart)])].sort((a,b)=>a-b);
  return <main className="mx-auto max-w-4xl px-4 py-10" dir={language==='ps'?'rtl':'ltr'}>
    <Link to="/s/$slug/bibliotheek/$handle" params={{slug:'zorgkast',handle:product.handle}} className="underline">{copy.back}</Link>
    <p className="mt-5 font-semibold text-primary">{copy.title}</p><h1 className="mt-2 text-3xl font-bold" dir="auto">{product.title}</h1>
    <div className="mt-6 flex flex-wrap gap-2" aria-label="Lees- en luistertaal">{([['nl','Nederlands'],['en','English'],['ps','پښتو']] as const).map(([code,label])=><Button key={code} variant={language===code?'default':'outline'} aria-pressed={language===code} onClick={()=>{audio.current?.pause();setLanguage(code);setPart(1);}}>{label}</Button>)}</div>
    {families.length>1&&<div className="mt-4 flex flex-wrap gap-2">{families.map((key,index)=><Button key={key} variant={book===index?'default':'outline'} onClick={()=>{audio.current?.pause();setBook(index);setPart(1);}}>{copy.book} {index+1}</Button>)}</div>}
    {query.isPending?<p role="status" className="mt-8">{copy.loading}</p>:query.isError?<div role="alert" className="mt-8"><p>{copy.error}</p><Button className="mt-3" onClick={()=>query.refetch()}>{copy.retry}</Button></div>:data&&<>
      <nav className="mt-5 flex flex-wrap gap-2" aria-label={copy.part}>{parts.map(number=><Button key={number} size="sm" variant={part===number?'default':'outline'} aria-current={part===number?'page':undefined} onClick={()=>{audio.current?.pause();setPart(number);}}>{copy.part} {number}</Button>)}</nav>
      <div className="sticky top-0 z-10 mt-6 border-y bg-background py-3">{data.audio_url?<audio key={data.audio_url} ref={audio} src={data.audio_url} controls preload="metadata" className="w-full" onTimeUpdate={event=>setTime(event.currentTarget.currentTime)} onSeeked={event=>setTime(event.currentTarget.currentTime)} onError={()=>setAudioFailed(true)}/>:<p role="status">{copy.missing}</p>}{audioFailed&&<p role="status" className="mt-2">{copy.audioError}</p>}</div>
      <article lang={language} className="mt-6 space-y-4 text-lg leading-relaxed">{data.segments.map((segment,index)=>{const Tag=segment.tag;return <Tag key={index} className={`rounded px-3 py-2 whitespace-pre-wrap ${Tag==='h2'?'text-2xl font-bold':''} ${active.includes(index)?'bg-reading-highlight text-reading-foreground':''}`}>{segment.text}</Tag>;})}</article>
      <nav className="mt-8 flex flex-wrap gap-2" aria-label={copy.part}>{parts.map(number=><Button key={number} variant={part===number?'default':'outline'} onClick={()=>{audio.current?.pause();setPart(number);window.scrollTo({top:0,behavior:'smooth'});}}>{copy.part} {number}</Button>)}</nav>
      <a href={data.url} target="_blank" rel="noopener noreferrer" className="mt-6 block text-sm underline">{copy.source}</a>
    </>}
    <div className="mt-8 border-t pt-6"><LibraryDownloadButton product={product} slug="zorgkast"/></div>
  </main>;
}
