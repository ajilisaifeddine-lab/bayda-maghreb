<script lang="ts">
  import Search from '@lucide/svelte/icons/search';
  import BookmarkPlus from '@lucide/svelte/icons/bookmark-plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { CONCEPT_LABELS_AR } from '../lib/dialectsMeta';
  import type { NotebookEntry } from '../../../web-lab/notebook.js';

  interface Props {
    keywords: Record<string, string>;
    vocabulary: Record<string, string>;
    isArabScript: boolean;
    dialectSource: 'downloaded' | 'example' | 'none';
    downloadingPack: boolean;
    nbEntries: NotebookEntry[];
    nbDueCount: number;
    reviewingEntry: NotebookEntry | null;
    showReviewMeaning: boolean;
    sideTab: 'dict' | 'notebook';
    onChangeTab: (tab: 'dict' | 'notebook') => void;
    onInsert: (snippet: string) => void;
    onSaveWord: (word: string, meaning: string) => void;
    onDownloadDialect: () => void;
    onStartReview: () => void;
    onRevealReview: () => void;
    onAnswerReview: (knew: boolean) => void;
    onRemoveEntry: (id: string) => void;
  }

  let {
    keywords,
    vocabulary,
    isArabScript,
    dialectSource,
    downloadingPack,
    nbEntries,
    nbDueCount,
    reviewingEntry,
    showReviewMeaning,
    sideTab,
    onChangeTab,
    onInsert,
    onSaveWord,
    onDownloadDialect,
    onStartReview,
    onRevealReview,
    onAnswerReview,
    onRemoveEntry
  }: Props = $props();

  let dictSearch = $state('');

  let filteredKeywords = $derived(
    Object.entries(keywords).filter(([word, concept]) => {
      const q = dictSearch.trim().toLowerCase();
      if (!q) return true;
      const ar = CONCEPT_LABELS_AR[concept] || '';
      return (
        word.toLowerCase().includes(q) ||
        concept.toLowerCase().includes(q) ||
        ar.toLowerCase().includes(q)
      );
    })
  );

  let filteredVocab = $derived(
    Object.entries(vocabulary).filter(([word, desc]) => {
      const q = dictSearch.trim().toLowerCase();
      if (!q) return true;
      return word.toLowerCase().includes(q) || desc.toLowerCase().includes(q);
    })
  );
</script>

