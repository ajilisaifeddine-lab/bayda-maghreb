<script lang="ts">
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import Trash2 from "@lucide/svelte/icons/trash-2";
  import Lock from "@lucide/svelte/icons/lock";
  import { TIFINAGH_CHARS } from "../lib/dialectsMeta";
  import { t, tc, type UiLocale } from "../lib/i18n";
  import { prefs } from "../lib/preferences.svelte";
  import { highlightDialectHtml } from "../lib/dialectScaffolding";
  import { tip } from "../lib/tooltip";

  const SYMBOLS = ["(", ")", "{", "}", "\"", "=", ";"];
  const STARTER_TEMPLATES = [
    { id: "greet", label: "Greet & If", requires: ["print", "if", "true"] },
    { id: "loop", label: "Loop", requires: ["let", "while", "print"] },
    { id: "for", label: "1..3", requires: ["for", "print"] },
    { id: "fn", label: "Fn", requires: ["function", "return", "print"] }
  ] as const;

  interface Props {
    code: string;
    locale: UiLocale;
    dialectTitle: string;
    keywords: Record<string, string>;
    isArabScript: boolean;
    isTifinaghScript: boolean;
    isEditorReadOnly: boolean;
    isProjector: boolean;
    isLockedBanner: boolean;
    hiddenOnMobile: boolean;
    scriptSuggestionLabel: string | null;
    onSwitchSuggestedScript: () => void;
    onRunShortcut: () => void;
    onReset: () => void;
    onMissingPack: () => void;
  }

  let {
    code = $bindable(),
    locale,
    dialectTitle,
    keywords,
    isArabScript,
    isTifinaghScript,
    isEditorReadOnly,
    isProjector,
    isLockedBanner,
    hiddenOnMobile,
    scriptSuggestionLabel,
    onSwitchSuggestedScript,
    onRunShortcut,
    onReset,
    onMissingPack
  }: Props = $props();

  let editorEl = $state<HTMLTextAreaElement | null>(null);
  let hlEl = $state<HTMLPreElement | null>(null);
  let lineNumbers = $derived(Array.from({ length: Math.max(1, code.split("\n").length) }, (_, i) => i + 1));
  let highlightedHtml = $derived(highlightDialectHtml(code, keywords));

  function findKw(c: string): string | null {
    for (const [w, k] of Object.entries(keywords)) { if (k === c) return w; }
    return null;
  }
  function hasTemplateConcepts(reqs: readonly string[]): boolean {
    return reqs.every((r) => Boolean(findKw(r)));
  }
  function applyStarterTemplate(tplId: (typeof STARTER_TEMPLATES)[number]["id"]) {
    const p = findKw("print"); const i = findKw("if"); const tv = findKw("true");
    const l = findKw("let"); const w = findKw("while"); const f = findKw("for");
    const fn = findKw("function"); const ret = findKw("return");
    let next = "";
    if (tplId === "greet" && p && i && tv) next = [p + "(\"Salam\")", i + " (" + tv + ") {", "    " + p + "(\"Bayda Lab\")", "}"].join("\n");
    else if (tplId === "loop" && l && w && p) next = [l + " n = 1", w + " (n <= 3) {", "    " + p + "(n)", "    n = n + 1", "}"].join("\n");
    else if (tplId === "for" && f && p) next = [f + " (k : 1..3) {", "    " + p + "(k)", "}"].join("\n");
    else if (tplId === "fn" && fn && ret && p) next = [fn + " calc(a, b) {", "    " + ret + " a + b", "}", p + "(calc(4, 5))"].join("\n");
    if (next.length === 0) { onMissingPack(); return; }
    code = next;
    onRunShortcut();
  }
  function handleEditorKeydown(e: KeyboardEvent) {
    if (isEditorReadOnly) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); onRunShortcut(); return; }
    if (e.key === "Tab" && editorEl) {
      e.preventDefault(); const s = editorEl.selectionStart; const end = editorEl.selectionEnd;
      code = code.slice(0, s) + "  " + code.slice(end);
      requestAnimationFrame(() => editorEl?.setSelectionRange(s + 2, s + 2)); return;
    }
    const pairs: Record<string, string> = { "(": ")", "{": "}", "[": "]", "\"": "\"" };
    if (prefs.autoBrackets && pairs[e.key] && editorEl) {
      e.preventDefault(); const s = editorEl.selectionStart; const end = editorEl.selectionEnd;
      code = code.slice(0, s) + e.key + pairs[e.key] + code.slice(end);
      requestAnimationFrame(() => editorEl?.setSelectionRange(s + 1, s + 1));
    }
  }
  function syncScroll() { if (hlEl && editorEl) { hlEl.scrollTop = editorEl.scrollTop; hlEl.scrollLeft = editorEl.scrollLeft; } }
  export function insertSnippet(snippet: string) {
    if (isEditorReadOnly) return;
    if (Boolean(editorEl) === false || editorEl === null) { code = code.trimEnd() ? code.trimEnd() + "\n" + snippet : snippet; return; }
    const s = editorEl.selectionStart ?? code.length; const end = editorEl.selectionEnd ?? code.length;
    code = code.slice(0, s) + snippet + code.slice(end);
    requestAnimationFrame(() => { editorEl?.focus(); editorEl?.setSelectionRange(s + snippet.length, s + snippet.length); });
  }
</script>

