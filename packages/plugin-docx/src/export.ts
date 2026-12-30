import { textOn, type RichMark, type RichNode } from '@lipikit/core';
import { resolvePage, type PageSetup } from '@lipikit/plugin-pages/layout';
import {
  AlignmentType,
  Bookmark,
  BorderStyle,
  convertMillimetersToTwip,
  DeletedTextRun,
  Document,
  ExternalHyperlink,
  Footer,
  FootnoteReferenceRun,
  Header,
  HeadingLevel,
  ImageRun,
  InsertedTextRun,
  InternalHyperlink,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  type ILevelsOptions,
  type IParagraphOptions,
  type IRunOptions,
  type ParagraphChild,
} from 'docx';

import { loadPicture, type FetchImage } from './image';

export type { FetchImage } from './image';

export interface DocxOptions extends PageSetup {
  /** The title in the file's properties. */
  title?: string;
  /** Hex colours for the site's named colours, such as `{ 'ink-red': '#c00000' }`. */
  colors?: Record<string, string>;
  /** Gets a picture's bytes; by default `fetch`, which the picture's site must allow. */
  fetchImage?: FetchImage;
}

// The light theme's colours: a Word page is white.
const PALETTE: Record<string, string> = {
  'ink-gray': '#5f5a6e',
  'ink-red': '#b91c1c',
  'ink-orange': '#b93c0a',
  'ink-yellow': '#854d0e',
  'ink-green': '#166534',
  'ink-blue': '#1d4ed8',
  'ink-purple': '#7e22ce',
  'ink-pink': '#be185d',
  'mark-gray': '#e2dfea',
  'mark-red': '#fecaca',
  'mark-orange': '#fed7aa',
  'mark-yellow': '#fef08a',
  'mark-green': '#bbf7d0',
  'mark-blue': '#bfdbfe',
  'mark-purple': '#e9d5ff',
  'mark-pink': '#fbcfe8',
};

const ALIGN: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

const HEADINGS = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
  HeadingLevel.HEADING_5,
  HeadingLevel.HEADING_6,
];

const NUMBERS: Record<string, (typeof LevelFormat)[keyof typeof LevelFormat]> = {
  decimal: LevelFormat.DECIMAL,
  'lower-alpha': LevelFormat.LOWER_LETTER,
  'upper-alpha': LevelFormat.UPPER_LETTER,
  'lower-roman': LevelFormat.LOWER_ROMAN,
  'upper-roman': LevelFormat.UPPER_ROMAN,
};

const BULLETS: Record<string, string> = { disc: '•', circle: '○', square: '▪' };
const DEPTH_BULLETS = ['disc', 'circle', 'square'];

const MONO = 'Courier New';
const STEP = 720; // Half an inch: one level of indent.
const PX_PER_MM = 96 / 25.4;

type Block = Paragraph | Table;

