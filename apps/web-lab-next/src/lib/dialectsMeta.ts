export type TargetLangId = 'js' | 'py' | 'algo' | 'c' | 'cpp' | 'java' | 'php';
export type LearningModeId = 'kid' | 'beginner' | 'pro';
import type { UiLocale } from './i18n';
export type { UiLocale };
export type ScriptKind = 'latn' | 'arab' | 'tifinagh';

export interface DialectVariantMeta {
  id: string;
  script: ScriptKind;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  verified?: boolean;
  tribute?: string;
}

export interface DialectFamily {
  familyId: string;
  code: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  regionAr: string;
  flagSrc: string;
  variants: DialectVariantMeta[];
}

export const DIALECT_FAMILIES: DialectFamily[] = [
  {
    familyId: 'ma',
    code: 'MA',
    nameAr: 'المغربية',
    nameFr: 'Marocain',
    nameEn: 'Moroccan',
    regionAr: 'المغرب',
    flagSrc: 'assets/ma.png',
    variants: [
      { id: 'ma-latn', script: 'latn', nameAr: 'الدارجة المغربية (لاتيني)', nameFr: 'Darija (Latin)', nameEn: 'Moroccan (Latin)', verified: true },
      { id: 'ma-arab', script: 'arab', nameAr: 'المغربية (حرف عربي)', nameFr: 'Darija (Arabe)', nameEn: 'Moroccan (Arabic)', verified: true, tribute: 'مستلهمة من مبادرة Darija-Lang' }
    ]
  },
  {
    familyId: 'dz',
    code: 'DZ',
    nameAr: 'الجزائرية',
    nameFr: 'Algérien',
    nameEn: 'Algerian',
    regionAr: 'الجزائر',
    flagSrc: 'assets/dz.png',
    variants: [
      { id: 'dz-latn', script: 'latn', nameAr: 'الجزائرية (لاتيني)', nameFr: 'Algérien (Latin)', nameEn: 'Algerian (Latin)' },
      { id: 'dz-arab', script: 'arab', nameAr: 'الجزائرية (حرف عربي)', nameFr: 'Algérien (Arabe)', nameEn: 'Algerian (Arabic)', verified: true }
    ]
  },
  {
    familyId: 'tn',
    code: 'TN',
    nameAr: 'التونسية',
    nameFr: 'Tunisien',
    nameEn: 'Tunisian',
    regionAr: 'تونس',
    flagSrc: 'assets/tn.png',
    variants: [
      { id: 'tn-latn', script: 'latn', nameAr: 'التونسية (لاتيني)', nameFr: 'Tounsi (Latin)', nameEn: 'Tunisian (Latin)', tribute: 'مستلهمة من مبادرة Ncodi — عزيز عماري' },
      { id: 'tn-arab', script: 'arab', nameAr: 'التونسية (حرف عربي)', nameFr: 'Tounsi (Arabe)', nameEn: 'Tunisian (Arabic)', verified: true, tribute: 'مستلهمة من مبادرة Naftah — شكيب دعاي' }
    ]
  },
  {
    familyId: 'ly',
    code: 'LY',
    nameAr: 'الليبية',
    nameFr: 'Libyen',
    nameEn: 'Libyan',
    regionAr: 'ليبيا',
    flagSrc: 'assets/ly.png',
    variants: [
      { id: 'ly-latn', script: 'latn', nameAr: 'الليبية (لاتيني)', nameFr: 'Libyen (Latin)', nameEn: 'Libyan (Latin)' },
      { id: 'ly-arab', script: 'arab', nameAr: 'الليبية (حرف عربي)', nameFr: 'Libyen (Arabe)', nameEn: 'Libyan (Arabic)', verified: true }
    ]
  },
  {
    familyId: 'mr',
    code: 'MR',
    nameAr: 'الحسانية',
    nameFr: 'Hassaniya',
    nameEn: 'Hassaniya',
    regionAr: 'موريتانيا',
    flagSrc: 'assets/mr.png',
    variants: [
      { id: 'mr-latn', script: 'latn', nameAr: 'الحسانية (لاتيني)', nameFr: 'Hassaniya (Latin)', nameEn: 'Hassaniya (Latin)' },
      { id: 'mr-arab', script: 'arab', nameAr: 'الحسانية (حرف عربي)', nameFr: 'Hassaniya (Arabe)', nameEn: 'Hassaniya (Arabic)', verified: true }
    ]
  },
  {
    familyId: 'kab',
    code: 'KAB',
    nameAr: 'القبائلية',
    nameFr: 'Kabyle',
    nameEn: 'Kabyle',
    regionAr: 'القبائل',
    flagSrc: 'assets/kabyle.png',
    variants: [
      { id: 'kab-latn', script: 'latn', nameAr: 'القبائلية (لاتيني)', nameFr: 'Kabyle (Latin)', nameEn: 'Kabyle (Latin)' },
      { id: 'kab-tifinagh', script: 'tifinagh', nameAr: 'القبائلية (تيفيناغ ⵣ)', nameFr: 'Kabyle (Tifinagh ⵣ)', nameEn: 'Kabyle (Tifinagh ⵣ)' }
    ]
  },
  {
    familyId: 'shi',
    code: 'SHI',
    nameAr: 'تشلحيت',
    nameFr: 'Tachelhit',
    nameEn: 'Tachelhit',
    regionAr: 'سوس والأطلس',
    flagSrc: 'assets/amazigh.png',
    variants: [
      { id: 'shi-latn', script: 'latn', nameAr: 'تشلحيت (لاتيني)', nameFr: 'Tachelhit (Latin)', nameEn: 'Tachelhit (Latin)' }
    ]
  }
];

