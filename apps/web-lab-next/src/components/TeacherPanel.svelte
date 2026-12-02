<script lang="ts">
  import Lock from '@lucide/svelte/icons/lock';
  import Unlock from '@lucide/svelte/icons/unlock';
  import Download from '@lucide/svelte/icons/download';
  import Upload from '@lucide/svelte/icons/upload';
  import Share2 from '@lucide/svelte/icons/share-2';
  import Lightbulb from '@lucide/svelte/icons/lightbulb';
  import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
  import { tc, type UiLocale } from '../lib/i18n';
  import { classroom, persistClassroom, setEditorLocked, toggleTeacherPersona, buildClassroomShareUrl, exportSessionText, importSessionText, type Session } from '../lib/classroomSession.svelte';
  interface Props { locale: UiLocale; onNotify: (msg: string) => void; onApplySession: (s: Session) => void; onSwitchPersona: (code: string) => void; currentCode: string; }
  let { locale, onNotify, onApplySession, onSwitchPersona, currentCode }: Props = $props();
  let fileInput = $state<HTMLInputElement | null>(null);
  const CLASS_PH: Record<UiLocale, string> = { ar: "القسم / الفوج", fr: "Classe / Groupe", en: "Class / Group", es: "Clase / Grupo", it: "Classe / Gruppo", de: "Klasse / Gruppe", nl: "Klas / Groep" };
  const LESSON_PH: Record<UiLocale, string> = { ar: "عنوان الدرس", fr: "Titre de la leçon", en: "Lesson title", es: "Título de la lección", it: "Titolo della lezione", de: "Lektionstitel", nl: "Lestitel" };
  function handlePersonaToggle() {
    if (classroom.persona === 'presenting') classroom.teacherBuffer = currentCode; else classroom.studentBuffer = currentCode;
    const next = toggleTeacherPersona();
    onSwitchPersona(next === 'presenting' ? (classroom.teacherBuffer || currentCode) : (classroom.studentBuffer || ''));
  }
  function downloadSession() {
    classroom.session.teacherCode = classroom.persona === 'presenting' ? currentCode : (classroom.teacherBuffer || classroom.session.teacherCode);
    const json = exportSessionText();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'lesson.bayda-session.json'; a.click(); URL.revokeObjectURL(url);
    onNotify(tc(locale, 'saveSession'));
  }
  async function copySessionLink() {
    classroom.session.teacherCode = classroom.persona === 'presenting' ? currentCode : (classroom.teacherBuffer || classroom.session.teacherCode);
    const url = buildClassroomShareUrl(window.location.href);
    try { await navigator.clipboard.writeText(url); onNotify(tc(locale, 'copyQrLink')); } catch { onNotify(url); }
  }
  async function handleImport(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0]; if (Boolean(file) === false) return;
    const res = importSessionText(await file!.text());
    if (res.ok) { onApplySession(res.session); onNotify(tc(locale, 'openSession')); } else { onNotify(res.reason); }
    if (fileInput) fileInput.value = '';
  }
</script>
<section class="teacher-bar" aria-label={tc(locale, 'roleTeacher')}>
  <div class="teacher-fields">
    <input type="text" bind:value={classroom.session.className} oninput={persistClassroom} placeholder={CLASS_PH[locale]} />
    <input type="text" bind:value={classroom.session.lessonTitle} oninput={persistClassroom} placeholder={LESSON_PH[locale]} />
    <div class="step-ctrl"><button type="button" onclick={() => { if (classroom.session.currentStepIndex > 1) { classroom.session.currentStepIndex -= 1; persistClassroom(); } }}>-</button><span>{tc(locale, 'statusStep')} {classroom.session.currentStepIndex}/{classroom.session.totalSteps}</span><button type="button" onclick={() => { classroom.session.currentStepIndex += 1; if (classroom.session.currentStepIndex > classroom.session.totalSteps) classroom.session.totalSteps = classroom.session.currentStepIndex; persistClassroom(); }}>+</button></div>
  </div>
  <div class="teacher-actions">
    <button type="button" class="t-btn" class:active={classroom.showTeacherNotes} onclick={() => { classroom.showTeacherNotes = classroom.showTeacherNotes === false; persistClassroom(); }}><Lightbulb size={14} /><span>{tc(locale, 'teacherNotes')}</span></button>
    <button type="button" data-testid="teacher-lock-btn" class="t-btn" class:locked={classroom.session.lockedEditor} onclick={() => { setEditorLocked(classroom.session.lockedEditor === false); }}>{#if classroom.session.lockedEditor}<Lock size={14} /><span>{tc(locale, 'unlockEditor')}</span>{:else}<Unlock size={14} /><span>{tc(locale, 'lockEditor')}</span>{/if}</button>
    <button type="button" class="t-btn" onclick={handlePersonaToggle}><ArrowLeftRight size={14} /><span>{classroom.persona === 'presenting' ? tc(locale, 'teacherPresenting') : tc(locale, 'teacherPracticing')}</span></button>
    <button type="button" data-testid="teacher-export-btn" class="t-btn" onclick={downloadSession}><Download size={14} /><span>{tc(locale, 'saveSession')}</span></button>
    <button type="button" class="t-btn" onclick={() => fileInput?.click()}><Upload size={14} /><span>{tc(locale, 'openSession')}</span></button>
    <input data-testid="teacher-import-input" bind:this={fileInput} type="file" accept=".json" hidden onchange={handleImport} />
    <button type="button" class="t-btn primary" onclick={copySessionLink}><Share2 size={14} /><span>{tc(locale, 'shareSession')}</span></button>
  </div>
  {#if classroom.showTeacherNotes}
    <textarea class="teacher-notes-box" rows="2" bind:value={classroom.session.teacherNotes} oninput={persistClassroom} placeholder={tc(locale, 'teacherNotes')}></textarea>
  {/if}
</section>
<style>
  .teacher-bar { border: 1px solid var(--border); border-radius: 12px; background: var(--surface); padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
  .teacher-fields, .teacher-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .teacher-fields input { height: 34px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; font-size: 0.82rem; min-width: 150px; flex: 1; }
  .step-ctrl { display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); font-size: 0.8rem; font-weight: 700; }
  .step-ctrl button { width: 26px; height: 26px; border: 0; border-radius: 6px; background: var(--surface-muted); color: var(--text); cursor: pointer; font-weight: 700; }
  .t-btn { display: inline-flex; align-items: center; gap: 5px; height: 34px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .t-btn.active { border-color: var(--primary); color: var(--primary); background: var(--primary-soft); }
  .t-btn.locked { border-color: var(--danger); color: var(--danger); background: var(--danger-soft); }
  .t-btn.primary { background: var(--primary); border-color: var(--primary); color: rgb(255,255,255); }
  .teacher-notes-box { width: 100%; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; font-size: 0.84rem; resize: vertical; }
</style>
