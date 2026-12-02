export type UiLocale = 'ar' | 'fr' | 'en' | 'es' | 'it' | 'de' | 'nl';

export interface LanguageOption {
  id: UiLocale;
  nativeName: string;
  badge: string;
  dir: 'rtl' | 'ltr';
  speechLang: string;
}

export const UI_LANGUAGES: LanguageOption[] = [
  { id: 'ar', nativeName: 'العربية', badge: 'ع', dir: 'rtl', speechLang: 'ar-SA' },
  { id: 'fr', nativeName: 'Français', badge: 'FR', dir: 'ltr', speechLang: 'fr-FR' },
  { id: 'en', nativeName: 'English', badge: 'EN', dir: 'ltr', speechLang: 'en-US' },
  { id: 'es', nativeName: 'Español', badge: 'ES', dir: 'ltr', speechLang: 'es-ES' },
  { id: 'it', nativeName: 'Italiano', badge: 'IT', dir: 'ltr', speechLang: 'it-IT' },
  { id: 'de', nativeName: 'Deutsch', badge: 'DE', dir: 'ltr', speechLang: 'de-DE' },
  { id: 'nl', nativeName: 'Nederlands', badge: 'NL', dir: 'ltr', speechLang: 'nl-NL' }
];

const LANG_STORAGE_KEY = 'bayda_ui_lang';

export function isUiLocale(val: string | null | undefined): val is UiLocale {
  return UI_LANGUAGES.some((l) => l.id === val);
}

export function loadSavedLocale(): UiLocale {
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    return isUiLocale(v) ? v : 'ar';
  } catch {
    return 'ar';
  }
}

export function saveLocale(locale: UiLocale): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, locale);
  } catch {
    /* ignore storage limits */
  }
}

export function getLangMeta(locale: UiLocale): LanguageOption {
  return UI_LANGUAGES.find((l) => l.id === locale) ?? UI_LANGUAGES[0];
}

