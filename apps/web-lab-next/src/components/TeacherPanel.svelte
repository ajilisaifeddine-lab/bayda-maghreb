<script lang="ts">
  import Lock from "@lucide/svelte/icons/lock";
  import Unlock from "@lucide/svelte/icons/unlock";
  import Download from "@lucide/svelte/icons/download";
  import Upload from "@lucide/svelte/icons/upload";
  import Share2 from "@lucide/svelte/icons/share-2";
  import QrCode from "@lucide/svelte/icons/qr-code";
  import Copy from "@lucide/svelte/icons/copy";
  import X from "@lucide/svelte/icons/x";
  import Lightbulb from "@lucide/svelte/icons/lightbulb";
  import ArrowLeftRight from "@lucide/svelte/icons/arrow-left-right";
  import { tc, type UiLocale } from "../lib/i18n";
  import { encodeQrMatrix, renderQrSvg } from "../lib/qrSvg";
  import {
    classroom, persistClassroom, setEditorLocked, toggleTeacherPersona,
    buildClassroomShareUrl, exportSessionText, importSessionText, type Session
  } from "../lib/classroomSession.svelte";

  interface Props {
    locale: UiLocale; onNotify: (msg: string) => void;
    onApplySession: (s: Session) => void; onSwitchPersona: (code: string) => void; currentCode: string;
  }
  let { locale, onNotify, onApplySession, onSwitchPersona, currentCode }: Props = $props();
  let fileInput = $state<HTMLInputElement | null>(null);
  let qrOpen = $state(false);
  let qrUrl = $state("");
  const CLASS_PH: Record<UiLocale, string> = {
    ar: "القسم / الفوج", fr: "Classe / Groupe", en: "Class / Group",
    es: "Clase / Grupo", it: "Classe / Gruppo", de: "Klasse / Gruppe", nl: "Klas / Groep"
  };
  const LESSON_PH: Record<UiLocale, string> = {
    ar: "عنوان الدرس", fr: "Titre de la leçon", en: "Lesson title",
    es: "Título de la lección", it: "Titolo della lezione", de: "Lektionstitel", nl: "Lestitel"
  };

  function syncTeacherCode() {
    const buf = classroom.teacherBuffer || classroom.session.teacherCode;
    classroom.session.teacherCode = classroom.persona === "presenting" ? currentCode : buf;
  }
  function handlePersonaToggle() {
    if (classroom.persona === "presenting") classroom.teacherBuffer = currentCode;
    else classroom.studentBuffer = currentCode;
    const next = toggleTeacherPersona();
    onSwitchPersona(next === "presenting" ? (classroom.teacherBuffer || currentCode) : (classroom.studentBuffer || ""));
  }
  function downloadSession() {
    syncTeacherCode();
    const blob = new Blob([exportSessionText()], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "lesson.bayda-session.json"; a.click(); URL.revokeObjectURL(url);
    onNotify(tc(locale, "saveSession"));
  }
  async function copySessionLink() {
    syncTeacherCode();
    const url = buildClassroomShareUrl(window.location.href);
    try { await navigator.clipboard.writeText(url); onNotify(tc(locale, "copyQrLink")); } catch { onNotify(url); }
  }
  function openQrModal() { syncTeacherCode(); qrUrl = buildClassroomShareUrl(window.location.href); qrOpen = true; }
  function downloadQrFile() {
    try {
      const { svg } = renderQrSvg(qrUrl, { sizePx: 320, label: classroom.session.lessonTitle || "Bayda Classroom QR" });
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob); const a = document.createElement("a");
      a.href = url; a.download = "classroom-qr.svg"; a.click(); URL.revokeObjectURL(url);
    } catch {}
  }
  let qrMatrix = $derived.by(() => {
    if (qrOpen === false || qrUrl.length === 0) return null;
    try { return { ok: true as const, data: encodeQrMatrix(qrUrl) }; } catch { return { ok: false as const }; }
  });
  async function handleImport(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (file === undefined) return;
    const res = importSessionText(await file.text());
    if (res.ok) { onApplySession(res.session); onNotify(tc(locale, "openSession")); } else { onNotify(res.reason); }
    if (fileInput) fileInput.value = "";
  }
