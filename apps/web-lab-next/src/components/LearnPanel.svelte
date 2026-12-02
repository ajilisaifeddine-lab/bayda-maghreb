<script lang="ts">
  import CloudDownload from '@lucide/svelte/icons/cloud-download';
  import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Lightbulb from '@lucide/svelte/icons/lightbulb';
  import Code2 from '@lucide/svelte/icons/code-2';
  import AlertCircle from '@lucide/svelte/icons/alert-circle';
  import Lock from '@lucide/svelte/icons/lock';
  import type { LessonsViewPayload } from '../lib/engineWorkerClient';
  import { CONCEPT_LABELS_AR, type TargetLangId } from '../lib/dialectsMeta';

  interface Props {
    dialectName: string;
    isArabScript: boolean;
    targetLang: TargetLangId;
    lessonsView: LessonsViewPayload;
    selectedLessonId: string;
    lessonCode: string;
    lessonExplains: string[];
    lessonHints: string[];
    revealedHints: number;
    lessonVerdict: { status: 'ok' | 'wrong' | 'error'; message: string } | null;
    lessonPreview: string;
    arrangedIndices: number[];
    solvedIds: string[];
    downloadingLessons: boolean;
    onDownloadLessons: () => void;
    onSelectLesson: (id: string) => void;
    onResetLesson: () => void;
    onVerifyLesson: () => void;
    onRevealHint: () => void;
    onPreviewTarget: () => void;
    onAddArrangeCard: (idx: number) => void;
    onChangeLessonCode: (next: string) => void;
  }

  let {
    dialectName,
    isArabScript,
    targetLang,
    lessonsView,
    selectedLessonId,
    lessonCode,
    lessonExplains,
    lessonHints,
    revealedHints,
    lessonVerdict,
    lessonPreview,
    arrangedIndices,
    solvedIds,
    downloadingLessons,
    onDownloadLessons,
    onSelectLesson,
    onResetLesson,
    onVerifyLesson,
    onRevealHint,
    onPreviewTarget,
    onAddArrangeCard,
    onChangeLessonCode
  }: Props = $props();

  let currentLesson = $derived(
    lessonsView.ready.find((l) => l.id === selectedLessonId) ?? lessonsView.ready[0] ?? null
  );
</script>

