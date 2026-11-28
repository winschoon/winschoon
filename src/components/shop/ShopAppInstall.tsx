import { AppInstall } from '@/components/site/AppInstall';
import { useShopEditor } from './ShopEditor';
import type { PublicShop } from '@/lib/public.functions';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { canSendShopOffer } from '@/lib/app-push.functions';
import { useSessionUser } from '@/hooks/use-session';
export function ShopAppInstall({ shop }: { shop: PublicShop }) {
  const { editing } = useShopEditor();
  const user = useSessionUser();
  const check = useServerFn(canSendShopOffer);
  const allowed = useQuery({ queryKey: ['can-send-offer', shop.id, user?.id], queryFn: () => check({ data: { shopId: shop.id } }), enabled: editing && !!user });
  return <AppInstall name={shop.name} shopId={shop.id} slug={shop.slug} canSend={editing && allowed.data === true} />;
}