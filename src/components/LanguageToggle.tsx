import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/use-language";

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useLanguage();
  return <Button type="button" variant="outline" aria-label={t("switchAria")} lang={lang === "ar" ? "en" : "ar"} onClick={() => setLang(lang === "ar" ? "en" : "ar")} className={`min-h-11 shrink-0 text-sm ${compact ? "px-2.5" : "px-3"}`}>
    {!compact && <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />}{t("switchLabel")}
  </Button>;
}
