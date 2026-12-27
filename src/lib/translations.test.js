import { expect, test } from "bun:test";
import { directionOf, localizedServerText, resolveLanguage, translate, translations } from "./translations.ts";
import { letterFieldErrors } from "../../supabase/functions/_shared/letter-validation.ts";

test("Arabic is the default and a stored English choice is kept", () => {
  expect(resolveLanguage(null)).toBe("ar");
  expect(resolveLanguage("fr")).toBe("ar");
  expect(resolveLanguage("en")).toBe("en");
});
test("Arabic is right-to-left and English is left-to-right", () => {
  expect(directionOf("ar")).toBe("rtl");
  expect(directionOf("en")).toBe("ltr");
});
test("The switch button reads English in Arabic and عربي in English", () => {
  expect(translate("ar", "switchLabel")).toBe("English");
  expect(translate("en", "switchLabel")).toBe("عربي");
});
test("English interface text contains no Arabic except the switch button", () => {
  for (const [key, text] of Object.entries(translations.en)) if (!key.startsWith("switch")) expect(`${key}: ${/[\u0600-\u06FF]/.test(text)}`).toBe(`${key}: false`);
});
test("Arabic server messages are replaced in the English interface", () => {
  expect(localizedServerText("حدث خطأ", "en", "Failed")).toBe("Failed");
  expect(localizedServerText("حدث خطأ", "ar", "تعذّر")).toBe("حدث خطأ");
});
test("Field errors follow the interface language while fields must still match the letter language", () => {
  const arabicLetter = { language: "ar", full_name: "Ahmed Ali", national_id: "123", mobile: "0601", entity: "وزارة العدل", details: "طلب" };
  const errors = letterFieldErrors(arabicLetter, "letter", "en");
  expect(errors.full_name).toBe("Please enter all details in Arabic to match the selected letter language");
  expect(errors.national_id).toBe("ID or Iqama number must be exactly 10 digits and start with 1 or 2");
  expect(errors.mobile).toBe("Invalid phone number. Must start with 05 and be 10 digits");
  expect(letterFieldErrors({ ...arabicLetter, language: "en", full_name: "أحمد علي" }, "letter", "en").full_name).toBe("Please enter all details in English to match the selected letter language");
});
