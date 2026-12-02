export type SuggestKind = 'new' | 'fix' | 'example';

export interface WordSuggestionInput {
  dialectId: string;
  kind: SuggestKind;
  word: string;
  concept?: string;
  example?: string;
  termsAccepted: boolean;
}

export interface CleanWordSuggestion {
  dialectId: string;
  dialectLabel: string;
  kind: SuggestKind;
  kindLabel: string;
  word: string;
  concept: string;
  example: string;
}

export const SUGGEST_LIMITS = Object.freeze({
  wordMin: 2,
  wordMax: 32,
  conceptMax: 48,
  exampleMax: 120,
  maxWordSpaces: 2,
});

export const DIALECT_OPTION_LABELS: Readonly<Record<string, string>> = Object.freeze({
  'ma-latn': 'ma-latn (المغربية - لاتيني)',
  'ma-arab': 'ma-arab (المغربية - عربي)',
  'dz-latn': 'dz-latn (الجزائرية - لاتيني)',
  'dz-arab': 'dz-arab (الجزائرية - عربي)',
  'tn-latn': 'tn-latn (التونسية - لاتيني)',
  'tn-arab': 'tn-arab (التونسية - عربي)',
  'ly-latn': 'ly-latn (الليبية - لاتيني)',
  'ly-arab': 'ly-arab (الليبية - عربي)',
  'mr-latn': 'mr-latn (الموريتانية الحسانية - لاتيني)',
  'mr-arab': 'mr-arab (الموريتانية الحسانية - عربي)',
  'kab-latn': 'kab-latn (القبائلية - لاتيني)',
  'kab-tifinagh': 'kab-tifinagh (القبائلية - تيفيناغ)',
  'shi-latn': 'shi-latn (تشلحيت - لاتيني)',
});

export const KIND_OPTION_LABELS: Readonly<Record<SuggestKind, string>> = Object.freeze({
  new: 'إضافة كلمة أو مرادف جديد',
  fix: 'تصحيح إملائي أو لغوي لكلمة حالية',
  example: 'اقتراح مثال أو جملة تعليمية',
});

