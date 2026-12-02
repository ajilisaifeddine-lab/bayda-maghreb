import {
  KID_STARTER_WORDS,
  buildMiniGamesForBand,
  findKw,
  firstVocabWord,
  type KidBand
} from '../../../web-lab/kid-engine.js';
import type { DialectState } from '../../../web-lab/engine.js';
import type { UiLocale } from './i18n';

export interface DialectKidLexicon {
  dialectId: string;
  sayKw: string;
  ifKw: string;
  elseKw: string;
  trueKw: string;
  falseKw: string;
  letKw: string;
  greeting: string;
  welcome: string;
  sun: string;
  rain: string;
  moveWord: string;
  jumpWord: string;
  turnWord: string;
  goWord: string;
  winWord: string;
  scoreWord: string;
  vocabSamples: Array<{ word: string; meaning: string }>;
}

const DIALECT_PLAY_WORDS: Record<string, { move: string; jump: string; turn: string; go: string; win: string; score: string }> = {
  'ma-latn': { move: 'zid khotwa', jump: 'naqqaz', turn: 'dour', go: 'yalla', win: 'rba7na', score: 'noqat' },
  'ma-arab': { move: 'زيد خطوة', jump: 'نقّز', turn: 'دور', go: 'يلا', win: 'ربحنا', score: 'النقط' },
  'dz-latn': { move: 'zid khotwa', jump: 'souti', turn: 'dour', go: 'yalla', win: 'rba7na', score: 'noqat' },
  'dz-arab': { move: 'زيد خطوة', jump: 'سوتي', turn: 'دور', go: 'يلا', win: 'ربحنا', score: 'النقاط' },
  'tn-latn': { move: 'emchi', jump: 'naggaz', turn: 'dour', go: 'haya', win: 'rba7na', score: 'noqat' },
  'tn-arab': { move: 'امشي', jump: 'نقّز', turn: 'دور', go: 'هيّا', win: 'ربحنا', score: 'النقاط' },
  'ly-latn': { move: 'amshi', jump: 'natt', turn: 'leff', go: 'haya', win: 'fozna', score: 'niqat' },
  'ly-arab': { move: 'امشي', jump: 'نطّ', turn: 'لفّ', go: 'هيّا', win: 'فزنا', score: 'النقاط' },
  'mr-latn': { move: 'khotwa', jump: 'gafza', turn: 'dour', go: 'yalla', win: 'fozna', score: 'noqat' },
  'mr-arab': { move: 'خطوة', jump: 'قفزة', turn: 'دور', go: 'يلا', win: 'فزنا', score: 'النقط' },
  'kab-latn': { move: 'ddut', jump: 'jell', turn: 'zzi', go: 'yalla', win: 'rbe7', score: 'tizmilin' },
  'kab-tifinagh': { move: 'ⴷⴷⵓⵜ', jump: 'ⵊⴻⵍⵍ', turn: 'ⵣⵣⵉ', go: 'ⵢⴰⵍⵍⴰ', win: 'ⵔⴱⴻⵃ', score: 'ⵜⵉⵣⵎⵉⵍⵉⵏ' },
  'shi-latn': { move: 'ddu', jump: 'ndw', turn: 'nned', go: 'yalla', win: 'rbi7', score: 'tiqqa' }
};

export function getDialectKidLexicon(dialectId: string, state: Pick<DialectState, 'id' | 'keywords' | 'vocabulary'>): DialectKidLexicon {
  const kw = state.keywords || {};
  const vocab = state.vocabulary || {};
  const sw = KID_STARTER_WORDS[dialectId] ?? { salam: firstVocabWord(vocab), ahlan: 'marhba', sun: 'shams', rain: 'matar' };
  const pw = DIALECT_PLAY_WORDS[dialectId] ?? DIALECT_PLAY_WORDS['ma-latn'];
  const vocabSamples = Object.entries(vocab).slice(0, 6).map(([word, meaning]) => ({ word, meaning }));
  return {
    dialectId,
    sayKw: findKw(kw, 'print') || 'goul',
    ifKw: findKw(kw, 'if') || 'ila',
    elseKw: findKw(kw, 'else') || 'wella',
    trueKw: findKw(kw, 'true') || 's7i7',
    falseKw: findKw(kw, 'false') || 'ghalet',
    letKw: findKw(kw, 'let') || 'khalli',
    greeting: sw.salam,
    welcome: sw.ahlan,
    sun: sw.sun,
    rain: sw.rain,
    moveWord: pw.move,
    jumpWord: pw.jump,
    turnWord: pw.turn,
    goWord: pw.go,
    winWord: pw.win,
    scoreWord: pw.score,
    vocabSamples
  };
}

