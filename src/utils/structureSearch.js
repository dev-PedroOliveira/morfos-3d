/**
 * Busca de estruturas do atlas (função pura, sem React).
 *
 * Ordem: nome exato > início do nome > palavra inteira > início de palavra > meio de palavra.
 * Bolsas, fáscias, ramos e linfonodos ficam atrás da peça principal, a menos que sejam pedidos.
 * A tolerância a erro de digitação só entra quando a busca normal não acha nada.
 */
import { BONE_LANDMARKS_BY_BASE_NAME } from '../data/boneLandmarks.js';

export const SEARCH_RESULT_LIMIT = 12;

/** Nomes usuais e siglas que não aparecem no nome da peça. Alvos = id sem `.l`/`.r`. */
export const SEARCH_ALIASES = [
  // Ossos
  { terms: ['rótula', 'kneecap', 'knee cap'], targets: ['Patella'] },
  { terms: ['omoplata', 'shoulder blade'], targets: ['Scapula'] },
  { terms: ['collarbone', 'collar bone'], targets: ['Clavicle'] },
  { terms: ['shin bone', 'shinbone', 'canela'], targets: ['Tibia'] },
  { terms: ['thigh bone', 'osso da coxa'], targets: ['Femur'] },
  { terms: ['perônio', 'peroneu'], targets: ['Fibula'] },
  { terms: ['cúbito'], targets: ['Ulna'] },
  { terms: ['jaw', 'jawbone'], targets: ['Mandible'] },
  { terms: ['heel bone', 'osso do calcanhar'], targets: ['Calcaneus'] },
  { terms: ['ilíaco', 'osso ilíaco', 'coxal', 'osso coxal', 'ílio', 'ilium'], targets: ['Hip bone'] },
  { terms: ['tailbone'], targets: ['Coccyx'] },
  { terms: ['esterno', 'sternum'], targets: ['Body of sternum', 'Manubrium of sternum'] },
  {
    terms: ['coluna lombar', 'lumbar spine'],
    targets: [1, 2, 3, 4, 5].map((n) => `Vertebra L${n}`),
  },
  {
    terms: ['coluna torácica', 'thoracic spine'],
    targets: Array.from({ length: 12 }, (_, i) => `Vertebra T${i + 1}`),
  },
  {
    terms: ['coluna cervical', 'cervical spine'],
    targets: ['Atlas (C1)', 'Axis (C2)', ...[3, 4, 5, 6, 7].map((n) => `Vertebra C${n}`)],
  },
  // Músculos e tendões
  { terms: ['tendão de Aquiles', 'Achilles tendon', 'tendão calcanear'], targets: ['Calcaneal tendon'] },
  { terms: ['ECOM', 'ECM', 'SCM'], targets: ['Sternocleidomastoid muscle'] },
  {
    terms: ['quadríceps', 'quadríceps femoral', 'quadriceps femoris', 'quads'],
    targets: ['Rectus femoris muscle', 'Vastus lateralis muscle', 'Vastus medialis muscle', 'Vastus intermedius muscle'],
  },
  {
    terms: ['isquiotibiais', 'hamstrings', 'posteriores da coxa'],
    targets: ['Long head of biceps femoris', 'Short head of biceps femoris', 'Semitendinosus muscle', 'Semimembranosus muscle'],
  },
  {
    terms: ['bíceps', 'biceps', 'bíceps braquial', 'biceps brachii'],
    targets: ['Long head of biceps brachii', 'Short head of biceps brachii'],
  },
  {
    terms: ['panturrilha', 'tríceps sural', 'triceps surae', 'calf'],
    targets: ['Medial head of gastrocnemius', 'Lateral head of gastrocnemius', 'Soleus muscle'],
  },
  {
    terms: ['manguito rotador', 'rotator cuff'],
    targets: ['Supraspinatus muscle', 'Infraspinatus muscle', 'Teres minor muscle', 'Subscapularis muscle'],
  },
  { terms: ['iliopsoas'], targets: ['Iliacus muscle', 'Psoas major'] },
  { terms: ['banda iliotibial', 'IT band'], targets: ['Iliotibial tract'] },
  { terms: ['fáscia plantar', 'plantar fascia'], targets: ['Plantar aponeurosis'] },
  // Órgãos
  { terms: ['coração', 'heart', 'cor'], targets: ['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium'] },
  {
    terms: ['pulmão', 'lung'],
    targets: [
      'Superior lobe of right lung', 'Middle lobe of right lung', 'Inferior lobe of right lung',
      'Superior lobe of left lung', 'Inferior lobe of left lung',
    ],
  },
  { terms: ['adrenal', 'adrenal gland'], targets: ['Suprarenal gland'] },
  { terms: ['hipófise', 'pituitária', 'pituitary'], targets: ['Adenohypophysis', 'Neurohypophysis'] },
  { terms: ['colédoco', 'common bile duct'], targets: ['Bile duct'] },
  { terms: ['apêndice', 'appendix'], targets: ['Vermiform appendix'] },
  { terms: ['esophagus'], targets: ['Oesophagus'] },
  { terms: ['windpipe'], targets: ['Trachea'] },
  { terms: ['faringe', 'pharynx'], targets: ['Nasopharynx', 'Oropharynx', 'Laryngopharynx'] },
  { terms: ['laringe', 'larynx'], targets: ['Thyroid cartilage', 'Cricoid cartilage', 'Epiglottis', 'Arytenoid cartilage'] },
  {
    terms: ['intestino grosso', 'large intestine'],
    targets: ['Ascending colon', 'Transverse colon', 'Descending colon', 'Sigmoid colon'],
  },
  { terms: ['intestino delgado', 'small intestine'], targets: ['Duodenum', 'Jejunum'] },
  { terms: ['tímpano', 'eardrum'], targets: ['Tympanic membrane'] },
  { terms: ['amígdala', 'tonsil'], targets: ['Palatine tonsil', 'Amygdaloid body'] },
  // Vasos
  { terms: ['VCI', 'IVC'], targets: ['Inferior vena cava (abdominal part)', 'Inferior vena cava (thoracic part)'] },
  { terms: ['VCS', 'SVC'], targets: ['Superior vena cava'] },
  {
    terms: ['ACM', 'MCA'],
    targets: ['Middle cerebral artery (M1-segment)', 'Middle cerebral artery (M3-segment)', 'Middle cerebral artery (M3 segment)'],
  },
  { terms: ['ACA'], targets: ['Anterior cerebral artery'] },
  { terms: ['ACP', 'PCA'], targets: ['Posterior cerebral artery'] },
  { terms: ['ACI', 'ICA'], targets: ['Internal carotid artery'] },
  { terms: ['ACE', 'ECA'], targets: ['External carotid artery'] },
  { terms: ['ACD', 'RCA'], targets: ['Right coronary artery'] },
  { terms: ['AMS', 'SMA'], targets: ['Superior mesenteric artery'] },
  { terms: ['AMI', 'IMA'], targets: ['Inferior mesenteric artery'] },
  {
    terms: ['DA', 'ADA', 'LAD', 'descendente anterior', 'left anterior descending'],
    targets: ['Anterior interventricular artery'],
  },
  { terms: ['veia porta', 'portal vein'], targets: ['Hepatic portal vein'] },
  { terms: ['celiac trunk'], targets: ['Coeliac trunk'] },
  // Nervos
  { terms: ['nervo ciático', 'ciático', 'sciatic'], targets: ['Sciatic nerve'] },
  { terms: ['nervo fibular', 'nervo peroneal', 'peroneal nerve'], targets: ['Common fibular nerve', 'Deep fibular nerve', 'Superficial fibular nerve'] },
];

