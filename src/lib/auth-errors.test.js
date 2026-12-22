import { expect, test } from "bun:test";
import { authErrorMessage } from "./auth-errors";
test("Wrong email or password points to password recovery", () => { expect(authErrorMessage({ code: "invalid_credentials" })).toContain("نسيت كلمة المرور"); });
test("Unconfirmed email asks the user to open the confirmation link", () => { expect(authErrorMessage({ code: "email_not_confirmed" })).toContain("رابط التأكيد"); });
test("Existing account is explained", () => { expect(authErrorMessage({ code: "user_already_exists" })).toContain("مسجّل مسبقاً"); });
test("Unknown failures still get an Arabic message", () => { expect(authErrorMessage({ message: "boom" })).toMatch(/[\u0600-\u06FF]/); });
