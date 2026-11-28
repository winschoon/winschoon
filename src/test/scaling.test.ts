import {describe,it,expect} from 'vitest';
import {BATCH_SIZE,HEALTH_DAYS,canStartBatch,batchSlotHours} from '@/lib/scaling';
describe('Manual ten-shop scaling',()=>{
 it('each batch contains exactly ten slots',()=>{expect(BATCH_SIZE).toBe(10);expect(()=>batchSlotHours(11)).toThrow();expect(()=>batchSlotHours(0)).toThrow();});
 it('requires seven complete healthy days',()=>{expect(HEALTH_DAYS).toBe(7);expect(canStartBatch({status:'waiting_gate',completed:10,health:{ready:false}})).toBe(false);expect(canStartBatch({status:'waiting_gate',completed:10,health:{ready:true}})).toBe(true);});
 it('never starts a next batch while creating, preparing or paused',()=>{for(const status of ['creating','preparing','paused'])expect(canStartBatch({status,completed:10,health:{ready:true}})).toBe(false);});
 it('incomplete batches cannot unlock another ten shops',()=>{expect(canStartBatch({status:'waiting_gate',completed:9,health:{ready:true}})).toBe(false);expect(canStartBatch(undefined)).toBe(false);});
 it('spreads exactly ten slots over one day at two-hour intervals',()=>{expect(Array.from({length:10},(_,i)=>batchSlotHours(i+1))).toEqual([0,2,4,6,8,10,12,14,16,18]);});
});
