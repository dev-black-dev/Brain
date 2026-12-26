import test from 'node:test';
import assert from 'node:assert/strict';
import { getReference, REGIONS, REFERENCES, TEXT } from './brain.js';

test('every selectable structure has concise descriptions and valid references in both languages', () => {
  const regionIds = new Set(REGIONS.map((region) => region.id));
  const referenceIds = new Set(REFERENCES.map((reference) => reference.id));

  assert.equal(regionIds.size, 8);
  for (const region of REGIONS) {
    assert.ok(region.latin, `${region.id} has a Latin name`);
    assert.ok(region.connections.every((id) => regionIds.has(id)), `${region.id} connections exist`);
    assert.ok(region.references.length > 0, `${region.id} cites a source`);
    assert.ok(region.references.every((id) => referenceIds.has(id)), `${region.id} citations resolve`);

    for (const language of ['ar', 'fr']) {
      assert.ok(region[language].name, `${region.id} has ${language} text`);
      assert.ok(region[language].overview, `${region.id} has a ${language} overview`);
      assert.ok(region[language].functions.length > 0, `${region.id} has ${language} functions`);
      assert.ok(region[language].note, `${region.id} has a ${language} limitation note`);
    }
  }
});

test('all references have stable IDs and secure HTTPS URLs', () => {
  assert.equal(new Set(REFERENCES.map((reference) => reference.id)).size, REFERENCES.length);
  for (const reference of REFERENCES) {
    assert.match(reference.url, /^https:\/\//);
    assert.equal(getReference(reference.id), reference);
  }
});

test('the interface and study guide have complete bilingual labels', () => {
  for (const language of ['ar', 'fr']) {
    assert.ok(TEXT[language].title);
    assert.ok(TEXT[language].modelLimit);
    assert.equal(TEXT[language].objectivesText.length, 3);
    assert.equal(TEXT[language].glossaryText.length, 4);
  }
});