<aside id="dictionary-panel" class="pane side-pane">
  <div class="side-tabs" role="tablist">
    <button
      type="button"
      role="tab"
      aria-selected={sideTab === 'dict'}
      class:active={sideTab === 'dict'}
      onclick={() => onChangeTab('dict')}
    >
      المعجم والقاموس
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={sideTab === 'notebook'}
      class:active={sideTab === 'notebook'}
      onclick={() => onChangeTab('notebook')}
    >
      دفتري ({nbEntries.length})
    </button>
  </div>

  {#if sideTab === 'dict'}
    <div class="search-wrap">
      <Search size={15} aria-hidden="true" />
      <input type="search" bind:value={dictSearch} placeholder="ابحث في الكلمات المفتاحية أو المفردات..." />
    </div>

    <div class="vocab-list">
      <div class="dict-group-title">الكلمات المفتاحية البرمجية ({filteredKeywords.length})</div>
      {#each filteredKeywords as [word, concept] (word)}
        <div class="vocab-row kw-row">
          <button type="button" class="vocab-insert" onclick={() => onInsert(word)}>
            <strong dir={isArabScript ? 'rtl' : 'ltr'}>{word}</strong>
            <span>{CONCEPT_LABELS_AR[concept] || concept} · {concept}</span>
          </button>
          <button
            type="button"
            class="pin-btn"
            title="حفظ في دفتري"
            aria-label={`حفظ ${word} في دفتري`}
            onclick={() => onSaveWord(word, CONCEPT_LABELS_AR[concept] || concept)}
          >
            <BookmarkPlus size={15} aria-hidden="true" />
          </button>
        </div>
      {/each}

      {#if dialectSource !== 'downloaded'}
        <button type="button" class="unlock-note" onclick={onDownloadDialect} disabled={downloadingPack}>
          نزّل الحزمة الكاملة لفتح كل الـ 18 مفهوماً (الحلقات، الدوال، المتغيرات)
        </button>
      {/if}

      <div class="dict-group-title">مفردات اللهجة ({filteredVocab.length})</div>
      {#if filteredVocab.length === 0}
        <p class="empty-note">لا توجد مفردات مطابقة لبحثك.</p>
      {:else}
        {#each filteredVocab as [word, meaning] (word)}
          <div class="vocab-row">
            <button type="button" class="vocab-insert" onclick={() => onInsert(word)}>
              <strong dir={isArabScript ? 'rtl' : 'ltr'}>{word}</strong>
              <span>{meaning}</span>
            </button>
            <button
              type="button"
              class="pin-btn"
              title="حفظ في دفتري"
              aria-label={`حفظ ${word} في دفتري`}
              onclick={() => onSaveWord(word, meaning)}
            >
              <BookmarkPlus size={15} aria-hidden="true" />
            </button>
          </div>
        {/each}
      {/if}
    </div>
  {:else}
    <div class="notebook-wrap">
      <div class="nb-bar">
        <button type="button" class="pane-action" onclick={onStartReview}>
          مراجعة اليوم ({nbDueCount})
        </button>
      </div>

      {#if reviewingEntry}
        <div class="review-card">
          <strong dir="ltr">{reviewingEntry.type === 'word' ? reviewingEntry.word : reviewingEntry.title}</strong>
          {#if showReviewMeaning}
            <p>{reviewingEntry.type === 'word' ? reviewingEntry.meaning : reviewingEntry.body}</p>
            <div class="review-actions">
              <button type="button" class="pane-action" onclick={() => onAnswerReview(false)}>أعدها لاحقاً</button>
              <button type="button" class="run-btn" onclick={() => onAnswerReview(true)}>أتقنتها</button>
            </div>
          {:else}
            <button type="button" class="pane-action" onclick={onRevealReview}>
              إظهار المعنى
            </button>
          {/if}
        </div>
      {/if}

      <div class="nb-items">
        {#if nbEntries.length === 0}
          <p class="empty-note">دفترك فارغ حالياً. احفظ كلمات أو أكواداً من المعجم أو المحرر.</p>
        {:else}
          {#each nbEntries as entry (entry.id)}
            <div class="nb-item">
              <div class="nb-text">
                <strong>{entry.type === 'word' ? entry.word : entry.title}</strong>
                <span>{entry.type === 'word' ? entry.meaning : entry.dialect}</span>
              </div>
              <button
                type="button"
                class="pin-btn"
                aria-label="حذف"
                onclick={() => onRemoveEntry(entry.id)}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          {/each}
        {/if}
      </div>
    </div>
  {/if}
</aside>

<style>
  .pane {
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--surface);
    display: flex;
    flex-direction: column;
    min-height: 520px;
    overflow: hidden;
  }

  .side-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    border-bottom: 1px solid var(--border);
    background: var(--surface-muted);
  }

  .side-tabs button {
    height: 42px;
    border: 0;
    background: transparent;
    color: var(--text-muted);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
  }

  .side-tabs button.active {
    background: var(--surface);
    color: var(--primary);
    box-shadow: inset 0 -2px 0 var(--primary);
  }

  .search-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--border);
    color: var(--text-muted);
  }

  .search-wrap input {
    flex: 1;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--text);
    font: inherit;
    font-size: 0.86rem;
  }

  .vocab-list,
  .notebook-wrap {
    flex: 1;
    overflow-y: auto;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 520px;
  }

  .dict-group-title {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--text-muted);
    padding: 4px 2px 2px;
  }

  .unlock-note {
    padding: 8px 10px;
    border: 1px dashed var(--primary);
    border-radius: 8px;
    background: var(--primary-soft);
    color: var(--primary);
    font: inherit;
    font-size: 0.79rem;
    font-weight: 600;
    text-align: start;
    cursor: pointer;
  }

  .vocab-row,
  .nb-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }

  .vocab-row.kw-row {
    border-color: color-mix(in srgb, var(--primary) 30%, var(--border));
  }

  .vocab-insert {
    flex: 1;
    border: 0;
    background: transparent;
    color: inherit;
    text-align: start;
    font: inherit;
    font-size: 0.83rem;
    display: flex;
    flex-direction: column;
    gap: 2px;
    cursor: pointer;
  }

  .vocab-insert span,
  .nb-text span {
    font-size: 0.78rem;
    color: var(--text-muted);
  }

  .nb-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    font-size: 0.83rem;
  }

  .pin-btn {
    width: 32px;
    height: 32px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    color: var(--text-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .pane-action {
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
    height: 36px;
    padding: 0 14px;
    border: 0;
    border-radius: 8px;
    background: var(--primary);
    color: #ffffff;
    font: inherit;
    font-size: 0.83rem;
    font-weight: 600;
    cursor: pointer;
  }

  .review-card {
    padding: 12px;
    border: 1px solid var(--primary);
    border-radius: 8px;
    background: var(--primary-soft);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .review-actions {
    display: flex;
    gap: 8px;
  }

  .empty-note {
    margin: 8px 0;
    font-size: 0.84rem;
    color: var(--text-muted);
  }

  @media (max-width: 1140px) {
    .side-pane {
      grid-column: 1 / -1;
      min-height: 280px;
    }
  }

  @media (max-width: 760px) {
    .pane {
      min-height: 340px;
    }
  }
</style>
