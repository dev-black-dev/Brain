export function classifyRegionName(name = '') {
  const value = name.toLowerCase();

  if (value.includes('frontal')) return 'frontal';
  if (value.includes('parietal')) return 'parietal';
  if (value.includes('temporal')) return 'temporal';
  if (value.includes('occipital')) return 'occipital';
  if (value.includes('hippocampus')) return 'hippocampus';
  if (value.includes('cerebellum')) return 'cerebellum';
  if (['midbrain', 'pons', 'medulla'].some((part) => value.includes(part))) return 'brainstem';
  if (['ventricle', 'aqueduct'].some((part) => value.includes(part))) return 'ventricles';

  return null;
}

export function getAnatomicalSide(name = '') {
  const value = name.toLowerCase();

  if (value.includes('left')) return 'left';
  if (value.includes('right')) return 'right';
  return 'center';
}
