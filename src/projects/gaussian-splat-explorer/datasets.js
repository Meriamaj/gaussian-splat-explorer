export const splatDatasets = [
  {
    id: 'custom-upload',
    name: 'Local upload',
    description: 'Choose a local .ply, .spz, .splat, or .ksplat file.',
    format: '.ply / .spz / .splat / .ksplat',
    size: 'Local file',
    sourcePath: 'local browser file',
    status: 'local',
  },
]

export const qualityPresets = {
  low: {
    label: 'Low',
    pointBudget: 3500,
  },
  medium: {
    label: 'Medium',
    pointBudget: 12000,
  },
  high: {
    label: 'High',
    pointBudget: 30000,
  },
}

export const backgroundModes = {
  white: {
    label: 'White',
    color: '#ffffff',
    fog: '#ffffff',
    grid: '#d7d7d7',
  },
  light: {
    label: 'Light gray',
    color: '#f4f4f4',
    fog: '#f4f4f4',
    grid: '#cfcfcf',
  },
}
