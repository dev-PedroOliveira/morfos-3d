/**
 * Gera src/data/muscleLatin.js: latim e região de cada estrutura de muscles.glb.
 *
 * O latim vem das fichas (public/data/atlas/muscles-*.json) e, onde a ficha não existe
 * ou usa uma forma fora da Terminologia Anatomica (TA2), da tabela TA2_LATIN abaixo.
 * A região vem do módulo da ficha; sem ficha, de REGION_WITHOUT_ENTRY.
 * O script falha se alguma estrutura ficar sem decisão: nada é deduzido do inglês.
 *
 * Uso: node scripts/build_muscle_latin.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const OUTPUT = new URL('src/data/muscleLatin.js', ROOT);

// Conferido na TA2 v2.07. `null` = sem termo latino confiável.
const TA2_LATIN = {
  // Partes de músculos: a TA2 nomeia a parte e põe o músculo no genitivo
  'Long head of biceps brachii': 'Caput longum musculi bicipitis brachii',
  'Short head of biceps brachii': 'Caput breve musculi bicipitis brachii',
  'Long head of biceps femoris': 'Caput longum musculi bicipitis femoris',
  'Short head of biceps femoris': 'Caput breve musculi bicipitis femoris',
  'Long head of triceps brachii': 'Caput longum musculi tricipitis brachii',
  'Lateral head of triceps brachii': 'Caput laterale musculi tricipitis brachii',
  'Medial head of triceps brachii': 'Caput mediale musculi tricipitis brachii',
  'Lateral head of gastrocnemius': 'Caput laterale musculi gastrocnemii',
  'Medial head of gastrocnemius': 'Caput mediale musculi gastrocnemii',
  'Acromial part of deltoid muscle': 'Pars acromialis musculi deltoidei',
  'Clavicular part of deltoid muscle': 'Pars clavicularis musculi deltoidei',
  'Scapular spinal part of deltoid muscle': 'Pars spinalis musculi deltoidei',
  'Ascending part of trapezius muscle': 'Pars ascendens musculi trapezii',
  'Descending part of trapezius muscle': 'Pars descendens musculi trapezii',
  'Transverse part of trapezius muscle': 'Pars transversa musculi trapezii',
  'Clavicular head of pectoralis major muscle': 'Pars clavicularis musculi pectoralis majoris',
  'Sternocostal head of pectoralis major muscle': 'Pars sternocostalis musculi pectoralis majoris',
  'Abdominal part of pectoralis major muscle': 'Pars abdominalis musculi pectoralis majoris',
  'Superficial part of masseter': 'Pars superficialis musculi masseteris',
  'Deep part of masseter': 'Pars profunda musculi masseteris',
  'Superior head of lateral pterygoid muscle': 'Caput superius musculi pterygoidei lateralis',
  'Inferior head of lateral pterygoid muscle': 'Caput inferius musculi pterygoidei lateralis',
  'Anterior belly of digastric muscle': 'Venter anterior musculi digastrici',
  'Posterior belly of digastric muscle': 'Venter posterior musculi digastrici',
  'Straight part of cricothyroid muscle': 'Pars recta musculi cricothyroidei',
  'Oblique part of cricothyroid muscle': 'Pars obliqua musculi cricothyroidei',
  'External part of thyro-arytenoid muscle': 'Pars externa musculi thyroarytenoidei',
  'Thyro-epiglottic part of thyro-arytenoid muscle': 'Pars thyroepiglottica musculi thyroarytenoidei',
  'Ary-epiglottic part of oblique arytenoid muscle': 'Pars aryepiglottica musculi arytenoidei obliqui',
  'Orbital part of orbicularis oculi': 'Pars orbitalis musculi orbicularis oculi',
  'Palpebral part of orbicularis oculi': 'Pars palpebralis musculi orbicularis oculi',
  'Frontalis muscle': 'Venter frontalis musculi occipitofrontalis',
  'Occipitalis muscle': 'Venter occipitalis musculi occipitofrontalis',
  'Superficial head of pronator teres': 'Caput superficiale musculi pronatoris teretis',
  'Deep head of pronator teres': 'Caput profundum musculi pronatoris teretis',
  'Humeral head of flexor carpi ulnaris': 'Caput humerale musculi flexoris carpi ulnaris',
  'Ulnar head of flexor carpi ulnaris': 'Caput ulnare musculi flexoris carpi ulnaris',
  'Humeral head of extensor carpi ulnaris': 'Caput humerale musculi extensoris carpi ulnaris',
  'Ulnar head of extensor carpi ulnaris': 'Caput ulnare musculi extensoris carpi ulnaris',
  'Humero-ulnar head of flexor digitorum superficialis': 'Caput humeroulnare musculi flexoris digitorum superficialis',
  'Radial head of flexor digitorum superficialis': 'Caput radiale musculi flexoris digitorum superficialis',
  'Superficial head of flexor pollicis brevis': 'Caput superficiale musculi flexoris pollicis brevis',
  'Deep head of flexor pollicis brevis': 'Caput profundum musculi flexoris pollicis brevis',
  'Oblique head of adductor pollicis': 'Caput obliquum musculi adductoris pollicis',
  'Transverse head of adductor pollicis': 'Caput transversum musculi adductoris pollicis',
  'Oblique head of adductor hallucis': 'Caput obliquum musculi adductoris hallucis',
  'Transverse head of adductor hallucis': 'Caput transversum musculi adductoris hallucis',
  'Medial head of flexor hallucis brevis': 'Caput mediale musculi flexoris hallucis brevis',
  'Lateral head of flexor hallucis brevis': 'Caput laterale musculi flexoris hallucis brevis',
  'Dorsal parts of lateral intertransversarii lumborum muscles':
    'Partes dorsales musculorum intertransversariorum lateralium lumborum',
  'Ventral parts of lateral intertransversarii lumborum muscles':
    'Partes ventrales musculorum intertransversariorum lateralium lumborum',
  'Coccygeus muscle': 'Musculus coccygeus',
  'Pubo-analis muscle': 'Musculus puboanalis',
  'Superior pharyngeal constrictor': 'Musculus constrictor superior pharyngis',
  'Middle pharyngeal constrictor': 'Musculus constrictor medius pharyngis',
  'Inferior pharyngeal constrictor': 'Musculus constrictor inferior pharyngis',

  // Fáscias, septos, retináculos e ligamentos
  'Anterior layer of thoracolumbar fascia': 'Lamina anterior fasciae thoracolumbalis',
  'Middle layer of thoracolumbar fascia': 'Lamina media fasciae thoracolumbalis',
  'Posterior layer of thoracolumbar fascia': 'Lamina posterior fasciae thoracolumbalis',
  'Superficial layer of temporal fascia': 'Lamina superficialis fasciae temporalis',
  'Iliopsoas fascia': 'Fascia iliopsoica',
  'Investing abdominal fascia': 'Fascia investiens abdominis',
  'Tendinous arch of levator ani': 'Arcus tendineus levatoris ani',
  'Antebrachial fascia': 'Fascia antebrachii',
  'Brachial fascia': 'Fascia brachii',
  'Crural fascia': 'Fascia cruris',
  'Deltoid fascia': 'Fascia deltoidea',
  'Dorsal fascia of hand': 'Fascia dorsalis manus',
  'Popliteal fascia': 'Fascia poplitea',
  'Anterior intermuscular septum of leg': 'Septum intermusculare anterius cruris',
  'Posterior intermuscular septum of leg': 'Septum intermusculare posterius cruris',
  'Transverse intermuscular septum of leg': 'Septum intermusculare transversum cruris',
  'Lateral femoral intermuscular septum': 'Septum intermusculare laterale femoris',
  'Medial femoral intermuscular septum': 'Septum intermusculare mediale femoris',
  'Lateral intermuscular septum of arm': 'Septum intermusculare laterale brachii',
  'Medial intermuscular septum of arm': 'Septum intermusculare mediale brachii',
  'Superficial transverse metacarpal ligament': 'Ligamentum metacarpale transversum superficiale',
  'Superficial transverse metatarsal ligament': 'Ligamentum metatarsale transversum superficiale',
  'Extensor retinaculum of wrist': 'Retinaculum extensorium carpi',
  'Flexor retinaculum of wrist': 'Retinaculum flexorium carpi',
  'Flexor retinaculum of ankle': 'Retinaculum flexorium tali',
  'Superior extensor retinaculum of ankle': 'Retinaculum extensorium superius tali',
  'Inferior extensor retinaculum of ankle': 'Retinaculum extensorium inferius tali',
  'Superior fibular retinaculum': 'Retinaculum fibulare superius',
  'Inferior fibular retinaculum': 'Retinaculum fibulare inferius',
  'Lateral patellar retinaculum': 'Retinaculum laterale patellae',
  'Medial patellar retinaculum': 'Retinaculum mediale patellae',

  // Tendões e bainhas
  'Tendon of extensor digitorum longus': null,
  'Common flexor tendon sheath': 'Vagina communis tendinum musculorum flexorum',
  'Common tendon sheath of fibularis muscles': 'Vagina communis tendinum musculorum fibularium',
  'Plantar tendon sheath of fibularis longus muscle': 'Vagina plantaris tendinis musculi fibularis longi',
  'Cruciform part of fibrous sheath of digit of hand': 'Pars cruciformis vaginae fibrosae digiti manus',
  'Synovial sheaths of digits of hand': 'Vaginae synoviales digitorum manus',
  'Tendon sheath - abd. pollicis longus - ext. pollicis brevis':
    'Vagina tendinum musculorum abductoris pollicis longi et extensoris pollicis brevis',
  'Tendon sheath of extensor digitorum and extensor indicis':
    'Vagina tendinum musculorum extensoris digitorum et extensoris indicis',
  'Tendon sheath of extensors carpi radialis': 'Vagina tendinum musculorum extensorum carpi radialium',
  'Tendon sheath of extensor digitorum longus': 'Vagina tendinum musculi extensoris digitorum longi',
  'Tendon sheath of flexor digitorum longus': 'Vagina tendinum musculi flexoris digitorum longi',
  'Tendon sheath of flexor hallucis longus': 'Vagina tendinis musculi flexoris hallucis longi',
  'Tendon sheath of tibialis anterior': 'Vagina tendinis musculi tibialis anterioris',
  'Tendon sheath of tibialis posterior muscle': 'Vagina tendinis musculi tibialis posterioris',

  // Bolsas
  'Iliopectineal bursa': 'Bursa iliopectinea',
  'Anserine bursa': 'Bursa anserina',
  'Bicipitoradial bursa': 'Bursa bicipitoradialis',
  'Bursa of piriformis muscle': 'Bursa musculi piriformis',
  'Coracobrachial bursa': 'Bursa musculi coracobrachialis',
  'Deep infrapatellar bursa': 'Bursa infrapatellaris profunda',
  'Inferior subtendinous bursa of biceps femoris muscle': 'Bursa subtendinea inferior musculi bicipitis femoris',
  'Superior bursa of biceps femoris muscle': 'Bursa superior musculi bicipitis femoris',
  'Intermuscular gluteal bursae': 'Bursae intermusculares musculorum gluteorum',
  'Lateral subtendinous bursa of gastrocnemius muscle': 'Bursa subtendinea lateralis musculi gastrocnemii',
  'Medial subtendinous bursa of gastrocnemius muscle': 'Bursa subtendinea medialis musculi gastrocnemii',
  'Sciatic bursa of gluteus maximus muscle': 'Bursa ischiadica musculi glutei maximi',
  'Sciatic bursa of obturator internus': 'Bursa ischiadica musculi obturatorii interni',
  'Semimembranosus bursa': 'Bursa musculi semimembranosi',
  'Subacromial bursa': 'Bursa subacromialis',
  'Subcutaneous acromial bursa': 'Bursa subcutanea acromialis',
  'Subcutaneous bursa of lateral malleolus': 'Bursa subcutanea malleoli lateralis',
  'Subcutaneous bursa of medial malleolus': 'Bursa subcutanea malleoli medialis',
  'Subcutaneous bursa of tuberosity of tibia': 'Bursa subcutanea tuberositatis tibiae',
  'Subcutaneous calcaneal bursa': 'Bursa subcutanea calcanea',
  'Subcutaneous infrapatellar bursa': 'Bursa subcutanea infrapatellaris',
  'Subcutaneous prepatellar bursa': 'Bursa subcutanea prepatellaris',
  'Subcutaneous trochanteric bursa': 'Bursa subcutanea trochanterica',
  'Subdeltoid bursa': 'Bursa subdeltoidea',
  'Subfacial prepatellar bursa': 'Bursa subfascialis prepatellaris',
  'Subtendinous prepatellar bursa': 'Bursa subtendinea prepatellaris',
  'Subtendinous bursa of iliacus muscle': 'Bursa subtendinea iliaca',
  'Subtendinous bursa of infraspinatus muscle': 'Bursa subtendinea musculi infraspinati',
  'Subtendinous bursa of obturator internus': 'Bursa subtendinea musculi obturatorii interni',
  'Subtendinous bursa of sartorius muscle': 'Bursa subtendinea musculi sartorii',
  'Subtendinous bursa of teres major muscle': 'Bursa subtendinea musculi teretis majoris',
  'Subtendinous bursa of tibialis anterior': 'Bursa subtendinea musculi tibialis anterioris',
  'Subtendinous bursa of trapezius muscle': 'Bursa subtendinea musculi trapezii',
  'Subtendinous bursa of triceps brachii muscle': 'Bursa subtendinea musculi tricipitis brachii',
  'Subtendinous calcaneal bursa': 'Bursa subtendinea calcanea',
  'Suprapatellar bursa': 'Bursa suprapatellaris',
  'Trochanteric bursa of gluteus maximus muscle': 'Bursa trochanterica musculi glutei maximi',
  'Trochanteric bursa of gluteus medius muscle': 'Bursae trochantericae musculi glutei medii',
  'Trochanteric bursa of gluteus minimus muscle': 'Bursa trochanterica musculi glutei minimi',
};

const REGION_WITHOUT_ENTRY = {
  upper_limb: [
    'Antebrachial fascia', 'Bicipitoradial bursa', 'Brachial fascia', 'Common flexor tendon sheath',
    'Coracobrachial bursa', 'Cruciform part of fibrous sheath of digit of hand', 'Deltoid fascia',
    'Dorsal fascia of hand', 'Lateral intermuscular septum of arm', 'Medial intermuscular septum of arm',
    'Subacromial bursa', 'Subcutaneous acromial bursa', 'Subdeltoid bursa',
    'Subtendinous bursa of infraspinatus muscle', 'Subtendinous bursa of teres major muscle',
    'Subtendinous bursa of trapezius muscle', 'Subtendinous bursa of triceps brachii muscle',
    'Superficial transverse metacarpal ligament', 'Synovial sheaths of digits of hand',
    'Tendon sheath - abd. pollicis longus - ext. pollicis brevis',
    'Tendon sheath of extensor digitorum and extensor indicis', 'Tendon sheath of extensors carpi radialis',
  ],
  lower_limb: [
    'Anserine bursa', 'Anterior intermuscular septum of leg', 'Bursa of piriformis muscle',
    'Common tendon sheath of fibularis muscles', 'Crural fascia', 'Deep infrapatellar bursa',
    'Iliopectineal bursa', 'Inferior subtendinous bursa of biceps femoris muscle', 'Intermuscular gluteal bursae',
    'Lateral femoral intermuscular septum', 'Lateral subtendinous bursa of gastrocnemius muscle',
    'Medial femoral intermuscular septum', 'Medial subtendinous bursa of gastrocnemius muscle',
    'Plantar tendon sheath of fibularis longus muscle', 'Popliteal fascia', 'Posterior intermuscular septum of leg',
    'Sciatic bursa of gluteus maximus muscle', 'Sciatic bursa of obturator internus', 'Semimembranosus bursa',
    'Subcutaneous bursa of lateral malleolus', 'Subcutaneous bursa of medial malleolus',
    'Subcutaneous bursa of tuberosity of tibia', 'Subcutaneous calcaneal bursa', 'Subcutaneous infrapatellar bursa',
    'Subcutaneous prepatellar bursa', 'Subcutaneous trochanteric bursa', 'Subfacial prepatellar bursa',
    'Subtendinous bursa of iliacus muscle', 'Subtendinous bursa of obturator internus',
    'Subtendinous bursa of sartorius muscle', 'Subtendinous bursa of tibialis anterior',
    'Subtendinous calcaneal bursa', 'Subtendinous prepatellar bursa', 'Superficial transverse metatarsal ligament',
    'Superior bursa of biceps femoris muscle', 'Suprapatellar bursa', 'Tendon of extensor digitorum longus',
    'Tendon sheath of extensor digitorum longus', 'Tendon sheath of flexor digitorum longus',
    'Tendon sheath of flexor hallucis longus', 'Tendon sheath of tibialis anterior',
    'Tendon sheath of tibialis posterior muscle', 'Transverse intermuscular septum of leg',
    'Trochanteric bursa of gluteus maximus muscle', 'Trochanteric bursa of gluteus medius muscle',
    'Trochanteric bursa of gluteus minimus muscle',
  ],
};

const readJson = (path) => JSON.parse(readFileSync(new URL(path, ROOT), 'utf8'));
const cleanName = (name) => name.replace(/\.[lr]$/, '').replace(/^\((.*)\)$/, '$1').trim();

function readMuscleNames() {
  const glb = readFileSync(new URL('public/models/muscles.glb', ROOT));
  const { nodes } = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  return [
    ...new Set(
      nodes
        .filter((node) => node.mesh !== undefined && !/\.[jtg]$/.test(node.name))
        .map((node) => cleanName(node.name)),
    ),
  ].sort((a, b) => (a < b ? -1 : 1));
}

export function buildMuscleLatin() {
  const entries = new Map();
  for (const module of Object.values(readJson('public/data/atlas/manifest.json').modules)) {
    if (module.system !== 'muscular') continue;
    if (module.regions.length !== 1) throw new Error(`${module.file}: região ambígua`);
    for (const [name, entry] of Object.entries(readJson(`public${module.file}`))) {
      entries.set(cleanName(name), { la: entry.la, region: module.regions[0] });
    }
  }
  const curatedRegion = new Map(
    Object.entries(REGION_WITHOUT_ENTRY).flatMap(([region, names]) => names.map((name) => [name, region])),
  );

  const names = readMuscleNames();
  const known = new Set(names);
  for (const name of [...Object.keys(TA2_LATIN), ...curatedRegion.keys()]) {
    if (!known.has(name)) throw new Error(`"${name}" não existe em muscles.glb`);
  }

  const table = {};
  for (const name of names) {
    const entry = entries.get(name);
    const la = Object.hasOwn(TA2_LATIN, name) ? TA2_LATIN[name] : entry?.la;
    const region = entry?.region ?? curatedRegion.get(name);
    if (la === undefined || !region) throw new Error(`"${name}": sem latim ou região definidos`);
    if (la && /[()/]/.test(la)) throw new Error(`"${name}": forma latina a revisar: ${la}`);
    table[name] = { la, region };
  }
  return table;
}

export function serializeMuscleLatin(table) {
  const quote = (value) => (value === null ? 'null' : `'${value.replaceAll("'", "\\'")}'`);
  const rows = Object.entries(table).map(
    ([name, { la, region }]) => `  ${quote(name)}: { la: ${quote(la)}, region: ${quote(region)} },`,
  );
  return `/**
 * Gerado por scripts/build_muscle_latin.mjs. Não edite à mão.
 * Latim (sem o lado) e região das estruturas de muscles.glb; \`la: null\` = sem termo confiável.
 */
export const MUSCLE_LATIN = {
${rows.join('\n')}
};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const table = buildMuscleLatin();
  writeFileSync(OUTPUT, serializeMuscleLatin(table));
  console.log(`${Object.keys(table).length} estruturas em src/data/muscleLatin.js`);
}
