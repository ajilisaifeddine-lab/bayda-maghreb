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
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import Maximize2 from '@lucide/svelte/icons/maximize-2';
  import Lock from '@lucide/svelte/icons/lock';
  import DialectRail from './DialectRail.svelte';
  import DictionaryDrawer, { type ImportedCard } from './DictionaryDrawer.svelte';
  import TeacherPanel from './TeacherPanel.svelte';
  import LearnPanel from './LearnPanel.svelte';
  import KidStudioPanel from './KidStudioPanel.svelte';
  import { TIFINAGH_CHARS, ALL_DIALECT_VARIANTS, TARGET_LANGUAGES, LEARNING_MODES, findDialectBundle, getBundleLabel, type TargetLangId, type LearningModeId } from '../lib/dialectsMeta';
  import { t, tc, getLangMeta, type UiLocale } from '../lib/i18n';
  import { prefs, recordCodeRun, speakText, playFeedbackTone } from '../lib/preferences.svelte';
  import { explainCompilerError, highlightDialectHtml } from '../lib/dialectScaffolding';
  import { classroom, setAppRole, syncSessionContext, type Session } from '../lib/classroomSession.svelte';
  import { tip } from '../lib/tooltip';
  import { EngineWorkerClient, type LessonsViewPayload } from '../lib/engineWorkerClient';
  import { restoreStoredPacks, downloadAndInstallDialect, downloadAndInstallLessons, getNotebook } from '../lib/baydaBridge';
  import { detectScript } from '../../../../core/detector.js';
  import { createMathGateChallenge } from '../../../web-lab/kid-engine.js';
  import type { NotebookEntry } from '../../../web-lab/notebook.js';
  interface Props { activeView: 'lab' | 'learn'; locale: UiLocale; onNotify: (msg: string) => void; }
  let { activeView, locale, onNotify }: Props = $props();
  const SYMBOLS = ['(', ')', '{', '}', '"', '=', ';'];
  const SOLVED_KEY = 'baydaSolvedLessonsV2';
  const STARTER_TEMPLATES = [{ id: 'greet', label: 'Greet & If', requires: ['print', 'if', 'true'] }, { id: 'loop', label: 'Loop', requires: ['let', 'while', 'print'] }, { id: 'for', label: '1..3', requires: ['for', 'print'] }, { id: 'fn', label: 'Fn', requires: ['function', 'return', 'print'] }] as const;
  let client: EngineWorkerClient | null = null;
  let notebook = getNotebook();
  let editorEl = $state<HTMLTextAreaElement | null>(null);
  let hlEl = $state<HTMLPreElement | null>(null);
  let lastSample = '';
  let dialectId = $state('ma-latn');
  let targetLang = $state<TargetLangId>('js');
  let compareLang = $state<TargetLangId | ''>('');
  let compareCode = $state('');
  let mode = $state<LearningModeId>('beginner');
  let gateChallenge = $state<{ a: number; b: number; answer: number } | null>(null);
  let pendingMode = $state<LearningModeId | null>(null);
  let gateAnswer = $state('');
  let gateWrong = $state(false);
  function onModeSelect(e: Event) {
    const next = (e.currentTarget as HTMLSelectElement).value as LearningModeId;
    if (mode === 'kid' && (next === 'kid') === false && prefs.parentExitGate) {
      (e.currentTarget as HTMLSelectElement).value = 'kid';
      pendingMode = next; gateChallenge = createMathGateChallenge(); gateAnswer = ''; gateWrong = false; return;
    }
    mode = next; void refreshLessons();
  }
  function submitGate(ev: SubmitEvent) {
    ev.preventDefault();
    if (gateChallenge && Number(gateAnswer) === gateChallenge.answer && pendingMode) {
      mode = pendingMode; gateChallenge = null; pendingMode = null; void refreshLessons();
    } else { gateWrong = true; }
  }
  let zenMode = $state(false);
  let showDict = $state(true);
  let splitRatio = $state(1.15);
  function startSplitDrag(ev: PointerEvent) {
    const grid = (ev.currentTarget as HTMLElement).parentElement;
    if (Boolean(grid) === false) return;
    const rect = grid!.getBoundingClientRect();
    const move = (e: PointerEvent) => {
      const raw = (e.clientX - rect.left) / Math.max(200, rect.width);
      const isRtl = document.documentElement.dir === 'rtl';
      const frac = isRtl ? 1 - raw : raw;
      splitRatio = Math.min(1.8, Math.max(0.65, Number((frac * 2.15).toFixed(2))));
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
  let showBeginnerTranslated = $state(false);
  let mobileTab = $state<'editor' | 'output' | 'dict'>('editor');
  let code = $state('goul("Salam")\nila (s7i7) {\n    goul("Marhba")\n}');
  let transpiledCode = $state('');
  let outputs = $state<string[]>([]);
  let runError = $state<string | null>(null);
  let showExtraHint = $state(false);
  let lastRunMs = $state<number | null>(null);
  let awaitingPrompt = $state<string | undefined>(undefined);
  let promptReply = $state('');
  let collectedInputs = $state<string[]>([]);
  let dialectSource = $state<'downloaded' | 'example' | 'none'>('example');
  let installedVariantIds = $state<string[]>([]);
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
  let selectedLessonId = $state(''); let lessonCode = $state(''); let lessonExplains = $state<string[]>([]); let lessonHints = $state<string[]>([]); let revealedHints = $state(0);
  let lessonVerdict = $state<{ status: 'ok' | 'wrong' | 'error'; message: string } | null>(null); let lessonPreview = $state(''); let arrangedIndices = $state<number[]>([]); let solvedIds = $state<string[]>([]);
  let activeBundle = $derived(findDialectBundle(dialectId));
  let isArabScript = $derived(activeBundle.script === 'arab');
  let isTifinaghScript = $derived(activeBundle.script === 'tifinagh');
  let isEditorReadOnly = $derived(classroom.role === 'projector' || (classroom.role === 'student' && classroom.session.lockedEditor));
  let showTranspiledPanel = $derived(classroom.role === 'teacher' || mode === 'pro' || (mode === 'beginner' && showBeginnerTranslated));
  let lineNumbers = $derived(Array.from({ length: Math.max(1, code.split('\n').length) }, (_, i) => i + 1));
  let keywordCount = $derived(Object.keys(keywords).length);
  let guidedError = $derived(runError ? explainCompilerError(runError, code, keywords, locale) : null);
  let highlightedHtml = $derived(highlightDialectHtml(code, keywords));
  let scriptSuggestion = $derived.by(() => {
    const d = detectScript(code);
    if (d === 'arabic' && (activeBundle.script === 'arab') === false) return activeBundle.family.variants.find((v) => v.script === 'arab') ?? null;
    if (d === 'tifinagh' && (activeBundle.script === 'tifinagh') === false) return activeBundle.family.variants.find((v) => v.script === 'tifinagh') ?? null;
    if ((d === 'latin' || d === 'franco') && (activeBundle.script === 'latn') === false) return activeBundle.family.variants.find((v) => v.script === 'latn') ?? null;
    return null;
  });
  let autoRunTimer: number | null = null;
  $effect(() => {
    if (prefs.autoRun === false || Boolean(client) === false || (activeView === 'lab') === false) return;
    const snapshot = code; const lang = targetLang;
    if (autoRunTimer) clearTimeout(autoRunTimer);
    autoRunTimer = window.setTimeout(() => { void executeCurrentCode(snapshot, lang, []); }, 360);
    return () => { if (autoRunTimer) clearTimeout(autoRunTimer); };
  });
  $effect(() => { syncSessionContext(dialectId, mode, code); });
  function refreshNotebook() { nbEntries = notebook.entries(); nbDueCount = notebook.counts().due; }
  let dialectEpoch = 0;
  async function selectDialect(id: string, forceSample = false) {
    const epoch = ++dialectEpoch;
    dialectId = id; if (Boolean(client) === false) return;
    const res = await client!.setDialect(id);
    if ((epoch === dialectEpoch) === false) return;
    dialectSource = res.state.source; keywords = res.state.keywords || {}; vocabulary = res.state.vocabulary || {};
    hasPackInstalled = res.hasPack; hasLessonsInstalled = res.hasLessons;
    if (res.hasPack && installedVariantIds.includes(id) === false) installedVariantIds = [...installedVariantIds, id];
    if (res.sample && (forceSample || code.trim().length === 0 || code === lastSample)) { code = res.sample; lastSample = res.sample; } else if (res.sample) { lastSample = res.sample; }
    collectedInputs = []; await executeCurrentCode(code, targetLang, []);
    if ((epoch === dialectEpoch) === false) return;
    await refreshLessons();
  }
  async function executeCurrentCode(src = code, lang = targetLang, inputs = collectedInputs) {
    if (Boolean(client) === false) return;
    running = true; showExtraHint = false; const t0 = performance.now();
    try {
      const res = await client!.execute(src, lang, inputs);
      lastRunMs = Math.max(1, Math.round(performance.now() - t0));
      if ((res.code === undefined) === false) transpiledCode = res.code;
      outputs = res.outputs || []; awaitingPrompt = res.awaitingPrompt;
      runError = res.ok ? null : res.error || 'Runtime error';
      recordCodeRun(); playFeedbackTone(res.ok ? 'ok' : 'err');
      if (compareLang && (compareLang === lang) === false) { const cr = await client!.previewTarget(src, compareLang); compareCode = cr.ok ? (cr.code || '') : ''; } else { compareCode = ''; }
    } catch (err) { runError = err instanceof Error ? err.message : String(err); playFeedbackTone('err'); } finally { running = false; }
  }
  async function submitPromptReply(ev: SubmitEvent) { ev.preventDefault(); const next = [...collectedInputs, promptReply]; collectedInputs = next; promptReply = ''; await executeCurrentCode(code, targetLang, next); }
  function findKw(c: string): string | null { for (const [w, k] of Object.entries(keywords)) { if (k === c) return w; } return null; }
  function hasTemplateConcepts(reqs: readonly string[]): boolean { return reqs.every((r) => Boolean(findKw(r))); }
  function applyStarterTemplate(tplId: (typeof STARTER_TEMPLATES)[number]['id']) {
    const p = findKw('print'); const i = findKw('if'); const tv = findKw('true'); const l = findKw('let'); const w = findKw('while'); const f = findKw('for'); const fn = findKw('function'); const ret = findKw('return');
    let next = '';
    if (tplId === 'greet' && p && i && tv) next = [p + '("Salam")', i + ' (' + tv + ') {', '    ' + p + '("Bayda Lab")', '}'].join('\n');
    else if (tplId === 'loop' && l && w && p) next = [l + ' n = 1', w + ' (n <= 3) {', '    ' + p + '(n)', '    n = n + 1', '}'].join('\n');
    else if (tplId === 'for' && f && p) next = [f + ' (k : 1..3) {', '    ' + p + '(k)', '}'].join('\n');
    else if (tplId === 'fn' && fn && ret && p) next = [fn + ' calc(a, b) {', '    ' + ret + ' a + b', '}', p + '(calc(4, 5))'].join('\n');
    if (next.length === 0) { onNotify(t(locale, 'packInstall')); return; }
    code = next; collectedInputs = []; void executeCurrentCode(next, targetLang, []);
  }
  function handleEditorKeydown(e: KeyboardEvent) {
    if (isEditorReadOnly) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); collectedInputs = []; void executeCurrentCode(code, targetLang, []); return; }
    if (e.key === 'Tab' && editorEl) {
      e.preventDefault(); const s = editorEl.selectionStart; const end = editorEl.selectionEnd;
      code = code.slice(0, s) + '  ' + code.slice(end);
      requestAnimationFrame(() => editorEl?.setSelectionRange(s + 2, s + 2)); return;
    }
    const pairs: Record<string, string> = { '(': ')', '{': '}', '[': ']', '"': '"' };
    if (prefs.autoBrackets && pairs[e.key] && editorEl) {
      e.preventDefault(); const s = editorEl.selectionStart; const end = editorEl.selectionEnd;
      code = code.slice(0, s) + e.key + pairs[e.key] + code.slice(end);
      requestAnimationFrame(() => editorEl?.setSelectionRange(s + 1, s + 1));
    }
  }
  function syncScroll() { if (hlEl && editorEl) { hlEl.scrollTop = editorEl.scrollTop; hlEl.scrollLeft = editorEl.scrollLeft; } }
  function insertAtCursor(snippet: string) {
    if (isEditorReadOnly) return;
    if (Boolean(editorEl) === false) { code = code.trimEnd() ? code.trimEnd() + '\n' + snippet : snippet; return; }
    const s = editorEl!.selectionStart ?? code.length; const end = editorEl!.selectionEnd ?? code.length;
    code = code.slice(0, s) + snippet + code.slice(end);
    requestAnimationFrame(() => { editorEl?.focus(); editorEl?.setSelectionRange(s + snippet.length, s + snippet.length); });
  }
  async function shareCodeLink() {
    const bytes = new TextEncoder().encode(code); let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
    const c = btoa(bin).split('+').join('-').split('/').join('_').split('=').join('');
    const p = new URLSearchParams({ d: dialectId, t: targetLang, m: mode, c });
    window.location.hash = p.toString();
    try { await navigator.clipboard.writeText(window.location.href); onNotify(t(locale, 'copied')); } catch { onNotify(t(locale, 'share')); }
  }
  function resetEditor() { collectedInputs = []; awaitingPrompt = undefined; void selectDialect(dialectId, true); }
  async function copyOutput() { if (transpiledCode) { await navigator.clipboard.writeText(transpiledCode); copiedCode = true; setTimeout(() => (copiedCode = false), 1500); } }
  function downloadOutputFile() { const meta = TARGET_LANGUAGES.find((tl) => tl.id === targetLang) ?? TARGET_LANGUAGES[0]; const blob = new Blob([transpiledCode], { type: 'text/plain;charset=utf-8' }); const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = 'bayda-' + dialectId + '.' + meta.ext; a.click(); URL.revokeObjectURL(u); }
  function saveWordToNotebook(word: string, meaning: string) { const r = notebook.add({ type: 'word', word, meaning, dialect: dialectId }); if (r.ok) { refreshNotebook(); onNotify(word); } else onNotify(r.error); }
  function saveCurrentCodeToNotebook() { const r = notebook.add({ type: 'code', title: getBundleLabel(activeBundle, locale) + ' (' + targetLang.toUpperCase() + ')', body: code.slice(0, 2000), dialect: dialectId }); if (r.ok) { refreshNotebook(); sideTab = 'notebook'; onNotify(t(locale, 'saveNotebook')); } else onNotify(r.error); }
  function importNotebookEntries(items: ImportedCard[]) { let added = 0; for (const it of items) { if (it.type === 'word' && it.word) { if (notebook.add({ type: 'word', word: it.word, meaning: it.meaning || '', dialect: it.dialect || dialectId }).ok) added += 1; } else if (it.type === 'code' && it.body) { if (notebook.add({ type: 'code', title: it.title || 'Code', body: it.body, dialect: it.dialect || dialectId }).ok) added += 1; } } refreshNotebook(); onNotify('+' + added); }
  async function handleDownloadDialect() { if (Boolean(client) === false || downloadingPack) return; downloadingPack = true; try { const r = await downloadAndInstallDialect(client!, dialectId); onNotify(r.message); if (r.ok) await selectDialect(dialectId); } finally { downloadingPack = false; } }
  async function handleDownloadAllPacks() { if (Boolean(client) === false || downloadingPack) return; downloadingPack = true; let okCount = 0; try { for (const v of ALL_DIALECT_VARIANTS) { if (installedVariantIds.includes(v.id)) continue; const r = await downloadAndInstallDialect(client!, v.id); if (r.ok) { installedVariantIds = [...installedVariantIds, v.id]; okCount += 1; } } onNotify(tc(locale, 'downloadAllPacks') + ': +' + okCount); await selectDialect(dialectId); } finally { downloadingPack = false; } }
  async function handleDownloadLessons() { if (Boolean(client) === false || downloadingLessons) return; downloadingLessons = true; try { const r = await downloadAndInstallLessons(client!, dialectId); onNotify(r.message); if (r.ok) { hasLessonsInstalled = true; await refreshLessons(); } } finally { downloadingLessons = false; } }
  async function refreshLessons() { if (Boolean(client) === false) return; const v = await client!.getLessons(mode); lessonsView = v; if (v.ready.length > 0) await loadLesson((v.ready.find((l) => l.id === selectedLessonId) ?? v.ready[0]).id, v); else { selectedLessonId = ''; lessonExplains = []; lessonHints = []; lessonCode = ''; } }
  async function loadLesson(id: string, v = lessonsView) { const f = v.ready.find((l) => l.id === id); if (Boolean(f) === false || Boolean(client) === false) return; selectedLessonId = f!.id; lessonVerdict = null; lessonPreview = ''; revealedHints = 0; arrangedIndices = []; lessonExplains = await Promise.all((f!.explain || []).map(async (ln, i) => (await client!.fillLesson(ln)).text || f!.explain[i])); lessonHints = await Promise.all((f!.hints || []).map(async (h, i) => (await client!.fillLesson(h)).text || f!.hints[i])); lessonCode = f!.kind === 'type' && f!.template ? (await client!.fillLesson(f!.template)).text || '' : ''; }
  async function verifyLesson() { if (Boolean(client) === false) return; const cur = lessonsView.ready.find((l) => l.id === selectedLessonId) ?? lessonsView.ready[0] ?? null; const payload = cur?.kind === 'arrange' && cur.cards ? arrangedIndices.map((idx) => cur.cards![idx]).join(' ') : lessonCode; const verdict = await client!.checkLesson(selectedLessonId || 'builtin-0', payload, mode); lessonVerdict = verdict; if (verdict.status === 'ok' && selectedLessonId && solvedIds.includes(selectedLessonId) === false) { solvedIds = [...solvedIds, selectedLessonId]; try { localStorage.setItem(SOLVED_KEY, JSON.stringify(solvedIds)); } catch {} } }
  async function applyClassroomSession(s: Session) { if (s.level) mode = s.level; if (s.teacherCode) { classroom.teacherBuffer = s.teacherCode; code = s.teacherCode; } await selectDialect(s.dialectId || dialectId, Boolean(s.teacherCode) === false); if (s.teacherCode) code = s.teacherCode; }
  onMount(() => {
    try { const rawSolved = localStorage.getItem(SOLVED_KEY); if (rawSolved) solvedIds = JSON.parse(rawSolved); } catch { solvedIds = []; }
    const onSetDialect = (e: Event) => { const d = (e as CustomEvent<string>).detail; if (d) void selectDialect(d, true); };
    const onApplyS = (e: Event) => { const s = (e as CustomEvent<Session>).detail; if (s) void applyClassroomSession(s); };
    window.addEventListener('bayda:set-dialect', onSetDialect); window.addEventListener('bayda:apply-session', onApplyS);
    const workerClient = new EngineWorkerClient(); client = workerClient;
    void (async () => { try { const restored = await restoreStoredPacks(workerClient); installedVariantIds = restored.packIds; } catch {} const hasUrlSession = typeof window !== 'undefined' && Boolean(new URLSearchParams(window.location.search).get('session')); if (hasUrlSession) {   await applyClassroomSession(classroom.session); } else if (typeof window !== 'undefined' && window.location.hash.length > 1) {   const hp = new URLSearchParams(window.location.hash.slice(1));   const hd = hp.get('d'); const ht = hp.get('t') as TargetLangId | null; const hm = hp.get('m') as LearningModeId | null; const hc = hp.get('c');   if (hm && LEARNING_MODES.some((x) => x.id === hm)) mode = hm;   if (ht && TARGET_LANGUAGES.some((x) => x.id === ht)) targetLang = ht;   let sharedSrc = '';   if (hc) { try { const b64 = hc.replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); sharedSrc = new TextDecoder().decode(u8); } catch {} }   if (sharedSrc) { code = sharedSrc; await selectDialect(hd || dialectId, false); code = sharedSrc; await executeCurrentCode(sharedSrc, targetLang, []); }   else { await selectDialect(hd || dialectId, true); } } else {   await selectDialect(dialectId, true); } })();
    return () => { window.removeEventListener('bayda:set-dialect', onSetDialect); window.removeEventListener('bayda:apply-session', onApplyS); workerClient.destroy(); client = null; };
  });
