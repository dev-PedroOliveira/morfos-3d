/**
 * Entity Linking anatômico leve no frontend (IA → 3D).
 * Cruza texto gerado pelo Tutor IA com acidentes ósseos, pins do laboratório
 * e estruturas do catálogo 3D usando lookup de n-grams (O(N * maxWords), sem regex pesada).
 */

const MIN_TERM_LENGTH = 4;
// Cobre os nomes mais longos do catálogo: um nome cortado viraria link para outra estrutura.
const MAX_NGRAM_WORDS = 10;

const AMBIGUOUS_SINGLE_TERMS = new Set([
  // PT
  'osso',
  'ossos',
  'musculo',
  'musculos',
  'nervo',
  'nervos',
  'arteria',
  'arterias',
  'veia',
  'veias',
  'vaso',
  'vasos',
  'orgao',
  'orgaos',
  'ligamento',
  'ligamentos',
  'tendao',
  'tendoes',
  'cartilagem',
  'cartilagens',
  'articulacao',
  'articulacoes',
  'pele',
  'cabeca',
  'corpo',
  'colo',
  'ramo',
  'ramos',
  'arco',
  'face',
  'faces',
  'borda',
  'bordas',
  'margem',
  'sulco',
  'crista',
  'fossa',
  'forame',
  'canal',
  'base',
  'apice',
  'lado',
  'parte',
  'regiao',
  'sistema',
  'tecido',
  'parede',
  'camada',
  'fascia',
  'bursa',
  'bolsa',
  'seio',
  'lobo',
  'corno',
  'raiz',
  'tronco',
  'plexo',
  'ganglio',
  'processo',
  'tuberculo',
  'espinha',
  'linha',
  'incisura',
  // EN
  'bone',
  'bones',
  'muscle',
  'muscles',
  'nerve',
  'nerves',
  'artery',
  'arteries',
  'vein',
  'veins',
  'vessel',
  'vessels',
  'organ',
  'organs',
  'ligament',
  'ligaments',
  'tendon',
  'tendons',
  'cartilage',
  'joint',
  'joints',
  'skin',
  'head',
  'body',
  'neck',
  'branch',
  'branches',
  'arch',
  'surface',
  'border',
  'margin',
  'groove',
  'crest',
  'foramen',
  'canal',
  'apex',
  'side',
  'part',
  'region',
  'system',
  'tissue',
  'wall',
  'layer',
  'sinus',
  'lobe',
  'horn',
  'root',
  'trunk',
  'plexus',
  'ganglion',
  'process',
  'tubercle',
  'spine',
  'line',
  'notch',
  // LA
  'os',
  'ossa',
  'musculus',
  'musculi',
  'nervus',
  'nervi',
  'arteriae',
  'vena',
  'venae',
  'vas',
  'vasa',
  'organum',
  'ligamentum',
  'tendo',
  'cartilago',
  'articulatio',
  'caput',
  'collum',
  'corpus',
  'ramus',
  'arcus',
  'facies',
  'margo',
  'sulcus',
  'crista',
  'canalis',
  'basis',
  'pars',
  'regio',
]);

const SIDE_TOKENS_LEFT = new Set([
  'esquerdo',
  'esquerda',
  'esquerdos',
  'esquerdas',
  'left',
  'sinister',
  'sinistra',
  'sinistrum',
]);
const SIDE_TOKENS_RIGHT = new Set([
  'direito',
  'direita',
  'direitos',
  'direitas',
  'right',
  'dexter',
  'dextra',
  'dextrum',
]);

const GENERIC_PREFIX_TOKENS = new Set([
  'musculo',
  'musculos',
  'musculus',
  'musculi',
  'muscle',
  'muscles',
  'osso',
  'ossos',
  'os',
  'bone',
]);

