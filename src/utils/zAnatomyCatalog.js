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

const GROUP_DESCRIPTIONS = {
  ear: {
    summary: {
      pt: 'Ossículo da orelha média localizado na cavidade timpânica do osso temporal.',
      en: 'Auditory ossicle located within the tympanic cavity of the temporal bone.',
    },
    functionText: {
      pt: 'Transmite e amplifica as vibrações sonoras da membrana timpânica até a janela oval da orelha interna.',
      en: 'Transmits and amplifies sound vibrations from the eardrum to the oval window of the inner ear.',
    },
  },
  skull: {
    summary: {
      pt: 'Estrutura óssea ou cartilaginosa integrante do crânio e do esqueleto facial.',
      en: 'Bony or cartilaginous structure forming part of the neurocranium or facial skeleton.',
    },
    functionText: {
      pt: 'Protege o encéfalo e órgãos sensoriais, estrutura as cavidades nasal e orbital e apoia a mastigação.',
      en: 'Protects the brain and sensory organs, shapes nasal and orbital cavities, and supports mastication.',
    },
  },
  larynx: {
    summary: {
      pt: 'Estrutura osteocartilaginosa da região anterior do pescoço ligada à laringe e à língua.',
      en: 'Osteocartilaginous structure in the anterior neck supporting the larynx and tongue.',
    },
    functionText: {
      pt: 'Mantém a via aérea aberta, participa da fonação (produção da voz) e auxilia na deglutição.',
      en: 'Keeps the airway patent, enables vocalization, and assists during swallowing.',
    },
  },
  teeth: {
    summary: {
      pt: 'Elemento dentário inserido no processo alveolar da maxila ou da mandíbula.',
      en: 'Tooth anchored within the alveolar socket of the maxilla or mandible.',
    },
    functionText: {
      pt: 'Realiza o corte, rasgamento ou trituração dos alimentos durante a mastigação.',
      en: 'Cuts, tears, or grinds food during mastication.',
    },
  },
  spine: {
    summary: {
      pt: 'Segmento ósseo da coluna vertebral articulado por discos intervertebrais e processos articulares.',
      en: 'Bony segment of the vertebral column articulated via intervertebral discs and facet joints.',
    },
    functionText: {
      pt: 'Sustenta a carga axial do corpo, permite mobilidade do tronco/pescoço e protege a medula espinal.',
      en: 'Bears axial body weight, enables trunk and neck mobility, and shields the spinal cord.',
    },
  },
  thorax: {
    summary: {
      pt: 'Componente ósseo ou cartilaginoso da caixa torácica anterior ou lateral.',
      en: 'Bony or cartilaginous component of the thoracic cage.',
    },
    functionText: {
      pt: 'Protege coração, pulmões e grandes vasos, além de permitir a expansão torácica na respiração.',
      en: 'Protects the heart, lungs, and great vessels while enabling chest expansion during breathing.',
    },
  },
  shoulder: {
    summary: {
      pt: 'Osso do cíngulo do membro superior (cintura escapular).',
      en: 'Bone of the pectoral (shoulder) girdle.',
    },
    functionText: {
      pt: 'Conecta o membro superior ao tronco e serve de âncora para os músculos do ombro e dorso.',
      en: 'Connects the upper limb to the trunk and anchors shoulder and back muscles.',
    },
  },
  arm: {
    summary: {
      pt: 'Osso longo do braço situado entre o ombro e o cotovelo.',
      en: 'Long bone of the arm spanning between the shoulder and elbow.',
    },
    functionText: {
      pt: 'Conecta a cintura escapular ao antebraço e atua como alavanca para os movimentos do membro superior.',
      en: 'Connects the pectoral girdle to the forearm and acts as a lever for upper limb movements.',
    },
  },
  forearm: {
    summary: {
      pt: 'Osso longo do antebraço situado entre o cotovelo e o punho.',
      en: 'Long bone of the forearm spanning between the elbow and wrist.',
    },
    functionText: {
      pt: 'Atua na pronação, supinação e transmissão de forças entre a mão e o cotovelo.',
      en: 'Supports pronation, supination, and force transmission between the hand and elbow.',
    },
  },
  upper_limb: {
    summary: {
      pt: 'Osso longo do membro superior entre o ombro, cotovelo e punho.',
      en: 'Long bone of the upper limb spanning the shoulder, elbow, and wrist.',
    },
    functionText: {
      pt: 'Atua como alavanca mecânica para posicionamento da mão e realização de movimentos finos e de força.',
      en: 'Acts as a lever for positioning the hand and performing both power and fine movements.',
    },
  },
  hand: {
    summary: {
      pt: 'Osso do carpo, metacarpo ou falange integrante do esqueleto da mão.',
      en: 'Carpal, metacarpal, or phalangeal bone forming the skeletal framework of the hand.',
    },
    functionText: {
      pt: 'Garante mobilidade, preensão de precisão e força para segurar e manipular objetos.',
      en: 'Provides dexterity, precision grip, and power grasp for manipulating objects.',
    },
  },
  pelvis: {
    summary: {
      pt: 'Osso plano e irregular formado pela fusão do ílio, ísquio e púbis no cíngulo pélvico.',
      en: 'Large irregular bone formed by fusion of the ilium, ischium, and pubis in the pelvic girdle.',
    },
    functionText: {
      pt: 'Transmite o peso do tronco aos membros inferiores e protege órgãos pélvicos.',
      en: 'Transfers trunk weight to the lower limbs and protects pelvic organs.',
    },
  },
  lower_limb: {
    summary: {
      pt: 'Osso principal de sustentação e alavanca do membro inferior.',
      en: 'Major weight-bearing and lever bone of the lower limb.',
    },
    functionText: {
      pt: 'Suporta o peso corporal em pé e possibilita locomoção, corrida e salto.',
      en: 'Supports upright body weight and enables walking, running, and jumping.',
    },
  },
  foot: {
    summary: {
      pt: 'Osso do tarso, metatarso ou falange integrante dos arcos plantares do pé.',
      en: 'Tarsal, metatarsal, or phalangeal bone forming the arches and toes of the foot.',
    },
    functionText: {
      pt: 'Absorve impactos, mantém o equilíbrio corporal e impulsiona a marcha.',
      en: 'Absorbs shock, maintains balance, and propels the body forward during gait.',
    },
  },
  muscle: {
    summary: {
      pt: 'Músculo esquelético estriado inserido por tendões ou aponeuroses para gerar força e movimento.',
      en: 'Striated skeletal muscle attaching via tendons or aponeuroses to produce force and movement.',
    },
    functionText: {
      pt: 'Contrai-se para movimentar articulações, manter a postura corporal e estabilizar segmentos ósseos.',
      en: 'Contracts to move joints, maintain posture, and stabilize skeletal segments.',
    },
  },
  fascia: {
    summary: {
      pt: 'Lâmina ou bainha de tecido conjuntivo fibroso (fáscia, septo, retináculo ou aponeurose) que envolve grupos musculares.',
      en: 'Fibrous connective tissue sheet (fascia, septum, retinaculum, or aponeurosis) enclosing muscle compartments.',
    },
    functionText: {
      pt: 'Compartimenta músculos, reduz atrito durante a contração e ancora tendões e vasos.',
      en: 'Compartmentalizes muscles, reduces friction during contraction, and anchors tendons and vessels.',
    },
  },
  bursa: {
    summary: {
      pt: 'Bolsa sinovial preenchida por líquido localizada entre tendões, músculos e proeminências ósseas.',
      en: 'Fluid-filled synovial sac positioned between tendons, muscles, and bony prominences.',
    },
    functionText: {
      pt: 'Amortece impactos e facilita o deslizamento suave dos tendões sobre os ossos.',
      en: 'Cushions impact and reduces friction as tendons glide over bones.',
    },
  },
  artery: {
    summary: {
      pt: 'Vaso sanguíneo arterial de parede elástica e muscular pertencente ao sistema cardiovascular.',
      en: 'Muscular, elastic arterial blood vessel of the cardiovascular system.',
    },
    functionText: {
      pt: 'Conduz sangue oxigenado (ou pulmonar) do coração para irrigar tecidos e órgãos.',
      en: 'Carries blood away from the heart to perfuse tissues and organs.',
    },
  },
  vein: {
    summary: {
      pt: 'Vaso sanguíneo venoso equipado com válvulas que auxiliam o retorno sanguíneo.',
      en: 'Venous blood vessel equipped with valves aiding unidirectional return.',
    },
    functionText: {
      pt: 'Retorna o sangue dos tecidos periféricos e órgãos de volta ao coração.',
      en: 'Returns blood from peripheral tissues and organs back toward the heart.',
    },
  },
  heart_chamber: {
    summary: {
      pt: 'Câmara cardíaca responsável por receber ou ejetar sangue na circulação pulmonar e sistêmica.',
      en: 'Cardiac chamber responsible for receiving or ejecting blood in the pulmonary and systemic circulations.',
    },
    functionText: {
      pt: 'Os átrios recebem o retorno venoso e os ventrículos bombeiam o sangue sob pressão para as artérias.',
      en: 'Atria receive venous return and ventricles pump blood under pressure into the great arteries.',
    },
  },
  heart_valve: {
    summary: {
      pt: 'Cúspide ou válvula cardíaca que integra o aparelho valvar atrioventricular ou semilunar.',
      en: 'Cardiac valve cusp or semilunar leaflet forming part of the atrioventricular or semilunar valve apparatus.',
    },
    functionText: {
      pt: 'Garante o fluxo unidirecional do sangue através das câmaras cardíacas e impede o refluxo.',
      en: 'Ensures unidirectional blood flow across the cardiac chambers and prevents regurgitation.',
    },
  },
  papillary_muscle: {
    summary: {
      pt: 'Projeção muscular cônica do miocárdio ventricular conectada às cúspides valvares pelas cordas tendíneas.',
      en: 'Conical muscular projection of the ventricular myocardium anchored to valve cusps via chordae tendineae.',
    },
    functionText: {
      pt: 'Contrai-se durante a sístole ventricular para tensionar as cordas tendíneas e impedir o prolapso valvar.',
      en: 'Contracts during ventricular systole to tense the chordae tendineae and prevent valve prolapse.',
    },
  },
  heart_vessel: {
    summary: {
      pt: 'Estrutura do sistema cardiovascular responsável pelo bombeamento e distribuição do sangue.',
      en: 'Cardiovascular structure responsible for pumping and distributing blood.',
    },
    functionText: {
      pt: 'Mantém a circulação sanguínea contínua entre os pulmões e todo o organismo.',
      en: 'Sustains continuous blood circulation between the lungs and the entire body.',
    },
  },
  organ: {
    summary: {
      pt: 'Órgão visceral responsável por funções metabólicas, respiratórias, digestórias ou excretoras.',
      en: 'Visceral organ performing vital metabolic, respiratory, digestive, or excretory functions.',
    },
    functionText: {
      pt: 'Atua na homeostase e manutenção das funções vitais do organismo.',
      en: 'Maintains systemic homeostasis and vital physiological functions.',
    },
  },
  organ_digestive: {
    summary: {
      pt: 'Estrutura do sistema digestório (trato gastrointestinal, glândulas anexas ou peritônio).',
      en: 'Digestive system structure (gastrointestinal tract, accessory glands, or peritoneal fold).',
    },
    functionText: {
      pt: 'Participa da mastigação, deglutição, digestão química/mecânica, absorção de nutrientes e metabolismo.',
      en: 'Participates in mastication, swallowing, chemical and mechanical digestion, nutrient absorption, and metabolism.',
    },
  },
  organ_respiratory: {
    summary: {
      pt: 'Estrutura do sistema respiratório (vias aéreas condutoras, lobos pulmonares ou pleura).',
      en: 'Respiratory system structure (conducting airways, pulmonary lobes, or pleura).',
    },
    functionText: {
      pt: 'Conduz o ar atmosférico e promove as trocas gasosas (oxigenação sanguínea e eliminação de CO₂).',
      en: 'Conducts inhaled air and supports pulmonary gas exchange (blood oxygenation and CO₂ elimination).',
    },
  },
  organ_urinary: {
    summary: {
      pt: 'Estrutura do sistema urinário responsável pela filtração renal, condução ou armazenamento da urina.',
      en: 'Urinary system structure involved in renal filtration, urine transport, or storage.',
    },
    functionText: {
      pt: 'Filtra metabólitos do sangue e regula o equilíbrio hidroeletrolítico e ácido-base do organismo.',
      en: 'Filters metabolic waste from blood and regulates fluid, electrolyte, and acid-base balance.',
    },
  },
  organ_endocrine: {
    summary: {
      pt: 'Glândula endócrina produtora e secretora de hormônios diretamente na corrente sanguínea.',
      en: 'Endocrine gland synthesizing and secreting hormones directly into the bloodstream.',
    },
    functionText: {
      pt: 'Regula o metabolismo, crescimento, resposta ao estresse, equilíbrio hormonal e homeostase sistêmica.',
      en: 'Regulates metabolism, growth, stress response, hormonal signaling, and systemic homeostasis.',
    },
  },
  organ_reproductive: {
    summary: {
      pt: 'Estrutura do sistema genital/reprodutor envolvida na gametogênese, condução ou secreção.',
      en: 'Reproductive system structure involved in gametogenesis, gamete transport, or glandular secretion.',
    },
    functionText: {
      pt: 'Atua na produção de gametas, secreção de hormônios sexuais e funções reprodutivas.',
      en: 'Supports gamete production, sex hormone secretion, and reproductive physiology.',
    },
  },
  organ_lymphoid: {
    summary: {
      pt: 'Órgão ou linfonodo do sistema linfoide responsável pela vigilância e resposta imunológica.',
      en: 'Lymphoid organ or lymph node supporting immune surveillance and lymphatic filtration.',
    },
    functionText: {
      pt: 'Filtra a linfa ou o sangue, matura linfócitos e coordena a defesa imune contra patógenos.',
      en: 'Filters lymph or blood, matures lymphocytes, and coordinates immune defense against pathogens.',
    },
  },
  brain: {
    summary: {
      pt: 'Estrutura do sistema nervoso central (córtex cerebral, núcleos da base, diencéfalo, tronco encefálico ou cerebelo).',
      en: 'Central nervous system structure (cerebral cortex, basal ganglia, diencephalon, brainstem, or cerebellum).',
    },
    functionText: {
      pt: 'Integra informações sensoriais, comanda a motricidade voluntária, equilíbrio, cognição, memória e funções autonômicas.',
      en: 'Integrates sensory input and coordinates motor control, balance, cognition, memory, and autonomic regulation.',
    },
  },
  nerve: {
    summary: {
      pt: 'Feixe neural periférico, raiz de nervo craniano ou cadeia ganglionar autonômica.',
      en: 'Peripheral nerve bundle, cranial nerve root, or autonomic ganglion chain.',
    },
    functionText: {
      pt: 'Conduz impulsos elétricos motores, sensitivos ou autonômicos entre o sistema nervoso central e os órgãos-alvo.',
      en: 'Transmits motor, sensory, or autonomic impulses between the central nervous system and target tissues.',
    },
  },
  ventricle: {
    summary: {
      pt: 'Cavidade encefálica ou estrutura produtora/condutora de líquido cerebrospinal (líquor).',
      en: 'Cerebral ventricular cavity or choroid structure producing and circulating cerebrospinal fluid (CSF).',
    },
    functionText: {
      pt: 'Produz e circula o líquor para proteção mecânica, amortecimento e homeostase química do encéfalo.',
      en: 'Produces and circulates CSF for mechanical cushioning and biochemical homeostasis of the brain.',
    },
  },
  sense_organ: {
    summary: {
      pt: 'Estrutura especializada dos órgãos dos sentidos (aparelho auditivo/vestibular ou aparelho lacrimal/ocular).',
      en: 'Specialized sensory apparatus structure (auditory/vestibular inner ear or lacrimal/ocular system).',
    },
    functionText: {
      pt: 'Capta estímulos sensoriais especiais (audição, equilíbrio) ou protege e lubrifica o bulbo ocular.',
      en: 'Transduces special sensory stimuli (hearing, balance) or lubricates and protects the eyeball.',
    },
  },
  meninges: {
    summary: {
      pt: 'Membrana conjuntiva meníngea (dura-máter, foice cerebral ou tentório cerebelar) que reveste e compartimenta o SNC.',
      en: 'Dural meningeal fold or sheath surrounding and compartmentalizing the central nervous system.',
    },
    functionText: {
      pt: 'Sustenta e protege mecanicamente o encéfalo e a medula espinal dentro do crânio e canal vertebral.',
      en: 'Mechanically stabilizes and protects the brain and spinal cord within the cranial vault and spinal canal.',
    },
  },
  spinal_cord: {
    summary: {
      pt: 'Estrutura da medula espinal (substância cinzenta, cornos, núcleos ou tratos ascendentes e descendentes).',
      en: 'Spinal cord structure (gray matter horns, nuclei, or ascending and descending white matter tracts).',
    },
    functionText: {
      pt: 'Conduz vias motoras e sensitivas entre o encéfalo e o corpo e coordena arcos reflexos espinais.',
      en: 'Relays motor and sensory pathways between the brain and body and coordinates spinal reflex arcs.',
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

function translateNonSkeletalStructure(baseName, system) {
  const cleanBase =
    baseName.startsWith('(') && baseName.endsWith(')')
      ? baseName.slice(1, -1).trim()
      : baseName.trim();
  const region = inferRegionFromName(cleanBase);

  if (system === 'muscular') {
    const withoutSuffix = cleanBase.replace(/\s+muscles?$/i, '').trim();
    const commonMatch = COMMON_MUSCLE_MAP[withoutSuffix] ?? COMMON_MUSCLE_MAP[cleanBase];

    const isBursa = /bursa/i.test(cleanBase);
    const isFascia = /fascia|septum|retinaculum|aponeurosis|arch|ligament/i.test(cleanBase);
    const group = isBursa ? 'bursa' : isFascia ? 'fascia' : 'muscle';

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
  if (/^septum pellucidum|^septum of/i.test(n)) return false;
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
  const group = pattern?.group ?? (system === 'skeletal' ? 'skull' : 'muscle');
  const region = pattern?.region ?? 'trunk';
  const desc = GROUP_DESCRIPTIONS[group] ?? GROUP_DESCRIPTIONS.skull;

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
    summary: desc.summary,
    functionText: desc.functionText,
    // O texto descreve o grupo, não a peça: quem o exibe precisa dizer isso.
    summaryScope: 'group',
    connections: [],
    focusTarget: [0, 1.0, 0],
  };
}
