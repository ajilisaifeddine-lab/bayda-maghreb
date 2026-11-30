# 🤝 المساهمة في Bayda Maghreb / Contributing

نرحب بمساهمات المطورين واللغويين والمعلمين لتحسين اللهجات المغاربية والأمازيغية والمحتوى التعليمي.

## 1) الطريقة السريعة بدون برمجة أو Git (في 30 ثانية)

إذا كنت تريد اقتراح كلمة بلهجتك، تصحيح مصطلح، الإبلاغ عن خطأ، أو مشاركة ملاحظة تربوية، استخدم النماذج المباشرة التالية:

- **[اقتراح كلمة أو تصحيح لهجة / Suggest Dialect Word](https://github.com/ajilisaifeddine-lab/bayda-maghreb/issues/new?template=dialect-word.yml)**
- **[الإبلاغ عن خطأ تقني / Report a Bug](https://github.com/ajilisaifeddine-lab/bayda-maghreb/issues/new?template=bug-report.yml)**
- **[مراجعة منهج أو مبادرة مدرسية / Education & Curriculum Feedback](https://github.com/ajilisaifeddine-lab/bayda-maghreb/issues/new?template=education-feedback.yml)**

## 2) للمطورين (Pull Request Workflow)

### 1. اعمل Fork للمستودع ثم انسخ نسختك
```bash
git clone https://github.com/<YOUR-USERNAME>/bayda-maghreb.git
cd bayda-maghreb
git checkout -b feat/my-improvement
```

### 2. أين تعدّل؟
- **حزم اللهجات الـ 13:** داخل `packages/<dialect-id>/` (`ma-latn`, `ma-arab`, `dz-latn`, `dz-arab`, `tn-latn`, `tn-arab`, `ly-latn`, `ly-arab`, `mr-latn`, `mr-arab`, `kab-latn`, `kab-tifinagh`, `shi-latn`).
- **منصة الحاسوب واللوحي (Svelte 5):** داخل `apps/web-lab-next/`.
- **نسخة الهاتف الكلاسيكية:** داخل `apps/web-lab/`.

### 3. تحقّق محلياً قبل إرسال التعديل
```bash
npm install
npm run audit
npm test
```

إذا عدّلت واجهة الحاسوب/اللوحي، تأكد أيضاً من نجاح البناء:
```bash
npm --prefix apps/web-lab-next run build
```

### 4. افتح Pull Request نحو `main`
فرع `main` محمي؛ ارفع فرعك وافتح Pull Request ليتم تشغيل الفحص التلقائي (`Check Dialects` و `CI`) ومراجعة التعديل.

## 3) المعايير والترخيص
- يُمنع إدخال الروابط أو وسوم HTML أو رموز العمليات الحسابية (`- + * / .`) داخل مفاتيح الكلمات.
- التزام بلغة تعليمية واضحة ولائقة وبأسلوب موثوق.
- تخضع جميع المساهمات لرخصة **GNU AGPL-3.0-or-later** (`LICENSE`) مع إبقاء استثناء مخرجات الطلاب (`apps/web-lab/NOTICE`).
