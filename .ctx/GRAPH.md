---
title: Knowledge graph
type: graph
tags: [graph, architecture]
source: library
updated: 2026-12-07
description: Folder architecture and the links between entries. Refresh with connore graph.
---

# Knowledge graph

Folder lines are the architecture written by `connore install`. Reference and markdown links appear after `connore init` fills the curated library. Read `.ctx/prompts/` and run the command named there when the moment matches. Do not open `.ctx/vault/`.

## Folders
- `library/` contains `backend/`
- `backend/` contains `backend/api/`
- `backend/` contains `backend/architecture/`
- `backend/` contains `backend/authentication/`
- `backend/` contains `backend/database/`
- `library/` contains `components/`
- `components/` contains `components/custom/`
- `components/` contains `components/motion-effects/`
- `components/` contains `components/ui-primitives/`
- `library/` contains `design/`
- `design/` contains `design/aesthetics/`
- `design/` contains `design/animations/`
- `design/` contains `design/references/`
- `library/` contains `frontend/`
- `frontend/` contains `frontend/accessibility/`
- `frontend/` contains `frontend/architecture/`
- `frontend/` contains `frontend/components/`
- `frontend/` contains `frontend/forms/`
- `frontend/` contains `frontend/layout/`
- `frontend/` contains `frontend/page-blueprints/`
- `frontend/` contains `frontend/patterns/`
- `frontend/` contains `frontend/performance/`
- `frontend/` contains `frontend/rendering/`
- `frontend/` contains `frontend/state/`
- `frontend/` contains `frontend/testing/`
- `library/` contains `inbox/`
- `library/` contains `workflows/`

