<script lang="ts">
  import Search from '@lucide/svelte/icons/search';
  import Plus from '@lucide/svelte/icons/plus';
  import BookmarkPlus from '@lucide/svelte/icons/bookmark-plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import Download from '@lucide/svelte/icons/download';
  import Upload from '@lucide/svelte/icons/upload';
  import { CONCEPT_LABELS_AR } from '../lib/dialectsMeta';
  import { t, type UiLocale } from '../lib/i18n';
  import { speakText } from '../lib/preferences.svelte';
  import { tip } from '../lib/tooltip';
  import SuggestWordPanel from './SuggestWordPanel.svelte';
  import type { NotebookEntry } from '../../../web-lab/notebook.js';
  export interface ImportedCard { type: 'word' | 'code'; word?: string; meaning?: string; title?: string; body?: string; dialect: string; }
  interface Props {
    dialectId: string; keywords: Record<string, string>; vocabulary: Record<string, string>;
    isArabScript: boolean; dialectSource: 'downloaded' | 'example' | 'none'; downloadingPack: boolean;
    nbEntries: NotebookEntry[]; nbDueCount: number; reviewingEntry: NotebookEntry | null; showReviewMeaning: boolean;
    sideTab: 'dict' | 'notebook'; locale?: UiLocale;
    onChangeTab: (tab: 'dict' | 'notebook') => void; onInsert: (snippet: string) => void;
    onSaveWord: (word: string, meaning: string) => void; onDownloadDialect: () => void;
    onStartReview: () => void; onRevealReview: () => void; onAnswerReview: (knew: boolean) => void;
    onRemoveEntry: (id: string) => void; onImportEntries?: (items: ImportedCard[]) => void;
  }
  let { dialectId, keywords, vocabulary, isArabScript, dialectSource, downloadingPack, nbEntries, nbDueCount, reviewingEntry, showReviewMeaning, sideTab, locale = 'ar', onChangeTab, onInsert, onSaveWord, onDownloadDialect, onStartReview, onRevealReview, onAnswerReview, onRemoveEntry, onImportEntries }: Props = $props();
  let dictSearch = $state(''); let showSuggest = $state(false); let filterMode = $state<'all' | 'core'>('all'); let fileEl = $state<HTMLInputElement | null>(null);
  const REV_LBL: Record<UiLocale, { rev: string; show: string; later: string; ok: string }> = { ar: { rev: "مراجعة", show: "إظهار المعنى", later: "لاحقاً", ok: "أعرفها" }, fr: { rev: "Réviser", show: "Afficher", later: "Plus tard", ok: "Acquis" }, en: { rev: "Review", show: "Reveal", later: "Later", ok: "Got it" }, es: { rev: "Repasar", show: "Mostrar", later: "Luego", ok: "Bien" }, it: { rev: "Ripassa", show: "Mostra", later: "Dopo", ok: "OK" }, de: { rev: "Üben", show: "Zeigen", later: "Später", ok: "Gelernt" }, nl: { rev: "Oefenen", show: "Toon", later: "Later", ok: "Geleerd" } };
  const CORE_CONCEPTS = new Set(['print', 'if', 'else', 'true', 'false', 'while', 'for', 'let']);
  let filteredKeywords = $derived(Object.entries(keywords).filter(([word, concept]) => {
    if (filterMode === 'core' && CORE_CONCEPTS.has(concept) === false) return false;
    const q = dictSearch.trim().toLowerCase(); if (q.length === 0) return true;
    return word.toLowerCase().includes(q) || concept.toLowerCase().includes(q) || (CONCEPT_LABELS_AR[concept] || '').toLowerCase().includes(q);
  }));
  let filteredVocab = $derived(Object.entries(vocabulary).filter(([word, desc]) => {
    const q = dictSearch.trim().toLowerCase(); if (q.length === 0) return true;
    return word.toLowerCase().includes(q) || desc.toLowerCase().includes(q);
  }));
  function speakWord(txt: string, slow = false) { speakText(txt, isArabScript ? 'ar-MA' : 'fr-FR', slow); }
  function exportNotebookJson() {
    const blob = new Blob([JSON.stringify({ baydaNotebook: 1, entries: nbEntries }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'bayda-notebook-' + dialectId + '.json'; a.click(); URL.revokeObjectURL(url);
  }
  async function handleFileChange(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0]; if (Boolean(file) === false || Boolean(onImportEntries) === false) return;
    try { const parsed = JSON.parse(await file!.text()); const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.entries) ? parsed.entries : []; onImportEntries!(list); } catch {}
    if (fileEl) fileEl.value = '';
  }
</script>
<aside id="dictionary-panel" class="pane side-pane">
  <div class="side-tabs" role="tablist">
    <button type="button" role="tab" aria-selected={sideTab === 'dict'} class:active={sideTab === 'dict'} onclick={() => { onChangeTab('dict'); }}>{t(locale, 'tabDict')}</button>
    <button type="button" role="tab" aria-selected={sideTab === 'notebook'} class:active={sideTab === 'notebook'} onclick={() => { onChangeTab('notebook'); }}>{t(locale, 'tabNotebook')} ({nbEntries.length})</button>
  </div>
  {#if sideTab === 'dict'}
    <div class="search-wrap">
      <Search size={15} aria-hidden="true" />
      <input type="search" bind:value={dictSearch} placeholder={t(locale, 'searchDict')} />
      <button type="button" data-testid="suggest-word-btn" class="suggest-cta" onclick={() => (showSuggest = true)} use:tip={t(locale, 'suggestWord')}><Plus size={13} aria-hidden="true" /><span>{t(locale, 'suggestWord').replace('+ ', '')}</span></button>
    </div>
    <div class="filter-row">
      <button type="button" class:active={filterMode === 'all'} onclick={() => (filterMode = 'all')}>{t(locale, 'filterAll')}</button>
      <button type="button" class:active={filterMode === 'core'} onclick={() => (filterMode = 'core')}>{t(locale, 'filterBeginner')}</button>
    </div>
    <div class="vocab-list">
      <div class="dict-group-title">Keywords ({filteredKeywords.length})</div>
      {#each filteredKeywords as [word, concept] (word)}
        <div class="vocab-row kw-row">
          <button type="button" class="vocab-insert" onclick={() => { onInsert(word); }}><strong dir={isArabScript ? 'rtl' : 'ltr'}>{word}</strong><span>{CONCEPT_LABELS_AR[concept] || concept} · {concept}</span></button>
          <button type="button" class="pin-btn" onclick={() => { speakWord(word, false); }} aria-label={'Speak ' + word} use:tip={t(locale, 'speakOut')}><Volume2 size={14} /></button>
          <button type="button" class="pin-btn" onclick={() => { onSaveWord(word, CONCEPT_LABELS_AR[concept] || concept); }} aria-label={t(locale, 'saveNotebook')} use:tip={t(locale, 'saveNotebook')}><BookmarkPlus size={14} /></button>
        </div>
      {/each}
      {#if (dialectSource === 'downloaded') === false}
        <button type="button" class="unlock-note" onclick={onDownloadDialect} disabled={downloadingPack}>+18 — {t(locale, 'packInstall')}</button>
      {/if}
      <div class="dict-group-title">Vocabulary ({filteredVocab.length})</div>
      {#each filteredVocab as [word, meaning] (word)}
        <div class="vocab-row">
          <button type="button" class="vocab-insert" onclick={() => { onInsert(word); }}><strong dir={isArabScript ? 'rtl' : 'ltr'}>{word}</strong><span>{meaning}</span></button>
          <button type="button" class="pin-btn" onclick={() => { speakWord(word, true); }} aria-label={'Slow ' + word} use:tip={'0.6x'}><Volume2 size={14} /></button>
          <button type="button" class="pin-btn" onclick={() => { onSaveWord(word, meaning); }} aria-label={t(locale, 'saveNotebook')}><BookmarkPlus size={14} /></button>
        </div>
      {/each}
    </div>
  {:else}
    <div class="notebook-wrap">
      <div class="nb-bar">
        <button type="button" class="pane-action" onclick={onStartReview}>{REV_LBL[locale].rev} ({nbDueCount})</button>
        <button type="button" class="pane-action" onclick={exportNotebookJson} use:tip={t(locale, 'exportNb')}><Download size={14} /><span>{t(locale, 'exportNb')}</span></button>
        {#if onImportEntries}<button type="button" class="pane-action" onclick={() => fileEl?.click()} use:tip={t(locale, 'importNb')}><Upload size={14} /><span>{t(locale, 'importNb')}</span></button><input bind:this={fileEl} type="file" accept=".json" hidden onchange={handleFileChange} />{/if}
      </div>
      {#if reviewingEntry}
        <div class="review-card"><strong dir="ltr">{reviewingEntry.type === 'word' ? reviewingEntry.word : reviewingEntry.title}</strong>{#if showReviewMeaning}<p>{reviewingEntry.type === 'word' ? reviewingEntry.meaning : reviewingEntry.body}</p><div class="review-actions"><button type="button" class="pane-action" onclick={() => { onAnswerReview(false); }}>{REV_LBL[locale].later}</button><button type="button" class="run-btn" onclick={() => { onAnswerReview(true); }}>{REV_LBL[locale].ok}</button></div>{:else}<button type="button" class="pane-action" onclick={onRevealReview}>{REV_LBL[locale].show}</button>{/if}</div>
      {/if}
      <div class="nb-items">
        {#each nbEntries as entry (entry.id)}<div class="nb-item"><div class="nb-text"><strong>{entry.type === 'word' ? entry.word : entry.title}</strong><span>{entry.type === 'word' ? entry.meaning : entry.dialect}</span></div><button type="button" class="pin-btn" aria-label="Delete" onclick={() => { onRemoveEntry(entry.id); }}><Trash2 size={14} /></button></div>{/each}
      </div>
    </div>
  {/if}
  {#if showSuggest}<SuggestWordPanel {dialectId} {isArabScript} onClose={() => (showSuggest = false)} />{/if}
</aside>
<style>
  .pane { border: 1px solid var(--border); border-radius: 12px; background: var(--surface); display: flex; flex-direction: column; min-height: 500px; overflow: hidden; }
  .side-tabs { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid var(--border); background: var(--surface-muted); }
  .side-tabs button { height: 42px; border: 0; background: transparent; color: var(--text-muted); font: inherit; font-size: 0.84rem; font-weight: 600; cursor: pointer; }
  .side-tabs button.active { background: var(--surface); color: var(--primary); box-shadow: inset 0 -2px 0 var(--primary); }
  .search-wrap { display: flex; align-items: center; gap: 6px; padding: 9px 10px; border-bottom: 1px solid var(--border); color: var(--text-muted); }
  .search-wrap input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: var(--text); font: inherit; font-size: 0.84rem; }
  .filter-row { display: flex; gap: 6px; padding: 6px 10px; border-bottom: 1px solid var(--border); background: var(--bg); }
  .filter-row button { flex: 1; height: 28px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text-muted); font: inherit; font-size: 0.76rem; font-weight: 700; cursor: pointer; }
  .filter-row button.active { border-color: var(--primary); color: var(--primary); background: var(--primary-soft); }
  .suggest-cta { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 9px; border: 1px solid color-mix(in srgb, var(--primary) 45%, transparent); border-radius: 8px; background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 16%, var(--surface)), color-mix(in srgb, rgb(245,158,11) 18%, var(--surface))); color: var(--primary); font: inherit; font-size: 0.76rem; font-weight: 700; white-space: nowrap; cursor: pointer; }
  .vocab-list, .notebook-wrap { flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 7px; max-height: 520px; }
  .nb-bar { display: flex; flex-wrap: wrap; gap: 6px; }
  .dict-group-title { font-size: 0.76rem; font-weight: 700; color: var(--text-muted); padding: 3px 2px; }
  .unlock-note { padding: 8px 10px; border: 1px dashed var(--primary); border-radius: 8px; background: var(--primary-soft); color: var(--primary); font: inherit; font-size: 0.78rem; font-weight: 600; text-align: start; cursor: pointer; }
  .vocab-row, .nb-item { display: flex; align-items: center; gap: 6px; padding: 7px 9px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); }
  .vocab-row.kw-row { border-color: color-mix(in srgb, var(--primary) 30%, var(--border)); }
  .vocab-insert { flex: 1; border: 0; background: transparent; color: inherit; text-align: start; font: inherit; font-size: 0.82rem; display: flex; flex-direction: column; gap: 2px; cursor: pointer; }
  .vocab-insert span, .nb-text span { font-size: 0.75rem; color: var(--text-muted); }
  .nb-text { flex: 1; display: flex; flex-direction: column; font-size: 0.82rem; }
  .pin-btn { width: 32px; height: 32px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text-muted); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
  .pane-action { display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 9px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.78rem; font-weight: 600; cursor: pointer; }
  .run-btn { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border: 0; border-radius: 8px; background: var(--primary); color: rgb(255,255,255); font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
  .review-card { padding: 10px; border: 1px solid var(--primary); border-radius: 8px; background: var(--primary-soft); display: flex; flex-direction: column; gap: 8px; }
  .review-actions { display: flex; gap: 8px; }
</style>
