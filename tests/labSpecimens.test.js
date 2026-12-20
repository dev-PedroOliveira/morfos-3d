import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getLabSpecimenById,
  LAB_REGIONS,
  LAB_SPECIMENS,
  labPinToCatalogEntry,
  labSpecimenToCatalogEntry,
  searchLabSpecimens,
} from '../src/data/labSpecimens.js';
import { clearAnatomyDataCache, loadLabGuide } from '../src/services/anatomyDataLoader.js';
import { buildAnatomyLinkIndex } from '../src/utils/anatomyLinker.js';

function createLocalLabFetch() {
  return async (url) => {
    const fp = path.resolve('public', url.replace(/^\/+/, ''));
    if (!fs.existsSync(fp)) return { ok: false, status: 404 };
    return {
      ok: true,
      json: async () => JSON.parse(fs.readFileSync(fp, 'utf8')),
    };
  };
}

test('LAB_SPECIMENS possui as duas peças iniciais com todos os campos obrigatórios', () => {
  assert.ok(LAB_SPECIMENS.length >= 2);

  const validRegions = new Set(LAB_REGIONS.filter((r) => r.id !== 'all').map((r) => r.id));

  for (const specimen of LAB_SPECIMENS) {
    assert.ok(specimen.id, 'id obrigatório');
    assert.ok(specimen.title?.pt, `title.pt obrigatório em ${specimen.id}`);
    assert.ok(specimen.subtitle, `subtitle obrigatório em ${specimen.id}`);
    assert.ok(validRegions.has(specimen.region), `região válida em ${specimen.id}`);
    assert.ok(specimen.type, `type obrigatório em ${specimen.id}`);
    assert.ok(specimen.modelPath?.endsWith('.glb'), `modelPath .glb obrigatório em ${specimen.id}`);
    assert.ok(Array.isArray(specimen.tags) && specimen.tags.length > 0, `tags em ${specimen.id}`);
    assert.ok(Array.isArray(specimen.defaultCamera?.position), `defaultCamera.position em ${specimen.id}`);
    assert.ok(Array.isArray(specimen.defaultCamera?.target), `defaultCamera.target em ${specimen.id}`);
    assert.ok(specimen.credits?.author && specimen.credits?.license, `credits em ${specimen.id}`);
    assert.ok(Array.isArray(specimen.pins) && specimen.pins.length > 0, `pins em ${specimen.id}`);
  }
});

test('paridade total de IDs, contagem, nomes (names:{pt,en,la}) e numeração entre LAB_SPECIMENS e public/data/lab/*.json', async () => {
  clearAnatomyDataCache();
  const fetchImpl = createLocalLabFetch();

  for (const specimen of LAB_SPECIMENS) {
    const jsonPath = path.resolve('public/data/lab', `${specimen.id}.json`);
    const rawJson = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    const rawItems = rawJson.groups.flatMap((g) => g.items);

    // Schema padronizado: todos os itens usam names: { pt, en, la }
    for (const item of rawItems) {
      assert.ok(item.names?.pt && item.names?.en && item.names?.la, `${specimen.id}:${item.id} deve usar names:{pt,en,la}`);
      assert.equal('pt' in item, false, `${specimen.id}:${item.id} não deve ter chave plana pt`);
      assert.equal('en' in item, false, `${specimen.id}:${item.id} não deve ter chave plana en`);
      assert.equal('la' in item, false, `${specimen.id}:${item.id} não deve ter chave plana la`);
    }

    const guide = await loadLabGuide(specimen.id, specimen, { fetchImpl });
    assert.equal(guide.isFallback, false);
    const guideItems = guide.groups.flatMap((g) => g.items);

    // Contagem exata e paridade de IDs
    assert.equal(specimen.pins.length, guideItems.length, `Contagem divergente em ${specimen.id}`);
    assert.deepEqual(
      specimen.pins.map((p) => p.id),
      guideItems.map((i) => i.id),
      `IDs divergentes em ${specimen.id}`,
    );

    // Sem números falsos ou duplicados; conjunto de números de pins deve ser contíguo (1..N)
    const seenNumbers = new Set();
    for (const item of guideItems) {
      if (item.hasPin) {
        assert.ok(
          Number.isInteger(item.number) && item.number >= 1,
          `${specimen.id}:${item.id} deve ter número inteiro >= 1`,
        );
        assert.equal(seenNumbers.has(item.number), false, `Número duplicado ${item.number} em ${specimen.id}`);
        seenNumbers.add(item.number);
      } else {
        assert.equal(item.number, null, `${specimen.id}:${item.id} sem pin deve ter number: null`);
        assert.equal(item.pin2d, null, `${specimen.id}:${item.id} sem pin não deve ter pin2d`);
      }
    }
    const sortedNumbers = [...seenNumbers].sort((a, b) => a - b);
    assert.deepEqual(
      sortedNumbers,
      Array.from({ length: sortedNumbers.length }, (_, idx) => idx + 1),
      `Numeração de pins não contígua em ${specimen.id}`,
    );

    if (specimen.id === 'head_sagittal') {
      assert.equal(seenNumbers.size, 25, 'head_sagittal deve ter 25 pins calibrados');
      const theoreticalIds = guideItems.filter((item) => !item.hasPin).map((item) => item.id);
      assert.deepEqual(theoreticalIds, ['septo-nasal', 'celulas-etmoidais', 'seio-maxilar']);
    }

    // Paridade de nomes, groupId, number e pin2d
    for (let i = 0; i < guideItems.length; i += 1) {
      assert.deepEqual(specimen.pins[i].names, guideItems[i].names);
      assert.equal(specimen.pins[i].groupId, guideItems[i].groupId);
      assert.equal(specimen.pins[i].number, guideItems[i].number);
      assert.deepEqual(specimen.pins[i].pin2d ?? null, guideItems[i].pin2d ?? null);
    }
  }
});

