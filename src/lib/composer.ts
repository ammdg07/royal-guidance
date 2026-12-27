import { letterFieldErrors } from "../../supabase/functions/_shared/letter-validation";

export function shouldSendOnKey(key: string, shiftKey: boolean, composing = false): boolean {
  return key === "Enter" && !shiftKey && !composing;
}
export interface LetterRequest { full_name: string; national_id: string; mobile: string; entity: string; details: string; recipient_person?: string; official_stamp?: boolean; language?: "ar" | "en"; legal_support?: boolean; witnesses?: boolean; original_letter?: string; attachments?: string[]; letter_type?: "general" | "cover_letter"; page_length?: "multi" | "single" | "auto"; job_title?: string; education?: string; experience?: string; summary?: string; email?: string }
export function validLetterRequest(request: LetterRequest, mode: "letter" | "improve" = "letter"): boolean {
  return Object.keys(letterFieldErrors(request as unknown as Record<string, unknown>, mode)).length === 0;
}