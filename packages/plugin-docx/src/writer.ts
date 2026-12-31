import type { RichNode } from '@lipikit/core';
import { resolvePage } from '@lipikit/plugin-pages/layout';
import {
  AlignmentType,
  BorderStyle,
  ExternalHyperlink,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type ILevelsOptions,
  type IParagraphOptions,
  type ParagraphChild,
} from 'docx';

import { loadPicture } from './image';
import { createInline } from './inline';
import type { DocxOptions } from './options';
import { children, createStyles, MONO, plain, text } from './styles';

type Block = Paragraph | Table;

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

const STEP = 720;
const PX_PER_MM = 96 / 25.4;

interface Scope {
  depth: number;
  /** Of the list or quote around the block. */
  dir?: string;
  style?: string;
  list?: { reference: string; level: number };
}

/** Writes the blocks of a document, and gathers the lists and footnotes the file needs. */
export function createWriter(options: DocxOptions) {
  const page = resolvePage(options);
  const room = (page.width - page.margin.left - page.margin.right) * PX_PER_MM;
  const numbering: { reference: string; levels: ILevelsOptions[] }[] = [];
  const styles = createStyles(options);
  const { color, shading } = styles;
  const { inline, footnotes } = createInline(styles);

  const paragraph = (
    node: RichNode,
    scope: Scope,
    extra: IParagraphOptions = {},
    before: ParagraphChild[] = [],
  ) => {
    const attrs = node.attrs ?? {};
    const rtl = (attrs.dir ?? scope.dir ?? options.dir) === 'rtl';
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
    const inside: Scope = { depth: scope.depth + 1, ...(scope.dir ? { dir: scope.dir } : {}) };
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

  async function block(node: RichNode, around: Scope): Promise<Block[]> {
    const attrs = node.attrs ?? {};
    const scope = attrs.dir ? { ...around, dir: text(attrs.dir) } : around;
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
          .map((line) => note(line, { ...scope, dir: 'ltr' }, 'Code'));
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
