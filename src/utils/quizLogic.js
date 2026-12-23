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
