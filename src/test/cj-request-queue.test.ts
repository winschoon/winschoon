import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { webcrypto } from 'node:crypto';

const state=vi.hoisted(()=>({jobs:new Map<string,Record<string,unknown>>(),next:0,retry:0,failures:0}));
vi.mock('@/integrations/supabase/client.server',()=>({supabaseAdmin:{
  rpc:async(name:string,args?:{_seconds:number})=>{
    if(name==='cj_request_slot'){
      if(state.retry>Date.now())return {data:new Date(state.retry).toISOString(),error:null};
      const t=Math.max(Date.now(),state.next);state.next=t+1000;return {data:new Date(t).toISOString(),error:null};
    }
    state.failures++;state.retry=Date.now()+Math.max(args?._seconds??0,2**state.failures)*1000;
    return {data:new Date(state.retry).toISOString(),error:null};
  },
  from:(table:string)=>{
    let id='';let payload:Record<string,unknown>|null=null;
    const result=()=>{if(payload){if(table==='cj_request_jobs')state.jobs.set(id,{...state.jobs.get(id),...payload});else{state.retry=0;state.failures=0;}}return {data:state.jobs.get(id)??null,error:null};};
    const chain={select:()=>chain,eq:(_k:string,v:string)=>{id=v;return chain;},maybeSingle:async()=>result(),
      upsert:async(p:Record<string,unknown>)=>{state.jobs.set(String(p['id']),{...state.jobs.get(String(p['id'])),...p});return {error:null};},
      update:(p:Record<string,unknown>)=>{payload=p;return chain;},
      then:(resolve:(v:ReturnType<typeof result>)=>unknown)=>Promise.resolve(result()).then(resolve)};
    return chain;
  }
}}));
import { cjRequest, CjError } from '@/lib/cj-api.server';

describe('durable CJ request queue',()=>{
  beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-28T12:00:00Z'));vi.stubGlobal('crypto',webcrypto);state.jobs.clear();state.next=0;state.retry=0;state.failures=0;});
  afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
  it('starts supplier requests at least one second apart',async()=>{
    const times:number[]=[];vi.stubGlobal('fetch',vi.fn(async()=>{times.push(Date.now());return Response.json({code:200,data:[]});}));
    await cjRequest('first','test');const second=cjRequest('second','test');await vi.advanceTimersByTimeAsync(1000);await second;
    expect(times).toEqual([Date.parse('2026-11-28T12:00:00Z'),Date.parse('2026-11-28T12:00:01Z')]);
  });
  it('persists exponential 429 deadlines and refuses calls during cooldown',async()=>{
    const fetcher=vi.fn(async()=>Response.json({code:1600200,data:null},{status:429}));vi.stubGlobal('fetch',fetcher);
    await expect(cjRequest('first','test')).rejects.toBeInstanceOf(CjError);expect(state.retry-Date.now()).toBe(2000);
    await expect(cjRequest('first','test')).rejects.toBeInstanceOf(CjError);expect(fetcher).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);await expect(cjRequest('first','test')).rejects.toBeInstanceOf(CjError);expect(state.retry-Date.now()).toBe(4000);
  });
  it('returns a completed checkpoint on resume without calling CJ again',async()=>{
    const fetcher=vi.fn(async()=>Response.json({code:200,data:{pid:'exact-product'}}));vi.stubGlobal('fetch',fetcher);
    expect(await cjRequest('product/query?pid=exact-product','test',undefined,'same-run')).toEqual({pid:'exact-product'});
    expect(await cjRequest('product/query?pid=exact-product','test',undefined,'same-run')).toEqual({pid:'exact-product'});
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});