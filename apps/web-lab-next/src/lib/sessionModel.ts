export type AppRole = 'student' | 'teacher' | 'projector';
export type TeacherPersona = 'presenting' | 'practicing';
export type SessionDialect = 'maghribia' | 'dzairia' | 'tunisia' | 'libya' | 'hassaniya' | 'kabylie' | 'tachelhit';
export type SessionScript = 'latn' | 'arab' | 'tifinagh';
export type SessionLevel = 'kid' | 'beginner' | 'pro';
export type TargetLanguageId = 'javascript' | 'python' | 'cpp' | 'java' | 'php' | 'algorithms';
export type LearnerStatus = 'working' | 'waiting' | 'error' | 'done' | 'needs_help';

export interface Session {
  baydaSession: 1;
  id: string;
  teacherName: string;
  className: string;
  lessonTitle: string;
  lessonPrompt: string;
  dialectId: string;
  dialect: SessionDialect;
  script: SessionScript;
  level: SessionLevel;
  targetLanguage: TargetLanguageId;
  status: 'live' | 'paused' | 'ended';
  currentStepIndex: number;
  totalSteps: number;
  lockedEditor: boolean;
  showDictionary: boolean;
  showTemplates: boolean;
  showTranslatedCode: boolean;
  teacherCode: string;
  teacherNotes: string;
  updatedAt: string;
}

export interface LearnerState {
  learnerId: string;
  displayName: string;
  status: LearnerStatus;
  attempts: number;
  lastOutput: string;
  lastError: string;
  codeSnapshot: string;
  updatedAt: string;
}

export interface TeacherControls {
  lockedEditor: boolean;
  showDictionary: boolean;
  showTemplates: boolean;
  showTranslatedCode: boolean;
  showTeacherNotes: boolean;
}

export type SessionEventType =
  | 'role_changed'
  | 'editor_locked'
  | 'editor_unlocked'
  | 'step_changed'
  | 'session_exported'
  | 'session_imported';

export interface SessionEvent {
  id: string;
  type: SessionEventType;
  actor: AppRole;
  timestamp: string;
  detail: string;
}

const DIALECT_MAP: Record<string, SessionDialect> = {
  ma: 'maghribia',
  dz: 'dzairia',
  tn: 'tunisia',
  ly: 'libya',
  mr: 'hassaniya',
  kab: 'kabylie',
  shi: 'tachelhit',
};

export function mapVariantToSessionMeta(variantId: string): { dialect: SessionDialect; script: SessionScript } {
  const parts = String(variantId || 'ma-latn').split('-').join('_').split('_');
  const prefix = parts[0] || 'ma';
  const rawScript = parts[1] || 'latn';
  const dialect: SessionDialect = DIALECT_MAP[prefix] || 'maghribia';
  const script: SessionScript = rawScript === 'arab' ? 'arab' : (rawScript === 'tfng' || rawScript === 'tifinagh') ? 'tifinagh' : 'latn';
  return { dialect, script };
}

export function createDefaultSession(overrides: Partial<Session> = {}): Session {
  const dialectId = overrides.dialectId || 'ma-latn';
  const meta = mapVariantToSessionMeta(dialectId);
  return {
    baydaSession: 1,
    id: overrides.id || 'session-' + Date.now().toString(36),
    teacherName: typeof overrides.teacherName === 'string' ? overrides.teacherName : '',
    className: typeof overrides.className === 'string' ? overrides.className : '',
    lessonTitle: typeof overrides.lessonTitle === 'string' ? overrides.lessonTitle : '',
    lessonPrompt: typeof overrides.lessonPrompt === 'string' ? overrides.lessonPrompt : '',
    dialectId,
    dialect: overrides.dialect || meta.dialect,
    script: overrides.script || meta.script,
    level: overrides.level || 'beginner',
    targetLanguage: overrides.targetLanguage || 'javascript',
    status: overrides.status || 'live',
    currentStepIndex: typeof overrides.currentStepIndex === 'number' ? overrides.currentStepIndex : 1,
    totalSteps: typeof overrides.totalSteps === 'number' ? Math.max(1, overrides.totalSteps) : 5,
    lockedEditor: Boolean(overrides.lockedEditor),
    showDictionary: overrides.showDictionary === false ? false : true,
    showTemplates: overrides.showTemplates === false ? false : true,
    showTranslatedCode: Boolean(overrides.showTranslatedCode),
    teacherCode: typeof overrides.teacherCode === 'string' ? overrides.teacherCode : '',
    teacherNotes: typeof overrides.teacherNotes === 'string' ? overrides.teacherNotes : '',
    updatedAt: overrides.updatedAt || new Date().toISOString(),
  };
}

