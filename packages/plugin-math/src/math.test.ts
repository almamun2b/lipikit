import {
  connectUi,
  createKit,
  createLipikitEditor,
  headlessBridge,
  storedHTML,
  validateDocument,
  type FormRequest,
} from '@lipikit/core';
import { sanitize } from '@lipikit/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { math } from './index';
import { renderMath } from './render';

const editors: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of editors.splice(0)) editor.destroy();
});

const HTML =
  '<p>So <span data-latex="a &lt; b" data-type="inline-math"></span>.</p><div data-latex="E = mc^2" data-type="block-math"></div><p></p>';

function setup(content = '<p></p>') {
  const openDialog = vi.fn();
  const kit = createKit({ plugins: [math()] });
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  connectUi(editor, { ...headlessBridge(), openDialog });
  editors.push(editor);
  return { kit, editor, openDialog };
}

describe('math', () => {
  it('reads and writes formulas, which the server keeps', () => {
    const { kit, editor } = setup(HTML);
    const stored = storedHTML(kit.content, editor);
    expect(stored).toBe(HTML);
    expect(sanitize(stored)).toContain('data-latex="a &lt; b"');
    expect(sanitize(stored)).toContain('data-type="block-math"');
    expect(validateDocument(kit.content, editor.getJSON())).toEqual([]);
  });

  it('joins the + menu and the / menu without being named', () => {
    const { kit } = setup();
    expect(kit.moreMenu).toContain('math');
    expect(kit.moreMenu).toContain('mathBlock');
    expect(kit.blocks.map(({ id }) => id)).toContain('mathBlock');
  });

  it('asks for the formula, checks it and writes it', () => {
    const { kit, editor, openDialog } = setup('<p>x^2</p>');
    editor.commands.setTextSelection({ from: 1, to: 4 });
    kit.toolState('math', editor)!.run();
    const [name, request] = openDialog.mock.calls[0] as [string, FormRequest];
    expect(name).toBe('form');
    expect(request.fields[0]?.value).toBe('x^2');
    expect(request.validate!({ latex: ' ' })).toBe('Write a formula first.');
    expect(request.validate!({ latex: '\\frac{' })).toBeTruthy();
    expect(request.validate!({ latex: 'x^2' })).toBeNull();
    request.onSubmit({ latex: ' x^3 ' });
    expect(storedHTML(kit.content, editor)).toBe(
      '<p><span data-latex="x^3" data-type="inline-math"></span></p>',
    );
  });
});

describe('renderMath', () => {
  it('draws the formulas and leaves the rest', () => {
    const out = renderMath(HTML);
    expect(out).toContain(
      '<span data-latex="a &lt; b" data-type="inline-math"><span class="katex">',
    );
    expect(out).toContain('class="katex-display"');
    expect(out).toContain('<p>So ');
  });

  it('shows a wrong formula as text, without failing', () => {
    expect(renderMath('<div data-latex="\\frac{" data-type="block-math"></div>')).toContain(
      'katex-error',
    );
  });

  it('draws no formula that could cover the page', () => {
    const drawn = renderMath(
      '<span data-latex="\\rule{9999em}{9999em}" data-type="inline-math"></span>',
    );
    expect(drawn).toContain('border-right-width:20em');
    expect(drawn).not.toContain('width:9999em');
    expect(
      renderMath('<span data-latex="\\rule{50em}{1em}" data-type="inline-math"></span>', {
        maxSize: 60,
      }),
    ).toContain('width:50em');
  });
});
