import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SHLLogo } from "@/components/SHLLogo";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";
import { authErrorMessage } from "@/lib/auth-errors";
import { useLanguage } from "@/hooks/use-language";
import { LanguageToggle } from "@/components/LanguageToggle";

const ResetPassword = () => {
  const { user, loading } = useAccount();
  const navigate = useNavigate();
  const { t, lang, dir } = useLanguage();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError("");
    if (password !== repeat) { setError(t("passwordsDiffer")); return; }
    setBusy(true);
    try {
      const { error: failure } = await supabase.auth.updateUser({ password });
      if (failure) throw failure;
      navigate("/", { replace: true });
    } catch (failure) { setError(authErrorMessage(failure as { code?: string; message?: string }, lang)); }
    finally { setBusy(false); }
  };
  return <main className="min-h-[100dvh] bg-background flex items-center justify-center p-5" dir={dir}>
    <section className="w-full max-w-sm space-y-6">
      <div className="flex justify-end"><LanguageToggle /></div>
      <div className="flex justify-center"><SHLLogo size="lg" /></div>
      <h1 className="text-xl text-center font-semibold">{t("newPasswordTitle")}</h1>
      {loading ? <p className="text-center text-muted-foreground">{t("checkingLink")}</p> : !user ? <div className="space-y-4 text-center">
        <p role="alert" className="field-error">{t("recoveryInvalid")}</p>
        <Button asChild className="min-h-12 w-full"><Link to="/">{t("backToSignIn")}</Link></Button>
      </div> : <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-2"><span>{t("newPassword")}</span><Input dir="ltr" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} className="min-h-12 text-base" /></label>
        <label className="block space-y-2"><span>{t("confirmPassword")}</span><Input dir="ltr" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={repeat} onChange={e => setRepeat(e.target.value)} className="min-h-12 text-base" /></label>
        {error && <p role="alert" className="field-error">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full min-h-12">{t("savePassword")}</Button>
      </form>}
    </section>
  </main>;
};
export default ResetPassword;
