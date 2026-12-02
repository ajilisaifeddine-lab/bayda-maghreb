<script lang="ts">
  import { onMount } from 'svelte';
  import { registerSW } from 'virtual:pwa-register';
  import TopBar from './components/TopBar.svelte';
  import CommandPalette from './components/CommandPalette.svelte';
  import LabWorkspace from './components/LabWorkspace.svelte';
  import SponsorSection from './components/SponsorSection.svelte';
  import OfficialModals from './components/OfficialModals.svelte';
  import { UI_LANGUAGES, getLangMeta, loadSavedLocale, saveLocale, t, tc, type UiLocale } from './lib/i18n';
  import { prefs, savePrefs, resolveIsDark, applyDomPreferences } from './lib/preferences.svelte';
  import { classroom, hydrateClassroomFromLocation } from './lib/classroomSession.svelte';
  let activeView = $state<'lab' | 'learn' | 'sponsor'>('lab');
  let locale = $state<UiLocale>(loadSavedLocale());
  let systemDark = $state(false);
  let dark = $derived(resolveIsDark(prefs.themeMode, systemDark));
  let activeModal = $state<'docs' | 'about' | null>(null);
  let cmdOpen = $state(false);
  let toastMessage = $state('');
  let offline = $state(false);
  let needRefresh = $state(false);
  let deferredInstallPrompt: any = null;
  let canInstallPwa = $state(false);
  let updateSwFn: ((reload?: boolean) => Promise<void>) | null = null;
  let toastTimer: number | null = null;
  function notify(msg: string) {
    toastMessage = msg;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toastMessage = ''; }, 3400);
  }
  function setLocale(next: UiLocale) { locale = next; saveLocale(next); }
  function cycleLocale() {
    const idx = UI_LANGUAGES.findIndex((l) => l.id === locale);
    setLocale(UI_LANGUAGES[(idx + 1) % UI_LANGUAGES.length].id);
  }
  function toggleTheme() { prefs.themeMode = dark ? 'light' : 'dark'; savePrefs(); }
  $effect(() => {
    applyDomPreferences(dark);
    const meta = getLangMeta(locale);
    document.documentElement.lang = meta.id;
    document.documentElement.dir = meta.dir;
  });
  async function installPwa() {
    if (Boolean(deferredInstallPrompt) === false) return;
    await deferredInstallPrompt.prompt();
    deferredInstallPrompt = null; canInstallPwa = false;
  }
  onMount(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    systemDark = mq.matches;
    const onMq = (e: MediaQueryListEvent) => { systemDark = e.matches; };
    mq.addEventListener('change', onMq);
    offline = navigator.onLine === false;
    const onOffline = () => { offline = true; };
    const onOnline = () => { offline = false; };
    const onBeforeInstall = (e: Event) => { e.preventDefault(); deferredInstallPrompt = e; canInstallPwa = true; };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdOpen = cmdOpen === false; }
    };
    window.addEventListener('offline', onOffline); window.addEventListener('online', onOnline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall); window.addEventListener('keydown', onKey);
    const loadedSession = hydrateClassroomFromLocation(window.location.search);
    if (loadedSession) {
      notify(tc(locale, 'openSession') + ': ' + (loadedSession.lessonTitle || loadedSession.className || loadedSession.dialectId));
      window.setTimeout(() => window.dispatchEvent(new CustomEvent('bayda:apply-session', { detail: loadedSession })), 120);
    }
    updateSwFn = registerSW({ onNeedRefresh() { needRefresh = true; }, onOfflineReady() { notify(t(locale, 'offlineReady')); } });
    return () => {
      mq.removeEventListener('change', onMq); window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline); window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('keydown', onKey);
    };
  });
</script>
<div id="top" class={`app-shell app-container mode-${classroom.role}`}>
  <TopBar {activeView} {locale} {dark} {canInstallPwa} onSelectView={(v) => (activeView = v)} onToggleTheme={toggleTheme} onCycleLocale={cycleLocale} onSelectLocale={setLocale} onInstallPwa={installPwa} onOpenDocs={() => (activeModal = 'docs')} onOpenAbout={() => (activeModal = 'about')} onOpenCommandPalette={() => (cmdOpen = true)} />
  <section class="intro-strip"><div class="intro-inner"><div><h1>{t(locale, 'heroTitle')}</h1><p>{t(locale, 'heroSub')}</p></div></div></section>
  {#if offline}<div class="status-banner" role="status">{tc(locale, 'offlineSession')}</div>{/if}
  {#if needRefresh}<div class="status-banner update" role="status"><span>Update ready</span><button type="button" onclick={() => updateSwFn?.(true)}>Reload</button></div>{/if}
  <main>{#if activeView === 'sponsor'}<SponsorSection />{:else}<LabWorkspace activeView={activeView === 'learn' ? 'learn' : 'lab'} {locale} onNotify={notify} />{/if}</main>
  <footer class="site-footer"><div class="footer-inner"><span>Bayda Lab © 2026 · AGPL-3.0-or-later</span><div class="footer-links"><button type="button" onclick={() => (activeModal = 'docs')}>{t(locale, 'navDocs')}</button><button type="button" onclick={() => (activeModal = 'about')}>{t(locale, 'aboutBtn')}</button><a href="/bayda-maghreb/mobile/?view=mobile">{t(locale, 'footerMobile')}</a><a href="https://github.com/ajilisaifeddine-lab/bayda-maghreb" target="_blank" rel="noopener noreferrer">GitHub</a></div></div></footer>
  <OfficialModals modal={activeModal} onClose={() => (activeModal = null)} />
  <CommandPalette open={cmdOpen} {locale} onClose={() => (cmdOpen = false)} onSelectLocale={setLocale} onSelectView={(v) => (activeView = v)} onOpenDocs={() => (activeModal = 'docs')} />
  {#if toastMessage}<div class="toast-pill" role="status" aria-live="polite">{toastMessage}</div>{/if}
</div>
<style>
  .app-shell { min-height: 100dvh; display: flex; flex-direction: column; }
  .intro-strip { border-bottom: 1px solid var(--border); background: var(--surface); }
  .intro-inner { max-width: 1440px; margin: 0 auto; padding: 12px 20px; }
  .intro-inner h1 { margin: 0 0 3px; font-size: clamp(1.15rem, 1.9vw, 1.55rem); font-weight: 700; }
  .intro-inner p { margin: 0; font-size: 0.85rem; color: var(--text-muted); }
  .status-banner { background: var(--primary-soft); color: var(--primary); text-align: center; padding: 8px 16px; font-size: 0.84rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 12px; }
  .status-banner.update button { padding: 4px 12px; border-radius: 6px; border: 1px solid var(--primary); background: var(--primary); color: rgb(255,255,255); font: inherit; font-size: 0.8rem; cursor: pointer; }
  main { flex: 1; }
  .site-footer { border-top: 1px solid var(--border); background: var(--bg); padding: 16px 20px; font-size: 0.83rem; color: var(--text-muted); }
  .footer-inner { max-width: 1440px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
  .footer-links { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .footer-links button, .footer-links a { border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; text-decoration: none; }
  .footer-links button:hover, .footer-links a:hover { color: var(--primary); }
  .toast-pill { position: fixed; bottom: 20px; inset-inline-start: 20px; z-index: 90; padding: 10px 16px; border-radius: 8px; border: 1px solid var(--border); background: var(--text); color: var(--bg); font-size: 0.85rem; font-weight: 600; }
</style>
