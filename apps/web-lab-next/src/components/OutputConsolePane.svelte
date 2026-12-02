<script lang="ts">
  import Copy from "@lucide/svelte/icons/copy";
  import Check from "@lucide/svelte/icons/check";
  import Download from "@lucide/svelte/icons/download";
  import Terminal from "@lucide/svelte/icons/terminal";
  import Code2 from "@lucide/svelte/icons/code-2";
  import AlertCircle from "@lucide/svelte/icons/alert-circle";
  import Volume2 from "@lucide/svelte/icons/volume-2";
  import Trash2 from "@lucide/svelte/icons/trash-2";
  import Maximize2 from "@lucide/svelte/icons/maximize-2";
  import { TARGET_LANGUAGES, type TargetLangId } from "../lib/dialectsMeta";
  import { t, tc, getLangMeta, type UiLocale } from "../lib/i18n";
  import { speakText } from "../lib/preferences.svelte";
  import type { GuidedError } from "../lib/dialectScaffolding";
  import { tip } from "../lib/tooltip";

  interface Props {
    locale: UiLocale;
    dialectId: string;
    targetLang: TargetLangId;
    transpiledCode: string;
    compareCode: string;
    outputs: string[];
    lastRunMs: number | null;
    awaitingPrompt: string | undefined;
    guidedError: GuidedError | null;
    showExtraHint: boolean;
    isProjector: boolean;
    isTeacher: boolean;
    isEditorReadOnly: boolean;
    showTranspiledPanel: boolean;
    hiddenOnMobile: boolean;
    onClear: () => void;
    onOpenProjector: () => void;
    onShowExtraHint: () => void;
    onApplyFix: (patchedCode: string) => void;
    onSubmitPrompt: (reply: string) => void;
  }

  let {
    locale, dialectId, targetLang, transpiledCode, compareCode, outputs, lastRunMs,
    awaitingPrompt, guidedError, showExtraHint, isProjector, isTeacher,
    isEditorReadOnly, showTranspiledPanel, hiddenOnMobile,
    onClear, onOpenProjector, onShowExtraHint, onApplyFix, onSubmitPrompt
  }: Props = $props();

  let promptReply = $state("");
  let copiedCode = $state(false);

  async function copyOutput() {
    if (transpiledCode) { await navigator.clipboard.writeText(transpiledCode); copiedCode = true; setTimeout(() => (copiedCode = false), 1500); }
  }
  function downloadOutputFile() {
    const meta = TARGET_LANGUAGES.find((tl) => tl.id === targetLang) ?? TARGET_LANGUAGES[0];
    const blob = new Blob([transpiledCode], { type: "text/plain;charset=utf-8" });
    const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = "bayda-" + dialectId + "." + meta.ext; a.click(); URL.revokeObjectURL(u);
  }
  function handlePrompt(ev: SubmitEvent) {
    ev.preventDefault(); const val = promptReply; promptReply = ""; onSubmitPrompt(val);
  }
</script>

