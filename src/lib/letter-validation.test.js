import { expect, test } from "bun:test";
import { ID_ERROR, LANGUAGE_ERROR, MOBILE_ERROR, arabicDigits, letterFieldErrors, normalizeNationalId, normalizeMobile, validMobile, validName, validNationalId } from "../../supabase/functions/_shared/letter-validation.ts";
import { validLetterRequest } from "./composer";

const arabic = { full_name: "أحمد محمد", national_id: "1234567890", mobile: "0501234567", entity: "وزارة الداخلية", details: "طلب مساعدة" };
const english = { language: "en", full_name: "Ahmed Mohammed", national_id: "2234567890", mobile: "0501234567", entity: "Saudi German Hospital", details: "Request for a medical report" };
test("Saudi mobile normalization converts Arabic digits and removes spaces and hyphens", () => {
  expect(normalizeMobile(" ٠٥٠-١٢٣ ٤٥٦٧ ")).toBe("0501234567");
  expect(validMobile(" ٠٥٠-١٢٣ ٤٥٦٧ ")).toBe(true);
});
test("Saudi mobile must match 05 followed by exactly eight digits", () => {
  for (const mobile of ["0501234567", "0551234567", "0599999999"]) expect(validMobile(mobile)).toBe(true);
  for (const mobile of ["", "050123456", "05012345678", "0401234567", "5001234567", "966501234567", "+966501234567", "abcdefghij", "05abcdefgh"]) expect(validMobile(mobile)).toBe(false);
});
test("Invalid mobiles block creation and revision with the exact localized error", () => {
  for (const request of [arabic, english]) {
    for (const mode of ["letter", "improve"]) {
      for (const mobile of ["", "050123456", "05012345678", "0401234567", "random"]) {
        const invalid = { ...request, original_letter: request.details, mobile };
        expect(letterFieldErrors(invalid, mode).mobile).toBe(request.language === "en" ? "Invalid phone number. Must start with 05 and be 10 digits" : "رقم الجوال غير صحيح، يجب أن يبدأ بـ 05 ويتكون من 10 أرقام");
        expect(validLetterRequest(invalid, mode)).toBe(false);
      }
    }
  }
  expect(MOBILE_ERROR.ar).toBe("رقم الجوال غير صحيح، يجب أن يبدأ بـ 05 ويتكون من 10 أرقام");
});

test("Arabic letters reject any English letter in name, entity or details", () => {
  expect(letterFieldErrors(arabic)).toEqual({});
  for (const key of ["full_name", "entity", "details"]) {
    expect(letterFieldErrors({ ...arabic, [key]: `${arabic[key]} a` })[key]).toBe("يرجى إدخال البيانات باللغة العربية لتتوافق مع لغة الخطاب");
    expect(validLetterRequest({ ...arabic, [key]: `${arabic[key]} a` })).toBe(false);
  }
});
test("English letters reject any Arabic letter in name, entity or details", () => {
  expect(letterFieldErrors(english)).toEqual({});
  expect(validLetterRequest(english)).toBe(true);
  for (const key of ["full_name", "entity", "details"]) {
    expect(letterFieldErrors({ ...english, [key]: `${english[key]} ع` })[key]).toBe("Please enter all details in English to match the selected letter language");
    expect(validLetterRequest({ ...english, [key]: `${english[key]} ع` })).toBe(false);
  }
  expect(LANGUAGE_ERROR.en).toContain("English");
});
test("Name needs two words of two letters each, without digits, symbols or triple repetition", () => {
  for (const name of ["أحمد محمد", "عبدالله بن سعد", "Ahmed Ali", "اب جد", "Al Li"]) expect(validName(name)).toBe(true);
  for (const name of ["أحمد", "ااا ببب", "aaa bbb", "sss Ali", "أحمد 2", "أحمد ٢", "أحمد محمد!", "أحمد، محمد", "أحمد م", "Ahmed A", "Émile Ali"]) expect(validName(name)).toBe(false);
});
test("ID or Iqama is exactly 10 digits starting with 1 or 2", () => {
  for (const id of ["1234567890", "2234567890", "١٢٣٤٥٦٧٨٩٠"]) expect(validNationalId(id)).toBe(true);
  for (const id of ["123456789", "12345678901", "3234567890", "0234567890", "12345abcde"]) expect(validNationalId(id)).toBe(false);
  expect(letterFieldErrors({ ...arabic, national_id: "323456789" }).national_id).toBe("رقم الهوية أو الإقامة يجب أن يتكون من 10 أرقام ويبدأ بـ 1 أو 2");
  expect(validLetterRequest({ ...arabic, national_id: "3234567890" })).toBe(false);
  expect(ID_ERROR).toContain("10");
});
test("Arabic letters show numbers in Arabic digits", () => { expect(arabicDigits("1234567890")).toBe("١٢٣٤٥٦٧٨٩٠"); });
test("ID normalizes Arabic digits and removes all spaces without truncating extra digits", () => {
  expect(normalizeNationalId(" ١٢٣ ٤٥٦\t٧٨٩٠ ")).toBe("1234567890");
  expect(validNationalId(" ١٢٣ ٤٥٦ ٧٨٩٠ ")).toBe(true);
  expect(validNationalId("١٢٣٤٥٦٧٨٩٠١")).toBe(false);
});
test("Empty required fields produce visible errors and block both letter and revision", () => {
  for (const mode of ["letter", "improve"]) {
    const request = { ...arabic, original_letter: "طلب مساعدة" };
    for (const key of ["full_name", "national_id", "mobile", "entity", mode === "improve" ? "original_letter" : "details"]) {
      expect(letterFieldErrors({ ...request, [key]: "" }, mode)[key]).toBeTruthy();
      expect(validLetterRequest({ ...request, [key]: "" }, mode)).toBe(false);
    }
  }
});

const job = { letter_type: "cover_letter", language: "ar", full_name: "أحمد محمد", national_id: "", mobile: "0501234567", entity: "شركة الخدمات", job_title: "محاسب", education: "بكالوريوس محاسبة" };
test("Job applications make the ID optional but still reject a wrong one", () => {
  expect(letterFieldErrors(job)).toEqual({});
  expect(letterFieldErrors({ ...job, national_id: "123" }).national_id).toBe(ID_ERROR);
  expect(letterFieldErrors({ ...job, letter_type: "general", details: "طلب" }).national_id).toBe(ID_ERROR);
});
test("Job applications require job title, organization and education, with strict name and mobile", () => {
  for (const key of ["job_title", "entity", "education"]) expect(letterFieldErrors({ ...job, [key]: " " })[key]).toBeTruthy();
  expect(letterFieldErrors({ ...job, full_name: "أحمد" }).full_name).toBeTruthy();
  expect(letterFieldErrors({ ...job, mobile: "0601234567" }).mobile).toBe(MOBILE_ERROR.ar);
  expect(letterFieldErrors({ ...job, experience: "", summary: "" })).toEqual({});
});
test("Job application email is optional and must be well formed", () => {
  expect(letterFieldErrors({ ...job, email: "ahmed@example.com" })).toEqual({});
  for (const email of ["ahmed", "ahmed@", "a@b", "a b@c.com", "@x.com"]) expect(letterFieldErrors({ ...job, email }).email).toContain("name@example.com");
});
test("Job application fields must match the letter language", () => {
  expect(letterFieldErrors({ ...job, job_title: "Accountant" }).job_title).toBe(LANGUAGE_ERROR.ar);
});
