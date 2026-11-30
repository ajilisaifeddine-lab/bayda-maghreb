import {
  PackStore,
  LessonStore,
  createIndexedDbBackend,
  createLessonsIndexedDbBackend
} from '../../../web-lab/store.js';
import { downloadDialect, downloadDialectLessons } from '../../../web-lab/downloader.js';
import { Notebook, createNotebookApi, browserStorage, type NotebookApi } from '../../../web-lab/notebook-store.js';
import type { EngineWorkerClient } from './engineWorkerClient';

const DIALECT_ID = /^[a-z0-9][a-z0-9-]*$/i;

export const packStore = new PackStore(createIndexedDbBackend());
export const lessonStore = new LessonStore(createLessonsIndexedDbBackend());

let notebookInstance: NotebookApi | null = null;
export function getNotebook(): NotebookApi {
  if (!notebookInstance) {
    notebookInstance = createNotebookApi(new Notebook(browserStorage()));
  }
  return notebookInstance;
}

export async function restoreStoredPacks(client: EngineWorkerClient): Promise<{
  packIds: string[];
  lessonIds: string[];
}> {
  const [allPacks, allLessons] = await Promise.all([
    packStore.loadAll(),
    lessonStore.loadAll()
  ]);

  await client.init(
    allPacks.map((s) => s.pack),
    allLessons.map((s) => ({ id: s.id, lessons: s.lessons }))
  );

  return {
    packIds: allPacks.map((s) => s.id),
    lessonIds: allLessons.map((s) => s.id)
  };
}

export async function downloadAndInstallDialect(
  client: EngineWorkerClient,
  id: string
): Promise<{ ok: boolean; message: string }> {
  if (!DIALECT_ID.test(id)) {
    return { ok: false, message: 'معرّف اللهجة غير صالح.' };
  }
  const r = await downloadDialect(id);
  if (!r.ok) return { ok: false, message: r.error };

  const saved = await packStore.save(id, r.pack, r.release, r.version);
  if (!saved.ok) return { ok: false, message: saved.error };

  const inst = await client.installPack(r.pack);
  if (!inst.check.ok) return { ok: false, message: inst.check.error || 'تعذّر تفعيل الحزمة.' };

  return {
    ok: true,
    message: saved.persistent
      ? 'تم تنزيل حزمة اللهجة وحفظها للعمل دون إنترنت.'
      : 'تم تنزيل الحزمة لهذه الجلسة فقط.'
  };
}

export async function downloadAndInstallLessons(
  client: EngineWorkerClient,
  id: string
): Promise<{ ok: boolean; message: string }> {
  if (!DIALECT_ID.test(id)) {
    return { ok: false, message: 'معرّف اللهجة غير صالح.' };
  }
  const r = await downloadDialectLessons(id);
  if (!r.ok) return { ok: false, message: r.error };

  const saved = await lessonStore.save(id, r.lessons, r.release, r.version);
  if (!saved.ok) return { ok: false, message: saved.error };

  const inst = await client.installLessons(id, r.lessons);
  if (!inst.check.ok) return { ok: false, message: inst.check.error || 'تعذّر تفعيل حزمة الدروس.' };

  return {
    ok: true,
    message: saved.persistent
      ? 'تم تنزيل حزمة الدروس وحفظها للعمل دون إنترنت.'
      : 'تم تنزيل الدروس لهذه الجلسة فقط.'
  };
}
