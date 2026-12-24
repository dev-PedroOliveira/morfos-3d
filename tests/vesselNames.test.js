import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VESSEL_ENTRIES } from '../src/data/vesselNamesPt.js';
import { resolveDynamicAnatomyEntry } from '../src/utils/zAnatomyCatalog.js';

function meshNames(file) {
  const glb = readFileSync(new URL(`../public/models/${file}`, import.meta.url));
  const { nodes } = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  return nodes
    .filter((node) => node.mesh !== undefined && node.name && !/\.[jtg]$/.test(node.name))
    .map((node) => node.name);
}

const baseName = (name) => name.replace(/\.[lr]$/, '').replace(/^\((.*)\)$/, '$1').trim();
const resolveVessel = (name) => resolveDynamicAnatomyEntry(name, 'vascular');

const VALID_REGIONS = new Set(['head', 'trunk', 'upper_limb', 'lower_limb']);
const VALID_GROUPS = new Set(['artery', 'vein', 'heart_chamber', 'heart_valve', 'papillary_muscle']);

test('toda estrutura de vessels.glb (676 malhas) tem entrada em VESSEL_ENTRIES com região e grupo válidos', () => {
  const all = meshNames('vessels.glb');
  assert.equal(all.length, 676);

  const missing = [];
  const invalidRegion = [];
  const invalidGroup = [];

  for (const name of all) {
    const base = baseName(name);
    const entry = VESSEL_ENTRIES[base];
    if (!entry) {
      missing.push(base);
      continue;
    }
    if (!VALID_REGIONS.has(entry.region)) invalidRegion.push(`${base}:${entry.region}`);
    if (!VALID_GROUPS.has(entry.group)) invalidGroup.push(`${base}:${entry.group}`);
  }

  assert.deepEqual([...new Set(missing)], []);
  assert.deepEqual([...new Set(invalidRegion)], []);
  assert.deepEqual([...new Set(invalidGroup)], []);
});

test('nenhum nome vascular em português ou latim contém fragmentos em inglês', () => {
  const englishInPt =
    /\b(of|the|and|artery|arteries|vein|veins|branch|branches|trunk|leaflet|valve|papillary|muscle|left|right|lung|heart|ventricle|atrium|arch|network|middle|deep|common|non-coronary|bifurcation|segment|segmental)\b/i;
  const englishInLa =
    /\b(of|the|and|artery|arteries|vein|veins|branch|branches|trunk|leaflet|valve|muscle|left|right|lung|heart|ventricle|arch|network|middle|deep|superficial|common|non-coronary|bifurcation|segment|segmental|lobar|lingular|foot|hand|kidney)\b/i;

  const badPt = [];
  const badLa = [];

  for (const name of meshNames('vessels.glb')) {
    const resolved = resolveVessel(name);
    if (englishInPt.test(resolved.names.pt)) {
      badPt.push(`${name} => ${resolved.names.pt}`);
    }
    if (englishInLa.test(resolved.names.la)) {
      badLa.push(`${name} => ${resolved.names.la}`);
    }
  }

  assert.deepEqual(badPt, []);
  assert.deepEqual(badLa, []);
});

test('nenhuma malha distinta de vessels.glb possui nome duplicado em PT, EN ou Latim', () => {
  const all = meshNames('vessels.glb');
  for (const lang of ['pt', 'en', 'la']) {
    const seen = new Map();
    const dups = [];
    for (const name of all) {
      const val = resolveVessel(name).names[lang];
      if (seen.has(val)) {
        dups.push(`${lang}: "${val}" (${seen.get(val)} vs ${name})`);
      } else {
        seen.set(val, name);
      }
    }
    assert.deepEqual(dups, []);
  }
});

