import { PaletteColor } from '../types';

/**
 * NOTEBOOK BOTANICAL PALETTE (matching attached design reference)
 *   #EAF9E7  Mint Mist
 *   #C0E6BA  Sage Soft
 *   #4CA771  Emerald Calm
 *   #013237  Deep Forest
 *   #FFFFFF  Pure White
 */
export const PALETTE: readonly PaletteColor[] = [
  '#FFFFFF',
  '#EAF9E7',
  '#C0E6BA',
  '#4CA771',
  '#013237',
] as const;

export const PALETTE_LABELS: Record<PaletteColor, string> = {
  '#FFFFFF': 'Cloud White',
  '#EAF9E7': 'Mint Mist',
  '#C0E6BA': 'Sage Soft',
  '#4CA771': 'Emerald',
  '#013237': 'Deep Forest',
  // Legacy note colors (for existing saved notes)
  '#06141B': 'Obsidian',
  '#11212D': 'Midnight',
  '#253745': 'Deep Steel',
  '#4A5C6A': 'Slate',
  '#9BA8AB': 'Mist',
  '#CCD0CF': 'Cloud',
};

/**
 * High-contrast text/border pairings for any note card or swatch color.
 */
export function getContrastText(bg: PaletteColor): {
  primary: PaletteColor;
  secondary: PaletteColor;
  border: PaletteColor;
} {
  switch (bg) {
    case '#FFFFFF':
      return { primary: '#013237', secondary: '#4CA771', border: '#C0E6BA' };
    case '#EAF9E7':
      return { primary: '#013237', secondary: '#4CA771', border: '#C0E6BA' };
    case '#C0E6BA':
      return { primary: '#013237', secondary: '#013237', border: '#4CA771' };
    case '#4CA771':
      return { primary: '#FFFFFF', secondary: '#EAF9E7', border: '#013237' };
    case '#013237':
      return { primary: '#EAF9E7', secondary: '#C0E6BA', border: '#4CA771' };
    // Legacy mappings
    case '#06141B':
    case '#11212D':
    case '#253745':
    case '#4A5C6A':
      return { primary: '#EAF9E7', secondary: '#C0E6BA', border: '#4CA771' };
    case '#9BA8AB':
    case '#CCD0CF':
      return { primary: '#013237', secondary: '#013237', border: '#4CA771' };
    default:
      return { primary: '#013237', secondary: '#4CA771', border: '#C0E6BA' };
  }
}

/**
 * Botanical chart ramp for Recharts visualizations.
 */
export const CHART_COLORS: PaletteColor[] = [
  '#4CA771',
  '#C0E6BA',
  '#EAF9E7',
  '#4CA771',
  '#C0E6BA',
  '#EAF9E7',
];

export const CHART_COLORS_LIGHT: PaletteColor[] = [
  '#4CA771',
  '#013237',
  '#C0E6BA',
  '#4CA771',
  '#013237',
  '#C0E6BA',
];
