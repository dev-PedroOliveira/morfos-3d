import { MUSCLE_NAMES_PT } from '../data/muscleNamesPt.js';
import { NERVOUS_ENTRIES } from '../data/nervousNamesPt.js';
import { ORGAN_ENTRIES } from '../data/organNamesPt.js';
import { VESSEL_ENTRIES } from '../data/vesselNamesPt.js';

const ORDINALS_PT = {
  First: 'Primeiro(a)',
  Second: 'Segundo(a)',
  Third: 'Terceiro(a)',
  Fourth: 'Quarto(a)',
  Fifth: 'Quinto(a)',
  Sixth: 'Sexto(a)',
  Seventh: 'Sétimo(a)',
  Eighth: 'Oitavo(a)',
  Ninth: 'Nono(a)',
  Tenth: 'Décimo(a)',
  Eleventh: 'Décimo(a) Primeiro(a)',
  Twelfth: 'Décimo(a) Segundo(a)',
};

const ORDINALS_EN = {
  First: '1st',
  Second: '2nd',
  Third: '3rd',
  Fourth: '4th',
  Fifth: '5th',
  Sixth: '6th',
  Seventh: '7th',
  Eighth: '8th',
  Ninth: '9th',
  Tenth: '10th',
  Eleventh: '11th',
  Twelfth: '12th',
};

const EXACT_BONE_TRANSLATIONS = {
  Incus: { pt: 'Bigorna (Ossículo)', la: 'Incus', region: 'head', group: 'ear' },
  Malleus: { pt: 'Martelo (Ossículo)', la: 'Malleus', region: 'head', group: 'ear' },
  Stapes: { pt: 'Estribo (Ossículo)', la: 'Stapes', region: 'head', group: 'ear' },
  Femur: { pt: 'Fêmur', la: 'Femur', region: 'lower_limb', group: 'lower_limb' },
  Fibula: { pt: 'Fíbula', la: 'Fibula', region: 'lower_limb', group: 'lower_limb' },
  Tibia: { pt: 'Tíbia', la: 'Tibia', region: 'lower_limb', group: 'lower_limb' },
  Patella: { pt: 'Patela', la: 'Patella', region: 'lower_limb', group: 'lower_limb' },
  'Hip bone': { pt: 'Osso do Quadril (Pelve)', la: 'Os coxae', region: 'trunk', group: 'pelvis' },
  Calcaneus: { pt: 'Calcâneo', la: 'Calcaneus', region: 'lower_limb', group: 'foot' },
  'Cuboid bone': { pt: 'Osso Cuboide', la: 'Os cuboideum', region: 'lower_limb', group: 'foot' },
  'Intermediate cuneiform bone': {
    pt: 'Osso Cuneiforme Intermédio',
    la: 'Os cuneiforme intermedium',
    region: 'lower_limb',
    group: 'foot',
  },
  'Lateral cuneiform bone': {
    pt: 'Osso Cuneiforme Lateral',
    la: 'Os cuneiforme laterale',
    region: 'lower_limb',
    group: 'foot',
  },
  'Medial cuneiform bone': {
    pt: 'Osso Cuneiforme Medial',
    la: 'Os cuneiforme mediale',
    region: 'lower_limb',
    group: 'foot',
  },
  'Navicular bone': { pt: 'Osso Navicular', la: 'Os naviculare', region: 'lower_limb', group: 'foot' },
  Talus: { pt: 'Tálus', la: 'Talus', region: 'lower_limb', group: 'foot' },
  'Sesamoid bones of foot': {
    pt: 'Ossos Sesamoides do Pé',
    la: 'Ossa sesamoidea pedis',
    region: 'lower_limb',
    group: 'foot',
  },
  Humerus: { pt: 'Úmero', la: 'Humerus', region: 'upper_limb', group: 'arm' },
  Radius: { pt: 'Rádio', la: 'Radius', region: 'upper_limb', group: 'forearm' },
  Ulna: { pt: 'Ulna', la: 'Ulna', region: 'upper_limb', group: 'forearm' },
  Clavicle: { pt: 'Clavícula', la: 'Clavicula', region: 'upper_limb', group: 'shoulder' },
  Scapula: { pt: 'Escápula', la: 'Scapula', region: 'upper_limb', group: 'shoulder' },
  'Capitate bone': { pt: 'Osso Capitato', la: 'Os capitatum', region: 'upper_limb', group: 'hand' },
  'Hamate bone': { pt: 'Osso Hamato', la: 'Os hamatum', region: 'upper_limb', group: 'hand' },
  'Lunate bone': { pt: 'Osso Semilunar', la: 'Os lunatum', region: 'upper_limb', group: 'hand' },
  'Pisiform bone': { pt: 'Osso Pisiforme', la: 'Os pisiforme', region: 'upper_limb', group: 'hand' },
  'Scaphoid bone': { pt: 'Osso Escafoide', la: 'Os scaphoideum', region: 'upper_limb', group: 'hand' },
  'Trapezium bone': { pt: 'Osso Trapézio', la: 'Os trapezium', region: 'upper_limb', group: 'hand' },
  'Trapezoid bone': { pt: 'Osso Trapezoide', la: 'Os trapezoideum', region: 'upper_limb', group: 'hand' },
  'Triquetrum bone': { pt: 'Osso Piramidal', la: 'Os triquetrum', region: 'upper_limb', group: 'hand' },
  'Ethmoid bone': { pt: 'Osso Etmoide', la: 'Os ethmoidale', region: 'head', group: 'skull' },
  'Anterior cells of ethmoid bone': {
    pt: 'Células Etmoidais Anteriores',
    la: 'Cellulae ethmoidales anteriores',
    region: 'head',
    group: 'skull',
  },
  'Middle cells of ethmoid bone': {
    pt: 'Células Etmoidais Médias',
    la: 'Cellulae ethmoidales mediae',
    region: 'head',
    group: 'skull',
  },
  'Posterior cells of ethmoid bone': {
    pt: 'Células Etmoidais Posteriores',
    la: 'Cellulae ethmoidales posteriores',
    region: 'head',
    group: 'skull',
  },
  'Frontal bone': { pt: 'Osso Frontal', la: 'Os frontale', region: 'head', group: 'skull' },
  'Sinus of frontal bone': { pt: 'Seio Frontal', la: 'Sinus frontalis', region: 'head', group: 'skull' },
  'Inferior nasal concha bone': {
    pt: 'Concha Nasal Inferior',
    la: 'Concha nasalis inferior',
    region: 'head',
    group: 'skull',
  },
  'Lacrimal bone': { pt: 'Osso Lacrimal', la: 'Os lacrimale', region: 'head', group: 'skull' },
  Maxilla: { pt: 'Maxila', la: 'Maxilla', region: 'head', group: 'skull' },
  'Nasal bone': { pt: 'Osso Nasal', la: 'Os nasale', region: 'head', group: 'skull' },
  'Occipital bone': { pt: 'Osso Occipital', la: 'Os occipitale', region: 'head', group: 'skull' },
  'Palatine bone': { pt: 'Osso Palatino', la: 'Os palatinum', region: 'head', group: 'skull' },
  'Parietal bone': { pt: 'Osso Parietal', la: 'Os parietale', region: 'head', group: 'skull' },
  'Sphenoid bone': { pt: 'Osso Esfenoide', la: 'Os sphenoidale', region: 'head', group: 'skull' },
  'Sinus of sphenoid bone': { pt: 'Seio Esfenoidal', la: 'Sinus sphenoidalis', region: 'head', group: 'skull' },
  'Temporal bone': { pt: 'Osso Temporal', la: 'Os temporale', region: 'head', group: 'skull' },
  Vomer: { pt: 'Vômer', la: 'Vomer', region: 'head', group: 'skull' },
  'Zygomatic bone': { pt: 'Osso Zigomático', la: 'Os zygomaticum', region: 'head', group: 'skull' },
  'Hyoid bone': { pt: 'Osso Hioide', la: 'Os hyoideum', region: 'head', group: 'larynx' },
  Mandible: { pt: 'Mandíbula', la: 'Mandibula', region: 'head', group: 'skull' },
  'Arytenoid cartilage': {
    pt: 'Cartilagem Aritenoide',
    la: 'Cartilago arytenoidea',
    region: 'head',
    group: 'larynx',
  },
  'Corniculate cartilage': {
    pt: 'Cartilagem Corniculada',
    la: 'Cartilago corniculata',
    region: 'head',
    group: 'larynx',
  },
  'Cricoid cartilage': { pt: 'Cartilagem Cricoide', la: 'Cartilago cricoidea', region: 'head', group: 'larynx' },
  'Thyroid cartilage': {
    pt: 'Cartilagem Tireoide',
    la: 'Cartilago thyroidea',
    region: 'head',
    group: 'larynx',
  },
  'Lateral process of nasal septal cartilage': {
    pt: 'Cartilagem Nasal Lateral',
    la: 'Cartilago nasi lateralis',
    region: 'head',
    group: 'skull',
  },
  'Major alar cartilage': {
    pt: 'Cartilagem Alar Maior',
    la: 'Cartilago alaris major',
    region: 'head',
    group: 'skull',
  },
  'Nasal septal cartilage': {
    pt: 'Cartilagem do Septo Nasal',
    la: 'Cartilago septi nasi',
    region: 'head',
    group: 'skull',
  },
  'Body of sternum': { pt: 'Corpo do Esterno', la: 'Corpus sterni', region: 'trunk', group: 'thorax' },
  'Manubrium of sternum': { pt: 'Manúbrio do Esterno', la: 'Manubrium sterni', region: 'trunk', group: 'thorax' },
  'Xiphoid process': { pt: 'Processo Xifoide', la: 'Processus xiphoideus', region: 'trunk', group: 'thorax' },
  'Atlas (C1)': { pt: 'Atlas (Vértebra C1)', la: 'Atlas (C1)', region: 'head', group: 'spine' },
  'Axis (C2)': { pt: 'Áxis (Vértebra C2)', la: 'Axis (C2)', region: 'head', group: 'spine' },
  Sacrum: { pt: 'Sacro', la: 'Os sacrum', region: 'trunk', group: 'spine' },
  Coccyx: { pt: 'Cóccix', la: 'Os coccygis', region: 'trunk', group: 'spine' },
};

