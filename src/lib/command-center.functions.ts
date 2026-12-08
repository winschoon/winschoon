import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isPlatformOwner } from "./quality";

/** Per-shop active product counts (physical vs digital) for the platform owner's command centre. Read-only. */
export const commandCenterShopStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: isAdmin } = await sb.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: { user } } = await sb.auth.getUser();
    if (!isPlatformOwner(user?.email, isAdmin === true, !!user?.email_confirmed_at)) return [];
    const { data: shops } = await sb.from("shops").select("id, name, slug").neq("slug", "pootzijde").order("name");
    return Promise.all((shops ?? []).map(async (s) => {
      const [phys, dig] = await Promise.all([
        sb.from("products").select("id", { count: "exact", head: true }).eq("shop_id", s.id).eq("active", true).eq("is_digital", false),
        sb.from("products").select("id", { count: "exact", head: true }).eq("shop_id", s.id).eq("active", true).eq("is_digital", true),
      ]);
      return { id: s.id, name: s.name, physical: phys.count ?? 0, digital: dig.count ?? 0 };
    }));
  });
