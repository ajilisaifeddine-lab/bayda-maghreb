<script lang="ts">
  import Search from '@lucide/svelte/icons/search';
  import X from '@lucide/svelte/icons/x';
  import { t, UI_LANGUAGES, type UiLocale } from '../lib/i18n';
  import { ALL_DIALECT_VARIANTS, getBundleLabel } from '../lib/dialectsMeta';
  import { setAppRole, type AppRole } from '../lib/classroomSession.svelte';
  export interface CommandAction { id: string; label: string; group: string; run: () => void; }
  interface Props {
    open: boolean; locale: UiLocale; onClose: () => void;
    onSelectLocale: (l: UiLocale) => void; onSelectView: (v: 'lab' | 'learn' | 'sponsor') => void;
    onOpenDocs: () => void; extraActions?: CommandAction[];
  }
  let { open, locale, onClose, onSelectLocale, onSelectView, onOpenDocs, extraActions = [] }: Props = $props();
  let query = $state('');
  let inputEl = $state<HTMLInputElement | null>(null);
  $effect(() => { if (open) requestAnimationFrame(() => inputEl?.focus()); });
  let actions = $derived<CommandAction[]>([
    ...extraActions,
    { id: 'role-student', label: 'Role: Student / Learner', group: 'Role', run: () => { setAppRole('student'); } },
    { id: 'role-teacher', label: 'Role: Teacher / 50-50', group: 'Role', run: () => { setAppRole('teacher'); } },
    { id: 'role-proj', label: 'Role: Projector Display', group: 'Role', run: () => { setAppRole('projector'); } },
    { id: 'view-lab', label: t(locale, 'navLab'), group: 'Nav', run: () => { onSelectView('lab'); } },
    { id: 'view-learn', label: t(locale, 'navLearn'), group: 'Nav', run: () => { onSelectView('learn'); } },
    { id: 'view-docs', label: t(locale, 'navDocs'), group: 'Nav', run: onOpenDocs },
    ...UI_LANGUAGES.map((l) => ({ id: 'lang-' + l.id, label: l.nativeName + ' (' + l.badge + ')', group: 'UI Lang', run: () => { onSelectLocale(l.id); } })),
    ...ALL_DIALECT_VARIANTS.map((v) => ({ id: 'dia-' + v.id, label: getBundleLabel(v, locale) + ' [' + v.id + ']', group: 'Dialect', run: () => window.dispatchEvent(new CustomEvent('bayda:set-dialect', { detail: v.id })) })),
  ]);
  let filtered = $derived(
    query.trim().length === 0
      ? actions.slice(0, 14)
      : actions.filter((a) => a.label.toLowerCase().includes(query.trim().toLowerCase()) || a.group.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 16)
  );
  function pick(act: CommandAction) { act.run(); query = ''; onClose(); }
</script>
{#if open}
  <div class="cmd-backdrop" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label={t(locale, 'cmdBtn')}>
      <div class="cmd-head">
        <Search size={16} aria-hidden="true" />
        <input bind:this={inputEl} type="search" bind:value={query} placeholder={t(locale, 'cmdPlaceholder')} onkeydown={(e) => { if (e.key === 'Escape') onClose(); if (e.key === 'Enter' && filtered[0]) pick(filtered[0]); }} />
        <button type="button" onclick={onClose} aria-label="Close"><X size={16} /></button>
      </div>
      <div class="cmd-list" role="listbox">
        {#if filtered.length === 0}
          <div class="cmd-empty">{t(locale, 'cmdEmpty')}</div>
        {:else}
          {#each filtered as act (act.id)}
            <button type="button" class="cmd-item" onclick={() => { pick(act); }}><span>{act.label}</span><small>{act.group}</small></button>
          {/each}
        {/if}
      </div>
    </div>
  </div>
{/if}
<style>
  .cmd-backdrop { position: fixed; inset: 0; z-index: 100; background: rgba(2,6,23,0.55); display: flex; align-items: flex-start; justify-content: center; padding-top: 12vh; }
  .cmd-dialog { width: min(540px, 92vw); border: 1px solid var(--border); border-radius: 14px; background: var(--surface); box-shadow: 0 20px 50px rgba(2,6,23,0.35); overflow: hidden; }
  .cmd-head { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-bottom: 1px solid var(--border); }
  .cmd-head input { flex: 1; border: 0; background: transparent; color: var(--text); font: inherit; font-size: 0.94rem; outline: none; }
  .cmd-head button { border: 0; background: transparent; color: var(--text-muted); cursor: pointer; }
  .cmd-list { max-height: 320px; overflow-y: auto; padding: 6px; display: flex; flex-direction: column; gap: 2px; }
  .cmd-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; border: 0; border-radius: 8px; background: transparent; color: var(--text); font: inherit; font-size: 0.86rem; cursor: pointer; text-align: start; }
  .cmd-item:hover { background: var(--primary-soft); color: var(--primary); }
  .cmd-item small { color: var(--text-muted); font-size: 0.74rem; }
  .cmd-empty { padding: 18px; text-align: center; color: var(--text-muted); font-size: 0.86rem; }
</style>
