import { pageMeta } from "@/lib/metadata";
import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/reset-password")({
  head: () => pageMeta("Nieuw wachtwoord - WINSCHOON","Herstel je Winschoon-wachtwoord."),
  component: ResetPage,
});

function ResetPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [recovery,setRecovery]=useState(false);
  useEffect(()=>{const hash=new URLSearchParams(window.location.hash.slice(1));if(hash.get('type')==='recovery'){setRecovery(true);sessionStorage.setItem('winschoon-recovery','true');}else setRecovery(sessionStorage.getItem('winschoon-recovery')==='true');},[]);
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-14">
        <form
          className="space-y-3 rounded-[var(--radius)] border border-border bg-card p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            const password = String(new FormData(e.currentTarget).get("password") ?? "");
            if(!recovery){toast.error("Open the recovery link from your email.");return;}
            setBusy(true);
            const { error } = await supabase.auth.updateUser({ password });
            setBusy(false);
            if (error) { toast.error(error.message); return; }
            sessionStorage.removeItem("winschoon-recovery");
            toast.success("Wachtwoord opgeslagen");
            navigate({ to: "/dashboard", replace: true });
          }}
        >
          <h1 className="text-2xl font-bold">{t.newPassword}</h1>
          <div><Label htmlFor="r-pass">{t.newPassword}</Label><Input id="r-pass" name="password" type="password" minLength={8} required autoComplete="new-password" /></div>
          <Button type="submit" disabled={busy || !recovery} className="w-full">{t.savePassword}</Button>
        </form>
      </main>
    </div>
  );
}
