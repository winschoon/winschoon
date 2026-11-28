import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";

export function SignOut() {
  const { t } = useLang();
  const qc = useQueryClient();
  const nav = useNavigate();
  return <Button variant="ghost" size="sm" onClick={async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/auth", replace: true });
  }}>{t.logout}</Button>;
}