test('busca inteligente encontra peças por estruturas de todos os grupos (com e sem pin)', () => {
  const frontalResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'seio frontal' });
  assert.equal(frontalResults.length, 1);
  assert.equal(frontalResults[0].specimen.id, 'head_sagittal');
  assert.ok(frontalResults[0].matchedPins.some((pin) => pin.id === 'seio-frontal'));

  const epiglottisResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'epiglottis' });
  assert.equal(epiglottisResults.length, 1);
  assert.equal(epiglottisResults[0].specimen.id, 'head_sagittal');
  assert.ok(epiglottisResults[0].matchedPins.some((pin) => pin.id === 'cartilagem-epiglote-valecula'));

  const hyoidResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'osso hioide' });
  assert.equal(hyoidResults.length, 2);
  assert.ok(
    hyoidResults.some(
      (r) => r.specimen.id === 'head_sagittal' && r.matchedPins.some((pin) => pin.id === 'osso-hioide'),
    ),
  );
  assert.ok(
    hyoidResults.some(
      (r) =>
        r.specimen.id === 'airways_lungs' &&
        r.matchedPins.some((pin) => pin.id === 'sec:airways:hyoid-membrane'),
    ),
  );

  const vocalResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'vocal folds' });
  assert.equal(vocalResults.length, 1);
  assert.ok(vocalResults[0].matchedPins.some((pin) => pin.id === 'pregas-vocais'));

  const calcarineResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'sulco calcarino' });
  assert.equal(calcarineResults.length, 1);
  assert.equal(calcarineResults[0].specimen.id, 'brain_midsagittal');
  assert.ok(calcarineResults[0].matchedPins.some((pin) => pin.id === 'sec:brain:calcarine'));

  const pyramidResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'piramide renal' });
  assert.equal(pyramidResults.length, 1);
  assert.equal(pyramidResults[0].specimen.id, 'kidney_coronal');
  assert.ok(pyramidResults[0].matchedPins.some((pin) => pin.id === 'sec:kidney:pyramid'));

  const pelvisResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'pelve renal' });
  assert.equal(pelvisResults.length, 1);
  assert.equal(pelvisResults[0].specimen.id, 'kidney_coronal');
  assert.ok(pelvisResults[0].matchedPins.some((pin) => pin.id === 'sec:kidney:pelvis'));

  const carinaResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'carina' });
  assert.equal(carinaResults.length, 1);
  assert.equal(carinaResults[0].specimen.id, 'airways_lungs');
  assert.ok(carinaResults[0].matchedPins.some((pin) => pin.id === 'sec:airways:carina'));

  const lingulaResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'lingula' });
  assert.equal(lingulaResults.length, 1);
  assert.equal(lingulaResults[0].specimen.id, 'airways_lungs');
  assert.ok(lingulaResults[0].matchedPins.some((pin) => pin.id === 'sec:airways:lingula'));

  const rightBronchusResults = searchLabSpecimens(LAB_SPECIMENS, {
    query: 'bronquio principal direito',
  });
  assert.equal(rightBronchusResults.length, 1);
  assert.equal(rightBronchusResults[0].specimen.id, 'airways_lungs');
  assert.ok(
    rightBronchusResults[0].matchedPins.some((pin) => pin.id === 'sec:airways:right-main-bronchus'),
  );

  const endometriumResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'endometrio' });
  assert.equal(endometriumResults.length, 1);
  assert.equal(endometriumResults[0].specimen.id, 'female_reproductive');
  assert.ok(endometriumResults[0].matchedPins.some((pin) => pin.id === 'sec:femrep:endometrium'));

  const ampullaResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'ampola da tuba' });
  assert.equal(ampullaResults.length, 1);
  assert.equal(ampullaResults[0].specimen.id, 'female_reproductive');
  assert.ok(ampullaResults[0].matchedPins.some((pin) => pin.id === 'sec:femrep:tubal-ampulla'));

  const fornixResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'fornice vaginal' });
  assert.equal(fornixResults.length, 1);
  assert.equal(fornixResults[0].specimen.id, 'female_reproductive');
  assert.ok(fornixResults[0].matchedPins.some((pin) => pin.id === 'sec:femrep:vaginal-fornix'));

  const wirsungResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'wirsung' });
  assert.equal(wirsungResults.length, 1);
  assert.equal(wirsungResults[0].specimen.id, 'pancreas_coronal');
  assert.ok(wirsungResults[0].matchedPins.some((pin) => pin.id === 'sec:pancreas:main-duct'));

  const uncinateResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'processo uncinado' });
  assert.equal(uncinateResults.length, 1);
  assert.equal(uncinateResults[0].specimen.id, 'pancreas_coronal');
  assert.ok(
    uncinateResults[0].matchedPins.some((pin) => pin.id === 'sec:pancreas:uncinate-process'),
  );

  const treitzResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'flexura duodenojejunal' });
  assert.equal(treitzResults.length, 2);
  assert.ok(
    treitzResults.some(
      (result) =>
        result.specimen.id === 'pancreas_coronal' &&
        result.matchedPins.some((pin) => pin.id === 'sec:pancreas:duodenum-4'),
    ),
  );
  assert.ok(
    treitzResults.some(
      (result) =>
        result.specimen.id === 'intestines' &&
        result.matchedPins.some((pin) => pin.id === 'sec:intestines:duodenojejunal'),
    ),
  );

  const centralTendonResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'centro tendineo' });
  assert.equal(centralTendonResults.length, 1);
  assert.equal(centralTendonResults[0].specimen.id, 'diaphragm');
  assert.ok(
    centralTendonResults[0].matchedPins.some((pin) => pin.id === 'sec:diaphragm:central-tendon'),
  );

  const esophagealHiatusResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'hiato esofagico' });
  assert.equal(esophagealHiatusResults.length, 1);
  assert.equal(esophagealHiatusResults[0].specimen.id, 'diaphragm');
  assert.ok(
    esophagealHiatusResults[0].matchedPins.some(
      (pin) => pin.id === 'sec:diaphragm:esophageal-hiatus',
    ),
  );

  const rightCrusResults = searchLabSpecimens(LAB_SPECIMENS, {
    query: 'pilar diafragmatico direito',
  });
  assert.equal(rightCrusResults.length, 1);
  assert.equal(rightCrusResults[0].specimen.id, 'diaphragm');
  assert.ok(rightCrusResults[0].matchedPins.some((pin) => pin.id === 'sec:diaphragm:right-crus'));

  const leftPulmVeinsResults = searchLabSpecimens(LAB_SPECIMENS, {
    query: 'veias pulmonares esquerdas',
  });
  assert.equal(leftPulmVeinsResults.length, 1);
  assert.equal(leftPulmVeinsResults[0].specimen.id, 'cardiopulmonary_section');
  assert.ok(
    leftPulmVeinsResults[0].matchedPins.some((pin) => pin.id === 'sec:cardiopulm:pulmonary-veins'),
  );

  const leftBrachioVeinResults = searchLabSpecimens(LAB_SPECIMENS, {
    query: 'veia braquiocefalica esquerda',
  });
  assert.equal(leftBrachioVeinResults.length, 1);
  assert.equal(leftBrachioVeinResults[0].specimen.id, 'cardiopulmonary_section');
  assert.ok(
    leftBrachioVeinResults[0].matchedPins.some(
      (pin) => pin.id === 'sec:cardiopulm:left-brachiocephalic-vein',
    ),
  );

  const horizontalFissureResults = searchLabSpecimens(LAB_SPECIMENS, {
    query: 'fissura horizontal',
  });
  assert.ok(
    horizontalFissureResults.some(
      (result) =>
        result.specimen.id === 'cardiopulmonary_section' &&
        result.matchedPins.some((pin) => pin.id === 'sec:cardiopulm:horizontal-fissure'),
    ),
  );

  const detrusorResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'detrusor' });
  assert.equal(detrusorResults.length, 1);
  assert.equal(detrusorResults[0].specimen.id, 'male_reproductive');
  assert.ok(detrusorResults[0].matchedPins.some((pin) => pin.id === 'sec:malerep:detrusor'));

  const membranousUrethraResults = searchLabSpecimens(LAB_SPECIMENS, {
    query: 'uretra membranosa',
  });
  assert.equal(membranousUrethraResults.length, 1);
  assert.equal(membranousUrethraResults[0].specimen.id, 'male_reproductive');
  assert.ok(
    membranousUrethraResults[0].matchedPins.some(
      (pin) => pin.id === 'sec:malerep:membranous-urethra',
    ),
  );

  const epididymisResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'epididimo' });
  assert.equal(epididymisResults.length, 1);
  assert.equal(epididymisResults[0].specimen.id, 'male_reproductive');
  assert.ok(epididymisResults[0].matchedPins.some((pin) => pin.id === 'sec:malerep:epididymis'));

  const caudateLobeResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'lobo caudado' });
  assert.equal(caudateLobeResults.length, 1);
  assert.equal(caudateLobeResults[0].specimen.id, 'liver_biliary');
  assert.ok(caudateLobeResults[0].matchedPins.some((pin) => pin.id === 'sec:liver:caudate-lobe'));

  const calotResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'trigono cistico' });
  assert.equal(calotResults.length, 1);
  assert.equal(calotResults[0].specimen.id, 'liver_biliary');
  assert.ok(calotResults[0].matchedPins.some((pin) => pin.id === 'sec:liver:cystic-calot'));

  const portalVeinResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'veia porta hepatica' });
  assert.equal(portalVeinResults.length, 1);
  assert.equal(portalVeinResults[0].specimen.id, 'liver_biliary');
  assert.ok(portalVeinResults[0].matchedPins.some((pin) => pin.id === 'sec:liver:portal-vein'));

  const angularIncisureResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'incisura angular' });
  assert.equal(angularIncisureResults.length, 1);
  assert.equal(angularIncisureResults[0].specimen.id, 'stomach_coronal');
  assert.ok(
    angularIncisureResults[0].matchedPins.some((pin) => pin.id === 'sec:stomach:angular-incisure'),
  );

  const gastricRugaeResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'pregas gastricas' });
  assert.equal(gastricRugaeResults.length, 1);
  assert.equal(gastricRugaeResults[0].specimen.id, 'stomach_coronal');
  assert.ok(gastricRugaeResults[0].matchedPins.some((pin) => pin.id === 'sec:stomach:body'));

  const lactiferousDuctsResults = searchLabSpecimens(LAB_SPECIMENS, {
    query: 'ductos lactiferos',
  });
  assert.equal(lactiferousDuctsResults.length, 1);
  assert.equal(lactiferousDuctsResults[0].specimen.id, 'breast_anatomy');
  assert.ok(
    lactiferousDuctsResults[0].matchedPins.some(
      (pin) => pin.id === 'sec:breast:lactiferous-ducts',
    ),
  );

  const montgomeryResults = searchLabSpecimens(LAB_SPECIMENS, {
    query: 'tuberculos de montgomery',
  });
  assert.equal(montgomeryResults.length, 1);
  assert.equal(montgomeryResults[0].specimen.id, 'breast_anatomy');
  assert.ok(montgomeryResults[0].matchedPins.some((pin) => pin.id === 'sec:breast:areola'));

  const appendixResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'apendice vermiforme' });
  assert.equal(appendixResults.length, 1);
  assert.equal(appendixResults[0].specimen.id, 'intestines');
  assert.ok(appendixResults[0].matchedPins.some((pin) => pin.id === 'sec:intestines:appendix'));

  const taeniaeResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'tenias do colon' });
  assert.equal(taeniaeResults.length, 1);
  assert.equal(taeniaeResults[0].specimen.id, 'intestines');
  assert.ok(taeniaeResults[0].matchedPins.some((pin) => pin.id === 'sec:intestines:taeniae-coli'));

  const pectinateResults = searchLabSpecimens(LAB_SPECIMENS, { query: 'linha pectinea' });
  assert.equal(pectinateResults.length, 1);
  assert.equal(pectinateResults[0].specimen.id, 'intestines');
  assert.ok(
    pectinateResults[0].matchedPins.some((pin) => pin.id === 'sec:intestines:anal-canal'),
  );
});