export const ALL_DIALECT_VARIANTS = DIALECT_FAMILIES.flatMap((f) =>
  f.variants.map((v) => ({ ...v, family: f }))
);

export function findDialectBundle(id: string) {
  return ALL_DIALECT_VARIANTS.find((v) => v.id === id) ?? ALL_DIALECT_VARIANTS[0];
}

export const SCRIPT_LABELS: Record<ScriptKind, Record<UiLocale, string>> = {
  latn: { ar: 'لاتيني', fr: 'Latin', en: 'Latin', es: 'Latino', it: 'Latino', de: 'Lateinisch', nl: 'Latijn' },
  arab: { ar: 'حرف عربي', fr: 'Arabe', en: 'Arabic', es: 'Árabe', it: 'Arabo', de: 'Arabisch', nl: 'Arabisch' },
  tifinagh: { ar: 'تيفيناغ ⵣ', fr: 'Tifinagh ⵣ', en: 'Tifinagh ⵣ', es: 'Tifinagh ⵣ', it: 'Tifinagh ⵣ', de: 'Tifinagh ⵣ', nl: 'Tifinagh ⵣ' }
};

export const TIFINAGH_CHARS = [
  'ⴰ', 'ⴱ', 'ⴳ', 'ⴷ', 'ⴹ', 'ⴻ', 'ⴼ', 'ⴽ', 'ⵀ', 'ⵃ', 'ⵄ', 'ⵅ', 'ⵇ',
  'ⵉ', 'ⵊ', 'ⵍ', 'ⵎ', 'ⵏ', 'ⵓ', 'ⵔ', 'ⵕ', 'ⵖ', 'ⵙ', 'ⵚ', 'ⵛ', 'ⵜ',
  'ⵟ', 'ⵡ', 'ⵢ', 'ⵣ', 'ⵥ'
];

export const CONCEPT_LABELS_AR: Record<string, string> = {
  print: 'طباعة',
  if: 'شرط (إذا)',
  else: 'وإلا',
  else_if: 'وإلا إذا',
  true: 'صحيح',
  false: 'خطأ',
  while: 'تكرار (مادام)',
  for: 'حلقة (لكل)',
  let: 'متغير',
  input: 'إدخال',
  function: 'دالة',
  return: 'إرجاع',
  push: 'إضافة لقائمة',
  length: 'طول',
  break: 'إيقاف الحلقة',
  continue: 'متابعة الحلقة',
  try: 'جرّب',
  catch: 'التقاط الخطأ'
};

export const TARGET_LANGUAGES: Array<{ id: TargetLangId; label: string; ext: string }> = [
  { id: 'js', label: 'JavaScript', ext: 'js' },
  { id: 'py', label: 'Python', ext: 'py' },
  { id: 'algo', label: 'خوارزميات', ext: 'algo.txt' },
  { id: 'c', label: 'C', ext: 'c' },
  { id: 'cpp', label: 'C++', ext: 'cpp' },
  { id: 'java', label: 'Java', ext: 'java' },
  { id: 'php', label: 'PHP', ext: 'php' }
];

export const LEARNING_MODES: Array<{ id: LearningModeId; labelAr: string; labelFr: string; labelEn: string }> = [
  { id: 'kid', labelAr: 'طفل', labelFr: 'Enfant', labelEn: 'Kid' },
  { id: 'beginner', labelAr: 'مبتدئ', labelFr: 'Débutant', labelEn: 'Beginner' },
  { id: 'pro', labelAr: 'محترف', labelFr: 'Avancé', labelEn: 'Pro' }
];

export function getFamilyLabel(fam: DialectFamily, locale: UiLocale): string {
  if (locale === 'ar') return fam.nameAr;
  if (locale === 'fr') return fam.nameFr;
  return fam.nameEn;
}
export function getBundleLabel(bundle: { nameAr: string; nameFr: string; nameEn: string }, locale: UiLocale): string {
  if (locale === 'ar') return bundle.nameAr;
  if (locale === 'fr') return bundle.nameFr;
  return bundle.nameEn;
}

export function resolveAsset(rel: string): string {
  const clean = rel.replace(/^\/+/, '');
  const envBase = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  return envBase.endsWith('/') ? envBase + clean : envBase + '/' + clean;
}