const words = (text) => text.split(' ').filter(Boolean);
const STOPWORDS = new Set(words('de do da dos das e o a os as of the and em no na'));
/** Palavras de categoria: precisam casar, mas não tiram a exatidão do nome. */
const GENERIC = new Set(
  words('musculo muscle musculus osso bone os glandula gland arteria artery veia vein vena nervo nerve nervus'),
);
const SECONDARY = new Set(
  words(
    'bolsa bursa bursae fascia bainha sheath ramo branch rami ramus linfonodo node nodi nodo retinaculo retinaculum septo septum divisao division raiz root nucleo nucleus',
  ),
);
const TYPE_WORDS = {
  skeletal: 'osso bone',
  muscular: 'musculo muscle',
  organs: 'orgao organ',
  vascular: 'vaso vessel',
  nervous: '',
};
const SYSTEM_BONUS = { skeletal: 6, muscular: 6, organs: 6, vascular: 3, nervous: 3 };
const LOOSE_WORDS = new Set([
  ...words('esquerd direit left right sinister sinistra sinistrum dexter dextra dextrum'),
  ...words(Object.values(TYPE_WORDS).join(' ')),
]);

const TIER = { exact: 100, start: 80, word: 60, prefix: 40, infix: 20 };
/** Termos corretos que o modelo não tem: corrigir levaria à peça errada (útero → úmero). */
const NOT_IN_MODEL = new Set(
  words('utero uterus uterino ovario ovary vagina menisco meniscus ligamento cruzado cruciate ligament'),
);
const MIN_INFIX_LENGTH = 4;
const MIN_FUZZY_LENGTH = 4;