// Textos do grupo inteiro: cada frase precisa valer para todos os membros ou nomear a quem se refere.
const GROUP_DESCRIPTIONS = {
  ear: {
    summary: {
      pt: 'Os ossículos da orelha média (martelo, bigorna e estribo) ficam na cavidade timpânica, dentro do osso temporal.',
      en: 'The auditory ossicles (malleus, incus, and stapes) lie in the tympanic cavity, within the temporal bone.',
    },
    functionText: {
      pt: 'Em conjunto, transmitem as vibrações da membrana timpânica à janela oval da orelha interna.',
      en: 'Together, they transmit vibrations from the tympanic membrane to the oval window of the inner ear.',
    },
  },
  skull: {
    summary: {
      pt: 'Este grupo reúne os ossos do crânio e da face, as cavidades aéreas de alguns deles e as cartilagens do nariz.',
      en: 'This group includes the bones of the cranium and face, the air spaces within some of them, and the nasal cartilages.',
    },
    functionText: {
      pt: 'Em conjunto, formam o arcabouço da cabeça, que protege o encéfalo e delimita as órbitas e as cavidades nasal e oral.',
      en: 'Together, they form the framework of the head, which protects the brain and bounds the orbits and the nasal and oral cavities.',
    },
  },
  larynx: {
    summary: {
      pt: 'Este grupo reúne o osso hioide e as cartilagens da laringe, na região anterior do pescoço.',
      en: 'This group includes the hyoid bone and the laryngeal cartilages, in the anterior neck.',
    },
    functionText: {
      pt: 'Em conjunto, dão suporte à laringe e à língua e participam da respiração, da fala e da deglutição.',
      en: 'Together, they support the larynx and tongue and take part in breathing, speech, and swallowing.',
    },
  },
  teeth: {
    summary: {
      pt: 'Os dentes ficam implantados nos alvéolos da maxila e da mandíbula.',
      en: 'The teeth are set in the alveolar sockets of the maxilla and mandible.',
    },
    functionText: {
      pt: 'Em conjunto, cortam, rasgam e trituram os alimentos; cada tipo de dente tem um papel predominante.',
      en: 'Together, they cut, tear, and grind food; each type of tooth has a predominant role.',
    },
  },
  spine: {
    summary: {
      pt: 'Este grupo reúne as vértebras cervicais, torácicas e lombares, o sacro e o cóccix.',
      en: 'This group includes the cervical, thoracic, and lumbar vertebrae, the sacrum, and the coccyx.',
    },
    functionText: {
      pt: 'Em conjunto, formam a coluna vertebral, eixo de sustentação do tronco e da cabeça, que abriga a medula espinal em parte de sua extensão.',
      en: 'Together, they form the vertebral column, the supporting axis of the trunk and head, which houses the spinal cord along part of its length.',
    },
  },
  thorax: {
    summary: {
      pt: 'Este grupo reúne as costelas, as cartilagens costais e as partes do esterno.',
      en: 'This group includes the ribs, the costal cartilages, and the parts of the sternum.',
    },
    functionText: {
      pt: 'Com as vértebras torácicas, formam a caixa torácica, que protege órgãos do tórax e participa dos movimentos da respiração.',
      en: 'With the thoracic vertebrae, they form the thoracic cage, which protects thoracic organs and takes part in breathing movements.',
    },
  },
  shoulder: {
    summary: {
      pt: 'Este grupo reúne a clavícula e a escápula, ossos do cíngulo do membro superior.',
      en: 'This group includes the clavicle and scapula, the bones of the pectoral girdle.',
    },
    functionText: {
      pt: 'Em conjunto, ligam o membro superior ao tronco e dão fixação a músculos do ombro.',
      en: 'Together, they connect the upper limb to the trunk and give attachment to shoulder muscles.',
    },
  },
  arm: {
    summary: {
      pt: 'O úmero é o osso do braço e se estende do ombro ao cotovelo.',
      en: 'The humerus is the bone of the arm and extends from the shoulder to the elbow.',
    },
    functionText: {
      pt: 'Articula-se com a escápula, o rádio e a ulna e participa dos movimentos do ombro e do cotovelo.',
      en: 'It articulates with the scapula, radius, and ulna and takes part in shoulder and elbow movements.',
    },
  },
  forearm: {
    summary: {
      pt: 'Este grupo reúne o rádio e a ulna, ossos longos do antebraço.',
      en: 'This group includes the radius and ulna, the long bones of the forearm.',
    },
    functionText: {
      pt: 'Em conjunto, participam dos movimentos do cotovelo e da pronação e supinação do antebraço.',
      en: 'Together, they take part in elbow movements and in pronation and supination of the forearm.',
    },
  },
  upper_limb: {
    summary: {
      pt: 'Este grupo reúne ossos do membro superior.',
      en: 'This group includes bones of the upper limb.',
    },
    functionText: {
      pt: 'Em conjunto, sustentam o membro superior e permitem posicionar a mão.',
      en: 'Together, they support the upper limb and allow the hand to be positioned.',
    },
  },
  hand: {
    summary: {
      pt: 'Este grupo reúne os ossos do carpo, os metacarpais e as falanges da mão.',
      en: 'This group includes the carpal bones, the metacarpals, and the phalanges of the hand.',
    },
    functionText: {
      pt: 'Em conjunto, formam o esqueleto do punho e da mão, usado na preensão e na manipulação de objetos.',
      en: 'Together, they form the skeleton of the wrist and hand, used to grip and manipulate objects.',
    },
  },
  pelvis: {
    summary: {
      pt: 'O osso do quadril é formado pela fusão do ílio, do ísquio e do púbis.',
      en: 'The hip bone is formed by the fusion of the ilium, ischium, and pubis.',
    },
    functionText: {
      pt: 'Os dois ossos do quadril, com o sacro e o cóccix, formam a pelve óssea, que transmite o peso do tronco aos membros inferiores e protege órgãos pélvicos.',
      en: 'The two hip bones, with the sacrum and coccyx, form the bony pelvis, which transfers trunk weight to the lower limbs and protects pelvic organs.',
    },
  },
  lower_limb: {
    summary: {
      pt: 'Este grupo reúne os ossos da coxa, do joelho e da perna: fêmur, patela, tíbia e fíbula.',
      en: 'This group includes the bones of the thigh, knee, and leg: femur, patella, tibia, and fibula.',
    },
    functionText: {
      pt: 'Em conjunto, participam da sustentação do corpo e da locomoção, com papéis diferentes: fêmur e tíbia recebem a maior parte da carga.',
      en: 'Together, they take part in body support and locomotion, with different roles: the femur and tibia bear most of the load.',
    },
  },
  foot: {
    summary: {
      pt: 'Este grupo reúne os ossos do tarso, os metatarsais, as falanges e os ossos sesamoides do pé.',
      en: 'This group includes the tarsal bones, the metatarsals, the phalanges, and the sesamoid bones of the foot.',
    },
    functionText: {
      pt: 'Em conjunto, formam o esqueleto do pé, que apoia o corpo no solo e participa da marcha.',
      en: 'Together, they form the skeleton of the foot, which supports the body on the ground and takes part in gait.',
    },
  },
  muscle: {
    summary: {
      pt: 'Este grupo reúne músculos esqueléticos e partes deles, como cabeças e ventres.',
      en: 'This group includes skeletal muscles and parts of them, such as heads and bellies.',
    },
    functionText: {
      pt: 'Conforme o músculo, a contração move articulações, a pele da face, os olhos, a língua ou a laringe, estabiliza segmentos do corpo ou controla aberturas.',
      en: 'Depending on the muscle, contraction moves joints, facial skin, the eyes, the tongue, or the larynx, stabilizes body segments, or controls openings.',
    },
  },
  tendon: {
    summary: {
      pt: 'Este grupo reúne tendões, feitos de tecido conjuntivo denso e ligados a músculos.',
      en: 'This group includes tendons, made of dense connective tissue and joined to muscles.',
    },
    functionText: {
      pt: 'Os tendões não se contraem: transmitem a força gerada pelos músculos.',
      en: 'Tendons do not contract: they transmit the force generated by muscles.',
    },
  },
  tendon_sheath: {
    summary: {
      pt: 'Este grupo reúne as bainhas que envolvem tendões, sobretudo no punho, na mão, no tornozelo e no pé.',
      en: 'This group includes the sheaths that surround tendons, mainly at the wrist, hand, ankle, and foot.',
    },
    functionText: {
      pt: 'Em conjunto, mantêm os tendões no trajeto ou facilitam seu deslizamento.',
      en: 'Together, they keep tendons on course or help them glide.',
    },
  },
  orbit_support: {
    summary: {
      pt: 'Este grupo reúne estruturas de tecido conjuntivo ou cartilagem ligadas às pálpebras e aos músculos do bulbo do olho.',
      en: 'This group includes connective tissue or cartilage structures related to the eyelids and the extraocular muscles.',
    },
    functionText: {
      pt: 'Em conjunto, dão forma às pálpebras e servem de fixação ou guia para músculos que movem o olho.',
      en: 'Together, they shape the eyelids and serve as attachment or guide for muscles that move the eye.',
    },
  },
  fascia: {
    summary: {
      pt: 'Este grupo reúne estruturas de tecido conjuntivo fibroso: fáscias, septos, retináculos, aponeuroses, ligamentos e arcos.',
      en: 'This group includes fibrous connective tissue structures: fasciae, septa, retinacula, aponeuroses, ligaments, and arches.',
    },
    functionText: {
      pt: 'Conforme a estrutura, envolvem ou separam músculos, mantêm tendões no lugar ou servem de fixação.',
      en: 'Depending on the structure, they enclose or separate muscles, hold tendons in place, or serve as attachment.',
    },
  },
  bursa: {
    summary: {
      pt: 'As bolsas sinoviais são pequenos sacos com uma fina camada de líquido, situados em pontos de atrito entre tendões, músculos, pele e ossos.',
      en: 'Synovial bursae are small sacs with a thin film of fluid, located at points of friction between tendons, muscles, skin, and bones.',
    },
    functionText: {
      pt: 'Em conjunto, reduzem o atrito entre as estruturas vizinhas durante o movimento.',
      en: 'Together, they reduce friction between neighboring structures during movement.',
    },
  },
  artery: {
    summary: {
      pt: 'Este grupo reúne artérias, seus ramos, arcos e anastomoses.',
      en: 'This group includes arteries and their branches, arches, and anastomoses.',
    },
    functionText: {
      pt: 'As artérias conduzem o sangue que sai do coração. As da circulação sistêmica levam sangue oxigenado aos tecidos; as pulmonares levam sangue pobre em oxigênio aos pulmões.',
      en: 'Arteries carry blood leaving the heart. Systemic arteries take oxygenated blood to the tissues; pulmonary arteries take oxygen-poor blood to the lungs.',
    },
  },
  vein: {
    summary: {
      pt: 'Este grupo reúne veias, seios venosos e redes venosas. Nem todos têm válvulas.',
      en: 'This group includes veins, venous sinuses, and venous networks. Not all of them have valves.',
    },
    functionText: {
      pt: 'Em conjunto, conduzem o sangue de volta ao coração; o do sistema porta passa antes pelo fígado.',
      en: 'Together, they carry blood back to the heart; blood in the portal system passes through the liver first.',
    },
  },
  heart_chamber: {
    summary: {
      pt: 'Câmara cardíaca: o coração tem quatro, dois átrios e dois ventrículos.',
      en: 'The heart has four chambers: two atria and two ventricles.',
    },
    functionText: {
      pt: 'Os átrios recebem o sangue que chega ao coração; os ventrículos o bombeiam para as artérias.',
      en: 'The atria receive blood arriving at the heart; the ventricles pump it into the arteries.',
    },
  },
  heart_valve: {
    summary: {
      pt: 'Este grupo reúne as válvulas (cúspides) que compõem as valvas do coração.',
      en: 'This group includes the leaflets (cusps) that make up the heart valves.',
    },
    functionText: {
      pt: 'Em conjunto, abrem e fecham a cada batimento e dificultam o refluxo do sangue.',
      en: 'Together, they open and close with each heartbeat and help prevent backflow of blood.',
    },
  },
  papillary_muscle: {
    summary: {
      pt: 'Projeção muscular cônica da parede de um ventrículo, ligada a uma valva atrioventricular pelas cordas tendíneas.',
      en: 'The papillary muscles are projections of the ventricular wall connected to the atrioventricular valves by the chordae tendineae.',
    },
    functionText: {
      pt: 'Contraem-se com os ventrículos e tensionam as cordas tendíneas, o que ajuda a evitar o prolapso das valvas.',
      en: 'They contract with the ventricles and tense the chordae tendineae, helping to prevent valve prolapse.',
    },
  },
  heart_vessel: {
    summary: {
      pt: 'Este grupo reúne estruturas do sistema cardiovascular.',
      en: 'This group includes structures of the cardiovascular system.',
    },
    functionText: {
      pt: 'Em conjunto, o coração e os vasos mantêm o sangue em circulação.',
      en: 'Together, the heart and vessels keep blood circulating.',
    },
  },
  organ: {
    summary: {
      pt: 'Este grupo reúne órgãos internos de diferentes sistemas.',
      en: 'This group includes internal organs from different systems.',
    },
    functionText: {
      pt: 'A função varia conforme o órgão.',
      en: 'Function varies by organ.',
    },
  },
  organ_digestive: {
    summary: {
      pt: 'Este grupo reúne partes do tubo digestório, órgãos e glândulas anexos e pregas do peritônio.',
      en: 'This group includes parts of the digestive tract, accessory organs and glands, and peritoneal folds.',
    },
    functionText: {
      pt: 'Em conjunto, o sistema digestório recebe, transporta e digere os alimentos, absorve nutrientes e elimina resíduos. Cada estrutura participa de parte desse processo.',
      en: 'Together, the digestive system receives, transports, and digests food, absorbs nutrients, and eliminates waste. Each structure takes part in some of this process.',
    },
  },
  organ_respiratory: {
    summary: {
      pt: 'Este grupo reúne vias aéreas, cartilagens da laringe, lobos dos pulmões e pleura.',
      en: 'This group includes airways, laryngeal cartilages, lobes of the lungs, and pleura.',
    },
    functionText: {
      pt: 'Em conjunto, o sistema respiratório conduz o ar e permite as trocas gasosas, que ocorrem nos pulmões.',
      en: 'Together, the respiratory system conducts air and allows gas exchange, which takes place in the lungs.',
    },
  },
  organ_urinary: {
    summary: {
      pt: 'Este grupo reúne os rins e as vias urinárias: pelve renal, ureteres, bexiga e uretra.',
      en: 'This group includes the kidneys and the urinary tract: renal pelvis, ureters, bladder, and urethra.',
    },
    functionText: {
      pt: 'Os rins filtram o sangue e produzem a urina; as vias urinárias a conduzem, armazenam e eliminam.',
      en: 'The kidneys filter blood and produce urine; the urinary tract conveys, stores, and eliminates it.',
    },
  },
  organ_endocrine: {
    summary: {
      pt: 'Este grupo reúne glândulas endócrinas e suas partes.',
      en: 'This group includes endocrine glands and their parts.',
    },
    functionText: {
      pt: 'Em conjunto, liberam hormônios no sangue, que regulam funções como metabolismo, crescimento e resposta ao estresse.',
      en: 'Together, they release hormones into the blood, which regulate functions such as metabolism, growth, and the stress response.',
    },
  },
  organ_reproductive: {
    summary: {
      pt: 'Este grupo reúne órgãos, glândulas e ductos do sistema genital masculino.',
      en: 'This group includes organs, glands, and ducts of the male genital system.',
    },
    functionText: {
      pt: 'Em conjunto, produzem, amadurecem e conduzem os espermatozoides e participam da ejaculação e da ereção.',
      en: 'Together, they produce, mature, and transport sperm and take part in ejaculation and erection.',
    },
  },
  organ_lymphoid: {
    summary: {
      pt: 'Este grupo reúne linfonodos, tonsila palatina, timo e baço.',
      en: 'This group includes lymph nodes, the palatine tonsil, the thymus, and the spleen.',
    },
    functionText: {
      pt: 'Em conjunto, participam da defesa imunológica: linfonodos filtram a linfa, o baço filtra o sangue e o timo participa da maturação de linfócitos T.',
      en: 'Together, they take part in immune defense: lymph nodes filter lymph, the spleen filters blood, and the thymus supports T lymphocyte maturation.',
    },
  },
  brain: {
    summary: {
      pt: 'Este grupo reúne partes do encéfalo: cérebro, diencéfalo, tronco encefálico e cerebelo.',
      en: 'This group includes parts of the brain: cerebrum, diencephalon, brainstem, and cerebellum.',
    },
    functionText: {
      pt: 'Em conjunto, o encéfalo processa informações sensoriais e participa do movimento, da cognição, da memória e do controle de funções vitais. A função varia conforme a região.',
      en: 'Together, the brain processes sensory information and takes part in movement, cognition, memory, and control of vital functions. Function varies by region.',
    },
  },
  nerve: {
    summary: {
      pt: 'Este grupo reúne nervos, raízes, plexos e gânglios, além do quiasma e do trato óptico.',
      en: 'This group includes nerves, roots, plexuses, and ganglia, as well as the optic chiasm and optic tract.',
    },
    functionText: {
      pt: 'Em conjunto, conduzem impulsos entre o sistema nervoso central e o restante do corpo. Podem ter fibras motoras, sensitivas ou autonômicas.',
      en: 'Together, they conduct impulses between the central nervous system and the rest of the body. They may carry motor, sensory, or autonomic fibers.',
    },
  },
  ventricle: {
    summary: {
      pt: 'Este grupo reúne os ventrículos encefálicos, o aqueduto do mesencéfalo e o plexo corióideo.',
      en: 'This group includes the cerebral ventricles, the aqueduct of the midbrain, and the choroid plexus.',
    },
    functionText: {
      pt: 'O plexo corióideo produz a maior parte do líquido cerebrospinal, que circula pelos ventrículos e pelo aqueduto.',
      en: 'The choroid plexus produces most of the cerebrospinal fluid, which circulates through the ventricles and aqueduct.',
    },
  },
  sense_organ: {
    summary: {
      pt: 'Este grupo reúne partes da orelha, do bulbo do olho e do aparelho lacrimal.',
      en: 'This group includes parts of the ear, the eyeball, and the lacrimal apparatus.',
    },
    functionText: {
      pt: 'Em conjunto, participam da visão, da audição e do equilíbrio ou dão suporte e proteção a esses órgãos.',
      en: 'Together, they take part in vision, hearing, and balance, or support and protect these organs.',
    },
  },
  meninges: {
    summary: {
      pt: 'Este grupo reúne partes da dura-máter: a foice do cérebro, o tentório do cerebelo e a dura-máter espinal.',
      en: 'This group includes parts of the dura mater: the falx cerebri, the tentorium cerebelli, and the spinal dura mater.',
    },
    functionText: {
      pt: 'Em conjunto, ajudam a proteger e sustentar o encéfalo e a medula espinal.',
      en: 'Together, they help protect and support the brain and spinal cord.',
    },
  },
  spinal_cord: {
    summary: {
      pt: 'Este grupo reúne partes da medula espinal: canal central, substância cinzenta, núcleos, fascículos e tratos.',
      en: 'This group includes parts of the spinal cord: central canal, gray matter, nuclei, fasciculi, and tracts.',
    },
    functionText: {
      pt: 'Em conjunto, a medula espinal conduz informações entre o encéfalo e o corpo e participa de reflexos.',
      en: 'Together, the spinal cord carries information between the brain and body and takes part in reflexes.',
    },
  },
};

