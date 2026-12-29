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

```css
.lipikit-root {
  --lipikit-color-accent: #0f766e;
}
```

## License

MIT
