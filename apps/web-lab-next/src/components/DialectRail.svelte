<script lang="ts">
  import CloudDownload from '@lucide/svelte/icons/cloud-download';
  import Layers from '@lucide/svelte/icons/layers';
  import Check from '@lucide/svelte/icons/check';
  import X from '@lucide/svelte/icons/x';
  import { ALL_DIALECT_VARIANTS, DIALECT_FAMILIES, SCRIPT_LABELS, findDialectBundle, getBundleLabel, getFamilyLabel, resolveAsset, type DialectFamily } from '../lib/dialectsMeta';
  import { t, tc, type UiLocale } from '../lib/i18n';
  import { tip } from '../lib/tooltip';
  interface Props {
    dialectId: string; activeView: 'lab' | 'learn'; locale: UiLocale;
    dialectSource: 'downloaded' | 'example' | 'none'; keywordCount: number;
    hasPackInstalled: boolean; hasLessonsInstalled: boolean; downloadingPack: boolean; downloadingLessons: boolean;
    installedVariantIds?: string[]; onDownloadAllPacks?: () => void;
    onSelectDialect: (id: string) => void; onDownloadDialect: () => void; onDownloadLessons: () => void;
  }
  let { dialectId, locale, dialectSource, keywordCount, hasPackInstalled, downloadingPack, installedVariantIds = [], onDownloadAllPacks, onSelectDialect, onDownloadDialect }: Props = $props();
  let managerOpen = $state(false);
  let activeBundle = $derived(findDialectBundle(dialectId));
  let activeFamily = $derived(activeBundle.family);
  function selectFamily(family: DialectFamily) {
    const preferred = family.variants.find((v) => v.script === activeBundle.script) ?? family.variants[0];
    onSelectDialect(preferred.id);
  }
  function isVariantSaved(id: string): boolean {
    return (id === dialectId && hasPackInstalled) || installedVariantIds.includes(id);
  }
