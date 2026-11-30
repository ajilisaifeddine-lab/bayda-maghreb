<script lang="ts">
  import ShieldCheck from '@lucide/svelte/icons/shield-check';
  import Scale from '@lucide/svelte/icons/scale';
  import Lock from '@lucide/svelte/icons/lock';
  import Send from '@lucide/svelte/icons/send';
  import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
  import Copy from '@lucide/svelte/icons/copy';
  import Check from '@lucide/svelte/icons/check';
  import Mail from '@lucide/svelte/icons/mail';

  let orgName = $state('');
  let email = $state('');
  let tier = $state('domain');
  let notes = $state('');
  let consent = $state(false);
  let formError = $state('');
  let submittedBrief = $state('');
  let copiedBrief = $state(false);

  const tierLabels: Record<string, string> = {
    domain: 'رعاية النطاق والبنية الأساسية (Custom Domain & Hosting)',
    school: 'شراكة تجريبية للمدارس والجامعات والأندية (Classroom Pilot)',
    sponsor: 'رعاية تقنية أو منحة تعليمية غير ربحية (Sponsorship & Grants)',
    curriculum: 'مراجعة لغوية وتربوية لحزم اللهجات والدروس (Curriculum Review)'
  };

  let mailtoHref = $derived(
    submittedBrief
      ? `mailto:?subject=${encodeURIComponent('طلب شراكة / رعاية — Bayda Lab')}&body=${encodeURIComponent(submittedBrief)}`
      : '#'
  );

  function handleSubmit(ev: SubmitEvent) {
    ev.preventDefault();
    const cleanName = orgName.trim();
    const cleanEmail = email.trim();
    if (!cleanName || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      formError = 'يرجى إدخال اسم الجهة وبريد إلكتروني رسمي صحيح.';
      return;
    }
    if (!consent) {
      formError = 'يرجى تأكيد الموافقة على تجهيز المسودة محلياً قبل المتابعة.';
      return;
    }
    formError = '';
    submittedBrief = [
      `طلب شراكة / رعاية مؤسسية — Bayda Lab`,
      `الجهة / الممثّل: ${cleanName}`,
      `البريد الرسمي: ${cleanEmail}`,
      `مجال التعاون: ${tierLabels[tier] || tier}`,
      notes.trim() ? `التفاصيل: ${notes.trim()}` : '',
      `تاريخ الإعداد: ${new Date().toISOString().slice(0, 10)}`
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function copyBrief() {
    if (!submittedBrief) return;
    await navigator.clipboard.writeText(submittedBrief);
    copiedBrief = true;
    setTimeout(() => (copiedBrief = false), 1800);
  }
</script>

<section id="sponsor" class="sponsor-wrap">
  <div class="sponsor-inner">
    <div class="sponsor-grid">
      <div class="sponsor-story">
        <p class="eyebrow">الشراكة المؤسسية والحوكمة القانونية</p>
        <h2>منصة تعليمية مجانية ومفتوحة المصدر ترفع حاجز اللغة عن تعلّم البرمجة</h2>
        <p class="lead">
          يعمل Bayda Lab بالكامل داخل المتصفح عبر محرك تحليل نحوي مستقل، مع تنفيذ معزول في Web Worker وفحص سلامة الحزم بـ SHA-256 ودعم كامل للعمل دون إنترنت (PWA).
        </p>

        <div class="roadmap">
          <div class="road-item">
            <span class="road-num">01</span>
            <div>
              <h3>الهوية والنطاق الرسمي المستقل</h3>
              <p>توفير نطاق رسمي مخصص للمنصة والوثائق التعليمية لتسهيل اعتمادها في المدارس والجامعات.</p>
            </div>
          </div>
          <div class="road-item">
            <span class="road-num">02</span>
            <div>
              <h3>بوابة الفصول الدراسية والمعلمين</h3>
              <p>مساحات متابعة محلية للأساتذة لمرافقة التلاميذ في مسارات الدارجة والأمازيغية نحو Python وJS.</p>
            </div>
          </div>
          <div class="road-item">
            <span class="road-num">03</span>
            <div>
              <h3>الاعتماد اللغوي والتربوي للحزم</h3>
              <p>مراجعة أكاديمية وتربوية لحزم اللهجات السبع (13 حزمة مكتوبة) وتوسيع الوحدات التفاعلية.</p>
            </div>
          </div>
        </div>

        <div class="legal-panel" aria-label="البيان القانوني والترخيص">
          <div class="legal-head">
            <Scale size={16} aria-hidden="true" />
            <h3>الوضع القانوني والترخيص والخصوصية</h3>
          </div>
          <ul class="legal-list">
            <li>
              <strong>الترخيص وحقوق التأليف:</strong>
              منصة مفتوحة المصدر مرخصة بموجب <strong>GNU AGPL-3.0-or-later</strong> © 2026 Ajili Saifeddine.
              <a href="https://github.com/ajilisaifeddine-lab/bayda-maghreb/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">LICENSE</a>
              ·
              <a href="https://github.com/ajilisaifeddine-lab/bayda-maghreb/blob/main/apps/web-lab/NOTICE" target="_blank" rel="noopener noreferrer">NOTICE</a>
            </li>
            <li>
              <strong>ملكية مخرجات المتعلّمين (Output Exemption):</strong>
              وفقاً لوثيقة <code>NOTICE</code>، جميع البرامج والشيفرات المولَّدة عبر المترجم (JS / Python / C...) ملكٌ خالص لأصحابها ومؤسساتهم ولا تخضع لشروط Copyleft.
            </li>
            <li>
              <strong>الخصوصية وعدم جمع البيانات (Zero-Telemetry):</strong>
              لا توجد خوادم تتبع أو تحليلات أو قواعد بيانات تجمع معلومات التلاميذ أو الأساتذة؛ يُحفظ التقدم والدفتر محلياً في متصفح المستخدم فقط.
            </li>
            <li>
              <strong>إخلاء المسؤولية والاستقلالية:</strong>
              تُقدَّم المنصة التعليمية «كما هي» (As-Is) دون ضمان تجاري، وهي مبادرة مفتوحة مستقلة ولا يترتب على هذا النموذج أي التزام تعاقدي إلا عبر اتفاقية مكتوبة بين الأطراف.
            </li>
          </ul>
        </div>
      </div>

      <div class="sponsor-card">
        <h3>طلب شراكة مؤسسية أو رعاية تقنية</h3>
        <p class="card-sub">تُجهَّز المسودة محلياً داخل متصفحك لإرسالها عبر قناتك الرسمية دون إرسال تلقائي لأي خادم.</p>

        <form onsubmit={handleSubmit} class="sponsor-form" novalidate>
          <label>
            <span>اسم المؤسسة أو الممثّل الرسمي</span>
            <input type="text" bind:value={orgName} placeholder="مثال: ثانوية / جمعية التعليم الرقمي" required />
          </label>

          <label>
            <span>البريد الإلكتروني الرسمي للتواصل</span>
            <input type="email" dir="ltr" bind:value={email} placeholder="partner@organization.org" required />
          </label>

          <label>
            <span>نوع الشراكة أو الرعاية</span>
            <select bind:value={tier}>
              <option value="domain">رعاية النطاق والبنية الأساسية</option>
              <option value="school">شراكة تجريبية لمدرسة أو جامعة</option>
              <option value="curriculum">مراجعة لغوية وتربوية للمناهج</option>
              <option value="sponsor">رعاية تقنية أو منحة تعليمية غير ربحية</option>
            </select>
          </label>

          <label>
            <span>نطاق التعاون المقترح (اختياري)</span>
            <textarea rows="3" bind:value={notes} placeholder="اذكر عدد المتعلمين المستهدفين أو طبيعة الدعم المطلوب تنسيقه..."></textarea>
          </label>

          <label class="consent-row">
            <input type="checkbox" bind:checked={consent} />
            <span>أفهم أن هذه البيانات تُنسَّق محلياً في متصفحي فقط ولا تُرسل أو تُخزَّن على أي خادم خارجي.</span>
          </label>

          {#if formError}
            <p class="form-err" role="alert">{formError}</p>
          {/if}

          <button type="submit" class="submit-btn">
            <Send size={15} aria-hidden="true" />
            <span>تجهيز مسودة الشراكة</span>
          </button>
        </form>

        <p class="privacy-foot">
          <Lock size={13} aria-hidden="true" />
          <span>معالجة محلية 100% · دون ملفات تتبع (Cookies)</span>
        </p>

        {#if submittedBrief}
          <div class="brief-box">
            <div class="brief-head">
              <span class="brief-ok">
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>المسودة جاهزة</span>
              </span>
              <button type="button" class="brief-copy" onclick={copyBrief}>
                {#if copiedBrief}
                  <Check size={14} aria-hidden="true" />
                  <span>تم النسخ</span>
                {:else}
                  <Copy size={14} aria-hidden="true" />
                  <span>نسخ</span>
                {/if}
              </button>
            </div>
            <pre>{submittedBrief}</pre>
            <div class="brief-actions">
              <a class="action-link" href={mailtoHref}>
                <Mail size={14} aria-hidden="true" />
                <span>فتح في تطبيق البريد</span>
              </a>
              <a class="action-link secondary" href="https://github.com/ajilisaifeddine-lab/bayda-maghreb/issues/new" target="_blank" rel="noopener noreferrer">
                <ShieldCheck size={14} aria-hidden="true" />
                <span>تذكرة عامة على GitHub</span>
              </a>
            </div>
            <p class="privacy-warn">تنبيه خصوصية: يُفضّل حذف البريد الإلكتروني الخاص قبل نشر أي نص في تذاكر GitHub العامة.</p>
          </div>
        {/if}
      </div>
    </div>
  </div>
</section>

<style>
  .sponsor-wrap { border-top: 1px solid var(--border); background: var(--surface); padding: 36px 20px; }
  .sponsor-inner { max-width: 1440px; margin: 0 auto; }
  .sponsor-grid { display: grid; grid-template-columns: 1.25fr 0.95fr; gap: 28px; align-items: start; }
  .eyebrow { margin: 0 0 8px; font-size: 0.85rem; font-weight: 600; color: var(--primary); }
  .sponsor-story h2 { margin: 0; font-size: clamp(1.45rem, 2.2vw, 1.9rem); line-height: 1.35; text-wrap: balance; }
  .lead { margin: 12px 0 20px; color: var(--text-muted); font-size: 0.96rem; line-height: 1.75; max-width: 62ch; }
  .roadmap { display: flex; flex-direction: column; gap: 14px; }
  .road-item { display: flex; gap: 14px; align-items: flex-start; padding-top: 12px; border-top: 1px solid var(--border); }
  .road-num { font-family: var(--font-code); font-size: 0.85rem; font-weight: 700; color: var(--primary); padding-top: 2px; }
  .road-item h3 { margin: 0 0 4px; font-size: 0.96rem; font-weight: 600; }
  .road-item p { margin: 0; font-size: 0.87rem; line-height: 1.65; color: var(--text-muted); }
  .legal-panel { margin-top: 22px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--bg); }
  .legal-head { display: flex; align-items: center; gap: 8px; color: var(--primary); margin-bottom: 10px; }
  .legal-head h3 { margin: 0; font-size: 0.95rem; font-weight: 700; color: var(--text); }
  .legal-list { margin: 0; padding-inline-start: 18px; display: flex; flex-direction: column; gap: 8px; font-size: 0.83rem; line-height: 1.65; color: var(--text-muted); }
  .legal-list strong { color: var(--text); }
  .legal-list a { color: var(--primary); font-weight: 600; text-decoration: underline; }
  .sponsor-card { border: 1px solid var(--border); border-radius: 12px; background: var(--bg); padding: 22px; }
  .sponsor-card h3 { margin: 0 0 6px; font-size: 1.08rem; }
  .card-sub { margin: 0 0 16px; font-size: 0.85rem; line-height: 1.6; color: var(--text-muted); }
  .sponsor-form { display: flex; flex-direction: column; gap: 12px; }
  .sponsor-form label { display: flex; flex-direction: column; gap: 5px; font-size: 0.84rem; font-weight: 600; }
  .sponsor-form label.consent-row { flex-direction: row; align-items: flex-start; gap: 8px; font-size: 0.8rem; font-weight: 500; color: var(--text-muted); line-height: 1.5; cursor: pointer; }
  .sponsor-form input:not([type="checkbox"]), .sponsor-form select, .sponsor-form textarea { padding: 9px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.88rem; }
  .form-err { margin: 0; font-size: 0.84rem; color: var(--danger); }
  .submit-btn { margin-top: 2px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 40px; padding: 0 18px; border: 0; border-radius: 8px; background: var(--primary); color: #fff; font: inherit; font-size: 0.9rem; font-weight: 600; cursor: pointer; }
  .privacy-foot { margin: 12px 0 0; display: flex; align-items: center; gap: 6px; font-size: 0.78rem; color: var(--text-muted); }
  .brief-box { margin-top: 16px; padding: 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); }
  .brief-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .brief-ok { display: inline-flex; align-items: center; gap: 6px; color: var(--success); font-size: 0.84rem; font-weight: 600; }
  .brief-copy { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface-muted); color: var(--text); font: inherit; font-size: 0.78rem; cursor: pointer; }
  .brief-box pre { margin: 0 0 10px; font-family: var(--font-body); font-size: 0.82rem; white-space: pre-wrap; color: var(--text-muted); }
  .brief-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .action-link { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 6px; background: var(--primary); color: #fff; font-size: 0.8rem; font-weight: 600; text-decoration: none; }
  .action-link.secondary { background: var(--surface-muted); color: var(--text); border: 1px solid var(--border); }
  .privacy-warn { margin: 8px 0 0; font-size: 0.75rem; color: var(--text-muted); }
  @media (max-width: 960px) { .sponsor-grid { grid-template-columns: 1fr; } }
</style>