</script>
<section class="teacher-bar" aria-label={tc(locale, "roleTeacher")}>
  <div class="teacher-fields">
    <input type="text" bind:value={classroom.session.className} oninput={persistClassroom} placeholder={CLASS_PH[locale]} />
    <input type="text" bind:value={classroom.session.lessonTitle} oninput={persistClassroom} placeholder={LESSON_PH[locale]} />
    <div class="step-ctrl">
      <button type="button" onclick={() => { if (classroom.session.currentStepIndex > 1) { classroom.session.currentStepIndex -= 1; persistClassroom(); } }}>-</button>
      <span>{tc(locale, "statusStep")} {classroom.session.currentStepIndex}/{classroom.session.totalSteps}</span>
      <button type="button" onclick={() => { classroom.session.currentStepIndex += 1; if (classroom.session.currentStepIndex > classroom.session.totalSteps) classroom.session.totalSteps = classroom.session.currentStepIndex; persistClassroom(); }}>+</button>
    </div>
  </div>
  <div class="teacher-actions">
    <button type="button" class="t-btn" class:active={classroom.showTeacherNotes} onclick={() => { classroom.showTeacherNotes = classroom.showTeacherNotes === false; persistClassroom(); }}><Lightbulb size={14} /><span>{tc(locale, "teacherNotes")}</span></button>
    <button type="button" data-testid="teacher-lock-btn" class="t-btn" class:locked={classroom.session.lockedEditor} onclick={() => { setEditorLocked(classroom.session.lockedEditor === false); }}>{#if classroom.session.lockedEditor}<Lock size={14} /><span>{tc(locale, "unlockEditor")}</span>{:else}<Unlock size={14} /><span>{tc(locale, "lockEditor")}</span>{/if}</button>
    <button type="button" class="t-btn" onclick={handlePersonaToggle}><ArrowLeftRight size={14} /><span>{classroom.persona === "presenting" ? tc(locale, "teacherPresenting") : tc(locale, "teacherPracticing")}</span></button>
    <button type="button" data-testid="teacher-export-btn" class="t-btn" onclick={downloadSession}><Download size={14} /><span>{tc(locale, "saveSession")}</span></button>
    <button type="button" class="t-btn" onclick={() => fileInput?.click()}><Upload size={14} /><span>{tc(locale, "openSession")}</span></button>
    <input data-testid="teacher-import-input" bind:this={fileInput} type="file" accept=".json" hidden onchange={handleImport} />
    <button type="button" class="t-btn primary" onclick={copySessionLink}><Share2 size={14} /><span>{tc(locale, "shareSession")}</span></button>
    <button type="button" data-testid="teacher-qr-btn" class="t-btn primary" onclick={openQrModal}><QrCode size={14} /><span>{tc(locale, "qrBtn")}</span></button>
  </div>
  {#if classroom.showTeacherNotes}
    <textarea class="teacher-notes-box" rows="2" bind:value={classroom.session.teacherNotes} oninput={persistClassroom} placeholder={tc(locale, "teacherNotes")}></textarea>
  {/if}
  {#if qrOpen}
    <div class="qr-backdrop" role="dialog" aria-modal="true" data-testid="classroom-qr-dialog" aria-label={tc(locale, "qrModalTitle")}>
      <div class="qr-dialog">
        <div class="qr-head">
          <h3>{tc(locale, "qrModalTitle")}</h3>
          <button type="button" data-testid="classroom-qr-close" class="qr-close" onclick={() => (qrOpen = false)} aria-label="Close"><X size={16} /></button>
        </div>
        {#if classroom.session.lessonTitle || classroom.session.className}
          <p class="qr-meta">{[classroom.session.className, classroom.session.lessonTitle].filter(Boolean).join(" · ")}</p>
        {/if}
        {#if qrMatrix && qrMatrix.ok}
          <div class="qr-frame">
            <svg data-testid="classroom-qr-svg" viewBox="0 0 {qrMatrix.data.viewSize} {qrMatrix.data.viewSize}" width="220" height="220" shape-rendering="crispEdges" role="img" aria-label={tc(locale, "qrModalTitle")}>
              <rect width={qrMatrix.data.viewSize} height={qrMatrix.data.viewSize} fill="rgb(255,255,255)" />
              <path d={qrMatrix.data.path} fill="rgb(15,23,42)" />
            </svg>
          </div>
        {:else}
          <p class="qr-meta">{tc(locale, "shareSession")}</p>
        {/if}
        <div class="qr-actions">
          <button type="button" class="t-btn" onclick={copySessionLink}><Copy size={14} /><span>{tc(locale, "copyQrLink")}</span></button>
          {#if qrMatrix && qrMatrix.ok}
            <button type="button" class="t-btn primary" onclick={downloadQrFile}><Download size={14} /><span>{tc(locale, "downloadQrSvg")}</span></button>
          {/if}
        </div>
      </div>
    </div>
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
  .qr-backdrop { position: fixed; inset: 0; z-index: 120; background: rgba(2,6,23,0.65); display: flex; align-items: center; justify-content: center; padding: 16px; }
  .qr-dialog { width: min(360px, calc(100vw - 32px)); border: 1px solid var(--border); border-radius: 14px; background: var(--surface); padding: 16px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 18px 42px rgba(2,6,23,0.35); }
  .qr-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .qr-head h3 { margin: 0; font-size: 0.96rem; font-weight: 700; }
  .qr-close { border: 0; background: transparent; color: var(--text-muted); cursor: pointer; padding: 4px; }
  .qr-meta { margin: 0; font-size: 0.82rem; color: var(--text-muted); font-weight: 600; }
  .qr-frame { background: rgb(255,255,255); padding: 12px; border-radius: 12px; border: 1px solid var(--border); display: flex; justify-content: center; }
  .qr-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
</style>