// Ordinais latinos por gênero. A TA2 numera costelas, metacarpais e metatarsais assim.
const ORDINAL_STEMS_LA = {
  First: 'prim', Second: 'secund', Third: 'terti', Fourth: 'quart', Fifth: 'quint', Sixth: 'sext',
  Seventh: 'septim', Eighth: 'octav', Ninth: 'non', Tenth: 'decim', Eleventh: 'undecim', Twelfth: 'duodecim',
};

function ordinalLa(ordinal, ending) {
  const key = ordinal[0].toUpperCase() + ordinal.slice(1).toLowerCase();
  const stem = ORDINAL_STEMS_LA[key];
  return stem ? `${stem}${ending}` : null;
}

function translatePatternBone(baseName) {
  // Costelas: "First rib" .. "Twelfth rib"
  const ribMatch = baseName.match(/^([A-Za-z]+) rib$/);
  if (ribMatch) {
    const ord = ribMatch[1];
    const ordPt = ORDINALS_PT[ord] ?? ord;
    return {
      pt: `${ordPt.replace(/o\(a\)/g, 'a')} Costela`,
      en: `${ORDINALS_EN[ord] ?? ord} Rib`,
      la: ordinalLa(ord, 'a') && `Costa ${ordinalLa(ord, 'a')}`,
      region: 'trunk',
      group: 'thorax',
    };
  }

  // Cartilagens costais: "Costal cartilage of first rib"
  const cartMatch = baseName.match(/^Costal cartilage of ([a-z]+) rib$/i);
  if (cartMatch) {
    const key = cartMatch[1][0].toUpperCase() + cartMatch[1].slice(1).toLowerCase();
    const ordPt = (ORDINALS_PT[key] ?? key).replace(/o\(a\)/g, 'a');
    return {
      pt: `Cartilagem Costal da ${ordPt} Costela`,
      en: `Costal Cartilage of ${ORDINALS_EN[key] ?? key} Rib`,
      la: ordinalLa(key, 'ae') && `Cartilago costalis costae ${ordinalLa(key, 'ae')}`,
      region: 'trunk',
      group: 'thorax',
    };
  }

  // Vértebras: "Vertebra C3", "Vertebra T12", "Vertebra L5"
  const vertMatch = baseName.match(/^Vertebra ([CTL])(\d+)$/);
  if (vertMatch) {
    const [, type, num] = vertMatch;
    const typeInfo = {
      C: { pt: 'Cervical', la: 'cervicalis', region: 'head' },
      T: { pt: 'Torácica', la: 'thoracica', region: 'trunk' },
      L: { pt: 'Lombar', la: 'lumbalis', region: 'trunk' },
    }[type];
    return {
      pt: `Vértebra ${type}${num} (${typeInfo.pt})`,
      en: `Vertebra ${type}${num}`,
      la: `Vertebra ${typeInfo.la} ${num}`,
      region: typeInfo.region,
      group: 'spine',
    };
  }

  // Metacarpos e Metatarsos: "First metacarpal bone", "Third metatarsal bone"
  const metaMatch = baseName.match(/^([A-Za-z]+) (metacarpal|metatarsal) bone$/);
  if (metaMatch) {
    const [, ord, kind] = metaMatch;
    const ordPt = (ORDINALS_PT[ord] ?? ord).replace(/\(a\)/g, '');
    const isFoot = kind === 'metatarsal';
    return {
      pt: `${ordPt} ${isFoot ? 'Metatarso' : 'Metacarpo'}`,
      en: `${ORDINALS_EN[ord] ?? ord} ${isFoot ? 'Metatarsal' : 'Metacarpal'}`,
      la: ordinalLa(ord, 'um') && `Os ${ordinalLa(ord, 'um')} ${isFoot ? 'metatarsi' : 'metacarpi'}`,
      region: isFoot ? 'lower_limb' : 'upper_limb',
      group: isFoot ? 'foot' : 'hand',
    };
  }

  // Falanges: "Proximal/Middle/Distal phalanx of first..fifth finger of hand/foot"
  const phalanxMatch = baseName.match(
    /^(Proximal|Middle|Distal) phalanx of ([a-z]+) finger of (hand|foot)$/i,
  );
  if (phalanxMatch) {
    const [, seg, ordRaw, limb] = phalanxMatch;
    const segPt = { Proximal: 'Falange Proximal', Middle: 'Falange Média', Distal: 'Falange Distal' }[seg];
    const segLa = { Proximal: 'Phalanx proximalis', Middle: 'Phalanx media', Distal: 'Phalanx distalis' }[seg];
    const fingerNum = { first: '1º', second: '2º', third: '3º', fourth: '4º', fifth: '5º' }[
      ordRaw.toLowerCase()
    ];
    const isFoot = limb.toLowerCase() === 'foot';
    return {
      pt: `${segPt} do ${fingerNum} Dedo ${isFoot ? 'do Pé' : 'da Mão'}`,
      en: `${seg} Phalanx of ${fingerNum} ${isFoot ? 'Toe' : 'Finger'}`,
      la: ordinalLa(ordRaw, 'i') && `${segLa} digiti ${ordinalLa(ordRaw, 'i')} ${isFoot ? 'pedis' : 'manus'}`,
      region: isFoot ? 'lower_limb' : 'upper_limb',
      group: isFoot ? 'foot' : 'hand',
    };
  }

  // Dentes: "Upper/Lower ... incisor/canine/premolar/molar tooth"
  const toothMatch = baseName.match(/^(Upper|Lower) (.+)$/);
  if (toothMatch) {
    const [, arch, rest] = toothMatch;
    const archPt = arch === 'Upper' ? 'Superior' : 'Inferior';
    const toothMap = {
      'medial incisor': { pt: 'Incisivo Central', la: 'Dens incisivus medialis' },
      'lateral incisor': { pt: 'Incisivo Lateral', la: 'Dens incisivus lateralis' },
      canine: { pt: 'Canino', la: 'Dens caninus' },
      'first premolar': { pt: 'Primeiro Pré-Molar', la: 'Dens premolaris primus' },
      'second premolar': { pt: 'Segundo Pré-Molar', la: 'Dens premolaris secundus' },
      'first molar tooth': { pt: 'Primeiro Molar', la: 'Dens molaris primus' },
      'second molar tooth': { pt: 'Segundo Molar', la: 'Dens molaris secundus' },
    };
    const mapped = toothMap[rest];
    if (mapped) {
      return {
        pt: `Dente ${mapped.pt} ${archPt}`,
        en: baseName,
        la: `${mapped.la} ${arch === 'Upper' ? 'superior' : 'inferior'}`,
        region: 'head',
        group: 'teeth',
      };
    }
  }

  return null;
}

