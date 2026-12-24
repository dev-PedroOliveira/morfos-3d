import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ANATOMY_LANGUAGES,
  getAnatomyName,
  getLocalizedList,
  getLocalizedText,
  readStoredAnatomyLanguage,
  readStoredShowLatinSubtitle,
  readStoredUiLanguage,
  STORAGE_KEYS,
  UI_LANGUAGES,
} from '../src/i18n/localeHelpers.js';
import { translations } from '../src/i18n/translations.js';
import { buildAiTutorContext } from '../src/utils/aiTutorContext.js';
import { buildAnatomyLinkIndex } from '../src/utils/anatomyLinker.js';
import { LAB_SPECIMENS, searchLabSpecimens } from '../src/data/labSpecimens.js';

function collectKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

test('translations possui paridade total de chaves entre pt e en (sem chaves ausentes)', () => {
  const ptKeys = collectKeys(translations.pt);
  const enKeys = collectKeys(translations.en);
  assert.deepEqual(enKeys, ptKeys);
  assert.equal('la' in translations, false);
});

test('helpers de localização resolvem nomes anatômicos e textos educacionais independentemente', () => {
  const structure = {
    names: { pt: 'Fêmur Esquerdo', en: 'Left Femur', la: 'Femur sinistrum' },
    summary: { pt: 'Osso da coxa.', en: 'Thigh bone.' },
    substructures: { pt: ['Cabeça', 'Colo'], en: ['Head', 'Neck'] },
  };

  assert.equal(getAnatomyName(structure, 'pt'), 'Fêmur Esquerdo');
  assert.equal(getAnatomyName(structure, 'en'), 'Left Femur');
  assert.equal(getAnatomyName(structure, 'la'), 'Femur sinistrum');

  assert.equal(getLocalizedText(structure.summary, 'pt'), 'Osso da coxa.');
  assert.equal(getLocalizedText(structure.summary, 'en'), 'Thigh bone.');
  assert.equal(getLocalizedText('Texto legado', 'en'), 'Texto legado');

  assert.deepEqual(getLocalizedList(structure.substructures, 'pt'), ['Cabeça', 'Colo']);
  assert.deepEqual(getLocalizedList(structure.substructures, 'en'), ['Head', 'Neck']);
});

test('persistência em storage lê preferências independentes com fallback seguro', () => {
  const map = new Map([
    [STORAGE_KEYS.uiLanguage, 'en'],
    [STORAGE_KEYS.anatomyLanguage, 'la'],
    [STORAGE_KEYS.showLatinSubtitle, 'false'],
  ]);
  const mockStorage = { getItem: (k) => map.get(k) ?? null };

  assert.equal(readStoredUiLanguage(mockStorage), 'en');
  assert.equal(readStoredAnatomyLanguage(mockStorage), 'la');
  assert.equal(readStoredShowLatinSubtitle(mockStorage), false);

  const invalidStorage = { getItem: () => 'fr' };
  assert.equal(readStoredUiLanguage(invalidStorage), 'pt');
  assert.equal(readStoredAnatomyLanguage(invalidStorage), null);
  assert.equal(readStoredShowLatinSubtitle(invalidStorage), true);
});

