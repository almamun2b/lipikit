import { describe, expect, it } from 'vitest';

import { canEditImage, cropToRatio, editedSize, fitCrop, NO_EDIT, turnedSize } from './image-edit';

describe('image editing', () => {
  it('keeps a crop inside the picture and not too small', () => {
    expect(fitCrop({ x: 0.9, y: -1, width: 0.5, height: 0 })).toEqual({
      x: 0.5,
      y: 0,
      width: 0.5,
      height: 0.05,
    });
  });

  it('centres the largest box of a shape', () => {
    expect(cropToRatio(1, 200, 100)).toEqual({ x: 0.25, y: 0, width: 0.5, height: 1 });
    expect(cropToRatio(4, 200, 100)).toEqual({ x: 0, y: 0.25, width: 1, height: 0.5 });
  });

  it('gives the size after turns and a crop', () => {
    expect(turnedSize(200, 100, 1)).toEqual({ width: 100, height: 200 });
    expect(
      editedSize(200, 100, { ...NO_EDIT, turns: 3, crop: { x: 0, y: 0, width: 0.5, height: 0.5 } }),
    ).toEqual({ width: 50, height: 100 });
  });

  it('leaves moving pictures and drawings alone', () => {
    expect(['/a.png', '/a.jpg?x=1', 'blob:https://a/b'].every(canEditImage)).toBe(true);
    expect(['/a.gif', '/a.SVG#x', 'data:image/gif;base64,AA'].some(canEditImage)).toBe(false);
  });
});