function inferRegionFromName(name) {
  const n = name.toLowerCase();
  if (
    /capitis|cervical|colli|temporal|masseter|mandib|maxil|fac|nasal|orbit|auricul|tongue|gloss|pharyn|laryn|hyoid|ocular|orbicularis|zygomatic|frontalis|occipital|platysma|sternocleidomastoid|carotid|jugular/.test(
      n,
    )
  ) {
    return 'head';
  }
  if (
    /brach|antebrach|deltoid|wrist|hand|palm|carpal|metacarp|pollic|digiti manus|finger of hand|scapula|clavic|subclav|biceps brach|triceps brach|pronator|supinator|ulnar|radial|axillary/.test(
      n,
    )
  ) {
    return 'upper_limb';
  }
  if (
    /femor|crural|poplite|ankle|foot|plantar|tars|metatars|calcane|talus|patell|tibial|fibular|perone|glute|quadriceps|rectus femoris|vastus|sartorius|gracilis|adductor|gastrocnemius|soleus|saphenous|halluc/.test(
      n,
    )
  ) {
    return 'lower_limb';
  }
  return 'trunk';
}

const COMMON_MUSCLE_MAP = {
  Diaphragm: { pt: 'Diafragma', la: 'Diaphragma' },
  'Pectoralis major': { pt: 'Músculo Peitoral Maior', la: 'Musculus pectoralis major' },
  'Pectoralis minor': { pt: 'Músculo Peitoral Menor', la: 'Musculus pectoralis minor' },
  'Serratus anterior': { pt: 'Músculo Serrátil Anterior', la: 'Musculus serratus anterior' },
  'Latissimus dorsi': { pt: 'Músculo Latíssimo do Dorso', la: 'Musculus latissimus dorsi' },
  'Rhomboid major': { pt: 'Músculo Romboide Maior', la: 'Musculus rhomboideus major' },
  'Rhomboid minor': { pt: 'Músculo Romboide Menor', la: 'Musculus rhomboideus minor' },
  'Levator scapulae': { pt: 'Músculo Levantador da Escápula', la: 'Musculus levator scapulae' },
  'Rectus abdominis': { pt: 'Músculo Reto do Abdome', la: 'Musculus rectus abdominis' },
  'External oblique': { pt: 'Músculo Oblíquo Externo do Abdome', la: 'Musculus obliquus externus abdominis' },
  'External abdominal oblique': { pt: 'Músculo Oblíquo Externo do Abdome', la: 'Musculus obliquus externus abdominis' },
  'Internal oblique': { pt: 'Músculo Oblíquo Interno do Abdome', la: 'Musculus obliquus internus abdominis' },
  'Internal abdominal oblique': { pt: 'Músculo Oblíquo Interno do Abdome', la: 'Musculus obliquus internus abdominis' },
  'Transversus abdominis': { pt: 'Músculo Transverso do Abdome', la: 'Musculus transversus abdominis' },
  'Quadratus lumborum': { pt: 'Músculo Quadrado Lombar', la: 'Musculus quadratus lumborum' },
  'Gluteus maximus': { pt: 'Músculo Glúteo Máximo', la: 'Musculus gluteus maximus' },
  'Gluteus medius': { pt: 'Músculo Glúteo Médio', la: 'Musculus gluteus medius' },
  'Gluteus minimus': { pt: 'Músculo Glúteo Mínimo', la: 'Musculus gluteus minimus' },
  Piriformis: { pt: 'Músculo Piriforme', la: 'Musculus piriformis' },
  'Tensor fasciae latae': { pt: 'Músculo Tensor da Fáscia Lata', la: 'Musculus tensor fasciae latae' },
  'Psoas major': { pt: 'Músculo Psoas Maior', la: 'Musculus psoas major' },
  Iliacus: { pt: 'Músculo Ilíaco', la: 'Musculus iliacus' },
  'Rectus femoris': { pt: 'Músculo Reto Femoral', la: 'Musculus rectus femoris' },
  'Vastus lateralis': { pt: 'Músculo Vasto Lateral', la: 'Musculus vastus lateralis' },
  'Vastus medialis': { pt: 'Músculo Vasto Medial', la: 'Musculus vastus medialis' },
  'Vastus intermedius': { pt: 'Músculo Vasto Intermédio', la: 'Musculus vastus intermedius' },
  Sartorius: { pt: 'Músculo Sartório', la: 'Musculus sartorius' },
  Gracilis: { pt: 'Músculo Grácil', la: 'Musculus gracilis' },
  Pectineus: { pt: 'Músculo Pectíneo', la: 'Musculus pectineus' },
  'Adductor longus': { pt: 'Músculo Adutor Longo', la: 'Musculus adductor longus' },
  'Adductor brevis': { pt: 'Músculo Adutor Curto', la: 'Musculus adductor brevis' },
  'Adductor magnus': { pt: 'Músculo Adutor Magno', la: 'Musculus adductor magnus' },
  'Biceps femoris': { pt: 'Músculo Bíceps Femoral', la: 'Musculus biceps femoris' },
  Semitendinosus: { pt: 'Músculo Semitendíneo', la: 'Musculus semitendinosus' },
  Semimembranosus: { pt: 'Músculo Semimembranáceo', la: 'Musculus semimembranosus' },
  'Tibialis anterior': { pt: 'Músculo Tibial Anterior', la: 'Musculus tibialis anterior' },
  'Tibialis posterior': { pt: 'Músculo Tibial Posterior', la: 'Musculus tibialis posterior' },
  Gastrocnemius: { pt: 'Músculo Gastrocnêmio', la: 'Musculus gastrocnemius' },
  Soleus: { pt: 'Músculo Sóleo', la: 'Musculus soleus' },
  Sternocleidomastoid: { pt: 'Músculo Esternocleidomastóideo', la: 'Musculus sternocleidomastoideus' },
  Platysma: { pt: 'Músculo Platisma', la: 'Platysma' },
  Trapezius: { pt: 'Músculo Trapézio', la: 'Musculus trapezius' },
  Deltoid: { pt: 'Músculo Deltoide', la: 'Musculus deltoideus' },
  Supraspinatus: { pt: 'Músculo Supraespinal', la: 'Musculus supraspinatus' },
  Infraspinatus: { pt: 'Músculo Infraespinal', la: 'Musculus infraspinatus' },
  Subscapularis: { pt: 'Músculo Subescapular', la: 'Musculus subscapularis' },
  'Teres major': { pt: 'Músculo Redondo Maior', la: 'Musculus teres major' },
  'Teres minor': { pt: 'Músculo Redondo Menor', la: 'Musculus teres minor' },
  'Biceps brachii': { pt: 'Músculo Bíceps Braquial', la: 'Musculus biceps brachii' },
  Brachialis: { pt: 'Músculo Braquial', la: 'Musculus brachialis' },
  Coracobrachialis: { pt: 'Músculo Coracobraquial', la: 'Musculus coracobrachialis' },
  'Triceps brachii': { pt: 'Músculo Tríceps Braquial', la: 'Musculus triceps brachii' },
  Brachioradialis: { pt: 'Músculo Braquiorradial', la: 'Musculus brachioradialis' },
  'Pronator teres': { pt: 'Músculo Pronador Redondo', la: 'Musculus pronator teres' },
  Supinator: { pt: 'Músculo Supinador', la: 'Musculus supinator' },
  Masseter: { pt: 'Músculo Masseter', la: 'Musculus masseter' },
  Temporalis: { pt: 'Músculo Temporal', la: 'Musculus temporalis' },
  Buccinator: { pt: 'Músculo Bucinador', la: 'Musculus buccinator' },
};