test('busca inteligente ignora acentos e filtra por região', () => {
  const accentless = searchLabSpecimens(LAB_SPECIMENS, { query: 'encefalo' });
  assert.ok(accentless.some((r) => r.specimen.id === 'brain_midsagittal'));

  const neuroOnly = searchLabSpecimens(LAB_SPECIMENS, { region: 'neuro' });
  assert.equal(neuroOnly.length, 1);
  assert.equal(neuroOnly[0].specimen.id, 'brain_midsagittal');

  const thoraxOnly = searchLabSpecimens(LAB_SPECIMENS, { region: 'thorax_heart' });
  assert.equal(thoraxOnly.length, 6);
  assert.deepEqual(
    thoraxOnly.map((r) => r.specimen.id),
    [
      'heart_4chamber',
      'heart_external',
      'airways_lungs',
      'diaphragm',
      'cardiopulmonary_section',
      'breast_anatomy',
    ],
  );

  const abdomenOnly = searchLabSpecimens(LAB_SPECIMENS, { region: 'abdomen_pelvis' });
  assert.equal(abdomenOnly.length, 7);
  assert.deepEqual(
    abdomenOnly.map((r) => r.specimen.id),
    [
      'kidney_coronal',
      'female_reproductive',
      'pancreas_coronal',
      'male_reproductive',
      'liver_biliary',
      'stomach_coronal',
      'intestines',
    ],
  );
});