<section class="pane output-pane" class:mob-hide={hiddenOnMobile}>
  <div class="pane-head">
    <div class="head-title"><Terminal size={15} /><h2>{t(locale, "outputTitle")}</h2></div>
    <div class="head-actions">
      {#if lastRunMs}<span class="ms-badge">{lastRunMs} ms</span>{/if}
      <button type="button" class="pane-action" onclick={() => speakText(outputs.join(". "), getLangMeta(locale).speechLang)} use:tip={t(locale, "speakOut")}><Volume2 size={14} /></button>
      <button type="button" class="pane-action" onclick={onClear} use:tip={t(locale, "clearOut")}><Trash2 size={14} /></button>
      {#if isTeacher}<button type="button" class="pane-action" onclick={onOpenProjector} use:tip={tc(locale, "roleProjector")}><Maximize2 size={14} /></button>{/if}
    </div>
  </div>
  <div class="console-box" class:console-high-contrast={isTeacher || isProjector}>
    {#if guidedError}
      <div class="console-error" role="alert">
        <div class="err-top"><AlertCircle size={16} /><strong>{guidedError.title}</strong></div>
        <p class="err-clue">{guidedError.socraticClue}</p>
        {#if showExtraHint}<p class="err-clue sub">{guidedError.extraHint}</p>{/if}
        <div class="err-actions">
          <button type="button" class="pane-action" onclick={onShowExtraHint}>{t(locale, "errHintBtn")}</button>
          {#if guidedError.patchedCode && isEditorReadOnly === false}
            <button type="button" class="run-btn" onclick={() => { if (guidedError?.patchedCode) onApplyFix(guidedError.patchedCode); }}>{guidedError.suggestedFixLabel || t(locale, "errFixBtn")}</button>
          {/if}
        </div>
      </div>
    {:else if (awaitingPrompt === undefined) === false}
      <form class="prompt-form" onsubmit={handlePrompt}><p>{awaitingPrompt || "..."}</p><div class="prompt-row"><input type="text" bind:value={promptReply} /><button type="submit" class="run-btn">OK</button></div></form>
    {:else if outputs.length > 0}
      <pre data-testid="console-lines" class="console-lines code-font" class:projector-output-text={isProjector} dir="ltr">{outputs.join("\n")}</pre>
    {:else}
      <p class="console-placeholder">...</p>
    {/if}
  </div>
  {#if showTranspiledPanel && isProjector === false}
    <div class="pane-head sub-head">
      <div class="head-title"><Code2 size={15} /><h2>{t(locale, "transpiledTitle")} ({targetLang.toUpperCase()})</h2></div>
      <div class="head-actions">
        <button type="button" class="pane-action" onclick={copyOutput}>{#if copiedCode}<Check size={14} /><span>{t(locale, "copied")}</span>{:else}<Copy size={14} /><span>{t(locale, "copy")}</span>{/if}</button>
        <button type="button" class="pane-action" onclick={downloadOutputFile}><Download size={14} /></button>
      </div>
    </div>
    <div class="dual-wrap" class:dual-active={Boolean(compareCode)}>
      <pre class="transpiled-code code-font" dir="ltr"><code>{transpiledCode}</code></pre>
      {#if compareCode}<pre data-testid="compare-col" class="transpiled-code code-font compare-col" dir="ltr"><code>{compareCode}</code></pre>{/if}
    </div>
  {/if}
</section>

<style>
  .pane { border: 1px solid var(--border); border-radius: 12px; background: var(--surface); display: flex; flex-direction: column; min-height: 500px; overflow: hidden; }
  .pane-head { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; border-bottom: 1px solid var(--border); background: var(--surface-muted); gap: 8px; }
  .pane-head.sub-head { border-top: 1px solid var(--border); }
  .pane-head h2 { margin: 0; font-size: 0.88rem; font-weight: 700; }
  .head-title, .head-actions { display: inline-flex; align-items: center; gap: 6px; }
  .ms-badge { font-family: var(--font-code); font-size: 0.72rem; color: var(--text-muted); }
  .pane-action { display: inline-flex; align-items: center; gap: 5px; height: 34px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .run-btn { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 15px; border: 0; border-radius: 8px; background: var(--primary); color: rgb(255,255,255); font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
  .console-box { padding: 14px; min-height: 150px; flex: 1; overflow-y: auto; }
  .console-lines { margin: 0; font-size: 0.94rem; line-height: 1.6; color: inherit; white-space: pre-wrap; }
  .console-error { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: 8px; background: var(--danger-soft); color: var(--danger); font-size: 0.85rem; }
  .err-top, .err-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .err-clue { margin: 0; color: var(--text); font-size: 0.83rem; }
  .prompt-row { display: flex; gap: 8px; } .prompt-row input { flex: 1; height: 36px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); }
  .dual-wrap { display: grid; grid-template-columns: 1fr; max-height: 240px; overflow: auto; }
  .dual-wrap.dual-active { grid-template-columns: 1fr 1fr; }
  .compare-col { border-inline-start: 1px solid var(--border); }
  .transpiled-code { margin: 0; padding: 12px; font-size: 0.84rem; line-height: 1.55; }
  @media (max-width: 767px) { .dual-wrap.dual-active { grid-template-columns: 1fr; } .mob-hide { display: none; } }
</style>