const CATEGORY_PREFIX_TO_SYSTEM = {
  osso: 'skeletal',
  ossos: 'skeletal',
  os: 'skeletal',
  bone: 'skeletal',
  bones: 'skeletal',
  musculo: 'muscular',
  musculos: 'muscular',
  musculus: 'muscular',
  musculi: 'muscular',
  muscle: 'muscular',
  muscles: 'muscular',
  arteria: 'vascular',
  arterias: 'vascular',
  arteriae: 'vascular',
  artery: 'vascular',
  arteries: 'vascular',
  veia: 'vascular',
  veias: 'vascular',
  vena: 'vascular',
  venae: 'vascular',
  vein: 'vascular',
  veins: 'vascular',
  vaso: 'vascular',
  vasos: 'vascular',
  vessel: 'vascular',
  vessels: 'vascular',
  nervo: 'nervous',
  nervos: 'nervous',
  nervus: 'nervous',
  nervi: 'nervous',
  nerve: 'nervous',
  nerves: 'nervous',
  plexo: 'nervous',
  plexus: 'nervous',
  orgao: 'organs',
  orgaos: 'organs',
  organ: 'organs',
  organs: 'organs',
  organum: 'organs',
  glandula: 'organs',
  gland: 'organs',
};

const FUNCTION_WORDS = new Set(
  (
    'a o as os um uma e ou de do da dos das em no na nos nas ao aos pelo pela pelos pelas com por para ' +
    'entre sobre sob que se como quando ate desde seu sua seus suas este esta esse essa ' +
    'the an and or of in on at to by with from for between over under as is are its this that than'
  ).split(' '),
);

// Palavras que podem ficar entre a estrutura e o lado: "do lado esquerdo", "à direita", "on the left"
const SIDE_CONNECTORS = new Set(['a', 'do', 'no', 'lado', 'on', 'of', 'the']);
const SIDE_CONJUNCTIONS = new Set(['e', 'ou', 'and', 'or']);

// Adjetivos que, colados a um nome, indicam outra estrutura ("artéria braquial" ≠ "artéria braquial profunda")
const QUALIFIERS = new Set(
  (
    'profundo profunda superficial anterior posterior lateral medial superior inferior ' +
    'interno interna externo externa intermedio intermedia medio media maior menor longo longa ' +
    'curto curta comum proprio propria acessorio acessoria recorrente circunflexo circunflexa ' +
    'maximo minimo deep profunda internal external intermediate middle greater lesser major minor ' +
    'long short common proper accessory recurrent circumflex'
  ).split(' '),
);
// "medial ao fêmur", "lateral to the tibia": posição, não parte do nome
const POSITION_WORDS = new Set(['a', 'ao', 'aos', 'as', 'to']);

const EXTRA_STRUCTURE_ALIASES = [
  {
    system: 'skeletal',
    match: /hip bone|osso do quadril|os coxae/i,
    aliases: ['osso iliaco', 'osso coxal', 'os coxae', 'ilio', 'ilium'],
  },
];

export function normalizeAnatomyText(value) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function detectStructureSide(structure) {
  if (!structure) return null;
  const id = String(structure.id || '').toLowerCase();
  if (id.endsWith('.l') || id.endsWith('_l') || id.includes('.l_')) return 'left';
  if (id.endsWith('.r') || id.endsWith('_r') || id.includes('.r_')) return 'right';

  const names = [structure.names?.pt, structure.names?.en, structure.names?.la]
    .filter(Boolean)
    .map(normalizeAnatomyText);

  for (const name of names) {
    const tokens = name.split(' ');
    if (tokens.some((tok) => SIDE_TOKENS_LEFT.has(tok))) return 'left';
    if (tokens.some((tok) => SIDE_TOKENS_RIGHT.has(tok))) return 'right';
  }
  return null;
}

function getBodySide(structure) {
  const suffix = /[._]([lr])$/i.exec(String(structure?.id ?? ''))?.[1]?.toLowerCase();
  return suffix ? (suffix === 'l' ? 'left' : 'right') : null;
}

