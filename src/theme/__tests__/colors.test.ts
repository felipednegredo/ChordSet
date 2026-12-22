import { type ColorPalette, darkColors, lightColors, stageColors } from '../colors';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const TEXT = ['text', 'textMuted', 'chord', 'danger', 'success', 'flat', 'sharp'] as const;

describe.each<[string, ColorPalette]>([
  ['dark', darkColors],
  ['light', lightColors],
  ['stage', stageColors],
])('contrast of the %s theme', (_, colors) => {
  it.each(TEXT)('%s is readable on the background and on surfaces', (name) => {
    expect(contrast(colors[name], colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors[name], colors.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('reads on the pieces of tape', () => {
    expect(contrast(colors.onTape, colors.tape)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.onTape, colors.bridge)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.text, colors.tapeSoft)).toBeGreaterThanOrEqual(4.5);
  });

  it('shows the outline of controls', () => {
    expect(contrast(colors.control, colors.background)).toBeGreaterThanOrEqual(3);
  });
});
