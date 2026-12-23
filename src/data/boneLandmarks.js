/**
 * Acidentes anatômicos dos principais ossos do corpo humano.
 * Coordenadas relativas (0..1) dentro da bounding box real do osso:
 * - m2l: 0 = medial (ou esquerda p/ ossos ímpares), 1 = lateral (ou direita)
 * - b2t: 0 = inferior/distal, 1 = superior/proximal
 * - p2a: 0 = posterior, 1 = anterior
 */
export const BONE_LANDMARKS_BY_BASE_NAME = {
  Femur: [
    {
      id: 'femoral_head',
      names: { pt: 'Cabeça do Fêmur', en: 'Femoral Head', la: 'Caput femoris' },
      description: {
        pt: 'Superfície articular esférica que se encaixa no acetábulo do quadril formando a articulação coxofemoral.',
        en: 'Spherical articular head fitting into the pelvic acetabulum to form the hip joint.',
      },
      pos: [-0.0748, 0.8819, 0.0001],
      dir: [0.34, 0.92, 0.2],
    },
    {
      id: 'femoral_neck',
      names: { pt: 'Colo do Fêmur', en: 'Femoral Neck', la: 'Collum femoris' },
      description: {
        pt: 'Ponte óssea oblíqua que liga a cabeça à diáfise; região frequente de fraturas em idosos.',
        en: 'Oblique bony bridge connecting the head to the shaft; common site of hip fractures.',
      },
      pos: [-0.083, 0.8338, -0.0025],
      dir: [0.42, -0.57, 0.7],
    },
    {
      id: 'greater_trochanter',
      names: { pt: 'Trocanter Maior', en: 'Greater Trochanter', la: 'Trochanter major' },
      description: {
        pt: 'Proeminência lateral palpável onde se inserem os músculos glúteo médio, glúteo mínimo e piriforme.',
        en: 'Large lateral prominence serving as insertion for the gluteus medius, minimus, and piriformis.',
      },
      pos: [-0.1455, 0.8432, -0.0145],
      dir: [-0.95, 0.3, -0.13],
    },
    {
      id: 'lesser_trochanter',
      names: { pt: 'Trocanter Menor', en: 'Lesser Trochanter', la: 'Trochanter minor' },
      description: {
        pt: 'Pequena elevação póstero-medial logo abaixo do colo, local de inserção do músculo iliopsoas.',
        en: 'Posteromedial conical projection below the neck where the iliopsoas tendon inserts.',
      },
      pos: [-0.0898, 0.7873, -0.0257],
      dir: [0.83, -0.46, -0.3],
    },
    {
      id: 'femoral_shaft',
      names: { pt: 'Corpo (Diáfise) do Fêmur', en: 'Shaft of Femur', la: 'Corpus femoris' },
      description: {
        pt: 'Haste tubular longa e resistente, levemente arqueada anteriormente, com a linha áspera na face posterior.',
        en: 'Long tubular shaft bowed slightly anteriorly, featuring the linea aspera posteriorly.',
      },
      pos: [-0.1145, 0.6699, 0.0026],
      dir: [-0.92, -0.1, 0.39],
    },
    {
      id: 'medial_condyle_femur',
      names: { pt: 'Côndilo Medial', en: 'Medial Condyle', la: 'Condylus medialis' },
      description: {
        pt: 'Superfície articular distal medial que desliza sobre o platô tibial medial no joelho.',
        en: 'Distal medial articular knuckle articulating with the medial tibial plateau.',
      },
      pos: [-0.0515, 0.4347, -0.0472],
      dir: [-0.11, -0.83, -0.55],
    },
    {
      id: 'lateral_condyle_femur',
      names: { pt: 'Côndilo Lateral', en: 'Lateral Condyle', la: 'Condylus lateralis' },
      description: {
        pt: 'Superfície articular distal lateral do fêmur, alinhada com a patela e o côndilo lateral da tíbia.',
        en: 'Distal lateral articular knuckle supporting weight transmission across the knee.',
      },
      pos: [-0.1002, 0.4402, -0.0473],
      dir: [-0.02, -0.83, -0.55],
    },
    {
      id: 'patellar_surface',
      names: { pt: 'Face Patelar (Tróclea)', en: 'Patellar Surface', la: 'Facies patellaris' },
      description: {
        pt: 'Sulco liso anterior na extremidade distal por onde a patela desliza durante a flexão do joelho.',
        en: 'Smooth anterior distal groove guiding the patella during knee flexion and extension.',
      },
      pos: [-0.081, 0.4498, -0.0041],
      dir: [0.14, -0.44, 0.89],
    },
  ],

  Humerus: [
    {
      id: 'humeral_head',
      names: { pt: 'Cabeça do Úmero', en: 'Humeral Head', la: 'Caput humeri' },
      description: {
        pt: 'Porção proximal hemisférica que se articula com a cavidade glenoidal da escápula.',
        en: 'Hemispherical proximal surface articulating with the glenoid cavity of the scapula.',
      },
      pos: [-0.171, 1.4011, -0.0157],
      dir: [0, 1, 0.01],
    },
    {
      id: 'greater_tubercle',
      names: { pt: 'Tubérculo Maior', en: 'Greater Tubercle', la: 'Tuberculum majus' },
      description: {
        pt: 'Projeção lateral proximal onde se inserem os músculos supraespinal, infraespinal e redondo menor.',
        en: 'Lateral proximal prominence anchoring the supraspinatus, infraspinatus, and teres minor.',
      },
      pos: [-0.1925, 1.3979, -0.025],
      dir: [-0.76, 0.59, 0.25],
    },
    {
      id: 'lesser_tubercle',
      names: { pt: 'Tubérculo Menor', en: 'Lesser Tubercle', la: 'Tuberculum minus' },
      description: {
        pt: 'Proeminência anterior proximal onde se insere o músculo subescapular.',
        en: 'Anterior proximal tubercle providing insertion for the subscapularis muscle.',
      },
      pos: [-0.1671, 1.3846, -0.0035],
      dir: [0, 0.32, 0.95],
    },
    {
      id: 'intertubercular_sulcus',
      names: { pt: 'Sulco Intertubercular', en: 'Intertubercular Sulcus', la: 'Sulcus intertubercularis' },
      description: {
        pt: 'Canal entre os tubérculos maior e menor por onde passa o tendão da cabeça longa do bíceps.',
        en: 'Bicipital groove housing the tendon of the long head of the biceps brachii.',
      },
      pos: [-0.1819, 1.3832, -0.0119],
      dir: [-0.68, 0.32, 0.66],
    },
    {
      id: 'deltoid_tuberosity',
      names: { pt: 'Tuberosidade Deltoidea', en: 'Deltoid Tuberosity', la: 'Tuberositas deltoidea' },
      description: {
        pt: 'Área rugosa em forma de "V" na face lateral média do úmero onde se insere o músculo deltoide.',
        en: 'Roughened V-shaped lateral area mid-shaft for attachment of the deltoid muscle.',
      },
      pos: [-0.2085, 1.2844, -0.034],
      dir: [-1, 0.07, 0],
    },
    {
      id: 'medial_epicondyle_humerus',
      names: { pt: 'Epicôndilo Medial', en: 'Medial Epicondyle', la: 'Epicondylus medialis' },
      description: {
        pt: 'Saliência medial palpável no cotovelo; origem comum dos músculos flexores do antebraço (atrás dele passa o nervo ulnar).',
        en: 'Prominent medial elbow bump serving as common flexor origin; ulnar nerve passes posteriorly.',
      },
      pos: [-0.1842, 1.1098, -0.0361],
      dir: [1, -0.05, 0],
    },
    {
      id: 'lateral_epicondyle_humerus',
      names: { pt: 'Epicôndilo Lateral', en: 'Lateral Epicondyle', la: 'Epicondylus lateralis' },
      description: {
        pt: 'Saliência lateral distal que serve de origem para os músculos extensores do punho e dedos.',
        en: 'Lateral distal projection acting as common origin for forearm extensor muscles.',
      },
      pos: [-0.2487, 1.1129, -0.0439],
      dir: [-1, -0.02, 0],
    },
    {
      id: 'trochlea_capitulum',
      names: { pt: 'Tróclea e Capítulo', en: 'Trochlea & Capitulum', la: 'Trochlea et Capitulum humeri' },
      description: {
        pt: 'Superfícies articulares distais: a tróclea (medial, em polia) recebe a ulna e o capítulo (lateral) recebe a cabeça do rádio.',
        en: 'Distal articular surfaces: medial pulley-like trochlea for the ulna and lateral capitulum for the radius.',
      },
      pos: [-0.22, 1.099, -0.0276],
      dir: [0, 0, 1],
    },
    {
      id: 'olecranon_fossa',
      names: { pt: 'Fossa do Olécrano', en: 'Olecranon Fossa', la: 'Fossa olecrani' },
      description: {
        pt: 'Depressão profunda na face posterior distal que acomoda o olécrano da ulna ao estender o cotovelo.',
        en: 'Deep posterior distal hollow receiving the ulnar olecranon during full elbow extension.',
      },
      pos: [-0.217, 1.1117, -0.0394],
      dir: [0, 0, -1],
    },
  ],

  Scapula: [
    {
      id: 'acromion',
      names: { pt: 'Acrômio', en: 'Acromion', la: 'Acromion' },
      description: {
        pt: 'Prolongamento lateral da espinha da escápula que forma o teto do ombro e se articula com a clavícula.',
        en: 'Lateral continuation of the scapular spine forming the summit of the shoulder.',
      },
      pos: [-0.1617, 1.415, -0.0473],
      dir: [-0.01, 0.98, -0.19],
    },
    {
      id: 'coracoid_process',
      names: { pt: 'Processo Coracoide', en: 'Coracoid Process', la: 'Processus coracoideus' },
      description: {
        pt: 'Projeção anterior em gancho abaixo da clavícula; âncora do peitoral menor e cabeça curta do bíceps.',
        en: 'Hook-like anterior projection anchoring the pectoralis minor and short head of biceps.',
      },
      pos: [-0.1385, 1.3907, 0.0004],
      dir: [-0.49, -0.39, 0.78],
    },
    {
      id: 'glenoid_cavity',
      names: { pt: 'Cavidade Glenoidal', en: 'Glenoid Cavity', la: 'Cavitas glenoidalis' },
      description: {
        pt: 'Fossa rasa em formato de pera no ângulo lateral que recebe a cabeça do úmero.',
        en: 'Shallow pear-shaped lateral socket articulating with the humeral head.',
      },
      pos: [-0.1454, 1.3746, -0.0366],
      dir: [-0.86, 0.16, 0.48],
    },
    {
      id: 'scapular_spine',
      names: { pt: 'Espinha da Escápula', en: 'Spine of Scapula', la: 'Spina scapulae' },
      description: {
        pt: 'Crista óssea transversal posterior que divide as fossas supraespinal e infraespinal.',
        en: 'Prominent posterior ridge separating the supraspinous and infraspinous fossae.',
      },
      pos: [-0.1131, 1.3877, -0.092],
      dir: [-0.02, 0.88, -0.48],
    },
    {
      id: 'inferior_angle_scapula',
      names: { pt: 'Ângulo Inferior', en: 'Inferior Angle', la: 'Angulus inferior' },
      description: {
        pt: 'Vértice inferior da escápula, referência anatômica alinhada à 7ª costela/vértebra T7.',
        en: 'Lowest tip of the scapula, roughly aligned with the 7th rib and T7 vertebra.',
      },
      pos: [-0.0946, 1.2552, -0.1026],
      dir: [0.08, -0.98, 0.2],
    },
  ],

  Clavicle: [
    {
      id: 'sternal_end_clavicle',
      names: { pt: 'Extremidade Esternal', en: 'Sternal End', la: 'Extremitas sternalis' },
      description: {
        pt: 'Ponta medial arredondada que se articula com o manúbrio do esterno.',
        en: 'Rounded medial end articulating with the manubrium of the sternum.',
      },
      pos: [-0.0277, 1.4157, 0.0354],
      dir: [-0.07, 0.96, -0.27],
    },
    {
      id: 'acromial_end_clavicle',
      names: { pt: 'Extremidade Acromial', en: 'Acromial End', la: 'Extremitas acromialis' },
      description: {
        pt: 'Ponta lateral achatada que se articula com o acrômio da escápula.',
        en: 'Flattened lateral end articulating with the acromion of the scapula.',
      },
      pos: [-0.1429, 1.4229, -0.0422],
      dir: [-0.2, 0.9, -0.39],
    },
  ],

  Tibia: [
    {
      id: 'medial_condyle_tibia',
      names: { pt: 'Côndilo Medial da Tíbia', en: 'Medial Condyle of Tibia', la: 'Condylus medialis tibiae' },
      description: {
        pt: 'Platô articular medial proximal que recebe o côndilo medial do fêmur e o menisco medial.',
        en: 'Proximal medial articular plateau supporting the medial femoral condyle and meniscus.',
      },
      pos: [-0.0401, 0.4103, -0.0429],
      dir: [0.91, -0.38, -0.17],
    },
    {
      id: 'lateral_condyle_tibia',
      names: { pt: 'Côndilo Lateral da Tíbia', en: 'Lateral Condyle of Tibia', la: 'Condylus lateralis tibiae' },
      description: {
        pt: 'Platô articular lateral proximal; possui faceta póstero-inferior para a cabeça da fíbula.',
        en: 'Proximal lateral articular plateau featuring a facet for the fibular head.',
      },
      pos: [-0.1131, 0.4219, -0.0287],
      dir: [-0.97, 0.24, 0.11],
    },
    {
      id: 'tibial_tuberosity',
      names: { pt: 'Tuberosidade da Tíbia', en: 'Tibial Tuberosity', la: 'Tuberositas tibiae' },
      description: {
        pt: 'Saliência anterior logo abaixo do joelho onde se fixa o ligamento patelar.',
        en: 'Anterior bony prominence below the knee serving as attachment for the patellar ligament.',
      },
      pos: [-0.0882, 0.398, 0.0044],
      dir: [-0.2, 0.01, 0.98],
    },
    {
      id: 'anterior_border_tibia',
      names: { pt: 'Margem Anterior (Crista da Tíbia)', en: 'Anterior Border', la: 'Margo anterior tibiae' },
      description: {
        pt: 'Borda subcutânea afiada ("canela") facilmente palpável ao longo da perna.',
        en: 'Sharp subcutaneous ridge ("shin") palpable along the front of the lower leg.',
      },
      pos: [-0.0854, 0.3175, -0.0011],
      dir: [-0.22, -0.1, 0.97],
    },
    {
      id: 'medial_malleolus',
      names: { pt: 'Maléolo Medial', en: 'Medial Malleolus', la: 'Malleolus medialis' },
      description: {
        pt: 'Proeminência interna do tornozelo que estabiliza o tálus medialmente.',
        en: 'Inner ankle prominence stabilizing the talus medially.',
      },
      pos: [-0.046, 0.0896, -0.0372],
      dir: [0.94, 0.24, 0.22],
    },
  ],

  Fibula: [
    {
      id: 'fibular_head',
      names: { pt: 'Cabeça da Fíbula', en: 'Head of Fibula', la: 'Caput fibulae' },
      description: {
        pt: 'Extremidade proximal palpável lateralmente no joelho; próxima ao nervo fibular comum.',
        en: 'Proximal lateral knee landmark closely related to the common fibular nerve.',
      },
      pos: [-0.1245, 0.3988, -0.0402],
      dir: [-0.98, -0.16, -0.09],
    },
    {
      id: 'lateral_malleolus',
      names: { pt: 'Maléolo Lateral', en: 'Lateral Malleolus', la: 'Malleolus lateralis' },
      description: {
        pt: 'Extremidade distal proeminente na face externa do tornozelo.',
        en: 'Distal prominence forming the outer ankle landmark.',
      },
      pos: [-0.1083, 0.069, -0.0496],
      dir: [-0.99, -0.02, 0.16],
    },
  ],

  Radius: [
    {
      id: 'radial_head',
      names: { pt: 'Cabeça do Rádio', en: 'Head of Radius', la: 'Caput radii' },
      description: {
        pt: 'Disco articular proximal que gira contra a ulna e o capítulo do úmero na pronação/supinação.',
        en: 'Proximal disc rotating against the ulna and humeral capitulum during forearm rotation.',
      },
      pos: [-0.2289, 1.0827, -0.0308],
      dir: [0.96, -0.27, -0.12],
    },
    {
      id: 'radial_tuberosity',
      names: { pt: 'Tuberosidade do Rádio', en: 'Radial Tuberosity', la: 'Tuberositas radii' },
      description: {
        pt: 'Saliência medial abaixo do colo do rádio onde se insere o músculo bíceps braquial.',
        en: 'Medial prominence distal to the radial neck receiving the biceps brachii tendon.',
      },
      pos: [-0.2432, 1.0617, -0.0116],
      dir: [-0.49, 0.35, 0.8],
    },
    {
      id: 'radial_styloid',
      names: { pt: 'Processo Estiloide do Rádio', en: 'Radial Styloid Process', la: 'Processus styloideus radii' },
      description: {
        pt: 'Ponta distal lateral do rádio no punho, referência na tabaqueira anatômica.',
        en: 'Lateral distal tip at the wrist forming the lateral wall of the anatomical snuffbox.',
      },
      pos: [-0.2857, 0.8568, 0.0164],
      dir: [-0.37, -0.88, 0.28],
    },
  ],

  Ulna: [
    {
      id: 'olecranon',
      names: { pt: 'Olécrano', en: 'Olecranon', la: 'Olecranon' },
      description: {
        pt: 'Ponta posterior proeminente do cotovelo onde se insere o músculo tríceps braquial.',
        en: 'Prominent posterior elbow point where the triceps brachii inserts.',
      },
      pos: [-0.2147, 1.105, -0.0553],
      dir: [0.18, 0.62, -0.76],
    },
    {
      id: 'trochlear_notch',
      names: { pt: 'Incisura Troclear', en: 'Trochlear Notch', la: 'Incisura trochlearis' },
      description: {
        pt: 'Cavidade em forma de chave inglesa que abraça a tróclea do úmero no cotovelo.',
        en: 'Wrench-shaped articular notch clasping the humeral trochlea.',
      },
      pos: [-0.2175, 1.0915, -0.0415],
      dir: [0.08, 0.65, 0.75],
    },
    {
      id: 'ulnar_styloid',
      names: { pt: 'Processo Estiloide da Ulna', en: 'Ulnar Styloid Process', la: 'Processus styloideus ulnae' },
      description: {
        pt: 'Pequena projeção distal medial palpável no lado do dedo mínimo no punho.',
        en: 'Small medial distal projection palpable on the pinky side of the wrist.',
      },
      pos: [-0.2435, 0.8561, 0.0117],
      dir: [0.64, -0.68, -0.35],
    },
  ],

  'Hip bone': [
    {
      id: 'iliac_crest',
      names: { pt: 'Crista Ilíaca', en: 'Iliac Crest', la: 'Crista iliaca' },
      description: {
        pt: 'Borda superior arqueada da asa do ílio, facilmente palpável na cintura.',
        en: 'Curved superior border of the ilium palpable along the waist.',
      },
      pos: [-0.1248, 0.9987, 0.0062],
      dir: [-0.24, 0.89, 0.38],
    },
    {
      id: 'asis',
      names: { pt: 'Espinha Ilíaca Ântero-Superior (EIAS)', en: 'Anterior Superior Iliac Spine', la: 'Spina iliaca anterior superior' },
      description: {
        pt: 'Ponto ósseo anterior palpável onde se originam o ligamento inguinal e o músculo sartório.',
        en: 'Key anterior pelvic landmark anchoring the inguinal ligament and sartorius.',
      },
      pos: [-0.1206, 0.945, 0.0559],
      dir: [-0.46, 0.05, 0.88],
    },
    {
      id: 'acetabulum',
      names: { pt: 'Acetábulo', en: 'Acetabulum', la: 'Acetabulum' },
      description: {
        pt: 'Cavidade hemisférica profunda formada pela união do ílio, ísquio e púbis para receber a cabeça do fêmur.',
        en: 'Deep cup-shaped socket formed by ilium, ischium, and pubis holding the femoral head.',
      },
      pos: [-0.0574, 0.871, -0.015],
      dir: [-0.85, -0.35, 0.4],
    },
    {
      id: 'ischial_tuberosity',
      names: { pt: 'Túber Isquiático', en: 'Ischial Tuberosity', la: 'Tuber ischiadicum' },
      description: {
        pt: 'Massa óssea póstero-inferior que sustenta o peso ao sentar e origina os músculos isquiotibiais.',
        en: 'Weight-bearing sitting bone and origin of the hamstring muscles.',
      },
      pos: [-0.0678, 0.8151, -0.0474],
      dir: [-0.83, -0.41, -0.37],
    },
    {
      id: 'pubic_body',
      names: { pt: 'Corpo do Púbis (Sínfise)', en: 'Pubic Body', la: 'Corpus ossis pubis' },
      description: {
        pt: 'Região ântero-medial que se une ao lado oposto através da sínfise púbica.',
        en: 'Anteromedial pelvic segment meeting the contralateral pubis at the pubic symphysis.',
      },
      pos: [-0.014, 0.848, 0.0545],
      dir: [0.39, -0.29, 0.87],
    },
  ],

  Mandible: [
    {
      id: 'condylar_process',
      names: { pt: 'Processo Condilar (Cabeça)', en: 'Condylar Process', la: 'Processus condylaris' },
      description: {
        pt: 'Porção póstero-superior que se articula com o osso temporal na ATM.',
        en: 'Posterosuperior projection forming the temporomandibular joint (TMJ).',
      },
      pos: [-0.0429, 1.5786, 0.0062],
      dir: [-0.29, 0.96, -0.06],
    },
    {
      id: 'coronoid_process_mandible',
      names: { pt: 'Processo Coronoide da Mandíbula', en: 'Coronoid Process', la: 'Processus coronoideus mandibulae' },
      description: {
        pt: 'Lâmina triangular anterior ao côndilo onde se insere o músculo temporal.',
        en: 'Anterior triangular projection where the temporalis muscle attaches.',
      },
      pos: [-0.0429, 1.5673, 0.0452],
      dir: [-0.84, 0.55, -0.02],
    },
    {
      id: 'mandibular_angle',
      names: { pt: 'Ângulo da Mandíbula (Gônio)', en: 'Angle of Mandible', la: 'Angulus mandibulae' },
      description: {
        pt: 'Transição entre o ramo e o corpo da mandíbula, inserção do músculo masseter.',
        en: 'Junction of ramus and body serving as masseter attachment.',
      },
      pos: [-0.038, 1.5243, 0.0139],
      dir: [0.05, -0.61, -0.79],
    },
    {
      id: 'mental_protuberance',
      names: { pt: 'Protuberância Mentual (Queixo)', en: 'Mental Protuberance', la: 'Protuberantia mentalis' },
      description: {
        pt: 'Elevação mediana inferior anterior que forma o contorno do queixo.',
        en: 'Anterior median elevation forming the prominence of the chin.',
      },
      pos: [-0.0013, 1.5049, 0.0819],
      dir: [-0.04, -0.04, 1],
    },
  ],

  'Temporal bone': [
    {
      id: 'external_acoustic_meatus',
      names: { pt: 'Meato Acústico Externo', en: 'External Acoustic Meatus', la: 'Meatus acusticus externus' },
      description: {
        pt: 'Canal ósseo que conduz o som da orelha externa até a membrana timpânica.',
        en: 'Bony ear canal conducting sound waves toward the tympanic membrane.',
      },
      pos: [-0.0542, 1.5725, -0.008],
      dir: [-0.74, 0.11, 0.67],
    },
    {
      id: 'mastoid_process',
      names: { pt: 'Processo Mastoide', en: 'Mastoid Process', la: 'Processus mastoideus' },
      description: {
        pt: 'Proeminência cônica atrás da orelha onde se insere o músculo esternocleidomastóideo.',
        en: 'Conical bony prominence behind the ear anchoring the sternocleidomastoid.',
      },
      pos: [-0.0612, 1.5668, -0.0191],
      dir: [-0.85, -0.52, 0.11],
    },
    {
      id: 'zygomatic_process_temporal',
      names: { pt: 'Processo Zigomático', en: 'Zygomatic Process', la: 'Processus zygomaticus' },
      description: {
        pt: 'Ponte anterior que se une ao osso zigomático formando o arco zigomático.',
        en: 'Anterior bridge joining the zygomatic bone to form the zygomatic arch.',
      },
      pos: [-0.055, 1.5793, 0.0448],
      dir: [-0.6, 0, 0.8],
    },
  ],

  'Frontal bone': [
    {
      id: 'glabella',
      names: { pt: 'Glabela', en: 'Glabella', la: 'Glabella' },
      description: {
        pt: 'Área lisa mediana entre os arcos superciliares acima da raiz do nariz.',
        en: 'Smooth midline region between the superciliary arches above the nasal bridge.',
      },
      pos: [0, 1.6127, 0.0854],
      dir: [0.07, -0.38, 0.92],
    },
    {
      id: 'supraorbital_margin',
      names: { pt: 'Margem Supraorbital', en: 'Supraorbital Margin', la: 'Margo supraorbitalis' },
      description: {
        pt: 'Borda superior protetora da órbita ocular com a incisura/forame supraorbital.',
        en: 'Upper protective rim of the eye orbit containing the supraorbital notch.',
      },
      pos: [-0.0243, 1.6175, 0.0823],
      dir: [-0.34, -0.61, 0.72],
    },
    {
      id: 'frontal_eminence',
      names: { pt: 'Túber Frontal (Bossa)', en: 'Frontal Eminence', la: 'Tuber frontale' },
      description: {
        pt: 'Elevação arredondada da testa acima de cada arco superciliar.',
        en: 'Rounded prominence of the forehead above each brow ridge.',
      },
      pos: [-0.0342, 1.6454, 0.0786],
      dir: [-0.45, 0, 0.89],
    },
  ],

  'Occipital bone': [
    {
      id: 'external_occipital_protuberance',
      names: { pt: 'Protuberância Occipital Externa (Ínio)', en: 'External Occipital Protuberance', la: 'Protuberantia occipitalis externa' },
      description: {
        pt: 'Saliência mediana na nuca onde se fixa o ligamento nucal e o músculo trapézio.',
        en: 'Midline posterior skull bump anchoring the nuchal ligament and trapezius.',
      },
      pos: [0, 1.573, -0.084],
      dir: [0, -0.75, -0.66],
    },
    {
      id: 'foramen_magnum',
      names: { pt: 'Forame Magno', en: 'Foramen Magnum', la: 'Foramen magnum' },
      description: {
        pt: 'Grande abertura na base do crânio por onde o tronco encefálico continua como medula espinal.',
        en: 'Large cranial base opening transmitting the spinal cord and vertebral arteries.',
      },
      pos: [0.0146, 1.5551, -0.0334],
      dir: [0, -1, 0],
    },
  ],

  'Manubrium of sternum': [
    {
      id: 'jugular_notch',
      names: { pt: 'Incisura Jugular (Fúrcula Esternal)', en: 'Jugular Notch', la: 'Incisura jugularis sterni' },
      description: {
        pt: 'Depressão mediana no topo do manúbrio, referência palpável na base anterior do pescoço.',
        en: 'Midline U-shaped dip at the top of the manubrium at the base of the neck.',
      },
      pos: [-0.0028, 1.3998, 0.0459],
      dir: [0.05, 1, -0.02],
    },
    {
      id: 'sternal_angle',
      names: { pt: 'Ângulo Esternal (de Louis)', en: 'Sternal Angle', la: 'Angulus sterni' },
      description: {
        pt: 'Junção entre manúbrio e corpo do esterno, alinhada à 2ª costela e à bifurcação da traqueia.',
        en: 'Manubriosternal junction aligned with the 2nd rib and tracheal bifurcation.',
      },
      pos: [0.0006, 1.3589, 0.0838],
      dir: [-0.02, 0.44, 0.9],
    },
  ],

  'Atlas (C1)': [
    {
      id: 'anterior_arch_atlas',
      names: { pt: 'Arco Anterior do Atlas', en: 'Anterior Arch of Atlas', la: 'Arcus anterior atlantis' },
      description: {
        pt: 'Substitui o corpo vertebral em C1 e possui fóvea articular para o dente do áxis (C2).',
        en: 'Replaces the vertebral body at C1 and articulates with the dens of C2.',
      },
      pos: [0.0042, 1.5473, -0.0004],
      dir: [0.24, 0.42, 0.88],
    },
    {
      id: 'transverse_process_atlas',
      names: { pt: 'Processo Transverso (com Forame)', en: 'Transverse Process', la: 'Processus transversus' },
      description: {
        pt: 'Projeção lateral longa atravessada pelo forame transversário (artéria vertebral).',
        en: 'Wide lateral wing pierced by the transverse foramen for the vertebral artery.',
      },
      pos: [-0.043, 1.5408, -0.0156],
      dir: [-0.92, 0.09, -0.39],
    },
  ],

  'Axis (C2)': [
    {
      id: 'dens_axis',
      names: { pt: 'Dente do Áxis (Processo Odontoide)', en: 'Dens (Odontoid Process)', la: 'Dens axis' },
      description: {
        pt: 'Pivô vertical superior que permite a rotação da cabeça ("movimento de não").',
        en: 'Vertical peg-like pivot around which C1 and the skull rotate.',
      },
      pos: [-0.0008, 1.5481, -0.0042],
      dir: [-0.03, 0.56, 0.83],
    },
    {
      id: 'spinous_process_axis',
      names: { pt: 'Processo Espinhoso Bífido', en: 'Bifid Spinous Process', la: 'Processus spinosus' },
      description: {
        pt: 'Projeção posterior robusta e bifurcada de C2 para inserção de músculos suboccipitais.',
        en: 'Stout posterior bifid projection anchoring deep neck muscles.',
      },
      pos: [-0.0007, 1.5112, -0.0524],
      dir: [0.01, 0.02, -1],
    },
  ],

  Sacrum: [
    {
      id: 'sacral_promontory',
      names: { pt: 'Promontório Sacral', en: 'Sacral Promontory', la: 'Promontorium ossis sacri' },
      description: {
        pt: 'Borda ântero-superior saliente de S1 que delimita a abertura superior da pelve.',
        en: 'Projecting anterosuperior edge of S1 marking the posterior pelvic brim.',
      },
      pos: [0, 0.9459, -0.0041],
      dir: [0, -0.25, 0.97],
    },
    {
      id: 'anterior_sacral_foramina',
      names: { pt: 'Forames Sacrais Anteriores', en: 'Anterior Sacral Foramina', la: 'Foramina sacralia anteriora' },
      description: {
        pt: 'Pares de aberturas pélvicas por onde emergem os ramos anteriores dos nervos espinais sacrais.',
        en: 'Paired pelvic openings transmitting anterior rami of sacral spinal nerves.',
      },
      pos: [-0.0337, 0.9139, -0.0593],
      dir: [0.46, -0.78, 0.42],
    },
    {
      id: 'median_sacral_crest',
      names: { pt: 'Crista Sacral Mediana', en: 'Median Sacral Crest', la: 'Crista sacralis mediana' },
      description: {
        pt: 'Linha posterior formada pela fusão dos processos espinhosos das vértebras sacrais.',
        en: 'Posterior midline ridge formed by fused sacral spinous processes.',
      },
      pos: [0, 0.9351, -0.0779],
      dir: [-0.07, 0.55, -0.83],
    },
  ],
};

