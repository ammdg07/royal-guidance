import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAccount } from "@/hooks/use-account";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, LogOut, Save } from "lucide-react";
import { normalizeProfileNumber, profileFieldErrors, profileSchema, type ProfileField } from "@/lib/profile-validation";
import { useLanguage } from "@/hooks/use-language";
import { ID_ERRORS, MOBILE_ERROR } from "../../supabase/functions/_shared/letter-validation";

export function AccountSettings({ open, onOpenChange, onCleared }: { open: boolean; onOpenChange: (open: boolean) => void; onCleared: () => void }) {
  const { profile, user, saveProfile } = useAccount();
  const { t, lang, dir } = useLanguage();
  const [draft, setDraft] = useState(profile);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [overflow, setOverflow] = useState<Partial<Record<ProfileField, boolean>>>({});
  const overflowErrors = Object.fromEntries(Object.keys(overflow).map(key => [key, key === "mobile" ? MOBILE_ERROR[lang] : ID_ERRORS[lang]])) as Partial<Record<ProfileField, string>>;
  const errors = { ...(submitted ? profileFieldErrors(draft, lang) : {}), ...overflowErrors };
  useEffect(() => { setDraft(profile); setSubmitted(false); setOverflow({}); }, [profile, open]);
  useEffect(() => { setStatus(""); }, [open]);
  const update = (key: ProfileField, value: string) => {
    setStatus("");
    const cleaned = key === "full_name" ? value : normalizeProfileNumber(value);
    if (key !== "full_name" && cleaned.length > 10) {
      setOverflow(previous => ({ ...previous, [key]: true }));
      return;
    }
    setOverflow(previous => { const next = { ...previous }; delete next[key]; return next; });
    setDraft(previous => ({ ...previous, [key]: cleaned }));
  };
  const save = async () => {
    setSubmitted(true); setStatus("");
    if (busy || !user || Object.keys({ ...profileFieldErrors(draft), ...overflow }).length) return;
    const normalized = profileSchema.parse(draft);
    setBusy(true); try { await saveProfile({ ...draft, ...normalized }); setStatus(t("settingsSaved")); }
    catch { setStatus(t("saveFailed")); } finally { setBusy(false); }
  };
  const clear = async () => {
    if (!user || !window.confirm(t("confirmClearHistory"))) return;
    setBusy(true);
    try {
      const results = await Promise.all([supabase.from("letters").delete().eq("user_id", user.id), supabase.from("conversations").delete().eq("user_id", user.id)]);
      if (results.some(r => r.error)) throw new Error();
      onCleared(); setStatus(t("historyCleared"));
    } catch { setStatus(t("clearFailed")); } finally { setBusy(false); }
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent dir={dir} className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{t("settings")}</DialogTitle></DialogHeader>
    <form noValidate onSubmit={event => { event.preventDefault(); void save(); }} className="space-y-4">
    {([['full_name', t('fullName')], ['national_id', t('nationalId')], ['mobile', t('mobile')]] as const).map(([key, label]) => <label key={key} className="block space-y-2"><span>{label}</span><Input value={draft[key]} aria-label={label} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `settings-${key}-error` : undefined} disabled={busy} inputMode={key === "full_name" ? "text" : "numeric"} maxLength={key === "full_name" ? 100 : 10} dir={key === "full_name" ? "auto" : "ltr"} onChange={e => update(key, e.target.value)} onPaste={event => {
      if (key === "full_name") return;
      event.preventDefault();
      const input = event.currentTarget;
      const value = draft[key];
      update(key, value.slice(0, input.selectionStart ?? value.length) + event.clipboardData.getData("text") + value.slice(input.selectionEnd ?? value.length));
    }} className="min-h-12 text-base" />{errors[key] && <p id={`settings-${key}-error`} role="alert" className="field-error">{errors[key]}</p>}</label>)}
    <p className="text-xs text-muted-foreground">{t("settingsConsent")}</p>
    <p className="text-xs text-muted-foreground">{t("settingsOptional")}</p>
    <Button type="submit" disabled={busy} className="min-h-12 w-full"><Save className="w-4 h-4" />{t("save")}</Button>
    </form>
    <Button variant="destructive" onClick={clear} disabled={busy} className="min-h-12"><Trash2 className="w-4 h-4" />{t("clearHistory")}</Button>
    <Button variant="outline" onClick={() => supabase.auth.signOut()} className="min-h-12"><LogOut className="w-4 h-4" />{t("signOut")}</Button>
    {status && <p role="status" className="text-sm">{status}</p>}
  </DialogContent></Dialog>;
}