<div class="learn-grid">
  <aside class="pane learn-sidebar">
    <div class="pane-head">
      <h2>دروس {dialectName}</h2>
    </div>

    {#if !lessonsView.installed}
      <div class="learn-empty">
        <p>استخدم التحدي المدمج أو نزّل حزمة الدروس الكاملة لـ {dialectName} بضغطة واحدة.</p>
        <button type="button" class="run-btn" onclick={onDownloadLessons} disabled={downloadingLessons}>
          <CloudDownload size={15} aria-hidden="true" />
          <span>{downloadingLessons ? 'جارٍ التنزيل...' : 'تنزيل دروس اللهجة'}</span>
        </button>
      </div>
    {:else}
      <div class="lesson-list">
        {#each lessonsView.ready as lesson (lesson.id)}
          <button
            type="button"
            class="lesson-nav-btn"
            class:active={selectedLessonId === lesson.id}
            onclick={() => { onSelectLesson(lesson.id); }}
          >
            <span>{lesson.title}</span>
            {#if solvedIds.includes(lesson.id)}
              <CheckCircle2 size={15} aria-hidden="true" />
            {/if}
          </button>
        {/each}
      </div>
      {#if lessonsView.locked.length > 0}
        <div class="locked-section">
          <p class="locked-heading">دروس مقفلة ({lessonsView.locked.length})</p>
          {#each lessonsView.locked as locked (locked.id)}
            <div class="locked-item">
              <div class="locked-title">
                <Lock size={13} aria-hidden="true" />
                <span>{locked.title}</span>
              </div>
              <span class="locked-meta">
                {#if locked.missing.length > 0}
                  ينقصها: {locked.missing.map((m) => CONCEPT_LABELS_AR[m] ?? m).join('، ')}
                {:else}
                  مخطَّط قريباً
                {/if}
              </span>
            </div>
          {/each}
        </div>
      {/if}
    {/if}
  </aside>

  <section class="pane learn-stage">
    <div class="pane-head">
      <h2>{currentLesson ? currentLesson.title : 'الدرس التمهيدي: الطباعة (salam)'}</h2>
      <button type="button" class="pane-action" onclick={onResetLesson}>
        <RotateCcw size={14} aria-hidden="true" />
        <span>إعادة</span>
      </button>
    </div>

    <div class="learn-body">
      <p class="lesson-goal">
        {currentLesson ? currentLesson.goal : 'اطبع كلمة "salam" على الشاشة باستخدام أمر الطباعة الخاص بلهجتك.'}
      </p>

      {#if lessonExplains.length > 0}
        <ul class="explain-list">
          {#each lessonExplains as line, i (i)}
            <li>{line}</li>
          {/each}
        </ul>
      {/if}

      {#if currentLesson?.kind === 'arrange' && currentLesson.cards}
        <div class="arrange-area">
          <p class="sub-label">رتّب البطاقات بالترتيب الصحيح:</p>
          <div class="card-bank">
            {#each currentLesson.cards as card, idx (idx)}
              <button
                type="button"
                class="arrange-chip code-font"
                disabled={arrangedIndices.includes(idx)}
                onclick={() => { onAddArrangeCard(idx); }}
              >
                {card}
              </button>
            {/each}
          </div>
          <div class="arranged-preview code-font" dir={isArabScript ? 'rtl' : 'ltr'}>
            {arrangedIndices.map((idx) => currentLesson.cards![idx]).join(' ') || '// اختر البطاقات...'}
          </div>
        </div>
      {:else}
        <textarea
          data-testid="lesson-editor" class="lesson-editor code-font"
          class:rtl-editor={isArabScript}
          dir={isArabScript ? 'rtl' : 'ltr'}
          rows="7"
          spellcheck="false"
          placeholder={isArabScript ? 'قول("سلام")' : 'goul("salam")'}
          value={lessonCode}
          oninput={(e) => { onChangeLessonCode(e.currentTarget.value); }}
        ></textarea>
      {/if}

      <div class="learn-actions">
        <button type="button" data-testid="learn-verify-btn" class="run-btn" onclick={onVerifyLesson}>
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>تحقق من الحل</span>
        </button>

        {#if lessonHints.length > 0}
          <button type="button" class="tool-btn" onclick={onRevealHint}>
            <Lightbulb size={15} aria-hidden="true" />
            <span>تلميح ({revealedHints}/{lessonHints.length})</span>
          </button>
        {/if}

        <button type="button" class="tool-btn" onclick={onPreviewTarget}>
          <Code2 size={15} aria-hidden="true" />
          <span>معاينة {targetLang.toUpperCase()}</span>
        </button>
      </div>

      {#if revealedHints > 0}
        <div class="hint-box">
          {#each lessonHints.slice(0, revealedHints) as h, idx (idx)}
            <p>{idx + 1}. {h}</p>
          {/each}
        </div>
      {/if}

      {#if lessonPreview}
        <pre class="transpiled-code code-font" dir="ltr">{lessonPreview}</pre>
      {/if}

      {#if lessonVerdict}
        <div
          data-testid="learn-verdict" class="verdict-box"
          class:ok={lessonVerdict.status === 'ok'}
          class:fail={lessonVerdict.status !== 'ok'}
          role="status"
        >
          {#if lessonVerdict.status === 'ok'}
            <CheckCircle2 size={17} aria-hidden="true" />
          {:else}
            <AlertCircle size={17} aria-hidden="true" />
          {/if}
          <span>{lessonVerdict.message}</span>
        </div>
      {/if}
    </div>
  </section>
</div>

<style>
  .learn-grid {
    display: grid;
    grid-template-columns: 300px 1fr;
    gap: 14px;
  }

  .pane {
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--surface);
    display: flex;
    flex-direction: column;
    min-height: 520px;
    overflow: hidden;
  }

  .pane-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-muted);
  }

  .pane-head h2 {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 700;
  }

  .learn-empty,
  .learn-body {
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .lesson-list {
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .lesson-nav-btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: var(--text);
    font: inherit;
    font-size: 0.86rem;
    font-weight: 600;
    cursor: pointer;
    text-align: start;
  }

  .locked-section {
    padding: 8px 10px 12px;
    border-top: 1px dashed var(--border);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .locked-heading {
    margin: 2px 2px 4px;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--text-muted);
  }

  .locked-item {
    padding: 8px 10px;
    border: 1px dashed var(--border);
    border-radius: 8px;
    background: var(--surface-muted);
    display: flex;
    flex-direction: column;
    gap: 3px;
    opacity: 0.82;
  }

  .locked-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.81rem;
    font-weight: 600;
    color: var(--text);
  }

  .locked-meta {
    font-size: 0.74rem;
    color: var(--text-muted);
  }

  .lesson-nav-btn.active {
    border-color: var(--primary);
    background: var(--primary-soft);
    color: var(--primary);
  }

  .lesson-goal {
    margin: 0;
    font-size: 0.96rem;
    line-height: 1.7;
  }

  .explain-list {
    margin: 0;
    padding-inline-start: 20px;
    font-size: 0.88rem;
    color: var(--text-muted);
    line-height: 1.7;
  }

  .lesson-editor {
    width: 100%;
    padding: 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: var(--text);
    font-size: 0.92rem;
    line-height: 1.6;
  }

  .lesson-editor.rtl-editor {
    text-align: right;
    font-family: var(--font-body);
    font-size: 0.98rem;
  }

  .sub-label {
    margin: 0 0 8px;
    font-size: 0.85rem;
    color: var(--text-muted);
  }

  .card-bank {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 10px;
  }

  .arrange-chip {
    padding: 6px 12px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    cursor: pointer;
  }

  .arranged-preview {
    padding: 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface-muted);
  }

  .learn-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .pane-action,
  .tool-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
    font-size: 0.83rem;
    font-weight: 600;
    cursor: pointer;
  }

  .run-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 38px;
    padding: 0 16px;
    border: 0;
    border-radius: 8px;
    background: var(--primary);
    color: #ffffff;
    font: inherit;
    font-size: 0.86rem;
    font-weight: 600;
    cursor: pointer;
  }

  .hint-box {
    padding: 12px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface-muted);
    font-size: 0.86rem;
  }

  .hint-box p {
    margin: 4px 0;
  }

  .transpiled-code {
    margin: 0;
    padding: 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg);
    overflow: auto;
    font-size: 0.88rem;
    line-height: 1.65;
    text-align: left;
  }

  .verdict-box {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 14px;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 600;
  }

  .verdict-box.ok {
    background: var(--success-soft);
    color: var(--success);
  }

  .verdict-box.fail {
    background: var(--danger-soft);
    color: var(--danger);
  }

  @media (max-width: 760px) {
    .learn-grid {
      grid-template-columns: 1fr;
    }
    .pane {
      min-height: 340px;
    }
  }
</style>
