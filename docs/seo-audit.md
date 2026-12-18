# SEO audit, 2026-12-18

Tool: [Claude SEO](https://github.com/AgriciDaniel/claude-seo) v3.0.0, MIT. It ran for this audit only, from a temporary folder outside the repo. No Google, Bing or DataForSEO account was connected, so there is no field data, Search Console data or backlink data.

Targets:

- The static build of `main` at `dc3f900` (`npm run build`, `out/` served on `127.0.0.1`).
- The live site, https://koushik.io, read-only (GET requests only).

The two targets gave the same results. The only differences were the host name in canonical checks on the local build, which is expected.

## What ran

| Script | Pages | What it checks |
|---|---|---|
| `crawl_site.py` | `/`, followed links | Titles, descriptions, H1, canonical, word count per page |
| `sitemap_discovery.py --expand` | `/sitemap.xml` | Sitemap reachable, valid, URLs on the right host |
| `page_checks.py` | `/`, `/resume/`, `/theme/orb/` | 47 deterministic on-page checks |
| `parse_html.py` | `/`, `/resume/`, `/theme/orb/` | Headings, links, images, JSON-LD validity, hidden text |
| `content_quality.py` | `/resume/` | Filler, repetition, information density |
| `agentic_check.py --ua-matrix` | `/` | Robots groups for AI crawlers, llms.txt, server-rendered content, AI user agent responses |
| `agent_ux_check.py` | `/` | Semantic controls and accessibility tree |
| `lighthouse_agentic.py` | `/` | Lighthouse 13.8 agentic browsing audits |
| `preload_check.py` | `/` | Speculation rules, bfcache, LCP hints |
| `transport_check.py` | `/` | TLS, security headers, http to https and www redirects |

## What passed

- Every indexed page has one title, one H1, its own description and a self canonical.
- `robots.txt` is reachable and has deliberate groups for search and training crawlers.
- `/sitemap.xml` is valid and lists `/` and `/resume/`, both on `koushik.io`.
- JSON-LD `Person` block is valid on every page.
- A wrong address returns status 404 with the "Page not found" page.
- AI crawler user agents get the same 200 response as a browser.
- Agent UX score 100: 6 real buttons, 18 real links, no unnamed controls.
- Lighthouse cumulative layout shift 0.003.
- `/resume/` content quality 89, with no filler or stock phrasing.
- TLS 1.3 certificate from Let's Encrypt covers `koushik.io` and `www.koushik.io`, valid to 2027-01-22. `www` redirects to the apex.

## Findings

| # | Finding | Severity | Where | Status |
|---|---|---|---|---|
| 1 | `llms.txt` has no Markdown links, so the Lighthouse `llms-txt` audit fails (agentic browsing 2 of 3) | P1 | `public/llms.txt` | Fixed. The Links section uses `[name](url)` links. On 2026-12-22, Lighthouse 13.9.1 passed the audit on the local build (agentic browsing 3 of 3) |
| 2 | `/resume/` meta description is 161 characters, over the 160 that results show | Medium | `app/resume/page.tsx` | Fixed. It is now 158 characters |
| 3 | Theme routes send `og:url` as `/theme/<slug>/` but canonical as `/`, so shares and search name different URLs | Low | `lib/meta.ts` | Fixed. `og:url` uses the canonical |
| 4 | Theme route titles are 28 to 31 characters, so Orb and Lab fall under the 30-character floor | Medium | `app/theme/[name]/page.tsx` | Fixed. Titles now read "Koushik Kotamraju, security engineer, Orb theme" (47 to 50 characters) |
| 5 | `Person.url` is `https://koushik.io` while the canonical is `https://koushik.io/` | Info | `app/layout.tsx` | Fixed. Both use the trailing slash |
| 6 | `http://koushik.io/` does not redirect to `https://` | High | GitHub Pages setting | Skipped. "Enforce HTTPS" is off in the repository's Pages settings (`https_enforced: false`). The owner turns it on in Settings, Pages. No file in the repo controls it |
| 7 | No `Strict-Transport-Security` header | Medium | GitHub Pages | Skipped. GitHub Pages sends no custom headers. It sends HSTS only after finding 6 is fixed |
| 8 | No `Content-Security-Policy`, `X-Content-Type-Options`, frame restriction, `Referrer-Policy` or `Permissions-Policy` header | Low and Info | GitHub Pages | Skipped. GitHub Pages cannot set response headers. A CSP meta tag would need `unsafe-inline` for Next's inline scripts, and `frame-ancestors` does not work from a meta tag. The browser default referrer policy already applies |
| 9 | Home and theme pages carry 5 words of text without JavaScript, and `page_checks.py` reports thin content | P0 (agentic), Medium | `components/Hero.tsx` | Skipped. The theme is chosen in the browser from `localStorage`, so each theme renders on the client. A `<noscript>` block already carries 205 words, the H1 and a link to `/resume/`. The tools strip `<noscript>` before counting. Google renders JavaScript. Server rendering the themes is a theme change, and PR 19 and PR 20 are open on those files. `/resume/` is fully static, with 1,287 words |
| 10 | Theme routes set a canonical to `/` | High | `app/theme/[name]/page.tsx` | Skipped. This is on purpose: a theme route is the home page in another theme, and the canonical keeps the two from splitting ranking. The sitemap leaves theme routes out for the same reason |
| 11 | No speculation rules, and the LCP image has no `fetchpriority="high"` (preload score 50) | Low | `components/layouts/` | Skipped. The site has one internal link, so prefetch rules gain little. The LCP element is inside each theme, and those files are out of scope while PR 19 and PR 20 are open |
| 12 | No `/index.md` and no `llms-full.txt` | Info | `public/` | Skipped. Both are optional. `llms.txt` and `/resume/` already give agents a full text version |
| 13 | No `.well-known` agent catalogs, no WebMCP tools | Info, not applicable | none | Skipped. The site has no API, agent or tool to list |
| 14 | Sitemap entries have no `lastmod` | Info | `app/sitemap.ts` | Skipped. The tool raised no finding. A build date would not be a true content change date, and Google ignores a `lastmod` it cannot trust |
| 15 | The 10 retired theme pages have no canonical. Found on 2026-12-22 in the built HTML | Info | `app/theme/[name]/page.tsx` | Skipped. Each page is `noindex` and redirects to `/` at once, so it has no ranking to consolidate. A canonical beside `noindex` would send search engines two different signals |

## Not checked

- Core Web Vitals field data, Search Console indexing and backlinks. Each needs an account or API key, which this audit did not use.
- Keyword research and competitor pages. The tool's keyword step sends site words to third-party suggestion services, so it did not run.
- Lighthouse on the local build during the 2026-12-18 audit. Lighthouse got status 403 from the local server, so the first results come from the live site only. The 2026-12-22 rerun reached the local build and covered the agentic browsing audits only.