export function normalizeSearchText(text) {
  return (text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Reduz plural e gênero do lado; vale igual para o índice e para a consulta. */
function stem(word) {
  if (/^(esquerd|direit)[oa]s?$/.test(word)) return word.replace(/[oa]s?$/, '');
  if (word === 'rins') return 'rim';
  if (word.length < 4 || /(ss|us|is|ps)$/.test(word)) {
    return word.length > 4 && /[ae]is$/.test(word) ? word.replace(/is$/, 'l') : word;
  }
  if (word.endsWith('oes')) return word.replace(/oes$/, 'ao');
  if (word.endsWith('ns') && word.length > 4) return word.replace(/ns$/, 'm');
  if (/[rz]es$/.test(word) && word.length > 5) return word.slice(0, -2);
  if (word.endsWith('ies') && word.length > 5) return word.replace(/ies$/, 'y');
  return word.endsWith('s') ? word.slice(0, -1) : word;
}

function tokenize(text) {
  const raw = words(normalizeSearchText(text));
  const kept = raw.filter((word) => !STOPWORDS.has(word));
  return (kept.length > 0 ? kept : raw).map(stem);
}

const isSide = (token) =>
  /^(esquerd|direit|left|right|sinist(er|ra|rum)|dext(er|ra|rum))$/.test(token);

function coreOf(tokens) {
  const core = tokens.filter((token) => !isSide(token) && !GENERIC.has(token));
  return core.length > 0 ? core : tokens;
}

function makeField(tokens) {
  return { tokens, core: coreOf(tokens) };
}

/** "Nervo Isquiático (Ciático)" vira o nome inteiro, "Nervo Isquiático" e "Ciático". */
function nameFields(name) {
  if (!name) return [];
  const variants = new Set([name]);
  const inside = [...name.matchAll(/\(([^)]*)\)/g)].map((match) => match[1]);
  if (inside.length > 0) {
    variants.add(name.replace(/\([^)]*\)/g, ' '));
    inside.forEach((part) => variants.add(part));
  }
  // `partial`: o trecho entre parênteses é complemento, não o começo do nome
  return [...variants]
    .map((variant) => ({ ...makeField(tokenize(variant)), partial: inside.includes(variant) }))
    .filter((field) => field.tokens.length > 0);
}

const baseIdOf = (id) => id.replace(/\.[lr]$/, '');

const ALIAS_FIELDS_BY_ID = new Map();
for (const { terms, targets } of SEARCH_ALIASES) {
  targets.forEach((target, order) => {
    const fields = ALIAS_FIELDS_BY_ID.get(target) ?? [];
    terms.forEach((term) => {
      const tokens = words(normalizeSearchText(term))
        .filter((word, _, all) => all.length === 1 || !STOPWORDS.has(word))
        .map(stem);
      fields.push({ ...makeField(tokens), alias: true, order, label: term });
    });
    ALIAS_FIELDS_BY_ID.set(target, fields);
  });
}

/**
 * Prepara o catálogo uma vez; a consulta depois só compara palavras.
 * `labSpecimens` acrescenta as peças do Laboratório e os pins de cada uma.
 */
