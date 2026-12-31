# 8. Base colours come from the page

Status: accepted

**Context.** Tokens were declared on the editor itself, so a value a site set on `:root` or `.dark`
never arrived, and a new accent left every border, shade and button text as it was. Sites expect to
name a few colours once, for light and for dark, as they do for shadcn/ui.

**Decision.** Five base colours and one token per part are read but never declared by the editor, so
they are inherited from anywhere around it. The semantic tokens are made from them:
`var(--lipikit-background, <the usual colour>)`, and for shades a private property made with
`color-mix()`. Such a property has no value while its base colour is not set, and `var()` then takes
the usual colour, so an editor without a theme keeps its look to the pixel. In React the same names
are `theme.colors`, with `{ light, dark }` written as `light-dark()`.

The nearest `.dark` or `.light` is found with `@scope`. Colours with `light-dark()` are registered
with `@property` at build time, because bundlers rewrite that function into something without a value
on a page that says nothing about its colour scheme.

We did not read the colours of the page with JavaScript: it guesses, it flashes, and it can't be
done on a server.

**Consequences.** Shades are not listed anywhere; they follow from `tokens.css`. Older browsers
without relative colours get white on the accent, as before. A bundler that rewrites `light-dark()`
on a page without any colour scheme shows the usual contrast where high contrast was asked for.
