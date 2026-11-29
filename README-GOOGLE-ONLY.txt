MATRIX — تسجيل الدخول وإعدادات OAuth الحالية
آخر تحديث: 29-11-2026

- تسجيل الدخول بالبريد الإلكتروني وكلمة المرور متاح.
- Google هو مزود OAuth الوحيد المعروض والمفعّل في إعدادات الواجهة.
- Facebook غير موجود في واجهة الدخول الحالية، ولا يجب إعادة إظهاره تلقائيًا.
- المستخدم الجديد يُنشأ بدور student تلقائيًا من خلال trigger قاعدة البيانات.
- دور admin لا يُمنح من الواجهة؛ صلاحيات الإدارة محصورة في الحساب الأساسي وتُفرض أيضًا بسياسات قاعدة البيانات.
- يجب أن يكون رابط الموقع الحالي مسموحًا ضمن Supabase Auth > URL Configuration > Redirect URLs.
- عنوان callback الخاص بمزود Google:
  https://zlsmtkesrwwibhgmmmta.supabase.co/auth/v1/callback
- لا تضع Google Client Secret أو Supabase secret/service_role في config.js أو GitHub.
- لا تغيّر مشروع Supabase الحالي أو Worker الإنتاج.

النشر الحالي:
- التعديلات تُدمج في main.
- GitHub متصل بـ Cloudflare Workers Builds ويبدأ النشر تلقائيًا بعد الدمج.
- تحقّق من نتيجة Workers Builds قبل إعلان النشر.
- لا تستخدم خطوات الرفع اليدوي القديمة ولا تنشئ Worker جديدًا ما دام الربط الحالي يعمل.

إذا فشل Google:
- ابدأ تسجيل الدخول من زر Google داخل موقع MATRIX، ولا تفتح رابط callback يدويًا.
- راجع Supabase Auth logs لمعرفة ما إذا كان الخطأ من provider أو redirect URL أو حالة OAuth منتهية.
- لا تشارك كلمات المرور أو رموز الجلسات أو المفاتيح السرية.
