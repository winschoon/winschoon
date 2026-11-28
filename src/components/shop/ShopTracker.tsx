import { useEffect } from 'react';
import { useLocation } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
export function trackShop(shopId: string, kind: 'view'|'heartbeat'|'cart'|'error', path: string) {
  let visitor = sessionStorage.getItem('winschoon-visitor');
  if (!visitor) { visitor=crypto.randomUUID(); sessionStorage.setItem('winschoon-visitor',visitor); }
  void supabase.rpc('record_shop_activity',{ _shop: shopId, _visitor: visitor, _path: path.slice(0,250), _kind: kind }).then(({error})=>{if(error)console.warn('Activity could not be recorded');});
}
export function ShopTracker({ shopId }: { shopId: string }) {
  const path = useLocation({select:(l)=>l.pathname});
  useEffect(() => {
    trackShop(shopId,'view',path);
    const heartbeat = setInterval(() => { if(document.visibilityState==='visible') trackShop(shopId,'heartbeat',path); },30000);
    const onError = () => trackShop(shopId,'error',path);
    window.addEventListener('error',onError);
    return () => { clearInterval(heartbeat); window.removeEventListener('error',onError); };
  },[shopId,path]);
  return null;
}