const COMMON_VESSEL_MAP = {
  'Axillary vein': { pt: 'Veia Axilar', la: 'Vena axillaris' },
  'Axillary artery': { pt: 'Artéria Axilar', la: 'Arteria axillaris' },
  'Subclavian vein': { pt: 'Veia Subclávia', la: 'Vena subclavia' },
  'Subclavian artery': { pt: 'Artéria Subclávia', la: 'Arteria subclavia' },
  'Brachial vein': { pt: 'Veia Braquial', la: 'Vena brachialis' },
  'Brachial artery': { pt: 'Artéria Braquial', la: 'Arteria brachialis' },
  'Radial vein': { pt: 'Veia Radial', la: 'Vena radialis' },
  'Radial artery': { pt: 'Artéria Radial', la: 'Arteria radialis' },
  'Ulnar vein': { pt: 'Veia Ulnar', la: 'Vena ulnaris' },
  'Ulnar artery': { pt: 'Artéria Ulnar', la: 'Arteria ulnaris' },
  'Cephalic vein': { pt: 'Veia Cefálica', la: 'Vena cephalica' },
  'Basilic vein': { pt: 'Veia Basílica', la: 'Vena basilica' },
  'Internal jugular vein': { pt: 'Veia Jugular Interna', la: 'Vena jugularis interna' },
  'External jugular vein': { pt: 'Veia Jugular Externa', la: 'Vena jugularis externa' },
  'Internal carotid artery': { pt: 'Artéria Carótida Interna', la: 'Arteria carotis interna' },
  'External carotid artery': { pt: 'Artéria Carótida Externa', la: 'Arteria carotis externa' },
  'Left common carotid artery': { pt: 'Artéria Carótida Comum Esquerda', la: 'Arteria carotis communis sinistra' },
  'Right common carotid artery': { pt: 'Artéria Carótida Comum Direita', la: 'Arteria carotis communis dextra' },
  'Vertebral artery': { pt: 'Artéria Vertebral', la: 'Arteria vertebralis' },
  'Femoral artery': { pt: 'Artéria Femoral', la: 'Arteria femoralis' },
  'Deep femoral artery': { pt: 'Artéria Femoral Profunda', la: 'Arteria profunda femoris' },
  'Femoral vein': { pt: 'Veia Femoral', la: 'Vena femoralis' },
  'Great saphenous vein': { pt: 'Veia Safena Magna', la: 'Vena saphena magna' },
  'Small saphenous vein': { pt: 'Veia Safena Parva', la: 'Vena saphena parva' },
  'Popliteal artery': { pt: 'Artéria Poplítea', la: 'Arteria poplitea' },
  'Popliteal vein': { pt: 'Veia Poplítea', la: 'Vena poplitea' },
  'Anterior tibial artery': { pt: 'Artéria Tibial Anterior', la: 'Arteria tibialis anterior' },
  'Posterior tibial artery': { pt: 'Artéria Tibial Posterior', la: 'Arteria tibialis posterior' },
  'Common iliac artery': { pt: 'Artéria Ilíaca Comum', la: 'Arteria iliaca communis' },
  'External iliac artery': { pt: 'Artéria Ilíaca Externa', la: 'Arteria iliaca externa' },
  'Internal iliac artery': { pt: 'Artéria Ilíaca Interna', la: 'Arteria iliaca interna' },
  'Common iliac vein': { pt: 'Veia Ilíaca Comum', la: 'Vena iliaca communis' },
  'External iliac vein': { pt: 'Veia Ilíaca Externa', la: 'Vena iliaca externa' },
  'Internal iliac vein': { pt: 'Veia Ilíaca Interna', la: 'Vena iliaca interna' },
  'Renal artery': { pt: 'Artéria Renal', la: 'Arteria renalis' },
  'Renal vein': { pt: 'Veia Renal', la: 'Vena renalis' },
  'Superior mesenteric artery': { pt: 'Artéria Mesentérica Superior', la: 'Arteria mesenterica superior' },
  'Inferior mesenteric artery': { pt: 'Artéria Mesentérica Inferior', la: 'Arteria mesenterica inferior' },
  'Splenic artery': { pt: 'Artéria Esplênica', la: 'Arteria splenica' },
  'Celiac trunk': { pt: 'Tronco Celíaco', la: 'Truncus coeliacus' },
  'Azygos vein': { pt: 'Veia Ázigo', la: 'Vena azygos' },
  'Hepatic portal vein': { pt: 'Veia Porta Hepática', la: 'Vena portae hepatis' },
  'Left coronary artery': { pt: 'Artéria Coronária Esquerda', la: 'Arteria coronaria sinistra' },
  'Right coronary artery': { pt: 'Artéria Coronária Direita', la: 'Arteria coronaria dextra' },
  'Great cardiac vein': { pt: 'Veia Cardíaca Magna', la: 'Vena cardiaca magna' },
  'Middle cardiac vein': { pt: 'Veia Cardíaca Média', la: 'Vena cardiaca media' },
  'Left atrium': { pt: 'Átrio Esquerdo', la: 'Atrium sinistrum' },
  'Right atrium': { pt: 'Átrio Direito', la: 'Atrium dextrum' },
  'Left ventricle': { pt: 'Ventrículo Esquerdo', la: 'Ventriculus sinister' },
  'Right ventricle': { pt: 'Ventrículo Direito', la: 'Ventriculus dexter' },
  'Abdominal aorta': { pt: 'Aorta Abdominal', la: 'Aorta abdominalis' },
  'Ascending aorta': { pt: 'Aorta Ascendente', la: 'Aorta ascendens' },
  'Thoracic aorta': { pt: 'Aorta Torácica', la: 'Aorta thoracica' },
  'Aortic arch': { pt: 'Arco da Aorta', la: 'Arcus aortae' },
  'Superior vena cava': { pt: 'Veia Cava Superior', la: 'Vena cava superior' },
  'Inferior vena cava': { pt: 'Veia Cava Inferior', la: 'Vena cava inferior' },
};

