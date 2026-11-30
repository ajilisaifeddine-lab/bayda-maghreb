<script lang="ts">
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import Download from '@lucide/svelte/icons/download';
  import BookOpen from '@lucide/svelte/icons/book-open';
  import Code2 from '@lucide/svelte/icons/code-2';
  import Info from '@lucide/svelte/icons/info';
  import HeartHandshake from '@lucide/svelte/icons/heart-handshake';
  import type { UiLocale } from '../lib/dialectsMeta';

  interface Props {
    activeView: 'lab' | 'learn' | 'sponsor';
    locale: UiLocale;
    dark: boolean;
    canInstallPwa: boolean;
    onSelectView: (view: 'lab' | 'learn' | 'sponsor') => void;
    onToggleTheme: () => void;
    onCycleLocale: () => void;
    onInstallPwa: () => void;
    onOpenDocs: () => void;
    onOpenAbout: () => void;
  }

  let {
    activeView,
    locale,
    dark,
    canInstallPwa,
    onSelectView,
    onToggleTheme,
    onCycleLocale,
    onInstallPwa,
    onOpenDocs,
    onOpenAbout
  }: Props = $props();

  const localeLabels: Record<UiLocale, string> = {
    ar: 'العربية',
    fr: 'FR',
    en: 'EN'
  };
</script>

<header class="topbar">
  <div class="topbar-inner">
    <a href="#top" class="brand" aria-label="Bayda Lab">
      <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <path
          d="M11 10.5L6.5 16L11 21.5M21 10.5L25.5 16L21 21.5M17.8 8.5L14.2 23.5"
          stroke="#ffffff"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          fill="none"
        />
      </svg>
      <span class="brand-name">Bayda Lab</span>
    </a>

    <nav class="main-nav" aria-label="التنقل الرئيسي">
      <button
        type="button"
        class="nav-item"
        class:active={activeView === 'lab'}
        onclick={() => onSelectView('lab')}
      >
        <Code2 size={16} aria-hidden="true" />
        <span>{locale === 'fr' ? 'Laboratoire' : locale === 'en' ? 'Lab' : 'المختبر'}</span>
      </button>

      <button
        type="button"
        class="nav-item"
        class:active={activeView === 'learn'}
        onclick={() => onSelectView('learn')}
      >
        <BookOpen size={16} aria-hidden="true" />
        <span>{locale === 'fr' ? 'Parcours' : locale === 'en' ? 'Learn' : 'المسار التعليمي'}</span>
      </button>

      <button type="button" class="nav-item" onclick={onOpenDocs}>
        <span>{locale === 'fr' ? 'Documentation' : locale === 'en' ? 'Docs' : 'التوثيق'}</span>
      </button>

      <button
        type="button"
        class="nav-item"
        class:active={activeView === 'sponsor'}
        onclick={() => onSelectView('sponsor')}
      >
        <HeartHandshake size={16} aria-hidden="true" />
        <span>{locale === 'fr' ? 'Soutien' : locale === 'en' ? 'Sponsors' : 'الدعم والشراكة'}</span>
      </button>
    </nav>

    <div class="top-controls">
      {#if canInstallPwa}
        <button type="button" class="ctrl-btn install-btn" onclick={onInstallPwa}>
          <Download size={15} aria-hidden="true" />
          <span>{locale === 'fr' ? 'Installer' : locale === 'en' ? 'Install' : 'تثبيت'}</span>
        </button>
      {/if}

      <button
        type="button"
        class="ctrl-btn"
        onclick={onCycleLocale}
        aria-label="تغيير لغة الواجهة"
        title="تغيير لغة الواجهة"
      >
        <span>{localeLabels[locale]}</span>
      </button>

      <button
        type="button"
        class="ctrl-btn icon-only"
        onclick={onToggleTheme}
        aria-label={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
        title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
      >
        {#if dark}
          <Sun size={17} aria-hidden="true" />
        {:else}
          <Moon size={17} aria-hidden="true" />
        {/if}
      </button>

      <button
        type="button"
        class="ctrl-btn icon-only"
        onclick={onOpenAbout}
        aria-label="حول المشروع والرخصة"
        title="حول المشروع والرخصة"
      >
        <Info size={17} aria-hidden="true" />
      </button>
    </div>
  </div>
</header>

<style>
  .topbar {
    position: sticky;
    top: 0;
    z-index: 40;
    background: color-mix(in srgb, var(--surface) 94%, transparent);
    border-bottom: 1px solid var(--border);
    backdrop-filter: blur(10px);
  }

  .topbar-inner {
    max-width: 1440px;
    margin: 0 auto;
    min-height: 58px;
    padding: 8px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
    color: var(--text);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .brand-mark {
    width: 28px;
    height: 28px;
    color: var(--primary);
  }

  .brand-name {
    font-family: var(--font-display);
    font-size: 1.08rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  .main-nav {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
  }

  .nav-item {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 36px;
    padding: 0 13px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: transparent;
    color: var(--text-muted);
    font: inherit;
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    transition: background-color 150ms ease, color 150ms ease;
  }

  .nav-item:hover {
    color: var(--text);
    background: var(--surface-muted);
  }

  .nav-item.active {
    background: var(--primary-soft);
    color: var(--primary);
  }

  .top-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .ctrl-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: border-color 150ms ease, background-color 150ms ease;
  }

  .ctrl-btn:hover {
    background: var(--surface-muted);
  }

  .ctrl-btn.icon-only {
    width: 36px;
    padding: 0;
  }

  .install-btn {
    border-color: var(--primary);
    color: var(--primary);
    background: var(--primary-soft);
  }

  @media (max-width: 900px) {
    .topbar-inner {
      flex-wrap: wrap;
      padding: 8px 14px;
      gap: 10px;
    }
    .main-nav {
      order: 3;
      width: 100%;
      padding-top: 6px;
      border-top: 1px solid var(--border);
    }
  }
</style>
