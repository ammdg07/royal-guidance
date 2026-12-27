export const pricingPlans = [
  {
    id: "individual", name: "باقة الأفراد", nameEn: "Individuals plan", priceSar: 20, durationDays: 30, letterLimit: 15, autoRenew: false,
    purchaseUrl: "",
    features: [
      "رصيد حتى 15 معروضاً وخطاباً رسمياً خلال 30 يوماً",
      "التحميل بصيغة Word (DOCX) بالإضافة إلى PDF",
      "حفظ وأرشفة الخطابات والرجوع إليها وتعديلها طوال الـ 30 يوماً",
      "نسختان لكل طلب: نسخة ورقية كاملة وصيغة موجزة للمنصات الحكومية",
    ],
    featuresEn: [
      "Up to 15 petitions and official letters within 30 days",
      "Download as Word (DOCX) in addition to PDF",
      "Save, archive, revisit and edit your letters throughout the 30 days",
      "Two versions per request: a full paper version and a concise version for government platforms",
    ],
  },
  {
    id: "business", name: "باقة المؤسسات ومكاتب الخدمات", nameEn: "Businesses and service offices plan", priceSar: 50, durationDays: 30, letterLimit: 100, autoRenew: false,
    purchaseUrl: "",
    features: [
      "رصيد حتى 100 معروض وخطاب رسمي خلال 30 يوماً",
      "تحميل بصيغة Word وPDF مفتوح التعديل",
      "إعادة توجيه نفس المعروض إلى جهة أخرى بضغطة زر",
      "أرشيف وبحث سريع في سجل المعاملات السابقة",
    ],
    featuresEn: [
      "Up to 100 petitions and official letters within 30 days",
      "Download as fully editable Word and PDF",
      "Redirect the same letter to another entity in one click",
      "Archive and quick search of previous requests",
    ],
  },
] as const;