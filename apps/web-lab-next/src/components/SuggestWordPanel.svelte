<script lang="ts">
  import { untrack } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import X from '@lucide/svelte/icons/x';
  import Send from '@lucide/svelte/icons/send';
  import Copy from '@lucide/svelte/icons/copy';
  import Check from '@lucide/svelte/icons/check';
  import AlertCircle from '@lucide/svelte/icons/alert-circle';
  import { ALL_DIALECT_VARIANTS } from '../lib/dialectsMeta';
  import {
    SUGGEST_LIMITS,
    KIND_OPTION_LABELS,
    buildDialectWordIssueUrl,
    type SuggestKind
  } from '../../../web-lab/suggest-word.js';

  interface Props {
    dialectId: string;
    isArabScript: boolean;
    onClose: () => void;
  }

  let { dialectId, isArabScript, onClose }: Props = $props();

  let targetDialect = $state(untrack(() => dialectId));
  let kind = $state<SuggestKind>('new');
  let word = $state('');
  let concept = $state('');
  let example = $state('');
  let termsAccepted = $state(false);
  let copied = $state(false);

  $effect(() => {
    targetDialect = dialectId;
  });

  let result = $derived(
    buildDialectWordIssueUrl({
      dialectId: targetDialect,
      kind,
      word,
      concept,
      example,
      termsAccepted
    })
  );

  async function copyPreview() {
    if (result.ok === false) return;
    await navigator.clipboard.writeText(result.preview);
    copied = true;
    setTimeout(() => (copied = false), 1800);
  }

  function handleKeydown(ev: KeyboardEvent) {
    if (ev.key === 'Escape') onClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  class="sw-backdrop"
  role="presentation"
  onclick={(e) => {
    if (e.target === e.currentTarget) onClose();
  }}
>
  <div class="sw-dialog" role="dialog" aria-modal="true" aria-labelledby="sw-modal-title">
    <div class="sw-head">
      <h2 id="sw-modal-title"><Plus size={16} aria-hidden="true" /> اقترح كلمة أو تصحيحاً</h2>
      <button type="button" class="sw-close" onclick={onClose} aria-label="إغلاق">
        <X size={16} aria-hidden="true" />
      </button>
    </div>

    <p class="sw-rule">
      حروف عربية أو لاتينية أو تيفيناغ وأرقام الفرانكو فقط (2–32 حرفاً). تُمنع الروابط ووسوم HTML ورموز العمليات.
    </p>

    <div class="sw-body">
      <label class="sw-field">
        <span>اللهجة</span>
        <select bind:value={targetDialect}>
          {#each ALL_DIALECT_VARIANTS as v (v.id)}
            <option value={v.id}>{v.nameAr} ({v.id})</option>
          {/each}
        </select>
      </label>

      <label class="sw-field">
        <span>نوع الاقتراح</span>
        <select bind:value={kind}>
          {#each Object.entries(KIND_OPTION_LABELS) as [k, label] (k)}
            <option value={k}>{label}</option>
          {/each}
        </select>
      </label>

      <label class="sw-field">
        <span class="sw-lbl-row">
          <span>الكلمة المقترحة</span>
          <small>{word.trim().length}/{SUGGEST_LIMITS.wordMax}</small>
        </span>
        <input
          type="text"
          maxlength={SUGGEST_LIMITS.wordMax}
          dir={isArabScript ? 'rtl' : 'ltr'}
          bind:value={word}
          placeholder="مثال: اطبع / ktab / ⴰⵔⵓ"
        />
      </label>

      <label class="sw-field">
        <span class="sw-lbl-row">
          <span>المفهوم أو المعنى (اختياري)</span>
          <small>{concept.trim().length}/{SUGGEST_LIMITS.conceptMax}</small>
        </span>
        <input
          type="text"
          maxlength={SUGGEST_LIMITS.conceptMax}
          bind:value={concept}
          placeholder="مثال: print / if / while"
        />
      </label>

      <label class="sw-field">
        <span class="sw-lbl-row">
          <span>مثال قصير (اختياري)</span>
          <small>{example.trim().length}/{SUGGEST_LIMITS.exampleMax}</small>
        </span>
        <input
          type="text"
          maxlength={SUGGEST_LIMITS.exampleMax}
          bind:value={example}
          placeholder="مثال: ktab salam"
        />
      </label>

      <label class="sw-terms">
        <input type="checkbox" bind:checked={termsAccepted} />
        <span>كلمة تعليمية لائقة بلا روابط، وأوافق على رخصة AGPL-3.0.</span>
      </label>

      {#if result.ok === false && (word.length > 0 || termsAccepted)}
        <p class="sw-err" role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          <span>{result.error}</span>
        </p>
      {/if}
    </div>

    <div class="sw-actions">
      {#if result.ok}
        <a class="sw-go" href={result.url} target="_blank" rel="noopener noreferrer">
          <Send size={14} aria-hidden="true" />
          <span>فتح في GitHub</span>
        </a>
        <button type="button" class="sw-copy" onclick={copyPreview}>
          {#if copied}
            <Check size={14} aria-hidden="true" />
            <span>تم النسخ</span>
          {:else}
            <Copy size={14} aria-hidden="true" />
            <span>نسخ النص</span>
          {/if}
        </button>
      {:else}
        <button type="button" class="sw-go" disabled>
          <Send size={14} aria-hidden="true" />
          <span>أكمل الحقول للمتابعة</span>
        </button>
      {/if}
    </div>
  </div>
</div>

<style>
  .sw-backdrop { position: fixed; inset: 0; z-index: 80; background: rgba(15, 23, 42, 0.56); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px; }
  .sw-dialog { width: min(100%, 480px); max-height: 90dvh; overflow-y: auto; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); color: var(--text); padding: 18px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 18px 48px rgba(15, 23, 42, 0.25); }
  @media (prefers-reduced-motion: no-preference) {
    .sw-dialog { animation: swPop 0.18s ease-out; }
  }
  @keyframes swPop { from { opacity: 0; transform: translateY(8px) scale(0.98); } to { opacity: 1; transform: none; } }
  .sw-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .sw-head h2 { margin: 0; display: inline-flex; align-items: center; gap: 7px; font-size: 1.02rem; color: var(--primary); }
  .sw-close { width: 32px; height: 32px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-muted); color: var(--text-muted); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
  .sw-rule { margin: 0; font-size: 0.8rem; line-height: 1.55; color: var(--text-muted); }
  .sw-body { display: flex; flex-direction: column; gap: 10px; }
  .sw-field { display: flex; flex-direction: column; gap: 4px; font-size: 0.82rem; font-weight: 600; }
  .sw-lbl-row { display: flex; justify-content: space-between; align-items: center; }
  .sw-lbl-row small { font-weight: 500; color: var(--text-muted); font-family: var(--font-code); }
  .sw-field input, .sw-field select { padding: 9px 11px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; font-size: 0.86rem; }
  .sw-terms { display: flex; align-items: flex-start; gap: 8px; font-size: 0.8rem; color: var(--text-muted); line-height: 1.45; cursor: pointer; }
  .sw-err { margin: 0; display: flex; align-items: center; gap: 6px; font-size: 0.8rem; color: var(--danger); font-weight: 600; }
  .sw-actions { display: flex; gap: 8px; flex-wrap: wrap; padding-top: 2px; }
  .sw-go { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 0 14px; border: 0; border-radius: 9px; background: var(--primary); color: #fff; font: inherit; font-size: 0.86rem; font-weight: 700; text-decoration: none; cursor: pointer; }
  .sw-go:disabled { opacity: 0.55; cursor: not-allowed; }
  .sw-copy { display: inline-flex; align-items: center; gap: 5px; height: 40px; padding: 0 14px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface-muted); color: var(--text); font: inherit; font-size: 0.84rem; font-weight: 600; cursor: pointer; }
</style>
