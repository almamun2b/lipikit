import { hardToRead, type ThemeBackgrounds } from '../../content';

/** The part of an editor document the check reads. */
export interface CheckNode {
  type: { name: string };
  attrs: Record<string, unknown>;
  textContent: string;
  isText: boolean;
  text?: string | undefined;
  marks: readonly { type: { name: string }; attrs: Record<string, unknown> }[];
  childCount: number;
  child: (index: number) => CheckNode;
  descendants: (visit: (node: CheckNode, pos: number) => boolean | undefined) => void;
}

export type A11yRule =
  | 'alt'
  | 'audioTitle'
  | 'videoTitle'
  | 'emptyHeading'
  | 'secondTitle'
  | 'headingSkipped'
  | 'tableHeaders'
  | 'vagueLink'
  | 'contrast';

export interface A11yIssue {
  /** Where it is in the document. */
  pos: number;
  /** The message keys are `a11y.<rule>.title` and `a11y.<rule>.help`. */
  rule: A11yRule;
  params?: Record<string, string | number>;
  /** The words it is about. */
  about: string;
}

export interface A11yOptions {
  backgrounds: ThemeBackgrounds;
  /** The page has its own `h1`, so one in the text is a second title. */
  pageHasTitle?: boolean;
}

/** Link text that says nothing when it is read on its own. */
const VAGUE =
  /^(?:click here|here|this|link|read more|more|learn more|see more|this link|এখানে|এখানে ক্লিক করুন|ক্লিক করুন|আরও পড়ুন|আরো পড়ুন|বিস্তারিত|লিংক)[\s.!:।]*$/i;

const attr = (node: CheckNode, name: string) => {
  const value = node.attrs[name];
  return typeof value === 'string' ? value.trim() : '';
};

function mediaIssue(node: CheckNode, pos: number): A11yIssue[] {
  const about = attr(node, 'caption') || (attr(node, 'src').split('/').at(-1) ?? '');
  if (node.type.name === 'mediaImage' && !attr(node, 'alt')) return [{ pos, rule: 'alt', about }];
  if ((node.type.name === 'videoEmbed' || node.type.name === 'audioFile') && !attr(node, 'title'))
    return [{ pos, rule: node.type.name === 'audioFile' ? 'audioTitle' : 'videoTitle', about }];
  return [];
}

function headingIssue(
  node: CheckNode,
  pos: number,
  previous: number,
  pageHasTitle: boolean,
): A11yIssue[] {
  const level = Number(node.attrs.level);
  const about = node.textContent.trim();
  if (!about) return [{ pos, rule: 'emptyHeading', about: '' }];
  if (level === 1 && pageHasTitle) return [{ pos, rule: 'secondTitle', about }];
  if (level > previous + 1)
    return [
      {
        pos,
        rule: 'headingSkipped',
        params: { level, above: previous, use: previous + 1 },
        about,
      },
    ];
  return [];
}

const hasHeader = (node: CheckNode): boolean =>
  Array.from({ length: node.childCount }, (_, i) => node.child(i)).some(
    (child) => child.type.name === 'tableHeader' || hasHeader(child),
  );

const tableIssue = (node: CheckNode, pos: number): A11yIssue[] =>
  hasHeader(node)
    ? []
    : [{ pos: pos + 3, rule: 'tableHeaders', about: node.textContent.slice(0, 60) }];

/** What would keep someone from reading the text. An empty list means nothing was found. */
export function checkA11y(
  doc: CheckNode,
  { backgrounds, pageHasTitle = true }: A11yOptions,
): A11yIssue[] {
  const issues: A11yIssue[] = [];
  let level = pageHasTitle ? 1 : 0;
  // One link or colour can be cut into pieces by bold; it is reported once.
  let link: { href: unknown; pos: number; text: string; end: number } | null = null;
  let hard: { color: unknown; end: number } | null = null;
  const endLink = () => {
    if (link && VAGUE.test(link.text.trim()))
      issues.push({ pos: link.pos, rule: 'vagueLink', about: link.text.trim() });
    link = null;
  };

  doc.descendants((node, pos) => {
    if (node.isText) {
      const text = node.text ?? '';
      const href = node.marks.find((m) => m.type.name === 'link')?.attrs.href;
      if (link && (link.end !== pos || link.href !== href)) endLink();
      if (href !== undefined) {
        if (link) {
          link.text += text;
          link.end = pos + text.length;
        } else link = { href, pos, text, end: pos + text.length };
      }
      const color = node.marks.find((m) => m.type.name === 'textStyle')?.attrs.color;
      const highlighted = node.marks.some((m) => m.type.name === 'highlight');
      const themes =
        typeof color === 'string' && !highlighted ? hardToRead(color, backgrounds) : [];
      if (themes.length) {
        if (hard?.color !== color || hard?.end !== pos)
          issues.push({
            pos,
            rule: 'contrast',
            params: { themes: themes.join(', ') },
            about: text.trim().slice(0, 60),
          });
        hard = { color, end: pos + text.length };
      }
      return false;
    }
    endLink();
    if (node.type.name === 'heading') {
      issues.push(...headingIssue(node, pos, level, pageHasTitle));
      if (node.textContent.trim()) level = Math.max(1, Number(node.attrs.level));
    } else if (node.type.name === 'table') issues.push(...tableIssue(node, pos));
    else issues.push(...mediaIssue(node, pos));
    return true;
  });
  endLink();
  return issues.sort((a, b) => a.pos - b.pos);
}