test('buildAiTutorContext respeita todas as 6 combinações de uiLanguage × anatomyLanguage', () => {
  const structure = {
    id: 'Femur.l',
    system: 'skeletal',
    region: 'lower_limb',
    names: { pt: 'Fêmur Esquerdo', en: 'Left Femur', la: 'Femur sinistrum' },
    summary: { pt: 'Osso longo da coxa.', en: 'Long bone of the thigh.' },
    functionText: { pt: 'Sustenta o peso.', en: 'Bears body weight.' },
    clinical: { pt: 'Fratura do colo.', en: 'Femoral neck fracture.' },
    connections: ['Tibia.l'],
  };
  const catalogById = {
    'Tibia.l': {
      id: 'Tibia.l',
      names: { pt: 'Tíbia Esquerda', en: 'Left Tibia', la: 'Tibia sinistra' },
    },
  };
  const landmarks = [
    {
      id: 'femoral_head',
      names: { pt: 'Cabeça do Fêmur', en: 'Femoral Head', la: 'Caput femoris' },
      description: { pt: 'Superfície esférica.', en: 'Spherical articular surface.' },
    },
  ];

  for (const uiLanguage of UI_LANGUAGES) {
    for (const anatomyLanguage of ANATOMY_LANGUAGES) {
      const ctx = buildAiTutorContext(structure, uiLanguage, {
        anatomyLanguage,
        catalogById,
        landmarks,
        activeLandmarkId: 'femoral_head',
      });

      assert.equal(ctx.uiLanguage, uiLanguage);
      assert.equal(ctx.anatomyLanguage, anatomyLanguage);
      assert.equal(ctx.name, structure.names[anatomyLanguage]);
      assert.equal(ctx.connections[0], catalogById['Tibia.l'].names[anatomyLanguage]);
      assert.equal(ctx.landmarks[0], landmarks[0].names[anatomyLanguage]);
      assert.equal(ctx.activeLandmark.name, landmarks[0].names[anatomyLanguage]);
      assert.equal(ctx.summary, structure.summary[uiLanguage]);
      assert.equal(ctx.clinical, structure.clinical[uiLanguage]);
      assert.equal(ctx.activeLandmark.description, landmarks[0].description[uiLanguage]);
    }
  }
});

test('buildAnatomyLinkIndex indexa PT, EN e LA simultaneamente e rotula no anatomyLanguage', () => {
  const catalog = [
    {
      id: 'Femur.l',
      system: 'skeletal',
      names: { pt: 'Fêmur Esquerdo', en: 'Left Femur', la: 'Femur sinistrum' },
    },
  ];

  const indexLa = buildAnatomyLinkIndex({ catalog, anatomyLanguage: 'la' });
  assert.equal(indexLa.termMap.get('femur esquerdo')?.label, 'Femur sinistrum');
  assert.equal(indexLa.termMap.get('left femur')?.label, 'Femur sinistrum');
  assert.equal(indexLa.termMap.get('femur sinistrum')?.label, 'Femur sinistrum');

  const indexEn = buildAnatomyLinkIndex({ catalog, anatomyLanguage: 'en' });
  assert.equal(indexEn.termMap.get('femur sinistrum')?.label, 'Left Femur');
});

test('busca do Laboratório aceita termos em PT, EN e Latim independentemente', () => {
  assert.equal(searchLabSpecimens(LAB_SPECIMENS, { query: 'Frontal Sinus' }).length, 1);
  assert.equal(searchLabSpecimens(LAB_SPECIMENS, { query: 'Sinus frontalis' }).length, 1);
  assert.equal(searchLabSpecimens(LAB_SPECIMENS, { query: 'Seio Frontal' }).length, 1);
  const brainstemMatches = searchLabSpecimens(LAB_SPECIMENS, { query: 'brainstem' });
  assert.ok(brainstemMatches.some((r) => r.specimen.id === 'brain_midsagittal'));
});

