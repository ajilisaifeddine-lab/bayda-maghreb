<script lang="ts">
  import { onMount } from 'svelte';
  import Play from '@lucide/svelte/icons/play';
  import Copy from '@lucide/svelte/icons/copy';
  import Check from '@lucide/svelte/icons/check';
  import Download from '@lucide/svelte/icons/download';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import BookmarkPlus from '@lucide/svelte/icons/bookmark-plus';
  import Terminal from '@lucide/svelte/icons/terminal';
  import Code2 from '@lucide/svelte/icons/code-2';
  import AlertCircle from '@lucide/svelte/icons/alert-circle';
  import BookMarked from '@lucide/svelte/icons/book-marked';
  import Share2 from '@lucide/svelte/icons/share-2';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import DialectRail from './DialectRail.svelte';
  import DictionaryDrawer from './DictionaryDrawer.svelte';
  import LearnPanel from './LearnPanel.svelte';
  import KidStudioPanel from './KidStudioPanel.svelte';
  import {
    TIFINAGH_CHARS,
    ALL_DIALECT_VARIANTS,
    TARGET_LANGUAGES,
    LEARNING_MODES,
    findDialectBundle,
    type TargetLangId,
    type LearningModeId,
    type UiLocale
  } from '../lib/dialectsMeta';
  import { EngineWorkerClient, type LessonsViewPayload } from '../lib/engineWorkerClient';
  import {
    restoreStoredPacks,
    downloadAndInstallDialect,
    downloadAndInstallLessons,
    getNotebook
  } from '../lib/baydaBridge';
  import { detectScript } from '../../../../core/detector.js';
  import type { NotebookEntry } from '../../../web-lab/notebook.js';

  interface Props {
    activeView: 'lab' | 'learn';
    locale: UiLocale;
    onNotify: (msg: string) => void;
  }

  let { activeView, locale, onNotify }: Props = $props();

  const SYMBOLS = ['(', ')', '{', '}', '"', '=', ';'];
  const SOLVED_KEY = 'baydaSolvedLessonsV2';
  const STARTER_TEMPLATES = [
    { id: 'greet', label: 'تحية وشرط', requires: ['print', 'if', 'true'] },
    { id: 'loop', label: 'متغير وحلقة', requires: ['let', 'while', 'print'] },
    { id: 'for', label: 'تكرار 1..3', requires: ['for', 'print'] },
    { id: 'fn', label: 'دالة وحساب', requires: ['function', 'return', 'print'] }
  ] as const;

  let client: EngineWorkerClient | null = null;
  let notebook = getNotebook();
  let editorEl = $state<HTMLTextAreaElement | null>(null);
  let lastSample = '';

  let dialectId = $state('ma-latn');
  let targetLang = $state<TargetLangId>('js');
  let mode = $state<LearningModeId>('beginner');
  let autoRun = $state(false);
  let showDict = $state(true);

  let code = $state('goul("Salam")\nila (s7i7) {\n    goul("Marhba")\n}');
  let transpiledCode = $state('// اضغط "تشغيل الكود" أو فعّل التشغيل التلقائي');
  let outputs = $state<string[]>([]);
  let runError = $state<string | null>(null);
  let awaitingPrompt = $state<string | undefined>(undefined);
  let promptReply = $state('');
  let collectedInputs = $state<string[]>([]);

  let dialectSource = $state<'downloaded' | 'example' | 'none'>('example');
  let hasPackInstalled = $state(false);
  let hasLessonsInstalled = $state(false);
  let downloadingPack = $state(false);
  let downloadingLessons = $state(false);

  let keywords = $state<Record<string, string>>({});
  let vocabulary = $state<Record<string, string>>({});
  let sideTab = $state<'dict' | 'notebook'>('dict');
  let nbEntries = $state<NotebookEntry[]>(notebook.entries());
  let nbDueCount = $state(notebook.counts().due);
  let reviewingEntry = $state<NotebookEntry | null>(null);
  let showReviewMeaning = $state(false);

  let copiedCode = $state(false);
  let running = $state(false);

  let lessonsView = $state<LessonsViewPayload>({ installed: false, ready: [], locked: [] });
  let selectedLessonId = $state<string>('');
  let lessonCode = $state('');
  let lessonExplains = $state<string[]>([]);
  let lessonHints = $state<string[]>([]);
  let revealedHints = $state(0);
  let lessonVerdict = $state<{ status: 'ok' | 'wrong' | 'error'; message: string } | null>(null);
  let lessonPreview = $state('');
  let arrangedIndices = $state<number[]>([]);
  let solvedIds = $state<string[]>([]);

  let activeBundle = $derived(findDialectBundle(dialectId));
  let isArabScript = $derived(activeBundle.script === 'arab');
  let isTifinaghScript = $derived(activeBundle.script === 'tifinagh');
  let lineCount = $derived(Math.max(1, code.split('\n').length));
  let lineNumbers = $derived(Array.from({ length: lineCount }, (_, i) => i + 1));
  let keywordCount = $derived(Object.keys(keywords).length);

  let scriptSuggestion = $derived.by(() => {
    const detected = detectScript(code);
    if (detected === 'arabic' && activeBundle.script !== 'arab') {
      return activeBundle.family.variants.find((v) => v.script === 'arab') ?? null;
    }
    if (detected === 'tifinagh' && activeBundle.script !== 'tifinagh') {
      return activeBundle.family.variants.find((v) => v.script === 'tifinagh') ?? null;
    }
    if ((detected === 'latin' || detected === 'franco') && activeBundle.script !== 'latn') {
      return activeBundle.family.variants.find((v) => v.script === 'latn') ?? null;
    }
    return null;
  });

  let autoRunTimer: number | null = null;

  $effect(() => {
    if (!autoRun || !client || activeView !== 'lab') return;
    const snapshot = code;
    const lang = targetLang;
    if (autoRunTimer) clearTimeout(autoRunTimer);
    autoRunTimer = window.setTimeout(() => {
      void executeCurrentCode(snapshot, lang, []);
    }, 340);
    return () => {
      if (autoRunTimer) clearTimeout(autoRunTimer);
    };
  });

  function refreshNotebook() {
    nbEntries = notebook.entries();
    nbDueCount = notebook.counts().due;
  }

  async function selectDialect(id: string, forceSample = false) {
    dialectId = id;
    if (!client) return;
    const res = await client.setDialect(id);
    dialectSource = res.state.source;
    keywords = res.state.keywords || {};
    vocabulary = res.state.vocabulary || {};
    hasPackInstalled = res.hasPack;
    hasLessonsInstalled = res.hasLessons;
    if (res.sample && (forceSample || !code.trim() || code === lastSample)) {
      code = res.sample;
      lastSample = res.sample;
    } else if (res.sample) {
      lastSample = res.sample;
    }
    collectedInputs = [];
    await executeCurrentCode(code, targetLang, []);
    await refreshLessons();
  }

  async function executeCurrentCode(src = code, lang = targetLang, inputs = collectedInputs) {
    if (!client) return;
    running = true;
    try {
      const res = await client.execute(src, lang, inputs);
      if (res.code !== undefined) transpiledCode = res.code;
      outputs = res.outputs || [];
      awaitingPrompt = res.awaitingPrompt;
      runError = res.ok ? null : res.error || 'خطأ في التشغيل';
    } catch (err) {
      runError = err instanceof Error ? err.message : String(err);
    } finally {
      running = false;
    }
  }

  async function submitPromptReply(ev: SubmitEvent) {
    ev.preventDefault();
    const nextInputs = [...collectedInputs, promptReply];
    collectedInputs = nextInputs;
    promptReply = '';
    await executeCurrentCode(code, targetLang, nextInputs);
  }

  function findKw(concept: string): string | null {
    for (const [word, c] of Object.entries(keywords)) {
      if (c === concept) return word;
    }
    return null;
  }

  function hasTemplateConcepts(reqs: readonly string[]): boolean {
    return reqs.every((r) => Boolean(findKw(r)));
  }

  function applyStarterTemplate(tplId: (typeof STARTER_TEMPLATES)[number]['id']) {
    const p = findKw('print');
    const i = findKw('if');
    const t = findKw('true');
    const l = findKw('let');
    const w = findKw('while');
    const f = findKw('for');
    const fn = findKw('function');
    const ret = findKw('return');
    let next = '';
    if (tplId === 'greet' && p && i && t) {
      next = `${p}("Salam")\n${i} (${t}) {\n    ${p}("Bayda Lab")\n}`;
    } else if (tplId === 'loop' && l && w && p) {
      next = `${l} n = 1\n${w} (n <= 3) {\n    ${p}(n)\n    n = n + 1\n}`;
    } else if (tplId === 'for' && f && p) {
      next = `${f} (k : 1..3) {\n    ${p}(k)\n}`;
    } else if (tplId === 'fn' && fn && ret && p) {
      next = `${fn} calc(a, b) {\n    ${ret} a + b\n}\n${p}(calc(4, 5))`;
    }
    if (!next) {
      onNotify('هذا القالب يتطلب تحميل الحزمة الكاملة للهجة (18 مفهوماً) أولاً');
      return;
    }
    code = next;
    collectedInputs = [];
    void executeCurrentCode(next, targetLang, []);
  }

  function encodeSharePayload(str: string): string {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeSharePayload(b64: string): string {
    const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(norm);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  async function shareCodeLink() {
    const params = new URLSearchParams();
    params.set('d', dialectId);
    params.set('t', targetLang);
    params.set('m', mode);
    params.set('c', encodeSharePayload(code));
    const nextHash = `#${params.toString()}`;
    try {
      history.replaceState(null, '', nextHash);
      await navigator.clipboard.writeText(window.location.href);
      onNotify('تم نسخ رابط الشيفرة للمشاركة');
    } catch {
      window.location.hash = nextHash;
      onNotify('تم تحديث الرابط في شريط العنوان للمشاركة');
    }
  }

  function resetEditor() {
    collectedInputs = [];
    awaitingPrompt = undefined;
    void selectDialect(dialectId, true);
  }

  async function copyOutput() {
    if (!transpiledCode) return;
    await navigator.clipboard.writeText(transpiledCode);
    copiedCode = true;
    setTimeout(() => (copiedCode = false), 1600);
  }

  function downloadOutputFile() {
    const meta = TARGET_LANGUAGES.find((t) => t.id === targetLang) ?? TARGET_LANGUAGES[0];
    const blob = new Blob([transpiledCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bayda-${dialectId}.${meta.ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function insertAtCursor(snippet: string) {
    if (!editorEl) {
      code = code.trimEnd() ? `${code.trimEnd()}\n${snippet}` : snippet;
      return;
    }
    const start = editorEl.selectionStart ?? code.length;
    const end = editorEl.selectionEnd ?? code.length;
    code = code.slice(0, start) + snippet + code.slice(end);
    requestAnimationFrame(() => {
      if (!editorEl) return;
      editorEl.focus();
      const pos = start + snippet.length;
      editorEl.setSelectionRange(pos, pos);
    });
  }

  function saveWordToNotebook(word: string, meaning: string) {
    const res = notebook.add({ type: 'word', word, meaning, dialect: dialectId });
    if (res.ok) {
      refreshNotebook();
      onNotify(`تم حفظ "${word}" في دفتري`);
    } else {
      onNotify(res.error);
    }
  }

  function saveCurrentCodeToNotebook() {
    const res = notebook.add({
      type: 'code',
      title: `${activeBundle.nameAr} (${targetLang.toUpperCase()})`,
      body: code.slice(0, 2000),
      dialect: dialectId
    });
    if (res.ok) {
      refreshNotebook();
      sideTab = 'notebook';
      onNotify('تم حفظ الشيفرة في دفتري');
    } else {
      onNotify(res.error);
    }
  }

  function removeNotebookItem(id: string) {
    notebook.remove(id);
    refreshNotebook();
  }

  function startReview() {
    const due = notebook.due();
    if (!due.length) {
      onNotify('لا توجد بطاقات مستحقة للمراجعة اليوم');
      return;
    }
    reviewingEntry = due[0];
    showReviewMeaning = false;
  }

  function answerReview(knew: boolean) {
    if (!reviewingEntry) return;
    notebook.review(reviewingEntry.id, knew);
    refreshNotebook();
    const nextDue = notebook.due();
    reviewingEntry = nextDue.length ? nextDue[0] : null;
    showReviewMeaning = false;
  }

  async function handleDownloadDialect() {
    if (!client || downloadingPack) return;
    downloadingPack = true;
    try {
      const res = await downloadAndInstallDialect(client, dialectId);
      onNotify(res.message);
      if (res.ok) await selectDialect(dialectId);
    } finally {
      downloadingPack = false;
    }
  }

  async function handleDownloadLessons() {
    if (!client || downloadingLessons) return;
    downloadingLessons = true;
    try {
      const res = await downloadAndInstallLessons(client, dialectId);
      onNotify(res.message);
      if (res.ok) {
        hasLessonsInstalled = true;
        await refreshLessons();
      }
    } finally {
      downloadingLessons = false;
    }
  }

  async function refreshLessons() {
    if (!client) return;
    const view = await client.getLessons(mode);
    lessonsView = view;
    if (view.ready.length > 0) {
      const target = view.ready.find((l) => l.id === selectedLessonId) ?? view.ready[0];
      await loadLesson(target.id, view);
    } else {
      selectedLessonId = '';
      lessonExplains = [];
      lessonHints = [];
      lessonCode = '';
    }
  }

  async function loadLesson(id: string, view = lessonsView) {
    const found = view.ready.find((l) => l.id === id);
    if (!found || !client) return;
    selectedLessonId = found.id;
    lessonVerdict = null;
    lessonPreview = '';
    revealedHints = 0;
    arrangedIndices = [];

    const filledExplains = await Promise.all((found.explain || []).map((line) => client!.fillLesson(line)));
    lessonExplains = filledExplains.map((r, idx) => r.text || found.explain[idx]);

    const filledHints = await Promise.all((found.hints || []).map((h) => client!.fillLesson(h)));
    lessonHints = filledHints.map((r, idx) => r.text || found.hints[idx]);

    if (found.kind === 'type' && found.template) {
      const tpl = await client.fillLesson(found.template);
      lessonCode = tpl.text || '';
    } else {
      lessonCode = '';
    }
  }

  async function verifyLesson() {
    if (!client) return;
    const currentLesson = lessonsView.ready.find((l) => l.id === selectedLessonId) ?? lessonsView.ready[0] ?? null;
    let payload = lessonCode;
    if (currentLesson?.kind === 'arrange' && currentLesson.cards) {
      payload = arrangedIndices.map((idx) => currentLesson.cards![idx]).join(' ');
    }
    const verdict = await client.checkLesson(selectedLessonId || 'builtin-0', payload, mode);
    lessonVerdict = verdict;
    if (verdict.status === 'ok' && selectedLessonId && !solvedIds.includes(selectedLessonId)) {
      solvedIds = [...solvedIds, selectedLessonId];
      try {
        localStorage.setItem(SOLVED_KEY, JSON.stringify(solvedIds));
      } catch {
        /* ignore */
      }
    }
  }

  async function previewLessonTarget() {
    if (!client) return;
    const res = await client.previewTarget(lessonCode, targetLang);
    lessonPreview = res.ok ? (res.code || '') : (res.error || 'تعذرت المعاينة');
  }

  onMount(() => {
    try {
      const rawSolved = localStorage.getItem(SOLVED_KEY);
      if (rawSolved) solvedIds = JSON.parse(rawSolved);
    } catch {
      solvedIds = [];
    }

    let hasSharedCode = false;
    try {
      const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
      if (rawHash && rawHash.includes('c=')) {
        const hp = new URLSearchParams(rawHash);
        const hd = hp.get('d');
        const ht = hp.get('t');
        const hm = hp.get('m');
        const hc = hp.get('c');
        if (hd && ALL_DIALECT_VARIANTS.some((v) => v.id === hd)) dialectId = hd;
        if (ht && TARGET_LANGUAGES.some((t) => t.id === ht)) targetLang = ht as TargetLangId;
        if (hm === 'beginner' || hm === 'kid' || hm === 'pro') mode = hm;
        if (hc) {
          code = decodeSharePayload(hc);
          hasSharedCode = true;
        }
      }
    } catch {
      hasSharedCode = false;
    }

    const workerClient = new EngineWorkerClient();
    client = workerClient;

    void (async () => {
      try {
        await restoreStoredPacks(workerClient);
      } catch {
        /* fallback cleanly to built-in samples */
      }
      await selectDialect(dialectId, !hasSharedCode);
    })();

    return () => {
      workerClient.destroy();
      client = null;
    };
  });
</script>

<section id="workspace" class="ws-section" aria-label="مساحة العمل التعليمية">
  <DialectRail
    {dialectId}
    {activeView}
    {locale}
    {dialectSource}
    {keywordCount}
    {hasPackInstalled}
    {hasLessonsInstalled}
    {downloadingPack}
    {downloadingLessons}
    onSelectDialect={(id) => void selectDialect(id)}
    onDownloadDialect={handleDownloadDialect}
    onDownloadLessons={handleDownloadLessons}
  />

  <div class="ws-toolbar">
    <div class="toolbar-group">
      <label class="select-field">
        <span>لغة الهدف</span>
        <select bind:value={targetLang} onchange={() => executeCurrentCode(code, targetLang, [])}>
          {#each TARGET_LANGUAGES as t (t.id)}
            <option value={t.id}>{t.label}</option>
          {/each}
        </select>
      </label>

      <label class="select-field">
        <span>المستوى</span>
        <select bind:value={mode} onchange={() => refreshLessons()}>
          {#each LEARNING_MODES as m (m.id)}
            <option value={m.id}>{locale === 'fr' ? m.labelFr : locale === 'en' ? m.labelEn : m.labelAr}</option>
          {/each}
        </select>
      </label>

      {#if activeView === 'lab'}
        <label class="toggle-field">
          <input type="checkbox" bind:checked={autoRun} />
          <span>تشغيل تلقائي</span>
        </label>
      {/if}
    </div>

    {#if activeView === 'lab'}
      <div class="toolbar-group">
        <button type="button" class="tool-btn" onclick={shareCodeLink}>
          <Share2 size={15} aria-hidden="true" />
          <span>مشاركة رابط</span>
        </button>
        {#if mode !== 'kid'}
          <button type="button" class="tool-btn" onclick={saveCurrentCodeToNotebook}>
          <BookmarkPlus size={15} aria-hidden="true" />
          <span>حفظ في دفتري</span>
        </button>
          <button type="button" class="tool-btn" onclick={() => (showDict = !showDict)}>
            <BookMarked size={15} aria-hidden="true" />
            <span>{showDict ? 'إخفاء المعجم' : 'إظهار المعجم'}</span>
          </button>
        {/if}
        <button type="button" class="run-btn" onclick={() => { collectedInputs = []; executeCurrentCode(code, targetLang, []); }} disabled={running}>
          <Play size={16} aria-hidden="true" />
          <span>{running ? 'جارٍ التشغيل...' : 'تشغيل الكود'}</span>
        </button>
      </div>
    {/if}
  </div>

  {#snippet outputPane()}
    <section class="pane output-pane">
      <div class="pane-head">
        <div class="head-title">
          <Terminal size={15} aria-hidden="true" />
          <h2>شاشة التنفيذ الفعلية</h2>
        </div>
        <span class="lang-tag">{targetLang.toUpperCase()}</span>
      </div>

      <div class="console-box">
        {#if runError}
          <div class="console-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{runError}</span>
          </div>
        {:else if awaitingPrompt !== undefined}
          <form class="prompt-form" onsubmit={submitPromptReply}>
            <p class="prompt-label">البرنامج يطلب إدخالاً: <strong>{awaitingPrompt || 'أدخل قيمة'}</strong></p>
            <div class="prompt-row">
              <input type="text" bind:value={promptReply} placeholder="اكتب القيمة هنا..." />
              <button type="submit" class="run-btn">إرسال</button>
            </div>
          </form>
        {:else if outputs.length > 0}
          <pre class="console-lines code-font" dir="ltr">{outputs.join('\n')}</pre>
        {:else}
          <p class="console-placeholder">ستظهر مخرجات الطباعة والتنفيذ هنا عند تشغيل الشيفرة.</p>
        {/if}
      </div>

      <div class="pane-head sub-head">
        <div class="head-title">
          <Code2 size={15} aria-hidden="true" />
          <h2>الكود المترجَم ({targetLang.toUpperCase()})</h2>
        </div>
        <div class="head-actions">
          <button type="button" class="pane-action" onclick={copyOutput}>
            {#if copiedCode}
              <Check size={14} aria-hidden="true" />
              <span>تم النسخ</span>
            {:else}
              <Copy size={14} aria-hidden="true" />
              <span>نسخ</span>
            {/if}
          </button>
          <button type="button" class="pane-action" onclick={downloadOutputFile}>
            <Download size={14} aria-hidden="true" />
            <span>تحميل</span>
          </button>
        </div>
      </div>

      <pre class="transpiled-code code-font" dir="ltr"><code>{transpiledCode}</code></pre>
    </section>
  {/snippet}

  {#if activeView === 'lab' && mode === 'kid'}
    <div class="kid-lab-grid">
      <KidStudioPanel
        {dialectId}
        dialectName={activeBundle.nameAr}
        {dialectSource}
        {keywords}
        {vocabulary}
        {locale}
        onRunGeneratedCode={(gen) => {
          code = gen;
          collectedInputs = [];
          void executeCurrentCode(gen, targetLang, []);
        }}
      />
      {@render outputPane()}
    </div>
  {:else if activeView === 'lab'}
    <div class="lab-grid" class:with-side={showDict}>
      <section class="pane">
        <div class="pane-head">
          <h2>محرر {activeBundle.nameAr}</h2>
          <button type="button" class="pane-action" onclick={resetEditor}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>إعادة المثال</span>
          </button>
        </div>

        {#if scriptSuggestion}
          <div class="detect-banner" role="status">
            <span>تم رصد كتابة مطابقة لحزمة {scriptSuggestion.nameAr}</span>
            <button type="button" class="pane-action" onclick={() => selectDialect(scriptSuggestion!.id)}>
              التبديل إليها
            </button>
          </div>
        {/if}

        <div class="template-bar">
          <span class="tpl-label">
            <Sparkles size={13} aria-hidden="true" />
            قوالب:
          </span>
          {#each STARTER_TEMPLATES as tpl (tpl.id)}
            <button
              type="button"
              class="tpl-btn"
              class:needs-pack={!hasTemplateConcepts(tpl.requires)}
              onclick={() => applyStarterTemplate(tpl.id)}
            >
              {tpl.label}
            </button>
          {/each}
        </div>

        <div class="symbol-bar" dir="ltr">
          {#each SYMBOLS as sym (sym)}
            <button type="button" class="sym-btn" onclick={() => insertAtCursor(sym)}>{sym}</button>
          {/each}
        </div>

        {#if isTifinaghScript}
          <div class="tifinagh-bar" aria-label="لوحة حروف التيفيناغ">
            {#each TIFINAGH_CHARS as ch (ch)}
              <button type="button" class="sym-btn" onclick={() => insertAtCursor(ch)}>{ch}</button>
            {/each}
          </div>
        {/if}

        <div class="code-box" dir="ltr">
          <div class="line-col" aria-hidden="true">
            {#each lineNumbers as num (num)}
              <span>{num}</span>
            {/each}
          </div>
          <textarea
            bind:this={editorEl}
            class="code-input code-font"
            class:rtl-editor={isArabScript}
            dir={isArabScript ? 'rtl' : 'ltr'}
            spellcheck="false"
            aria-label="محرر الشيفرة بلهجتك"
            bind:value={code}
          ></textarea>
        </div>
      </section>

      {@render outputPane()}

      {#if showDict}
        <DictionaryDrawer
          {keywords}
          {vocabulary}
          {isArabScript}
          {dialectSource}
          {downloadingPack}
          {nbEntries}
          {nbDueCount}
          {reviewingEntry}
          {showReviewMeaning}
          {sideTab}
          onChangeTab={(tab) => {
            if (tab === 'notebook') refreshNotebook();
            sideTab = tab;
          }}
          onInsert={insertAtCursor}
          onSaveWord={saveWordToNotebook}
          onDownloadDialect={handleDownloadDialect}
          onStartReview={startReview}
          onRevealReview={() => (showReviewMeaning = true)}
          onAnswerReview={answerReview}
          onRemoveEntry={removeNotebookItem}
        />
      {/if}
    </div>
  {:else}
    <LearnPanel
      dialectName={activeBundle.nameAr}
      {isArabScript}
      {targetLang}
      {lessonsView}
      {selectedLessonId}
      {lessonCode}
      {lessonExplains}
      {lessonHints}
      {revealedHints}
      {lessonVerdict}
      {lessonPreview}
      {arrangedIndices}
      {solvedIds}
      {downloadingLessons}
      onDownloadLessons={handleDownloadLessons}
      onSelectLesson={(id) => void loadLesson(id)}
      onResetLesson={() => {
        lessonCode = '';
        arrangedIndices = [];
        lessonVerdict = null;
      }}
      onVerifyLesson={verifyLesson}
      onRevealHint={() => {
        if (revealedHints < lessonHints.length) revealedHints += 1;
      }}
      onPreviewTarget={previewLessonTarget}
      onAddArrangeCard={(idx) => (arrangedIndices = [...arrangedIndices, idx])}
      onChangeLessonCode={(next) => (lessonCode = next)}
    />
  {/if}
</section>

<style>
  .ws-section {
    max-width: 1440px;
    margin: 0 auto;
    padding: 14px 20px 36px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .ws-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }

  .toolbar-group {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .select-field {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--text-muted);
  }

  .select-field select {
    height: 36px;
    padding: 0 10px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
    font-size: 0.84rem;
    font-weight: 600;
  }

  .toggle-field {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
  }

  .tool-btn,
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
    white-space: nowrap;
  }

  .run-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 38px;
    padding: 0 16px;
    border: 0;
    border-radius: 8px;
    background: var(--primary);
    color: #ffffff;
    font: inherit;
    font-size: 0.86rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .lab-grid {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
    gap: 14px;
    align-items: stretch;
  }

  .lab-grid.with-side {
    grid-template-columns: 1.15fr 1fr 0.85fr;
  }

  .pane {
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--surface);
    display: flex;
    flex-direction: column;
    min-height: 520px;
    overflow: hidden;
  }

  .pane-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-muted);
  }

  .pane-head.sub-head {
    border-top: 1px solid var(--border);
  }

  .pane-head h2 {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 700;
  }

  .head-title {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .head-actions {
    display: inline-flex;
    gap: 6px;
  }

  .lang-tag {
    font-family: var(--font-code);
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--primary);
  }

  .detect-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    background: var(--primary-soft);
    color: var(--primary);
    font-size: 0.82rem;
    font-weight: 600;
    border-bottom: 1px solid var(--border);
  }

  .symbol-bar,
  .tifinagh-bar {
    display: flex;
    gap: 6px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--border);
    overflow-x: auto;
  }

  .tifinagh-bar {
    flex-wrap: wrap;
    background: var(--bg);
  }

  .sym-btn {
    min-width: 32px;
    height: 30px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-code);
    font-size: 0.88rem;
    cursor: pointer;
  }

  .code-box {
    flex: 1;
    display: flex;
    min-height: 380px;
  }

  .line-col {
    display: flex;
    flex-direction: column;
    padding: 14px 10px;
    background: var(--surface-muted);
    color: var(--text-muted);
    border-right: 1px solid var(--border);
    font-family: var(--font-code);
    font-size: 0.85rem;
    line-height: 1.65;
    user-select: none;
    font-variant-numeric: tabular-nums;
  }

  .code-input {
    flex: 1;
    border: 0;
    outline: none;
    resize: none;
    padding: 14px;
    background: transparent;
    color: var(--text);
    font-size: 0.92rem;
    line-height: 1.65;
    text-align: left;
  }

  .code-input.rtl-editor {
    text-align: right;
    font-family: var(--font-body);
    font-size: 0.98rem;
  }

  .console-box {
    padding: 14px;
    min-height: 140px;
    max-height: 210px;
    overflow-y: auto;
  }

  .console-lines {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.6;
    color: var(--success);
    white-space: pre-wrap;
  }

  .console-placeholder {
    margin: 0;
    font-size: 0.85rem;
    color: var(--text-muted);
  }

  .console-error {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--danger-soft);
    color: var(--danger);
    font-size: 0.86rem;
  }

  .prompt-form {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .prompt-label {
    margin: 0;
    font-size: 0.85rem;
  }

  .prompt-row {
    display: flex;
    gap: 8px;
  }

  .prompt-row input {
    flex: 1;
    height: 38px;
    padding: 0 10px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: var(--text);
    font: inherit;
  }

  .transpiled-code {
    margin: 0;
    padding: 14px;
    flex: 1;
    overflow: auto;
    font-size: 0.88rem;
    line-height: 1.65;
    text-align: left;
    color: var(--text);
  }

  .kid-lab-grid {
    display: grid;
    grid-template-columns: 1.35fr 0.9fr;
    gap: 14px;
    align-items: start;
  }

  .template-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-muted);
    overflow-x: auto;
  }

  .tpl-label {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .tpl-btn {
    height: 28px;
    padding: 0 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .tpl-btn.needs-pack {
    opacity: 0.68;
    border-style: dashed;
  }

  @media (max-width: 1140px) {
    .kid-lab-grid {
      grid-template-columns: 1fr;
    }
    .lab-grid,
    .lab-grid.with-side {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: 760px) {
    .ws-section {
      padding: 10px 12px 24px;
    }
    .lab-grid,
    .lab-grid.with-side {
      grid-template-columns: 1fr;
    }
    .pane {
      min-height: 340px;
    }
  }
</style>
