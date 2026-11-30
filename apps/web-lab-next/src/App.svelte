<script lang="ts">
  import { onMount } from 'svelte';
  import { registerSW } from 'virtual:pwa-register';
  import TopBar from './components/TopBar.svelte';
  import LabWorkspace from './components/LabWorkspace.svelte';
  import SponsorSection from './components/SponsorSection.svelte';
  import OfficialModals from './components/OfficialModals.svelte';
  import type { UiLocale } from './lib/dialectsMeta';

  let activeView = $state<'lab' | 'learn' | 'sponsor'>('lab');
  let locale = $state<UiLocale>('ar');
  let dark = $state(false);
  let activeModal = $state<'docs' | 'about' | null>(null);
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
    toastTimer = window.setTimeout(() => {
      toastMessage = '';
    }, 3400);
  }

  $effect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  });

  function cycleLocale() {
    locale = locale === 'ar' ? 'fr' : locale === 'fr' ? 'en' : 'ar';
  }

  async function installPwa() {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    deferredInstallPrompt = null;
    canInstallPwa = false;
  }

  onMount(() => {
    offline = navigator.onLine === false;
    const onOffline = () => { offline = true; };
    const onOnline = () => { offline = false; notify('تمت استعادة الاتصال بالإنترنت'); };
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      canInstallPwa = true;
    };

    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    updateSwFn = registerSW({
      onNeedRefresh() {
        needRefresh = true;
      },
      onOfflineReady() {
        notify('المختبر جاهز للعمل دون إنترنت');
      }
    });

    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  });
</script>

<div id="top" class="app-shell">
  <TopBar
    {activeView}
    {locale}
    {dark}
    {canInstallPwa}
    onSelectView={(v) => (activeView = v)}
    onToggleTheme={() => (dark = !dark)}
    onCycleLocale={cycleLocale}
    onInstallPwa={installPwa}
    onOpenDocs={() => (activeModal = 'docs')}
    onOpenAbout={() => (activeModal = 'about')}
  />

  <section class="intro-strip">
    <div class="intro-inner">
      <div>
        <h1>
          {locale === 'fr'
            ? 'Programmez dans votre dialecte maghrébin'
            : locale === 'en'
              ? 'Learn programming in your native Maghrebi dialect'
              : 'مختبر البرمجة باللهجات المغاربية والأمازيغية'}
        </h1>
        <p>
          {locale === 'fr'
            ? '13 packs dialectaux (7 familles) · Exécution Web Worker sécurisée · Mode hors-ligne PWA'
            : locale === 'en'
              ? '13 dialect packs (7 families) · Sandboxed Web Worker execution · Offline-first PWA'
              : '13 حزمة لهجة في 7 عائلات (لاتيني · عربي · تيفيناغ) · تنفيذ آمن عبر Web Worker · يعمل دون إنترنت (PWA)'}
        </p>
      </div>
    </div>
  </section>

  <div class="mobile-edition-banner">
    <span>هذه النسخة مخصصة للأجهزة اللوحية والحواسيب.</span>
    <a href="/bayda-maghreb/mobile/?view=mobile">الانتقال إلى نسخة الجوال</a>
  </div>

  {#if offline}
    <div class="status-banner" role="status">
      وضع عدم الاتصال — يعمل التطبيق بالحزم المخزنة محلياً
    </div>
  {/if}

  {#if needRefresh}
    <div class="status-banner update" role="status">
      <span>يتوفر تحديث جديد للمنصة.</span>
      <button type="button" onclick={() => updateSwFn?.(true)}>تحديث الآن</button>
    </div>
  {/if}

  <main>
    {#if activeView === 'sponsor'}
      <SponsorSection />
    {:else}
      <LabWorkspace activeView={activeView === 'learn' ? 'learn' : 'lab'} {locale} onNotify={notify} />
    {/if}
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <span>Bayda Lab © 2026 · AGPL-3.0-or-later</span>
      <div class="footer-links">
        <button type="button" onclick={() => (activeModal = 'docs')}>التوثيق</button>
        <button type="button" onclick={() => (activeModal = 'about')}>حول المشروع والرخصة</button>
        <a href="/bayda-maghreb/mobile/?view=mobile">نسخة الجوال</a>
        <a href="https://github.com/ajilisaifeddine-lab/bayda-maghreb" target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
      </div>
    </div>
  </footer>

  <OfficialModals modal={activeModal} onClose={() => (activeModal = null)} />

  {#if toastMessage}
    <div class="toast-pill" role="status" aria-live="polite">{toastMessage}</div>
  {/if}
</div>

<style>
  .app-shell {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }

  .intro-strip {
    border-bottom: 1px solid var(--border);
    background: var(--surface);
  }

  .intro-inner {
    max-width: 1440px;
    margin: 0 auto;
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .intro-inner h1 {
    margin: 0 0 4px;
    font-size: clamp(1.25rem, 2vw, 1.65rem);
    font-weight: 700;
  }

  .intro-inner p {
    margin: 0;
    font-size: 0.88rem;
    color: var(--text-muted);
  }

  .status-banner {
    background: var(--primary-soft);
    color: var(--primary);
    text-align: center;
    padding: 8px 16px;
    font-size: 0.85rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }

  .status-banner.update button {
    padding: 4px 12px;
    border-radius: 6px;
    border: 1px solid var(--primary);
    background: var(--primary);
    color: #fff;
    font: inherit;
    font-size: 0.8rem;
    cursor: pointer;
  }

  main {
    flex: 1;
  }

  .site-footer {
    border-top: 1px solid var(--border);
    background: var(--bg);
    padding: 18px 20px;
    font-size: 0.84rem;
    color: var(--text-muted);
  }

  .footer-inner {
    max-width: 1440px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
  }

  .footer-links {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .footer-links button,
  .footer-links a {
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    text-decoration: none;
  }

  .footer-links button:hover,
  .footer-links a:hover {
    color: var(--primary);
  }

  .mobile-edition-banner {
    display: none;
  }

  @media (max-width: 767px) {
    .mobile-edition-banner {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 8px 14px;
      background: var(--primary-soft);
      border-bottom: 1px solid var(--border);
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--text);
    }
    .mobile-edition-banner a {
      color: var(--primary);
      text-decoration: underline;
    }
  }

  .toast-pill {
    position: fixed;
    bottom: 20px;
    left: 20px;
    z-index: 70;
    padding: 10px 16px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--text);
    color: var(--bg);
    font-size: 0.86rem;
    font-weight: 600;
  }
</style>