// O modelo muscular também traz tendões, bainhas, fáscias e bolsas, que não são músculos.
function getMuscularGroup(name) {
  if (/^tensor fasciae latae/i.test(name)) return 'muscle';
  if (/bursa/i.test(name)) return 'bursa';
  if (/sheath/i.test(name)) return 'tendon_sheath';
  if (/^(superior|inferior) tarsus$|^common tendinous ring$|^trochlea of/i.test(name)) return 'orbit_support';
  if (/fascia|septum|retinaculum|aponeurosis|arch|ligament|^linea alba$|^iliotibial tract$/i.test(name)) return 'fascia';
  if (/tendon/i.test(name)) return 'tendon';
  return 'muscle';
}

function translateNonSkeletalStructure(baseName, system) {
  const cleanBase =
    baseName.startsWith('(') && baseName.endsWith(')')
      ? baseName.slice(1, -1).trim()
      : baseName.trim();
  const region = inferRegionFromName(cleanBase);

  if (system === 'muscular') {
    const withoutSuffix = cleanBase.replace(/\s+muscles?$/i, '').trim();
    const commonMatch = COMMON_MUSCLE_MAP[withoutSuffix] ?? COMMON_MUSCLE_MAP[cleanBase];

    const group = getMuscularGroup(cleanBase);

    if (commonMatch) {
      return { pt: MUSCLE_NAMES_PT[cleanBase] ?? commonMatch.pt, en: cleanBase, la: commonMatch.la, region, group };
    }

    const trailingMuscle = cleanBase.match(/^(.+?)\s+muscles?$/i);
    const la = trailingMuscle ? `Musculus ${trailingMuscle[1].toLowerCase()}` : cleanBase;
    // Sem tradução, mantém o nome em inglês em vez de misturar idiomas
    const pt = MUSCLE_NAMES_PT[cleanBase] ?? cleanBase;

    return { pt, en: cleanBase, la, region, group };
  }

  if (system === 'vascular') {
    const vesselEntry = VESSEL_ENTRIES[cleanBase];
    if (vesselEntry) {
      return {
        pt: vesselEntry.pt,
        en: vesselEntry.en ?? cleanBase,
        la: vesselEntry.la,
        region: vesselEntry.region,
        group: vesselEntry.group,
      };
    }

    const isVein = /vein|vena|venous|sinus/i.test(cleanBase);
    const isArtery = /artery|arteria|aorta|trunk|branch/i.test(cleanBase);
    const group = isVein ? 'vein' : isArtery ? 'artery' : 'heart_vessel';

    const exactVessel = COMMON_VESSEL_MAP[cleanBase];
    if (exactVessel) {
      return { pt: exactVessel.pt, en: cleanBase, la: exactVessel.la, region, group };
    }

    let la = cleanBase;
    const trailingVein = cleanBase.match(/^(.+?)\s+vein$/i);
    const trailingArtery = cleanBase.match(/^(.+?)\s+artery$/i);
    if (trailingVein) la = `Vena ${trailingVein[1].toLowerCase()}`;
    else if (trailingArtery) la = `Arteria ${trailingArtery[1].toLowerCase()}`;

    let pt = cleanBase
      .replace(/papillary muscle/gi, 'Músculo Papilar')
      .replace(/semilunar leaflet/gi, 'Cúspide Semilunar')
      .replace(/leaflet/gi, 'Cúspide')
      .replace(/pulmonary valve/gi, 'Valva Pulmonar')
      .replace(/atrioventricular valve/gi, 'Valva Atrioventricular')
      .replace(/pulmonary/gi, 'Pulmonar')
      .replace(/coronary/gi, 'Coronária')
      .replace(/cardiac/gi, 'Cardíaca')
      .replace(/carotid/gi, 'Carótida')
      .replace(/jugular/gi, 'Jugular')
      .replace(/axillary/gi, 'Axilar')
      .replace(/brachial/gi, 'Braquial')
      .replace(/subclavian/gi, 'Subclávia')
      .replace(/femoral/gi, 'Femoral')
      .replace(/popliteal/gi, 'Poplítea')
      .replace(/saphenous/gi, 'Safena')
      .replace(/iliac/gi, 'Ilíaca')
      .replace(/renal/gi, 'Renal')
      .replace(/left lung/gi, 'Pulmão Esquerdo')
      .replace(/right lung/gi, 'Pulmão Direito')
      .replace(/heart/gi, 'Coração')
      .replace(/branches/gi, 'Ramos')
      .replace(/branch/gi, 'Ramo')
      .replace(/\bof\b/gi, 'de')
      .replace(/\bsuperior\b/gi, 'Superior')
      .replace(/\binferior\b/gi, 'Inferior')
      .replace(/\banterior\b/gi, 'Anterior')
      .replace(/\bposterior\b/gi, 'Posterior')
      .replace(/\bcommon\b/gi, 'Comum')
      .replace(/\binternal\b/gi, 'Interna')
      .replace(/\bexternal\b/gi, 'Externa')
      .replace(/\bleft\b/gi, 'Esquerda')
      .replace(/\bright\b/gi, 'Direita');

    if (/\s+arteries$/i.test(pt)) {
      pt = `Artérias ${pt.replace(/\s+arteries$/i, '').trim()}`;
    } else if (/\s+artery$/i.test(pt)) {
      pt = `Artéria ${pt.replace(/\s+artery$/i, '').trim()}`;
    } else if (/\s+veins$/i.test(pt)) {
      pt = `Veias ${pt.replace(/\s+veins$/i, '').trim()}`;
    } else if (/\s+vein$/i.test(pt)) {
      pt = `Veia ${pt.replace(/\s+vein$/i, '').trim()}`;
    }

    return { pt, en: cleanBase, la, region, group };
  }

  if (system === 'nervous') {
    const cleanNeuro = cleanBase.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
    const neuroEntry = NERVOUS_ENTRIES[cleanBase] ?? NERVOUS_ENTRIES[cleanNeuro];
    if (neuroEntry) {
      return {
        pt: neuroEntry.pt,
        en: neuroEntry.en ?? cleanNeuro,
        la: neuroEntry.la,
        region: neuroEntry.region,
        group: neuroEntry.group,
      };
    }

    const regionNeuro = /spinal|sympathetic/i.test(cleanNeuro) ? 'trunk' : 'head';

    const groupNeuro = /nerve|gangli|root/i.test(cleanNeuro)
      ? 'nerve'
      : /lacrimal|cochlea|vestibul|tympan|eyeball/i.test(cleanNeuro)
        ? 'sense_organ'
        : 'brain';

    let pt = cleanNeuro
      .replace(/^Straight gyrus \(Gyrus rectus\)$/i, 'Giro Reto')
      .replace(/^Insula \(.+\)$/i, 'Ínsula (Giro Subcentral e Sulcos)')
      .replace(/^Opercular part of inferior frontal gyrus$/i, 'Parte Opercular do Giro Frontal Inferior')
      .replace(/^Triangular part of inferior frontal gyrus$/i, 'Parte Triangular do Giro Frontal Inferior')
      .replace(/^Orbital part of inferior frontal gyrus$/i, 'Parte Orbital do Giro Frontal Inferior')
      .replace(/^Accessory nucleus of oculomotor nerve$/i, 'Núcleo Acessório do Nervo Oculomotor (Edinger-Westphal)')
      .replace(/^Nucleus of oculomotor nerve$/i, 'Núcleo do Nervo Oculomotor (NC III)')
      .replace(/^Nucleus of abducens nerve$/i, 'Núcleo do Nervo Abducente (NC VI)')
      .replace(/^Motor nucleus of facial nerve$/i, 'Núcleo Motor do Nervo Facial (NC VII)')
      .replace(/^Nucleus of accessory nerve$/i, 'Núcleo do Nervo Acessório (NC XI)')
      .replace(/^Superior salivatory nucleus$/i, 'Núcleo Salivatório Superior')
      .replace(/^Anterior cochlear nucleus$/i, 'Núcleo Coclear Anterior')
      .replace(/^Vestibular nuclei$/i, 'Núcleos Vestibulares')
      .replace(/gyrus and sulcus/gi, 'Giro e Sulco')
      .replace(/gyri/gi, 'Giros')
      .replace(/gyrus/gi, 'Giro')
      .replace(/sulci/gi, 'Sulcos')
      .replace(/sulcus/gi, 'Sulco')
      .replace(/lobule/gi, 'Lóbulo')
      .replace(/pole/gi, 'Polo')
      .replace(/plane/gi, 'Plano')
      .replace(/insula/gi, 'Ínsula')
      .replace(/cingulate/gi, 'do Cíngulo')
      .replace(/precentral/gi, 'Pré-Central')
      .replace(/postcentral/gi, 'Pós-Central')
      .replace(/paracentral/gi, 'Paracentral')
      .replace(/supramarginal/gi, 'Supramarginal')
      .replace(/angular/gi, 'Angular')
      .replace(/lingual/gi, 'Lingual')
      .replace(/calcarine/gi, 'Calcarino')
      .replace(/parieto-occipital/gi, 'Parieto-Occipital')
      .replace(/occipitotemporal/gi, 'Occipitotemporal')
      .replace(/frontopolar/gi, 'Frontopolar')
      .replace(/frontomarginal/gi, 'Frontomarginal')
      .replace(/intraparietal/gi, 'Intraparietal')
      .replace(/subparietal/gi, 'Subparietal')
      .replace(/collateral/gi, 'Colateral')
      .replace(/olfactory/gi, 'Olfatório')
      .replace(/circular/gi, 'Circular')
      .replace(/lunate/gi, 'Semilunar')
      .replace(/quadrangular/gi, 'Quadrangular')
      .replace(/semilunar/gi, 'Semilunar')
      .replace(/biventral/gi, 'Biventral')
      .replace(/gracile/gi, 'Grácil')
      .replace(/parahippocampal/gi, 'Para-Hipocampal')
      .replace(/H-shaped orbital/gi, 'Orbitais em H')
      .replace(/frontal/gi, 'Frontal')
      .replace(/parietal/gi, 'Parietal')
      .replace(/temporal/gi, 'Temporal')
      .replace(/occipital/gi, 'Occipital')
      .replace(/orbital/gi, 'Orbital')
      .replace(/central/gi, 'Central')
      .replace(/transverse/gi, 'Transverso')
      .replace(/middle/gi, 'Médio')
      .replace(/superior/gi, 'Superior')
      .replace(/inferior/gi, 'Inferior')
      .replace(/anterior/gi, 'Anterior')
      .replace(/posterior/gi, 'Posterior')
      .replace(/lateral/gi, 'Lateral')
      .replace(/medial/gi, 'Medial')
      .replace(/dorsal/gi, 'Dorsal')
      .replace(/ventral/gi, 'Ventral')
      .replace(/marginal/gi, 'Marginal')
      .replace(/posteroventral/gi, 'Póstero-Ventral')
      .replace(/\bpart\b/gi, 'Parte')
      .replace(/\bof\b/gi, 'da');

    // Reordena substantivo principal ("Giro", "Sulco", "Lóbulo", "Polo", "Plano") para o início em português
    const headReorder = pt.match(/^(.+?)\s+(Giro e Sulco|Giros|Giro|Sulcos|Sulco|Lóbulo|Polo|Plano)(\s*\(.+\))?$/i);
    if (headReorder) {
      const [, mods, headWord, paren] = headReorder;
      pt = `${headWord} ${mods.trim()}${paren ?? ''}`;
    }

    let la = cleanNeuro
      .replace(/\(.+\)/g, '')
      .trim();
    if (/\bgyrus$/i.test(la)) la = `Gyrus ${la.replace(/\s*gyrus$/i, '').toLowerCase()}`;
    else if (/\bgyri$/i.test(la)) la = `Gyri ${la.replace(/\s*gyri$/i, '').toLowerCase()}`;
    else if (/\bsulcus$/i.test(la)) la = `Sulcus ${la.replace(/\s*sulcus$/i, '').toLowerCase()}`;
    else if (/\bsulci$/i.test(la)) la = `Sulci ${la.replace(/\s*sulci$/i, '').toLowerCase()}`;
    else if (/\blobule$/i.test(la)) la = `Lobulus ${la.replace(/\s*lobule$/i, '').toLowerCase()}`;

    return { pt, en: cleanNeuro, la, region: regionNeuro, group: groupNeuro };
  }

  // Sistema visceral / órgãos e sistema linfoide
  const organEntry = ORGAN_ENTRIES[cleanBase];
  if (organEntry) {
    return {
      pt: organEntry.pt,
      en: cleanBase,
      la: organEntry.la,
      region: organEntry.region,
      group: organEntry.group,
    };
  }

  const ptOrgan = cleanBase
    .replace(/segment of liver/gi, 'Segmento do Fígado')
    .replace(/segmental bronchus of left lung/gi, 'Brônquio Segmentar do Pulmão Esquerdo')
    .replace(/segmental bronchus of right lung/gi, 'Brônquio Segmentar do Pulmão Direito')
    .replace(/lobar bronchus/gi, 'Brônquio Lobar')
    .replace(/parathyroid gland/gi, 'Glândula Paratireoide')
    .replace(/\bgland\b/gi, 'Glândula')
    .replace(/\bduct\b/gi, 'Ducto')
    .replace(/\bbronchus\b/gi, 'Brônquio')
    .replace(/\bnodes\b/gi, 'Linfonodos')
    .replace(/\bnode\b/gi, 'Linfonodo')
    .replace(/\bof\b/gi, 'de')
    .replace(/\bleft\b/gi, 'Esquerdo')
    .replace(/\bright\b/gi, 'Direito');

  return { pt: ptOrgan, en: cleanBase, la: cleanBase, region, group: 'organ' };
}