test('classificação de system por estrutura individual e conversão para Tutor IA', async () => {
  clearAnatomyDataCache();
  const fetchImpl = createLocalLabFetch();

  const brain = getLabSpecimenById('brain_midsagittal');
  const brainGuide = await loadLabGuide('brain_midsagittal', brain, { fetchImpl });
  const brainItems = brainGuide.groups.flatMap((g) => g.items);

  const acaEntry = labPinToCatalogEntry(brain, brainItems.find((i) => i.id === 'sec:brain:aca'));
  assert.equal(acaEntry.system, 'vascular');
  const ponsEntry = labPinToCatalogEntry(brain, brainItems.find((i) => i.id === 'sec:brain:pons'));
  assert.equal(ponsEntry.system, 'nervous');

  const head = getLabSpecimenById('head_sagittal');
  const headGuide = await loadLabGuide('head_sagittal', head, { fetchImpl });
  const headItems = headGuide.groups.flatMap((g) => g.items);

  const hyoidEntry = labPinToCatalogEntry(head, headItems.find((i) => i.id === 'osso-hioide'));
  assert.equal(hyoidEntry.system, 'skeletal');
  const genioglossusEntry = labPinToCatalogEntry(
    head,
    headItems.find((i) => i.id === 'musculo-genioglosso'),
  );
  assert.equal(genioglossusEntry.system, 'muscular');
  const frontalSinusEntry = labPinToCatalogEntry(head, headItems.find((i) => i.id === 'seio-frontal'));
  assert.equal(frontalSinusEntry.system, 'organs');

  const specimenEntry = labSpecimenToCatalogEntry(head, headItems);
  assert.equal(specimenEntry.id, 'lab-specimen:head_sagittal');
  assert.match(specimenEntry.summary.pt, /Pregas vocais e Glote/);
  assert.match(specimenEntry.summary.en, /Vocal folds & Glottis/);
});