## Entries
- `.ctx/library/backend/api/conventions.md`
- `.ctx/library/backend/architecture/local-sqlite.md`
- `.ctx/library/backend/authentication/session-and-engine.md`
- `.ctx/library/backend/database/schema.md`
- `.ctx/library/components/custom/ambient-background.md`
- `.ctx/library/components/custom/corner-frame.md`
- `.ctx/library/components/custom/cta-button.md`
- `.ctx/library/components/custom/page-transition.md`
- `.ctx/library/components/custom/smooth-scroll.md`
- `.ctx/library/components/motion-effects/README.md`
- `.ctx/library/components/ui-primitives/badge.md`
- `.ctx/library/components/ui-primitives/button.md`
- `.ctx/library/components/ui-primitives/card.md`
- `.ctx/library/components/ui-primitives/checkbox.md`
- `.ctx/library/components/ui-primitives/dialog.md`
- `.ctx/library/components/ui-primitives/dropdown-menu.md`
- `.ctx/library/components/ui-primitives/input.md`
- `.ctx/library/components/ui-primitives/label.md`
- `.ctx/library/components/ui-primitives/progress.md`
- `.ctx/library/components/ui-primitives/README.md`
- `.ctx/library/components/ui-primitives/scroll-area.md`
- `.ctx/library/components/ui-primitives/select.md`
- `.ctx/library/components/ui-primitives/separator.md`
- `.ctx/library/components/ui-primitives/sonner.md`
- `.ctx/library/components/ui-primitives/switch.md`
- `.ctx/library/components/ui-primitives/tabs.md`
- `.ctx/library/components/ui-primitives/textarea.md`
- `.ctx/library/components/ui-primitives/tooltip.md`
- `.ctx/library/design/aesthetics/app-shell.md`
- `.ctx/library/design/aesthetics/code-neutral.md`
- `.ctx/library/design/aesthetics/match.md`
- `.ctx/library/design/aesthetics/ruled-outline.md`
- `.ctx/library/design/aesthetics/solid-accent.md`
- `.ctx/library/design/animations/motion.md`
- `.ctx/library/design/project-style.md`
- `.ctx/library/design/references/benefit-card-grid.md`
- `.ctx/library/design/references/cta-centered.md`
- `.ctx/library/design/references/cta-split-media.md`
- `.ctx/library/design/references/dashboard-overview.md`
- `.ctx/library/design/references/faq-split-accordion.md`
- `.ctx/library/design/references/feature-split-checklist.md`
- `.ctx/library/design/references/footer-four-column.md`
- `.ctx/library/design/references/footer-two-column.md`
- `.ctx/library/design/references/hero-accent-curtain.md`
- `.ctx/library/design/references/hero-split-media.md`
- `.ctx/library/design/references/logo-cloud-grid.md`
- `.ctx/library/design/references/logo-row-ruled.md`
- `.ctx/library/design/references/pricing-three-card.md`
- `.ctx/library/design/references/steps-ruled-grid.md`
- `.ctx/library/design/rules.md`
- `.ctx/library/design/token-structure.md`
- `.ctx/library/design/tokens.md`
- `.ctx/library/frontend/accessibility/focus-and-dialogs.md`
- `.ctx/library/frontend/accessibility/semantics-and-keyboard.md`
- `.ctx/library/frontend/accessibility/wcag-targets.md`
- `.ctx/library/frontend/architecture/agent-context-files.md`
- `.ctx/library/frontend/architecture/app-foundations.md`
- `.ctx/library/frontend/architecture/error-handling.md`
- `.ctx/library/frontend/architecture/feature-modules.md`
- `.ctx/library/frontend/architecture/import-boundaries.md`
- `.ctx/library/frontend/architecture/naming.md`
- `.ctx/library/frontend/architecture/project-structure.md`
- `.ctx/library/frontend/architecture/routing.md`
- `.ctx/library/frontend/architecture/security.md`
- `.ctx/library/frontend/architecture/typescript.md`
- `.ctx/library/frontend/components/composition.md`
- `.ctx/library/frontend/components/data-display.md`
- `.ctx/library/frontend/components/library-choice.md`
- `.ctx/library/frontend/components/variants.md`
- `.ctx/library/frontend/forms/form-architecture.md`
- `.ctx/library/frontend/forms/multi-step.md`
- `.ctx/library/frontend/forms/validation.md`
- `.ctx/library/frontend/layout/responsive.md`
- `.ctx/library/frontend/page-blueprints/app-shell.md`
- `.ctx/library/frontend/page-blueprints/faq-footer.md`
- `.ctx/library/frontend/page-blueprints/feature-grid.md`
- `.ctx/library/frontend/page-blueprints/pricing.md`
- `.ctx/library/frontend/page-blueprints/saas-hero.md`
- `.ctx/library/frontend/patterns/dark-marketing.md`
- `.ctx/library/frontend/patterns/status-pill.md`
- `.ctx/library/frontend/performance/code-splitting.md`
- `.ctx/library/frontend/performance/images-and-vitals.md`
- `.ctx/library/frontend/performance/rendering.md`
- `.ctx/library/frontend/README.md`
- `.ctx/library/frontend/rendering/server-and-client.md`
- `.ctx/library/frontend/SOURCES.md`
- `.ctx/library/frontend/state/api-layer.md`
- `.ctx/library/frontend/state/async-ui-states.md`
- `.ctx/library/frontend/state/client-store.md`
- `.ctx/library/frontend/state/server-cache.md`
- `.ctx/library/frontend/state/state-categories.md`
- `.ctx/library/frontend/testing/component-tests.md`
- `.ctx/library/frontend/testing/strategy.md`
- `.ctx/library/inbox/README.md`
- `.ctx/library/MAP.md`
- `.ctx/library/workflows/authentication.md`
- `.ctx/library/workflows/crud.md`
- `.ctx/library/workflows/dashboard.md`

## Links
- none yet

## Typed Relationships
- none yet

