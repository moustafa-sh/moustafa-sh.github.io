/* ============================================================
   إعدادات الموقع
   عدّل هذا الملف فقط عند ربط Google Sheets.
   الشرح خطوة بخطوة في: google-apps-script/SETUP.md
   ============================================================ */
window.APP_CONFIG = {
  // رابط الـ Web App من Google Apps Script (ينتهي بـ /exec)
  API_URL: "https://script.google.com/macros/s/AKfycbz_J9Q_RjHzLyJx5GlGeZAX86qA94fkWaW4Vll6HUp4JpEAHZ7IuHga9SwWpeOhcdBm/exec",

  // التحديث التلقائي للوحة الصدارة (بالمللي ثانية) — 10 ثوانٍ
  REFRESH_MS: 10000,

  // مدة صلاحية اختبار غير مكتمل لاستئنافه (24 ساعة)
  RESUME_TTL_MS: 24 * 60 * 60 * 1000
};