/**
 * Calcula a lista de acidentes anatômicos com suas coordenadas 3D reais
 * a partir da bounding box (min/max) do osso selecionado.
 */
export function getLandmarksForStructure(structure) {
  if (!structure || structure.system !== 'skeletal' || !structure.bounds) {
    return [];
  }

  const rawId = structure.id;
  const isLeft = rawId.endsWith('.l');
  const isRight = rawId.endsWith('.r');
  const baseName = isLeft || isRight ? rawId.slice(0, -2) : rawId;

  const definitions = BONE_LANDMARKS_BY_BASE_NAME[baseName];
  if (!definitions) return [];

  const { min, max } = structure.bounds;
  const dx = max[0] - min[0];
  const dy = max[1] - min[1];
  const dz = max[2] - min[2];

  return definitions.map((def, idx) => {
    // Ponto medido na superfície do modelo, gravado para o lado direito (.r, -X);
    // o lado esquerdo é o mesmo modelo espelhado em X.
    if (def.pos) {
      const mirror = isLeft ? -1 : 1;
      return {
        ...def,
        index: idx + 1,
        position: [def.pos[0] * mirror, def.pos[1], def.pos[2]],
        dir: [def.dir[0] * mirror, def.dir[1], def.dir[2]],
      };
    }

    // Ossos ainda sem ponto medido: estimativa por fração da caixa envolvente.
    const [m2l, b2t, p2a] = def.rel;
    // Para ossos direitos (.r, em -X), o lado medial fica em max[0] e o lateral em min[0].
    // Para ossos esquerdos (.l, em +X), o lado medial fica em min[0] e o lateral em max[0].
    const x = isRight ? max[0] - dx * m2l : min[0] + dx * m2l;
    const y = min[1] + dy * b2t;
    const z = min[2] + dz * p2a;

    return {
      ...def,
      index: idx + 1,
      position: [x, y, z],
    };
  });
}

/** O acidente já posicionado no osso carregado: a busca só conhece a definição, sem o ponto 3D. */
export function findPlacedLandmark(structure, landmarkId) {
  return getLandmarksForStructure(structure).find((item) => item.id === landmarkId) ?? null;
}
