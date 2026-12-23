# The Hot Beer Garden

Source code of [thehot.vn](https://thehot.vn), the official website of The Hot Beer Garden, a beer garden at 28 Sương Nguyệt Ánh, Đà Lạt. Guests use it to read the menu, see upcoming events and request a table, in Vietnamese or English.

The site is live. Every commit on `main` is deployed to production.

## Features

- Menu as a flip book and as a price list.
- Three-step booking form that emails the restaurant, which calls the guest to confirm.
- Events page with a monthly archive, updated daily from the restaurant's Instagram posts.
- Blog, FAQ and beer garden pages, with sitemap and structured data for search engines.

## Tech stack

| Part | Technology |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Languages | next-intl, Vietnamese by default, English under `/en` |
| Booking | Zod, Nodemailer, React Email |
| Tests | Vitest, ESLint, image smoke test |
| Delivery | Docker, Jenkins, Harbor, a VPS behind Cloudflare |

There is no database. Content lives in this repository, and events are JSON files and posters mounted on the server.

## Quick start

Requires Node.js 24 (see [`.nvmrc`](.nvmrc)).

```bash
git clone https://github.com/qkenn04/thehot.git
cd thehot
npm ci
npm run dev
```

Open http://localhost:3000. No environment variables are needed to browse the site. Sending booking emails needs SMTP settings: see [configuration](docs/dev/configuration.md).

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm test` | Run the unit tests |
| `npm run check` | Lint, check types and the sitemap, then build |
| `python3 scripts/check-links.py .` | Check links in the Markdown files |

## Pages

English pages use the same paths under `/en`, for example `/en/menu`. Blog posts have their own slug in each language.

| Path | Content |
| --- | --- |
| `/` | Home |
| `/menu` | Menu flip book |
| `/menu/list` | Menu price list |
| `/events`, `/events/<month>` | Upcoming and past events |
| `/reservation` | Booking form |
| `/beer-garden` | The space and what to expect |
| `/about` | About the restaurant |
| `/blog`, `/blog/<slug>` | Articles |
| `/faq` | Frequently asked questions |
| `/terms`, `/privacy` | Legal pages |

## Project structure

```text
src/app/          routes, API handlers, sitemap and robots
src/components/   pages, shared UI and restaurant data
src/content/      blog posts
src/lib/          booking, events and analytics
src/seo/          titles, descriptions and structured data
messages/         interface text in Vietnamese and English
public/           photos, videos and fonts
scripts/          Instagram events worker and maintenance scripts
ci/               scripts run by Jenkins
docs/             project documentation
```

The [project map](AGENTS.md#project-map) lists which file to edit for each page.

## How it runs

```mermaid
flowchart LR
  main["GitHub main"] -->|"polled every 5 minutes"| jenkins["Jenkins: check, build, smoke test"]
  jenkins -->|"image"| harbor["Harbor"]
  harbor -->|"deploy, with automatic rollback"| web["Next.js on the VPS"]
  instagram["Instagram"] -->|"daily events worker"| web
  guest["Guest"] --> cloudflare["Cloudflare"] --> web
  web -->|"booking email"| restaurant["Restaurant"]
```

A merged change is usually live within 10 minutes. There is no staging environment, so run the checks before merging.

## Documentation

The documentation is in Vietnamese and starts at [docs/README.md](docs/README.md).

| Topic | Document |
| --- | --- |
| What the site does | [Product spec](docs/product/spec.md) |
| How it is built | [Architecture](docs/architecture/ARCHITECTURE.md), [front end](docs/dev/frontend.md), [decisions](docs/adr/README.md) |
| Settings and tests | [Configuration](docs/dev/configuration.md), [testing](docs/dev/testing.md) |
| Operations | [Deployment and rollback](docs/ops/deployment.md), [events sync](docs/ops/events-sync.md), [runbooks](docs/ops/runbooks/README.md) |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Coding agents start with [AGENTS.md](AGENTS.md). Report security issues as described in [SECURITY.md](SECURITY.md).

This repository is public. Do not commit secrets, server addresses or server paths.

## License

[MIT](LICENSE). Some media files belong to third parties: see [CONTRIBUTING.md](CONTRIBUTING.md#rules-for-this-repository).
