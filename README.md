# IMPACT Youth Sports School — الخدمة بالرياضة بمصر

تطبيق PWA متكامل باللغتين العربية (RTL) والإنجليزية (LTR) مع الوضع الفاتح والداكن، متجاوب بالكامل على Android و iPhone و Laptop.

## المجموعات الرسمية
- **مجموعة توتا** 🌸 (`tota`)
- **مجموعة مشمش** 🍑 (`meshmesh`)
- **مجموعة الرجاله** 💪 (`regala`)

## التشغيل المحلي
```bash
npm install
npm run dev
```

سيفتح التطبيق مباشرة على `http://localhost:5173` مع **وضع تجريبي محلي كامل** يحتوي على بيانات واقعية وحسابات جاهزة للتجربة السريعة:
- سوبر أدمن (`admin@impact-egypt.org` / `impact2026`)
- أدمن مجموعة توتا + أدمن تأمل (`marina@impact-egypt.org` / `impact2026`)
- عضو (`youssef@impact-egypt.org` / `impact2026`)

## الربط بـ Firebase (Firestore + Auth)
1. أنشئ مشروعاً في [Firebase Console](https://console.firebase.google.com).
2. انسخ ملف `.env.example` إلى `.env` وأضف مفاتيح `VITE_FIREBASE_*`.
3. انشر قواعد الخصوصية الصارمة الموجودة في ملف `firestore.rules` (محدش يشوف بيانات عضو تاني غير السوبر أدمن والأدمن المسؤول عنه، وكل العرض العام يمشي من `publicMembers` و `publicBirthdays`).

## تفعيل Web Push المجاني عبر OneSignal
1. أنشئ تطبيق Web Push مجاني في [OneSignal](https://onesignal.com).
2. أضف `VITE_ONESIGNAL_APP_ID` و `ONESIGNAL_APP_ID` و `ONESIGNAL_REST_API_KEY` في إعدادات Vercel.
3. السيرفس ووركر الخاص بـ OneSignal معزول في `/push/onesignal/OneSignalSDKWorker.js` عن `/sw.js`.
4. يمكنك اختبار الإشعار مباشرة من زرار `🧪 فحص واختبار إشعار Push` داخل جرس الإشعارات (ظاهر للسوبر أدمن فقط).

## الأمان والآيفون (Safari / Lockdown Mode)
- لا يوجد استخدام لـ `FileReader` ولا حاجة لـ Firebase Storage.
- الصور تُضغط تلقائياً بـ `URL.createObjectURL` + `Canvas` وتُحفظ مباشرة.
- الملفات الصغيرة ≤ 650KB تُحفظ عبر `file.arrayBuffer()`.
- دعم تشغيل مباشر لروابط **YouTube** و **Google Drive**.
- نسخ مضمون على الآيفون (`clipboard` + `execCommand` fallback) ومشاركة عبر `navigator.share`.

## النشر على Vercel
ارفع المشروع على GitHub ثم اربطه بـ Vercel — ملف `vercel.json` جاهز بكل إعدادات SPA Routing و Service Worker headers.