interface Scope {
  /** Levels of indent from lists, quotes and the like. */
  depth: number;
  style?: string;
  list?: { reference: string; level: number };
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const children = (node: RichNode) => node.content ?? [];
const plain = (node: RichNode): string => node.text ?? children(node).map(plain).join('');

function createWriter(options: DocxOptions) {
  const page = resolvePage(options);
  const room = (page.width - page.margin.left - page.margin.right) * PX_PER_MM;
  const numbering: { reference: string; levels: ILevelsOptions[] }[] = [];
  const footnotes: Record<string, { children: Paragraph[] }> = {};
  let changes = 0;

  const color = (value: unknown) => {
    const written = text(value);
    const named = /^var\(--[\w-]*?((?:ink|mark)-[a-z]+)\)$/.exec(written)?.[1];
    const hex = named
      ? (options.colors?.[named] ?? PALETTE[named])
      : (options.colors?.[written] ?? written);
    return hex && /^#[\da-f]{6}$/i.test(hex) ? hex : undefined;
  };
  const shading = (hex: string) => ({
    type: ShadingType.CLEAR,
    color: 'auto',
    fill: hex.slice(1),
  });

  const runStyle = (marks: readonly RichMark[] = []) => {
    const style: { -readonly [K in keyof IRunOptions]: IRunOptions[K] } = {};
    for (const { type, attrs = {} } of marks) {
      if (type === 'bold') style.bold = true;
      else if (type === 'italic') style.italics = true;
      else if (type === 'underline') style.underline = { type: UnderlineType.SINGLE };
      else if (type === 'strike') style.strike = true;
      else if (type === 'code') style.font = MONO;
      else if (type === 'subscript') style.subScript = true;
      else if (type === 'superscript') style.superScript = true;
      else if (type === 'highlight') {
        const fill = color(attrs.color) ?? PALETTE['mark-yellow']!;
        style.shading = shading(fill);
        // A dark colour of one's own needs white text, as on the page.
        if (textOn(fill) === '#ffffff') style.color ??= 'FFFFFF';
      } else if (type === 'textStyle') {
        const ink = color(attrs.color);
        if (ink) style.color = ink.slice(1);
        const family = text(attrs.fontFamily).split(',')[0]?.replace(/["']/g, '').trim();
        // `ui-serif` and the like are names only a browser knows.
        if (family && !/^(?:ui-|system-ui|sans-serif|serif|monospace)/.test(family))
          style.font = family;
        const size = parseFloat(text(attrs.fontSize));
        // Word counts in half points: a pixel is three quarters of a point.
        if (size > 0) style.size = Math.round(size * 1.5);
      }
    }
    return style;
  };

  const inline = (nodes: readonly RichNode[], rtl: boolean): ParagraphChild[] => {
    const out: ParagraphChild[] = [];
    // The runs of one link are gathered, so it is one link in the file too.
    const link = { href: '', runs: [] as ParagraphChild[] };
    const closeLink = () => {
      const { href, runs } = link;
      if (!href) return;
      out.push(
        href.startsWith('#')
          ? new InternalHyperlink({ anchor: href.slice(1), children: runs })
          : new ExternalHyperlink({ link: href, children: runs }),
      );
      link.href = '';
      link.runs = [];
    };
    const run = (value: string, style: IRunOptions = {}, marks: readonly RichMark[] = []) => {
      const options = { ...style, text: value, ...(rtl ? { rightToLeft: true } : {}) };
      // A tracked change of the editor is a tracked change in Word.
      const change = marks.find(({ type }) => type === 'deletion' || type === 'insertion');
      if (!change) return new TextRun(options);
      changes += 1;
      const by = {
        id: changes,
        author: text(change.attrs?.author) || 'Unknown',
        date: text(change.attrs?.date) || new Date(0).toISOString(),
      };
      return change.type === 'deletion'
        ? new DeletedTextRun({ ...options, ...by })
        : new InsertedTextRun({ ...options, ...by });
    };

    for (const node of nodes) {
      const attrs = node.attrs ?? {};
      const style = runStyle(node.marks);
      const href = text(node.marks?.find(({ type }) => type === 'link')?.attrs?.href);
      if (node.type === 'text' && href) {
        if (link.href !== href) closeLink();
        link.href = href;
        link.runs.push(run(node.text ?? '', { ...style, style: 'Hyperlink' }, node.marks));
        continue;
      }
      closeLink();
      if (node.type === 'text') out.push(run(node.text ?? '', style, node.marks));
      else if (node.type === 'hardBreak') out.push(new TextRun({ break: 1 }));
      else if (node.type === 'mention') {
        const label = text(attrs.label) || text(attrs.id);
        out.push(run(`${text(attrs.mentionSuggestionChar) || '@'}${label}`, style));
      } else if (node.type === 'inlineMath')
        out.push(run(text(attrs.latex), { ...style, font: MONO }));
      else if (node.type === 'footnote') {
        const id = Object.keys(footnotes).length + 1;
        footnotes[id] = { children: [new Paragraph(text(attrs.note))] };
        out.push(new FootnoteReferenceRun(id));
      } else if (node.type === 'anchor')
        out.push(new Bookmark({ id: text(attrs.name), children: [] }));
    }
    closeLink();
    return out;
  };

  const paragraph = (
    node: RichNode,
    scope: Scope,
    extra: IParagraphOptions = {},
    before: ParagraphChild[] = [],
  ) => {
    const attrs = node.attrs ?? {};
    const rtl = attrs.dir === 'rtl';
    const indent = (scope.depth + (Number(attrs.indent) || 0)) * STEP;
    const lineHeight = Number(attrs.lineHeight);
    const align = ALIGN[text(attrs.textAlign)];
    return new Paragraph({
      ...(scope.style ? { style: scope.style } : {}),
      ...(align ? { alignment: align } : {}),
      ...(rtl ? { bidirectional: true } : {}),
      ...(scope.list ? { numbering: scope.list } : indent ? { indent: { left: indent } } : {}),
      // 240 is a single line.
      ...(lineHeight > 0 ? { spacing: { line: Math.round(lineHeight * 240) } } : {}),
      ...extra,
      children: [...before, ...inline(children(node), rtl)],
    });
  };

  const note = (value: string, scope: Scope, style = 'Caption') =>
    paragraph({ type: 'paragraph', content: value ? [{ type: 'text', text: value }] : [] }, scope, {
      style,
    });

  const linkTo = (src: string, label: string, scope: Scope) =>
    new Paragraph({
      ...(scope.depth ? { indent: { left: scope.depth * STEP } } : {}),
      children: /^(?:https?:)?\//i.test(src)
        ? [
            new ExternalHyperlink({
              link: src,
              children: [new TextRun({ text: label || src, style: 'Hyperlink' })],
            }),
          ]
        : [new TextRun(label)],
    });

  const picture = async (node: RichNode, scope: Scope): Promise<Block[]> => {
    const attrs = node.attrs ?? {};
    const src = text(attrs.src);
    const alt = text(attrs.alt);
    const caption = text(attrs.caption);
    const found = src ? await loadPicture(src, options.fetchImage) : null;
    if (!found) return [linkTo(src, alt || caption, scope)];
    let width = Number(attrs.width) || found.width;
    let height = Number(attrs.height) || (width * found.height) / found.width;
    const fit = Math.min(1, (room - (scope.depth * STEP) / 15) / width);
    width *= fit;
    height *= fit;
    const image = new Paragraph({
      alignment: ALIGN[text(attrs.align) || 'center']!,
      children: [
        new ImageRun({
          type: found.type,
          data: found.data,
          transformation: { width: Math.round(width), height: Math.round(height) },
          altText: { name: alt || 'Picture', title: alt, description: alt },
        }),
      ],
    });
    return caption ? [image, note(caption, scope)] : [image];
  };

  const list = async (node: RichNode, scope: Scope): Promise<Block[]> => {
    const ordered = node.type === 'orderedList';
    const level = scope.list ? scope.list.level + 1 : 0;
    const style = text(node.attrs?.type);
    const reference = `list-${numbering.length + 1}`;
    numbering.push({
      reference,
      levels: Array.from({ length: 9 }, (_, i) => ({
        level: i,
        format: ordered ? (NUMBERS[style] ?? LevelFormat.DECIMAL) : LevelFormat.BULLET,
        text: ordered ? `%${i + 1}.` : BULLETS[style || DEPTH_BULLETS[i % 3]!]!,
        alignment: AlignmentType.LEFT,
        start: ordered && i === level ? Number(node.attrs?.start) || 1 : 1,
        style: { paragraph: { indent: { left: (scope.depth + i + 1) * STEP, hanging: 360 } } },
      })),
    });
    const out: Block[] = [];
    for (const item of children(node)) {
      const [first, ...rest] = children(item);
      // The number goes on the item's first line; what follows is only moved in.
      if (first) out.push(...(await block(first, { ...scope, list: { reference, level } })));
      for (const child of rest)
        out.push(
          ...(await block(child, {
            ...scope,
            depth: /List$/.test(child.type) ? scope.depth : scope.depth + level + 1,
            ...(/List$/.test(child.type) ? { list: { reference, level } } : { list: undefined }),
          } as Scope)),
        );
    }
    return out;
  };

  const tasks = async (node: RichNode, scope: Scope): Promise<Block[]> => {
    const out: Block[] = [];
    const inside = { depth: scope.depth + 1 };
    for (const item of children(node)) {
      const [first, ...rest] = children(item);
      const box = item.attrs?.checked ? '☒ ' : '☐ ';
      if (first)
        out.push(
          paragraph(first, scope, { indent: { left: inside.depth * STEP, hanging: 360 } }, [
            new TextRun(box),
          ]),
        );
      for (const child of rest) out.push(...(await block(child, inside)));
    }
    return out;
  };

  const table = async (node: RichNode): Promise<Block[]> => {
    const borderless = node.attrs?.tableStyle === 'borderless';
    const none = { style: BorderStyle.NONE, size: 0, color: 'auto' };
    const rows: TableRow[] = [];
    for (const row of children(node)) {
      const cells: TableCell[] = [];
      for (const cell of children(row)) {
        const attrs = cell.attrs ?? {};
        const fill = color(attrs.background);
        const content = await blocks(children(cell), { depth: 0 });
        cells.push(
          new TableCell({
            children: content.length ? content : [new Paragraph({})],
            columnSpan: Number(attrs.colspan) || 1,
            rowSpan: Number(attrs.rowspan) || 1,
            ...(fill ? { shading: shading(fill) } : {}),
            ...(attrs.valign === 'middle' ? { verticalAlign: 'center' } : {}),
            ...(attrs.valign === 'bottom' ? { verticalAlign: 'bottom' } : {}),
          }),
        );
      }
      const head = children(row).every(({ type }) => type === 'tableHeader');
      // Said only of header rows: some readers take any mention of it as a yes.
      rows.push(new TableRow({ children: cells, ...(head ? { tableHeader: true } : {}) }));
    }
    if (!rows.length) return [];
    return [
      new Table({
        rows,
        width: { size: 100, type: WidthType.PERCENTAGE },
        ...(borderless
          ? {
              borders: {
                top: none,
                bottom: none,
                left: none,
                right: none,
                insideHorizontal: none,
                insideVertical: none,
              },
            }
          : {}),
      }),
      // Word joins two tables that touch.
      new Paragraph({}),
    ];
  };

  async function block(node: RichNode, scope: Scope): Promise<Block[]> {
    const attrs = node.attrs ?? {};
    const moved = { ...scope, depth: scope.depth + 1, list: undefined } as Scope;
    switch (node.type) {
      case 'paragraph':
        return [paragraph(node, scope)];
      case 'lede':
        return [paragraph(node, { ...scope, style: 'Lede' })];
      case 'heading':
        return [
          paragraph(node, scope, {
            heading: HEADINGS[(Number(attrs.level) || 1) - 1] ?? HeadingLevel.HEADING_6,
          }),
        ];
      case 'bulletList':
      case 'orderedList':
        return list(node, scope);
      case 'taskList':
        return tasks(node, scope);
      case 'blockquote':
        return blocks(children(node), { ...moved, style: 'Quote' });
      case 'callout':
        return blocks(children(node), { ...moved, style: 'Callout' });
      case 'codeBlock':
        return plain(node)
          .split('\n')
          .map((line) => note(line, scope, 'Code'));
      case 'horizontalRule':
        return [
          new Paragraph({
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '888888' } },
          }),
        ];
      case 'pageBreak':
        return [new Paragraph({ children: [new PageBreak()] })];
      case 'table':
        return table(node);
      case 'mediaImage':
        return picture(node, scope);
      case 'mediaVideo':
      case 'videoEmbed':
      case 'audioFile':
        return [linkTo(text(attrs.src), text(attrs.caption) || text(attrs.title), scope)];
      case 'blockMath':
        return [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: text(attrs.latex), font: MONO })],
          }),
        ];
      case 'details':
        return blocks(children(node), scope);
      case 'detailsSummary':
        return [paragraph(node, scope, { heading: HeadingLevel.HEADING_6 })];
      case 'detailsContent':
        return blocks(children(node), moved);
      case 'toc':
        return ((attrs.items as { text: string; level: number }[] | undefined) ?? []).map((item) =>
          note(item.text, { depth: scope.depth + item.level - 1 }, 'Normal'),
        );
      // The list of footnotes: Word writes its own from the marks.
      case 'footnotes':
        return [];
      default:
        // A node of another plugin: keep what it says.
        return node.content ? blocks(node.content, scope) : [];
    }
  }

  async function blocks(nodes: readonly RichNode[], scope: Scope) {
    const out: Block[] = [];
    for (const node of nodes) {
      out.push(...(await block(node, scope)));
    }
    return out;
  }

  return { page, numbering, footnotes, blocks };
}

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
