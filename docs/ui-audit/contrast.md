# Contrast check

Every text colour in the design tokens, measured against every surface, tint and solid fill it sits on, in the light and the dark theme. The target is WCAG AA: 4.5 to 1 for normal text.

Pairs checked: 115. Pairs below the target: 0.

The unit test in `tests/unit/tokens.test.ts` runs the same check, so a token change that breaks a pair fails the build. Regenerate this page with `pnpm ui:contrast`.

## Light theme

| Text | Sits on | Ratio | Result | Where it is used |
| --- | --- | ---: | --- | --- |
| text | bg | 14.32 | Pass | Body and headings |
| text | surface-1 | 16.67 | Pass | Body and headings |
| text | surface-2 | 15.26 | Pass | Body and headings |
| text | surface-3 | 13.19 | Pass | Body and headings |
| text-2 | bg | 7.93 | Pass | Secondary text |
| text-2 | surface-1 | 9.24 | Pass | Secondary text |
| text-2 | surface-2 | 8.46 | Pass | Secondary text |
| text-2 | surface-3 | 7.31 | Pass | Secondary text |
| text-3-fg | bg | 5.66 | Pass | Labels, hints, placeholders |
| text-3-fg | surface-1 | 6.59 | Pass | Labels, hints, placeholders |
| text-3-fg | surface-2 | 6.03 | Pass | Labels, hints, placeholders |
| text-3-fg | surface-3 | 5.21 | Pass | Labels, hints, placeholders |
| red-fg | bg | 5.69 | Pass | Eyebrows, errors, links on hover |
| red-fg | surface-1 | 6.63 | Pass | Eyebrows, errors, links on hover |
| red-fg | surface-2 | 6.07 | Pass | Eyebrows, errors, links on hover |
| red-fg | surface-3 | 5.24 | Pass | Eyebrows, errors, links on hover |
| gold-fg | bg | 6.23 | Pass | Done, approved, positive |
| gold-fg | surface-1 | 7.26 | Pass | Done, approved, positive |
| gold-fg | surface-2 | 6.65 | Pass | Done, approved, positive |
| gold-fg | surface-3 | 5.74 | Pass | Done, approved, positive |
| amber-fg | bg | 5.84 | Pass | Behind, warnings |
| amber-fg | surface-1 | 6.80 | Pass | Behind, warnings |
| amber-fg | surface-2 | 6.23 | Pass | Behind, warnings |
| amber-fg | surface-3 | 5.38 | Pass | Behind, warnings |
| blue-fg | bg | 5.04 | Pass | In review |
| blue-fg | surface-1 | 5.87 | Pass | In review |
| blue-fg | surface-2 | 5.37 | Pass | In review |
| blue-fg | surface-3 | 4.64 | Pass | In review |
| gold-fg | gold-soft on bg | 5.44 | Pass | Approved pills, online chip |
| gold-fg | gold-soft on surface-1 | 6.27 | Pass | Approved pills, online chip |
| gold-fg | gold-soft on surface-2 | 5.77 | Pass | Approved pills, online chip |
| gold-fg | gold-soft on surface-3 | 5.04 | Pass | Approved pills, online chip |
| red-fg | red-soft on bg | 5.05 | Pass | No source pill, failed run |
| red-fg | red-soft on surface-1 | 5.86 | Pass | No source pill, failed run |
| red-fg | red-soft on surface-2 | 5.35 | Pass | No source pill, failed run |
| red-fg | red-soft on surface-3 | 4.68 | Pass | No source pill, failed run |
| amber-fg | amber 14% on bg | 5.09 | Pass | Behind pills, offline chip |
| amber-fg | amber 14% on surface-1 | 5.81 | Pass | Behind pills, offline chip |
| amber-fg | amber 14% on surface-2 | 5.39 | Pass | Behind pills, offline chip |
| amber-fg | amber 14% on surface-3 | 4.71 | Pass | Behind pills, offline chip |
| amber-fg | amber 8% on bg | 5.41 | Pass | Amber banners |
| amber-fg | amber 8% on surface-1 | 6.22 | Pass | Amber banners |
| amber-fg | amber 8% on surface-2 | 5.73 | Pass | Amber banners |
| amber-fg | amber 8% on surface-3 | 4.98 | Pass | Amber banners |
| text | amber 8% on bg | 13.26 | Pass | Amber banner body |
| text | amber 8% on surface-1 | 15.24 | Pass | Amber banner body |
| text | amber 8% on surface-2 | 14.04 | Pass | Amber banner body |
| text | amber 8% on surface-3 | 12.19 | Pass | Amber banner body |
| text-2 | amber 8% on bg | 7.35 | Pass | Amber banner hint |
| text-2 | amber 8% on surface-1 | 8.44 | Pass | Amber banner hint |
| text-2 | amber 8% on surface-2 | 7.78 | Pass | Amber banner hint |
| text-2 | amber 8% on surface-3 | 6.76 | Pass | Amber banner hint |
| white | red | 5.48 | Pass | Primary button, chosen topic chip, alerts |
| on-gold | gold | 4.74 | Pass | Gold button |

