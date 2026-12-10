# Cryptoquote — literary identity

A restrained editorial aesthetic within the Telaryn product family: restore the original Telaryn-derived charcoal and teal (Dark), cool neutrals and blue (Light), and pink and plum (Kruszynko) functional palettes. Separate decorative accent tokens use antique gold, bronze and rose respectively; they never replace focus, selection or primary action colors. System sans-serif remains the functional UI and puzzle font; Georgia/Times provide a local serif display stack. No external font or image requests. Diamond-and-rule ornament is decorative and excluded from accessibility names. Achievement PNGs use matching palettes and retain the existing dimensions and spoiler-free data contract.

Scope: styling only. No changes to quotation data, dates, schedules, substitution rules, language choices, persistence, or difficulty. Retain the mobile keyboard dock, keyboard focus, active occurrence, hint states and reduced-motion preferences.

Before merge: run typecheck, unit tests, build and all browser tests. Visually check both languages, all three themes, 320/375px mobile and desktop, including ready/in-progress/solved/revealed states, help, statistics, hints, and share preview in both formats. Confirm contrast, focus, wrapping, keyboard dock, no horizontal overflow and no clipped Polish diacritics. Compare actual screenshots against production; screenshots and interactive validation were not performed by the authoring connector.

Future cleanup: consolidate common tokens across CSS and canvas renderer after visual approval. Keep gameplay refactors separate.
