type AuthFailure = { code?: string; status?: number; message?: string } | null | undefined;

/** Clear Arabic explanation for a sign-in, sign-up or password failure. */
export function authErrorMessage(error: AuthFailure): string {
  const code = error?.code || "";
  const message = (error?.message || "").toLowerCase();
  if (code === "invalid_credentials" || message.includes("invalid login credentials")) return "البريد الإلكتروني أو كلمة المرور غير صحيحة. تحقّق منهما، أو اضغط «نسيت كلمة المرور؟» لاستعادتها.";
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) return "لم يتم تأكيد البريد الإلكتروني بعد. افتح رابط التأكيد المرسل إلى بريدك، وتحقّق من مجلد الرسائل غير المرغوب فيها.";
  if (code === "user_already_exists" || code === "email_exists" || message.includes("already registered")) return "هذا البريد مسجّل مسبقاً. سجّل الدخول، أو استعد كلمة المرور إن نسيتها.";
  if (code === "weak_password" || message.includes("password should")) return "كلمة المرور ضعيفة أو شائعة. اختر كلمة مرور من 8 أحرف على الأقل تجمع حروفاً وأرقاماً.";
  if (code === "same_password") return "كلمة المرور الجديدة يجب أن تختلف عن كلمة المرور السابقة.";
  if (code === "email_address_invalid" || code === "validation_failed" || message.includes("invalid email")) return "صيغة البريد الإلكتروني غير صحيحة. تأكد من كتابته كاملاً مثل name@example.com.";
  if (code.startsWith("over_") || error?.status === 429) return "محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً.";
  if (code === "signup_disabled") return "إنشاء الحسابات الجديدة متوقف حالياً.";
  if (code === "user_banned") return "هذا الحساب موقوف.";
  if (message.includes("failed to fetch") || message.includes("network")) return "تعذّر الاتصال بالخادم. تحقّق من اتصال الإنترنت ثم حاول مجدداً.";
  return "تعذّر إكمال الطلب. حاول مجدداً بعد قليل.";
}