function stripIdSide(id) {
  return String(id).replace(/[._][lr]$/i, '');
}

function sideOfToken(token) {
  if (!token) return null;
  if (SIDE_TOKENS_LEFT.has(token.norm)) return 'left';
  if (SIDE_TOKENS_RIGHT.has(token.norm)) return 'right';
  return null;
}

function stripSideTokens(normalized) {
  if (!normalized) return '';
  const tokens = normalized.split(' ').filter(
    (tok) => !SIDE_TOKENS_LEFT.has(tok) && !SIDE_TOKENS_RIGHT.has(tok),
  );
  return tokens.join(' ').trim();
}

function getDisplayLabel(names, language) {
  if (!names) return '';
  return names[language] ?? names.pt ?? names.en ?? names.la ?? '';
}

function expandLandmarkVariants(normalized) {
  const variants = new Set([normalized]);
  const words = normalized.split(' ');

  // Variação simples singular/plural na primeira palavra (ex.: condilo <-> condilos, trocanter <-> trocanteres)
  if (words.length >= 2) {
    const first = words[0];
    const rest = words.slice(1).join(' ');
    if (first.endsWith('s') && first.length > 4) {
      variants.add(`${first.slice(0, -1)} ${rest}`);
    } else if (first.endsWith('r') && first.length >= 5) {
      variants.add(`${first}es ${rest}`);
    } else if (!first.endsWith('s')) {
      variants.add(`${first}s ${rest}`);
    }
  }
  return [...variants];
}

function isTermValid(normalized, { allowShortLandmark = false } = {}) {
  if (!normalized || normalized.length < MIN_TERM_LENGTH) return false;
  const words = normalized.split(' ');
  if (words.length > MAX_NGRAM_WORDS) return false;
  if (words.length === 1 && AMBIGUOUS_SINGLE_TERMS.has(normalized)) {
    return false;
  }
  if (!allowShortLandmark && words.every((w) => AMBIGUOUS_SINGLE_TERMS.has(w))) {
    return false;
  }
  return true;
}

function stripGenericPrefix(normalized) {
  if (!normalized) return '';
  const words = normalized.split(' ');
  if (words.length >= 2 && GENERIC_PREFIX_TOKENS.has(words[0])) {
    return words.slice(1).join(' ').trim();
  }
  return '';
}

/**
 * Constrói o índice de termos anatômicos clicáveis para a conversa atual.
 */