export function buildSearchIndex(
  catalog,
  landmarksByBone = BONE_LANDMARKS_BY_BASE_NAME,
  labSpecimens = [],
) {
  const vocabulary = new Map();
  const learn = (text) => {
    for (const word of (text ?? '').split(/[^\p{L}\p{N}]+/u)) {
      const normalized = normalizeSearchText(word);
      if (normalized.length < MIN_FUZZY_LENGTH) continue;
      const key = stem(normalized);
      const shown = word.toLowerCase();
      // Entre singular e plural, mostra a forma mais curta
      if (!vocabulary.has(key) || shown.length < vocabulary.get(key).length) vocabulary.set(key, shown);
    }
  };

  const entries = [];
  const organIds = new Set(catalog.filter((item) => item.system === 'organs').map((item) => item.id));
  for (const item of catalog) {
    if (item.id.startsWith('?')) continue; // peças sem nome legível no modelo
    // A cartilagem corniculada existe nas duas camadas: na busca, fica a de órgãos
    if (item.system === 'skeletal' && organIds.has(item.id)) continue;
    const names = [item.names?.pt, item.names?.en, item.names?.la].filter(Boolean);
    const nameTokens = names.map(tokenize);
    const sides = nameTokens.flat().filter(isSide);
    const isSecondary = nameTokens.some((tokens) => tokens.some((token) => SECONDARY.has(token)));
    const loose = new Set([
      ...sides,
      ...(isSecondary ? [] : words(TYPE_WORDS[item.system] ?? '')),
    ]);
    const base = baseIdOf(item.id);
    const aliasFields = ALIAS_FIELDS_BY_ID.get(base) ?? [];
    names.forEach(learn);
    aliasFields.forEach((field) => learn(field.label));

    const common = { item, loose, isSecondary, position: entries.length };
    entries.push({
      ...common,
      landmark: null,
      fields: [...names.flatMap(nameFields), ...aliasFields],
    });

    if (item.system !== 'skeletal') continue;
    for (const landmark of landmarksByBone[base] ?? []) {
      const landmarkNames = Object.values(landmark.names ?? {}).filter(Boolean);
      landmarkNames.forEach(learn);
      entries.push({
        ...common,
        landmark,
        loose: new Set([...loose, ...nameTokens.flat()]),
        fields: landmarkNames.flatMap(nameFields),
      });
    }
  }

  for (const specimen of labSpecimens) {
    const titles = Object.values(specimen.title ?? {}).filter(Boolean);
    titles.forEach(learn);
    entries.push({
      item: { id: specimen.id, system: null, names: specimen.title },
      specimen,
      loose: new Set(),
      isSecondary: false,
      position: entries.length,
      fields: titles.flatMap(nameFields),
    });

    // O nome da peça ajuda a achar o pin ("ducto cístico fígado"), mas sozinho não o traz
    const context = [...titles, ...Object.values(specimen.subtitle ?? {})].filter(Boolean);
    const loose = new Set(context.flatMap(tokenize));
    for (const pin of specimen.pins ?? []) {
      const pinNames = Object.values(pin.names ?? {}).filter(Boolean);
      pinNames.forEach(learn);
      entries.push({
        item: pin,
        specimen,
        pin,
        loose,
        isSecondary: false,
        position: entries.length,
        fields: pinNames.flatMap(nameFields),
      });
    }
  }
  return { entries, vocabulary };
}

function tokenLevel(queryToken, field) {
  let level = 0;
  for (const token of field.tokens) {
    if (token === queryToken) return 3;
    if (level < 2 && token.startsWith(queryToken)) level = 2;
    else if (
      level < 1 &&
      !field.alias &&
      queryToken.length >= MIN_INFIX_LENGTH &&
      token.includes(queryToken)
    ) {
      level = 1;
    }
  }
  return level;
}

function startsWithTokens(core, queryCore) {
  return (
    queryCore.length <= core.length &&
    queryCore.every((token, i) =>
      i === queryCore.length - 1 ? core[i].startsWith(token) : core[i] === token,
    )
  );
}

function scoreField(field, entry, query) {
  let lowest = 3;
  let matchedName = false;
  for (const token of query.tokens) {
    const level = tokenLevel(token, field);
    if (level > 0) {
      matchedName = true;
      lowest = Math.min(lowest, level);
    } else if (!entry.loose.has(token)) return -1;
  }
  if (!matchedName && !query.onlyLoose) return -1;

  let score;
  if (field.core.length === query.core.length && query.core.every((token, i) => token === field.core[i])) {
    score = TIER.exact;
  } else if (!query.onlyGeneric && !field.partial && startsWithTokens(field.core, query.core)) {
    score = TIER.start;
  } else score = lowest === 3 ? TIER.word : lowest === 2 ? TIER.prefix : TIER.infix;

  score -= Math.min(Math.max(field.core.length - query.core.length, 0), 8);
  if (field.alias) score -= field.order * 0.1;
  // Casou só pela categoria ("osso"): quem tem a palavra no nome vem antes
  if (!matchedName) score -= 10;
  return score;
}

