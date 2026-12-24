<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project docs

This repo is the live site of The Hot Beer Garden (https://thehot.vn). Start at [docs/README.md](docs/README.md) (Vietnamese) before changing code or content: product spec, architecture, content data model, ADRs, testing and deployment. Update the matching docs in the same PR (Definition of Done in `docs/README.md`), write new ADRs as "Đề xuất" (proposed) only, and run `python3 scripts/check-links.py .`. Branching, commits, pull requests and repo-specific rules (sitemap, business facts, media, secrets) are in [CONTRIBUTING.md](CONTRIBUTING.md). The repo is public: never add server addresses, internal ports, server paths or secret names; those live in `qkenn04/infra-qkenn`.

# Project map

Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4, next-intl. Vietnamese URLs have no prefix, English URLs start with `/en` (`src/proxy.ts`, `src/i18n/routing.ts`). Layers and import rules: [docs/dev/frontend.md](docs/dev/frontend.md).

## Page map

Short forms: `A/` = `src/app/[locale]/`, `N/` = `src/components/sites/nokto/`, `H/` = `src/components/sites/the-hot/`. "en.json", "vi.json" = `messages/`.

| Route or part | Route file | Main component | CSS | Content and message keys |
|---|---|---|---|---|
| `/` | `A/page.tsx` | `N/home/HeroIntro.tsx`, `H/HeroVideo.tsx`, `H/home/` | `N/home/HeroIntro.module.css`, `H/home/HomeContent.module.css` | `H/home/content.ts`, `H/home/reviews.ts`, `H/videos.ts`; `home`, `gallery` |
| `/menu` | `A/menu/page.tsx` | `H/MenuBook.tsx` | `H/MenuBook.module.css` | `N/menu/data.ts`, `H/menuPages.ts`; `menu` |
| `/menu/list` | `A/menu/list/page.tsx` | `N/menu/MenuList.tsx` | Tailwind | `N/menu/data.ts`; `menu` |
| `/beer-garden` | `A/beer-garden/page.tsx` | `H/landing/LandingContent.tsx` | `H/landing/LandingGallery.module.css` | `H/landing/content.ts`; `landing` |
| `/about` | `A/about/page.tsx` | `N/about/About*.tsx` | `N/about/About.module.css` | `N/about/content.ts`; `about` |
| `/reservation` | `A/reservation/page.tsx` | `N/reservation/ReservationForm.tsx`, `ReservationHero.tsx` | `N/reservation/ReservationHero.module.css` | `N/reservation/content.ts`; `reservation` |
| `/faq` | `A/faq/page.tsx` | `A/faq/FaqPage.tsx` | Tailwind | `faq` in both en.json and vi.json |
| `/terms`, `/privacy` | `A/terms/page.tsx`, `A/privacy/page.tsx` | `N/legal/LegalPage.tsx` | Tailwind | `N/legal/content.ts`; `terms`, `privacy`, `legal` |
| `/blog` | `A/blog/page.tsx` | `H/blog/BlogCards.tsx` | Tailwind | `src/content/blog/index.json`; `blog` |
| `/blog/<slug>` | `A/blog/<slug>/page.tsx`, one folder per post | `H/blog/BlogPost.tsx` | `H/blog/PostBody.module.css` | `src/content/blog/<slug>.md`, `src/content/blog/index.json`; `blog` |
| `/events` | `A/events/page.tsx` | `H/events/EventsIndexView.tsx` | `H/events/EventsArchive.module.css` | `src/lib/events/`; `eventsArchive`, `home.events` |
| `/events/<month>` | `A/events/[month]/page.tsx` | `H/events/EventsMonthView.tsx` | `H/events/EventsArchive.module.css` | `src/lib/events/`; `eventsArchive`, `home.events` |
| 404 | `A/not-found.tsx`, `src/app/global-not-found.tsx` | same files | `A/not-found.module.css` | `notFound`, `error` |
| Error screen | `A/error.tsx` | same file | Tailwind | `error` |
| API: booking | `src/app/api/reservation/route.ts` | `src/lib/booking/` | none | `src/lib/booking/schema.ts` |
| API: event posters | `src/app/api/event-image/[name]/route.ts`, `src/app/api/event-image/[name]/[month]/[poster]/route.ts` | `src/lib/events/` | none | none |
| Sitemap, robots | `src/app/sitemap.ts`, `src/app/sitemap-events.xml/route.ts`, `src/app/robots.txt/route.ts` | `src/seo/` | none | `seo/sitemap-pages.json` |
| Header and menu | `A/layout.tsx` | `N/chrome/PersistentChrome.tsx` | Tailwind | `N/site.ts`; `nav`, `common` |
| Footer | each page or its component | `N/chrome/SiteFooter.tsx` | Tailwind | `N/site.ts`; `nav`, `common` |
| Floating booking button (hidden on `/reservation`) | `A/layout.tsx` | `H/FloatingContact.tsx` | `H/FloatingContact.module.css` | `N/site.ts`; `common`, `nav` |
| Splash screen | `A/layout.tsx` | `N/chrome/Preloader.tsx` | `N/chrome/Preloader.module.css` | `N/chrome/splashLogo.ts` |

## Shared building blocks

| Need to change | Edit |
|---|---|
| Name, address, phone, hours, social links, nav items | `src/components/sites/nokto/site.ts` |
| `Section`, `Heading`, `Text`, `Stack`, `SplitColumn`, `ButtonLink`, `buttonClass`, `cx` | `src/components/sites/nokto/ui.tsx` |
| Shared animation values | `src/components/sites/nokto/motion.ts` |
| Color, type and spacing tokens, `split-column`, `split-panel` | `src/app/globals.css` (fonts: `src/app/fonts.css`) |
| Locales, links, message loading | `src/i18n/`, `src/proxy.ts`, `messages/` |
| Titles and descriptions, structured data | `src/seo/page-meta.ts`, `src/seo/structured-data.ts` |
| Analytics events | `src/lib/analytics.ts` |

## Pitfalls

- On About, Reservation, Terms, Privacy, Beer garden and the home content modules, Vietnamese copy is written in the TypeScript module and English comes from `messages/en.json`. Editing the same key in `messages/vi.json` may change nothing: check which one the component reads.
- In `src/components/sites/`, join classes with `cx`, not `cn`: `cn` drops custom type classes such as `text-h1`.
- Data needed by server code (metadata, sitemap) must not live in a `"use client"` file.
- A changed file in `public/` needs a new name, because of caching.
- A new page also needs `seo/sitemap-pages.json`, `src/seo/page-meta.ts` and `ci/smoke-test.sh`.
- `POST /api/reservation` sends real email when SMTP is configured. Block POST requests in automated browser checks.
- When running a production build locally, set `HOSTNAME=localhost`; `127.0.0.1` causes a redirect loop.
- The splash plays on the first full page load in a 24-hour period across the site. Clear its localStorage entry to test that first visit. Wait 6 seconds for the splash when taking a screenshot of that visit.

## Commands

| Task | Command |
|---|---|
| Install | `npm ci` (Node.js 24, see `.nvmrc`) |
| Dev server | `npm run dev` (another port: `npm run dev -- -p <port>`) |
| Types, lint, tests | `npm run typecheck`, `npm run lint`, `npm test` |
| Full check before a PR | `npm run check` (links, lint, typecheck, sitemap check, build; tests are not included) |
| Sitemap dates | `bash ci/sitemap-lastmod.sh` |
| Smoke test an image | `ci/smoke-test.sh <image> [site-url] [umami-website-id]` |

Run `ci/sitemap-lastmod.sh` before building the image you smoke test (it needs `git`, `jq` and full history, and only counts committed changes). Build arguments: [docs/dev/testing.md](docs/dev/testing.md#2-lệnh).

## Code style

Follow [docs/dev/frontend.md](docs/dev/frontend.md) sections 3 and 4.