export function serializeSessionJson(session: Session): string {
  return JSON.stringify(createDefaultSession(session), null, 2);
}

export type ParseSessionResult =
  | { ok: true; session: Session }
  | { ok: false; reason: string };

export function parseSessionJson(raw: string): ParseSessionResult {
  if (!(typeof raw === 'string') || raw.trim().length === 0) {
    return { ok: false, reason: 'empty_payload' };
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!(typeof parsed === 'object') || parsed === null) {
      return { ok: false, reason: 'invalid_object' };
    }
    if (!(parsed.baydaSession === 1)) {
      return { ok: false, reason: 'missing_bayda_session_marker' };
    }
    const rawLevel = parsed.level;
    const level: SessionLevel = rawLevel === 'kid' || rawLevel === 'pro' ? rawLevel : 'beginner';
    const session = createDefaultSession({
      id: typeof parsed.id === 'string' ? parsed.id.slice(0, 64) : undefined,
      teacherName: typeof parsed.teacherName === 'string' ? parsed.teacherName.slice(0, 80) : '',
      className: typeof parsed.className === 'string' ? parsed.className.slice(0, 80) : '',
      lessonTitle: typeof parsed.lessonTitle === 'string' ? parsed.lessonTitle.slice(0, 120) : '',
      lessonPrompt: typeof parsed.lessonPrompt === 'string' ? parsed.lessonPrompt.slice(0, 1200) : '',
      dialectId: typeof parsed.dialectId === 'string' ? parsed.dialectId.slice(0, 24) : 'ma-latn',
      level,
      status: parsed.status === 'paused' || parsed.status === 'ended' ? parsed.status : 'live',
      currentStepIndex: typeof parsed.currentStepIndex === 'number' ? Math.max(1, Math.floor(parsed.currentStepIndex)) : 1,
      totalSteps: typeof parsed.totalSteps === 'number' ? Math.max(1, Math.floor(parsed.totalSteps)) : 5,
      lockedEditor: Boolean(parsed.lockedEditor),
      showDictionary: parsed.showDictionary === false ? false : true,
      showTemplates: parsed.showTemplates === false ? false : true,
      showTranslatedCode: Boolean(parsed.showTranslatedCode),
      teacherCode: typeof parsed.teacherCode === 'string' ? parsed.teacherCode.slice(0, 16000) : '',
      teacherNotes: typeof parsed.teacherNotes === 'string' ? parsed.teacherNotes.slice(0, 4000) : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    });
    return { ok: true, session };
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
}

export function encodeSessionUrlParam(session: Session): string {
  const json = JSON.stringify(createDefaultSession(session));
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).split('+').join('-').split('/').join('_').split('=').join('');
}

export function decodeSessionUrlParam(token: string): Session | null {
  try {
    const clean = String(token || '').trim();
    if (clean.length === 0) return null;
    let b64 = clean.split('-').join('+').split('_').join('/');
    while (!(b64.length % 4 === 0)) {
      b64 += '=';
    }
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const res = parseSessionJson(json);
    return res.ok ? res.session : null;
  } catch {
    return null;
  }
}
