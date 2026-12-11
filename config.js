// ======================================================================
//  ربط التطبيق بقاعدة البيانات (Supabase)
//  - إذا تركتهم فاضيين: التطبيق بيشتغل بوضع تجريبي على الجهاز
//  - انسخ القيم من Supabase → Project Settings → API (أو Data API)
//    SUPABASE_URL  = Project URL
//    SUPABASE_ANON_KEY = anon / publishable key  (مش service_role أبداً)
// ======================================================================
window.APP_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: ""
};
