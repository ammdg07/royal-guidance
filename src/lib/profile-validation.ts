import { z } from "zod";
import { ID_ERROR, MOBILE_ERROR, NAME_ERROR, latinDigits, validName, validNationalId, validMobile } from "../../supabase/functions/_shared/letter-validation";

export type ProfileField = "full_name" | "national_id" | "mobile";
export const normalizeProfileNumber = (value: string) => latinDigits(value).replace(/[^0-9]/g, "");
export const profileSchema = z.object({
  full_name: z.string().trim().max(100, NAME_ERROR.ar).refine(value => !value || validName(value), NAME_ERROR.ar),
  national_id: z.string().transform(normalizeProfileNumber).refine(value => !value || validNationalId(value), ID_ERROR),
  mobile: z.string().transform(normalizeProfileNumber).refine(value => !value || validMobile(value), MOBILE_ERROR.ar),
});
export function profileFieldErrors(value: { full_name: string; national_id: string; mobile: string }): Partial<Record<ProfileField, string>> {
  const result = profileSchema.safeParse(value);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map(issue => [issue.path[0], issue.message]));
}