const MESSAGES = {
  ar: {
    navLab: 'المختبر', navLearn: 'المسار التعليمي', navDocs: 'التوثيق', navSponsor: 'الدعم والشراكة',
    heroTitle: 'مختبر البرمجة باللهجات المغاربية والأمازيغية',
    heroSub: '13 حزمة لهجة · مقارنة ثنائية فورية · استوديو أطفال متكيّف · يعمل دون إنترنت',
    installBtn: 'تثبيت', settingsBtn: 'الإعدادات', cmdBtn: 'أوامر سريعة', zenEnter: 'وضع التركيز', zenExit: 'إنهاء التركيز',
    themeToggle: 'تبديل المظهر', langSelect: 'اختر لغة الواجهة', aboutBtn: 'حول المشروع والرخصة',
    dialectLabel: 'اختر اللهجة', scriptLabel: 'نظام الكتابة', packInstall: 'تنزيل الحزمة', packInstalled: 'مثبّتة',
    packManager: 'مدير الحزم', packBuiltIn: 'مثال مدمج', packFull: 'حزمة كاملة',
    targetLabel: 'لغة الهدف', compareLabel: 'مقارنة مع', compareOff: 'بدون مقارنة',
    modeLabel: 'المستوى', modeKid: 'طفل', modeBeginner: 'مبتدئ', modePro: 'محترف',
    autoRun: 'تشغيل تلقائي', run: 'تشغيل الكود', running: 'جارٍ التشغيل...', share: 'مشاركة رابط',
    saveNotebook: 'حفظ في دفتري', showDict: 'إظهار المعجم', hideDict: 'إخفاء المعجم',
    editorTitle: 'محرر الشيفرة بلهجتك', outputTitle: 'شاشة التنفيذ', transpiledTitle: 'الكود المترجَم',
    reset: 'إعادة المثال', copy: 'نسخ', copied: 'تم النسخ', download: 'تحميل', speakOut: 'قراءة النتيجة صوتياً',
    clearOut: 'مسح المخرجات', tabDict: 'المعجم والقاموس', tabNotebook: 'دفتري', searchDict: 'ابحث في الكلمات أو المفردات...',
    filterBeginner: 'مبتدئ', filterAll: 'الكل', suggestWord: '+ اقترح كلمة', exportNb: 'تصدير JSON', importNb: 'استيراد JSON',
    kidRobot: 'مغامرة الروبوت', kidBlocks: 'باني الكتل', kidStories: 'مهام القصص', kidGames: 'الألعاب الذكية', kidLessons: 'دروس البداية',
    kidGateTitle: 'تحقّق المعلم أو الولي', kidGatePrompt: 'للخروج من وضع الطفل، أجب عن المسألة:', kidGateWrong: 'الإجابة غير صحيحة، حاول مجدداً.',
    setEditor: 'المحرر', setAudio: 'الصوت', setAccess: 'الوصول', setData: 'البيانات والإحصاءات',
    setFontSize: 'حجم الخط', setLineNums: 'أرقام الأسطر', setWordWrap: 'التفاف النص', setAutoBrackets: 'إغلاق الأقواس تلقائياً',
    setTts: 'النطق الصوتي (TTS)', setSoundFx: 'المؤثرات الصوتية', setThemeMode: 'وضع الإضاءة',
    setContrast: 'تباين عالٍ', setDyslexic: 'خط عسر القراءة', setColorBlind: 'ألوان متوافقة لعمى الألوان', setReduceMotion: 'تقليل الحركة', setParentGate: 'قفل الخروج من وضع الطفل',
    errTitle: 'تحليل الخطأ للمبتدئ', errHintBtn: 'تلميح إضافي', errFixBtn: 'تطبيق التصحيح المقترح',
    cmdPlaceholder: 'ابحث عن أمر، لهجة، لغة هدف، أو كلمة مفتاحية...', cmdEmpty: 'لا توجد نتائج مطابقة',
    statsRuns: 'مرات التشغيل', statsSolved: 'دروس مكتملة', statsDue: 'بطاقات للمراجعة', statsPacks: 'حزم مثبّتة',
    shortcutsTitle: 'اختصارات لوحة المفاتيح', footerMobile: 'نسخة الجوال', offlineReady: 'المختبر جاهز للعمل دون إنترنت'
  },
  fr: {
    navLab: 'Laboratoire', navLearn: 'Parcours', navDocs: 'Documentation', navSponsor: 'Soutien',
    heroTitle: 'Programmez dans votre dialecte maghrébin et amazigh',
    heroSub: '13 packs dialectaux · Comparaison double cible · Studio enfant adaptatif · PWA hors-ligne',
    installBtn: 'Installer', settingsBtn: 'Paramètres', cmdBtn: 'Palette (Ctrl+K)', zenEnter: 'Mode focus', zenExit: 'Quitter focus',
    themeToggle: 'Changer de thème', langSelect: 'Langue de l’interface', aboutBtn: 'À propos et licence',
    dialectLabel: 'Dialecte', scriptLabel: 'Écriture', packInstall: 'Télécharger le pack', packInstalled: 'Installé',
    packManager: 'Gestion des packs', packBuiltIn: 'Aperçu intégré', packFull: 'Pack complet',
    targetLabel: 'Cible', compareLabel: 'Comparer avec', compareOff: 'Vue simple',
    modeLabel: 'Niveau', modeKid: 'Enfant', modeBeginner: 'Débutant', modePro: 'Avancé',
    autoRun: 'Exécution auto', run: 'Exécuter', running: 'Exécution...', share: 'Partager',
    saveNotebook: 'Sauvegarder', showDict: 'Afficher dictionnaire', hideDict: 'Masquer dictionnaire',
    editorTitle: 'Éditeur dialectal', outputTitle: 'Console d’exécution', transpiledTitle: 'Code traduit',
    reset: 'Réinitialiser', copy: 'Copier', copied: 'Copié', download: 'Télécharger', speakOut: 'Lire à voix haute',
    clearOut: 'Effacer', tabDict: 'Dictionnaire', tabNotebook: 'Carnet', searchDict: 'Rechercher un mot-clé...',
    filterBeginner: 'Débutant', filterAll: 'Tout', suggestWord: '+ Proposer un mot', exportNb: 'Exporter JSON', importNb: 'Importer JSON',
    kidRobot: 'Robot 4×4', kidBlocks: 'Blocs', kidStories: 'Histoires', kidGames: 'Mini-jeux', kidLessons: 'Premiers pas',
    kidGateTitle: 'Contrôle parental', kidGatePrompt: 'Pour quitter le mode Enfant, résolvez :', kidGateWrong: 'Réponse incorrecte, réessayez.',
    setEditor: 'Éditeur', setAudio: 'Audio', setAccess: 'Accessibilité', setData: 'Données & Stats',
    setFontSize: 'Taille police', setLineNums: 'Numéros de ligne', setWordWrap: 'Retour à la ligne', setAutoBrackets: 'Fermeture auto des parenthèses',
    setTts: 'Synthèse vocale (TTS)', setSoundFx: 'Effets sonores', setThemeMode: 'Apparence',
    setContrast: 'Contraste élevé', setDyslexic: 'Police dyslexie', setColorBlind: 'Palette daltonisme', setReduceMotion: 'Réduire animations', setParentGate: 'Verrou sortie Enfant',
    errTitle: 'Diagnostic guidé', errHintBtn: 'Indice supplémentaire', errFixBtn: 'Appliquer correction',
    cmdPlaceholder: 'Rechercher une action, dialecte, cible ou mot-clé...', cmdEmpty: 'Aucun résultat',
    statsRuns: 'Exécutions', statsSolved: 'Leçons réussies', statsDue: 'Cartes à réviser', statsPacks: 'Packs installés',
    shortcutsTitle: 'Raccourcis clavier', footerMobile: 'Version mobile', offlineReady: 'Prêt pour le mode hors-ligne'
  },
  en: {
    navLab: 'Lab', navLearn: 'Learn', navDocs: 'Docs', navSponsor: 'Sponsors',
    heroTitle: 'Learn programming in your native Maghrebi & Amazigh dialect',
    heroSub: '13 dialect packs · Dual-target comparison · Adaptive kid studio · Offline-first PWA',
    installBtn: 'Install', settingsBtn: 'Settings', cmdBtn: 'Commands (Ctrl+K)', zenEnter: 'Focus mode', zenExit: 'Exit focus',
    themeToggle: 'Switch theme', langSelect: 'Interface language', aboutBtn: 'About & license',
    dialectLabel: 'Dialect', scriptLabel: 'Script', packInstall: 'Download pack', packInstalled: 'Installed',
    packManager: 'Pack Manager', packBuiltIn: 'Built-in sample', packFull: 'Full pack',
    targetLabel: 'Target', compareLabel: 'Compare with', compareOff: 'Single view',
    modeLabel: 'Mode', modeKid: 'Kid', modeBeginner: 'Beginner', modePro: 'Pro',
    autoRun: 'Auto-run', run: 'Run code', running: 'Running...', share: 'Share link',
    saveNotebook: 'Save to notebook', showDict: 'Show dictionary', hideDict: 'Hide dictionary',
    editorTitle: 'Dialect Editor', outputTitle: 'Execution Console', transpiledTitle: 'Transpiled Code',
    reset: 'Reset sample', copy: 'Copy', copied: 'Copied', download: 'Download', speakOut: 'Read output aloud',
    clearOut: 'Clear console', tabDict: 'Dictionary', tabNotebook: 'Notebook', searchDict: 'Search keywords or vocab...',
    filterBeginner: 'Beginner', filterAll: 'All', suggestWord: '+ Suggest word', exportNb: 'Export JSON', importNb: 'Import JSON',
    kidRobot: 'Robot 4×4', kidBlocks: 'Blocks', kidStories: 'Stories', kidGames: 'Mini-Games', kidLessons: 'Starter Lessons',
    kidGateTitle: 'Parent / Teacher Check', kidGatePrompt: 'To exit Kid Mode, solve:', kidGateWrong: 'Incorrect answer, try again.',
    setEditor: 'Editor', setAudio: 'Audio', setAccess: 'Accessibility', setData: 'Data & Stats',
    setFontSize: 'Font size', setLineNums: 'Line numbers', setWordWrap: 'Word wrap', setAutoBrackets: 'Auto-close brackets',
    setTts: 'Text-to-Speech (TTS)', setSoundFx: 'Sound effects', setThemeMode: 'Theme mode',
    setContrast: 'High contrast', setDyslexic: 'Dyslexia font', setColorBlind: 'Color-blind safe', setReduceMotion: 'Reduce motion', setParentGate: 'Kid exit math lock',
    errTitle: 'Guided Error Explainer', errHintBtn: 'Extra clue', errFixBtn: 'Apply suggested fix',
    cmdPlaceholder: 'Search command, dialect, target language, or keyword...', cmdEmpty: 'No matching results',
    statsRuns: 'Total runs', statsSolved: 'Lessons solved', statsDue: 'Due cards', statsPacks: 'Installed packs',
    shortcutsTitle: 'Keyboard shortcuts', footerMobile: 'Mobile edition', offlineReady: 'Lab ready for offline use'
  },
  es: {
    navLab: 'Laboratorio', navLearn: 'Aprender', navDocs: 'Documentación', navSponsor: 'Apoyo',
    heroTitle: 'Programa en tu dialecto magrebí y amazigh',
    heroSub: '13 paquetes · Comparación dual · Estudio infantil adaptativo · PWA sin conexión',
    installBtn: 'Instalar', settingsBtn: 'Ajustes', cmdBtn: 'Comandos (Ctrl+K)', zenEnter: 'Modo enfoque', zenExit: 'Salir de enfoque',
    themeToggle: 'Cambiar tema', langSelect: 'Idioma de interfaz', aboutBtn: 'Acerca de y licencia',
    dialectLabel: 'Dialecto', scriptLabel: 'Escritura', packInstall: 'Descargar paquete', packInstalled: 'Instalado',
    packManager: 'Gestor de paquetes', packBuiltIn: 'Muestra base', packFull: 'Paquete completo',
    targetLabel: 'Destino', compareLabel: 'Comparar con', compareOff: 'Vista única',
    modeLabel: 'Nivel', modeKid: 'Infantil', modeBeginner: 'Principiante', modePro: 'Pro',
    autoRun: 'Auto-ejecutar', run: 'Ejecutar', running: 'Ejecutando...', share: 'Compartir',
    saveNotebook: 'Guardar nota', showDict: 'Mostrar diccionario', hideDict: 'Ocultar diccionario',
    editorTitle: 'Editor dialectal', outputTitle: 'Consola de salida', transpiledTitle: 'Código traducido',
    reset: 'Restablecer', copy: 'Copiar', copied: 'Copiado', download: 'Descargar', speakOut: 'Leer resultado',
    clearOut: 'Limpiar', tabDict: 'Diccionario', tabNotebook: 'Cuaderno', searchDict: 'Buscar palabra clave...',
    filterBeginner: 'Inicial', filterAll: 'Todo', suggestWord: '+ Sugerir palabra', exportNb: 'Exportar JSON', importNb: 'Importar JSON',
    kidRobot: 'Robot 4×4', kidBlocks: 'Bloques', kidStories: 'Historias', kidGames: 'Minijuegos', kidLessons: 'Primeros pasos',
    kidGateTitle: 'Control docente/familiar', kidGatePrompt: 'Para salir del modo infantil, resuelve:', kidGateWrong: 'Incorrecto, inténtalo otra vez.',
    setEditor: 'Editor', setAudio: 'Audio', setAccess: 'Accesibilidad', setData: 'Datos y Stats',
    setFontSize: 'Tamaño fuente', setLineNums: 'Números de línea', setWordWrap: 'Ajuste de línea', setAutoBrackets: 'Cierre automático',
    setTts: 'Lectura por voz (TTS)', setSoundFx: 'Efectos de sonido', setThemeMode: 'Tema visual',
    setContrast: 'Alto contraste', setDyslexic: 'Fuente dislexia', setColorBlind: 'Paleta daltónica', setReduceMotion: 'Reducir movimiento', setParentGate: 'Bloqueo modo infantil',
    errTitle: 'Explicación guiada', errHintBtn: 'Pista extra', errFixBtn: 'Aplicar corrección',
    cmdPlaceholder: 'Buscar acción, dialecto, lenguaje o palabra...', cmdEmpty: 'Sin resultados',
    statsRuns: 'Ejecuciones', statsSolved: 'Lecciones', statsDue: 'Por repasar', statsPacks: 'Paquetes',
    shortcutsTitle: 'Atajos de teclado', footerMobile: 'Versión móvil', offlineReady: 'Listo sin conexión'
  },
  it: {
    navLab: 'Laboratorio', navLearn: 'Percorso', navDocs: 'Documentazione', navSponsor: 'Sostegno',
    heroTitle: 'Programma nel tuo dialetto maghrebino e amazigh',
    heroSub: '13 pacchetti · Confronto doppio · Studio bambini adattivo · PWA offline',
    installBtn: 'Installa', settingsBtn: 'Impostazioni', cmdBtn: 'Comandi (Ctrl+K)', zenEnter: 'Modalità focus', zenExit: 'Esci da focus',
    themeToggle: 'Cambia tema', langSelect: 'Lingua interfaccia', aboutBtn: 'Info e licenza',
    dialectLabel: 'Dialetto', scriptLabel: 'Scrittura', packInstall: 'Scarica pacchetto', packInstalled: 'Installato',
    packManager: 'Gestore pacchetti', packBuiltIn: 'Esempio base', packFull: 'Pacchetto completo',
    targetLabel: 'Linguaggio', compareLabel: 'Confronta con', compareOff: 'Vista singola',
    modeLabel: 'Livello', modeKid: 'Bambini', modeBeginner: 'Principiante', modePro: 'Pro',
    autoRun: 'Esegui auto', run: 'Esegui', running: 'Esecuzione...', share: 'Condividi',
    saveNotebook: 'Salva nel quaderno', showDict: 'Mostra dizionario', hideDict: 'Nascondi dizionario',
    editorTitle: 'Editor dialettale', outputTitle: 'Console di uscita', transpiledTitle: 'Codice tradotto',
    reset: 'Ripristina', copy: 'Copia', copied: 'Copiato', download: 'Scarica', speakOut: 'Leggi risultato',
    clearOut: 'Pulisci', tabDict: 'Dizionario', tabNotebook: 'Quaderno', searchDict: 'Cerca parola chiave...',
    filterBeginner: 'Base', filterAll: 'Tutto', suggestWord: '+ Suggerisci parola', exportNb: 'Esporta JSON', importNb: 'Importa JSON',
    kidRobot: 'Robot 4×4', kidBlocks: 'Blocchi', kidStories: 'Storie', kidGames: 'Minigiochi', kidLessons: 'Prime lezioni',
    kidGateTitle: 'Verifica adulto', kidGatePrompt: 'Per uscire dalla modalità bambini, risolvi:', kidGateWrong: 'Risposta errata, riprova.',
    setEditor: 'Editor', setAudio: 'Audio', setAccess: 'Accessibilità', setData: 'Dati e Stats',
    setFontSize: 'Dimensione testo', setLineNums: 'Numeri riga', setWordWrap: 'A capo automatico', setAutoBrackets: 'Parentesi automatiche',
    setTts: 'Sintesi vocale (TTS)', setSoundFx: 'Effetti sonori', setThemeMode: 'Aspetto',
    setContrast: 'Alto contrasto', setDyslexic: 'Font dislessia', setColorBlind: 'Colori daltonici', setReduceMotion: 'Riduci animazioni', setParentGate: 'Blocco uscita bambini',
    errTitle: 'Guida all’errore', errHintBtn: 'Altro indizio', errFixBtn: 'Applica correzione',
    cmdPlaceholder: 'Cerca comando, dialetto, linguaggio o parola...', cmdEmpty: 'Nessun risultato',
    statsRuns: 'Esecuzioni', statsSolved: 'Lezioni', statsDue: 'Da ripassare', statsPacks: 'Pacchetti',
    shortcutsTitle: 'Scorciatoie tastiera', footerMobile: 'Edizione mobile', offlineReady: 'Pronto offline'
  },
  de: {
    navLab: 'Labor', navLearn: 'Lernpfad', navDocs: 'Doku', navSponsor: 'Förderung',
    heroTitle: 'Programmiere in deinem maghrebinischen & amazighischen Dialekt',
    heroSub: '13 Dialektpakete · Dualer Vergleich · Adaptives Kinderstudio · Offline-PWA',
    installBtn: 'Installieren', settingsBtn: 'Einstellungen', cmdBtn: 'Befehle (Ctrl+K)', zenEnter: 'Fokusmodus', zenExit: 'Fokus beenden',
    themeToggle: 'Design wechseln', langSelect: 'Oberflächensprache', aboutBtn: 'Über & Lizenz',
    dialectLabel: 'Dialekt', scriptLabel: 'Schrift', packInstall: 'Paket laden', packInstalled: 'Installiert',
    packManager: 'Paketmanager', packBuiltIn: 'Basisbeispiel', packFull: 'Vollpaket',
    targetLabel: 'Zielsprache', compareLabel: 'Vergleichen mit', compareOff: 'Einzelansicht',
    modeLabel: 'Modus', modeKid: 'Kind', modeBeginner: 'Anfänger', modePro: 'Profi',
    autoRun: 'Auto-Start', run: 'Ausführen', running: 'Läuft...', share: 'Link teilen',
    saveNotebook: 'Im Notizbuch sichern', showDict: 'Wörterbuch zeigen', hideDict: 'Wörterbuch verbergen',
    editorTitle: 'Dialekt-Editor', outputTitle: 'Ausgabekonsole', transpiledTitle: 'Übersetzter Code',
    reset: 'Zurücksetzen', copy: 'Kopieren', copied: 'Kopiert', download: 'Laden', speakOut: 'Vorlesen',
    clearOut: 'Leeren', tabDict: 'Wörterbuch', tabNotebook: 'Notizbuch', searchDict: 'Schlüsselwort suchen...',
    filterBeginner: 'Anfänger', filterAll: 'Alle', suggestWord: '+ Wort vorschlagen', exportNb: 'JSON exportieren', importNb: 'JSON importieren',
    kidRobot: 'Roboter 4×4', kidBlocks: 'Blöcke', kidStories: 'Geschichten', kidGames: 'Minispiele', kidLessons: 'Erste Schritte',
    kidGateTitle: 'Eltern-/Lehrerkontrolle', kidGatePrompt: 'Zum Verlassen lösen:', kidGateWrong: 'Falsche Antwort, erneut versuchen.',
    setEditor: 'Editor', setAudio: 'Audio', setAccess: 'Barrierefreiheit', setData: 'Daten & Stats',
    setFontSize: 'Schriftgröße', setLineNums: 'Zeilennummern', setWordWrap: 'Zeilenumbruch', setAutoBrackets: 'Klammern schließen',
    setTts: 'Sprachausgabe (TTS)', setSoundFx: 'Soundeffekte', setThemeMode: 'Farbschema',
    setContrast: 'Hoher Kontrast', setDyslexic: 'Legasthenie-Schrift', setColorBlind: 'Farbschwäche-Modus', setReduceMotion: 'Weniger Bewegung', setParentGate: 'Kindersicherung',
    errTitle: 'Fehlerhilfe', errHintBtn: 'Weiterer Hinweis', errFixBtn: 'Korrektur anwenden',
    cmdPlaceholder: 'Befehl, Dialekt, Zielsprache oder Wort suchen...', cmdEmpty: 'Keine Treffer',
    statsRuns: 'Ausführungen', statsSolved: 'Gelöste Lektionen', statsDue: 'Fällige Karten', statsPacks: 'Installierte Pakete',
    shortcutsTitle: 'Tastenkürzel', footerMobile: 'Mobilversion', offlineReady: 'Offline bereit'
  },
  nl: {
    navLab: 'Lab', navLearn: 'Leerpad', navDocs: 'Documentatie', navSponsor: 'Steun',
    heroTitle: 'Programmeer in je Maghrebijnse en Amazigh-dialect',
    heroSub: '13 dialectpakketten · Dubbele vergelijking · Adaptieve kinderstudio · Offline PWA',
    installBtn: 'Installeren', settingsBtn: 'Instellingen', cmdBtn: 'Commando’s (Ctrl+K)', zenEnter: 'Focusmodus', zenExit: 'Focus sluiten',
    themeToggle: 'Thema wisselen', langSelect: 'Interfacetaal', aboutBtn: 'Over & licentie',
    dialectLabel: 'Dialect', scriptLabel: 'Schrift', packInstall: 'Pakket downloaden', packInstalled: 'Geïnstalleerd',
    packManager: 'Pakketbeheer', packBuiltIn: 'Basisvoorbeeld', packFull: 'Volledig pakket',
    targetLabel: 'Doeltaal', compareLabel: 'Vergelijk met', compareOff: 'Enkele weergave',
    modeLabel: 'Niveau', modeKid: 'Kind', modeBeginner: 'Beginner', modePro: 'Pro',
    autoRun: 'Auto-uitvoeren', run: 'Uitvoeren', running: 'Bezig...', share: 'Link delen',
    saveNotebook: 'Opslaan in schrift', showDict: 'Woordenboek tonen', hideDict: 'Woordenboek verbergen',
    editorTitle: 'Dialect-editor', outputTitle: 'Uitvoerconsole', transpiledTitle: 'Vertaalde code',
    reset: 'Herstellen', copy: 'Kopiëren', copied: 'Gekopieerd', download: 'Downloaden', speakOut: 'Voorlezen',
    clearOut: 'Wissen', tabDict: 'Woordenboek', tabNotebook: 'Schrift', searchDict: 'Zoek trefwoord...',
    filterBeginner: 'Basis', filterAll: 'Alles', suggestWord: '+ Woord voorstellen', exportNb: 'JSON exporteren', importNb: 'JSON importeren',
    kidRobot: 'Robot 4×4', kidBlocks: 'Blokken', kidStories: 'Verhalen', kidGames: 'Minigames', kidLessons: 'Startlessen',
    kidGateTitle: 'Ouder-/docentencheck', kidGatePrompt: 'Los op om de kindermodus te verlaten:', kidGateWrong: 'Onjuist antwoord, probeer opnieuw.',
    setEditor: 'Editor', setAudio: 'Audio', setAccess: 'Toegankelijkheid', setData: 'Data & Stats',
    setFontSize: 'Lettergrootte', setLineNums: 'Regelnummers', setWordWrap: 'Regelafbreking', setAutoBrackets: 'Haakjes sluiten',
    setTts: 'Spraak (TTS)', setSoundFx: 'Geluidseffecten', setThemeMode: 'Thema',
    setContrast: 'Hoog contrast', setDyslexic: 'Dyslexie-lettertype', setColorBlind: 'Kleurenblind-modus', setReduceMotion: 'Minder beweging', setParentGate: 'Kinderslot',
    errTitle: 'Foutuitleg', errHintBtn: 'Extra tip', errFixBtn: 'Suggestie toepassen',
    cmdPlaceholder: 'Zoek commando, dialect, doeltaal of woord...', cmdEmpty: 'Geen resultaten',
    statsRuns: 'Uitvoeringen', statsSolved: 'Opgeloste lessen', statsDue: 'Te herhalen', statsPacks: 'Pakketten',
    shortcutsTitle: 'Sneltoetsen', footerMobile: 'Mobiele versie', offlineReady: 'Offline klaar'
  }
} as const;

