import {createServerFn} from '@tanstack/react-start';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
export const savePostMedia=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(d=>z.object({postId:z.string().uuid(),photo:z.string().max(7000000),video:z.string().max(14000000),videoMime:z.enum(['video/webm','video/mp4'])}).parse(d)).handler(async({context,data})=>{
 const {data:post}=await context.supabase.from('social_posts').select('id,shop_id,photo_path,video_path').eq('id',data.postId).single();if(!post)throw new Error('Geen toegang');
 const {data:shop}=await context.supabase.from('shops').select('owner_id').eq('id',post.shop_id).single();const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});if(!shop||(shop.owner_id!==context.userId&&!admin))throw new Error('Geen toegang');
 const photo=Uint8Array.from(atob(data.photo),c=>c.charCodeAt(0));const video=Uint8Array.from(atob(data.video),c=>c.charCodeAt(0));
 if(photo.length>5000000||video.length<1000||video.length>10000000||photo[0]!==137||photo[1]!==80||photo[2]!==78||photo[3]!==71)throw new Error('Ongeldige foto of bestand te groot');
 const webm=video[0]===26&&video[1]===69&&video[2]===223&&video[3]===163;const mp4=new TextDecoder().decode(video.slice(4,8))==='ftyp';if(!(data.videoMime==='video/webm'&&webm||data.videoMime==='video/mp4'&&mp4))throw new Error('Ongeldige video');
 const {supabaseAdmin:sb}=await import('@/integrations/supabase/client.server');const prefix=`${post.shop_id}/social/${post.id}/`;const photoPath=prefix+'photo.png';const videoPath=prefix+(webm?'video.webm':'video.mp4');
 const uploaded=await Promise.all([sb.storage.from('shop-media').upload(photoPath,photo,{contentType:'image/png',upsert:true}),sb.storage.from('shop-media').upload(videoPath,video,{contentType:data.videoMime,upsert:true})]);if(uploaded.some(r=>r.error))throw new Error('Media opslaan mislukt');
 const result=await sb.from('social_posts').update({photo_path:photoPath,video_path:videoPath}).eq('id',post.id);if(result.error)throw new Error('Post opslaan mislukt');return {ok:true};
});