test('classificação de regiões, grupos cardíacos e concordância de gênero/número em vessels.glb', () => {
  const mcaM1 = resolveVessel('Middle cerebral artery (M1-segment).l');
  assert.equal(mcaM1.region, 'head');
  assert.match(mcaM1.names.la, /sinistra$/);

  const meningeal = resolveVessel('Middle meningeal artery.r');
  assert.equal(meningeal.region, 'head');
  assert.match(meningeal.names.pt, /Direita$/);
  assert.match(meningeal.names.la, /dextra$/);

  const ophthalmic = resolveVessel('Ophthalmic artery.l');
  assert.equal(ophthalmic.region, 'head');

  const dorsalisPedis = resolveVessel('Dorsalis pedis artery.l');
  assert.equal(dorsalisPedis.region, 'lower_limb');
  assert.equal(dorsalisPedis.names.la, 'Arteria dorsalis pedis sinistra');

  const genicular = resolveVessel('Superior lateral genicular artery.r');
  assert.equal(genicular.region, 'lower_limb');

  const pulmonaryTrunk = resolveVessel('Pulmonary trunk');
  assert.equal(pulmonaryTrunk.names.pt, 'Tronco Pulmonar');
  assert.equal(pulmonaryTrunk.names.la, 'Truncus pulmonalis');
  assert.equal(pulmonaryTrunk.region, 'trunk');

  const circumflex = resolveVessel('Circumflex artery of heart');
  assert.equal(circumflex.region, 'trunk');
  assert.match(circumflex.names.la, /^Ramus circumflexus/i);

  const leftVentricle = resolveVessel('Left ventricle');
  assert.equal(leftVentricle.names.pt, 'Ventrículo Esquerdo');
  assert.equal(leftVentricle.names.la, 'Ventriculus sinister');
  assert.equal(leftVentricle.region, 'trunk');
  assert.match(leftVentricle.summary.pt, /Câmara cardíaca/i);

  const nonCoronary = resolveVessel('Non-coronary leaflet');
  assert.equal(nonCoronary.region, 'trunk');
  assert.match(nonCoronary.summary.pt, /Cúspide|válvula cardíaca/i);

  const papillary = resolveVessel('Anterior papillary muscle of right ventricle');
  assert.equal(papillary.region, 'trunk');
  assert.match(papillary.summary.pt, /Projeção muscular cônica/i);

  const tibialVeins = resolveVessel('Anterior tibial veins.l');
  assert.equal(tibialVeins.region, 'lower_limb');
  assert.match(tibialVeins.names.pt, /Esquerdas$/);
  assert.match(tibialVeins.names.la, /sinistrae$/);

  const septalLad = resolveVessel('Septal branches of anterior interventricular artery');
  assert.equal(
    septalLad.names.la,
    'Rami interventriculares septales rami interventricularis anterioris',
  );

  const marginalColon = resolveVessel('Marginal artery');
  assert.equal(marginalColon.names.pt, 'Artéria Marginal do Cólon');
  assert.equal(marginalColon.names.en, 'Marginal artery of colon');
  assert.equal(marginalColon.names.la, 'Arteria marginalis coli');

  const supLingularVein = resolveVessel('Superior lingular vein of left lung');
  assert.equal(
    supLingularVein.names.la,
    'Ramus lingularis superior venae pulmonalis superioris sinistrae',
  );
  const infBasalVein = resolveVessel('Inferior basal vein of right lung');
  assert.equal(
    infBasalVein.names.la,
    'Ramus basalis inferior venae pulmonalis inferioris dextrae',
  );

  const transverseCervical = resolveVessel('Transverse cervical artery.l');
  assert.equal(transverseCervical.names.pt, 'Artéria Transversa do Pescoço Esquerda');
  assert.equal(transverseCervical.region, 'head');
  const superficialTransverse = resolveVessel('(Superficial branch of transverse cervical artery).r');
  assert.equal(
    superficialTransverse.names.pt,
    'Ramo Superficial da Artéria Transversa do Pescoço Direito',
  );
  assert.equal(superficialTransverse.region, 'head');
  const deepTransverse = resolveVessel('(Deep branch of transverse cervical artery).r');
  assert.equal(deepTransverse.names.pt, 'Ramo Profundo da Artéria Transversa do Pescoço Direito');
  assert.equal(deepTransverse.region, 'trunk');

  const leftCoronaryLeaflet = resolveVessel('Left coronary leaflet');
  assert.match(leftCoronaryLeaflet.names.pt, /^Válvula Semilunar Esquerda/);
  const postMitral = resolveVessel('Posterior leaflet of left atrioventricular valve');
  assert.match(postMitral.names.pt, /^Cúspide Posterior/);
});

test('nome que já diz o lado não o repete', () => {
  assert.deepEqual(resolveDynamicAnatomyEntry('Right testicular artery.r', 'vascular').names, {
    pt: 'Artéria Testicular Direita',
    en: 'Right testicular artery',
    la: 'Arteria testicularis dextra',
  });
});
