import { describe, expect, it } from 'vitest';

import { formatColor, hexToHsv, hsvToHex, parseColor } from './color-convert';

describe('colour conversions', () => {
  it('reads hex, rgb and hsl', () => {
    expect(parseColor('#FFF')).toBe('#ffffff');
    expect(parseColor('101010')).toBe('#101010');
    expect(parseColor('rgb(16 16 16)')).toBe('#101010');
    expect(parseColor('rgb(16, 16, 16)')).toBe('#101010');
    expect(parseColor('hsl(0 100% 50%)')).toBe('#ff0000');
    expect(parseColor('red')).toBeNull();
    expect(parseColor('#12')).toBeNull();
  });

  it('writes each format, and goes there and back', () => {
    expect(formatColor('#ff0000', 'hex')).toBe('#ff0000');
    expect(formatColor('#ff0000', 'rgb')).toBe('rgb(255 0 0)');
    expect(formatColor('#ff0000', 'hsl')).toBe('hsl(0 100% 50%)');
    for (const hex of ['#000000', '#ffffff', '#d9363e', '#1d4ed8', '#808080']) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
      expect(parseColor(formatColor(hex, 'rgb'))).toBe(hex);
    }
  });
});