export function getDialectAdaptedMiniGames(band: KidBand, state: DialectState) {
  const lex = getDialectKidLexicon(state.id || 'ma-latn', state);
  interface RawPlank { id: string; label: string; code: string; }
  interface RawBridge { goal?: string; planks: RawPlank[]; }
  interface RawCond { after?: string; goal?: string; }
  const raw = buildMiniGamesForBand(band, state) as { bridgeBuilder?: RawBridge[]; conditionLab?: RawCond[]; [k: string]: unknown };
  if (band === '6-7' && Array.isArray(raw.bridgeBuilder)) {
    raw.bridgeBuilder = raw.bridgeBuilder.map((item: RawBridge, idx: number) => {
      if (idx === 0) {
        return {
          ...item,
          goal: `🐸 "${lex.jumpWord}" → 🎉 "${lex.winWord}"`,
          planks: item.planks.map((p: RawPlank) =>
            p.id === 'p1'
              ? { ...p, label: `🐸 "${lex.jumpWord}"`, code: `${lex.sayKw}(${JSON.stringify(lex.jumpWord)})` }
              : { ...p, label: `🎉 "${lex.winWord}"`, code: `${lex.sayKw}(${JSON.stringify(lex.winWord)})` }
          )
        };
      }
      return {
        ...item,
        goal: `🚪 ✅ → 🚀 "${lex.goWord}" → 🏆 "${lex.winWord}"`,
        planks: item.planks.map((p: RawPlank) =>
          p.id === 'p2'
            ? { ...p, label: `🚀 "${lex.goWord}"`, code: `  ${lex.sayKw}(${JSON.stringify(lex.goWord)})` }
            : p.id === 'p3'
              ? { ...p, label: `🏆 "${lex.winWord}"`, code: `  ${lex.sayKw}(${JSON.stringify(lex.winWord)})\n}` }
              : p
        )
      };
    });
  }
  if (band === '8-9' && Array.isArray(raw.conditionLab)) {
    raw.conditionLab = raw.conditionLab.map((item: RawCond, idx: number) => {
      const okVal = idx === 0 ? lex.winWord : lex.goWord;
      const waitVal = lex.rain;
      return {
        ...item,
        after: `) {\n  ${lex.sayKw}(${JSON.stringify(okVal)})\n} ${lex.elseKw} {\n  ${lex.sayKw}(${JSON.stringify(waitVal)})\n}`,
        goal: `🏆 → ${okVal}`
      };
    });
  }
  return { lex, games: raw };
}

export interface GuidedErrorExplanation {
  title: string;
  socraticClue: string;
  extraHint: string;
  suggestedFixLabel?: string;
  patchedCode?: string;
}