</script>
<section id="workspace" class="ws-section" class:zen-active={zenMode} aria-label={t(locale, 'editorTitle')}>
  {#if (classroom.role === 'projector') === false && zenMode === false}
    <DialectRail {dialectId} {activeView} {locale} {dialectSource} {keywordCount} {hasPackInstalled} {hasLessonsInstalled} {downloadingPack} {downloadingLessons} {installedVariantIds} onDownloadAllPacks={handleDownloadAllPacks} onSelectDialect={(id) => void selectDialect(id)} onDownloadDialect={handleDownloadDialect} onDownloadLessons={handleDownloadLessons} />
  {/if}
  {#if classroom.role === 'teacher' && activeView === 'lab'}
    <TeacherPanel {locale} {onNotify} currentCode={code} onApplySession={(s) => void applyClassroomSession(s)} onSwitchPersona={(buf) => { code = buf; void executeCurrentCode(buf, targetLang, []); }} />
  {/if}
  {#if (classroom.role === 'projector') === false}
    <div class="ws-toolbar">
      <div class="toolbar-group">
        {#if mode === 'pro' || classroom.role === 'teacher'}
          <label class="select-field"><span>{t(locale, 'targetLabel')}</span><select data-testid="target-lang-select" bind:value={targetLang} onchange={() => executeCurrentCode(code, targetLang, [])}>{#each TARGET_LANGUAGES as tl (tl.id)}<option value={tl.id}>{tl.label}</option>{/each}</select></label>
          <label class="select-field"><span>{t(locale, 'compareLabel')}</span><select bind:value={compareLang} onchange={() => executeCurrentCode(code, targetLang, [])}><option value="">{t(locale, 'compareOff')}</option>{#each TARGET_LANGUAGES as tl (tl.id)}<option value={tl.id}>{tl.label}</option>{/each}</select></label>
        {/if}
        <label class="select-field"><span>{t(locale, 'modeLabel')}</span><select data-testid="mode-select" value={mode} onchange={onModeSelect}>{#each LEARNING_MODES as m (m.id)}<option value={m.id}>{locale === 'fr' ? m.labelFr : locale === 'en' ? m.labelEn : m.labelAr}</option>{/each}</select></label>
        {#if activeView === 'lab' && mode === 'beginner' && classroom.role === 'student'}
          <button type="button" class="tool-btn" onclick={() => (showBeginnerTranslated = showBeginnerTranslated === false)}>{showBeginnerTranslated ? tc(locale, 'hideTranslated') : tc(locale, 'showTranslated')}</button>
        {/if}
      </div>
      {#if activeView === 'lab'}
        <div class="toolbar-group">
          {#if (mode === 'kid') === false}<button type="button" class="tool-btn" onclick={() => (showDict = showDict === false)}><BookMarked size={15} /><span>{showDict ? t(locale, 'hideDict') : t(locale, 'showDict')}</span></button><button type="button" class="tool-btn" onclick={saveCurrentCodeToNotebook} use:tip={t(locale, 'saveNotebook')}><BookmarkPlus size={15} /></button>{/if}
          <button type="button" class="tool-btn" onclick={shareCodeLink} use:tip={t(locale, 'share')}><Share2 size={15} /></button>
          <button type="button" class="tool-btn" onclick={() => (zenMode = zenMode === false)}>{zenMode ? t(locale, 'zenExit') : t(locale, 'zenEnter')}</button>
          <button type="button" data-testid="run-code-btn" class="run-btn" onclick={() => { collectedInputs = []; executeCurrentCode(code, targetLang, []); }} disabled={running} use:tip={{ text: t(locale, 'run'), shortcut: 'Ctrl+Enter' }}><Play size={16} /><span>{running ? t(locale, 'running') : t(locale, 'run')}</span></button>
        </div>
      {/if}
    </div>
  {/if}
  {#if activeView === 'lab' && (mode === 'kid') === false && (classroom.role === 'projector') === false}
    <div class="mobile-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={mobileTab === 'editor'} class:active={mobileTab === 'editor'} onclick={() => (mobileTab = 'editor')}>{t(locale, 'editorTitle')}</button>
      <button type="button" role="tab" aria-selected={mobileTab === 'output'} class:active={mobileTab === 'output'} onclick={() => (mobileTab = 'output')}>{t(locale, 'outputTitle')}</button>
      <button type="button" role="tab" aria-selected={mobileTab === 'dict'} class:active={mobileTab === 'dict'} onclick={() => (mobileTab = 'dict')}>{t(locale, 'tabDict')}</button>
    </div>
  {/if}
  {#snippet outputPane()}
    <section class="pane output-pane" class:mob-hide={(mobileTab === 'output') === false}>
      <div class="pane-head"><div class="head-title"><Terminal size={15} /><h2>{t(locale, 'outputTitle')}</h2></div><div class="head-actions">{#if lastRunMs}<span class="ms-badge">{lastRunMs} ms</span>{/if}<button type="button" class="pane-action" onclick={() => speakText(outputs.join('. '), getLangMeta(locale).speechLang)} use:tip={t(locale, 'speakOut')}><Volume2 size={14} /></button><button type="button" class="pane-action" onclick={() => { outputs = []; runError = null; }} use:tip={t(locale, 'clearOut')}><Trash2 size={14} /></button>{#if classroom.role === 'teacher'}<button type="button" class="pane-action" onclick={() => { setAppRole('projector'); }} use:tip={tc(locale, 'roleProjector')}><Maximize2 size={14} /></button>{/if}</div></div>
      <div class="console-box" class:console-high-contrast={classroom.role === 'teacher' || classroom.role === 'projector'}>
        {#if guidedError}
          <div class="console-error" role="alert">
            <div class="err-top"><AlertCircle size={16} /><strong>{guidedError.title}</strong></div>
            <p class="err-clue">{guidedError.socraticClue}</p>
            {#if showExtraHint}<p class="err-clue sub">{guidedError.extraHint}</p>{/if}
            <div class="err-actions"><button type="button" class="pane-action" onclick={() => (showExtraHint = true)}>{t(locale, 'errHintBtn')}</button>{#if guidedError.patchedCode && isEditorReadOnly === false}<button type="button" class="run-btn" onclick={() => { code = guidedError.patchedCode!; runError = null; executeCurrentCode(code, targetLang, []); }}>{guidedError.suggestedFixLabel || t(locale, 'errFixBtn')}</button>{/if}</div>
          </div>
        {:else if (awaitingPrompt === undefined) === false}
          <form class="prompt-form" onsubmit={submitPromptReply}><p>{awaitingPrompt || '...'}</p><div class="prompt-row"><input type="text" bind:value={promptReply} /><button type="submit" class="run-btn">OK</button></div></form>
        {:else if outputs.length > 0}
          <pre class="console-lines code-font" class:projector-output-text={classroom.role === 'projector'} dir="ltr">{outputs.join('\n')}</pre>
        {:else}<p class="console-placeholder">...</p>{/if}
      </div>
      {#if showTranspiledPanel && (classroom.role === 'projector') === false}
        <div class="pane-head sub-head"><div class="head-title"><Code2 size={15} /><h2>{t(locale, 'transpiledTitle')} ({targetLang.toUpperCase()})</h2></div><div class="head-actions"><button type="button" class="pane-action" onclick={copyOutput}>{#if copiedCode}<Check size={14} /><span>{t(locale, 'copied')}</span>{:else}<Copy size={14} /><span>{t(locale, 'copy')}</span>{/if}</button><button type="button" class="pane-action" onclick={downloadOutputFile}><Download size={14} /></button></div></div>
        <div class="dual-wrap" class:dual-active={Boolean(compareCode)}><pre class="transpiled-code code-font" dir="ltr"><code>{transpiledCode}</code></pre>{#if compareCode}<pre class="transpiled-code code-font compare-col" dir="ltr"><code>{compareCode}</code></pre>{/if}</div>
      {/if}
    </section>
  {/snippet}
  {#if activeView === 'lab' && mode === 'kid' && (classroom.role === 'projector') === false}
    <div class="kid-lab-grid"><KidStudioPanel {dialectId} dialectName={getBundleLabel(activeBundle, locale)} {dialectSource} {keywords} {vocabulary} {locale} onRunGeneratedCode={(gen) => { code = gen; collectedInputs = []; void executeCurrentCode(gen, targetLang, []); }} />{@render outputPane()}</div>
  {:else if activeView === 'lab'}
    <div class="lab-grid" style={classroom.role === 'student' ? `--split-ed:${splitRatio}fr` : undefined} class:teacher-split={classroom.role === 'teacher'} class:projector-split={classroom.role === 'projector'} class:with-side={showDict && classroom.role === 'student' && zenMode === false}>
      <section class="pane" class:mob-hide={(mobileTab === 'editor') === false}>
        <div class="pane-head"><h2>{t(locale, 'editorTitle')} — {getBundleLabel(activeBundle, locale)}</h2><div class="head-actions">{#if isEditorReadOnly === false}<button type="button" class="pane-action" onclick={() => (code = '')} use:tip={t(locale, 'clearOut')}><Trash2 size={14} /></button><button type="button" class="pane-action" onclick={resetEditor}><RotateCcw size={14} /><span>{t(locale, 'reset')}</span></button>{/if}</div></div>
        {#if classroom.role === 'student' && classroom.session.lockedEditor}<div class="detect-banner" role="status"><Lock size={14} /><span>{tc(locale, 'editorLockedBanner')}</span></div>{/if}
        {#if scriptSuggestion && isEditorReadOnly === false}<div class="detect-banner" role="status"><span>{getBundleLabel(scriptSuggestion, locale)}</span><button type="button" class="pane-action" onclick={() => selectDialect(scriptSuggestion.id)}>{locale === 'ar' ? 'تبديل الحرف' : locale === 'fr' ? 'Changer' : 'Switch'}</button></div>{/if}
        {#if (classroom.role === 'projector') === false}
          <div class="template-bar"><span class="tpl-label"><Sparkles size={13} /></span>{#each STARTER_TEMPLATES as tpl (tpl.id)}<button type="button" class="tpl-btn" class:needs-pack={hasTemplateConcepts(tpl.requires) === false} onclick={() => { applyStarterTemplate(tpl.id); }}>{tpl.label}</button>{/each}</div>
          <div class="symbol-bar" dir="ltr">{#each SYMBOLS as sym (sym)}<button type="button" class="sym-btn" onclick={() => { insertAtCursor(sym); }}>{sym}</button>{/each}</div>
          {#if isTifinaghScript}<div class="tifinagh-bar">{#each TIFINAGH_CHARS as ch (ch)}<button type="button" class="sym-btn" onclick={() => { insertAtCursor(ch); }}>{ch}</button>{/each}</div>{/if}
        {/if}
        <div class="code-box" dir="ltr">
          {#if prefs.lineNumbers}<div class="line-col" aria-hidden="true">{#each lineNumbers as num (num)}<span>{num}</span>{/each}</div>{/if}
          <div class="editor-stack" class:rtl-hl={isArabScript}>
            {#if (classroom.role === 'projector') === false && prefs.dyslexicFont === false}<pre bind:this={hlEl} class="code-hl code-font" class:wrap-on={prefs.wordWrap} class:rtl-editor={isArabScript} dir={isArabScript ? 'rtl' : 'ltr'} aria-hidden="true">{@html highlightedHtml + '\n'}</pre>{/if}
            <textarea bind:this={editorEl} readonly={isEditorReadOnly} class="code-input code-font" class:with-hl={(classroom.role === 'projector') === false && prefs.dyslexicFont === false} class:projector-code-text={classroom.role === 'projector'} class:wrap-on={prefs.wordWrap} class:rtl-editor={isArabScript} dir={isArabScript ? 'rtl' : 'ltr'} spellcheck="false" aria-label={t(locale, 'editorTitle')} bind:value={code} onkeydown={handleEditorKeydown} onscroll={syncScroll}></textarea>
          </div>
        </div>
      </section>
      {#if classroom.role === 'student'}<div class="split-handle" role="separator" aria-orientation="vertical" onpointerdown={startSplitDrag}></div>{/if}
      {@render outputPane()}
      {#if showDict && classroom.role === 'student' && zenMode === false}
        <div class="side-wrap" class:mob-hide={(mobileTab === 'dict') === false}>
          <DictionaryDrawer {dialectId} {keywords} {vocabulary} {isArabScript} {dialectSource} {downloadingPack} {nbEntries} {nbDueCount} {reviewingEntry} {showReviewMeaning} {sideTab} {locale} onChangeTab={(tb) => { if (tb === 'notebook') refreshNotebook(); sideTab = tb; }} onInsert={insertAtCursor} onSaveWord={saveWordToNotebook} onDownloadDialect={handleDownloadDialect} onStartReview={() => { const d = notebook.due(); if (d.length) { reviewingEntry = d[0]; showReviewMeaning = false; } }} onRevealReview={() => (showReviewMeaning = true)} onAnswerReview={(knew) => { if (reviewingEntry) { notebook.review(reviewingEntry.id, knew); refreshNotebook(); const nd = notebook.due(); reviewingEntry = nd.length ? nd[0] : null; showReviewMeaning = false; } }} onRemoveEntry={(id) => { notebook.remove(id); refreshNotebook(); }} onImportEntries={importNotebookEntries} />
        </div>
      {/if}
    </div>
    {#if classroom.role === 'teacher'}<div class="teacher-status-foot"><span>{tc(locale, 'statusMode')}: {tc(locale, 'roleTeacher')}</span><span>{tc(locale, 'statusStep')}: {classroom.session.currentStepIndex}/{classroom.session.totalSteps}</span><span>{tc(locale, 'offlineSession')}</span></div>{/if}
  {:else}
    <LearnPanel dialectName={getBundleLabel(activeBundle, locale)} {isArabScript} {targetLang} {lessonsView} {selectedLessonId} {lessonCode} {lessonExplains} {lessonHints} {revealedHints} {lessonVerdict} {lessonPreview} {arrangedIndices} {solvedIds} {downloadingLessons} onDownloadLessons={handleDownloadLessons} onSelectLesson={(id) => void loadLesson(id)} onResetLesson={() => { lessonCode = ''; arrangedIndices = []; lessonVerdict = null; }} onVerifyLesson={verifyLesson} onRevealHint={() => { if (revealedHints < lessonHints.length) revealedHints += 1; }} onPreviewTarget={async () => { if (client) { const r = await client.previewTarget(lessonCode, targetLang); lessonPreview = r.ok ? (r.code || '') : (r.error || ''); } }} onAddArrangeCard={(idx) => (arrangedIndices = [...arrangedIndices, idx])} onChangeLessonCode={(next) => (lessonCode = next)} />
  {/if}
  {#if gateChallenge}
    <div class="gate-backdrop" role="dialog" aria-modal="true">
      <form class="gate-card" onsubmit={submitGate}>
        <h3>{t(locale, 'kidGateTitle')}</h3>
        <p>{t(locale, 'kidGatePrompt')} <strong>{gateChallenge.a} + {gateChallenge.b} = ?</strong></p>
        <input type="number" bind:value={gateAnswer} required />
        {#if gateWrong}<p class="gate-err">{t(locale, 'kidGateWrong')}</p>{/if}
        <div class="err-actions"><button type="submit" class="run-btn">OK</button><button type="button" class="pane-action" onclick={() => { gateChallenge = null; pendingMode = null; }}>X</button></div>
      </form>
    </div>
  {/if}
</section>
<style>
  .gate-backdrop { position: fixed; inset: 0; z-index: 110; background: rgba(2,6,23,0.6); display: flex; align-items: center; justify-content: center; }
  .gate-card { width: min(360px, 90vw); padding: 18px; border-radius: 14px; border: 1px solid var(--border); background: var(--surface); display: flex; flex-direction: column; gap: 10px; }
  .gate-card input { height: 40px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; }
  .gate-err { margin: 0; color: var(--danger); font-size: 0.84rem; font-weight: 600; }
  .ws-section { max-width: 1440px; margin: 0 auto; padding: 12px 16px 32px; display: flex; flex-direction: column; gap: 10px; }
  .ws-section.zen-active { max-width: 100%; padding: 12px 24px; }
  .ws-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
  .toolbar-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .select-field { display: inline-flex; align-items: center; gap: 6px; font-size: 0.82rem; font-weight: 600; color: var(--text-muted); }
  .select-field select { height: 36px; padding: 0 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.82rem; font-weight: 600; }
  .tool-btn, .pane-action { display: inline-flex; align-items: center; gap: 5px; height: 34px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .run-btn { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 15px; border: 0; border-radius: 8px; background: var(--primary); color: rgb(255,255,255); font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
  .lab-grid { display: grid; grid-template-columns: var(--split-ed, 1.15fr) 1fr; gap: 14px; align-items: stretch; position: relative; }
  .lab-grid.with-side { grid-template-columns: var(--split-ed, 1.15fr) 8px 1fr 0.85fr; gap: 8px; }
  .lab-grid:not(.with-side):not(.teacher-split):not(.projector-split) { grid-template-columns: var(--split-ed, 1.15fr) 8px 1fr; gap: 8px; }
  .split-handle { width: 8px; cursor: col-resize; border-radius: 99px; background: transparent; transition: background 140ms; }
  .split-handle:hover { background: color-mix(in srgb, var(--primary) 35%, transparent); }
  .lab-grid.teacher-split, .lab-grid.projector-split { grid-template-columns: 1fr 1fr; }
  .pane { border: 1px solid var(--border); border-radius: 12px; background: var(--surface); display: flex; flex-direction: column; min-height: 500px; overflow: hidden; }
  .pane-head { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; border-bottom: 1px solid var(--border); background: var(--surface-muted); gap: 8px; }
  .pane-head.sub-head { border-top: 1px solid var(--border); }
  .pane-head h2 { margin: 0; font-size: 0.88rem; font-weight: 700; }
  .head-title, .head-actions { display: inline-flex; align-items: center; gap: 6px; }
  .ms-badge { font-family: var(--font-code); font-size: 0.72rem; color: var(--text-muted); }
  .detect-banner { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; background: var(--primary-soft); color: var(--primary); font-size: 0.82rem; font-weight: 600; border-bottom: 1px solid var(--border); }
  .template-bar, .symbol-bar, .tifinagh-bar { display: flex; align-items: center; gap: 6px; padding: 7px 10px; border-bottom: 1px solid var(--border); overflow-x: auto; }
  .tpl-btn { height: 28px; padding: 0 9px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); font: inherit; font-size: 0.76rem; font-weight: 600; cursor: pointer; white-space: nowrap; }
  .tpl-btn.needs-pack { opacity: 0.65; border-style: dashed; }
  .sym-btn { min-width: 30px; height: 28px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--text); font-family: var(--font-code); cursor: pointer; }
  .code-box { flex: 1; display: flex; min-height: 360px; position: relative; }
  .line-col { display: flex; flex-direction: column; padding: 14px 8px; background: var(--surface-muted); color: var(--text-muted); border-right: 1px solid var(--border); font-family: var(--font-code); font-size: var(--editor-font-size); line-height: 1.65; user-select: none; font-variant-numeric: tabular-nums; }
  .editor-stack { position: relative; flex: 1; min-width: 0; overflow: hidden; }
  .code-hl, .code-input { margin: 0; padding: 14px; font-family: var(--font-code); font-size: var(--editor-font-size); line-height: 1.65; tab-size: 2; letter-spacing: 0; white-space: pre; width: 100%; height: 100%; box-sizing: border-box; }
  .code-hl.wrap-on, .code-input.wrap-on { white-space: pre-wrap; overflow-wrap: anywhere; }
  .code-hl { position: absolute; inset: 0; pointer-events: none; overflow: hidden; color: var(--text); }
  .rtl-hl :global(.tok-kw) { font-weight: 400; }
  .code-input { position: relative; z-index: 2; border: 0; outline: none; resize: none; background: transparent; color: var(--text); caret-color: var(--text); text-align: left; overflow: auto; }
  .code-input.with-hl { color: transparent; -webkit-text-fill-color: transparent; }
  .code-input.rtl-editor, .code-hl.rtl-editor { text-align: right; font-family: var(--font-body); }
  .console-box { padding: 14px; min-height: 150px; flex: 1; overflow-y: auto; }
  .console-lines { margin: 0; font-size: 0.94rem; line-height: 1.6; color: inherit; white-space: pre-wrap; }
  .console-error { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: 8px; background: var(--danger-soft); color: var(--danger); font-size: 0.85rem; }
  .err-top, .err-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .err-clue { margin: 0; color: var(--text); font-size: 0.83rem; }
  .prompt-row { display: flex; gap: 8px; } .prompt-row input { flex: 1; height: 36px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); }
  .dual-wrap { display: grid; grid-template-columns: 1fr; max-height: 240px; overflow: auto; }
  .dual-wrap.dual-active { grid-template-columns: 1fr 1fr; }
  .compare-col { border-inline-start: 1px solid var(--border); }
  .transpiled-code { margin: 0; padding: 12px; font-size: 0.84rem; line-height: 1.55; }
  .kid-lab-grid { display: grid; grid-template-columns: 1.3fr 0.9fr; gap: 14px; align-items: start; }
  .teacher-status-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 8px 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); font-size: 0.8rem; font-weight: 600; color: var(--text-muted); }
  .mobile-tabs { display: none; }
  @media (max-width: 1120px) { .split-handle { display: none; } .kid-lab-grid, .lab-grid, .lab-grid.with-side, .lab-grid:not(.with-side):not(.teacher-split):not(.projector-split) { grid-template-columns: 1fr 1fr; } .side-wrap { grid-column: 1 / -1; } }
  @media (max-width: 767px) {
    .mobile-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .mobile-tabs button { min-height: 44px; cursor: pointer; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text-muted); font: inherit; font-size: 0.8rem; font-weight: 700; }
    .mobile-tabs button.active { background: var(--primary-soft); color: var(--primary); border-color: var(--primary); }
    .split-handle { display: none; } .lab-grid, .lab-grid.with-side, .lab-grid.teacher-split, .lab-grid.projector-split, .lab-grid:not(.with-side):not(.teacher-split):not(.projector-split), .kid-lab-grid, .dual-wrap.dual-active { grid-template-columns: 1fr; }
    .mob-hide { display: none; }
  }
</style>