export type I18nKey = keyof typeof MESSAGES.ar;

export function t(locale: UiLocale, key: I18nKey): string {
  const dict = MESSAGES[locale] ?? MESSAGES.ar;
  return dict[key] ?? MESSAGES.ar[key];
}

export function getAllLocaleIds(): UiLocale[] {
  return UI_LANGUAGES.map((l) => l.id);
}

export function getLocaleKeys(): I18nKey[] {
  return Object.keys(MESSAGES.ar) as I18nKey[];
}

export function verifyLocaleCompleteness(): { ok: boolean; missing: Array<{ locale: UiLocale; key: string }> } {
  const baseKeys = getLocaleKeys();
  const missing: Array<{ locale: UiLocale; key: string }> = [];
  for (const lang of UI_LANGUAGES) {
    const dict = MESSAGES[lang.id] as Record<string, string>;
    for (const k of baseKeys) {
      if (typeof dict[k] !== 'string' || dict[k].trim().length === 0) {
        missing.push({ locale: lang.id, key: k });
      }
    }
  }
  return { ok: missing.length === 0, missing };
}


export const CLASSROOM_MESSAGES = {
  ar: {
    roleStudent: 'متعلّم', roleTeacher: 'مدرّس', roleProjector: 'السبورة',
    teacherNotes: 'ملاحظات المدرّس', lockEditor: 'قفل المحرر', unlockEditor: 'فتح المحرر',
    saveSession: 'حفظ الجلسة JSON', openSession: 'فتح جلسة JSON', shareSession: 'رابط الجلسة',
    teacherPresenting: 'أنا أشرح', teacherPracticing: 'أنا أتعلم',
    exitProjector: 'إنهاء عرض السبورة', offlineSession: 'جلسة محلية أوفلاين',
    downloadAllPacks: 'تنزيل كل الحزم (13)', showTranslated: 'عرض الكود المترجَم', hideTranslated: 'إخفاء الكود المترجَم',
    statusMode: 'الوضع', statusStep: 'الخطوة', editorLockedBanner: 'المحرر مقفل مؤقتاً من طرف المدرّس أثناء الشرح',
    copyQrLink: 'نسخ رابط الحصة', qrBtn: 'رمز QR', qrModalTitle: 'مسح رمز الحصة أوفلاين', downloadQrSvg: 'تنزيل SVG'
  },
  fr: {
    roleStudent: 'Élève', roleTeacher: 'Enseignant', roleProjector: 'Projecteur',
    teacherNotes: 'Notes prof', lockEditor: 'Verrouiller', unlockEditor: 'Déverrouiller',
    saveSession: 'Sauver session JSON', openSession: 'Ouvrir session JSON', shareSession: 'Lien session',
    teacherPresenting: 'J’explique', teacherPracticing: 'Je pratique',
    exitProjector: 'Quitter projecteur', offlineSession: 'Session locale hors-ligne',
    downloadAllPacks: 'Télécharger les 13 packs', showTranslated: 'Voir code traduit', hideTranslated: 'Masquer code traduit',
    statusMode: 'Mode', statusStep: 'Étape', editorLockedBanner: 'Éditeur verrouillé temporairement par l’enseignant',
    copyQrLink: 'Copier le lien de séance', qrBtn: 'Code QR', qrModalTitle: 'Scanner la séance hors-ligne', downloadQrSvg: 'Télécharger SVG'
  },
  en: {
    roleStudent: 'Learner', roleTeacher: 'Teacher', roleProjector: 'Projector',
    teacherNotes: 'Teacher notes', lockEditor: 'Lock editor', unlockEditor: 'Unlock editor',
    saveSession: 'Save session JSON', openSession: 'Open session JSON', shareSession: 'Session link',
    teacherPresenting: 'Presenting', teacherPracticing: 'Practicing',
    exitProjector: 'Exit projector', offlineSession: 'Offline local session',
    downloadAllPacks: 'Download all 13 packs', showTranslated: 'Show translated code', hideTranslated: 'Hide translated code',
    statusMode: 'Mode', statusStep: 'Step', editorLockedBanner: 'Editor temporarily locked by the teacher',
    copyQrLink: 'Copy class link', qrBtn: 'QR Code', qrModalTitle: 'Scan Classroom Session Offline', downloadQrSvg: 'Download SVG'
  },
  es: {
    roleStudent: 'Alumno', roleTeacher: 'Docente', roleProjector: 'Proyector',
    teacherNotes: 'Notas docente', lockEditor: 'Bloquear editor', unlockEditor: 'Desbloquear editor',
    saveSession: 'Guardar sesión JSON', openSession: 'Abrir sesión JSON', shareSession: 'Enlace sesión',
    teacherPresenting: 'Explicando', teacherPracticing: 'Practicando',
    exitProjector: 'Salir de proyector', offlineSession: 'Sesión local sin conexión',
    downloadAllPacks: 'Descargar 13 paquetes', showTranslated: 'Ver código traducido', hideTranslated: 'Ocultar código traducido',
    statusMode: 'Modo', statusStep: 'Paso', editorLockedBanner: 'Editor bloqueado temporalmente por el docente',
    copyQrLink: 'Copiar enlace de clase', qrBtn: 'Código QR', qrModalTitle: 'Escanear sesión sin conexión', downloadQrSvg: 'Descargar SVG'
  },
  it: {
    roleStudent: 'Studente', roleTeacher: 'Docente', roleProjector: 'Proiettore',
    teacherNotes: 'Note docente', lockEditor: 'Blocca editor', unlockEditor: 'Sblocca editor',
    saveSession: 'Salva sessione JSON', openSession: 'Apri sessione JSON', shareSession: 'Link sessione',
    teacherPresenting: 'Spiego', teacherPracticing: 'Pratico',
    exitProjector: 'Esci da proiettore', offlineSession: 'Sessione locale offline',
    downloadAllPacks: 'Scarica tutti i 13 pacchetti', showTranslated: 'Mostra codice tradotto', hideTranslated: 'Nascondi codice tradotto',
    statusMode: 'Modalità', statusStep: 'Passo', editorLockedBanner: 'Editor bloccato temporaneamente dal docente',
    copyQrLink: 'Copia link lezione', qrBtn: 'Codice QR', qrModalTitle: 'Scansiona sessione offline', downloadQrSvg: 'Scarica SVG'
  },
  de: {
    roleStudent: 'Lernend', roleTeacher: 'Lehrkraft', roleProjector: 'Beamer',
    teacherNotes: 'Lehrernotizen', lockEditor: 'Editor sperren', unlockEditor: 'Editor entsperren',
    saveSession: 'Sitzung JSON', openSession: 'Sitzung öffnen', shareSession: 'Sitzungslink',
    teacherPresenting: 'Ich erkläre', teacherPracticing: 'Ich übe',
    exitProjector: 'Beamer beenden', offlineSession: 'Lokale Offline-Sitzung',
    downloadAllPacks: 'Alle 13 Pakete laden', showTranslated: 'Übersetzten Code zeigen', hideTranslated: 'Übersetzten Code verbergen',
    statusMode: 'Modus', statusStep: 'Schritt', editorLockedBanner: 'Editor vorübergehend durch Lehrkraft gesperrt',
    copyQrLink: 'Klassenlink kopieren', qrBtn: 'QR-Code', qrModalTitle: 'Sitzung offline scannen', downloadQrSvg: 'SVG laden'
  },
  nl: {
    roleStudent: 'Leerling', roleTeacher: 'Docent', roleProjector: 'Beamer',
    teacherNotes: 'Docentnotities', lockEditor: 'Editor vergrendelen', unlockEditor: 'Editor ontgrendelen',
    saveSession: 'Sessie JSON', openSession: 'Sessie openen', shareSession: 'Sessielink',
    teacherPresenting: 'Ik leg uit', teacherPracticing: 'Ik oefen',
    exitProjector: 'Beamer sluiten', offlineSession: 'Lokale offline sessie',
    downloadAllPacks: 'Alle 13 pakketten', showTranslated: 'Vertaalde code tonen', hideTranslated: 'Vertaalde code verbergen',
    statusMode: 'Modus', statusStep: 'Stap', editorLockedBanner: 'Editor tijdelijk vergrendeld door docent',
    copyQrLink: 'Klaslink kopiëren', qrBtn: 'QR-code', qrModalTitle: 'Klas-sessie offline scannen', downloadQrSvg: 'SVG downloaden'
  }
} as const;
export type ClassroomMsgKey = keyof typeof CLASSROOM_MESSAGES.ar;
export function tc(locale: UiLocale, key: ClassroomMsgKey): string {
  return CLASSROOM_MESSAGES[locale][key] || CLASSROOM_MESSAGES.ar[key];
}