export function isFasciaOrBursa(name) {
  const n = name ?? '';
  if (/^septum pellucidum|^septum of|^tensor fasciae latae/i.test(n)) return false;
  return /fascia|retinaculum|septum|aponeurosis|bursa|iliopectineal arch|transverse metatarsal ligament|^pleura$|^greater omentum$|^lesser omentum$|^mesocolon$|^meso-appendix$|^falx cerebri$|^tentorium cerebelli|^spinal dura$/i.test(
    n,
  );
}

function formatPortugueseSide(ptBase, side) {
  if (!side) return '';
  if (/^(Artérias|Veias|Células|Bolsas|Bainhas|Porções|Divisões|Raízes|Fibras)(?!\p{L})/iu.test(ptBase)) {
    return side === 'l' ? ' Esquerdas' : ' Direitas';
  }
  if (/^(Ossos|Músculos|Ramos|Giros|Sulcos|Núcleos|Gânglios|Linfonodos|Nervos|Tratos|Fascículos)\b/i.test(ptBase)) {
    return side === 'l' ? ' Esquerdos' : ' Direitos';
  }
  const isFeminine =
    /^(Artéria|Veia|Clavícula|Escápula|Patela|Tíbia|Fíbula|Ulna|Costela|Cartilagem|Falange|Maxila|Concha|Bigorna|Fáscia|Bolsa|Aponeurose|Bainha|Linha|Lâmina|Tróclea|Cabeça|Porção|Parte|Glândula|Cúspide|Valva|Válvula|Pelve|Oliva|Pirâmide|Ponte|Base|Fossa|Ínsula|Estria|Substância|Asa|Tonsila|Raiz|Membrana|Cóclea|Tuba|Ampola|Foice|Dura-Máter|Divisão|Câmara|Córnea|Íris|Retina|Esclera|Corda|Comissura|Cauda|Língula|Úvula|Lente|Formação|Rede|Anastomose|Bifurcação|Primeira|Segunda|Terceira|Quarta|Quinta|Sexta|Sétima|Oitava|Nona|Décima)\b/i.test(
      ptBase,
    );
  if (isFeminine) {
    return side === 'l' ? ' Esquerda' : ' Direita';
  }
  return side === 'l' ? ' Esquerdo' : ' Direito';
}