## Tags
- `accent`: `.ctx/library/design/aesthetics/solid-accent.md`, `.ctx/library/design/references/hero-accent-curtain.md`, `.ctx/library/frontend/page-blueprints/saas-hero.md`
- `accessibility`: `.ctx/library/frontend/accessibility/focus-and-dialogs.md`, `.ctx/library/frontend/accessibility/semantics-and-keyboard.md`, `.ctx/library/frontend/accessibility/wcag-targets.md`, `.ctx/library/frontend/testing/component-tests.md`
- `aesthetic`: `.ctx/library/design/aesthetics/app-shell.md`, `.ctx/library/design/aesthetics/code-neutral.md`, `.ctx/library/design/aesthetics/match.md`, `.ctx/library/design/aesthetics/ruled-outline.md`, `.ctx/library/design/aesthetics/solid-accent.md`
- `api`: `.ctx/library/frontend/architecture/error-handling.md`, `.ctx/library/frontend/state/api-layer.md`
- `app-shell`: `.ctx/library/design/aesthetics/app-shell.md`, `.ctx/library/design/references/dashboard-overview.md`, `.ctx/library/frontend/page-blueprints/app-shell.md`
- `architecture`: `.ctx/library/frontend/README.md`, `.ctx/library/frontend/architecture/agent-context-files.md`, `.ctx/library/frontend/architecture/app-foundations.md`, `.ctx/library/frontend/architecture/feature-modules.md`, `.ctx/library/frontend/architecture/import-boundaries.md`, `.ctx/library/frontend/architecture/project-structure.md`, `.ctx/library/frontend/state/api-layer.md`, `.ctx/library/frontend/state/state-categories.md`
- `auth`: `.ctx/library/backend/authentication/session-and-engine.md`, `.ctx/library/frontend/architecture/security.md`, `.ctx/library/workflows/authentication.md`
- `badge`: `.ctx/library/components/ui-primitives/badge.md`, `.ctx/library/frontend/patterns/status-pill.md`
- `boundaries`: `.ctx/library/frontend/architecture/error-handling.md`, `.ctx/library/frontend/architecture/import-boundaries.md`
- `button`: `.ctx/library/components/custom/corner-frame.md`, `.ctx/library/components/custom/cta-button.md`, `.ctx/library/components/ui-primitives/button.md`
- `cards`: `.ctx/library/design/references/benefit-card-grid.md`, `.ctx/library/design/references/pricing-three-card.md`, `.ctx/library/frontend/page-blueprints/feature-grid.md`, `.ctx/library/frontend/page-blueprints/pricing.md`
- `color`: `.ctx/library/design/aesthetics/match.md`, `.ctx/library/design/project-style.md`, `.ctx/library/design/tokens.md`, `.ctx/library/frontend/patterns/dark-marketing.md`
- `components`: `.ctx/library/frontend/components/composition.md`, `.ctx/library/frontend/components/library-choice.md`, `.ctx/library/frontend/components/variants.md`, `.ctx/library/frontend/testing/component-tests.md`
- `context`: `.ctx/library/frontend/architecture/agent-context-files.md`, `.ctx/library/frontend/performance/rendering.md`
- `contrast`: `.ctx/library/design/rules.md`, `.ctx/library/frontend/accessibility/wcag-targets.md`
- `conventions`: `.ctx/library/frontend/architecture/agent-context-files.md`, `.ctx/library/frontend/architecture/naming.md`
- `cta`: `.ctx/library/design/references/cta-centered.md`, `.ctx/library/design/references/cta-split-media.md`
- `custom`: `.ctx/library/components/custom/ambient-background.md`, `.ctx/library/components/custom/corner-frame.md`, `.ctx/library/components/custom/cta-button.md`, `.ctx/library/components/custom/page-transition.md`, `.ctx/library/components/custom/smooth-scroll.md`
- `dark`: `.ctx/library/design/aesthetics/app-shell.md`, `.ctx/library/design/aesthetics/ruled-outline.md`, `.ctx/library/design/aesthetics/solid-accent.md`, `.ctx/library/design/references/benefit-card-grid.md`, `.ctx/library/design/references/cta-centered.md`, `.ctx/library/design/references/dashboard-overview.md`, `.ctx/library/design/references/faq-split-accordion.md`, `.ctx/library/design/references/feature-split-checklist.md`, `.ctx/library/design/references/footer-two-column.md`, `.ctx/library/design/references/hero-accent-curtain.md`, `.ctx/library/design/references/hero-split-media.md`, `.ctx/library/design/references/logo-cloud-grid.md`, `.ctx/library/design/references/pricing-three-card.md`
- `dashboard`: `.ctx/library/design/aesthetics/app-shell.md`, `.ctx/library/design/references/dashboard-overview.md`, `.ctx/library/frontend/page-blueprints/app-shell.md`, `.ctx/library/workflows/dashboard.md`
- `dialog`: `.ctx/library/components/ui-primitives/dialog.md`, `.ctx/library/frontend/accessibility/focus-and-dialogs.md`
- `errors`: `.ctx/library/backend/api/conventions.md`, `.ctx/library/frontend/architecture/error-handling.md`, `.ctx/library/frontend/forms/validation.md`, `.ctx/library/frontend/state/async-ui-states.md`
- `faq`: `.ctx/library/design/references/faq-split-accordion.md`, `.ctx/library/frontend/page-blueprints/faq-footer.md`
- `features`: `.ctx/library/design/references/feature-split-checklist.md`, `.ctx/library/frontend/architecture/feature-modules.md`, `.ctx/library/frontend/page-blueprints/feature-grid.md`
- `footer`: `.ctx/library/design/references/footer-four-column.md`, `.ctx/library/design/references/footer-two-column.md`, `.ctx/library/frontend/page-blueprints/faq-footer.md`
- `form`: `.ctx/library/components/ui-primitives/label.md`, `.ctx/library/components/ui-primitives/textarea.md`
- `forms`: `.ctx/library/frontend/accessibility/semantics-and-keyboard.md`, `.ctx/library/frontend/forms/form-architecture.md`, `.ctx/library/frontend/forms/multi-step.md`, `.ctx/library/frontend/forms/validation.md`
- `frontend`: `.ctx/library/frontend/README.md`, `.ctx/library/frontend/SOURCES.md`
- `grid`: `.ctx/library/design/references/benefit-card-grid.md`, `.ctx/library/design/references/steps-ruled-grid.md`, `.ctx/library/frontend/layout/responsive.md`, `.ctx/library/frontend/page-blueprints/feature-grid.md`
- `hero`: `.ctx/library/design/references/hero-accent-curtain.md`, `.ctx/library/design/references/hero-split-media.md`, `.ctx/library/frontend/page-blueprints/saas-hero.md`
- `imports`: `.ctx/library/frontend/architecture/import-boundaries.md`, `.ctx/library/frontend/architecture/naming.md`
- `keyboard`: `.ctx/library/frontend/accessibility/focus-and-dialogs.md`, `.ctx/library/frontend/accessibility/semantics-and-keyboard.md`
- `landing`: `.ctx/library/design/aesthetics/solid-accent.md`, `.ctx/library/design/references/benefit-card-grid.md`, `.ctx/library/design/references/cta-centered.md`, `.ctx/library/design/references/cta-split-media.md`, `.ctx/library/design/references/faq-split-accordion.md`, `.ctx/library/design/references/feature-split-checklist.md`, `.ctx/library/design/references/footer-four-column.md`, `.ctx/library/design/references/footer-two-column.md`, `.ctx/library/design/references/hero-accent-curtain.md`, `.ctx/library/design/references/hero-split-media.md`, `.ctx/library/design/references/logo-cloud-grid.md`, `.ctx/library/design/references/logo-row-ruled.md`, `.ctx/library/design/references/pricing-three-card.md`, `.ctx/library/design/references/steps-ruled-grid.md`, `.ctx/library/frontend/page-blueprints/pricing.md`, `.ctx/library/frontend/page-blueprints/saas-hero.md`, `.ctx/library/frontend/patterns/dark-marketing.md`
- `lazy`: `.ctx/library/frontend/architecture/routing.md`, `.ctx/library/frontend/performance/code-splitting.md`
- `loading`: `.ctx/library/frontend/performance/images-and-vitals.md`, `.ctx/library/frontend/state/async-ui-states.md`
- `logo-cloud`: `.ctx/library/design/references/logo-cloud-grid.md`, `.ctx/library/design/references/logo-row-ruled.md`
- `marketing`: `.ctx/library/design/aesthetics/ruled-outline.md`, `.ctx/library/design/aesthetics/solid-accent.md`
- `menu`: `.ctx/library/components/ui-primitives/dropdown-menu.md`, `.ctx/library/frontend/accessibility/focus-and-dialogs.md`
- `motion`: `.ctx/library/components/custom/page-transition.md`, `.ctx/library/components/custom/smooth-scroll.md`, `.ctx/library/components/motion-effects/README.md`, `.ctx/library/design/animations/motion.md`, `.ctx/library/design/rules.md`, `.ctx/library/design/tokens.md`
- `naming`: `.ctx/library/design/token-structure.md`, `.ctx/library/frontend/architecture/naming.md`
- `outline`: `.ctx/library/components/custom/corner-frame.md`, `.ctx/library/design/aesthetics/ruled-outline.md`, `.ctx/library/design/references/cta-split-media.md`, `.ctx/library/design/references/hero-split-media.md`, `.ctx/library/frontend/page-blueprints/saas-hero.md`
- `performance`: `.ctx/library/frontend/performance/code-splitting.md`, `.ctx/library/frontend/performance/images-and-vitals.md`, `.ctx/library/frontend/performance/rendering.md`
- `pricing`: `.ctx/library/design/references/pricing-three-card.md`, `.ctx/library/frontend/page-blueprints/pricing.md`
- `props`: `.ctx/library/frontend/architecture/typescript.md`, `.ctx/library/frontend/components/composition.md`, `.ctx/library/frontend/components/variants.md`
- `react`: `.ctx/library/frontend/architecture/feature-modules.md`, `.ctx/library/frontend/architecture/project-structure.md`, `.ctx/library/frontend/forms/form-architecture.md`, `.ctx/library/frontend/performance/rendering.md`, `.ctx/library/frontend/state/state-categories.md`
- `rendering`: `.ctx/library/frontend/architecture/app-foundations.md`, `.ctx/library/frontend/performance/rendering.md`, `.ctx/library/frontend/rendering/server-and-client.md`
- `routes`: `.ctx/library/frontend/architecture/routing.md`, `.ctx/library/frontend/performance/code-splitting.md`
- `ruled`: `.ctx/library/design/aesthetics/ruled-outline.md`, `.ctx/library/design/references/cta-split-media.md`, `.ctx/library/design/references/footer-four-column.md`, `.ctx/library/design/references/hero-split-media.md`, `.ctx/library/design/references/logo-row-ruled.md`, `.ctx/library/design/references/steps-ruled-grid.md`
- `schema`: `.ctx/library/backend/database/schema.md`, `.ctx/library/frontend/forms/validation.md`
- `server-state`: `.ctx/library/frontend/state/server-cache.md`, `.ctx/library/frontend/state/state-categories.md`
- `sidebar`: `.ctx/library/design/aesthetics/app-shell.md`, `.ctx/library/design/references/dashboard-overview.md`, `.ctx/library/frontend/page-blueprints/app-shell.md`
- `social-proof`: `.ctx/library/design/references/logo-cloud-grid.md`, `.ctx/library/design/references/logo-row-ruled.md`
- `sqlite`: `.ctx/library/backend/architecture/local-sqlite.md`, `.ctx/library/backend/database/schema.md`, `.ctx/library/workflows/crud.md`
- `state`: `.ctx/library/frontend/performance/rendering.md`, `.ctx/library/frontend/state/async-ui-states.md`, `.ctx/library/frontend/state/client-store.md`, `.ctx/library/frontend/state/state-categories.md`
- `steps`: `.ctx/library/design/references/steps-ruled-grid.md`, `.ctx/library/frontend/forms/multi-step.md`, `.ctx/library/frontend/page-blueprints/feature-grid.md`
- `structure`: `.ctx/library/design/token-structure.md`, `.ctx/library/frontend/architecture/project-structure.md`
- `style`: `.ctx/library/design/aesthetics/match.md`, `.ctx/library/design/project-style.md`
- `tabs`: `.ctx/library/components/ui-primitives/tabs.md`, `.ctx/library/design/references/feature-split-checklist.md`
- `testing`: `.ctx/library/frontend/testing/component-tests.md`, `.ctx/library/frontend/testing/strategy.md`
- `theme`: `.ctx/library/design/aesthetics/code-neutral.md`, `.ctx/library/design/aesthetics/match.md`, `.ctx/library/design/project-style.md`
- `tokens`: `.ctx/library/design/aesthetics/code-neutral.md`, `.ctx/library/design/token-structure.md`, `.ctx/library/frontend/architecture/security.md`
- `type`: `.ctx/library/design/project-style.md`, `.ctx/library/design/rules.md`, `.ctx/library/design/tokens.md`, `.ctx/library/frontend/patterns/dark-marketing.md`
- `types`: `.ctx/library/frontend/architecture/typescript.md`, `.ctx/library/frontend/state/api-layer.md`
- `typescript`: `.ctx/library/frontend/architecture/typescript.md`, `.ctx/library/frontend/components/variants.md`
- `ui-primitive`: `.ctx/library/components/ui-primitives/README.md`, `.ctx/library/components/ui-primitives/badge.md`, `.ctx/library/components/ui-primitives/button.md`, `.ctx/library/components/ui-primitives/card.md`, `.ctx/library/components/ui-primitives/checkbox.md`, `.ctx/library/components/ui-primitives/dialog.md`, `.ctx/library/components/ui-primitives/dropdown-menu.md`, `.ctx/library/components/ui-primitives/input.md`, `.ctx/library/components/ui-primitives/label.md`, `.ctx/library/components/ui-primitives/progress.md`, `.ctx/library/components/ui-primitives/scroll-area.md`, `.ctx/library/components/ui-primitives/select.md`, `.ctx/library/components/ui-primitives/separator.md`, `.ctx/library/components/ui-primitives/sonner.md`, `.ctx/library/components/ui-primitives/switch.md`, `.ctx/library/components/ui-primitives/tabs.md`, `.ctx/library/components/ui-primitives/textarea.md`, `.ctx/library/components/ui-primitives/tooltip.md`
- `validation`: `.ctx/library/frontend/forms/multi-step.md`, `.ctx/library/frontend/forms/validation.md`

## Broken
- none
