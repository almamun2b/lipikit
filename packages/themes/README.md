# @lipikit/themes

Design tokens and stylesheets of the [Lipikit](https://github.com/almamun2b/lipikit) editor. Every
colour, size and font is a CSS variable you can set; light and dark follow the page or
`data-theme`.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/lipikit/blob/main/FEATURES.md).

| File            | For                                                      |
| --------------- | -------------------------------------------------------- |
| `styles.css`    | the editor: tokens, content, behaviour and its UI        |
| `content.css`   | pages that show the text (wrap it in `.lipikit-content`) |
| `behaviour.css` | what editing needs, when you style the UI yourself       |
| `tokens.css`    | the variables only                                       |

A few base colours make the whole editor match your site. Set none and it keeps its own look.

```css
:root {
  --lipikit-background: #fffdf7;
  --lipikit-foreground: #1c1917;
  --lipikit-primary: #0f766e;
}
.dark {
  --lipikit-background: #1c1917;
  --lipikit-foreground: #f5f5f4;
  --lipikit-primary: #5eead4;
}
```

Every token: [theming guide](https://almamun2b.github.io/lipikit/docs/theming).

## License

MIT
