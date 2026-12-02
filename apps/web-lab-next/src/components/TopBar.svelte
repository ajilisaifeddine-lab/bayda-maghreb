<script lang="ts">
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import Download from '@lucide/svelte/icons/download';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Code2 from '@lucide/svelte/icons/code-2';
  import Info from '@lucide/svelte/icons/info';
  import HeartHandshake from '@lucide/svelte/icons/heart-handshake';
  import Settings from '@lucide/svelte/icons/settings';
  import Command from '@lucide/svelte/icons/command';
  import User from '@lucide/svelte/icons/user';
  import GraduationCap from '@lucide/svelte/icons/graduation-cap';
  import Monitor from '@lucide/svelte/icons/monitor';
  import X from '@lucide/svelte/icons/x';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import { UI_LANGUAGES, t, tc, type UiLocale } from '../lib/i18n';
  import { prefs, localStats, savePrefs, resetPrefs } from '../lib/preferences.svelte';
  import { classroom, setAppRole, type AppRole } from '../lib/classroomSession.svelte';
  import { tip } from '../lib/tooltip';
  interface Props {
    activeView: 'lab' | 'learn' | 'sponsor'; locale: UiLocale; dark: boolean; canInstallPwa: boolean;
    onSelectView: (view: 'lab' | 'learn' | 'sponsor') => void; onToggleTheme: () => void;
    onCycleLocale: () => void; onSelectLocale?: (l: UiLocale) => void;
    onInstallPwa: () => void; onOpenDocs: () => void; onOpenAbout: () => void;
    onOpenCommandPalette?: () => void;
  }
  let { activeView, locale, dark, canInstallPwa, onSelectView, onToggleTheme, onCycleLocale, onSelectLocale, onInstallPwa, onOpenDocs, onOpenAbout, onOpenCommandPalette }: Props = $props();
  let settingsOpen = $state(false);
  let settingsTab = $state<'editor' | 'audio' | 'access' | 'data'>('editor');
  function handleLocaleSelect(e: Event) {
    const val = (e.currentTarget as HTMLSelectElement).value as UiLocale;
    if (onSelectLocale) onSelectLocale(val); else onCycleLocale();
  }
  function roleLabel(r: AppRole): string {
    return r === 'teacher' ? tc(locale, 'roleTeacher') : r === 'projector' ? tc(locale, 'roleProjector') : tc(locale, 'roleStudent');
  }
