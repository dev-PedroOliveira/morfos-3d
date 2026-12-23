import { isFasciaOrBursa } from './zAnatomyCatalog.js';

export const MIN_IDENTIFY_NAMES = 4;

/**
 * Nome exibido no quiz: idioma anatômico escolhido e, se estiver vazio
 * (names.la pode ser null), o idioma da interface.
 */
export function getQuizName(entity, anatomyLanguage, uiLanguage = 'pt') {
  const names = entity?.names;
  if (!names) return '';
  const order = [names[anatomyLanguage], names[uiLanguage], names.pt, names.en, names.la];
  return order.find((name) => typeof name === 'string' && name.trim())?.trim() ?? '';
}

function nameKey(entity, anatomyLanguage, uiLanguage) {
  const name = getQuizName(entity, anatomyLanguage, uiLanguage);
  // Sem nome algum, só a própria peça conta como igual
  return name ? name.replace(/\s+/g, ' ').toLowerCase() : `id:${entity?.id}`;
}

/** Peças com o mesmo nome exibido valem a mesma resposta. */
export function isSameQuizAnswer(a, b, anatomyLanguage, uiLanguage) {
  if (!a || !b) return false;
  return (
    a.id === b.id ||
    nameKey(a, anatomyLanguage, uiLanguage) === nameKey(b, anatomyLanguage, uiLanguage)
  );
}

export function filterQuizCandidates(catalog, { system, region = null, showFascia = false }) {
  return catalog.filter(
    (item) =>
      item.system === system &&
      (!region || item.region === region) &&
      (showFascia || !isFasciaOrBursa(item.id)),
  );
}

export function canIdentify(candidates, anatomyLanguage, uiLanguage) {
  const keys = new Set();
  for (const item of candidates) {
    keys.add(nameKey(item, anatomyLanguage, uiLanguage));
    if (keys.size >= MIN_IDENTIFY_NAMES) return true;
  }
  return false;
}

export function shuffleItems(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pickDistinct(items, count, taken, anatomyLanguage, uiLanguage) {
  const picked = [];
  for (const item of items) {
    if (picked.length >= count) break;
    const key = nameKey(item, anatomyLanguage, uiLanguage);
    if (taken.has(key)) continue;
    taken.add(key);
    picked.push(item);
  }
  return picked;
}

/** Alvo mais três distratores, todos com nomes exibidos diferentes. */
export function buildQuizChoices(
  target,
  candidates,
  anatomyLanguage,
  uiLanguage,
  random = Math.random,
) {
  if (!target) return [];
  const taken = new Set([nameKey(target, anatomyLanguage, uiLanguage)]);
  const distractors = pickDistinct(
    shuffleItems(candidates, random),
    MIN_IDENTIFY_NAMES - 1,
    taken,
    anatomyLanguage,
    uiLanguage,
  );
  return shuffleItems([target, ...distractors], random);
}

/**
 * Trocar o idioma no meio da pergunta pode igualar nomes que eram diferentes.
 * Mantém as posições e troca só as opções repetidas.
 */
export function ensureDistinctChoices(choices, target, candidates, anatomyLanguage, uiLanguage) {
  if (!target || choices.length === 0) return choices;
  const taken = new Set([nameKey(target, anatomyLanguage, uiLanguage)]);
  let changed = false;
  const kept = choices.map((choice) => {
    if (choice.id === target.id) return choice;
    if (pickDistinct([choice], 1, taken, anatomyLanguage, uiLanguage).length === 1) return choice;
    changed = true;
    return null;
  });
  if (!changed) return choices;
  const spare = pickDistinct(candidates, choices.length, taken, anatomyLanguage, uiLanguage);
  return kept.map((choice) => choice ?? spare.shift()).filter(Boolean);
}

const SIDE_WORDS =
  /(?<!\p{L})(esquerd[oa]s?|direit[oa]s?|left|right|dext(?:er|ra|rum|ri|rae)|sinist(?:er|ra|rum|ri|rae))(?!\p{L})/giu;
const LEADING_NOUN =
  /^(m[úu]sculos?|ossos?|art[ée]rias?|veias?|nervos?|tend[ãa]o|musculus|musculi|os|arteria|vena|nervus)\s+/iu;
const TRAILING_NOUN = /\s+(muscles?|bones?|arter(?:y|ies)|veins?|nerves?)$/iu;

/** Formas do nome que entregam a resposta: inteiro, sem lado e sem o substantivo genérico. */
function answerForms(target) {
  const forms = new Set();
  for (const name of Object.values(target?.names ?? {})) {
    if (typeof name !== 'string' || !name.trim()) continue;
    const base = name.replace(/\([^)]*\)/g, ' ').replace(SIDE_WORDS, ' ').replace(/\s+/g, ' ').trim();
    const core = base.replace(LEADING_NOUN, '').replace(TRAILING_NOUN, '');
    forms.add(name.trim());
    for (const form of [base, core]) if (form.length >= 4) forms.add(form);
  }
  return [...forms].sort((a, b) => b.length - a.length);
}

/** Troca o nome da resposta por *** no texto das dicas. */
export function maskQuizAnswer(text, target) {
  let masked = text ?? '';
  for (const form of answerForms(target)) {
    const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    masked = masked.replace(new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`, 'giu'), '***');
  }
  return masked;
}

/** Cópias com nome neutro: o painel de corte ainda usa a posição e os limites da peça. */
export function hideQuizNames(structures, label) {
  return structures.map((item) => ({ ...item, names: { pt: label, en: label, la: label } }));
}

export const NO_INSETS = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

/**
 * Área coberta pelo painel, em px por borda. Painel largo (celular) fica embaixo;
 * estreito (desktop) fica à esquerda. Minimizado não cobre a cena.
 */
export function getQuizViewportInsets(rect, viewportWidth, viewportHeight) {
  if (!rect || !(viewportWidth > 0) || !(viewportHeight > 0)) return NO_INSETS;
  if (rect.right - rect.left > viewportWidth / 2) {
    return { ...NO_INSETS, bottom: Math.max(0, Math.round(viewportHeight - rect.top)) };
  }
  return { ...NO_INSETS, left: Math.max(0, Math.round(rect.right)) };
}

function getQuizSide(structure) {
  const suffix = /\.([lr])$/.exec(structure.id)?.[1];
  if (suffix) return suffix === 'l' ? 'left' : 'right';
  const x = structure.focusTarget?.[0] ?? 0;
  if (Math.abs(x) < 0.02) return 'middle';
  return x > 0 ? 'left' : 'right';
}

/**
 * Peças visíveis para percorrer no Localizar, de cima para baixo. Leva só a posição:
 * com o nome na lista, bastaria procurar o que a pergunta mostra.
 */
export function buildQuizPickerOptions(structures, { region = null, side = null } = {}) {
  return structures
    .filter((item) => item.focusTarget && (!region || item.region === region))
    .map((item) => ({
      id: item.id,
      region: item.region,
      side: getQuizSide(item),
      heightCm: Math.round(item.focusTarget[1] * 100),
      x: item.focusTarget[0],
    }))
    .filter((item) => !side || item.side === side)
    .sort((a, b) => b.heightCm - a.heightCm || a.x - b.x || (a.id < b.id ? -1 : 1));
}
