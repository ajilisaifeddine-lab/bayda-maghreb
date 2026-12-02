import {
  createDefaultSession,
  decodeSessionUrlParam,
  encodeSessionUrlParam,
  mapVariantToSessionMeta,
  parseSessionJson,
  serializeSessionJson,
  type AppRole,
  type LearnerState,
  type Session,
  type SessionEvent,
  type SessionEventType,
  type TeacherPersona,
} from './sessionModel';

export type { AppRole, LearnerState, Session, SessionEvent, TeacherPersona } from './sessionModel';

const STORAGE_KEY = 'bayda_classroom_state_v1';

export interface ClassroomStoreState {
  role: AppRole;
  persona: TeacherPersona;
  showTeacherNotes: boolean;
  session: Session;
  teacherBuffer: string;
  studentBuffer: string;
  learner: LearnerState;
  events: SessionEvent[];
}

function loadInitialClassroom(): ClassroomStoreState {
  const baseSession = createDefaultSession();
  const fallback: ClassroomStoreState = {
    role: 'student',
    persona: 'presenting',
    showTeacherNotes: false,
    session: baseSession,
    teacherBuffer: '',
    studentBuffer: '',
    learner: {
      learnerId: 'local-learner',
      displayName: '',
      status: 'working',
      attempts: 0,
      lastOutput: '',
      lastError: '',
      codeSnapshot: '',
      updatedAt: baseSession.updatedAt,
    },
    events: [],
  };
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw) as Partial<ClassroomStoreState>;
    const role: AppRole = parsed.role === 'teacher' || parsed.role === 'projector' ? parsed.role : 'student';
    const persona: TeacherPersona = parsed.persona === 'practicing' ? 'practicing' : 'presenting';
    return {
      ...fallback,
      role,
      persona,
      showTeacherNotes: Boolean(parsed.showTeacherNotes),
      session: parsed.session ? createDefaultSession(parsed.session) : baseSession,
      teacherBuffer: typeof parsed.teacherBuffer === 'string' ? parsed.teacherBuffer : '',
      studentBuffer: typeof parsed.studentBuffer === 'string' ? parsed.studentBuffer : '',
    };
  } catch {
    return fallback;
  }
}

export const classroom = $state<ClassroomStoreState>(loadInitialClassroom());

export function persistClassroom(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(classroom));
  } catch {}
}

function logClassroomEvent(type: SessionEventType, detail: string): void {
  const ev: SessionEvent = {
    id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    type,
    actor: classroom.role,
    timestamp: new Date().toISOString(),
    detail,
  };
  classroom.events = [ev, ...classroom.events].slice(0, 24);
}

export function setAppRole(nextRole: AppRole): void {
  if (classroom.role === nextRole) return;
  classroom.role = nextRole;
  logClassroomEvent('role_changed', nextRole);
  persistClassroom();
}

export function toggleTeacherPersona(): TeacherPersona {
  classroom.persona = classroom.persona === 'presenting' ? 'practicing' : 'presenting';
  persistClassroom();
  return classroom.persona;
}

export function setEditorLocked(locked: boolean): void {
  classroom.session.lockedEditor = locked;
  classroom.session.updatedAt = new Date().toISOString();
  logClassroomEvent(locked ? 'editor_locked' : 'editor_unlocked', locked ? 'locked' : 'unlocked');
  persistClassroom();
}

export function syncSessionContext(dialectId: string, level: 'kid' | 'beginner' | 'pro', code: string): void {
  const meta = mapVariantToSessionMeta(dialectId);
  classroom.session.dialectId = dialectId;
  classroom.session.dialect = meta.dialect;
  classroom.session.script = meta.script;
  classroom.session.level = level;
  if (classroom.persona === 'presenting') { classroom.session.teacherCode = code; classroom.teacherBuffer = code; } else { classroom.studentBuffer = code; }
  classroom.session.updatedAt = new Date().toISOString();
  persistClassroom();
}

export function buildClassroomShareUrl(baseUrl: string): string {
  const cleanBase = baseUrl.split('?')[0].split('#')[0];
  return cleanBase + '?session=' + encodeSessionUrlParam(classroom.session);
}

export function hydrateClassroomFromLocation(searchStr: string): Session | null {
  try {
    const params = new URLSearchParams(searchStr);
    const token = params.get('session');
    if (token === null) return null;
    const decoded = decodeSessionUrlParam(token);
    if (decoded === null) return null;
    classroom.session = decoded;
    logClassroomEvent('session_imported', 'url');
    persistClassroom();
    return decoded;
  } catch {
    return null;
  }
}

export function exportSessionText(): string {
  logClassroomEvent('session_exported', 'json');
  persistClassroom();
  return serializeSessionJson(classroom.session);
}

export function importSessionText(raw: string): ReturnType<typeof parseSessionJson> {
  const res = parseSessionJson(raw);
  if (res.ok) {
    classroom.session = res.session;
    logClassroomEvent('session_imported', 'json');
    persistClassroom();
  }
  return res;
}
