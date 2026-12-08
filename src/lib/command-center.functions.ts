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

/** Latest activity per automation signal, so the owner sees at a glance when something stopped. Read-only. */
export const commandCenterAutomation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const { data: isAdmin } = await sb.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: { user } } = await sb.auth.getUser();
    if (!isPlatformOwner(user?.email, isAdmin === true, !!user?.email_confirmed_at)) return [];
    const { data: own } = await sb.from("shops").select("id").neq("slug", "pootzijde");
    const ids = (own ?? []).map((s) => s.id);
    if (!ids.length) return [];
    const [product, cj, quality, social, visit] = await Promise.all([
      sb.from("products").select("created_at").in("shop_id", ids).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      sb.from("cj_runs").select("created_at").in("shop_id", ids).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      sb.from("shop_quality_checks").select("finished_at").in("shop_id", ids).not("finished_at", "is", null).order("finished_at", { ascending: false }).limit(1).maybeSingle(),
      sb.from("social_publish_receipts").select("published_at").in("shop_id", ids).order("published_at", { ascending: false }).limit(1).maybeSingle(),
      sb.from("page_views").select("created_at").in("shop_id", ids).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    return [
      { label: "Nieuw product toegevoegd (CJ / n8n)", at: product.data?.created_at ?? null, maxHours: 26 },
      { label: "CJ-verwerking", at: cj.data?.created_at ?? null, maxHours: 26 },
      { label: "Dagelijkse winkelcontrole", at: quality.data?.finished_at ?? null, maxHours: 36 },
      { label: "Post via Marketingcentrum (n8n-posts tellen hier niet mee)", at: social.data?.published_at ?? null, maxHours: 24 * 30 },
      { label: "Laatste bezoeker in een winkel", at: visit.data?.created_at ?? null, maxHours: 26 },
    ];
  });
