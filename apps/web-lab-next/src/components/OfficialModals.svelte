<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import ExternalLink from '@lucide/svelte/icons/external-link';

  interface Props {
    modal: 'docs' | 'about' | null;
    onClose: () => void;
  }

  let { modal, onClose }: Props = $props();
</script>

{#if modal}
  <div class="modal-backdrop" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <h2 id="modal-title">
          {modal === 'docs' ? 'التوثيق السريع للغة Bayda' : 'حول Bayda Lab والرخصة'}
        </h2>
        <button type="button" class="close-x" onclick={onClose} aria-label="إغلاق">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {#if modal === 'docs'}
        <div class="modal-body">
          <p class="intro">
            يدعم المختبر 13 حزمة لهجة مغاربية وأمازيغية عبر 3 أنظمة كتابة، ويحوّل الشيفرة عبر تحليل نحوي (AST) داخل Web Worker معزول مع تنفيذ فوري وآمن دون استخدام <code>eval</code>.
          </p>
          <div class="docs-table">
            <div class="docs-row head">
              <span>المفهوم</span>
              <span>مثال بالدارجة</span>
              <span>JavaScript / Python</span>
            </div>
            <div class="docs-row">
              <span>الطباعة</span>
              <code dir="ltr">ktab("Salam")</code>
              <code dir="ltr">console.log / print</code>
            </div>
            <div class="docs-row">
              <span>المتغير</span>
              <code dir="ltr">dir x = 10</code>
              <code dir="ltr">let x = 10 / x = 10</code>
            </div>
            <div class="docs-row">
              <span>الشرط</span>
              <code dir="ltr">ila (x > 5) &#123; ... &#125;</code>
              <code dir="ltr">if (x > 5) / if x > 5:</code>
            </div>
            <div class="docs-row">
              <span>التكرار</span>
              <code dir="ltr">madam (x &lt; 10) &#123; ... &#125;</code>
              <code dir="ltr">while (...)</code>
            </div>
          </div>
          <p class="note">
            استخدم المعجم التفاعلي داخل المختبر للبحث عن المفردات الخاصة بكل لهجة وإدراجها بضغطة واحدة.
          </p>
        </div>
      {:else}
        <div class="modal-body">
          <p class="meta">Bayda Lab · الإصدار 2.1.3 · رخصة AGPL-3.0-or-later</p>
          <p class="intro">
            مبادرة مفتوحة المصدر لتقريب علوم الحاسوب للمتعلمين في شمال أفريقيا بلغاتهم الأم، مطوّرة بواسطة <strong>Ajili Saifeddine</strong>.
          </p>
          <p class="en-notice" dir="ltr">
            This program is free software under the GNU Affero General Public License v3.0 or later and comes with ABSOLUTELY NO WARRANTY.
          </p>
          <div class="modal-links">
            <a href="https://github.com/ajilisaifeddine-lab/bayda-maghreb" target="_blank" rel="noopener noreferrer">
              <span>مستودع الشيفرة المصدرية على GitHub</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
            <a href="https://www.gnu.org/licenses/agpl-3.0.html" target="_blank" rel="noopener noreferrer">
              <span>نص رخصة AGPL-3.0 الكامل</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }

  .modal-dialog {
    width: 100%;
    max-width: 580px;
    border-radius: 12px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    overflow: hidden;
  }

  .modal-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
    border-bottom: 1px solid var(--border);
  }

  .modal-head h2 {
    margin: 0;
    font-size: 1.05rem;
  }

  .close-x {
    width: 34px;
    height: 34px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface-muted);
    color: var(--text);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .modal-body {
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    font-size: 0.92rem;
    line-height: 1.7;
  }

  .meta {
    margin: 0;
    font-family: var(--font-code);
    font-size: 0.8rem;
    color: var(--text-muted);
  }

  .intro, .note {
    margin: 0;
  }

  .note {
    font-size: 0.85rem;
    color: var(--text-muted);
  }

  .en-notice {
    margin: 0;
    font-size: 0.82rem;
    color: var(--text-muted);
  }

  .docs-table {
    border: 1px solid var(--border);
    border-radius: 8px;
    overflow: hidden;
  }

  .docs-row {
    display: grid;
    grid-template-columns: 0.8fr 1.2fr 1.2fr;
    gap: 10px;
    padding: 9px 12px;
    border-top: 1px solid var(--border);
    font-size: 0.84rem;
    align-items: center;
  }

  .docs-row.head {
    border-top: 0;
    background: var(--surface-muted);
    font-weight: 600;
  }

  .modal-links {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .modal-links a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface-muted);
    color: var(--primary);
    text-decoration: none;
    font-weight: 600;
    font-size: 0.88rem;
  }
</style>
