import { useEffect, useRef, useState } from "react";
import { Send, FileText, MessageCircle, Menu, Settings, FilePenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";
import { shouldSendOnKey, validLetterRequest, type LetterRequest } from "@/lib/composer";
import type { LetterData } from "@/lib/letter";
import { LetterPreview } from "./LetterPreview";
import { WhySHL } from "./WhySHL";
import { LanguageToggle } from "./LanguageToggle";
import { useLanguage } from "@/hooks/use-language";
import { localizedServerText, translate, type TranslationKey } from "@/lib/translations";
import { entityAddressee, toneIssues } from "../../supabase/functions/_shared/letter-rules";
import { letterFieldErrors, normalizeNationalId, normalizeMobile, MOBILE_ERROR } from "../../supabase/functions/_shared/letter-validation";

const JOB_ATTACHMENT_PRESETS = { ar: ["السيرة الذاتية", "صورة المؤهل العلمي", "شهادات الخبرة", "شهادات الدورات"], en: ["Curriculum vitae", "Copy of qualification", "Experience certificates", "Training certificates"] };
const ATTACHMENT_PRESETS = { ar: ["صورة الهوية الوطنية", "تقرير طبي", "مشهد راتب", "صك إعالة"], en: ["Copy of National ID", "Medical report", "Salary certificate", "Dependency deed"] };

interface Message { id: string; role: "user" | "assistant"; content: string; display?: string; letter?: LetterData; letter_id?: string; unlocked?: boolean }
export function ChatInterface({ onMenu, onSettings, selected, reset, onSaved }: {
  onMenu: () => void; onSettings: () => void; selected: { id: string; kind: "letter" | "conversation" } | null; reset: number; onSaved: () => void;
}) {
  const { user, profile } = useAccount();
  const { t, lang } = useLanguage();
  const [mode, setMode] = useState<"consultation" | "letter" | "improve">("consultation");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [mobileTooLong, setMobileTooLong] = useState(false);
  const [status, setStatus] = useState("");
  const [conversation, setConversation] = useState<string | null>(null);
  const [sender, setSender] = useState<LetterRequest>({ full_name: "", national_id: "", mobile: "", entity: "", details: "", recipient_person: "", official_stamp: false, language: lang, page_length: "auto" });
  const [attachOn, setAttachOn] = useState(false);
  const [customAttachment, setCustomAttachment] = useState("");
  const attachments = sender.attachments || [];
  const toggleAttachment = (item: string) => setSender({ ...sender, attachments: attachments.includes(item) ? attachments.filter(a => a !== item) : [...attachments, item] });
  const english = sender.language === "en";
  const fieldDir = english ? "ltr" : "rtl";
  const cover = mode === "letter" && sender.letter_type === "cover_letter";
  const request: LetterRequest = { ...sender, mobile: normalizeMobile(sender.mobile), attachments: attachOn && attachments.length ? attachments : undefined,
    ...(cover ? { details: "", official_stamp: false, legal_support: false, witnesses: false, email: sender.email?.trim() || undefined } : { job_title: undefined, education: undefined, experience: undefined, summary: undefined, email: undefined }) };
  const letterText = (key: TranslationKey) => translate(english ? "en" : "ar", key);
  const allErrors = mode === "consultation" ? {} : letterFieldErrors(request as unknown as Record<string, unknown>, mode, lang);
  if (mode !== "consultation" && mobileTooLong) allErrors.mobile = MOBILE_ERROR[lang];
  const errors = Object.fromEntries(Object.entries(allErrors).filter(([key]) => submitted || (key === "mobile" && mobileTooLong) || Boolean(request[key]?.toString().trim())));
  const updateMobile = (value: string) => {
    const mobile = normalizeMobile(value);
    setMobileTooLong(mobile.length > 10);
    if (mobile.length > 10) return;
    setSender(prev => ({ ...prev, mobile }));
  };
  const fieldError = (key: string) => errors[key] ? <p role="alert" className="field-error">{errors[key]}</p> : null;
  const issues = toneIssues(cover ? `${sender.experience || ""} ${sender.summary || ""}` : mode === "improve" ? sender.original_letter || "" : sender.details);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { setSender(prev => ({ ...prev, full_name: profile.full_name, national_id: profile.national_id, mobile: profile.mobile })); }, [profile]);
  // The letter language follows the site language; the form still lets the user pick another one.
  useEffect(() => { setSender(prev => prev.language === lang ? prev : { ...prev, language: lang, attachments: [] }); }, [lang]);
  useEffect(() => { setMessages([]); setConversation(null); setStatus(""); setInput(""); }, [reset]);
  useEffect(() => {
    if (!selected) return;
    let live = true;
    setStatus("");
    (async () => {
      if (selected.kind === "letter") {
        const { data, error } = await supabase.functions.invoke("letter-access", { body: { action: "read", letter_id: selected.id } });
        if (!live) return;
        if (error) { setStatus(t("letterLoadFailed")); return; }
        setMode("letter"); setMessages([{ id: selected.id, role: "assistant", content: data.letter.subject, letter: data.letter, letter_id: data.letter_id, unlocked: data.unlocked }]);
      } else {
        const { data, error } = await supabase.from("conversations").select("messages").eq("id", selected.id).single();
        if (!live) return;
        if (error) { setStatus(t("chatLoadFailed")); return; }
        setMode("consultation"); setConversation(selected.id); setMessages(data.messages as unknown as Message[]);
      }
    })();
    return () => { live = false; };
  }, [selected]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages, busy]);
  const send = async () => {
    if (busy || !user) return;
    if (mode !== "consultation") {
      setSubmitted(true);
      const validationErrors = letterFieldErrors(request as unknown as Record<string, unknown>, mode);
      if (mobileTooLong || Object.keys(validationErrors).length > 0 || !validLetterRequest(request, mode)) return;
    } else if (!input.trim()) return;
    const text = mode !== "consultation" ? `الجهة: ${sender.entity}\n${sender.recipient_person?.trim() ? `الشخص الموجّه إليه الخطاب أو صفته: ${sender.recipient_person.trim()}\n` : ""}الاسم: ${sender.full_name}\nالهوية: ${sender.national_id}\nالجوال: ${sender.mobile}\n${mode === "improve" ? `الخطاب المراد تدقيقه: ${sender.original_letter}` : `تفاصيل الطلب: ${sender.details}`}` : input;
    const display = cover ? ([["companyName", sender.entity], ["jobTitle", sender.job_title], ["summaryName", sender.full_name], ["summaryMobile", sender.mobile], ["education", sender.education], ["experience", sender.experience], ["applySummary", sender.summary], ["contactEmail", sender.email]] as [TranslationKey, string | undefined][]).filter(([, value]) => value?.trim()).map(([key, value]) => `${t(key)}: ${value!.trim()}`).join("\n") : mode !== "consultation" ? `${t("summaryEntity")}: ${sender.entity}\n${sender.recipient_person?.trim() ? `${t("summaryRecipient")}: ${sender.recipient_person.trim()}\n` : ""}${t("summaryName")}: ${sender.full_name}\n${t("summaryId")}: ${sender.national_id}\n${t("summaryMobile")}: ${sender.mobile}\n${mode === "improve" ? `${t("summaryOriginal")}: ${sender.original_letter}` : `${t("summaryDetails")}: ${sender.details}`}` : undefined;
    const history: Message[] = [...messages, { id: crypto.randomUUID(), role: "user", content: text, display }];
    setMessages(history); setInput(""); setBusy(true); setStatus("");
    try {
      const { data, error } = await supabase.functions.invoke("ai-chat", { body: { mode, sender: mode !== "consultation" ? { ...request, letter_type: mode === "letter" ? sender.letter_type || "general" : undefined } : undefined, messages: history.filter(m => !m.letter).map(m => ({ role: m.role, content: m.content })) } });
      if (error) {
        const details = error.context && typeof error.context.json === "function" ? await error.context.json() : null;
        throw new Error(localizedServerText(details?.error, lang, t("serviceFailed")));
      }
      const result: Message = { id: crypto.randomUUID(), role: "assistant", content: data.content || data.letter?.subject || "", letter: data.letter, letter_id: data.letter_id, unlocked: data.unlocked };
      const updated = [...history, result]; setMessages(updated);
      if (data.notice) setStatus(t("legalNotice"));
      if (mode === "consultation") {
        const id = conversation || crypto.randomUUID();
        const { error: saveError } = await supabase.from("conversations").upsert({ id, user_id: user.id, title: text.slice(0, 80), messages: JSON.parse(JSON.stringify(updated)) });
        if (saveError) setStatus(t("chatSaveFailed")); else setConversation(id);
      }
      onSaved();
    } catch (e) { setStatus(e instanceof Error ? e.message : t("requestFailed")); }
    finally { setBusy(false); }
  };
  return <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-background">
    <header className="shrink-0 border-b border-border p-2 sm:p-4">
      <div className="flex items-center justify-between gap-2 max-w-4xl mx-auto">
        <Button variant="ghost" size="icon" aria-label={t("menu")} onClick={onMenu} className="min-h-12 min-w-12"><Menu className="w-5 h-5" /></Button>
        <h1 className="min-w-0 flex-1 text-center font-semibold text-sm sm:text-lg">{t("appTitle")}</h1>
        <div className="flex shrink-0 items-center gap-1"><LanguageToggle compact /><Button variant="ghost" size="icon" aria-label={t("settings")} onClick={onSettings} className="min-h-12 min-w-12"><Settings className="w-5 h-5" /></Button></div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-4xl mx-auto mt-2">
        <Button variant={mode === "consultation" ? "default" : "outline"} onClick={() => setMode("consultation")} className="flex-1 min-h-12"><MessageCircle className="w-4 h-4" />{t("modeConsultation")}</Button>
        <Button variant={mode === "letter" ? "premium" : "outline"} onClick={() => setMode("letter")} className="flex-1 min-h-12"><FileText className="w-4 h-4" />{t("modeLetter")}</Button>
        <Button variant={mode === "improve" ? "premium" : "outline"} onClick={() => setMode("improve")} className="col-span-2 sm:col-span-1 min-h-12 whitespace-normal"><FilePenLine className="w-4 h-4 shrink-0" />{t("modeImprove")}</Button>
      </div>
    </header>
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5">
      <div className="max-w-4xl mx-auto space-y-5">
        {!messages.length && <section className="border-b border-border pb-5"><h2 className="text-xl font-semibold">{t("brand")}</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">{t("tagline")}</p></section>}
        {!messages.length && mode === "consultation" && <WhySHL />}
        {mode !== "consultation" && <form noValidate onSubmit={e => {
          e.preventDefault();
          setSubmitted(true);
          const validationErrors = letterFieldErrors(request as unknown as Record<string, unknown>, mode);
          if (mobileTooLong || Object.keys(validationErrors).length > 0 || !validLetterRequest(request, mode)) return;
          send();
        }} onKeyDown={e => { if (e.key === " " && e.target instanceof HTMLButtonElement) e.preventDefault(); }} className="space-y-4 pb-5 border-b border-border">
          <h2 className="font-semibold text-lg">{t(mode === "improve" ? "modeImprove" : cover ? "coverData" : "letterData")}</h2>
          {mode === "letter" && <div className="space-y-2"><label id="letter-type-label" className="text-sm">{t("letterType")}</label><Select value={sender.letter_type || "general"} onValueChange={value => { if (value === "general" || value === "cover_letter") setSender({ ...sender, letter_type: value, attachments: [] }); }}><SelectTrigger aria-labelledby="letter-type-label" className="min-h-12"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="general">{t("typeGeneral")}</SelectItem><SelectItem value="cover_letter">{t("typeCover")}</SelectItem></SelectContent></Select>{sender.letter_type === "cover_letter" && <p className="text-xs text-muted-foreground leading-6">{t("coverHint")}</p>}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([['full_name', cover ? t('fullName') : t('fieldFullName')], ['national_id', cover ? `${t('fieldNationalId')} ${t('optional')}` : t('fieldNationalId')], ['mobile', t('mobile')], ['entity', cover ? t('companyName') : t('fieldEntity')]] as const).map(([key, label]) => <label key={key} className="block space-y-2"><span className="text-sm">{label}</span><Input required={!(cover && key === "national_id")} aria-label={label} value={sender[key]} onChange={e => key === "mobile" ? updateMobile(e.target.value) : setSender({ ...sender, [key]: key === "national_id" ? normalizeNationalId(e.target.value) : e.target.value })} onPaste={key === "mobile" ? e => { e.preventDefault(); const input = e.currentTarget; const value = input.value.slice(0, input.selectionStart ?? 0) + e.clipboardData.getData("text") + input.value.slice(input.selectionEnd ?? input.value.length); updateMobile(value); } : undefined} inputMode={key === "national_id" || key === "mobile" ? "numeric" : "text"} maxLength={key === "mobile" ? 10 : 300} dir={key === "national_id" || key === "mobile" ? "ltr" : fieldDir} aria-invalid={Boolean(errors[key])} className={`min-h-12 text-base${errors[key] ? " border-destructive" : ""}`} />{fieldError(key)}</label>)}
          </div>
          {cover && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([['job_title', 'jobTitle', 'jobTitlePlaceholder', 200], ['education', 'education', 'educationPlaceholder', 300]] as const).map(([key, label, hint, limit]) => <label key={key} className="block space-y-2"><span className="text-sm">{t(label)}</span><Input required aria-label={t(label)} value={sender[key] || ""} maxLength={limit} onChange={e => setSender({ ...sender, [key]: e.target.value })} placeholder={letterText(hint)} dir={fieldDir} aria-invalid={Boolean(errors[key])} className={`min-h-12 text-base${errors[key] ? " border-destructive" : ""}`} />{fieldError(key)}</label>)}
            <label className="block space-y-2 sm:col-span-2"><span className="text-sm">{t("experience")}</span><textarea aria-label={t("experience")} maxLength={4000} value={sender.experience || ""} onChange={e => setSender({ ...sender, experience: e.target.value })} placeholder={letterText("experiencePlaceholder")} dir={fieldDir} aria-invalid={Boolean(errors.experience)} className={`w-full rounded-md border bg-background p-3 text-base min-h-32 resize-y focus:outline-none focus:ring-2 focus:ring-ring ${errors.experience ? "border-destructive" : "border-input"}`} />{fieldError("experience")}</label>
            <label className="block space-y-2 sm:col-span-2"><span className="text-sm">{t("applySummary")} <span className="text-muted-foreground">{t("optional")}</span></span><textarea aria-label={t("applySummary")} maxLength={2000} value={sender.summary || ""} onChange={e => setSender({ ...sender, summary: e.target.value })} dir={fieldDir} aria-invalid={Boolean(errors.summary)} className={`w-full rounded-md border bg-background p-3 text-base min-h-24 resize-y focus:outline-none focus:ring-2 focus:ring-ring ${errors.summary ? "border-destructive" : "border-input"}`} />{fieldError("summary")}</label>
            <label className="block space-y-2 sm:col-span-2"><span className="text-sm">{t("contactEmail")} <span className="text-muted-foreground">{t("optional")}</span></span><Input type="text" inputMode="email" autoCapitalize="none" autoComplete="email" aria-label={t("contactEmail")} value={sender.email || ""} maxLength={255} onChange={e => setSender({ ...sender, email: e.target.value })} placeholder="name@example.com" dir="ltr" aria-invalid={Boolean(errors.email)} className={`min-h-12 text-base${errors.email ? " border-destructive" : ""}`} />{fieldError("email")}</label>
          </div>}
          {!cover && sender.entity.trim() && !sender.recipient_person?.trim() && sender.language !== "en" && <p className="text-xs text-muted-foreground">{t("suggestedTitle")} <span className="text-foreground" dir="rtl">{entityAddressee(sender.entity)}</span></p>}
          <label className="block space-y-2"><span className="text-sm">{t("recipientPerson")} <span className="text-muted-foreground">{t("optional")}</span></span><Input value={sender.recipient_person || ""} onChange={e => setSender({ ...sender, recipient_person: e.target.value })} placeholder={english ? "His Excellency the Minister / The General Manager" : "معالي الوزير / سعادة المدير العام / فلان بن فلان"} dir={fieldDir} aria-invalid={Boolean(errors.recipient_person)} className={`min-h-12 text-base${errors.recipient_person ? " border-destructive" : ""}`} />{fieldError("recipient_person")}</label>
          {!cover && <div className="flex items-center gap-3"><Checkbox id="official-stamp" checked={sender.official_stamp === true} onCheckedChange={checked => setSender({ ...sender, official_stamp: checked === true })} /><label htmlFor="official-stamp" className="cursor-pointer py-2 text-sm leading-6">{t("officialStamp")}</label></div>}
          <div className="border-y border-border py-4 space-y-3">
            <h3 className="text-sm font-semibold">{t("draftingOptions")}</h3>
            <div className="space-y-2"><label id="letter-language-label" className="text-sm">{t("letterLanguage")}</label><Select value={sender.language || "ar"} onValueChange={value => { if (value === "ar" || value === "en") setSender({ ...sender, language: value, attachments: [] }); }}><SelectTrigger aria-labelledby="letter-language-label" className="min-h-12"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ar">{t("formalArabic")}</SelectItem><SelectItem value="en">{t("formalEnglish")}</SelectItem></SelectContent></Select></div>
            <div className="space-y-2"><label id="page-length-label" className="text-sm leading-7">{t("pageQuestion")}</label><Select value={sender.page_length || "auto"} onValueChange={value => { if (value === "multi" || value === "single" || value === "auto") setSender({ ...sender, page_length: value }); }}><SelectTrigger aria-labelledby="page-length-label" className="min-h-12 h-auto whitespace-normal text-start"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="multi">{t("pageMulti")}</SelectItem><SelectItem value="single">{t("pageSingle")}</SelectItem><SelectItem value="auto">{t("pageAuto")}</SelectItem></SelectContent></Select></div>
            {!cover && <div className="flex items-start gap-3"><Checkbox id="legal-support" className="mt-3 shrink-0" checked={sender.legal_support === true} onCheckedChange={checked => setSender({ ...sender, legal_support: checked === true })} /><label htmlFor="legal-support" className="cursor-pointer py-2 text-sm leading-7">{t("legalSupport")} <span className="text-xs text-muted-foreground">{t("legalExample")}</span></label></div>}
            {!cover && <div className="flex items-center gap-3"><Checkbox id="witnesses" checked={sender.witnesses === true} onCheckedChange={checked => setSender({ ...sender, witnesses: checked === true })} /><label htmlFor="witnesses" className="cursor-pointer py-2 text-sm leading-6">{t("witnesses")}</label></div>}
            <div className="flex items-center gap-3"><Checkbox id="attachments" checked={attachOn} onCheckedChange={checked => setAttachOn(checked === true)} /><label htmlFor="attachments" className="cursor-pointer py-2 text-sm leading-6">{t("attachments")}</label></div>
            {attachOn && <div className="space-y-2">
              <div className="flex flex-wrap gap-2">{[...new Set([...(cover ? JOB_ATTACHMENT_PRESETS : ATTACHMENT_PRESETS)[english ? "en" : "ar"], ...attachments])].map(item => <Button key={item} type="button" size="sm" variant={attachments.includes(item) ? "default" : "outline"} aria-pressed={attachments.includes(item)} onClick={() => toggleAttachment(item)} className="min-h-10">{item}</Button>)}</div>
              <div className="flex gap-2"><Input value={customAttachment} maxLength={200} onChange={e => setCustomAttachment(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); const v = customAttachment.trim(); if (v && !attachments.includes(v)) setSender({ ...sender, attachments: [...attachments, v] }); setCustomAttachment(""); } }} placeholder={english ? "Other attachment…" : "مرفق آخر…"} dir={fieldDir} className="min-h-12 min-w-0 text-base" /><Button type="button" variant="outline" className="min-h-12" disabled={!customAttachment.trim() || attachments.length >= 15} onClick={() => { const v = customAttachment.trim(); if (!attachments.includes(v)) setSender({ ...sender, attachments: [...attachments, v] }); setCustomAttachment(""); }}>{t("add")}</Button></div>
              {fieldError("attachments")}
            </div>}
          </div>
          {!cover && <label className="block space-y-2"><span className="text-sm">{t(mode === "improve" ? "originalLetter" : "requestDetails")}</span><textarea required aria-label={t(mode === "improve" ? "originalLetter" : "requestDetails")} maxLength={8000} value={mode === "improve" ? sender.original_letter || "" : sender.details} onChange={e => setSender({ ...sender, [mode === "improve" ? "original_letter" : "details"]: e.target.value })} onKeyDown={e => { if (shouldSendOnKey(e.key, e.shiftKey, e.nativeEvent.isComposing)) { e.preventDefault(); send(); } }} dir={fieldDir} aria-invalid={Boolean(errors[mode === "improve" ? "original_letter" : "details"])} className={`w-full rounded-md border bg-background p-3 text-base min-h-40 resize-y focus:outline-none focus:ring-2 focus:ring-ring ${errors[mode === "improve" ? "original_letter" : "details"] ? "border-destructive" : "border-input"}`} />{fieldError(mode === "improve" ? "original_letter" : "details")}</label>}
          {issues.length > 0 && <p role="note" className="rounded-md border border-accent/40 bg-accent/10 p-3 text-sm leading-7">{t("toneNote", { words: issues.join("، ") })}</p>}
          {Object.keys(errors).length > 0 && <p role="alert" className="field-error">{t("fixFields")} {Object.values(errors)[0]}</p>}
          <Button type="submit" disabled={busy} className="min-h-12 w-full sm:w-auto"><FileText className="w-4 h-4" />{t(mode === "improve" ? "submitImprove" : cover ? "submitCover" : "submitLetter")}</Button>
        </form>}
        {!messages.length && mode === "consultation" && <p className="text-muted-foreground pt-6">{t("greeting")}</p>}
        {messages.map(message => message.letter && message.letter_id ? <LetterPreview key={message.id} letter={message.letter} letterId={message.letter_id} unlocked={message.unlocked} onUnlock={onSaved} /> :
          <div key={message.id} className={message.role === "user" ? "bg-primary/10 border border-primary/20 rounded-lg p-3 whitespace-pre-wrap break-words" : "whitespace-pre-wrap break-words leading-8"} dir="auto">{message.display || message.content}</div>)}
        {busy && <p role="status" className="text-muted-foreground">{t("preparing")}</p>}
        {status && <p role="alert" className="text-accent text-sm">{status}</p>}
        <div ref={end} />
      </div>
    </div>
    {mode === "consultation" && <div className="composer shrink-0 border-t border-border p-2 sm:p-4 bg-background">
      <div className="max-w-4xl mx-auto flex items-end gap-2">
        <textarea aria-label={t("yourMessage")} value={input} onChange={e => { setInput(e.target.value); e.target.style.height = "auto"; e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`; }} onKeyDown={e => { if (shouldSendOnKey(e.key, e.shiftKey, e.nativeEvent.isComposing)) { e.preventDefault(); send(); } }} placeholder={t("composerPlaceholder")} rows={2} className="flex-1 min-w-0 bg-secondary border border-input rounded-lg p-3 text-base resize-none max-h-40 focus:outline-none focus:ring-2 focus:ring-ring" />
        <Button aria-label={t("send")} size="icon" onKeyDown={e => { if (e.key === " ") e.preventDefault(); }} onClick={send} disabled={busy || !input.trim()} className="min-h-12 min-w-12"><Send className="w-5 h-5" /></Button>
      </div>
    </div>}
  </main>;
}
