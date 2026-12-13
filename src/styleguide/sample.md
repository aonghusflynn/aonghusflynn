## Heading level two

This is sample text for checking typography, not site copy. Body text is set in a serif at 18 to 20 pixels, with a measure of about 68 characters so lines stay comfortable to read. Here is a [link inside a paragraph](/styleguide/), some **bold text**, some *italic text*, and a bit of `inline code` that wraps on narrow screens.

A second paragraph shows the rhythm between blocks. Spacing comes from the tokens in `src/styles/tokens.css`, so everything stays on one scale.

### Heading level three

#### Heading level four

##### Heading level five

###### Heading level six

### Lists

- An unordered list item
- A second item that runs long enough to wrap onto a second line, so the hanging indent can be checked
  - A nested item
  - Another nested item
- A third item

1. An ordered list item
2. A second ordered item
3. A third ordered item

### Quote

> A blockquote gets a rule in the accent colour and italic type, so it reads as someone else's voice without shouting.
>
> <cite>Sample attribution</cite>

### Code

```ts
// Syntax highlighting follows the colour scheme.
export function readingTime(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}
```

```html
<link rel="canonical" href="https://www.aonghusflynn.com/" />
```

### Image

Markdown images go through `astro:assets`: width and height are set, the format is converted and they load lazily.

![A bottle on a wall in the foreground, with a church spire out of focus against a blue sky behind it](../assets/styleguide/sample-photo.jpg)

### Table

| Metric | Target | Notes |
|---|---:|---|
| Performance | 95 | Lighthouse, mobile |
| Accessibility | 95 | Plus axe with no violations |
| Best practices | 95 | No third-party scripts |
| SEO | 95 | Unique title and description per page |

A wide table scrolls sideways inside its own container on small screens rather than breaking words.

| Page | Performance | Accessibility | Best practices | SEO | Largest Contentful Paint | Cumulative Layout Shift |
|---|---:|---:|---:|---:|---:|---:|
| Home | 100 | 100 | 100 | 100 | 0.9s | 0 |
| Post | 99 | 100 | 100 | 100 | 1.2s | 0.01 |

---

A closing paragraph after a horizontal rule.
