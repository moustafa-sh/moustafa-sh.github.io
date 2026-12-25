# 🦷 فحص النسج العملي اسنان

موقع اختبار تفاعلي لمراجعة **الأنسجة (Histology)** لطلاب طب الأسنان:
اختر اسمك وفئتك والجزء → جاوب 30 سؤالًا (15 اسم نسيج + 15 مكان تواجد) → شوف نتيجتك ومراجعة الإجابات → اسمك يظهر على **لوحة الصدارة**.

- 🎨 هوية داكنة تحريرية هادئة (حبر + عاج + وردي إيوسين + ليلكي هيماتوكسيلين)، RTL عربي كامل، وخطوط محلية مستضافة داخل الموقع (Tajawal · IBM Plex Mono) — بدون أي طلبات لخدمات خطوط خارجية.
- 🖼️ 30 صورة شريحة مستخرجة من ملخص عملي النسج الشامل (إعداد: إحسان حريري).
- 🧠 جزآن:
  - **الجزء الأول:** الظهارات + الأنسجة الضامة (رخو، مخاطي، شبكي، شحمي) — 30 سؤالًا.
  - **الجزء الثاني:** الضام الكثيف، الغضاريف، العظام، العضلات، الأعصاب — 30 سؤالًا.
- ⏱️ بدون مؤقت · الإجابات الصحيحة تظهر في النهاية فقط · إعادة الاختبار مسموحة.
- 🏆 **لوحة الصدارة في أعلى الصفحة الرئيسية** (بدل الشعار القديم): جدول بترتيب أعلى درجة أولًا، وعند التعادل **الأحدث أولًا**، مع تبويبات لكل فئة وتحديث تلقائي كل 10 ثوانٍ.
- 💾 النتائج تُحفظ في Google Sheet (مجاني) عبر Google Apps Script — **الرابط مربوط حاليًا في `assets/js/config.js`**، والشرح خطوة بخطوة في [`google-apps-script/SETUP.md`](google-apps-script/SETUP.md).

---

## 📁 هيكل المشروع

```
index.html                 الصفحة الرئيسية: العنوان + لوحة الصدارة في الأعلى + طريقة الاختبار
start.html                 الاسم + الفئة + اختيار الجزء
quiz.html                  شاشة الأسئلة
result.html                النتيجة + حفظها + مراجعة الإجابات
assets/
  css/style.css            كل التنسيقات (الهوية الداكنة التحريرية)
  css/fonts.css            تعريفات الخطوط المحلية
  fonts/*.woff2            ملفات الخطوط (Tajawal · IBM Plex Mono)
  js/config.js             ⚙️ إعدادات الموقع — رابط Google Apps Script هنا
  js/data.js               بيانات الأنسجة (مولّدة من data/tissues.json)
  js/common.js             أدوات مشتركة + الاتصال بالـ API
  js/quiz-core.js          توليد الأسئلة + الحفظ المحلي + حساب النتيجة
  js/home.js / start.js / quiz.js / result.js   منطق كل صفحة
  img/tissues/p01..p30.jpg صور الشرائح المستخرجة
  img/favicon.svg          أيقونة الموقع
data/tissues.json          مصدر البيانات (30 نسيجًا + معلومات الأجزاء)
google-apps-script/
  Code.gs                  كود الخادم (يُنشر من Google Apps Script)
  SETUP.md                 🔗 دليل ربط Google Sheets خطوة بخطوة
tools/build-data.mjs       لتوليد assets/js/data.js من data/tissues.json
tools/deploy.sh            النشر على GitHub (نسخة احتياطية + force push)
tissues.pdf                ملف المحاضرة الأصلي (مش مرفوع مع الموقع)
```

---

## 🚀 رفع الموقع على GitHub Pages

المستودع: **`moustafa-sh/moustafa-sh.github.io`** (مستودع الموقع الشخصي — الرابط `https://moustafa-sh.github.io/`).
> ملاحظة: هذا المستودع كان فيه الموقع القديم (INFERNO TECH)، وتم اختيار **استبداله** بالاختبار.
> المستودع المحلي فيه فرع `backup-old-site` فيه نسخة من الموقع القديم (يُرفع تلقائيًا كنسخة احتياطية).

### الطريقة 1: النشر من التيرمنال (الأسهل — يحتاج توكن من GitHub)

1. أنشئ **Personal Access Token** من GitHub: صورتك → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)** → اختر صلاحية **`repo`** → Generate → انسخ التوكن.
2. من التيرمنال:
   ```bash
   cd "/Users/macbookpro/Documents/Default Project"
   bash tools/deploy.sh
   ```
   - **Username:** `moustafa-sh`
   - **Password:** الصق التوكن (ما يظهر شيء أثناء اللصق) واضغط Enter.
3. السكربت يرفع نسخة الموقع القديم على فرع `backup-old-site` ثم يستبدل `main` بالاختبار (force push).
4. انتظر 1–2 دقيقة ثم افتح <https://moustafa-sh.github.io/>.

