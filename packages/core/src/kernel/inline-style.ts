import { DOMParser as SchemaParser, type ParseOptions, type Schema } from '@tiptap/pm/model';

/**
 * The `style` of an element that was read from HTML. A page whose security policy forbids inline
 * styles gets it empty, although the attribute is there; set from script it is allowed.
 */
export function inlineStyle(element: HTMLElement): CSSStyleDeclaration {
  const written = element.getAttribute('style');
  if (written && !element.style.length) element.style.cssText = written;
  return element.style;
}

class StyleReader extends SchemaParser {
  #ready(dom: Node) {
    if ('querySelectorAll' in dom)
      for (const element of (dom as ParentNode).querySelectorAll<HTMLElement>('[style]'))
        inlineStyle(element);
  }
  override parse(dom: Node, options?: ParseOptions) {
    this.#ready(dom);
    return super.parse(dom, options);
  }
  override parseSlice(dom: Node, options?: ParseOptions) {
    this.#ready(dom);
    return super.parseSlice(dom, options);
  }
}

/** Everything that reads HTML by this schema then keeps alignment and colours under any policy. */
export function readStylesOf(schema: Schema) {
  schema.cached.domParser = new StyleReader(schema, SchemaParser.fromSchema(schema).rules);
}
