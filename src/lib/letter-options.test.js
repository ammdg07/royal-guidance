import { expect, test } from "bun:test";
import { legalInstruction, validLetterOptions, revisionInstruction } from "../../supabase/functions/_shared/letter-options.ts";
test("Server accepts only supported languages", () => {
  expect(validLetterOptions({ language: "ar" })).toBe(true);
  expect(validLetterOptions({ language: "en" })).toBe(true);
  expect(validLetterOptions({ language: "fr" })).toBe(false);
});
test("Server rejects non-boolean advanced checkbox values", () => {
  for (const field of ["witnesses", "legal_support", "official_stamp"]) {
    expect(validLetterOptions({ [field]: true })).toBe(true);
    expect(validLetterOptions({ [field]: "true" })).toBe(false);
  }
});
test("Legal fallback forbids numbered citations without a verified source", () => {
  expect(legalInstruction("")).toContain("يُمنع ذكر أرقام مواد");
  expect(legalInstruction("نص رسمي")).toContain("نص رسمي");
});
test("Revision preserves original facts and demands", () => {
  expect(revisionInstruction(true)).toContain("لا تضف وقائع أو مطالب جديدة");
  expect(revisionInstruction(false)).not.toContain("أعد حبكة");
});import { lengthInstruction } from "../../supabase/functions/_shared/letter-options.ts";
test("Page length choice steers the drafting length", () => {
  expect(lengthInstruction("single")).toContain("صفحة A4 واحدة فقط");
  expect(lengthInstruction("multi")).toContain("صفحتين أو أكثر");
  expect(lengthInstruction("auto")).toContain("تلقائياً");
  expect(lengthInstruction(undefined)).toBe(lengthInstruction("auto"));
});
test("Server accepts only the three page length choices", () => {
  for (const value of ["multi", "single", "auto", undefined]) expect(validLetterOptions({ page_length: value })).toBe(true);
  expect(validLetterOptions({ page_length: "three" })).toBe(false);
});
