---
title: Resource catalog
type: doc
tags: [catalog]
source: library
description: Curated source map. Capture notes locally. Do not vendor galleries or whole repos.
---

# Resource catalog

These notes stay in the package. Init does not copy them into a project, and the index skips `.ctx/library/catalog/` if it is already there.

Save captures under `.ctx/mine/catalog/<group>/`. Keep a `.md` twin beside every screenshot or snippet. Run `connore catalog` to see the starter counts.

```
.ctx/mine/catalog/
  screenshots/   pages/   tokens/   rules/
  components/    motion/  custom/
  golden/        blueprints/   patterns/
  architecture/  schemas/ api/  auth/
  docs/          coding-rules/ skills/
```

Do not copy Mobbin, Dribbble, Awwwards, SaaSFrame, Land-book, or Tailwind Plus assets into a pack. Link them. For a permissive repo, write your own short note and keep its license and attribution on the next line.
