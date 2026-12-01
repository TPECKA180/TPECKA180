# Mirror feature coverage

| Existing feature | GitHub Pages mirror | Verification |
| --- | --- | --- |
| Ten localized home pages | Static HTML for en, ru, es, de, fr, pt-BR, zh-CN, ja, ko and it | Build and route checks |
| Existing 7 curated article summaries | Ten localized detail routes per curated item | Sitemap and local link validation |
| Imported DEV/Hashnode publications | Static cards with title, first description text and available source buttons; maximum 200 after both sources succeed | Feed fixture and synchronization run |
| Site search, article filters, sorting, theme, mobile navigation | Existing browser JavaScript and CSS retained | Source/output checks; public smoke test |
| Activity, knowledge, lab, media, ecosystem, releases, Dzen memory | Existing localized route set retained | 270-page count and sitemap validation |
| RSS and JSON catalog | Regenerated at build time | Feed parse and availability checks |
| Project stars/releases | GitHub public API updater; last successful data remains if API fails | Fixture and scheduled workflow |
| Dzen links | Existing author-provided links and summaries retained; automatic discovery not enabled because no supported public author-feed/API was confirmed | Manual link presence and limitation documented |
| Sitemap/canonical/hreflang/schema | Static metadata emitted during generation | HTML validator |
| Server-side refresh-on-traffic from ChatGPT hosting | Replaced by GitHub Actions rebuild every 30 minutes; no always-on server | Workflow configuration |
| Existing ChatGPT Site verification tags | Kept only on ChatGPT Site; mirror requires new domain-specific values | Deliberately absent unless configured |

The imported publication catalogue remains a compact link index by the owner's earlier instruction; it does not generate a separate detail page for each imported story. RSS payloads contain the original source link and opening description.