<section class="pane" class:mob-hide={hiddenOnMobile}>
  <div class="pane-head">
    <h2>{t(locale, "editorTitle")} — {dialectTitle}</h2>
    <div class="head-actions">
      {#if isEditorReadOnly === false}
        <button type="button" class="pane-action" onclick={() => (code = "")} use:tip={t(locale, "clearOut")}><Trash2 size={14} /></button>
        <button type="button" class="pane-action" onclick={onReset}><RotateCcw size={14} /><span>{t(locale, "reset")}</span></button>
      {/if}
    </div>
  </div>
  {#if isLockedBanner}<div class="detect-banner" role="status"><Lock size={14} /><span>{tc(locale, "editorLockedBanner")}</span></div>{/if}
  {#if scriptSuggestionLabel && isEditorReadOnly === false}<div class="detect-banner" role="status"><span>{scriptSuggestionLabel}</span><button type="button" class="pane-action" onclick={onSwitchSuggestedScript}>{locale === "ar" ? "تبديل الحرف" : locale === "fr" ? "Changer" : "Switch"}</button></div>{/if}
  {#if isProjector === false}
    <div class="template-bar"><span class="tpl-label"><Sparkles size={13} /></span>{#each STARTER_TEMPLATES as tpl (tpl.id)}<button type="button" class="tpl-btn" class:needs-pack={hasTemplateConcepts(tpl.requires) === false} onclick={() => { applyStarterTemplate(tpl.id); }}>{tpl.label}</button>{/each}</div>
    <div class="symbol-bar" dir="ltr">{#each SYMBOLS as sym (sym)}<button type="button" class="sym-btn" onclick={() => { insertSnippet(sym); }}>{sym}</button>{/each}</div>
    {#if isTifinaghScript}<div class="tifinagh-bar">{#each TIFINAGH_CHARS as ch (ch)}<button type="button" class="sym-btn" onclick={() => { insertSnippet(ch); }}>{ch}</button>{/each}</div>{/if}
  {/if}
  <div class="code-box" dir="ltr">
    {#if prefs.lineNumbers}<div class="line-col" aria-hidden="true">{#each lineNumbers as num (num)}<span>{num}</span>{/each}</div>{/if}
    <div class="editor-stack" class:rtl-hl={isArabScript}>
      {#if isProjector === false && prefs.dyslexicFont === false}<pre bind:this={hlEl} class="code-hl code-font" class:wrap-on={prefs.wordWrap} class:rtl-editor={isArabScript} dir={isArabScript ? "rtl" : "ltr"} aria-hidden="true">{@html highlightedHtml + "\n"}</pre>{/if}
      <textarea bind:this={editorEl} readonly={isEditorReadOnly} class="code-input code-font" class:with-hl={isProjector === false && prefs.dyslexicFont === false} class:projector-code-text={isProjector} class:wrap-on={prefs.wordWrap} class:rtl-editor={isArabScript} dir={isArabScript ? "rtl" : "ltr"} spellcheck="false" aria-label={t(locale, "editorTitle")} bind:value={code} onkeydown={handleEditorKeydown} onscroll={syncScroll}></textarea>
    </div>
  </div>
</section>

<style>
  .pane { border: 1px solid var(--border); border-radius: 12px; background: var(--surface); display: flex; flex-direction: column; min-height: 500px; overflow: hidden; }
  .pane-head { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; border-bottom: 1px solid var(--border); background: var(--surface-muted); gap: 8px; }
  .pane-head h2 { margin: 0; font-size: 0.88rem; font-weight: 700; }
  .head-actions { display: inline-flex; align-items: center; gap: 6px; }
  .pane-action { display: inline-flex; align-items: center; gap: 5px; height: 34px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .detect-banner { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; background: var(--primary-soft); color: var(--primary); font-size: 0.82rem; font-weight: 600; border-bottom: 1px solid var(--border); }
  .template-bar, .symbol-bar, .tifinagh-bar { display: flex; align-items: center; gap: 6px; padding: 7px 10px; border-bottom: 1px solid var(--border); overflow-x: auto; }
  .tpl-btn { height: 28px; padding: 0 9px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.76rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .tpl-btn.needs-pack { opacity: 0.65; border-style: dashed; }
  .sym-btn { min-width: 30px; height: 28px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--text); font-family: var(--font-code); cursor: pointer; }
  .code-box { flex: 1; display: flex; min-height: 360px; position: relative; }
  .line-col { display: flex; flex-direction: column; padding: 14px 8px; background: var(--surface-muted); color: var(--text-muted); border-right: 1px solid var(--border); font-family: var(--font-code); font-size: var(--editor-font-size); line-height: 1.65; user-select: none; font-variant-numeric: tabular-nums; }
  .editor-stack { position: relative; flex: 1; min-width: 0; overflow: hidden; }
  .code-hl, .code-input { margin: 0; padding: 14px; font-family: var(--font-code); font-size: var(--editor-font-size); line-height: 1.65; tab-size: 2; letter-spacing: 0; white-space: pre; width: 100%; height: 100%; box-sizing: border-box; }
  .code-hl.wrap-on, .code-input.wrap-on { white-space: pre-wrap; overflow-wrap: anywhere; }
  .code-hl { position: absolute; inset: 0; pointer-events: none; overflow: hidden; color: var(--text); }
  .rtl-hl :global(.tok-kw) { font-weight: 400; }
  .code-input { position: relative; z-index: 2; border: 0; outline: none; resize: none; background: transparent; color: var(--text); caret-color: var(--text); text-align: left; overflow: auto; }
  .code-input.with-hl { color: transparent; -webkit-text-fill-color: transparent; }
  .code-input.rtl-editor, .code-hl.rtl-editor { text-align: right; font-family: var(--font-body); }
  @media (max-width: 767px) { .mob-hide { display: none; } }
</style>
