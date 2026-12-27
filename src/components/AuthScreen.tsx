import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SHLLogo } from "./SHLLogo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { authErrorMessage } from "@/lib/auth-errors";
import { WhySHL } from "./WhySHL";
import { PricingModal } from "./PricingModal";
import { LanguageToggle } from "./LanguageToggle";
import { useLanguage } from "@/hooks/use-language";

type Mode = "signin" | "signup" | "forgot";
const titles = { signin: "signIn", signup: "signUp", forgot: "recoverPassword" } as const;

export function AuthScreen() {
  const { t, lang, dir } = useLanguage();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  const go = (next: Mode) => { setMode(next); setStatus(null); };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setStatus(null);
    const address = email.trim().toLowerCase();
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setStatus({ text: t("recoverySent"), error: false });
      } else if (signup) {
        const { data, error } = await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (data.user && data.user.identities?.length === 0) throw { code: "user_already_exists" };
        if (!data.session) setStatus({ text: t("confirmSent"), error: false });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) throw error;
      }
    } catch (error) { setStatus({ text: authErrorMessage(error as { code?: string; message?: string; status?: number }, lang), error: true }); }
    finally { setBusy(false); }
  };
  const google = async () => {
    setBusy(true); setStatus(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin, extraParams: { prompt: "select_account" } });
      if (result.error) setStatus({ text: t("googleFailedApp"), error: true });
    } catch { setStatus({ text: t("googleFailedNetwork"), error: true }); }
    finally { setBusy(false); }
  };
  return <div className="min-h-[100dvh] bg-background" dir={dir}>
    <header className="border-b border-border px-3 py-3 sm:px-6"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
      <SHLLogo size="sm" />
      <nav aria-label={t("accountNav")} className="flex flex-wrap gap-2">
        <LanguageToggle />
        <Button variant={signup ? "outline" : "default"} className="min-h-11 px-3 text-sm" onClick={() => go("signin")}>{t("signIn")}</Button>
        <Button variant={signup ? "default" : "outline"} className="min-h-11 px-3 text-sm" onClick={() => go("signup")}>{t("signUpNew")}</Button>
        <PricingModal label={t("subscribe")} />
      </nav>
    </div></header>
    <section className="mx-auto max-w-2xl px-5 pt-8 pb-3 text-center"><h1 className="text-2xl font-semibold">{t("brand")}</h1><p className="mt-3 text-base leading-8 text-muted-foreground">{t("tagline")}</p></section>
    <div className="mx-auto max-w-2xl space-y-3 px-5 py-3"><WhySHL /></div>
    <main className="flex items-center justify-center p-5 pb-10">
    <section className="w-full max-w-sm space-y-6">
      <div className="flex justify-center"><SHLLogo size="lg" /></div>
      <h2 className="text-xl text-center font-semibold">{t(titles[mode])}</h2>
      {mode !== "forgot" && <Button variant="outline" className="w-full min-h-12" onClick={google} disabled={busy}>{t("continueGoogle")}</Button>}
      {mode === "forgot" && <p className="text-sm leading-7 text-muted-foreground">{t("forgotHint")}</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-2"><span>{t("email")}</span><Input dir="ltr" type="email" inputMode="email" autoCapitalize="none" autoComplete="email" required maxLength={255} value={email} onChange={e => setEmail(e.target.value)} className="min-h-12 text-base" /></label>
        {mode !== "forgot" && <label className="block space-y-2"><span>{t("password")}</span><Input dir="ltr" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={8} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} className="min-h-12 text-base" />{signup && <span className="block text-xs text-muted-foreground">{t("passwordMin")}</span>}</label>}
        <Button disabled={busy} className="w-full min-h-12" type="submit">{t(mode === "forgot" ? "sendRecovery" : signup ? "createAccount" : "enter")}</Button>
      </form>
      {status && <p role={status.error ? "alert" : "status"} className={status.error ? "field-error" : "text-sm leading-7 text-accent"}>{status.text}</p>}
      {mode === "signin" && <Button variant="link" className="w-full min-h-11" onClick={() => go("forgot")}>{t("forgotPassword")}</Button>}
      <Button variant="ghost" className="w-full min-h-12" onClick={() => go(signup || mode === "forgot" ? "signin" : "signup")}>{t(mode === "forgot" ? "backToSignIn" : signup ? "haveAccount" : "signUpNew")}</Button>
    </section>
  </main></div>;
}
