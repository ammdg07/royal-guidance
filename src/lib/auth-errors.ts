type AuthFailure = { code?: string; status?: number; message?: string } | null | undefined;

/** Clear explanation, in the interface language, for a sign-in, sign-up or password failure. */
export function authErrorMessage(error: AuthFailure, language: "ar" | "en" = "ar"): string {
  const say = (ar: string, en: string) => language === "en" ? en : ar;
  const code = error?.code || "";
  const message = (error?.message || "").toLowerCase();
  if (code === "invalid_credentials" || message.includes("invalid login credentials")) return say("البريد الإلكتروني أو كلمة المرور غير صحيحة. تحقّق منهما، أو اضغط «نسيت كلمة المرور؟» لاستعادتها.", "The email or password is incorrect. Check them, or press “Forgot your password?” to reset it.");
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) return say("لم يتم تأكيد البريد الإلكتروني بعد. افتح رابط التأكيد المرسل إلى بريدك، وتحقّق من مجلد الرسائل غير المرغوب فيها.", "Your email has not been confirmed yet. Open the confirmation link sent to your inbox, and check your spam folder.");
  if (code === "user_already_exists" || code === "email_exists" || message.includes("already registered")) return say("هذا البريد مسجّل مسبقاً. سجّل الدخول، أو استعد كلمة المرور إن نسيتها.", "This email is already registered. Sign in, or reset your password if you have forgotten it.");
  if (code === "weak_password" || message.includes("password should")) return say("كلمة المرور ضعيفة أو شائعة. اختر كلمة مرور من 8 أحرف على الأقل تجمع حروفاً وأرقاماً.", "The password is weak or too common. Choose one of at least 8 characters combining letters and numbers.");
  if (code === "same_password") return say("كلمة المرور الجديدة يجب أن تختلف عن كلمة المرور السابقة.", "The new password must differ from the previous one.");
  if (code === "email_address_invalid" || code === "validation_failed" || message.includes("invalid email")) return say("صيغة البريد الإلكتروني غير صحيحة. تأكد من كتابته كاملاً مثل name@example.com.", "The email format is invalid. Make sure it is complete, such as name@example.com.");
  if (code.startsWith("over_") || error?.status === 429) return say("محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً.", "Too many attempts in a short time. Please wait a moment and try again.");
  if (code === "signup_disabled") return say("إنشاء الحسابات الجديدة متوقف حالياً.", "Creating new accounts is currently disabled.");
  if (code === "user_banned") return say("هذا الحساب موقوف.", "This account is suspended.");
  if (message.includes("failed to fetch") || message.includes("network")) return say("تعذّر الاتصال بالخادم. تحقّق من اتصال الإنترنت ثم حاول مجدداً.", "The server could not be reached. Check your internet connection and try again.");
  return say("تعذّر إكمال الطلب. حاول مجدداً بعد قليل.", "The request could not be completed. Please try again shortly.");
}