export function buildAnatomyLinkIndex({
  catalog = [],
  selectedStructure = null,
  landmarks = [],
  labSpecimen = null,
  labGuideItems = null,
  labExamMode = false,
  revealedLabPinIds = null,
  anatomyLanguage,
  language = 'pt',
} = {}) {
  const displayLanguage = anatomyLanguage ?? language;
  const termMap = new Map();
  let maxWords = 1;

  const selectedId = selectedStructure?.id ?? null;
  // Só o sufixo do id (.l/.r) é lado do corpo; "Ventrículo Esquerdo" é parte do nome.
  const contextSide = getBodySide(selectedStructure);
  // termo sem lado -> Map(estrutura-base -> { system, left, right, midline, ... })
  const variantMap = new Map();
  const ambiguousTerms = new Set();

  const registerTerm = (normalized, entry, { allowOverride = false } = {}) => {
    const existing = termMap.get(normalized);
    if (existing) {
      if (entry.priority > existing.priority) {
        termMap.set(normalized, entry);
      } else if (entry.priority === existing.priority && allowOverride) {
        termMap.set(normalized, entry);
      }
      return;
    }
    termMap.set(normalized, entry);
    const wordCount = normalized.split(' ').length;
    if (wordCount > maxWords) maxWords = wordCount;
  };

  // 1. Acidentes anatômicos da estrutura dona da resposta (prioridade máxima = 30)
  if (Array.isArray(landmarks)) {
    for (const landmark of landmarks) {
      if (!landmark?.id || !landmark.names) continue;
      const label = getDisplayLabel(landmark.names, displayLanguage);
      const entry = {
        kind: 'landmark',
        id: landmark.id,
        label,
        landmark,
        ownerStructure: selectedStructure ?? null,
        priority: 30,
      };
      for (const raw of [landmark.names.pt, landmark.names.en, landmark.names.la]) {
        const norm = normalizeAnatomyText(raw);
        if (!isTermValid(norm, { allowShortLandmark: true })) continue;
        for (const variant of expandLandmarkVariants(norm)) {
          if (isTermValid(variant, { allowShortLandmark: true })) {
            registerTerm(variant, entry);
          }
        }
      }
    }
  }

  // 2. Modo Laboratório: itens do roteiro canônico (ou fallback para specimen.pins)
  if (labSpecimen) {
    // No Laboratório, a peça ou pin em foco não vira link para outro pin de mesmo nome
    const labSelfTerms = new Set(
      [selectedStructure?.names?.pt, selectedStructure?.names?.en, selectedStructure?.names?.la]
        .map(normalizeAnatomyText)
        .flatMap((norm) => [norm, stripSideTokens(norm)])
        .filter(Boolean),
    );
    const pins =
      Array.isArray(labGuideItems) && labGuideItems.length > 0
        ? labGuideItems
        : Array.isArray(labSpecimen.pins)
          ? labSpecimen.pins
          : [];
    for (const pin of pins) {
      if (!pin?.id || pin.id === selectedId) continue;
      if (labExamMode && !revealedLabPinIds?.has(pin.id)) continue;

      const label = getDisplayLabel(pin.names, displayLanguage);
      const entry = {
        kind: 'labPin',
        id: pin.id,
        label,
        pin,
        priority: 20,
      };
      for (const raw of [pin.names?.pt, pin.names?.en, pin.names?.la]) {
        const norm = normalizeAnatomyText(raw);
        if (!isTermValid(norm)) continue;
        if (labSelfTerms.has(norm)) continue;
        registerTerm(norm, entry);
      }
    }
    return { termMap, maxWords };
  }

  // 3. Modo Atlas: estruturas do catálogo 3D
  const registerVariant = (term, baseKey, data, entry, slot) => {
    if (!isTermValid(term)) return;
    const wordCount = term.split(' ').length;
    if (wordCount > maxWords) maxWords = wordCount;
    let bases = variantMap.get(term);
    if (!bases) {
      bases = new Map();
      variantMap.set(term, bases);
    }
    const base = bases.get(baseKey) ?? { ...data };
    // Um nome completo vale mais que a forma abreviada da mesma estrutura
    base.abbreviated = Boolean(base.abbreviated && data.abbreviated);
    if (entry && !base[slot]) base[slot] = entry;
    bases.set(baseKey, base);
  };

  if (Array.isArray(catalog)) {
    for (const structure of catalog) {
      if (!structure?.id || !structure.names) continue;

      const { system } = structure;
      const bodySide = getBodySide(structure);
      const side = bodySide ?? detectStructureSide(structure);
      const slot = side ?? 'midline';
      const entry = {
        kind: 'structure',
        id: structure.id,
        label: getDisplayLabel(structure.names, displayLanguage),
        structure,
        side,
        priority: 15,
      };
      const baseKey = `${system}:${
        side ? stripSideTokens(normalizeAnatomyText(stripIdSide(structure.id))) : structure.id
      }`;
      // Lado que faz parte do nome ("Átrio Esquerdo") só vale se estiver escrito no texto
      const data = { system, needsExplicitSide: Boolean(side && !bodySide), abbreviated: false };
      const shortData = { ...data, abbreviated: true };

      for (const raw of [structure.names.pt, structure.names.en, structure.names.la]) {
        const norm = normalizeAnatomyText(raw);
        if (!norm) continue;
        if (isTermValid(norm)) {
          const existing = termMap.get(norm);
          if (existing?.kind === 'structure' && existing.id !== structure.id) {
            ambiguousTerms.add(norm);
          }
          registerTerm(norm, entry);
        }

        const base = stripSideTokens(norm);
        registerVariant(base, baseKey, data, entry, slot);

        // "cabeça longa do músculo bíceps braquial" -> "cabeça longa do bíceps braquial"
        const compact = base.replace(/\b(d[aeo]s?) musculos? /g, '$1 ');
        if (compact !== base) registerVariant(compact, baseKey, data, entry, slot);

        // Nome específico sem prefixo genérico (ex.: "musculo piriforme" -> "piriforme")
        const withoutPrefix = stripGenericPrefix(base);
        if (withoutPrefix.length >= 5) {
          registerVariant(withoutPrefix, baseKey, shortData, entry, slot);
        }

        // Músculo que o modelo só tem em partes (bíceps, tríceps, trapézio...): o nome inteiro
        // fica reservado sem link, para não abrir outra estrutura nem uma parte ao acaso.
        if (system === 'muscular') {
          const whole =
            base.match(/ d[aeo]s? musculos? (.+)$/)?.[1] ??
            base.match(/(?:head|part|belly) of (.+?)(?: muscle)?$/)?.[1];
          if (whole) {
            for (const term of [whole, `musculo ${whole}`, `${whole} muscle`]) {
              registerVariant(term, `whole:${whole}`, { system, whole: true });
            }
          }
        }
      }

      // Sinônimos anatômicos consagrados (ex.: "osso ilíaco" / "ílio" -> Osso do Quadril)
      const combinedNames = `${structure.names.pt || ''} ${structure.names.en || ''} ${structure.names.la || ''}`;
      for (const aliasDef of EXTRA_STRUCTURE_ALIASES) {
        if (system === aliasDef.system && aliasDef.match.test(combinedNames)) {
          for (const alias of aliasDef.aliases) {
            registerVariant(alias, baseKey, data, entry, slot);
          }
        }
      }
    }
  }

  return { termMap, maxWords, variantMap, ambiguousTerms, contextSide };
}

