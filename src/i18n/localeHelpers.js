export const UI_LANGUAGES = ['pt', 'en'];
export const ANATOMY_LANGUAGES = ['pt', 'en', 'la'];

export const STORAGE_KEYS = {
  uiLanguage: 'morfos_ui_language_v1',
  anatomyLanguage: 'morfos_anatomy_language_v1',
  showLatinSubtitle: 'morfos_show_latin_subtitle_v1',
};

export function normalizeUiLanguage(value) {
  return value === 'en' ? 'en' : 'pt';
}

export function normalizeAnatomyLanguage(value) {
  if (value === 'en' || value === 'la' || value === 'pt') return value;
  return 'pt';
}

/** Primeiro idioma do navegador que o app conhece. A lista vem de fora: o Node também tem `navigator`. */
export function detectUiLanguage(languages) {
  for (const tag of languages ?? []) {
    const code = String(tag).toLowerCase().split('-')[0];
    if (UI_LANGUAGES.includes(code)) return code;
  }
  return 'pt';
}

/** Idioma escolhido pela pessoa ou, sem escolha salva, o do navegador. */
export function readStoredUiLanguage(storage = globalThis.localStorage, languages = []) {
  try {
    const raw = storage?.getItem?.(STORAGE_KEYS.uiLanguage);
    if (raw === 'pt' || raw === 'en') return raw;
  } catch {
    // ignore storage errors
  }
  return detectUiLanguage(languages);
}

/** `null` enquanto a pessoa não escolher: os nomes seguem o idioma do aplicativo. */
export function readStoredAnatomyLanguage(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(STORAGE_KEYS.anatomyLanguage);
    if (raw === 'pt' || raw === 'en' || raw === 'la') return raw;
  } catch {
    // ignore storage errors
  }
  return null;
}

export function readStoredShowLatinSubtitle(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(STORAGE_KEYS.showLatinSubtitle);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

/**
 * Resolve o nome anatômico de uma estrutura, acidente ou pin de acordo com `anatomyLanguage`.
 * Aceita tanto o objeto `{ names: { pt, en, la } }` quanto o mapa `{ pt, en, la }` diretamente.
 */
export function getAnatomyName(entityOrNames, anatomyLanguage = 'pt') {
  if (!entityOrNames) return '';
  const names =
    typeof entityOrNames === 'object' && entityOrNames.names
      ? entityOrNames.names
      : entityOrNames;
  if (typeof names === 'string') return names;
  const lang = normalizeAnatomyLanguage(anatomyLanguage);
  return names[lang] ?? names.en ?? names.pt ?? names.la ?? '';
}

/**
 * Resolve texto educacional/descritivo de acordo com `uiLanguage` (`'pt' | 'en'`).
 * Aceita string simples (legado) ou objeto `{ pt, en }` (e opcionalmente `la`).
 */
export function getLocalizedText(value, uiLanguage = 'pt') {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && !Array.isArray(value)) {
    const lang = normalizeUiLanguage(uiLanguage);
    return value[lang] ?? value.en ?? value.pt ?? '';
  }
  return '';
}

/**
 * Resolve lista de textos (ex.: `substructures`, `clinicalBullets`) de acordo com `uiLanguage`.
 * Aceita `string[]` legado ou `{ pt: string[], en: string[] }`.
 */
export function getLocalizedList(value, uiLanguage = 'pt') {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'object') {
    const lang = normalizeUiLanguage(uiLanguage);
    const list = value[lang] ?? value.en ?? value.pt ?? [];
    return Array.isArray(list) ? list.filter(Boolean) : [];
  }
  return [];
}