function rank(index, tokens) {
  const query = {
    tokens,
    core: coreOf(tokens),
    // "musculo" sozinho pede a categoria, não nomes que começam assim ("Musculofrênica")
    onlyGeneric: tokens.every((token) => GENERIC.has(token)),
    onlyLoose: tokens.every((token) => LOOSE_WORDS.has(token)),
    wantsSecondary: tokens.some((token) => SECONDARY.has(token)),
  };
  const bestByItem = new Map();
  for (const entry of index.entries) {
    let score = -1;
    for (const field of entry.fields) score = Math.max(score, scoreField(field, entry, query));
    if (score < 0) continue;
    // Pins também têm `system`, mas o bônus é só do Corpo Inteiro
    if (!entry.specimen) score += SYSTEM_BONUS[entry.item.system] ?? 0;
    if (entry.landmark) score -= 3;
    else if (entry.isSecondary && !query.wantsSecondary) score -= 50;
    const current = bestByItem.get(entry.item);
    if (!current || score > current.score) {
      bestByItem.set(entry.item, { ...entry, score });
    }
  }
  return [...bestByItem.values()].sort((a, b) => b.score - a.score || a.position - b.position);
}

/** Distância de edição contando troca de letras vizinhas como um erro só. */
export function editDistance(a, b, max = Infinity) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let beforePrevious = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        current[j] = Math.min(current[j], beforePrevious[j - 2] + 1);
      }
    }
    if (Math.min(...current) > max) return max + 1;
    beforePrevious = previous;
    previous = current;
  }
  return previous[b.length];
}

function closestWords(token, vocabulary) {
  if (token.length < MIN_FUZZY_LENGTH || /\d/.test(token)) return [];
  const max = token.length >= 8 ? 2 : 1;
  const found = [];
  for (const word of vocabulary.keys()) {
    let distance = editDistance(token, word, max);
    // Palavra ainda sendo digitada: compara com o começo do termo
    if (distance > max && token.length >= 6 && word.length > token.length) {
      distance = editDistance(token, word.slice(0, token.length), max) + 0.5;
    }
    if (distance <= max + 0.5) found.push({ word, distance });
  }
  // Empate fica na ordem do vocabulário, que lê o português primeiro
  found.sort((a, b) => a.distance - b.distance);
  return found.slice(0, 5).map(({ word }) => word);
}

function correct(index, tokens) {
  const known = (token) =>
    LOOSE_WORDS.has(token) ||
    index.entries.some((entry) => entry.fields.some((field) => tokenLevel(token, field) > 0));
  if (tokens.some((token) => NOT_IN_MODEL.has(token) && !known(token))) return null;
  let candidates = [[]];
  let changed = false;
  for (const token of tokens) {
    let options = [token];
    if (!known(token)) {
      options = closestWords(token, index.vocabulary);
      changed = true;
    }
    candidates = candidates.flatMap((prefix) => options.map((option) => [...prefix, option])).slice(0, 25);
  }
  if (!changed) return null;
  for (const candidate of candidates) {
    const ranked = rank(index, candidate);
    if (ranked.length > 0) {
      return { ranked, text: candidate.map((token) => index.vocabulary.get(token) ?? token).join(' ') };
    }
  }
  return null;
}

/**
 * @returns {{results: Array<{item: object, landmark: object|null, specimen: object|null, pin: object|null}>, total: number, suggestion: string|null}}
 * `specimen` só vem em resultado do Laboratório; com `pin` nulo, é a própria peça.
 * `suggestion` vem preenchida quando os resultados são do termo corrigido.
 */
export function searchStructures(index, text, limit = SEARCH_RESULT_LIMIT) {
  const tokens = tokenize(text);
  if (tokens.length === 0) return { results: [], total: 0, suggestion: null };
  let ranked = rank(index, tokens);
  let suggestion = null;
  if (ranked.length === 0) {
    const corrected = correct(index, tokens);
    if (corrected) {
      ranked = corrected.ranked;
      suggestion = corrected.text;
    }
  }
  return {
    results: ranked
      .slice(0, limit)
      .map(({ item, landmark = null, specimen = null, pin = null }) => ({ item, landmark, specimen, pin })),
    total: ranked.length,
    suggestion,
  };
}
