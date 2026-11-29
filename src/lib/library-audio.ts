import {z} from 'zod';
export const readingSegmentSchema=z.object({tag:z.enum(['p','h2','li']),text:z.string().max(30000)});
export const readingTimelineSchema=z.array(z.object({s:z.number().finite().min(0),e:z.array(z.number().int().min(0)).max(1000)})).max(10000);
export type ReadingSegment=z.infer<typeof readingSegmentSchema>;
export type ReadingCue=z.infer<typeof readingTimelineSchema>[number];
export function isOriginalAudio(url:string){try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='schoonwin.nl'&&!u.port&&!u.username&&!u.password&&u.pathname.startsWith('/wp-content/uploads/')&&/\.mp3$/i.test(u.pathname)&&!u.search&&!u.hash;}catch{return false;}}
export function activeReadingCue(timeline:ReadingCue[],time:number){let active=-1;for(let i=0;i<timeline.length;i++){const cue=timeline[i];if(cue&&time+0.05>=cue.s)active=i;else break;}return active;}
export function readingPart(url:string){return Number(url.match(/-deel-(\d+)$/)?.[1]??1);}
export function readingFamily(url:string){return url.replace(/-deel-\d+$/,'');}