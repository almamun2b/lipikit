import type { RichNode } from '@lipikit/core';
import {
  AlignmentType,
  convertMillimetersToTwip,
  Document,
  Footer,
  Header,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  TextRun,
  type IRunOptions,
} from 'docx';

import type { DocxOptions } from './options';
import { children, MONO } from './styles';
import { createWriter } from './writer';

export type { FetchImage } from './image';
export type { DocxOptions } from './options';

const running = (value: string) =>
  new Paragraph({
    alignment: AlignmentType.CENTER,
    children: value
      .split(/(\{pages?\})/)
      .filter(Boolean)
      .map((part) => {
        if (part === '{page}') return new TextRun({ children: [PageNumber.CURRENT] });
        if (part === '{pages}') return new TextRun({ children: [PageNumber.TOTAL_PAGES] });
        return new TextRun(part);
      }),
  });

const style = (id: string, run: IRunOptions = {}, extra: object = {}) => ({
  id,
  name: id,
  basedOn: 'Normal',
  next: 'Normal',
  quickFormat: true,
  run,
  ...extra,
});

/**
 * The document (the editor's `getJSON()`) as a Word file. Works in browsers and in Node; in Node
 * give `fetchImage` for pictures with addresses of their own.
 */
export async function toDocx(doc: RichNode, options: DocxOptions = {}): Promise<Blob> {
  const writer = createWriter(options);
  const body = await writer.blocks(children(doc), { depth: 0 });
  const { width, height, margin } = writer.page;
  const landscape = options.orientation === 'landscape';
  const twip = convertMillimetersToTwip;

  const file = new Document({
    ...(options.title ? { title: options.title } : {}),
    styles: {
      paragraphStyles: [
        style('Lede', { size: 28, color: '555555' }),
        style('Quote', { italics: true, color: '555555' }),
        style('Callout', {}, { paragraph: { shading: { fill: 'F3F1F8', type: 'clear' } } }),
        style(
          'Code',
          { font: MONO, size: 20 },
          { paragraph: { shading: { fill: 'F3F1F8', type: 'clear' }, spacing: { after: 0 } } },
        ),
        style('Caption', { italics: true, size: 18, color: '555555' }),
      ],
    },
    numbering: { config: writer.numbering },
    footnotes: writer.footnotes,
    sections: [
      {
        properties: {
          page: {
            size: {
              // The library turns the sheet itself, so it is given upright.
              width: twip(landscape ? height : width),
              height: twip(landscape ? width : height),
              orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: {
              top: twip(margin.top),
              right: twip(margin.right),
              bottom: twip(margin.bottom),
              left: twip(margin.left),
            },
          },
        },
        ...(options.header
          ? { headers: { default: new Header({ children: [running(options.header)] }) } }
          : {}),
        ...(options.footer
          ? { footers: { default: new Footer({ children: [running(options.footer)] }) } }
          : {}),
        children: body.length ? body : [new Paragraph({})],
      },
    ],
  });
  return Packer.toBlob(file);
}
