import { expect, test } from "bun:test";
import { normalizeProfileNumber, profileFieldErrors, profileSchema } from "./profile-validation";

const empty = { full_name: "", national_id: "", mobile: "" };
test("Settings allow clearing all fields or saving any optional valid field", () => {
  for (const values of [empty, { ...empty, full_name: "أحمد محمد" }, { ...empty, full_name: "Ahmed Ali" }, { ...empty, national_id: "2234567890" }, { ...empty, mobile: "0501234567" }]) {
    expect(profileFieldErrors(values)).toEqual({});
    expect(profileSchema.safeParse(values).success).toBe(true);
  }
});
test("Settings names use the same strict two-word letter rules", () => {
  for (const full_name of ["أحمد", "أحمد م", "Ahmed A", "aaa Ali", "ااا محمد", "Ahmed 123", "أحمد محمد!", "أحمد Ahmed"]) {
    expect(profileFieldErrors({ ...empty, full_name }).full_name).toBeTruthy();
    expect(profileSchema.safeParse({ ...empty, full_name }).success).toBe(false);
  }
});
test("Settings normalize Arabic digits and discard letters, spaces and hyphens", () => {
  expect(normalizeProfileNumber(" ٠٥٠-١٢٣ abc٤٥٦٧ ")).toBe("0501234567");
  expect(profileSchema.parse({ ...empty, national_id: "١٢٣ ٤٥٦a٧٨٩٠", mobile: "٠٥٠-١٢٣ x٤٥٦٧" })).toEqual({ ...empty, national_id: "1234567890", mobile: "0501234567" });
});
test("Settings reject short, long and wrong-prefix national IDs without truncation", () => {
  for (const national_id of ["123456789", "12345678901", "3234567890", "0234567890"]) {
    expect(profileFieldErrors({ ...empty, national_id }).national_id).toBe("رقم الهوية أو الإقامة يجب أن يتكون من 10 أرقام ويبدأ بـ 1 أو 2");
    expect(profileSchema.safeParse({ ...empty, national_id }).success).toBe(false);
  }
});
test("Settings reject short, long and non-Saudi mobile numbers", () => {
  for (const mobile of ["050123456", "05012345678", "0401234567", "+966501234567"]) {
    expect(profileFieldErrors({ ...empty, mobile }).mobile).toBe("رقم الجوال غير صحيح، يجب أن يبدأ بـ 05 ويتكون من 10 أرقام");
    expect(profileSchema.safeParse({ ...empty, mobile }).success).toBe(false);
  }
});