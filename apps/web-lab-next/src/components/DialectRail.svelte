<script lang="ts">
  import CloudDownload from '@lucide/svelte/icons/cloud-download';
  import {
    DIALECT_FAMILIES,
    SCRIPT_LABELS,
    findDialectBundle,
    type DialectFamily,
    type UiLocale
  } from '../lib/dialectsMeta';

  interface Props {
    dialectId: string;
    activeView: 'lab' | 'learn';
    locale: UiLocale;
    dialectSource: 'downloaded' | 'example' | 'none';
    keywordCount: number;
    hasPackInstalled: boolean;
    hasLessonsInstalled: boolean;
    downloadingPack: boolean;
    downloadingLessons: boolean;
    onSelectDialect: (id: string) => void;
    onDownloadDialect: () => void;
    onDownloadLessons: () => void;
  }

  let {
    dialectId,
    activeView,
    locale,
    dialectSource,
    keywordCount,
    hasPackInstalled,
    hasLessonsInstalled,
    downloadingPack,
    downloadingLessons,
    onSelectDialect,
    onDownloadDialect,
    onDownloadLessons
  }: Props = $props();

  let activeBundle = $derived(findDialectBundle(dialectId));
  let activeFamily = $derived(activeBundle.family);

  function selectFamily(family: DialectFamily) {
    const preferred =
      family.variants.find((v) => v.script === activeBundle.script) ?? family.variants[0];
    onSelectDialect(preferred.id);
  }
</script>

<div class="dialect-rail">
  <div class="rail-inner">
    <div class="dialect-buttons" role="tablist" aria-label="اختر اللهجة">
      {#each DIALECT_FAMILIES as fam (fam.familyId)}
        <button
          type="button"
          role="tab"
          aria-selected={activeFamily.familyId === fam.familyId}
          class="dialect-btn"
          class:selected={activeFamily.familyId === fam.familyId}
          onclick={() => selectFamily(fam)}
        >
          <img src={fam.flagSrc} alt={fam.nameAr} class="flag-thumb" loading="lazy" />
          <span>{locale === 'fr' ? fam.nameFr : locale === 'en' ? fam.nameEn : fam.nameAr}</span>
        </button>
      {/each}
    </div>

    <div class="rail-controls">
      <div class="script-switch" role="group" aria-label="نظام الكتابة">
        {#each activeFamily.variants as variant (variant.id)}
          <button
            type="button"
            class="script-btn"
            class:active={dialectId === variant.id}
            onclick={() => onSelectDialect(variant.id)}
          >
            {locale === 'fr'
              ? SCRIPT_LABELS[variant.script].fr
              : locale === 'en'
                ? SCRIPT_LABELS[variant.script].en
                : SCRIPT_LABELS[variant.script].ar}
          </button>
        {/each}
      </div>

      <button
        type="button"
        class="pack-dl-btn"
        class:installed={hasPackInstalled}
        onclick={onDownloadDialect}
        disabled={downloadingPack}
      >
        <CloudDownload size={15} aria-hidden="true" />
        <span>
          {downloadingPack ? 'جارٍ التنزيل...' : hasPackInstalled ? 'حزمة كاملة مثبّتة' : 'تنزيل الحزمة الكاملة'}
        </span>
      </button>
    </div>
  </div>

  <div class="rail-status">
    <span>
      <strong>{activeBundle.nameAr}</strong>
      <span class="mono-id" dir="ltr">({activeBundle.id})</span>
      ·
      {#if dialectSource === 'downloaded'}
        حزمة كاملة ({keywordCount} كلمة مفتاحية)
      {:else}
        مثال مدمج ({keywordCount} كلمات أساسية — نزّل الحزمة الكاملة لتفعيل الحلقات والدوال)
      {/if}
    </span>

    {#if activeBundle.tribute}
      <span class="tribute-note">{activeBundle.tribute}</span>
    {/if}
  </div>
</div>

<style>
  .dialect-rail {
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--surface);
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .rail-inner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }

  .dialect-buttons {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    flex: 1 1 540px;
    min-width: 0;
  }

  .rail-controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }

  .dialect-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 38px;
    padding: 0 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: var(--text);
    font: inherit;
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .dialect-btn.selected {
    border-color: var(--primary);
    background: var(--primary-soft);
    color: var(--primary);
  }

  .flag-thumb {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    object-fit: cover;
  }

  .script-switch {
    display: inline-flex;
    padding: 3px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    gap: 3px;
  }

  .script-btn {
    height: 30px;
    padding: 0 10px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--text-muted);
    font: inherit;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .script-btn.active {
    background: var(--primary);
    color: #ffffff;
  }

  .pack-dl-btn {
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
    white-space: nowrap;
  }

  .pack-dl-btn.installed {
    border-color: var(--success);
    color: var(--success);
    background: var(--success-soft);
  }

  .rail-status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    padding-top: 6px;
    border-top: 1px solid var(--border);
    font-size: 0.8rem;
    color: var(--text-muted);
  }

  .mono-id {
    font-family: var(--font-code);
    font-size: 0.76rem;
  }

  .tribute-note {
    color: var(--primary);
    font-weight: 500;
  }
</style>
