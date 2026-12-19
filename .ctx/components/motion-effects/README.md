---
title: Motion effects
type: component
tags: [motion, effects, license, install]
updated: 2026-12-06
description: Install commands for the animated effects used by the reference layouts. Source is not vendored.
---


# Motion effects

These effects are installed into the app, never copied into this pack. Their licence permits use inside an application but forbids selling or redistributing the components themselves, which is what shipping them in a pack would be. That is why this folder holds no component source.

Install into the app, not into `.ctx/`:

```
npx shadcn@latest add @react-bits/SpotlightCard-TS-TW
npx shadcn@latest add @react-bits/BlurText-TS-TW
npx shadcn@latest add @react-bits/FadeContent-TS-TW
```

The package names above are required for the install to resolve. Do not treat them as a licence to copy the source.

## When

- SpotlightCard: pointer light on dark cards. The coded equivalent is `.card-premium` in the motion note. The benefit cards in `design/references/benefit-card-grid.md` are a still of this idea.
- BlurText: headline that resolves out of blur. Coded equivalent is `hero-rise` / `hero-line` (1.1s and 1.4s, expo ease).
- FadeContent: section enter. Coded equivalent is `section-in` at 0.55s.

Match the durations in `design/animations/motion.md` if you retune them. Do not add bounce easing.
