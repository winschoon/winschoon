import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { useSessionUser } from "@/hooks/use-session";

export const Route = createFileRoute("/auth")({
  head: () => ({
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&display=swap" }],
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
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const user = useSessionUser();
  useEffect(() => {
    if (user && mode !== "forgot") void navigate({ to: "/dashboard", replace: true });
  }, [user, mode, navigate]);
  const [info, setInfo] = useState<string | null>(null);

  function changeMode(next: Mode) {
    setMode(next);
    setInfo(null);
    setEmailOpen(next === "forgot");
  }

  async function socialSignIn(provider: "google" | "lovable") {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth`,
        ...(provider === "google" ? { extraParams: { prompt: "select_account" } } : {}),
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (data.user) await navigate({ to: "/dashboard", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t.login);
    } finally {
      setBusy(false);
    }
  }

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
          options: { emailRedirectTo: window.location.origin, data: { display_name: String(f.get("name") ?? ""), locale: lang } },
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
            <Button variant="ghost" type="button" onClick={() => changeMode("login")} className={`rounded-full py-1.5 ${mode === "login" ? "bg-card shadow-sm" : ""}`}>{t.login}</Button>
            <Button variant="ghost" type="button" onClick={() => changeMode("signup")} className={`rounded-full py-1.5 ${mode === "signup" ? "bg-card shadow-sm" : ""}`}>{t.signup}</Button>
          </div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {mode !== "forgot" && (
            <div className="mt-6 space-y-3">
              <Button type="button" variant="outline" disabled={busy} className="google-sign-in h-12 w-full gap-2.5 px-3" onClick={() => void socialSignIn("google")}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                {lang === "nl" ? "Inloggen met Google" : lang === "en" ? "Sign in with Google" : lang === "fa" ? "با Google وارد شوید" : "د Google سره ننوتل"}
              </Button>
              <Button type="button" variant="ghost" size="sm" disabled={busy} aria-expanded={emailOpen} className="w-full text-muted-foreground" onClick={() => setEmailOpen(!emailOpen)}>
                {lang === "nl" ? "Doorgaan met e-mail" : lang === "en" ? "Continue with email" : lang === "fa" ? "ادامه با ایمیل" : "د برېښنالیک سره دوام"}
              </Button>
            </div>
          )}
          {info ? (
            <p role="status" className="mt-4 rounded-[var(--radius)] bg-accent p-4 text-accent-foreground">{info}</p>
          ) : (emailOpen || mode === "forgot") ? (
            <form onSubmit={submit} className="mt-4 space-y-3">
              {mode === "signup" && <div><Label htmlFor="a-name">{t.name}</Label><Input id="a-name" name="name" autoComplete="name" /></div>}
              <div><Label htmlFor="a-email">{t.email}</Label><Input id="a-email" name="email" type="email" required autoComplete="email" /></div>
              {mode !== "forgot" && (
                <div><Label htmlFor="a-pass">{t.password}</Label><Input id="a-pass" name="password" type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} /></div>
              )}
              <Button type="submit" disabled={busy} className="w-full">{mode === "forgot" ? t.sendReset : title}</Button>
            </form>
          ) : null}
          {mode !== "forgot" && <Button type="button" variant="ghost" size="sm" disabled={busy} className="mt-4 w-full text-muted-foreground" onClick={() => void socialSignIn("lovable")}><LovableMark />{lang === "nl" ? "Doorgaan met Lovable" : lang === "en" ? "Continue with Lovable" : lang === "fa" ? "ادامه با Lovable" : "د Lovable سره دوام"}</Button>}
          <div className="mt-4 text-center text-sm">
            {mode === "login" ? (
              <Button variant="ghost" type="button" className="text-muted-foreground underline" onClick={() => changeMode("forgot")}>{t.forgot}</Button>
            ) : mode === "forgot" ? (
              <Button variant="ghost" type="button" className="text-muted-foreground underline" onClick={() => changeMode("login")}>{t.login}</Button>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
