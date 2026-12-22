import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SHLLogo } from "./SHLLogo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { authErrorMessage } from "@/lib/auth-errors";
import { WhySHL } from "./WhySHL";
import { PricingModal } from "./PricingModal";

type Mode = "signin" | "signup" | "forgot";
const titles: Record<Mode, string> = { signin: "تسجيل الدخول", signup: "إنشاء حساب", forgot: "استعادة كلمة المرور" };

export function AuthScreen() {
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
        setStatus({ text: "إن كان هذا البريد مسجّلاً لدينا فستصلك رسالة تتضمن رابط تعيين كلمة مرور جديدة. تحقّق أيضاً من مجلد الرسائل غير المرغوب فيها.", error: false });
      } else if (signup) {
        const { data, error } = await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (data.user && data.user.identities?.length === 0) throw { code: "user_already_exists" };
        if (!data.session) setStatus({ text: "أرسلنا رابط تأكيد إلى بريدك الإلكتروني. افتحه لتفعيل الحساب ثم سجّل الدخول، وتحقّق من مجلد الرسائل غير المرغوب فيها.", error: false });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: address, password });
        if (error) throw error;
      }
    } catch (error) { setStatus({ text: authErrorMessage(error as { code?: string; message?: string; status?: number }), error: true }); }
    finally { setBusy(false); }
  };
  const google = async () => {
    setBusy(true); setStatus(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin, extraParams: { prompt: "select_account" } });
      if (result.error) setStatus({ text: "تعذّر تسجيل الدخول عبر Google. إن كنت تفتح الموقع من داخل تطبيق آخر فافتحه في متصفح Chrome أو Safari ثم حاول مجدداً.", error: true });
    } catch { setStatus({ text: "تعذّر تسجيل الدخول عبر Google. تحقّق من اتصال الإنترنت ثم حاول مجدداً.", error: true }); }
    finally { setBusy(false); }
  };
  return <div className="min-h-[100dvh] bg-background" dir="rtl">
    <header className="border-b border-border px-3 py-3 sm:px-6"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
      <SHLLogo size="sm" />
      <nav aria-label="الحساب" className="flex flex-wrap gap-2">
        <Button variant={signup ? "outline" : "default"} className="min-h-11 px-3 text-sm" onClick={() => go("signin")}>تسجيل الدخول</Button>
        <Button variant={signup ? "default" : "outline"} className="min-h-11 px-3 text-sm" onClick={() => go("signup")}>إنشاء حساب جديد</Button>
        <PricingModal label="الاشتراك" />
      </nav>
    </div></header>
    <section className="mx-auto max-w-2xl px-5 pt-8 pb-3 text-center"><h1 className="text-2xl font-semibold">منصة سهل</h1><p className="mt-3 text-base leading-8 text-muted-foreground">منصة ذكية لصياغة المعاريض والخطابات الرسمية الموجّهة للجهات الحكومية والخاصة بدقة وسرعة.</p></section>
    <div className="mx-auto max-w-2xl space-y-3 px-5 py-3"><WhySHL /></div>
    <main className="flex items-center justify-center p-5 pb-10">
    <section className="w-full max-w-sm space-y-6">
      <div className="flex justify-center"><SHLLogo size="lg" /></div>
      <h2 className="text-xl text-center font-semibold">{titles[mode]}</h2>
      {mode !== "forgot" && <Button variant="outline" className="w-full min-h-12" onClick={google} disabled={busy}>المتابعة باستخدام Google</Button>}
      {mode === "forgot" && <p className="text-sm leading-7 text-muted-foreground">أدخل بريدك الإلكتروني وسنرسل لك رابطاً لتعيين كلمة مرور جديدة.</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-2"><span>البريد الإلكتروني</span><Input dir="ltr" type="email" inputMode="email" autoCapitalize="none" autoComplete="email" required maxLength={255} value={email} onChange={e => setEmail(e.target.value)} className="min-h-12 text-base" /></label>
        {mode !== "forgot" && <label className="block space-y-2"><span>كلمة المرور</span><Input dir="ltr" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={8} maxLength={72} required value={password} onChange={e => setPassword(e.target.value)} className="min-h-12 text-base" />{signup && <span className="block text-xs text-muted-foreground">8 أحرف على الأقل.</span>}</label>}
        <Button disabled={busy} className="w-full min-h-12" type="submit">{mode === "forgot" ? "إرسال رابط الاستعادة" : signup ? "إنشاء الحساب" : "دخول"}</Button>
      </form>
      {status && <p role={status.error ? "alert" : "status"} className={status.error ? "field-error" : "text-sm leading-7 text-accent"}>{status.text}</p>}
      {mode === "signin" && <Button variant="link" className="w-full min-h-11" onClick={() => go("forgot")}>نسيت كلمة المرور؟</Button>}
      <Button variant="ghost" className="w-full min-h-12" onClick={() => go(signup || mode === "forgot" ? "signin" : "signup")}>{mode === "forgot" ? "العودة إلى تسجيل الدخول" : signup ? "لديك حساب؟ تسجيل الدخول" : "إنشاء حساب جديد"}</Button>
    </section>
  </main></div>;
}