/**
 * Tokeniza o texto preservando offsets exatos [start, end] no texto original.
 */
function tokenizeWithOffsets(text) {
  const tokens = [];
  const wordRegex = /[\p{L}\p{N}]+/gu;
  for (const match of text.matchAll(wordRegex)) {
    const raw = match[0];
    const start = match.index ?? 0;
    const end = start + raw.length;
    const norm = raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (norm) {
      tokens.push({ norm, start, end });
    }
  }
  return tokens;
}

const ADJACENT_GAP = /^[\s-]+$/;
const SIDE_GAP = /^[\s(/-]+$/;

/** Lados escritos junto da estrutura: "escafoide esquerdo", "left femur", "fêmur (direito e esquerdo)". */
function findWrittenSides(text, tokens, start, end) {
  const joined = (a, b) =>
    Boolean(tokens[a] && tokens[b]) && SIDE_GAP.test(text.slice(tokens[a].end, tokens[b].start));
  const sides = new Set();
  let consumedEnd = end;
  let direct = false;

  const collect = (from, step) => {
    let k = from;
    sides.add(sideOfToken(tokens[k]));
    // "direito e esquerdo", "direito/esquerdo"
    const next = k + step;
    const link = (a, b) => (step > 0 ? joined(a, b) : joined(b, a));
    if (!link(k, next)) return;
    if (sideOfToken(tokens[next])) sides.add(sideOfToken(tokens[next]));
    else if (
      SIDE_CONJUNCTIONS.has(tokens[next].norm) &&
      link(next, next + step) &&
      sideOfToken(tokens[next + step])
    ) {
      sides.add(sideOfToken(tokens[next + step]));
    }
  };

  if (joined(start - 1, start) && sideOfToken(tokens[start - 1])) {
    direct = true;
    collect(start - 1, -1);
  }

  let k = end;
  while (k < end + 4 && joined(k - 1, k) && SIDE_CONNECTORS.has(tokens[k].norm)) k += 1;
  if (joined(k - 1, k) && sideOfToken(tokens[k])) {
    if (k === end) {
      direct = true;
      if (ADJACENT_GAP.test(text.slice(tokens[k - 1].end, tokens[k].start))) consumedEnd = k + 1;
    }
    collect(k, 1);
  }
  return { sides, direct, consumedEnd };
}

/** O lado aparece antes do nome ou na mesma frase? Uma frase seguinte não muda o lado desta. */
function mentionsSideUpToSentenceEnd(text, tokens, end, side) {
  const from = tokens[end - 1].end;
  const stop = /[.!?]\s+\p{Lu}/u.exec(text.slice(from));
  const limit = stop ? from + stop.index : text.length;
  return tokens.some((token) => token.start < limit && sideOfToken(token) === side);
}

/**
 * Decide o destino do trecho tokens[start, end).
 * undefined: o trecho não é um termo conhecido (tente um menor).
 * { entry: null }: é um nome anatômico, mas sem destino seguro; o trecho todo fica sem link.
 */
function resolveSpan(text, tokens, start, end, index) {
  const { termMap, variantMap, ambiguousTerms, contextSide } = index;
  const span = tokens.slice(start, end);
  const term = span.map((t) => t.norm).join(' ');
  if (span.length === 1 && AMBIGUOUS_SINGLE_TERMS.has(term)) return undefined;

  const direct = termMap.get(term);
  if (direct?.kind === 'labPin') return { entry: direct, end };

  // O lado pode já estar dentro do trecho ("fêmur direito"): lê a partir do nome, para ver "e esquerdo"
  const nameStart = span.length > 1 && sideOfToken(span[0]) ? start + 1 : start;
  const nameEnd = end - nameStart > 1 && sideOfToken(tokens[end - 1]) ? end - 1 : end;
  const written = findWrittenSides(text, tokens, nameStart, nameEnd);
  if (direct?.kind === 'landmark') {
    const ownerSide = getBodySide(direct.ownerStructure);
    const conflict = ownerSide && [...written.sides].some((side) => side !== ownerSide);
    return { entry: conflict ? null : direct, end };
  }

  const bases = span.some(sideOfToken) ? null : variantMap?.get(term);
  if (!direct && !bases) return undefined;

  const isAdjacent = (a, b) =>
    Boolean(tokens[a] && tokens[b]) && ADJACENT_GAP.test(text.slice(tokens[a].end, tokens[b].start));
  const previous = isAdjacent(start - 1, start) ? tokens[start - 1].norm : null;
  const next = isAdjacent(end - 1, end) ? tokens[end].norm : null;
  const afterNext = isAdjacent(end, end + 1) ? tokens[end + 1].norm : null;

  // Prefixo de categoria restringe o sistema ("osso ilíaco" nunca abre o Músculo Ilíaco).
  // Antes do termo, "os" é o artigo em português, não o latim para osso.
  const requiredSystem =
    CATEGORY_PREFIX_TO_SYSTEM[span[0].norm] ??
    (previous && previous !== 'os' ? CATEGORY_PREFIX_TO_SYSTEM[previous] : null) ??
    null;

  // O termo é só um pedaço de um nome maior que o catálogo não tem
  const isFragment =
    (QUALIFIERS.has(next) && !POSITION_WORDS.has(afterNext)) || QUALIFIERS.has(previous);

  if (direct) {
    if (requiredSystem && direct.structure.system !== requiredSystem) return undefined;
    const unsafe =
      isFragment ||
      ambiguousTerms?.has(term) ||
      (direct.side && [...written.sides].some((side) => side !== direct.side));
    if (unsafe) return { entry: null, end };
    // Sem lado no nome (estrutura mediana): segue para a checagem de homônimos abaixo
    if (direct.side) return { entry: direct, end };
  }
  if (!bases) return undefined;

  let candidates = [...bases.values()];
  if (requiredSystem) candidates = candidates.filter((base) => base.system === requiredSystem);
  if (candidates.length === 0) return undefined;
  const real = candidates.filter((base) => !base.whole);
  candidates = candidates.filter(
    (base) => !base.whole || !real.some((other) => other.system === base.system),
  );

  const none = { entry: null, end: written.consumedEnd };
  if (isFragment || candidates.length !== 1 || candidates[0].whole) return none;
  const [base] = candidates;

  if (base.abbreviated) {
    // "braquial" sozinho é o músculo; em "fáscia braquial" ou "frontal lobe" é adjetivo de outra coisa
    const previousIsPartOfName =
      previous &&
      !FUNCTION_WORDS.has(previous) &&
      !CATEGORY_PREFIX_TO_SYSTEM[previous] &&
      !sideOfToken(tokens[start - 1]);
    const nextIsNoun =
      next && AMBIGUOUS_SINGLE_TERMS.has(next) && !FUNCTION_WORDS.has(next) &&
      CATEGORY_PREFIX_TO_SYSTEM[next] !== base.system;
    if (previousIsPartOfName || nextIsNoun) return none;
  }

  if (base.midline) {
    return written.direct ? none : { entry: base.midline, end };
  }
  if (written.sides.size > 1) return none;
  if (written.sides.size === 1) {
    const [side] = written.sides;
    return { entry: base[side] ?? null, end: written.consumedEnd };
  }
  // Sem lado junto do nome: usa o do contexto, desde que o texto não fale do outro lado
  if (base.needsExplicitSide || !contextSide) return none;
  const opposite = contextSide === 'left' ? 'right' : 'left';
  if (mentionsSideUpToSentenceEnd(text, tokens, end, opposite)) return none;
  return { entry: base[contextSide] ?? null, end };
}

/**
 * Divide um texto plano em segmentos [{ type: 'text', value } | { type: 'entity', value, entry }].
 * `before` e `after` são o resto da linha: sem eles, "**escafoide** esquerdo" perderia o lado.
 */
export function linkAnatomyEntities(text, index, { before = '', after = '' } = {}) {
  if (!text || !index?.termMap || (index.termMap.size === 0 && !index.variantMap?.size)) {
    return [{ type: 'text', value: text }];
  }

  const line = `${before}${text}${after}`;
  const textStart = before.length;
  const textEnd = textStart + text.length;
  const tokens = tokenizeWithOffsets(line);
  const segments = [];
  let cursor = textStart;
  let i = 0;

  while (i < tokens.length && tokens[i].start < textEnd) {
    // Palavras do termo não podem atravessar pontuação
    let reach = 1;
    while (
      reach < index.maxWords &&
      i + reach < tokens.length &&
      ADJACENT_GAP.test(line.slice(tokens[i + reach - 1].end, tokens[i + reach].start))
    ) {
      reach += 1;
    }

    let result;
    for (let len = reach; len >= 1 && !result; len -= 1) {
      result = resolveSpan(line, tokens, i, i + len, index);
    }

    if (!result) {
      i += 1;
      continue;
    }

    const { start } = tokens[i];
    if (result.entry && start >= textStart) {
      // Se o nome continua em outro trecho formatado, o link fica na parte deste
      const end = Math.min(tokens[result.end - 1].end, textEnd);
      if (start > cursor) segments.push({ type: 'text', value: line.slice(cursor, start) });
      segments.push({ type: 'entity', value: line.slice(start, end), entry: result.entry });
      cursor = end;
    }
    i = result.end;
  }

  if (cursor < textEnd) {
    segments.push({ type: 'text', value: line.slice(cursor, textEnd) });
  }

  return segments;
}
