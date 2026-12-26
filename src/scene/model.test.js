import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyRegionName, getAnatomicalSide } from './model.js';

test('maps named anatomical meshes to selectable atlas regions', () => {
  const cases = [
    ['left frontal lobe', 'frontal'],
    ['right parietal lobe', 'parietal'],
    ['left temporal lobe', 'temporal'],
    ['occipital lobe', 'occipital'],
    ['left hippocampus', 'hippocampus'],
    ['cerebellum', 'cerebellum'],
    ['pons', 'brainstem'],
    ['medulla oblongata', 'brainstem'],
    ['cerebral ventricle', 'ventricles'],
    ['cerebral aqueduct', 'ventricles'],
  ];

  for (const [sourceName, expectedRegion] of cases) {
    assert.equal(classifyRegionName(sourceName), expectedRegion, sourceName);
  }
});

test('does not silently assign an unmapped mesh to a region', () => {
  assert.equal(classifyRegionName('unknown structure'), null);
});

test('detects laterality from source mesh names', () => {
  assert.equal(getAnatomicalSide('left frontal lobe'), 'left');
  assert.equal(getAnatomicalSide('right hippocampus'), 'right');
  assert.equal(getAnatomicalSide('pons'), 'center');
});