</script>
<header class="topbar">
  <div class="topbar-inner">
    <button type="button" class="brand" onclick={() => { onSelectView('lab'); }} aria-label="Bayda Lab">
      <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="currentColor" /><path d="M11 10.5L6.5 16L11 21.5M21 10.5L25.5 16L21 21.5M17.8 8.5L14.2 23.5" stroke="rgb(255,255,255)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
      <span class="brand-name">Bayda Lab</span>
      {#if classroom.session.lessonTitle}
        <span class="lesson-chip">{classroom.session.lessonTitle}</span>
      {/if}
    </button>
    {#if (classroom.role === 'projector') === false}
      <nav class="main-nav" aria-label={t(locale, 'navLab')}>
        <button type="button" class="nav-item" class:active={activeView === 'lab'} onclick={() => { onSelectView('lab'); }}><Code2 size={16} aria-hidden="true" /><span>{t(locale, 'navLab')}</span></button>
        <button type="button" class="nav-item" data-testid="nav-learn" class:active={activeView === 'learn'} onclick={() => { onSelectView('learn'); }}><BookOpen size={16} aria-hidden="true" /><span>{t(locale, 'navLearn')}</span></button>
        <button type="button" class="nav-item" onclick={onOpenDocs}><span>{t(locale, 'navDocs')}</span></button>
        <button type="button" class="nav-item" class:active={activeView === 'sponsor'} onclick={() => { onSelectView('sponsor'); }}><HeartHandshake size={16} aria-hidden="true" /><span>{t(locale, 'navSponsor')}</span></button>
      </nav>
    {/if}
    <div class="top-controls">
      {#if classroom.role === 'projector'}
        <button type="button" data-testid="exit-projector-btn" class="ctrl-btn install-btn" onclick={() => { setAppRole('teacher'); }}>
          <X size={15} aria-hidden="true" /><span>{tc(locale, 'exitProjector')}</span>
        </button>
      {:else}
        <div class="role-group" role="group" aria-label={tc(locale, 'statusMode')}>
          {#each (['student', 'teacher', 'projector'] as AppRole[]) as r (r)}
            <button type="button" data-testid={`role-${r}`} class="role-btn" class:active={classroom.role === r} onclick={() => { setAppRole(r); }} use:tip={roleLabel(r)} aria-pressed={classroom.role === r}>
              {#if r === 'teacher'}<GraduationCap size={14} aria-hidden="true" />{:else if r === 'projector'}<Monitor size={14} aria-hidden="true" />{:else}<User size={14} aria-hidden="true" />{/if}
              <span class="role-txt">{roleLabel(r)}</span>
            </button>
          {/each}
        </div>
      {/if}
      {#if canInstallPwa && (classroom.role === 'projector') === false}
        <button type="button" class="ctrl-btn install-btn" onclick={onInstallPwa} use:tip={t(locale, 'installBtn')}><Download size={15} aria-hidden="true" /><span>{t(locale, 'installBtn')}</span></button>
      {/if}
      {#if onOpenCommandPalette && (classroom.role === 'projector') === false}
        <button type="button" class="ctrl-btn icon-only" onclick={onOpenCommandPalette} aria-label={t(locale, 'cmdBtn')} use:tip={{ text: t(locale, 'cmdBtn'), shortcut: 'Ctrl+K' }}><Command size={16} aria-hidden="true" /></button>
      {/if}
      <select class="lang-select" value={locale} onchange={handleLocaleSelect} aria-label={t(locale, 'langSelect')} use:tip={t(locale, 'langSelect')}>
        {#each UI_LANGUAGES as lang (lang.id)}<option value={lang.id}>{lang.badge} · {lang.nativeName}</option>{/each}
      </select>
      <div class="settings-wrap">
        <button type="button" data-testid="settings-btn" class="ctrl-btn icon-only" class:active-ring={settingsOpen} onclick={() => (settingsOpen = settingsOpen === false)} aria-expanded={settingsOpen} aria-label={t(locale, 'settingsBtn')} use:tip={t(locale, 'settingsBtn')}><Settings size={16} aria-hidden="true" /></button>
        {#if settingsOpen}
          <div class="settings-popover" role="dialog" aria-label={t(locale, 'settingsBtn')}>
            <div class="pop-head">
              <div class="pop-tabs">
                <button type="button" class:active={settingsTab === 'editor'} onclick={() => (settingsTab = 'editor')}>{t(locale, 'setEditor')}</button>
                <button type="button" class:active={settingsTab === 'audio'} onclick={() => (settingsTab = 'audio')}>{t(locale, 'setAudio')}</button>
                <button type="button" class:active={settingsTab === 'access'} onclick={() => (settingsTab = 'access')}>{t(locale, 'setAccess')}</button>
                <button type="button" class:active={settingsTab === 'data'} onclick={() => (settingsTab = 'data')}>{t(locale, 'setData')}</button>
              </div>
              <button type="button" class="pop-close" onclick={() => (settingsOpen = false)} aria-label="Close"><X size={15} /></button>
            </div>
            <div class="pop-body">
              {#if settingsTab === 'editor'}
                <label class="pop-row"><span>{t(locale, 'setFontSize')} ({prefs.fontSize}px)</span><input type="range" min="13" max="20" bind:value={prefs.fontSize} oninput={savePrefs} /></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.lineNumbers} onchange={savePrefs} /><span>{t(locale, 'setLineNums')}</span></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.wordWrap} onchange={savePrefs} /><span>{t(locale, 'setWordWrap')}</span></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.autoBrackets} onchange={savePrefs} /><span>{t(locale, 'setAutoBrackets')}</span></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.autoRun} onchange={savePrefs} /><span>{t(locale, 'autoRun')}</span></label>
              {:else if settingsTab === 'audio'}
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.ttsEnabled} onchange={savePrefs} /><span>{t(locale, 'setTts')}</span></label>
                <label class="pop-row"><span>{t(locale, 'setAudio')} ({prefs.ttsRate}x)</span><input type="range" min="0.6" max="1.4" step="0.1" bind:value={prefs.ttsRate} oninput={savePrefs} /></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.soundFx} onchange={savePrefs} /><span>{t(locale, 'setSoundFx')}</span></label>
              {:else if settingsTab === 'access'}
                <label class="pop-row"><span>{t(locale, 'setThemeMode')}</span><select bind:value={prefs.themeMode} onchange={() => { savePrefs(); if (prefs.themeMode === 'dark' && dark === false) onToggleTheme(); if (prefs.themeMode === 'light' && dark) onToggleTheme(); }}><option value="auto">Auto</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.highContrast} onchange={savePrefs} /><span>{t(locale, 'setContrast')}</span></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.dyslexicFont} onchange={savePrefs} /><span>{t(locale, 'setDyslexic')}</span></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.colorBlind} onchange={savePrefs} /><span>{t(locale, 'setColorBlind')}</span></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.reduceMotion} onchange={savePrefs} /><span>{t(locale, 'setReduceMotion')}</span></label>
                <label class="pop-check"><input type="checkbox" bind:checked={prefs.parentExitGate} onchange={savePrefs} /><span>{t(locale, 'setParentGate')}</span></label>
              {:else}
                <div class="stats-grid"><div><strong>{localStats.todayRuns}</strong><span>Today</span></div><div><strong>{localStats.totalRuns}</strong><span>{t(locale, 'statsRuns')}</span></div></div>
                <div class="shortcuts-box"><strong>{t(locale, 'shortcutsTitle')}</strong><div class="sc-row"><kbd>Ctrl+Enter</kbd><span>{t(locale, 'run')}</span></div><div class="sc-row"><kbd>Ctrl+K</kbd><span>{t(locale, 'cmdBtn')}</span></div></div>
                <button type="button" class="ctrl-btn" onclick={() => { resetPrefs(); }}><RotateCcw size={14} /><span>{t(locale, 'reset')}</span></button>
              {/if}
            </div>
          </div>
        {/if}
      </div>
      <button type="button" class="ctrl-btn icon-only" onclick={onToggleTheme} aria-label={t(locale, 'themeToggle')} use:tip={t(locale, 'themeToggle')}>
        {#if dark}<Sun size={17} aria-hidden="true" />{:else}<Moon size={17} aria-hidden="true" />{/if}
      </button>
      <button type="button" class="ctrl-btn icon-only" onclick={onOpenAbout} aria-label={t(locale, 'aboutBtn')} use:tip={t(locale, 'aboutBtn')}><Info size={17} aria-hidden="true" /></button>
    </div>
  </div>
</header>
<style>
  .topbar { position: sticky; top: 0; z-index: 40; background: color-mix(in srgb, var(--surface) 94%, transparent); border-bottom: 1px solid var(--border); backdrop-filter: blur(10px); }
  .topbar-inner { max-width: 1440px; margin: 0 auto; min-height: 58px; padding: 8px 16px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .brand { display: inline-flex; align-items: center; gap: 8px; border: 0; background: transparent; color: var(--text); cursor: pointer; padding: 0; white-space: nowrap; flex-shrink: 0; }
  .brand-mark { width: 28px; height: 28px; color: var(--primary); }
  .brand-name { font-family: var(--font-display); font-size: 1.05rem; font-weight: 700; }
  .lesson-chip { padding: 2px 8px; border-radius: 6px; background: var(--primary-soft); color: var(--primary); font-size: 0.76rem; font-weight: 700; }
  .main-nav { display: flex; align-items: center; gap: 4px; overflow-x: auto; }
  .nav-item { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 11px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--text-muted); font: inherit; font-size: 0.85rem; font-weight: 600; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
  .nav-item:hover { color: var(--text); background: var(--surface-muted); }
  .nav-item.active { background: var(--primary-soft); color: var(--primary); }
  .top-controls { display: flex; align-items: center; gap: 6px; flex-shrink: 0; flex-wrap: wrap; }
  .role-group { display: inline-flex; padding: 2px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); gap: 2px; }
  .role-btn { display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 9px; border: 0; border-radius: 6px; background: transparent; color: var(--text-muted); font: inherit; font-size: 0.78rem; font-weight: 700; cursor: pointer; }
  .role-btn.active { background: var(--primary); color: rgb(255,255,255); }
  .lang-select { height: 36px; max-width: 132px; padding: 0 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
  .ctrl-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.82rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .ctrl-btn.icon-only { width: 36px; padding: 0; }
  .ctrl-btn.active-ring { border-color: var(--primary); color: var(--primary); }
  .install-btn { border-color: var(--primary); color: var(--primary); background: var(--primary-soft); }
  .settings-wrap { position: relative; }
  .settings-popover { position: absolute; inset-inline-end: 0; top: 42px; width: min(320px, 90vw); border: 1px solid var(--border); border-radius: 12px; background: var(--surface); box-shadow: 0 14px 36px rgba(15,23,42,0.18); z-index: 80; padding: 12px; }
  .pop-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-bottom: 8px; border-bottom: 1px solid var(--border); margin-bottom: 10px; }
  .pop-tabs { display: flex; gap: 4px; flex-wrap: wrap; }
  .pop-tabs button { border: 0; background: transparent; color: var(--text-muted); font: inherit; font-size: 0.76rem; font-weight: 700; padding: 4px 8px; border-radius: 6px; cursor: pointer; }
  .pop-tabs button.active { background: var(--primary-soft); color: var(--primary); }
  .pop-close { border: 0; background: transparent; color: var(--text-muted); cursor: pointer; }
  .pop-body { display: flex; flex-direction: column; gap: 8px; font-size: 0.82rem; }
  .pop-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .pop-check { display: flex; align-items: center; gap: 8px; cursor: pointer; }
  .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .stats-grid > div { padding: 8px; border-radius: 8px; background: var(--bg); border: 1px solid var(--border); display: flex; flex-direction: column; align-items: center; }
  .shortcuts-box { display: flex; flex-direction: column; gap: 4px; padding: 8px; border-radius: 8px; background: var(--bg); }
  .sc-row { display: flex; justify-content: space-between; font-size: 0.78rem; }
  @media (max-width: 1180px) { .topbar-inner { flex-wrap: wrap; } .main-nav { order: 3; width: 100%; border-top: 1px solid var(--border); padding-top: 6px; } }
  @media (max-width: 767px) { .settings-popover { position: fixed; inset-inline-start: 12px; inset-inline-end: 12px; margin-inline: auto; transform: none; top: 72px; width: min(340px, calc(100vw - 24px)); max-height: 76vh; overflow-y: auto; } }
@media (max-width: 560px) { .role-txt { display: none; } }
</style>
