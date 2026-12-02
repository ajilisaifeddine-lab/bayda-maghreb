import { describe, expect, it } from 'vitest';
import { UI_LANGUAGES, t, verifyLocaleCompleteness } from '../apps/web-lab-next/src/lib/i18n';
import {
  explainCompilerError,
  getDialectAdaptedMiniGames,
  getDialectKidLexicon,
  highlightDialectHtml,
  tokenizeDialectCode
} from '../apps/web-lab-next/src/lib/dialectScaffolding';
import { examples } from '../apps/web-lab/examples';
import { BaydaEngine as E } from '../apps/web-lab/engine';

describe('طبقة الأساس للغات السبع ومُوائِم الطفل والمحرر', () => {
  it('تغطي اللغات السبع كل مفاتيح الواجهة دون أي فراغ', () => {
    expect(UI_LANGUAGES.map((l) => l.id)).toEqual(['ar', 'fr', 'en', 'es', 'it', 'de', 'nl']);
    const res = verifyLocaleCompleteness();
    expect(res.missing).toEqual([]);
    expect(res.ok).toBe(true);
    expect(t('es', 'navLab')).toBe('Laboratorio');
    expect(t('nl', 'modeBeginner')).toBe('Beginner');
  });

  it('تكيّف مفردات وألعاب وضع الطفل مع كل واحدة من اللهجات الـ 13', () => {
    const greetings = new Set<string>();
    for (const id of Object.keys(examples)) {
      const st = E.setDialect(id);
      const lex = getDialectKidLexicon(id, st);
      expect(lex.greeting.length, id).toBeGreaterThan(0);
      expect(lex.winWord.length, id).toBeGreaterThan(0);
      greetings.add(lex.greeting);

      const g67 = getDialectAdaptedMiniGames('6-7', st);
      expect(g67.games.bridgeBuilder[0].goal).toContain(lex.winWord);
      const g89 = getDialectAdaptedMiniGames('8-9', st);
      expect(g89.games.conditionLab[0].after).toContain(lex.sayKw);
    }
    expect(greetings.has('azul')).toBe(true);
    expect(greetings.has('aslema')).toBe(true);
    expect(greetings.has('ⴰⵣⵓⵍ')).toBe(true);
  });

  it('يشرح المفسّر الذكي الأخطاء تدريجياً ويقترح تصحيحاً صحيحاً', () => {
    const st = E.setDialect('ma-latn');
    const qErr = explainCompilerError('Unexpected', 'goul("salam)', st.keywords, 'ar');
    expect(qErr.patchedCode).toBe('goul("salam")');

    const pErr = explainCompilerError('Unexpected', 'goul("salam"', st.keywords, 'fr');
    expect(pErr.patchedCode).toBe('goul("salam")');

    const uErr = explainCompilerError('Unexpected "gul" at line 1, col 1', 'gul("hi")', st.keywords, 'ar');
    expect(uErr.socraticClue).toContain('goul');
    expect(uErr.patchedCode).toBe('goul("hi")');
  });

  it('يميز الكلمات المفتاحية بأمان مع حماية HTML من الحقن', () => {
    const st = E.setDialect('ma-latn');
    const toks = tokenizeDialectCode('goul("<script>") // hi', st.keywords);
    expect(toks.some((x) => x.kind === 'kw' && x.text === 'goul')).toBe(true);
    expect(toks.some((x) => x.kind === 'str')).toBe(true);
    expect(toks.some((x) => x.kind === 'cmt')).toBe(true);
    const html = highlightDialectHtml('goul("<b>")', st.keywords);
    expect(html).toContain('&lt;b&gt;');
    expect(html.includes('<b>')).toBe(false);
  });
});

import {
  createDefaultSession,
  decodeSessionUrlParam,
  encodeSessionUrlParam,
  mapVariantToSessionMeta,
  parseSessionJson,
  serializeSessionJson,
} from '../apps/web-lab-next/src/lib/sessionModel';

describe('Classroom Session Model', () => {
  it('round-trips session JSON and rejects invalid payloads cleanly', () => {
    const session = createDefaultSession({
      className: 'قسم الأولى ثانوي',
      lessonTitle: 'التحية بالأمازيغية',
      dialectId: 'kab_tfng',
      level: 'beginner',
      lockedEditor: true,
      teacherNotes: 'ملاحظة للمدرس ⵣ',
      teacherCode: 'ini "ⴰⵣⵓⵍ"',
    });
    expect(session.dialect).toBe('kabylie');
    expect(session.script).toBe('tifinagh');
    const raw = serializeSessionJson(session);
    const parsed = parseSessionJson(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.session.className).toBe('قسم الأولى ثانوي');
      expect(parsed.session.lockedEditor).toBe(true);
      expect(parsed.session.teacherNotes).toContain('ⵣ');
    }
    const bad = parseSessionJson('{"foo":1}');
    expect(bad.ok).toBe(false);
  });

  it('encodes and decodes compact UTF-8 URL session parameters', () => {
    const s = createDefaultSession({ dialectId: 'dz_arab', teacherCode: 'قول "مرحبا"' });
    const token = encodeSessionUrlParam(s);
    const decoded = decodeSessionUrlParam(token);
    expect(decoded === null).toBe(false);
    if (decoded) {
      expect(decoded.dialect).toBe('dzairia');
      expect(decoded.script).toBe('arab');
      expect(decoded.teacherCode).toContain('مرحبا');
    }
    expect(mapVariantToSessionMeta('shi_latn').dialect).toBe('tachelhit');
  });
});

describe('security & tifinagh meta', () => {
  it('session Tifinagh meta & HTML XSS escaping stay safe', () => {
    expect(mapVariantToSessionMeta('kab-tifinagh').script).toBe('tifinagh');
    const safe = highlightDialectHtml('<script>alert("x")</script>', { goul: 'print' });
    expect(safe.includes('<script>')).toBe(false);
    expect(safe.includes('&lt;script&gt;')).toBe(true);
  });
});
