# Index

Read .ctx/START.md before new work. Load only the entries relevant to the task. Prefer text specs over opening images.

Tokens is a rough size estimate, not an exact count.

| Path | Type | Tags | Tokens | Description |
| --- | --- | --- | --- | --- |
| `.ctx/START.md` | protocol | planning | 345 | Read this first before any new project or feature. |
| `.ctx/GRAPH.md` | graph | graph, architecture | 4903 | Folder architecture and the links between entries. Refresh with connore graph. |
| `.ctx/library/backend/api/conventions.md` | api | http, json, errors | 216 | Request and error shape used by the Context101 route handlers. |
| `.ctx/library/backend/architecture/local-sqlite.md` | architecture | sqlite, next, engine | 216 | How Context101 splits the Next app and the local engine. |
| `.ctx/library/backend/authentication/session-and-engine.md` | authentication | auth, session, scrypt | 296 | Cookie session for the app, and a separate bearer token for the local engine. |
| `.ctx/library/backend/database/schema.md` | database | sqlite, schema | 285 | Tables created in Context101 src/lib/db.ts. |
| `.ctx/library/components/custom/ambient-background.md` | component | custom, background | 149 | Fixed grid, three drifting orbs, and a noise layer. |
| `.ctx/library/components/custom/corner-frame.md` | component | custom, button, outline | 165 | Outline link with four 10px corner brackets. |
| `.ctx/library/components/custom/cta-button.md` | component | custom, button | 115 | CornerButton preset that links to /signup. |
| `.ctx/library/components/custom/page-transition.md` | component | custom, motion | 121 | View Transition on route change. |
| `.ctx/library/components/custom/smooth-scroll.md` | component | custom, motion | 130 | Lenis smooth wheel scrolling locked to the GSAP ticker. |
| `.ctx/library/components/motion-effects/README.md` | component | motion, effects, license, install | 336 | Install commands for the animated effects used by the reference layouts. Source is not vendored. |
| `.ctx/library/components/ui-primitives/badge.md` | component | ui-primitive, badge | 109 | Small status label. |
| `.ctx/library/components/ui-primitives/button.md` | component | ui-primitive, button | 155 | Primary and secondary actions. |
| `.ctx/library/components/ui-primitives/card.md` | component | ui-primitive, card | 180 | Surface with header, content, and footer slots. |
| `.ctx/library/components/ui-primitives/checkbox.md` | component | ui-primitive, checkbox | 140 | Boolean check with a Lucide check icon. |
| `.ctx/library/components/ui-primitives/dialog.md` | component | ui-primitive, dialog | 181 | Modal dialog with overlay, content, and an optional close button. |
| `.ctx/library/components/ui-primitives/dropdown-menu.md` | component | ui-primitive, menu | 179 | Action menu with items, checkbox items, radio items, and submenus. |
| `.ctx/library/components/ui-primitives/input.md` | component | ui-primitive, input | 133 | Single-line text field. |
| `.ctx/library/components/ui-primitives/label.md` | component | ui-primitive, form | 101 | Text label for a field. |
| `.ctx/library/components/ui-primitives/progress.md` | component | ui-primitive, progress | 110 | Horizontal meter. |
| `.ctx/library/components/ui-primitives/README.md` | component | ui-primitive, radix-nova, setup | 256 | How the copied primitive files are meant to be used, and what was not in the source. |
| `.ctx/library/components/ui-primitives/scroll-area.md` | component | ui-primitive, scroll | 115 | Overflow region with a styled bar. |
| `.ctx/library/components/ui-primitives/select.md` | component | ui-primitive, select | 148 | Dropdown of one choice. |
| `.ctx/library/components/ui-primitives/separator.md` | component | ui-primitive, separator | 122 | Hairline divider. |
| `.ctx/library/components/ui-primitives/sonner.md` | component | ui-primitive, toast | 129 | Toast host wired to next-themes and Sonner. |
| `.ctx/library/components/ui-primitives/switch.md` | component | ui-primitive, switch | 120 | Boolean toggle. |
| `.ctx/library/components/ui-primitives/tabs.md` | component | ui-primitive, tabs | 167 | Horizontal or vertical tabs. |
| `.ctx/library/components/ui-primitives/textarea.md` | component | ui-primitive, form | 101 | Multi-line text field. |
| `.ctx/library/components/ui-primitives/tooltip.md` | component | ui-primitive, tooltip | 133 | Short hover label. |
| `.ctx/library/design/aesthetics/app-shell.md` | design-token | aesthetic, dashboard, app-shell, dark, sidebar | 365 | Load only after match.md selects a signed-in app rather than a marketing page. |
| `.ctx/library/design/aesthetics/code-neutral.md` | design-token | aesthetic, tokens, neutral, code, theme | 342 | Load only when the owner asks for the palette already in the codebase. |
| `.ctx/library/design/aesthetics/match.md` | workflow | style, color, aesthetic, intake, theme | 528 | Load before any visual decision. Ask first, then load only the matching profile. |
| `.ctx/library/design/aesthetics/ruled-outline.md` | design-token | aesthetic, dark, outline, ruled, marketing | 419 | Load only after match.md selects a dark page with outline buttons and hairline rules. |
| `.ctx/library/design/aesthetics/solid-accent.md` | design-token | aesthetic, dark, accent, marketing, landing | 461 | Load only after match.md selects a dark marketing page with one filled accent button. |
| `.ctx/library/design/animations/motion.md` | animation | motion, easing, duration, css | 375 | Durations and easings copied from Context101 globals.css. |
| `.ctx/library/design/project-style.md` | design-token | style, color, type, owner-choice, theme | 535 | The owner's visual decisions. Read before picking any colour, font or radius. |
| `.ctx/library/design/references/benefit-card-grid.md` | screenshot | cards, grid, benefits, landing, dark | 302 | Six equal cards in a 3×2 grid under a benefits headline. |
| `.ctx/library/design/references/cta-centered.md` | screenshot | cta, landing, centered, dark | 305 | Centered headline and one accent button above a repeat of the console mock. |
| `.ctx/library/design/references/cta-split-media.md` | screenshot | cta, landing, outline, ruled | 328 | Split closing band: headline and two outline buttons beside the hero image. |
| `.ctx/library/design/references/dashboard-overview.md` | screenshot | dashboard, app-shell, dark, sidebar | 407 | Dark app shell with a left nav, overview cards, and a repository graph. |
| `.ctx/library/design/references/faq-split-accordion.md` | screenshot | faq, accordion, landing, dark | 331 | FAQ split: headline on the left, six accordion rows on the right. |
| `.ctx/library/design/references/feature-split-checklist.md` | screenshot | features, tabs, checklist, landing, dark | 371 | Two-column feature: copy and checklist on the left, a nested UI mock on the right. |
| `.ctx/library/design/references/footer-four-column.md` | screenshot | footer, landing, ruled | 295 | Footer with a brand blurb and four link columns on a ruled grid. |
| `.ctx/library/design/references/footer-two-column.md` | screenshot | footer, landing, dark | 289 | Footer under the console: brand blurb, social icons, and two link columns. |
| `.ctx/library/design/references/hero-accent-curtain.md` | screenshot | hero, landing, accent, dark | 402 | Left-aligned hero, solid accent CTA, and a console mock over a full-height accent curtain. |
| `.ctx/library/design/references/hero-split-media.md` | screenshot | hero, landing, outline, ruled, dark | 401 | Split hero: copy and outline buttons on the left, a halftone image on the right. |
| `.ctx/library/design/references/logo-cloud-grid.md` | screenshot | logo-cloud, landing, social-proof, dark | 326 | Six partner marks in two rows on a near-black field, above a features heading. |
| `.ctx/library/design/references/logo-row-ruled.md` | screenshot | logo-cloud, landing, ruled, social-proof | 338 | A single ruled row of six logos, then the start of a features section. |
| `.ctx/library/design/references/pricing-three-card.md` | screenshot | pricing, cards, landing, dark | 389 | Three pricing cards with a monthly/yearly switch and one filled CTA. |
| `.ctx/library/design/references/steps-ruled-grid.md` | screenshot | steps, grid, ruled, landing | 326 | Three numbered steps in a ruled grid, with a terminal image in the last cell. |
| `.ctx/library/design/rules.md` | rule | always, never, contrast, motion, type | 488 | Visual rules that hold for any palette. They do not choose the palette. |
| `.ctx/library/design/token-structure.md` | design-token | tokens, naming, structure, dtcg | 536 | Load when naming tokens or defining a token file, not for this project's values. |
| `.ctx/library/design/tokens.md` | design-token | color, type, spacing, radius, shadow, motion | 543 | Context101 code tokens plus colors measured from the reference layouts. Conflicts are listed, not merged. |
| `.ctx/library/frontend/accessibility/focus-and-dialogs.md` | guide | accessibility, focus, dialog, menu, keyboard | 505 | Load when building a modal, drawer, menu or anything that moves focus. |
| `.ctx/library/frontend/accessibility/semantics-and-keyboard.md` | rule | accessibility, semantics, keyboard, aria, forms | 474 | Load when writing markup, a control, or an accessible form field. |
| `.ctx/library/frontend/accessibility/wcag-targets.md` | rule | accessibility, wcag, contrast, target-size | 463 | Load when checking contrast, hit areas or zoom against a conformance level. |
| `.ctx/library/frontend/architecture/agent-context-files.md` | guide | architecture, agents, context, conventions | 402 | Load when deciding where project instructions for an agent should live. |
| `.ctx/library/frontend/architecture/app-foundations.md` | guide | architecture, build, vite, rendering, ssr | 555 | Load when starting an app or choosing between SPA, SSR, SSG and RSC. |
| `.ctx/library/frontend/architecture/error-handling.md` | guide | errors, boundaries, api, tracking | 535 | Load when handling a failed request, adding a boundary, or reporting a crash. |
| `.ctx/library/frontend/architecture/feature-modules.md` | guide | architecture, features, modules, react | 428 | Load when adding a feature or deciding what belongs inside one. |
| `.ctx/library/frontend/architecture/import-boundaries.md` | rule | architecture, imports, eslint, boundaries | 419 | Load when wiring imports between app, features and shared code. |
| `.ctx/library/frontend/architecture/naming.md` | rule | naming, conventions, imports, files | 486 | Load before creating a file, naming a symbol, or writing an import path. |
| `.ctx/library/frontend/architecture/project-structure.md` | guide | architecture, structure, folders, react | 438 | Load before creating folders or deciding where a new file belongs. |
| `.ctx/library/frontend/architecture/routing.md` | guide | routing, routes, navigation, lazy, guards | 560 | Load when adding a route, a nested layout, or a protected area. |
| `.ctx/library/frontend/architecture/security.md` | rule | security, auth, authorization, xss, tokens | 526 | Load when handling tokens, user identity, permissions, or user-supplied content. |
| `.ctx/library/frontend/architecture/typescript.md` | rule | typescript, types, props, safety | 515 | Load when typing props, API payloads, or a shared utility. |
| `.ctx/library/frontend/components/composition.md` | rule | components, composition, props, children | 485 | Load before building a component or adding another prop to one. |
| `.ctx/library/frontend/components/data-display.md` | guide | lists, tables, pagination, data-display | 569 | Load when rendering a collection, a table, or a paged result. |
| `.ctx/library/frontend/components/library-choice.md` | guide | components, headless, copy-in, libraries, styling | 529 | Load before installing a component library or writing a custom component. |
| `.ctx/library/frontend/components/variants.md` | guide | components, variants, props, typescript, cva | 496 | Load when giving a component sizes, styles or a typed prop interface. |
| `.ctx/library/frontend/forms/form-architecture.md` | guide | forms, inputs, react, controlled | 492 | Load before building a form or adding a field component. |
| `.ctx/library/frontend/forms/multi-step.md` | guide | forms, wizard, steps, validation | 423 | Load when a form spans more than one screen or step. |
| `.ctx/library/frontend/forms/validation.md` | guide | forms, validation, schema, errors | 466 | Load when validating input or showing field and server errors. |
| `.ctx/library/frontend/layout/responsive.md` | guide | layout, responsive, grid, container, breakpoints | 480 | Load when building a page layout, grid or container. |
| `.ctx/library/frontend/page-blueprints/app-shell.md` | blueprint | dashboard, app-shell, sidebar | 190 | Signed-in overview layout from the dashboard reference. |
| `.ctx/library/frontend/page-blueprints/faq-footer.md` | blueprint | faq, footer | 198 | Closing sections for the solid-accent and ruled reference sets. |
| `.ctx/library/frontend/page-blueprints/feature-grid.md` | blueprint | features, cards, grid, steps | 179 | Benefit cards, the feature split, and the ruled step grid. |
| `.ctx/library/frontend/page-blueprints/pricing.md` | blueprint | pricing, cards, landing | 157 | Three-column pricing row from the solid-accent reference set. |
| `.ctx/library/frontend/page-blueprints/saas-hero.md` | blueprint | hero, landing, accent, outline | 203 | How to build the two hero layouts in the reference set. |
| `.ctx/library/frontend/patterns/dark-marketing.md` | pattern | landing, color, type | 204 | Section order for the two dark landing profiles. Load only after match.md picks one. |
| `.ctx/library/frontend/patterns/status-pill.md` | pattern | badge, status | 168 | Small status labels as they appear in the reference layouts. |
| `.ctx/library/frontend/performance/code-splitting.md` | guide | performance, code-splitting, lazy, bundle, routes | 440 | Load when deciding what to lazy-load or why the bundle is large. |
| `.ctx/library/frontend/performance/images-and-vitals.md` | guide | performance, images, web-vitals, lcp, loading | 451 | Load when adding images or checking a page against performance metrics. |
| `.ctx/library/frontend/performance/rendering.md` | rule | performance, rendering, state, react, context | 491 | Load when a view re-renders too often or feels slow to type in. |
| `.ctx/library/frontend/README.md` | doc | index, load-order, frontend, architecture | 520 | Load first on any frontend task. Mechanics apply immediately; colour waits for the owner. |
| `.ctx/library/frontend/rendering/server-and-client.md` | guide | nextjs, server-components, use-client, rendering | 513 | Load when choosing where a Next.js App Router component runs. |
| `.ctx/library/frontend/SOURCES.md` | doc | licensing, sources, attribution, frontend | 640 | Load before adding or editing a frontend entry, to record its source. |
| `.ctx/library/frontend/state/api-layer.md` | guide | api, data-fetching, types, architecture | 455 | Load before writing a fetch call or adding a request to a feature. |
| `.ctx/library/frontend/state/async-ui-states.md` | rule | state, loading, errors, empty, ux | 436 | Load when rendering anything that depends on a request. |
| `.ctx/library/frontend/state/client-store.md` | guide | state, store, selectors, client-state | 485 | Load when a dedicated client store holds application state. |
| `.ctx/library/frontend/state/server-cache.md` | guide | server-state, caching, mutations, tanstack-query | 503 | Load when fetching, caching, mutating or invalidating server data. |
| `.ctx/library/frontend/state/state-categories.md` | rule | state, react, architecture, server-state | 433 | Load before adding state, to pick the right kind and the right place. |
| `.ctx/library/frontend/testing/component-tests.md` | rule | testing, components, queries, accessibility | 538 | Load when writing a test that renders a component. |
| `.ctx/library/frontend/testing/strategy.md` | guide | testing, integration, e2e, tooling | 531 | Load before writing tests, to pick the right kind for what you are checking. |
| `.ctx/library/inbox/README.md` | process | inbox | 104 | Drop raw screenshots, components, and notes here, then ask an agent to process the inbox. |
| `.ctx/library/MAP.md` | doc | library, map | 248 | Folder map of the context database. Curated files arrive with connore init. |
| `.ctx/library/workflows/authentication.md` | workflow | auth, login, signup | 217 | Signup, login, and logout as the Context101 routes implement them. |
| `.ctx/library/workflows/crud.md` | workflow | crud, projects, sqlite | 276 | Create and list projects using the SQLite shape in this pack. |
| `.ctx/library/workflows/dashboard.md` | workflow | dashboard, sessions, mcp | 225 | What a workspace overview should read, separate from the dashboard reference visual. |
| `.ctx/PROCESS.md` | process | inbox, index | 435 | Steps an agent follows when asked to process .ctx/inbox. |
| `.ctx/prompts/add.md` | protocol | prompt, add | 143 | Run connore add when the user drops a reference file that should enter mine. |
| `.ctx/prompts/catalog.md` | protocol | prompt, catalog | 141 | Run connore catalog when counting references the user captured. |
| `.ctx/prompts/doctor.md` | protocol | prompt, doctor | 143 | Run connore doctor when setup fails or before trusting a fresh clone. |
| `.ctx/prompts/edit.md` | protocol | prompt, edit | 138 | Run connore edit when a user-owned entry in mine needs a change. |
| `.ctx/prompts/graph.md` | protocol | prompt, graph | 144 | Run connore graph when a reference looks broken or an entry seems unused. |
| `.ctx/prompts/handoff.md` | protocol | prompt, handoff | 142 | Run connore handoff when the session is ending or work is pausing. |
| `.ctx/prompts/hook.md` | protocol | prompt, hook | 142 | Run connore hook only from the session start hook, not by hand mid-task. |
| `.ctx/prompts/index.md` | protocol | prompt, index | 143 | Run connore index after entries change and the table looks out of date. |
| `.ctx/prompts/init.md` | protocol | prompt, init | 135 | Run connore init only when the project has no .ctx folder. |
| `.ctx/prompts/install.md` | protocol | prompt, install | 195 | Run connore install when the project has no .ctx folder. It writes the folder system, the knowledge graph, the skill notes, and these command prompts. |
| `.ctx/prompts/learn.md` | protocol | prompt, learn | 137 | Run connore learn when the same failure has shown up again. |
| `.ctx/prompts/lint.md` | protocol | prompt, lint | 131 | Run connore lint before calling an entry finished. |
| `.ctx/prompts/list.md` | protocol | prompt, list | 143 | Run connore list when you need the catalog and search would be too narrow. |
| `.ctx/prompts/log.md` | protocol | prompt, log | 143 | Run connore log when a decision, fix, or failure should survive the session. |
| `.ctx/prompts/memory.md` | protocol | prompt, memory | 147 | Run connore memory when a note belongs to the project memory, not the journal. |
| `.ctx/prompts/packs.md` | protocol | prompt, packs | 136 | Run connore packs when choosing which library to install. |
| `.ctx/prompts/plan.md` | protocol | prompt, plan | 136 | Run connore plan before writing code on a multi-step build. |
| `.ctx/prompts/remove.md` | protocol | prompt, remove | 148 | Run connore remove when the user wants a mine entry gone. Never remove library. |
| `.ctx/prompts/review.md` | protocol | prompt, review | 135 | Run connore review when a proposed lesson is waiting. |
| `.ctx/prompts/routes.md` | protocol | prompt, routes | 147 | Run connore routes after update or add so the task table matches the library. |
| `.ctx/prompts/search.md` | protocol | prompt, search | 146 | Run connore search before opening the library. Use --related for neighbors. |
| `.ctx/prompts/stats.md` | protocol | prompt, stats | 136 | Run connore stats when asked how often the layer is used. |
| `.ctx/prompts/undo.md` | protocol | prompt, undo | 141 | Run connore undo when the last connore command wrote the wrong files. |
| `.ctx/prompts/update.md` | protocol | prompt, update | 148 | Run connore update when library entries are stale and mine must stay untouched. |
| `.ctx/skills/backend.md` | protocol | skill, backend | 159 | An ordinary entry for API, data, auth, and architecture work. |
| `.ctx/skills/deslop.md` | protocol | skill, deslop | 309 | Refuse unasked AI defaults such as purple accents, gradient fills, and stock phrasing. |
| `.ctx/skills/frontend.md` | protocol | skill, frontend | 216 | An ordinary entry for UI, layout, color, and component work. |
| `.ctx/skills/growth.md` | protocol | skill, growth | 165 | An ordinary entry for page copy, metadata, and search-facing content. |
| `.ctx/skills/integrations.md` | protocol | skill, integrations | 167 | An ordinary entry for email, payments, webhooks, storage, and other third-party calls. |
| `.ctx/skills/references.md` | protocol | skill, references | 308 | Name-only map from Claude plugin skills to the local skill to read first. |
| `.ctx/skills/security.md` | protocol | skill, security | 169 | An ordinary entry for auth, secrets, uploads, and release checks. |
| `.ctx/skills/workflow.md` | protocol | skill, workflow | 184 | An ordinary entry for planning, handoff, and checking the context folder. |
