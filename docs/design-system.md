# Design system

The site should read like a specialist engineering consultancy, not a SaaS landing page. Expertise shows in the
execution: real content, clear structure, restraint.

## Colour

Tokens live in `src/styles/global.css` and are checked for WCAG AA by `tests/unit/contrast.test.ts`.

| Token          | Light     | Use                                               |
| -------------- | --------- | ------------------------------------------------- |
| `bg`/`surface` | `#ffffff` | Page and panels                                   |
| `surface-2`    | `#f2f5f5` | Alternate section bands                           |
| `text`/`ink`   | `#0f2a33` | Text, dark bands, the hero review panel           |
| `primary`      | `#1a5f66` | Links and structural accents                      |
| `accent`       | `#b2363c` | The primary call to action and the logo mark only |
| `border`       | `#d5dedd` | Rules between rows                                |

No gradients, glass effects or decorative shapes. Red is reserved for "Book a free consultation" so it is always
the obvious next step.

## Type

- **Schibsted Grotesk** for everything: headings at 700 with tight tracking, text at 400, labels at 600.
- **Fraunces** for the logo wordmark only. Do not use it elsewhere.
- Sentence case everywhere. No all-caps labels.
- Keep text measures under about 75 characters (`max-w-2xl` on paragraphs).

## Layout

- Lists and rows with hairline rules before cards. Cards are for things that genuinely are discrete objects with
  their own actions, such as priced engagements and offers.
- `Section layout="split"` puts the heading in a narrow left column and the content beside it. Use it for lists;
  use the default stacked layout for wide content such as timelines and tables.
- Number things only when they are a real sequence (the engagement steps).
- Radius: 6px on controls, 8px on panels, 12px on the hero review panel. Round shapes only for the timeline
  markers and the floating WhatsApp button.
- Icons only where they carry meaning (checks in lists, form affordances), never as decoration on headings.

## Copy

- One idea per sentence; cut anything repeated elsewhere on the same page.
- Eyebrow labels only when they add information the heading does not (for example "Who you'll work with").
- No motion except where it responds to the visitor.