test('anatomyLinker vincula termos do Tutor IA aos IDs canônicos e groupId do roteiro JSON', async () => {
  clearAnatomyDataCache();
  const fetchImpl = createLocalLabFetch();

  const head = getLabSpecimenById('head_sagittal');
  const headGuide = await loadLabGuide('head_sagittal', head, { fetchImpl });
  const headItems = headGuide.groups.flatMap((g) => g.items);

  const headLinkIndex = buildAnatomyLinkIndex({
    labSpecimen: head,
    labGuideItems: headItems,
    anatomyLanguage: 'pt',
  });
  const frontalHit = headLinkIndex.termMap.get('seio frontal');
  assert.ok(frontalHit);
  assert.equal(frontalHit.kind, 'labPin');
  assert.equal(frontalHit.id, 'seio-frontal');
  assert.equal(frontalHit.pin.groupId, 'seios-paranasais');

  const brain = getLabSpecimenById('brain_midsagittal');
  const brainGuide = await loadLabGuide('brain_midsagittal', brain, { fetchImpl });
  const brainItems = brainGuide.groups.flatMap((g) => g.items);

  const brainLinkIndex = buildAnatomyLinkIndex({
    labSpecimen: brain,
    labGuideItems: brainItems,
    anatomyLanguage: 'en',
  });
  const fornixHit = brainLinkIndex.termMap.get('fornix');
  assert.ok(fornixHit);
  assert.equal(fornixHit.id, 'sec:brain:fornix');
  assert.equal(fornixHit.pin.groupId, 'commissures_limbic');
});