function editDist(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

export function explainCompilerError(
  rawError: string,
  code: string,
  keywords: Record<string, string>,
  locale: UiLocale
): GuidedErrorExplanation {
  const isAr = locale === 'ar';
  const isFr = locale === 'fr';
  const openParens = (code.match(/\(/g) || []).length - (code.match(/\)/g) || []).length;
  const openBraces = (code.match(/\{/g) || []).length - (code.match(/\}/g) || []).length;
  const quoteCount = (code.match(/"/g) || []).length;

  if (quoteCount % 2 === 1) {
    return {
      title: isAr ? 'علامة تنصيص غير مغلقة "' : isFr ? 'Guillemet non fermé "' : 'Unclosed string quote "',
      socraticClue: isAr ? 'تفقّد السطر الذي كتبت فيه النص: كل جملة تبدأ بـ " يجب أن تنتهي بـ ".' : isFr ? 'Vérifie que chaque texte ouvert par " se termine bien par ".' : 'Check that every string started with " ends with a matching ".',
      extraHint: isAr ? 'عدد علامات " فردي حالياً، أضف " في نهاية النص.' : 'Add a closing " at the end of the text.',
      suggestedFixLabel: isAr ? 'إغلاق علامة "' : 'Close quote "',
      patchedCode: /"[^"\n]*\)$/.test(code) && (code.match(/\(/g) || []).length > (code.replace(/\)\s*$/, '').match(/\)/g) || []).length ? code.replace(/\)\s*$/, '")') : code + '"'
    };
  }
  if (openParens > 0) {
    return {
      title: isAr ? 'قوس دائري ( مفتوح بلا إغلاق' : isFr ? 'Parenthèse ( non fermée' : 'Unclosed parenthesis (',
      socraticClue: isAr ? 'راجع دالة الطباعة أو الشرط: هل أغلقت كل قوس فتحته بـ ) ؟' : isFr ? 'As-tu fermé toutes les parenthèses ouvertes avec ) ?' : 'Did you close every opening ( with a matching )?',
      extraHint: isAr ? 'ينقصك ' + openParens + ' قوس إغلاق ).' : 'Missing ' + openParens + ' closing ).',
      suggestedFixLabel: isAr ? 'إضافة ) في النهاية' : 'Append )',
      patchedCode: code + ')'.repeat(openParens)
    };
  }
  if (openBraces > 0) {
    return {
      title: isAr ? 'حاضنة { مفتوحة بلا إغلاق' : isFr ? 'Accolade { non fermée' : 'Unclosed brace {',
      socraticClue: isAr ? 'كتل الشرط أو الحلقة التي تبدأ بـ { تحتاج إلى } عند نهايتها.' : isFr ? 'Un bloc ouvert par { doit se fermer par }.' : 'Every block opened with { needs a closing }.',
      extraHint: isAr ? 'أضف ' + openBraces + ' حاضنة } في أسفل الكود.' : 'Append ' + openBraces + ' closing }.',
      suggestedFixLabel: isAr ? 'إضافة } في النهاية' : 'Append }',
      patchedCode: code.trimEnd() + '\n' + '}'.repeat(openBraces)
    };
  }

  const undefVar = rawError.match(/متغير غير معرّف:\s*(.+)$/);
  if (undefVar) {
    const vName = undefVar[1].trim();
    const letKw = findKw(keywords, 'let') || 'khalli';
    return {
      title: isAr ? `المتغير "${vName}" غير معرّف بعد` : isFr ? `Variable "${vName}" non déclarée` : `Undefined variable "${vName}"`,
      socraticClue: isAr ? `قبل استعمال "${vName}"، كيف نعرّفه أولاً بكلمة المتغير (${letKw})؟` : isFr ? `Déclare d’abord "${vName}" avec "${letKw}".` : `Declare "${vName}" first using "${letKw}".`,
      extraHint: isAr ? `اكتب في سطر سابق: ${letKw} ${vName} = 0` : `Add earlier: ${letKw} ${vName} = 0`,
      suggestedFixLabel: isAr ? `تعريف ${letKw} ${vName} = 0` : `Declare ${letKw} ${vName} = 0`,
      patchedCode: `${letKw} ${vName} = 0\n${code}`
    };
  }

  const unexp = rawError.match(/Unexpected "([^"]+)" at line (\d+), col (\d+)/);
  if (unexp) {
    const badTok = unexp[1];
    const allKw = Object.keys(keywords);
    let bestKw = '';
    let bestDist = 3;
    for (const k of allKw) {
      const d = editDist(badTok.toLowerCase(), k.toLowerCase());
      if (d < bestDist) {
        bestDist = d;
        bestKw = k;
      }
    }
    if (bestKw) {
      return {
        title: isAr ? `كلمة غير متوقعة "${badTok}" (سطر ${unexp[2]})` : isFr ? `Mot inattendu "${badTok}" (ligne ${unexp[2]})` : `Unexpected "${badTok}" (line ${unexp[2]})`,
        socraticClue: isAr ? `هل كنت تقصد الكلمة المفتاحية "${bestKw}" في هذه اللهجة؟` : isFr ? `Vouliez-vous écrire le mot-clé "${bestKw}" ?` : `Did you mean the dialect keyword "${bestKw}"?`,
        extraHint: isAr ? `استبدل "${badTok}" بـ "${bestKw}" أو راجع علامات الترقيم حول السطر ${unexp[2]}.` : `Try replacing "${badTok}" with "${bestKw}".`,
        suggestedFixLabel: isAr ? `استبدال بـ ${bestKw}` : `Replace with ${bestKw}`,
        patchedCode: code.replace(badTok, bestKw)
      };
    }
  }

  if (rawError.includes('الحد الأقصى للخطوات')) {
    return {
      title: isAr ? 'توقفت حلقة تكرار طويلة لحماية المتصفح' : isFr ? 'Boucle infinie arrêtée' : 'Loop step limit reached',
      socraticClue: isAr ? 'تأكد أن عدّاد التكرار يتغيّر داخل الحلقة حتى يصل إلى شرط التوقف.' : isFr ? 'Vérifie que ton compteur évolue dans la boucle.' : 'Check that your loop counter updates so the condition eventually stops.',
      extraHint: isAr ? 'مثال: أضف i = i + 1 داخل جسم الحلقة.' : 'Example: update i = i + 1 inside the loop body.'
    };
  }

  return {
    title: isAr ? 'ملاحظة في صياغة الشيفرة' : isFr ? 'Vérifiez la syntaxe' : 'Check syntax details',
    socraticClue: rawError,
    extraHint: isAr ? 'استعن ببطاقات المعجم لمعرفة الكلمات المفتاحية المضبوطة لهذه اللهجة.' : 'Check the Dictionary drawer for exact keywords in this dialect.'
  };
}

