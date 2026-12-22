// Shared by the letter form and the server. Keep this file free of AI instructions: it ships to the browser.
export type LetterLanguage = "ar" | "en";

export const LANGUAGE_ERROR: Record<LetterLanguage, string> = {
  ar: "يرجى إدخال البيانات باللغة العربية لتتوافق مع لغة الخطاب",
  en: "Please enter all details in English to match the selected letter language",
};
export const ID_ERROR = "رقم الهوية أو الإقامة يجب أن يتكون من 10 أرقام ويبدأ بـ 1 أو 2";
export const NAME_ERROR: Record<LetterLanguage, string> = {
  ar: "يرجى إدخال اسم ثنائي حقيقي على الأقل (5 أحرف فأكثر) دون أرقام أو رموز أو أحرف مكررة",
  en: "Please enter a real name of at least two words and 5 letters, without digits, symbols or repeated letters",
};

export const latinDigits = (value: string) => value
  .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
  .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0));
export const arabicDigits = (value: string) => latinDigits(value).replace(/\d/g, d => String.fromCharCode(0x660 + Number(d)));

/** Arabic letters accept no Latin letters; English letters accept no Arabic script. */
export function matchesLanguage(text: string, language: LetterLanguage): boolean {
  return language === "en" ? !/\p{Script=Arabic}/u.test(text) : !/\p{Script=Latin}/u.test(text);
}

/** At least two real words, 5+ letters, letters only, no random repetition such as "ااا" or "aaa". */
export function validName(name: string): boolean {
  const value = name.trim();
  if (!/^[\p{L}\p{M}\s]+$/u.test(value)) return false;
  if (/(\p{L})\1\1/iu.test(value)) return false;
  const words = value.split(/\s+/).map(word => [...word.toLowerCase()]);
  if (words.length < 2 || words.some(word => word.length < 2 || new Set(word).size < 2)) return false;
  return value.replace(/[^\p{L}]/gu, "").length >= 5;
}

/** Saudi national ID or Iqama: exactly 10 digits starting with 1 or 2. */
export function validNationalId(id: string): boolean {
  return /^[12]\d{9}$/.test(latinDigits(id.trim()));
}

/** Field errors for a letter request; an empty object means the entered values are acceptable. */
export function letterFieldErrors(sender: Record<string, unknown>, mode: "letter" | "improve" = "letter"): Record<string, string> {
  const language: LetterLanguage = sender.language === "en" ? "en" : "ar";
  const text = (key: string) => typeof sender[key] === "string" ? (sender[key] as string).trim() : "";
  const errors: Record<string, string> = {};
  for (const key of ["full_name", "entity", "recipient_person", mode === "improve" ? "original_letter" : "details"]) {
    if (text(key) && !matchesLanguage(text(key), language)) errors[key] = LANGUAGE_ERROR[language];
  }
  if (text("full_name") && !errors.full_name && !validName(text("full_name"))) errors.full_name = NAME_ERROR[language];
  if (text("national_id") && !validNationalId(text("national_id"))) errors.national_id = ID_ERROR;
  if (Array.isArray(sender.attachments) && sender.attachments.some(item => typeof item === "string" && !matchesLanguage(item, language))) errors.attachments = LANGUAGE_ERROR[language];
  return errors;
}
