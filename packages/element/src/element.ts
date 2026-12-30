import type { Editor, Translate } from '@lipikit/core';
import {
  LipikitEditor,
  sendFilesFirst,
  useLipikit,
  type LipikitEditorProps,
  type LipikitHandle,
} from '@lipikit/react';
import { createElement, createRef, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';

/** Everything `<LipikitEditor>` takes, for what an attribute can't say (adapters, plugins…). */
export type LipikitElementOptions = Omit<
  LipikitEditorProps,
  'ref' | 'value' | 'defaultValue' | 'name'
>;

const ATTRIBUTES = [
  'preset',
  'toolbar',
  'locale',
  'theme',
  'label',
  'placeholder',
  'readonly',
  'required',
  'dir',
  'lang',
  'unstyled',
  'statusbar',
  'menubar',
  'contextmenu-tools',
  'bubble-menus',
  'autosave',
  'inline',
  'warn-on-leave',
] as const;

/** Hands the translator of the editor to the element, which lives outside React. */
function Words({ take }: { take: (t: Translate) => void }) {
  const { t } = useLipikit();
  useEffect(() => {
    take(t);
  }, [t, take]);
  return null;
}

// A server that imports this has no DOM to extend.
const Base = (typeof HTMLElement === 'undefined'
  ? Object
  : HTMLElement) as unknown as typeof HTMLElement;

/**
 * `<lipikit-editor>`: a form field like `<textarea>`. It has a `value`, fires `input` and
 * `change`, takes part in forms, reset and `required`, and reads its first text from its
 * `value` attribute or its own content.
 */
export class LipikitEditorElement extends Base {
  static formAssociated = true;
  static observedAttributes = [...ATTRIBUTES];

  #internals: ElementInternals | undefined;
  #root: Root | null = null;
  #box: HTMLDivElement | null = null;
  #handle = createRef<LipikitHandle>();
  #options: LipikitElementOptions = {};
  /** The text before the editor exists, and after it is gone. */
  #value: string | null = null;
  #defaultValue = '';
  #committed = '';
  #disabled = false;
  #ready = false;
  #t: Translate | undefined;
  #leaveForm: (() => void) | undefined;

  constructor() {
    super();
    this.#internals = this.attachInternals?.();
    // The windows and menus of the editor have fields of their own: what is typed there is not
    // the value of this element, so their events stop here.
    const keepInside = (event: Event) => {
      if (event.target !== this) event.stopImmediatePropagation();
    };
    this.addEventListener('input', keepInside);
    this.addEventListener('change', keepInside);
  }

  connectedCallback() {
    // A property set before the element was defined hides the one of this class.
    for (const name of ['options', 'value'] as const) {
      if (!Object.hasOwn(this, name)) continue;
      const own = (this as never)[name];
      delete (this as never)[name];
      (this as never as Record<string, unknown>)[name] = own;
    }
    if (this.#root) return;
    // While the page is still being read, the content of the element may not be there yet.
    if (document.readyState === 'loading')
      document.addEventListener('DOMContentLoaded', () => this.#mount(), { once: true });
    else this.#mount();
  }

  disconnectedCallback() {
    // Moving an element removes and adds it in one go: then the editor stays.
    queueMicrotask(() => {
      if (this.isConnected || !this.#root) return;
      this.#value = this.value;
      this.#root.unmount();
      this.#root = null;
      this.#box?.remove();
      this.#ready = false;
    });
  }

  attributeChangedCallback() {
    this.#draw();
  }

  formAssociatedCallback(form: HTMLFormElement | null) {
    this.#leaveForm?.();
    this.#leaveForm = form
      ? sendFilesFirst(
          form,
          () => this.editor,
          () => this.#report(),
        )
      : undefined;
  }

  formDisabledCallback(disabled: boolean) {
    this.#disabled = disabled;
    this.#draw();
  }

  formResetCallback() {
    this.value = this.#defaultValue;
  }

  formStateRestoreCallback(state: string) {
    this.value = state;
  }

  /** What the editor is set up with, beyond the attributes. */
  get options() {
    return this.#options;
  }
  set options(options: LipikitElementOptions) {
    this.#options = options;
    this.#draw();
  }

  /** The text as HTML; `""` when empty. */
  get value(): string {
    if (this.#ready && this.#handle.current?.editor) return this.#handle.current.getHTML();
    return this.#value ?? this.getAttribute('value') ?? '';
  }
  set value(value: string) {
    const text = String(value ?? '');
    // A two-way binding hands back what was just typed: replacing the text would move the
    // cursor and hide the change from the "change" event.
    if (this.#ready && text === this.value) return;
    this.#value = text;
    if (this.#ready) this.#handle.current?.setContent(text);
    this.#report();
    this.#committed = this.value;
  }

  get editor(): Editor | null {
    return this.#handle.current?.editor ?? null;
  }

  get name() {
    return this.getAttribute('name') ?? '';
  }
  get form() {
    return this.#internals?.form ?? null;
  }
  get validity() {
    return this.#internals?.validity;
  }
  get validationMessage() {
    return this.#internals?.validationMessage ?? '';
  }
  checkValidity() {
    return this.#internals?.checkValidity() ?? true;
  }
  reportValidity() {
    return this.#internals?.reportValidity() ?? true;
  }

  override focus() {
    this.#handle.current?.focus();
  }

  /** Says the text is stored as it is now, for `warn-on-leave` and the draft. */
  markSaved() {
    this.#handle.current?.markSaved();
  }

  /** With `uploadOn: "save"`: stores the files that wait, then gives the final HTML. */
  async uploadPending() {
    return this.#handle.current?.uploadPending() ?? { ok: true as const, html: this.value };
  }

  #mount() {
    if (this.#root || !this.isConnected) return;
    if (this.#value === null) {
      const template = this.querySelector(':scope > template');
      this.#value =
        this.getAttribute('value') ?? (template ? template.innerHTML : this.innerHTML).trim();
    }
    this.#defaultValue = this.getAttribute('value') ?? this.#value;
    this.textContent = '';
    this.#box = document.createElement('div');
    this.append(this.#box);
    this.#root = createRoot(this.#box);
    this.#draw();
  }

  #flag(name: string, fallback: boolean) {
    const value = this.getAttribute(name);
    return value === null ? fallback : value !== 'false';
  }

  #props(): LipikitEditorProps {
    const options = this.#options;
    const text = (name: string) => this.getAttribute(name) ?? undefined;
    const toolbar = text('toolbar');
    const mode = text('theme') as 'light' | 'dark' | 'auto' | undefined;
    const attributes = {
      preset: text('preset') as LipikitEditorProps['preset'],
      toolbar: toolbar === 'false' ? false : toolbar,
      locale: text('locale'),
      label: text('label') ?? this.#internals?.labels[0]?.textContent?.trim(),
      placeholder: text('placeholder'),
      dir: text('dir') as LipikitEditorProps['dir'],
      lang: text('lang'),
      theme: mode ? { ...options.theme, mode } : undefined,
      unstyled: this.hasAttribute('unstyled') ? this.#flag('unstyled', false) : undefined,
      inline: this.hasAttribute('inline') ? this.#flag('inline', true) : undefined,
      warnOnLeave: this.hasAttribute('warn-on-leave')
        ? this.#flag('warn-on-leave', true)
        : undefined,
      statusBar: this.#statusBar(),
      menubar: this.hasAttribute('menubar') ? this.#flag('menubar', true) : undefined,
      // `contextmenu` is an attribute of HTML itself, so this one has a longer name.
      contextMenu: this.hasAttribute('contextmenu-tools')
        ? this.#flag('contextmenu-tools', true)
        : undefined,
      // The browser draft; a `save` function comes through `options.autosave`.
      autosave: text('autosave') ? { ...options.autosave, key: text('autosave')! } : undefined,
      bubbleMenus: this.hasAttribute('bubble-menus') ? this.#flag('bubble-menus', true) : undefined,
    };
    const set = Object.fromEntries(
      Object.entries(attributes).filter(([, value]) => value !== undefined),
    ) as LipikitEditorProps;
    return {
      ...options,
      ...set,
      editable: !this.#disabled && !this.hasAttribute('readonly') && (options.editable ?? true),
    };
  }

  /** `statusbar="false"` hides the line; any other text names what is on it. */
  #statusBar() {
    const value = this.getAttribute('statusbar');
    if (value === null || value === '' || value === 'true')
      return value === null ? undefined : true;
    return value === 'false' ? false : value;
  }

  #draw() {
    if (!this.#root) return;
    const props = this.#props();
    this.#root.render(
      createElement(
        LipikitEditor,
        {
          ...props,
          ref: this.#handle,
          defaultValue: this.#value ?? '',
          onReady: (editor) => {
            this.#ready = true;
            // A value may have come while the editor was being made.
            this.#handle.current?.setContent(this.#value ?? '');
            this.#committed = this.value;
            this.#report();
            props.onReady?.(editor);
            this.dispatchEvent(new CustomEvent('lipikit-ready', { detail: { editor } }));
          },
          onChange: (html, editor) => {
            this.#value = html;
            this.#report();
            props.onChange?.(html, editor);
            this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
          },
          onBlur: (editor) => {
            props.onBlur?.(editor);
            if (this.value === this.#committed) return;
            this.#committed = this.value;
            this.dispatchEvent(new Event('change', { bubbles: true }));
          },
        },
        createElement(Words, { take: this.#takeWords }),
        props.children,
      ),
    );
    this.#report();
  }

  #takeWords = (t: Translate) => {
    this.#t = t;
    this.#report();
  };

  /** Tells the form what the value is and whether it will do. */
  #report() {
    const internals = this.#internals;
    if (!internals?.setFormValue) return;
    const value = this.value;
    internals.setFormValue(value);
    if (this.hasAttribute('required') && !value)
      internals.setValidity(
        { valueMissing: true },
        this.#t?.('form.required') ?? 'Please fill in this field.',
        this.#box ?? undefined,
      );
    else internals.setValidity({});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lipikit-editor': LipikitEditorElement;
  }
}

/** Registers the element, once; does nothing where there is no DOM. */
export function defineLipikitEditor(tag = 'lipikit-editor') {
  if (typeof customElements === 'undefined' || customElements.get(tag)) return;
  customElements.define(
    tag,
    tag === 'lipikit-editor' ? LipikitEditorElement : class extends LipikitEditorElement {},
  );
}
