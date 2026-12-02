export type ThemeMode = 'light' | 'dark' | 'auto';

export interface DesktopPrefs {
  themeMode: ThemeMode;
  fontSize: number;
  lineNumbers: boolean;
  wordWrap: boolean;
  autoBrackets: boolean;
  autoRun: boolean;
  ttsEnabled: boolean;
  ttsRate: number;
  soundFx: boolean;
  highContrast: boolean;
  dyslexicFont: boolean;
  colorBlind: boolean;
  reduceMotion: boolean;
  parentExitGate: boolean;
  editorWidthPct: number;
}

export interface LocalStats {
  totalRuns: number;
  todayDate: string;
  todayRuns: number;
  lastRunAt: string;
}

const PREFS_KEY = 'bayda_desktop_prefs_v1';
const STATS_KEY = 'bayda_desktop_stats_v1';

const DEFAULT_PREFS: DesktopPrefs = {
  themeMode: 'auto',
  fontSize: 15,
  lineNumbers: true,
  wordWrap: false,
  autoBrackets: true,
  autoRun: false,
  ttsEnabled: true,
  ttsRate: 1,
  soundFx: true,
  highContrast: false,
  dyslexicFont: false,
  colorBlind: false,
  reduceMotion: false,
  parentExitGate: true,
  editorWidthPct: 50
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadPrefs(): DesktopPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw === null) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<DesktopPrefs>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      fontSize: Math.min(20, Math.max(13, Number(parsed.fontSize ?? 15))),
      editorWidthPct: Math.min(68, Math.max(32, Number(parsed.editorWidthPct ?? 50)))
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function loadStats(): LocalStats {
  const today = todayIso();
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw === null) return { totalRuns: 0, todayDate: today, todayRuns: 0, lastRunAt: '' };
    const s = JSON.parse(raw) as Partial<LocalStats>;
    return {
      totalRuns: Number(s.totalRuns ?? 0),
      todayDate: today,
      todayRuns: s.todayDate === today ? Number(s.todayRuns ?? 0) : 0,
      lastRunAt: String(s.lastRunAt ?? '')
    };
  } catch {
    return { totalRuns: 0, todayDate: today, todayRuns: 0, lastRunAt: '' };
  }
}

export const prefs = $state<DesktopPrefs>(loadPrefs());
export const localStats = $state<LocalStats>(loadStats());

export function savePrefs(): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

export function resetPrefs(): void {
  Object.assign(prefs, DEFAULT_PREFS);
  savePrefs();
}

export function recordCodeRun(): void {
  const today = todayIso();
  localStats.totalRuns += 1;
  localStats.todayRuns = localStats.todayDate === today ? localStats.todayRuns + 1 : 1;
  localStats.todayDate = today;
  localStats.lastRunAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(localStats));
  } catch {
    /* ignore */
  }
}

export function resolveIsDark(mode: ThemeMode, systemPrefersDark: boolean): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return systemPrefersDark;
}

export function applyDomPreferences(isDark: boolean): void {
  const doc = document.documentElement;
  doc.classList.toggle('dark', isDark);
  doc.dataset.contrast = prefs.highContrast ? 'on' : 'off';
  doc.dataset.dyslexic = prefs.dyslexicFont ? 'on' : 'off';
  doc.dataset.colorblind = prefs.colorBlind ? 'on' : 'off';
  doc.dataset.reduceMotion = prefs.reduceMotion ? 'on' : 'off';
  doc.style.setProperty('--editor-font-size', prefs.fontSize + 'px');
}

export function speakText(text: string, speechLang: string, slow = false): { ok: boolean; error?: string } {
  const clean = text.trim();
  if (clean.length === 0) return { ok: false, error: 'empty' };
  if (prefs.ttsEnabled === false) return { ok: false, error: 'disabled' };
  if (typeof window === 'undefined' || 'speechSynthesis' in window === false) {
    return { ok: false, error: 'unsupported' };
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = speechLang;
    utter.rate = slow ? 0.6 : prefs.ttsRate;
    window.speechSynthesis.speak(utter);
    return { ok: true };
  } catch {
    return { ok: false, error: 'failed' };
  }
}

let audioCtx: AudioContext | null = null;
export function playFeedbackTone(kind: 'ok' | 'err' | 'tap'): void {
  if (prefs.soundFx === false || typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Boolean(Ctx) === false) return;
    if (audioCtx === null) audioCtx = new Ctx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;
    osc.type = kind === 'err' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(kind === 'ok' ? 660 : kind === 'err' ? 220 : 480, now);
    if (kind === 'ok') osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    /* ignore audio context restrictions */
  }
}
