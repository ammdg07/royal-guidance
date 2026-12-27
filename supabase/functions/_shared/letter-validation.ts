// Shared by the letter form and the server. Keep this file free of AI instructions: it ships to the browser.
export type LetterLanguage = "ar" | "en";

export const LANGUAGE_ERROR: Record<LetterLanguage, string> = {
  ar: "يرجى إدخال البيانات باللغة العربية لتتوافق مع لغة الخطاب",
  en: "Please enter all details in English to match the selected letter language",
};
export const ID_ERROR = "رقم الهوية أو الإقامة يجب أن يتكون من 10 أرقام ويبدأ بـ 1 أو 2";
export const MOBILE_ERROR: Record<LetterLanguage, string> = {
  ar: "رقم الجوال غير صحيح، يجب أن يبدأ بـ 05 ويتكون من 10 أرقام",
  en: "Invalid phone number. Must start with 05 and be 10 digits",
};
export const NAME_ERROR: Record<LetterLanguage, string> = {
  ar: "يرجى إدخال اسم من كلمتين على الأقل، كل كلمة حرفان فأكثر، دون أرقام أو رموز أو تكرار الحرف ثلاث مرات متتالية",
  en: "Please enter at least two name words, each with two or more letters, without digits, symbols or three consecutive repeated letters",
};

/** Messages in the interface language: [interface language][letter language]. */
const MISMATCH: Record<LetterLanguage, Record<LetterLanguage, string>> = {
  ar: { ar: LANGUAGE_ERROR.ar, en: "يرجى إدخال البيانات باللغة الإنجليزية لتتوافق مع لغة الخطاب" },
  en: { ar: "Please enter all details in Arabic to match the selected letter language", en: LANGUAGE_ERROR.en },
};
export const ID_ERRORS: Record<LetterLanguage, string> = { ar: ID_ERROR, en: "ID or Iqama number must be exactly 10 digits and start with 1 or 2" };
export const REQUIRED_ERROR: Record<LetterLanguage, string> = { ar: "يرجى تعبئة هذا الحقل.", en: "This field is required." };

export const EMAIL_ERROR: Record<LetterLanguage, string> = {
  ar: "صيغة البريد الإلكتروني غير صحيحة، مثال: name@example.com",
  en: "Invalid email address format, e.g. name@example.com",
};
export const validEmail = (value: string) => value.length <= 255 && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(value);
/** A job application replaces the petition details with job fields and makes the ID optional. */
export const isJobApplication = (sender: Record<string, unknown>, mode: "letter" | "improve" = "letter") => mode === "letter" && sender.letter_type === "cover_letter";

export const latinDigits = (value: string) => value
  .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
  .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x6f0));
export const arabicDigits = (value: string) => latinDigits(value).replace(/\d/g, d => String.fromCharCode(0x660 + Number(d)));
export const normalizeNationalId = (value: string) => latinDigits(value).replace(/\s/g, "");
export const normalizeMobile = (value: string) => latinDigits(value).replace(/[\s-]/g, "");
export const validMobile = (value: string) => /^05[0-9]{8}$/.test(normalizeMobile(value));

/** Arabic letters accept no Latin letters; English letters accept no Arabic script. */
export function matchesLanguage(text: string, language: LetterLanguage): boolean {
  return language === "en" ? !/\p{Script=Arabic}/u.test(text) : !/\p{Script=Latin}/u.test(text);
}

/** Two words of at least two letters, matching the selected script, without triple repetition. */
export function validName(name: string, language: LetterLanguage = /[A-Za-z]/.test(name) ? "en" : "ar"): boolean {
  const value = name.trim();
  const script = language === "en" ? /^[A-Za-z\s]+$/ : /^[\u0600-\u06FF\s]+$/;
  // The Arabic Unicode block also contains digits and punctuation; exclude those explicitly.
  if (!script.test(value) || !/^[\p{L}\s]+$/u.test(value)) return false;
  if (/(\p{L})\1\1/iu.test(value)) return false;
  const words = value.split(/\s+/);
  return words.length >= 2 && words.every(word => [...word].length >= 2);
}

/** Saudi national ID or Iqama: exactly 10 digits starting with 1 or 2. */
export function validNationalId(id: string): boolean {
  return /^[12][0-9]{9}$/.test(normalizeNationalId(id));
}

/** Field errors for a letter request; an empty object means the entered values are acceptable. */
export function letterFieldErrors(sender: Record<string, unknown>, mode: "letter" | "improve" = "letter", messages?: LetterLanguage): Record<string, string> {
  const language: LetterLanguage = sender.language === "en" ? "en" : "ar";
  // Without an interface language the wording follows the letter language, as the server replies.
  const shown = messages ?? language;
  const mismatch = messages ? MISMATCH[messages][language] : LANGUAGE_ERROR[language];
  const text = (key: string) => typeof sender[key] === "string" ? (sender[key] as string).trim() : "";
  const errors: Record<string, string> = {};
  const job = isJobApplication(sender, mode);
  const content = job ? ["job_title", "education", "experience", "summary"] : [mode === "improve" ? "original_letter" : "details"];
  for (const key of ["full_name", "entity", "recipient_person", ...content]) {
    if (text(key) && !matchesLanguage(text(key), language)) errors[key] = mismatch;
  }
  if (!errors.full_name && !validName(text("full_name"), language)) errors.full_name = NAME_ERROR[shown];
  if (!(job && !text("national_id")) && !validNationalId(text("national_id"))) errors.national_id = messages ? ID_ERRORS[messages] : ID_ERROR;
  if (!validMobile(text("mobile"))) errors.mobile = MOBILE_ERROR[shown];
  if (job && text("email") && !validEmail(text("email"))) errors.email = EMAIL_ERROR[shown];
  for (const key of job ? ["entity", "job_title", "education"] : ["entity", mode === "improve" ? "original_letter" : "details"]) {
    if (!text(key)) errors[key] = REQUIRED_ERROR[shown];
  }
  if (Array.isArray(sender.attachments) && sender.attachments.some(item => typeof item === "string" && !matchesLanguage(item, language))) errors.attachments = mismatch;
  return errors;
}
