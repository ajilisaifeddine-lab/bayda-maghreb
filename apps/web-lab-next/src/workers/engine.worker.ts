import {
  setDialect,
  getDialect,
  hasPack,
  installPack,
  removePack,
  runCode,
  executeCode,
  sampleFor,
  installLessonsPack,
  hasLessonsPack,
  getLessonsView,
  fillLessonCode,
  checkLessonEntry,
  previewTarget
} from '../../../web-lab/engine.js';
import type { Mode } from '../../../../core/lessons.js';

type WorkerRequest =
  | { id: number; type: 'INIT'; packs: unknown[]; lessons: Array<{ id: string; lessons: unknown }> }
  | { id: number; type: 'SET_DIALECT'; dialectId: string }
  | { id: number; type: 'EXECUTE'; source: string; target: string; inputs?: string[] }
  | { id: number; type: 'RUN_ONLY'; source: string; target: string }
  | { id: number; type: 'INSTALL_PACK'; pack: unknown }
  | { id: number; type: 'INSTALL_LESSONS'; dialectId: string; lessons: unknown }
  | { id: number; type: 'GET_LESSONS'; mode: Mode }
  | { id: number; type: 'CHECK_LESSON'; lessonId: string; source: string; mode: Mode }
  | { id: number; type: 'PREVIEW_TARGET'; source: string; target: string }
  | { id: number; type: 'FILL_LESSON'; text: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    switch (msg.type) {
      case 'INIT': {
        for (const p of msg.packs) installPack(p);
        for (const l of msg.lessons) installLessonsPack(l.id, l.lessons);
        self.postMessage({ id: msg.id, ok: true });
        break;
      }
      case 'SET_DIALECT': {
        const state = setDialect(msg.dialectId);
        const sample = sampleFor(msg.dialectId);
        self.postMessage({
          id: msg.id,
          ok: true,
          state,
          sample,
          hasPack: hasPack(msg.dialectId),
          hasLessons: hasLessonsPack(msg.dialectId)
        });
        break;
      }
      case 'EXECUTE': {
        const result = executeCode(msg.source, { target: msg.target, inputs: msg.inputs });
        self.postMessage({ id: msg.id, ok: true, result });
        break;
      }
      case 'RUN_ONLY': {
        const result = runCode(msg.source, msg.target);
        self.postMessage({ id: msg.id, ok: true, result });
        break;
      }
      case 'INSTALL_PACK': {
        const check = installPack(msg.pack);
        self.postMessage({ id: msg.id, ok: true, check, state: getDialect() });
        break;
      }
      case 'INSTALL_LESSONS': {
        const check = installLessonsPack(msg.dialectId, msg.lessons);
        self.postMessage({ id: msg.id, ok: true, check });
        break;
      }
      case 'GET_LESSONS': {
        const view = getLessonsView(msg.mode);
        self.postMessage({ id: msg.id, ok: true, view });
        break;
      }
      case 'CHECK_LESSON': {
        const result = checkLessonEntry(msg.lessonId, msg.source, msg.mode);
        self.postMessage({ id: msg.id, ok: true, result });
        break;
      }
      case 'PREVIEW_TARGET': {
        const result = previewTarget(msg.source, msg.target);
        self.postMessage({ id: msg.id, ok: true, result });
        break;
      }
      case 'FILL_LESSON': {
        const result = fillLessonCode(msg.text);
        self.postMessage({ id: msg.id, ok: true, result });
        break;
      }
    }
  } catch (err) {
    self.postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err)
    });
  }
};
