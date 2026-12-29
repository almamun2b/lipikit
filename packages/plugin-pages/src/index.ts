import { definePlugin, storedHTML, type LipikitPlugin } from '@lipikit/core';
import { Extension, Node, type Editor } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';

import { pageStarts, resolvePage, type Page } from './layout';
import { printDocument, type PrintOptions } from './print';

export {
  PAGE_SIZES,
  pageCss,
  pageStarts,
  resolvePage,
  type Block,
  type Margins,
  type Page,
  type PageSetup,
  type PageSize,
} from './layout';
export { printDocument, printPage, type PrintOptions } from './print';

export interface PagesOptions extends PrintOptions {
  /** Whether the page view is on when the editor opens. */
  view?: boolean;
}

const MESSAGES = {
  en: {
    'pages.break': 'Page break',
    'pages.view': 'Page view',
    'pages.print': 'Print or save as PDF',
    'pages.number': 'Page {page}',
  },
  bn: {
    'pages.break': 'পেজ ব্রেক',
    'pages.view': 'পেজ ভিউ',
    'pages.print': 'প্রিন্ট বা PDF করুন',
    'pages.number': 'পৃষ্ঠা {page}',
  },
};

const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,
  parseHTML: () => [{ tag: 'div.page-break', priority: 60 }],
  renderHTML: () => ['div', { class: 'page-break' }],
});

const PX = 96 / 25.4;

/** Draws the paper around the text, and marks where its pages end. */
function pageView(editor: Editor, page: Page, label: (page: number) => string) {
  const { dom } = editor.view;
  const layer = document.createElement('div');
  layer.className = 'lipikit-page-guides';
  layer.setAttribute('aria-hidden', 'true');
  let frame = 0;
  let on = false;

  const draw = () => {
    frame = 0;
    if (!on || editor.isDestroyed) return;
    // The element the editor is in changes when a UI puts it in place.
    if (layer.parentElement !== dom.parentElement) dom.parentElement?.append(layer);
    const blocks = [...dom.children]
      .filter((child): child is HTMLElement => child instanceof HTMLElement && child !== layer)
      .map((child) => ({
        top: child.offsetTop,
        bottom: child.offsetTop + child.offsetHeight,
        breaks: child.classList.contains('page-break'),
      }));
    const height = (page.height - page.margin.top - page.margin.bottom) * PX;
    layer.replaceChildren(
      ...pageStarts(blocks, height).map((top, i) => {
        const line = document.createElement('div');
        line.className = 'lipikit-page-guide';
        line.style.top = `${dom.offsetTop + top}px`;
        line.style.left = `${dom.offsetLeft}px`;
        line.style.width = `${dom.offsetWidth}px`;
        line.dataset.label = label(i + 2);
        return line;
      }),
    );
  };
  const later = () => {
    frame ||= requestAnimationFrame(draw);
  };
  const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => later());

  return {
    later,
    set(next: boolean) {
      on = next;
      const { style } = dom;
      dom.toggleAttribute('data-page-view', on);
      if (on) {
        const { width, height, margin } = page;
        style.setProperty('--lipikit-page-width', `${width}mm`);
        style.setProperty('--lipikit-page-height', `${height}mm`);
        for (const [side, size] of Object.entries(margin))
          style.setProperty(`--lipikit-page-${side}`, `${size}mm`);
        resized?.observe(dom);
        later();
      } else {
        resized?.disconnect();
        layer.remove();
      }
    },
    get on() {
      return on;
    },
    destroy() {
      resized?.disconnect();
      cancelAnimationFrame(frame);
      layer.remove();
    },
  };
}

/**
 * Page breaks, a view of the text as pages, and printing to paper or PDF:
 * `plugins={[pages({ size: 'A4', footer: '{page} / {pages}' })]}`.
 */
export function pages(options: PagesOptions = {}): LipikitPlugin {
  const views = new WeakMap<Editor, ReturnType<typeof pageView>>();

  return definePlugin({
    name: 'pages',
    messages: MESSAGES,
    extensions: ({ t }) => [
      PageBreak,
      Extension.create({
        name: 'pageView',
        addProseMirrorPlugins() {
          const { editor } = this;
          return [
            new Plugin({
              view: () => {
                const view = pageView(editor, resolvePage(options), (page) =>
                  t('pages.number', { page }),
                );
                views.set(editor, view);
                // The element is put in its place after the editor is made.
                if (options.view) queueMicrotask(() => view.set(true));
                return {
                  update: () => {
                    view.later();
                  },
                  destroy: () => {
                    view.destroy();
                  },
                };
              },
            }),
          ];
        },
      }),
    ],
    tools: [
      {
        id: 'pageBreak',
        label: 'pages.break',
        icon: 'pageBreak',
        group: 'insert',
        section: 'insert',
        inMenu: true,
        run: ({ editor }) => {
          editor.chain().focus().insertContent({ type: 'pageBreak' }).run();
        },
      },
      {
        id: 'pageView',
        label: 'pages.view',
        icon: 'pageView',
        section: 'tools',
        inMenu: true,
        isActive: ({ editor }) => views.get(editor)?.on ?? false,
        run: ({ editor }) => {
          const view = views.get(editor);
          view?.set(!view.on);
          // Nothing in the document changed, so the toolbar is told to look again.
          editor.view.dispatch(editor.state.tr.setMeta('pageView', true));
        },
      },
      {
        id: 'print',
        label: 'pages.print',
        icon: 'print',
        section: 'tools',
        inMenu: true,
        run: ({ editor, content }) => {
          printDocument(storedHTML(content, editor), options);
        },
      },
    ],
    blocks: [
      {
        id: 'pageBreak',
        label: 'pages.break',
        keywords: 'page break print pdf',
        icon: 'pageBreak',
        run: ({ editor }, range) => {
          const chain = editor.chain().focus();
          if (range) chain.deleteRange(range);
          chain.insertContent({ type: 'pageBreak' }).run();
        },
      },
    ],
  });
}
