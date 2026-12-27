import { z } from "zod";
import { ID_ERRORS, MOBILE_ERROR, NAME_ERROR, latinDigits, validName, validNationalId, validMobile, type LetterLanguage } from "../../supabase/functions/_shared/letter-validation";

export type ProfileField = "full_name" | "national_id" | "mobile";
export const normalizeProfileNumber = (value: string) => latinDigits(value).replace(/[^0-9]/g, "");
/** Same rules in both languages; only the wording of the messages follows the interface language. */
export const profileSchemaFor = (language: LetterLanguage) => z.object({
  full_name: z.string().trim().max(100, NAME_ERROR[language]).refine(value => !value || validName(value), NAME_ERROR[language]),
  national_id: z.string().transform(normalizeProfileNumber).refine(value => !value || validNationalId(value), ID_ERRORS[language]),
  mobile: z.string().transform(normalizeProfileNumber).refine(value => !value || validMobile(value), MOBILE_ERROR[language]),
});
export const profileSchema = profileSchemaFor("ar");
export function profileFieldErrors(value: { full_name: string; national_id: string; mobile: string }, language: LetterLanguage = "ar"): Partial<Record<ProfileField, string>> {
  const result = profileSchemaFor(language).safeParse(value);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map(issue => [issue.path[0], issue.message]));
}