</script>
<div class="dialect-rail">
  <div class="rail-inner">
    <div class="flag-strip" role="tablist" aria-label={t(locale, 'dialectLabel')}>
      {#each DIALECT_FAMILIES as fam (fam.familyId)}
        <button type="button" role="tab" aria-selected={activeFamily.familyId === fam.familyId} aria-label={getFamilyLabel(fam, locale)} data-testid={`flag-${fam.familyId}`} class="flag-circle-btn" class:selected={activeFamily.familyId === fam.familyId} onclick={() => { selectFamily(fam); }} use:tip={getFamilyLabel(fam, locale) + ' — ' + fam.regionAr}>
          <img src={resolveAsset(fam.flagSrc)} alt={getFamilyLabel(fam, locale)} class="flag-circle-img" loading="lazy" />
        </button>
      {/each}
    </div>
    <div class="rail-controls">
      <div class="script-switch" role="group" aria-label={t(locale, 'scriptLabel')}>
        {#each activeFamily.variants as variant (variant.id)}
          <button type="button" data-testid={`script-${variant.id}`} class="script-btn" class:active={dialectId === variant.id} onclick={() => { onSelectDialect(variant.id); }}>{SCRIPT_LABELS[variant.script][locale]}</button>
        {/each}
      </div>
      <button type="button" class="pack-dl-btn" class:installed={hasPackInstalled} onclick={onDownloadDialect} disabled={downloadingPack} use:tip={t(locale, 'packInstall')}>
        {#if hasPackInstalled}<Check size={15} aria-hidden="true" />{:else}<CloudDownload size={15} aria-hidden="true" />{/if}
        <span>{downloadingPack ? '...' : hasPackInstalled ? t(locale, 'packInstalled') : t(locale, 'packInstall')}</span>
      </button>
      <div class="mgr-wrap">
        <button type="button" class="pack-dl-btn" data-testid="pack-manager-btn" onclick={() => (managerOpen = managerOpen === false)} aria-expanded={managerOpen} use:tip={t(locale, 'packManager')}>
          <Layers size={15} aria-hidden="true" /><span>{t(locale, 'packManager')}</span>
        </button>
        {#if managerOpen}
          <div class="mgr-pop" role="dialog" aria-label={t(locale, 'packManager')}>
            <div class="mgr-head"><strong>{t(locale, 'packManager')} (13)</strong><button type="button" onclick={() => (managerOpen = false)} aria-label="Close"><X size={15} /></button></div>
            {#if onDownloadAllPacks}<button type="button" class="mgr-all-btn" onclick={onDownloadAllPacks} disabled={downloadingPack}><CloudDownload size={14} /><span>{tc(locale, 'downloadAllPacks')}</span></button>{/if}
            <div class="mgr-list">
              {#each ALL_DIALECT_VARIANTS as v (v.id)}
                <button type="button" class="mgr-row" class:active={v.id === dialectId} onclick={() => { onSelectDialect(v.id); managerOpen = false; }}>
                  <img src={resolveAsset(v.family.flagSrc)} alt="" class="mgr-flag" />
                  <span class="mgr-name">{getBundleLabel(v, locale)}</span>
                  <span class="mgr-status" class:ok={isVariantSaved(v.id)}>{isVariantSaved(v.id) ? t(locale, 'packInstalled') : t(locale, 'packBuiltIn')}</span>
                </button>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>
  <div class="rail-status">
    <span><strong>{getBundleLabel(activeBundle, locale)}</strong> <span class="mono-id" dir="ltr">({activeBundle.id})</span> · {dialectSource === 'downloaded' ? t(locale, 'packFull') : t(locale, 'packBuiltIn')} ({keywordCount})</span>
    {#if activeBundle.tribute}<span class="tribute-note">{activeBundle.tribute}</span>{/if}
  </div>
</div>
<style>
  .dialect-rail { border: 1px solid var(--border); border-radius: 12px; background: var(--surface); padding: 10px 14px; display: flex; flex-direction: column; gap: 8px; }
  .rail-inner { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
  .flag-strip { display: flex; align-items: center; flex-wrap: nowrap; overflow-x: auto; gap: 8px; padding: 2px; scrollbar-width: thin; }
  .flag-circle-btn { width: 44px; height: 44px; padding: 3px; border-radius: 50%; border: 2px solid var(--border); background: var(--bg); cursor: pointer; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; transition: transform 140ms ease, border-color 140ms ease; }
  .flag-circle-btn:hover { transform: translateY(-1px); border-color: var(--primary); }
  .flag-circle-btn.selected { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
  .flag-circle-img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; display: block; }
  .rail-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
  .script-switch { display: inline-flex; padding: 3px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); gap: 3px; }
  .script-btn { height: 30px; padding: 0 10px; border: 0; border-radius: 6px; background: transparent; color: var(--text-muted); font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .script-btn.active { background: var(--primary); color: rgb(255,255,255); }
  .pack-dl-btn { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 11px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.82rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .pack-dl-btn.installed { border-color: var(--success); color: var(--success); background: var(--success-soft); }
  .mgr-wrap { position: relative; }
  .mgr-pop { position: absolute; inset-inline-end: 0; top: 42px; width: min(340px, 90vw); border: 1px solid var(--border); border-radius: 12px; background: var(--surface); box-shadow: 0 14px 36px rgba(15,23,42,0.2); z-index: 75; padding: 10px; }
  .mgr-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; font-size: 0.85rem; }
  .mgr-head button { border: 0; background: transparent; color: var(--text-muted); cursor: pointer; }
  .mgr-all-btn { width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; margin-bottom: 8px; border: 1px solid var(--primary); border-radius: 8px; background: var(--primary-soft); color: var(--primary); font: inherit; font-size: 0.8rem; font-weight: 700; cursor: pointer; }
  .mgr-list { max-height: 260px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
  .mgr-row { display: flex; align-items: center; gap: 8px; padding: 7px 8px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--text); font: inherit; font-size: 0.8rem; cursor: pointer; text-align: start; }
  .mgr-row:hover, .mgr-row.active { background: var(--primary-soft); border-color: var(--border); }
  .mgr-flag { width: 18px; height: 18px; border-radius: 50%; object-fit: cover; }
  .mgr-name { flex: 1; font-weight: 600; }
  .mgr-status { font-size: 0.72rem; color: var(--text-muted); }
  .mgr-status.ok { color: var(--success); font-weight: 700; }
  .rail-status { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding-top: 6px; border-top: 1px solid var(--border); font-size: 0.8rem; color: var(--text-muted); }
  .mono-id { font-family: var(--font-code); font-size: 0.75rem; }
  .tribute-note { color: var(--primary); font-weight: 500; }
@media (max-width: 767px) { .mgr-pop { position: fixed; inset-inline-start: 12px; inset-inline-end: 12px; margin-inline: auto; transform: none; top: 72px; width: min(360px, calc(100vw - 24px)); max-height: 75vh; overflow-y: auto; } }
</style>