export interface SyntaxToken {
  kind: 'kw' | 'str' | 'num' | 'cmt' | 'brk' | 'plain';
  text: string;
}

export function tokenizeDialectCode(code: string, keywords: Record<string, string>): SyntaxToken[] {
  const kwSet = new Set(Object.keys(keywords));
  const tokens: SyntaxToken[] = [];
  const hashChar = String.fromCharCode(35);
  let i = 0;

  while (i < code.length) {
    const ch = code[i];
    if ((ch === '/' && code[i + 1] === '/') || ch === hashChar) {
      let j = i;
      while (j < code.length && code[j] !== '\n') j++;
      tokens.push({ kind: 'cmt', text: code.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      let j = i + 1;
      while (j < code.length && code[j] !== q && code[j] !== '\n') {
        if (code[j] === '\\' && j + 1 < code.length) j += 2;
        else j++;
      }
      if (j < code.length && code[j] === q) j++;
      tokens.push({ kind: 'str', text: code.slice(i, j) });
      i = j;
      continue;
    }
    if ('(){}[];,'.includes(ch)) {
      tokens.push({ kind: 'brk', text: ch });
      i++;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < code.length && /[0-9.]/.test(code[j])) j++;
      tokens.push({ kind: 'num', text: code.slice(i, j) });
      i = j;
      continue;
    }
    if (/[A-Za-z0-9_\u0600-\u06FF\u2D30-\u2D7F]/.test(ch)) {
      let j = i;
      while (j < code.length && /[A-Za-z0-9_\u0600-\u06FF\u2D30-\u2D7F]/.test(code[j])) j++;
      const word = code.slice(i, j);
      tokens.push({ kind: kwSet.has(word) ? 'kw' : 'plain', text: word });
      i = j;
      continue;
    }
    let j = i + 1;
    while (j < code.length && !'(){}[];,"\'/'.includes(code[j]) && !/[A-Za-z0-9_\u0600-\u06FF\u2D30-\u2D7F]/.test(code[j]) && code[j] !== hashChar) {
      j++;
    }
    tokens.push({ kind: 'plain', text: code.slice(i, j) });
    i = j;
  }
  return tokens;
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function highlightDialectHtml(code: string, keywords: Record<string, string>): string {
  return tokenizeDialectCode(code, keywords)
    .map((tok) => tok.kind === 'plain' ? escHtml(tok.text) : `<span class="tok-${tok.kind}">${escHtml(tok.text)}</span>`)
    .join('');
}