## Dark theme

| Text | Sits on | Ratio | Result | Where it is used |
| --- | --- | ---: | --- | --- |
| text | bg | 17.00 | Pass | Body and headings |
| text | surface-1 | 16.22 | Pass | Body and headings |
| text | surface-2 | 15.54 | Pass | Body and headings |
| text | surface-3 | 14.32 | Pass | Body and headings |
| text-2 | bg | 8.11 | Pass | Secondary text |
| text-2 | surface-1 | 7.73 | Pass | Secondary text |
| text-2 | surface-2 | 7.41 | Pass | Secondary text |
| text-2 | surface-3 | 6.83 | Pass | Secondary text |
| text-3-fg | bg | 5.58 | Pass | Labels, hints, placeholders |
| text-3-fg | surface-1 | 5.32 | Pass | Labels, hints, placeholders |
| text-3-fg | surface-2 | 5.10 | Pass | Labels, hints, placeholders |
| text-3-fg | surface-3 | 4.70 | Pass | Labels, hints, placeholders |
| red-fg | bg | 19.80 | Pass | Eyebrows, errors, links on hover |
| red-fg | surface-1 | 18.88 | Pass | Eyebrows, errors, links on hover |
| red-fg | surface-2 | 18.10 | Pass | Eyebrows, errors, links on hover |
| red-fg | surface-3 | 16.67 | Pass | Eyebrows, errors, links on hover |
| gold-fg | bg | 12.60 | Pass | Done, approved, positive |
| gold-fg | surface-1 | 12.02 | Pass | Done, approved, positive |
| gold-fg | surface-2 | 11.52 | Pass | Done, approved, positive |
| gold-fg | surface-3 | 10.61 | Pass | Done, approved, positive |
| amber-fg | bg | 8.74 | Pass | Behind, warnings |
| amber-fg | surface-1 | 8.34 | Pass | Behind, warnings |
| amber-fg | surface-2 | 7.99 | Pass | Behind, warnings |
| amber-fg | surface-3 | 7.36 | Pass | Behind, warnings |
| blue-fg | bg | 6.13 | Pass | In review |
| blue-fg | surface-1 | 5.85 | Pass | In review |
| blue-fg | surface-2 | 5.60 | Pass | In review |
| blue-fg | surface-3 | 5.16 | Pass | In review |
| gold-fg | gold-soft on bg | 10.21 | Pass | Approved pills, online chip |
| gold-fg | gold-soft on surface-1 | 9.47 | Pass | Approved pills, online chip |
| gold-fg | gold-soft on surface-2 | 8.88 | Pass | Approved pills, online chip |
| gold-fg | gold-soft on surface-3 | 8.03 | Pass | Approved pills, online chip |
| red-fg | red-soft on bg | 5.48 | Pass | No source pill, failed run |
| red-fg | red-soft on surface-1 | 5.48 | Pass | No source pill, failed run |
| red-fg | red-soft on surface-2 | 5.48 | Pass | No source pill, failed run |
| red-fg | red-soft on surface-3 | 5.48 | Pass | No source pill, failed run |
| amber-fg | amber 14% on bg | 7.16 | Pass | Behind pills, offline chip |
| amber-fg | amber 14% on surface-1 | 6.65 | Pass | Behind pills, offline chip |
| amber-fg | amber 14% on surface-2 | 6.31 | Pass | Behind pills, offline chip |
| amber-fg | amber 14% on surface-3 | 5.72 | Pass | Behind pills, offline chip |
| amber-fg | amber 8% on bg | 7.94 | Pass | Amber banners |
| amber-fg | amber 8% on surface-1 | 7.45 | Pass | Amber banners |
| amber-fg | amber 8% on surface-2 | 7.06 | Pass | Amber banners |
| amber-fg | amber 8% on surface-3 | 6.43 | Pass | Amber banners |
| text | amber 8% on bg | 15.44 | Pass | Amber banner body |
| text | amber 8% on surface-1 | 14.49 | Pass | Amber banner body |
| text | amber 8% on surface-2 | 13.72 | Pass | Amber banner body |
| text | amber 8% on surface-3 | 12.51 | Pass | Amber banner body |
| text-2 | amber 8% on bg | 7.36 | Pass | Amber banner hint |
| text-2 | amber 8% on surface-1 | 6.91 | Pass | Amber banner hint |
| text-2 | amber 8% on surface-2 | 6.54 | Pass | Amber banner hint |
| text-2 | amber 8% on surface-3 | 5.97 | Pass | Amber banner hint |
| white | red | 5.48 | Pass | Primary button, chosen topic chip, alerts |
| on-gold | gold | 12.60 | Pass | Gold button |
