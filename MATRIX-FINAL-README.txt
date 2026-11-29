MATRIX — الحزمة النهائية المجمعة (29-11-2026)

هذه الحزمة مبنية على أحدث نسخة متاحة من مشروع MATRIX، مع الحفاظ على إعدادات Supabase الحالية وملفات PWA. لم يتم إنشاء مشروع جديد أو تغيير Project URL أو المفتاح العام.

ما تتضمنه النسخة:
- آخر واجهة MATRIX الموجودة في حزمة Motion UI والسلاسة.
- تحسينات القائمة والحساب وحالة تسجيل الدخول والخروج.
- إظهار دخول الإدارة للمدير فقط وفق الدور الحالي.
- تحسينات السحب الأفقي والتمرير الرأسي، وإشعار الحالة ومؤشر التمرير.
- إصلاحات الأيقونة وروابط الملفات والعدادات كما وردت في سجل التحديثات المرفق.
- نافذة تسجيل الدخول الوسطية مع زري Google وFacebook، مع ربطهما بدالة Supabase OAuth.
- Google مضبوط في config.js على true لأن مزوده تم تفعيله في Supabase حسب تأكيد المستخدم.
- Facebook يظل false إلى أن ينشئ المستخدم تطبيق Meta ويضيف App ID وApp Secret ويفعّل Facebook Provider في Supabase. الزر ظاهر، لكنه يعرض تنبيهًا بدل محاولة تسجيل دخول فاشلة إلى أن تكتمل الإعدادات.
- Service Worker cache: matrix-app-shell-v12.

إعدادات OAuth المطلوبة لإكمال Facebook:
1) إنشاء تطبيق في Meta for Developers وإضافة Facebook Login.
2) ضبط Valid OAuth Redirect URI على رابط callback الظاهر في Supabase: https://zlsmtkesrwwibhgmmmta.supabase.co/auth/v1/callback
3) إدخال App ID وApp Secret في Supabase > Authentication > Sign In / Providers > Facebook ثم تفعيل المزود.
4) بعد ذلك فقط يتم تغيير facebook إلى true في config.js. لا تضع App Secret داخل ملفات الموقع.

مهم: هذه حزمة ملفات جاهزة للرفع إلى نفس Cloudflare Worker الحالي. لم يتم نشرها إلى Cloudflare من هذه الجلسة، ولم يتم إجراء اختبار حي بعد النشر. لا تنشئ Worker جديدًا ولا تغيّر مشروع Supabase. احتفظ بعنوان Worker الحالي.
