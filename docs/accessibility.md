# Web accessibility notes (`apps/web`)

Spec section 13.15 lists the accessibility pass as "not designed yet". This is what was done
and what needs the owner's decision.

## Automated
`src/app/a11y.test.tsx` runs axe-core on every route after its data has loaded (labels, names,
roles, headings, ARIA). `src/test/axe.test.tsx` proves the helper does find problems. Colour
contrast is switched off there because jsdom has no layout, so it is checked below by hand.

## Contrast (WCAG AA: 4.5 for normal text, 3 for large text)
Measured from the tokens in `src/styles/globals.css`.

| Pair | Ratio | Result |
|---|---|---|
| White on `brand` (primary buttons, outgoing bubbles) | 3.40 | Fails for 16px text |
| `subtle` on white / on grey (addresses, small hints) | 3.99 / 3.56 | Fails for small text |
| `muted` on white / on grey | 6.26 / 5.58 | Pass |
| White on `header-dark` | 13.03 | Pass |
| `time-pill` blue on white, and white on it | 4.53 | Pass |
| `danger` on white | 6.54 | Pass |
| Status pills, Females only, Frozen banner | 5.25 to 7.63 | Pass |

Fixed in the build: the Trip Board "N Members" line (was 3.83, now 10.74) and the time under
outgoing bubbles (was 2.88).

## Needs the owner (design tokens are spec section 4)
These are the owner's colours, so they were not changed:
- `brand` `#2f9e5e` → `#25864e` gives 4.57 with white text. This darkens every green button.
- `subtle` `#7a817c` → `#686f6a` gives 5.16 on white and 4.6 on grey.
Changing both is two lines in `globals.css`.

## Not covered
Screen reader walkthrough on a real device, dynamic type, and Hindi or Konkani text are still
open (spec 13.15).
