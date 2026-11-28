import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Film, Loader2 } from 'lucide-react';
type Props = { name: string; price: string; image: string | null; logo: string | null; color: string; shop: string; caption: string; autoRender?:boolean; savedVideo?:string; onRendered?:(photo:Blob,video:Blob)=>Promise<void> };
function loadImage(src: string | null) { return new Promise<HTMLImageElement | null>(res => { if (!src) return res(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, zoom = 1) { const s = Math.max(w / img.width, h / img.height) * zoom; const iw = img.width * s, ih = img.height * s; ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); }
function drawLogo(ctx: CanvasRenderingContext2D, image: HTMLImageElement) { const scale=Math.min(310/image.width,70/image.height); ctx.fillStyle='#fff';ctx.fillRect(35,30,340,100);ctx.drawImage(image,50,45,image.width*scale,image.height*scale); }
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, lines = 3) { const words = text.split(' '); let line = '', n = 0; for (const w of words) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > max && line) { ctx.fillText(line, x, y + n * lh); line = w; if (++n >= lines) return; } else line = t; } ctx.fillText(line, x, y + n * lh); }
async function drawSquare(c: HTMLCanvasElement, p: Props) {
  const ctx = c.getContext('2d');if(!ctx)throw new Error('Canvas niet beschikbaar'); c.width = 1080; c.height = 1080; const [img, logo] = await Promise.all([loadImage(p.image), loadImage(p.logo)]);
  ctx.fillStyle = p.color; ctx.fillRect(0, 0, 1080, 1080); if (img) cover(ctx, img, 0, 0, 1080, 1080);
  const g = ctx.createLinearGradient(0, 600, 0, 1080); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = g; ctx.fillRect(0, 600, 1080, 480);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 64px sans-serif'; wrap(ctx, p.name, 60, 880, 760, 72, 2); ctx.font = 'bold 56px sans-serif'; ctx.fillText(p.price, 60, 1030);
  ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(940, 940, 100, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('NIEUW', 940, 955); ctx.textAlign = 'start';
  if (logo) drawLogo(ctx,logo); else { ctx.fillStyle = '#fff'; ctx.font = 'bold 44px sans-serif'; ctx.fillText(p.shop, 60, 100); }
}
export function PostStudio(p: Props) {
  const square = useRef<HTMLCanvasElement>(null); const [video, setVideo] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');const started=useRef(false);
  useEffect(() => { if (square.current) void drawSquare(square.current, p); }, [p.name, p.price, p.image, p.logo, p.color]);
  useEffect(()=>{if(p.autoRender&&!p.savedVideo&&!started.current){started.current=true;void makeVideo();}},[p.autoRender,p.savedVideo]);
  useEffect(()=>()=>{if(video)URL.revokeObjectURL(video);},[video]);
  async function makeVideo() {
    setBusy(true); setErr(''); setVideo(null);
    try {
      if (typeof MediaRecorder === 'undefined') throw new Error('Je browser kan geen video maken. Probeer Chrome of Edge.');
      const c = document.createElement('canvas'); c.width = 720; c.height = 1280; const ctx = c.getContext('2d');if(!ctx)throw new Error('Canvas niet beschikbaar'); const [img, logo] = await Promise.all([loadImage(p.image), loadImage(p.logo)]);
      const audio = new AudioContext(); const dest = audio.createMediaStreamDestination(); const gain = audio.createGain(); gain.gain.value = 0.08; gain.connect(dest);
      const notes = [262, 330, 392, 523, 392, 330, 294, 349, 440, 349]; notes.forEach((f, i) => { const o = audio.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(gain); o.start(audio.currentTime + i * 0.6); o.stop(audio.currentTime + i * 0.6 + 0.55); });
      ctx.fillStyle=p.color;ctx.fillRect(0,0,720,1280);
      const canvasStream=c.captureStream(30);
      // A suspended audio track prevents Chromium's recorder from receiving video frames.
      const stream = new MediaStream([...canvasStream.getVideoTracks(), ...(audio.state==='running'?dest.stream.getAudioTracks():[])]);
      const type = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) ?? 'video/webm';
      const rec = new MediaRecorder(stream, { mimeType: type }); const chunks: Blob[] = []; rec.ondataavailable = e => chunks.push(e.data);
      const done = new Promise<void>(r => { rec.onstop = () => r(); }); rec.start(200);
      const start = performance.now(); const dur = 6000;
      await new Promise<void>(resolve => { const frame = () => { const t = (performance.now() - start) / dur; if (t >= 1) return resolve(); ctx.fillStyle = p.color; ctx.fillRect(0, 0, 720, 1280); if (img) cover(ctx, img, 0, 160, 720, 720, 1 + t * 0.15); ctx.fillStyle = '#fff'; ctx.font = 'bold 54px sans-serif'; ctx.globalAlpha = Math.min(1, t * 4); wrap(ctx, p.name, 50, 980, 620, 62, 2); ctx.font = 'bold 64px sans-serif'; ctx.globalAlpha = Math.min(1, Math.max(0, t * 4 - 1)); ctx.fillText(p.price, 50, 1160); ctx.globalAlpha = 1; if (logo) drawLogo(ctx,logo); else { ctx.font = 'bold 40px sans-serif'; ctx.fillText(p.shop, 50, 100); } requestAnimationFrame(frame); }; frame(); });
      rec.stop(); await done;stream.getTracks().forEach(t=>t.stop()); await audio.close();
      const clip=new Blob(chunks,{type});if(clip.size<1000)throw new Error('Video bevat geen beeld; klik op Maak video om opnieuw te renderen.');setVideo(URL.createObjectURL(clip));
      if(p.onRendered&&square.current){await drawSquare(square.current,p);const photo=await new Promise<Blob>((resolve,reject)=>square.current?.toBlob(b=>b?resolve(b):reject(new Error('Foto maken mislukt')),'image/png'));await p.onRendered(photo,clip);}
    } catch (e) { setErr(e instanceof Error ? e.message : 'Video maken mislukt'); } finally { setBusy(false); }
  }
  const videoUrl=video??p.savedVideo;
  return <div className="grid gap-4 sm:grid-cols-2"><div><canvas ref={square} className="aspect-square w-full rounded-lg border border-border" aria-label={`Fotopost voor ${p.name}`} /><Button className="mt-2" variant="outline" size="sm" onClick={() => { const a = document.createElement('a'); a.href = square.current?.toDataURL('image/png') ?? ''; a.download = 'post.png'; a.click(); }}><Download />Foto downloaden</Button></div><div>{videoUrl ? <video src={videoUrl} controls className="aspect-[9/16] max-h-96 w-auto rounded-lg border border-border" /> : <div className="flex aspect-[9/16] max-h-96 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">Korte video (6 sec)</div>}<div className="mt-2 flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={busy} onClick={() => void makeVideo()}>{busy ? <Loader2 className="animate-spin" /> : <Film />}{busy ? 'Video maken…' : 'Maak video'}</Button>{videoUrl && <Button asChild size="sm" variant="outline"><a href={videoUrl} download="video.webm"><Download />Video downloaden</a></Button>}</div>{err && <p className="mt-1 text-sm text-destructive">{err}</p>}</div></div>;
}
