<div align="center">

# Proba | Job Scam Checker

Paste a job link, text, or screenshot. Proba checks scam reports, employee reviews, and domain records, then shows what is verified and what is not.

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-149eca?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![Upstash](https://img.shields.io/badge/Upstash_Redis-00e9a3?style=flat-square&logo=upstash&logoColor=black)
![Gemini](https://img.shields.io/badge/Gemini_API-8e75b2?style=flat-square&logo=googlegemini&logoColor=white)

[![Live](https://img.shields.io/badge/Live-proba--site.vercel.app-22d3ee?style=for-the-badge&logo=vercel&logoColor=white)](https://proba-site.vercel.app/)

</div>

---

![Home page](docs/home.webp)

## What it is

A job verification tool that helps applicants assess whether a job opportunity is legitimate before applying, sharing personal information, or making payments. Submit a job link, description, or screenshot to receive a clear risk assessment backed by supporting evidence. Findings from the web include source links so users can independently verify them.

![Audit result](docs/result.webp)

## How it works

| Step | What happens |
| --- | --- |
| 1. Extract | An AI model reads the post and pulls out the company, role, recruiter email, website, job facts, and scam signs |
| 2. Check | Domain age, email match, web searches, and the company's own careers page run in parallel |
| 3. Judge | Fixed rules turn the evidence into a verdict. The AI labels sources and writes the summary |
| 4. Show | The verdict, findings, job details, and source citations appear with next steps |

## Verdicts

| Verdict | Meaning |
| --- | --- |
| **Likely legitimate** | The company is confirmed by its own site and review profiles, with no warning signs |
| **Suspicious** | Some warning signs were found, such as a mismatched email or a source reporting scams |
| **Likely scam** | Strong signs: a payment request, several scam signs together, a lookalike domain with other flags, or repeated scam reports |
| **Unverified** | Not enough evidence either way. This is not a scam verdict |

## Input modes

| Mode | Details |
| --- | --- |
| Job URL | Any job link. Tracking parameters are removed before reading |
| Paste Text | Full job description. Links copied with the text are captured too, addresses only |
| Screenshot | Up to 3 PNG, JPG, or WebP images, up to 10 MB each. Resized in the browser before upload |

Facebook and Instagram links are caught early, and the app asks for pasted text or a screenshot instead.

## Checks

| Check | What it looks at |
| --- | --- |
| Domain age | Registration date from RDAP. A domain under 90 days old is flagged |
| Email match | Free email providers, and an email domain that differs from the posted website |
| Lookalike domain | A domain that copies the company name and adds hiring words |
| Scam reports | Web search for scam and fake recruitment warnings about the company |
| Employee reviews | Reddit, Glassdoor, Indeed, and JobStreet |
| Company site | Whether a source comes from the company's own domain, and how old that domain is |
| Careers page | Whether the company's own site mentions the role |
| Post red flags | Upfront payment, sensitive personal info, chat-app-only contact, and guaranteed hire |
| Agency detection | Staffing and recruitment agencies, where the real employer may not be named |
| Job board rating | Employer rating and review count shown by the job site, kept only when found in the text |

## Features

- Progress streamed live as the audit runs, with a Cancel button and the Escape key
- Last result restored in the browser for 24 hours
- Redis cache for repeated inputs (24 hours, or 1 hour when no sources were found)
- Rate limits per visitor and per day to control API cost
- Fallback chain for blocked pages: Jina Reader, then Firecrawl, then paste text or screenshot
- AI fallback across Gemini and OpenRouter free models, with time limits and cooldowns for failing models
- Job details table, domain table, expandable source citations, and a next steps panel
- Tooltips on every status icon, and reduced motion respected

## Routes

| Route | What it does |
| --- | --- |
| `/` | Audit form, live progress, and the full result |
| `/api/audit` | POST endpoint that streams stage, detail, and result events as NDJSON |
| `/sitemap.xml` | Sitemap |
| `/robots.txt` | Crawler rules, with the API blocked |
| `/opengraph-image` | Generated share image for link previews |

## SEO

| Item | Details |
| --- | --- |
| Page meta | Title, description, keywords, and a canonical URL on the homepage |
| Social | Open Graph and Twitter card tags, with a generated 1200 x 630 share image |
| Structured data | JSON-LD `WebSite` and `WebApplication` on the homepage |
| Crawlers | `robots.txt` allows the site, blocks `/api/`, and links the sitemap; `sitemap.xml` lists the homepage |
| Noindex | The audit API, through an `X-Robots-Tag` header |
| Search Console | Optional verification tag, set with `GOOGLE_SITE_VERIFICATION` |
| Security headers | `nosniff`, `DENY` frame policy, `strict-origin-when-cross-origin` referrer policy, and camera, microphone, and geolocation disabled; the `X-Powered-By` header is removed |

Canonical, Open Graph, sitemap, and robots URLs are built from `SITE_URL`, then the Vercel production host, then `localhost`.

## Limits

| Limit | Value |
| --- | --- |
| Per visitor | 5 audits every 10 minutes |
| Whole site | 8 audits per day |
| Pasted text | 20 to 15,000 characters |
| Screenshots | 1 to 3 images |
| Audit time | 60 seconds on the server |

Cached results skip the limits. Limits turn on in production, or in development when `RATE_LIMIT_IN_DEV=true`.

The audit limits are low because every service runs on a free tier: AI models, web search, page reading, and Redis. Each audit uses credits and requests from all of them, so the daily cap keeps the site inside those quotas. Paid plans allow higher usage. To raise the limits, upgrade the plans and change `VISITOR_LIMIT` and `DAILY_LIMIT` in `src/lib/rateLimit.ts`.

## Privacy

Links, text, and screenshots are processed to run the audit and may be kept briefly by the services used. Results are cached for up to 24 hours. There are no accounts, and no personal profiles are stored. Private details should be removed before submitting.

## Built with

| Area | Tools |
| --- | --- |
| Framework | Next.js (App Router), React |
| Language | TypeScript |
| UI | Tailwind CSS, Headless UI |
| AI | Gemini API, OpenRouter free models, including vision for screenshots |
| Search | Tavily |
| Page reading | Jina Reader, Firecrawl |
| Domain records | RDAP, through the IANA bootstrap list |
| Cache and limits | Upstash Redis, Upstash Ratelimit |
| Hosting | Vercel |

## Getting started

Requirements: Node.js 20 or newer and npm.

```bash
git clone https://github.com/sirauru/proba.git
cd proba
npm install
```

Copy `.env.example` to `.env.local` and fill in the keys:

```bash
cp .env.example .env.local
```

Start the dev server:

```bash
npm run dev
```

Open http://localhost:3000.

## Environment variables

| Mark | Meaning |
| --- | --- |
| **Required** | The audit does not work without it |
| **Recommended** | The app runs, but a public deploy needs it |
| **Optional** | Adds a feature or a fallback |

| Name | Mark | Description |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | Required | Key from [openrouter.ai](https://openrouter.ai). Used for the free models and as the fallback |
| `TAVILY_API_KEY` | Required | Key from [tavily.com](https://tavily.com). Used for scam, review, and careers searches |
| `UPSTASH_REDIS_REST_URL` | Recommended | Upstash Redis URL. Without it, cache and rate limits are off |
| `UPSTASH_REDIS_REST_TOKEN` | Recommended | Upstash Redis token |
| `SITE_URL` | Recommended | Public site URL with `https://`. Used for canonical, Open Graph, sitemap, and robots |
| `GEMINI_API_KEY` | Optional | Key from Google AI Studio. Gemini models are tried before OpenRouter |
| `GEMINI_MODELS` | Optional | Comma-separated Gemini model names to try first |
| `FIRECRAWL_API_KEY` | Optional | Fallback reader for pages that Jina cannot read |
| `RATE_LIMIT_IN_DEV` | Optional | Set to `true` to test rate limits in development |
| `GOOGLE_SITE_VERIFICATION` | Optional | Token for Google Search Console |

On Vercel, add the same variables under Project Settings, Environment Variables, then redeploy.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |

`scripts/audit-helpers.ps1` holds PowerShell helpers for testing the audit API against a local server.

<details>
<summary><strong>Project structure</strong></summary>

```
scripts/
  audit-helpers.ps1       PowerShell helpers for local API tests
src/
  app/
    api/audit/            Streaming audit endpoint
    error.tsx             Error boundary
    not-found.tsx         404 page
    layout.tsx            Metadata, fonts, and JSON-LD
    page.tsx              Home page and audit state
    opengraph-image.tsx   Generated share image
    robots.ts             Crawler rules
    sitemap.ts            Sitemap
  components/
    audit/                Input tabs, progress view, and blocked notice
    hero/                 Intro text and steps
    layout/               Header and footer
    modals/               How it works dialog
    results/              Verdict, findings, tables, sources, and next steps
    seo/                  JSON-LD script
    ui/                   Tooltip
  lib/
    pipeline.ts           Audit stages in order
    openrouter.ts         AI model selection and fallback
    extractJob.ts         Job detail extraction and cleaning
    assessment.ts         Verdict rules and findings
    domainCheck.ts        Domain and email checks
    rdap.ts               Domain registration lookup
    evidence.ts           Web search for reports and reviews
    careers.ts            Company careers page check
    redFlags.ts           Scam sign checks
    jina.ts, firecrawl.ts Page readers
    cache.ts, redis.ts    Result cache
    rateLimit.ts          Visitor and daily limits
    site.ts               Site URL and structured data
  types/                  Shared TypeScript types
```

</details>