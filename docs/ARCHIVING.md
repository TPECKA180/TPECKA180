# Digital archiving

Each website update is a versioned Git commit, and a monthly/manual GitHub Actions workflow creates a downloadable release snapshot of the full static site. This gives the owner a rollback point without relying on the ChatGPT Site or an always-on computer.

The mirror's `sitemap.xml` lists all 270 generated pages and can be used for manual submissions to third-party web archives. No automated Wayback submission is enabled: this audit did not confirm a stable, documented, anonymous capture API with predictable handling for 270 URLs. Avoid repeated calls to undocumented endpoints. The Internet Archive remains an optional manual target via its [Save Page Now page](https://web.archive.org/save/https://tpecka180.github.io/TPECKA180/).

An archive capture is best-effort: an archive service may decline or incompletely render pages, and its result is separate from the GitHub Release backup.
