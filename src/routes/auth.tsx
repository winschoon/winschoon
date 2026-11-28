import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Inloggen of account maken - WINSCHOON" },
      { name: "description", content: "Log in of maak gratis een account om je webshop te beheren." },
      { property: "og:title", content: "Inloggen - WINSCHOON" },
      { property: "og:description", content: "Log in of maak gratis een account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "login" | "signup" | "forgot";

function AuthPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "");
    const password = String(f.get("password") ?? "");
    setBusy(true);
    setInfo(null);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/dashboard", replace: true });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: String(f.get("name") ?? "") } },
        });
        if (error) throw error;
        if (data.session) navigate({ to: "/dashboard", replace: true });
        else setInfo(t.checkEmail);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setInfo(t.resetSent);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Er ging iets mis");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "login" ? t.login : mode === "signup" ? t.signup : t.forgot;
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-[var(--radius)] border border-border bg-card p-6 shadow-soft">
          <div className="mb-6 grid grid-cols-2 rounded-full bg-secondary p-1 text-sm font-medium">
            <button type="button" onClick={() => setMode("login")} className={`rounded-full py-1.5 ${mode === "login" ? "bg-card shadow-sm" : ""}`}>{t.login}</button>
            <button type="button" onClick={() => setMode("signup")} className={`rounded-full py-1.5 ${mode === "signup" ? "bg-card shadow-sm" : ""}`}>{t.signup}</button>
          </div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {info ? (
            <p role="status" className="mt-4 rounded-[var(--radius)] bg-accent p-4 text-accent-foreground">{info}</p>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3">
              {mode === "signup" && <div><Label htmlFor="a-name">{t.name}</Label><Input id="a-name" name="name" autoComplete="name" /></div>}
              <div><Label htmlFor="a-email">{t.email}</Label><Input id="a-email" name="email" type="email" required autoComplete="email" /></div>
              {mode !== "forgot" && (
                <div><Label htmlFor="a-pass">{t.password}</Label><Input id="a-pass" name="password" type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} /></div>
              )}
              <Button type="submit" disabled={busy} className="w-full">{mode === "forgot" ? t.sendReset : title}</Button>
            </form>
          )}
          <div className="mt-4 text-center text-sm">
            {mode === "login" ? (
              <button type="button" className="text-muted-foreground underline" onClick={() => setMode("forgot")}>{t.forgot}</button>
            ) : mode === "forgot" ? (
              <button type="button" className="text-muted-foreground underline" onClick={() => setMode("login")}>{t.login}</button>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
