import type {
  DialectState,
  ExecuteResult,
  LessonResult,
  RunResult
} from '../../../web-lab/engine.js';
import type { Mode, ReadyLesson, LockedLesson } from '../../../../core/lessons.js';

export interface LessonsViewPayload {
  installed: boolean;
  ready: ReadyLesson[];
  locked: LockedLesson[];
}

export class EngineWorkerClient {
  private worker: Worker;
  private seq = 0;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void; timer: number }>();
  private cachedPacks: unknown[] = [];
  private cachedLessons: Array<{ id: string; lessons: unknown }> = [];
  private lastDialectId: string | null = null;

  constructor() {
    this.worker = this.spawn();
  }

  private spawn(): Worker {
    const w = new Worker(new URL('../workers/engine.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (ev: MessageEvent<{ id: number; ok: boolean; error?: string; [k: string]: unknown }>) => {
      const entry = this.pending.get(ev.data.id);
      if (!entry) return;
      clearTimeout(entry.timer);
      this.pending.delete(ev.data.id);
      if (ev.data.ok) entry.resolve(ev.data);
      else entry.reject(new Error(ev.data.error || 'Worker error'));
    };
    w.onerror = (err) => {
      for (const [, entry] of this.pending) {
        clearTimeout(entry.timer);
        entry.reject(new Error(err.message || 'Worker crashed'));
      }
      this.pending.clear();
    };
    return w;
  }

  private call<T>(payload: Record<string, unknown>, timeoutMs = 4500): Promise<T> {
    const id = ++this.seq;
    return new Promise<T>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(id);
        this.worker.terminate();
        this.worker = this.spawn();
        if (this.cachedPacks.length || this.cachedLessons.length) {
          this.worker.postMessage({
            id: ++this.seq,
            type: 'INIT',
            packs: this.cachedPacks,
            lessons: this.cachedLessons
          });
        }
        if (this.lastDialectId) { this.worker.postMessage({ id: ++this.seq, type: 'SET_DIALECT', dialectId: this.lastDialectId }); }
          reject(new Error('انتهت مهلة التنفيذ (تم إيقاف الحلقة تلقائياً لحماية المتصفح).'));
      }, timeoutMs);

      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, timer });
      this.worker.postMessage({ id, ...payload });
    });
  }

  async init(packs: unknown[], lessons: Array<{ id: string; lessons: unknown }>): Promise<void> {
    this.cachedPacks = packs;
    this.cachedLessons = lessons;
    await this.call({ type: 'INIT', packs, lessons });
  }

  setDialect(dialectId: string): Promise<{
    state: DialectState;
    sample: string;
    hasPack: boolean;
    hasLessons: boolean;
  }> {
    this.lastDialectId = dialectId;
    return this.call({ type: 'SET_DIALECT', dialectId });
  }

  async execute(source: string, target: string, inputs: string[] = []): Promise<ExecuteResult> {
    const res = await this.call<{ result: ExecuteResult }>({ type: 'EXECUTE', source, target, inputs });
    return res.result;
  }

  async runOnly(source: string, target: string): Promise<RunResult> {
    const res = await this.call<{ result: RunResult }>({ type: 'RUN_ONLY', source, target });
    return res.result;
  }

  installPack(pack: unknown) {
    this.cachedPacks.push(pack);
    return this.call<{ check: { ok: boolean; error?: string }; state: DialectState }>({
      type: 'INSTALL_PACK',
      pack
    });
  }

  installLessons(dialectId: string, lessons: unknown) {
    this.cachedLessons = this.cachedLessons.filter((l) => !(l.id === dialectId));
    this.cachedLessons.push({ id: dialectId, lessons });
    return this.call<{ check: { ok: boolean; error?: string } }>({
      type: 'INSTALL_LESSONS',
      dialectId,
      lessons
    });
  }

  async getLessons(mode: Mode): Promise<LessonsViewPayload> {
    const res = await this.call<{ view: LessonsViewPayload }>({ type: 'GET_LESSONS', mode });
    return res.view;
  }

  async checkLesson(lessonId: string, source: string, mode: Mode): Promise<LessonResult> {
    const res = await this.call<{ result: LessonResult }>({ type: 'CHECK_LESSON', lessonId, source, mode });
    return res.result;
  }

  async previewTarget(source: string, target: string): Promise<{ ok: boolean; code?: string; error?: string }> {
    const res = await this.call<{ result: { ok: boolean; code?: string; error?: string } }>({
      type: 'PREVIEW_TARGET',
      source,
      target
    });
    return res.result;
  }

  async fillLesson(text: string): Promise<{ text?: string }> {
    const res = await this.call<{ result: { text?: string } }>({ type: 'FILL_LESSON', text });
    return res.result;
  }

  destroy() {
    for (const [, entry] of this.pending) clearTimeout(entry.timer);
    this.pending.clear();
    this.worker.terminate();
  }
}