const CONTROL_RE = /[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\uFEFF]/;
const URL_RE = /(?:https?:\/\/|ftp:\/\/|www\.|javascript:|data:|vbscript:)/i;
const HTML_OR_UNSAFE_RE = /[<>&`]/;
const DANGEROUS_KEY_RE = /(?:__proto__|\bconstructor\b|\bprototype\b|\beval\s*\(|\bnew\s+Function\b)/i;
const WORD_ALLOWED_RE = /^[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u2D30-\u2D7FA-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF0-9_ ]+$/;
const HAS_LETTER_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u2D30-\u2D7FA-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF]/;

function cleanText(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
}

function hasUnsafeContent(raw: string, clean: string): boolean {
  return (
    CONTROL_RE.test(raw) ||
    URL_RE.test(clean) ||
    HTML_OR_UNSAFE_RE.test(clean) ||
    DANGEROUS_KEY_RE.test(clean)
  );
}

export type SuggestValidationResult =
  | { ok: true; clean: CleanWordSuggestion }
  | { ok: false; field: 'dialectId' | 'kind' | 'word' | 'concept' | 'example' | 'terms'; error: string };

export function validateWordSuggestion(input: WordSuggestionInput): SuggestValidationResult {
  const dialectLabel = DIALECT_OPTION_LABELS[input.dialectId];
  if (typeof dialectLabel !== 'string') {
    return { ok: false, field: 'dialectId', error: 'يرجى اختيار حزمة لهجة صالحة.' };
  }
  const kindLabel = KIND_OPTION_LABELS[input.kind];
  if (typeof kindLabel !== 'string') {
    return { ok: false, field: 'kind', error: 'يرجى اختيار نوع الاقتراح.' };
  }

  const rawWord = typeof input.word === 'string' ? input.word : '';
  const word = cleanText(rawWord);
  if (word.length < SUGGEST_LIMITS.wordMin || word.length > SUGGEST_LIMITS.wordMax) {
    return { ok: false, field: 'word', error: 'يجب أن يكون طول الكلمة بين 2 و32 حرفاً.' };
  }
  if (hasUnsafeContent(rawWord, word)) {
    return { ok: false, field: 'word', error: 'يُمنع إدخال الروابط أو وسوم HTML أو المحارف المخفية.' };
  }
  if (WORD_ALLOWED_RE.test(word) === false || HAS_LETTER_RE.test(word) === false) {
    return {
      ok: false,
      field: 'word',
      error: 'يُسمح بالحروف العربية/اللاتينية/التيفيناغ وأرقام الفرانكو فقط دون رموز العمليات (- + * / . = ;).',
    };
  }
  const spaceCount = (word.match(/ /g) || []).length;
  if (spaceCount > SUGGEST_LIMITS.maxWordSpaces) {
    return { ok: false, field: 'word', error: 'الكلمة أو العبارة يجب ألا تتجاوز 3 كلمات كحد أقصى.' };
  }

  const rawConcept = typeof input.concept === 'string' ? input.concept : '';
  const concept = cleanText(rawConcept);
  if (concept.length > SUGGEST_LIMITS.conceptMax) {
    return { ok: false, field: 'concept', error: 'المفهوم أو المعنى يجب ألا يتجاوز 48 حرفاً.' };
  }
  if (concept.length > 0 && hasUnsafeContent(rawConcept, concept)) {
    return { ok: false, field: 'concept', error: 'حقل المفهوم يحتوي على روابط أو رموز غير مسموحة.' };
  }

  const rawExample = typeof input.example === 'string' ? input.example : '';
  const example = cleanText(rawExample);
  if (example.length > SUGGEST_LIMITS.exampleMax) {
    return { ok: false, field: 'example', error: 'المثال التوضيحي يجب ألا يتجاوز 120 حرفاً.' };
  }
  if (example.length > 0 && hasUnsafeContent(rawExample, example)) {
    return { ok: false, field: 'example', error: 'حقل المثال يحتوي على روابط أو رموز غير مسموحة.' };
  }

  if (input.termsAccepted !== true) {
    return { ok: false, field: 'terms', error: 'يرجى تأكيد الموافقة على شروط الاقتراح ورخصة AGPL-3.0.' };
  }

  return {
    ok: true,
    clean: {
      dialectId: input.dialectId,
      dialectLabel,
      kind: input.kind,
      kindLabel,
      word,
      concept,
      example,
    },
  };
}

export type SuggestUrlResult =
  | { ok: true; url: string; preview: string; clean: CleanWordSuggestion }
  | { ok: false; field: 'dialectId' | 'kind' | 'word' | 'concept' | 'example' | 'terms'; error: string };

export function buildDialectWordIssueUrl(input: WordSuggestionInput): SuggestUrlResult {
  const res = validateWordSuggestion(input);
  if (res.ok === false) return res;
  const { clean } = res;
  const params = new URLSearchParams();
  params.set('template', 'dialect-word.yml');
  params.set('title', `[Dialect ${clean.dialectId}]: ${clean.word}`);
  params.set('dialect', clean.dialectLabel);
  params.set('kind', clean.kindLabel);
  params.set('word', clean.word);
  if (clean.concept.length > 0) params.set('concept', clean.concept);
  if (clean.example.length > 0) params.set('example', clean.example);

  const url = `https://github.com/ajilisaifeddine-lab/bayda-maghreb/issues/new?${params.toString()}`;
  const preview = [
    `اللهجة: ${clean.dialectLabel}`,
    `النوع: ${clean.kindLabel}`,
    `الكلمة: ${clean.word}`,
    clean.concept.length > 0 ? `المعنى/المفهوم: ${clean.concept}` : '',
    clean.example.length > 0 ? `مثال: ${clean.example}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { ok: true, url, preview, clean };
}
