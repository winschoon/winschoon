import {describe,it,expect} from 'vitest';
import {roleAllows} from '@/lib/shop-access';
describe('Per-shop team permissions',()=>{
 it('owner can view, edit and manage the team',()=>{expect(roleAllows('owner','read')).toBe(true);expect(roleAllows('owner','edit')).toBe(true);expect(roleAllows('owner','owner')).toBe(true);});
 it('editor can view and edit, but cannot manage owners or teams',()=>{expect(roleAllows('editor','read')).toBe(true);expect(roleAllows('editor','edit')).toBe(true);expect(roleAllows('editor','owner')).toBe(false);});
 it('viewer can view but cannot change anything',()=>{expect(roleAllows('viewer','read')).toBe(true);expect(roleAllows('viewer','edit')).toBe(false);expect(roleAllows('viewer','owner')).toBe(false);});
 it('unrelated accounts have no private access',()=>{expect(roleAllows(null,'read')).toBe(false);expect(roleAllows(null,'edit')).toBe(false);expect(roleAllows(null,'owner')).toBe(false);});
});