> للرجوع للموقع القديم لاحقًا: `git push --force-with-lease origin backup-old-site:main`

### الطريقة 2: الرفع من موقع GitHub بدون git

1. من صفحة المستودع: **Settings** → آخر الصفحة (**Danger Zone**) → **Delete this repository** ثم أكّد الاسم (انتبه: الموقع القديم راح يختفي من الإنترنت).
2. أنشئ مستودعًا **Public** جديدًا بنفس الاسم `moustafa-sh.github.io` (بدون README).
3. **Add file** → **Upload files**، وبعدها اسحب **محتويات** الفولدر الجاهز `~/Documents/quiz-upload/` (فيه ٦٠ ملف: كل الموقع بدون `.git` أو `tissues.pdf` أو `.DS_Store` — انسخ الفولدر من جديد لو عدّلت المشروع لاحقًا).
   - أو اسحب من فولدر المشروع: `index.html`, `start.html`, `quiz.html`, `result.html`, `README.md`, `assets/`, `data/`, `google-apps-script/`, `tools/`.
   - **لا ترفع:** `.git/`, `tissues.pdf`, `.DS_Store`.
4. انتظر لين تظهر كل الملفات (٦٠ ملف) في صفحة الـ upload → اكتب رسالة الـ commit → **Commit changes**، وبعدها انتظر 1–2 دقيقة وافتح <https://moustafa-sh.github.io/>.
   - المستودع باسم `moustafa-sh.github.io` وبالتالي GitHub Pages يتفعّل تلقائيًا من `main` / root.

### تجربة محلية سريعة (قبل الرفع)

```bash
cd "/Users/macbookpro/Documents/Default Project"
python3 -m http.server 8000
# ثم افتح http://localhost:8000
```
> لو فتحت `index.html` بنقر مزدوج (file://) أغلب الموقع يشتغل، لكن الأفضل تستخدم السيرفر المحلي.

---

## 🔗 ربط لوحة الصدارة

> ✅ **مربوطة حاليًا:** `assets/js/config.js` يحتوي رابط الـ Web App المنشور (`.../exec`)، والنتائج تُحفظ في Google Sheet.
> هذي الخطوات موجودة للرجوع لها لو احتجت تنشر نسخة جديدة أو تغيّر الجدول.

بدون ربط، الموقع والاختبار يشتغلان، لكن لوحة الصدارة ما تحفظ ولا تعرض نتائج.
التفاصيل في [`google-apps-script/SETUP.md`](google-apps-script/SETUP.md) (5–10 دقائق):

1. أنشئ Google Sheet جديد.
2. Extensions → Apps Script → الصق `google-apps-script/Code.gs`.
3. Deploy → Web app → Execute as **Me** → Who has access **Anyone**.
4. انسخ رابط `/exec` وضعه في `assets/js/config.js`:
   ```js
   API_URL: "https://script.google.com/macros/s/..../exec",
   ```
5. ارفع التعديل → جرّب اختبارًا كاملًا → لازم يظهر في الشيت وعلى لوحة الصدارة.

---

## 🧠 ملاحظات على أسئلة الاختبار

- **سؤال الاسم:** 4 خيارات، كل خيار يظهر بالاسم العربي والإنجليزي معًا (مثل `الظهارة البسيطة الرصفية (المسطحة) — Simple Squamous Epithelium`).
- **سؤال المكان:** 4 خيارات عربية من مواقع الشرائح، الصورة بدون الاسم.
- **تجنّب اللخبطة:** الأنسجة المتكررة بنفس الاسم/المكان (7/8، 11/12، 26/27) لا تظهر أبدًا كخيارات خاطئة لبعضها، وكذلك مواقع الجلد/الأدمة المتقاربة (10، 14، 16).
- **الحفظ:** ما في أي حفظ إلا عند الضغط على "إنهاء وعرض النتيجة" في آخر سؤال (وكل محاولة لها ID يمنع التكرار لو تكرر الإرسال).
- **استئناف اختبار ناقص:** لو حدّثت الصفحة أو سكّرت المتصفح بالغلط، فيه استئناف خلال 24 ساعة من `start.html` أو `quiz.html` مباشرة.

## 🛠️ تعديل البيانات

- عدّل `data/tissues.json` ثم:
  ```bash
  node tools/build-data.mjs
  ```
  لتحديث `assets/js/data.js`.
- الصور في `assets/img/tissues/pXX.jpg` (تسمية `p01`…`p30` مربوطة بـ `id` في البيانات).

## 📄 المصدر

المحتوى والصور مستخرجة من ملف المحاضرة `tissues.pdf` — «ملخص عملي النسج الشامل» (إعداد: إحسان حريري)،
للاستخدام التعليمي والمراجعة داخل الدفعة. بالتوفيق في الامتحان 🦷
