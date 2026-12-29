# @kolom-editor/themes

Design tokens and stylesheets of the [Kolom](https://github.com/almamun2b/kolom) editor. Every
colour, size and font is a CSS variable you can set; light and dark follow the page or
`data-theme`.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/kolom/blob/main/FEATURES.md).

| File            | For                                                    |
| --------------- | ------------------------------------------------------ |
| `styles.css`    | the editor: tokens, content, behaviour and its UI      |
| `content.css`   | pages that show the text (wrap it in `.kolom-content`) |
| `behaviour.css` | what editing needs, when you style the UI yourself     |
| `tokens.css`    | the variables only                                     |

```css
.kolom-root {
  --kolom-color-accent: #0f766e;
}
```

## License

MIT