function formatLatinSide(laBase, side) {
  if (!side || !laBase) return '';
  if (/^(Nodi|Nervi|Rami|Nuclei|Gyri|Sulci)\b/i.test(laBase)) {
    return side === 'l' ? ' sinistri' : ' dextri';
  }
  if (/^(Arteriae|Venae|Cellulae|Valvulae|Cuspides|Radices|Fibrae|Divisiones)\b/i.test(laBase)) {
    return side === 'l' ? ' sinistrae' : ' dextrae';
  }
  if (/^(Ganglia|Ossa)\b/i.test(laBase)) {
    return side === 'l' ? ' sinistra' : ' dextra';
  }
  if (
    /^(Arteria|Vena|Valva|Valvula|Cuspis|Bifurcatio|Anastomosis|Clavicula|Scapula|Patella|Tibia|Fibula|Ulna|Costa|Maxilla|Cartilago|Phalanx|Glandula|Fascia|Bursa|Concha|Aponeurosis|Oliva|Pyramis|Incus|Epididymis|Basis|Fossa|Insula|Stria|Substantia|Ala|Tonsilla|Radix|Membrana|Cochlea|Tuba|Ampulla|Pars|Pelvis|Divisio|Camera|Cornea|Iris|Retina|Sclera|Chorda|Commissura|Cauda|Lingula|Uvula|Medulla|Lens|Formatio)\b/i.test(
      laBase,
    )
  ) {
    return side === 'l' ? ' sinistra' : ' dextra';
  }
  if (/^(Femur|Os\b|Rete|Atrium|Ligamentum|Retinaculum|Septum|Corpus|Tentorium|Chiasma|Putamen|Vestibulum|Ganglion|Cornu|Segmentum|Folium|Tuber|Planum|Mesencephalon)\b/i.test(laBase)) {
    return side === 'l' ? ' sinistrum' : ' dextrum';
  }
  return side === 'l' ? ' sinister' : ' dexter';
}

/**
 * Resolve dinamicamente qualquer nome de malha vindo do Z-Anatomy (.glb)
 * para um objeto completo compatível com o painel de detalhes e busca multilíngue.
 */
export function resolveDynamicAnatomyEntry(meshName, system = 'skeletal') {
  if (!meshName) return null;

  let side = null;
  let baseName = meshName;
  if (meshName.endsWith('.l')) {
    side = 'l';
    baseName = meshName.slice(0, -2);
  } else if (meshName.endsWith('.r')) {
    side = 'r';
    baseName = meshName.slice(0, -2);
  }

  const exact = system === 'skeletal' ? EXACT_BONE_TRANSLATIONS[baseName] : null;
  const pattern =
    system === 'skeletal'
      ? (exact ?? translatePatternBone(baseName))
      : translateNonSkeletalStructure(baseName, system);

  const ptBase = pattern ? pattern.pt : baseName;
  const laBase = pattern ? pattern.la : baseName;
  const sidePt = formatPortugueseSide(ptBase, side);
  const sideEn = side === 'l' ? 'Left ' : side === 'r' ? 'Right ' : '';
  const sideLa = formatLatinSide(laBase, side);

  const ptName = `${ptBase}${sidePt}`;
  const enName = `${sideEn}${pattern?.en ?? baseName}`;
  const laName = laBase ? `${laBase}${sideLa}` : null;
  const group = pattern?.group ?? null;
  const region = pattern?.region ?? 'trunk';
  const desc = GROUP_DESCRIPTIONS[group] ?? null;

  return {
    id: meshName,
    system,
    region,
    group,
    names: {
      pt: ptName,
      en: enName,
      la: laName,
    },
    summary: desc?.summary ?? null,
    functionText: desc?.functionText ?? null,
    // O texto descreve o grupo, não a peça: quem o exibe precisa dizer isso.
    summaryScope: 'group',
    connections: [],
    focusTarget: [0, 1.0, 0],
  };
}