test('todos os JSONs de public/data/atlas e public/data/lab possuem campos educacionais bilíngues (pt e en)', () => {
  const atlasDir = path.resolve('public/data/atlas');
  const atlasTextFields = [
    'group',
    'proximalInsertion',
    'distalInsertion',
    'innervation',
    'bloodSupply',
    'actions',
    'relations',
    'clinical',
  ];

  for (const file of fs.readdirSync(atlasDir)) {
    if (!file.endsWith('.json') || file === 'manifest.json') continue;
    const data = JSON.parse(fs.readFileSync(path.join(atlasDir, file), 'utf8'));
    for (const [entryKey, entry] of Object.entries(data)) {
      for (const field of atlasTextFields) {
        if (entry[field] === undefined) continue;
        assert.equal(
          typeof entry[field],
          'object',
          `${file} -> ${entryKey}.${field} deve ser objeto { pt, en }`,
        );
        assert.ok(entry[field].pt?.trim(), `${file} -> ${entryKey}.${field}.pt ausente`);
        assert.ok(entry[field].en?.trim(), `${file} -> ${entryKey}.${field}.en ausente`);
      }
      if (entry.substructures !== undefined) {
        assert.ok(
          Array.isArray(entry.substructures.pt) && Array.isArray(entry.substructures.en),
          `${file} -> ${entryKey}.substructures deve ser { pt: [], en: [] }`,
        );
        assert.equal(entry.substructures.pt.length, entry.substructures.en.length);
      }
    }
  }

  const labDir = path.resolve('public/data/lab');
  const labTextFields = [
    'summary',
    'function',
    'relations',
    'vascularization',
    'innervation',
    'clinical',
    'guidingQuestion',
  ];

  for (const file of fs.readdirSync(labDir)) {
    if (!file.endsWith('.json')) continue;
    const data = JSON.parse(fs.readFileSync(path.join(labDir, file), 'utf8'));
    for (const group of data.groups ?? []) {
      assert.ok(group.title?.pt?.trim(), `${file} -> group ${group.id} title.pt ausente`);
      assert.ok(group.title?.en?.trim(), `${file} -> group ${group.id} title.en ausente`);
      for (const item of group.items ?? []) {
        for (const field of labTextFields) {
          if (item[field] === undefined) continue;
          assert.equal(
            typeof item[field],
            'object',
            `${file} -> ${item.id}.${field} deve ser objeto { pt, en }`,
          );
          assert.ok(item[field].pt?.trim(), `${file} -> ${item.id}.${field}.pt ausente`);
          assert.ok(item[field].en?.trim(), `${file} -> ${item.id}.${field}.en ausente`);
        }
        if (item.clinicalBullets !== undefined) {
          assert.ok(
            Array.isArray(item.clinicalBullets.pt) && Array.isArray(item.clinicalBullets.en),
            `${file} -> ${item.id}.clinicalBullets deve ser { pt: [], en: [] }`,
          );
          assert.equal(item.clinicalBullets.pt.length, item.clinicalBullets.en.length);
        }
      }
    }
  }
});

test('sem escolha salva, o idioma vem do navegador', () => {
  const empty = { getItem: () => null };
  assert.equal(readStoredUiLanguage(empty, ['en-US', 'pt-BR']), 'en');
  assert.equal(readStoredUiLanguage(empty, ['pt-PT', 'en']), 'pt');
  assert.equal(readStoredUiLanguage(empty, ['de-DE', 'en-GB', 'pt']), 'en');
  assert.equal(readStoredUiLanguage(empty, ['de-DE', 'fr']), 'pt');
  assert.equal(readStoredUiLanguage(empty, undefined), 'pt');
  assert.equal(readStoredUiLanguage({ getItem: () => 'pt' }, ['en-US']), 'pt');
});

test('os nomes anatômicos só têm idioma próprio depois da escolha', () => {
  assert.equal(readStoredAnatomyLanguage({ getItem: () => null }), null);
  assert.equal(readStoredAnatomyLanguage({ getItem: () => 'xx' }), null);
  assert.equal(readStoredAnatomyLanguage({ getItem: () => 'pt' }), 'pt');
});

test('textos em português do conteúdo usam a grafia do Brasil', () => {
  const european =
    /f[ée]mur(?<!fêmur)|per[óo]nio|peroneal|trigémeo|esófago|enfarte|fibrilhaç|\brotura|contacto|crónic|\bcancro|ecografia(?<!ultrassonografia)|anatómic|neurónio|isquémic|iatrogénic/i;
  const found = [];
  const walk = (value, isPt, where) => {
    if (typeof value === 'string') {
      if (isPt && european.test(value)) found.push(`${where}: ${value.match(european)[0]}`);
    } else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        const inPt = Array.isArray(value) || !['en', 'la'].includes(key) ? isPt || key === 'pt' : false;
        walk(child, inPt, where);
      }
    }
  };
  for (const folder of ['atlas', 'lab']) {
    const dir = path.join(process.cwd(), 'public/data', folder);
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      walk(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')), false, file);
    }
  }
  assert.deepEqual(found, []);
});
