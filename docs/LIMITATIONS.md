# Known boundaries

- GitHub Pages serves static files. Scheduled GitHub Actions perform refreshes; there is no always-on process and the author's computer need not run.
- GitHub scheduled workflows are best-effort and can start later than their cron minute, particularly during load. The 30-minute trigger is a target cadence, not a hard real-time promise.
- Hashnode is read via its public RSS feed. RSS coverage/pagination is determined by Hashnode; older items not exposed by the feed cannot be recovered automatically from that source.
- Dzen is not included in automatic synchronization: the existing author-supplied Dzen links remain in the site, but this audit did not confirm a supported public read API or author-feed endpoint for importing those posts. The mirror avoids reverse-engineered private endpoints and page scraping.
- The free sync uses public endpoints without authenticated access. If a source is unavailable, the last published JSON remains; the workflow reports the failed source and does not erase stored rows.
- Automatic translations are not added. Cards retain the title and opening description supplied by the source, while the surrounding site UI is localized.
- Project-site paths are prefixed with `/TPECKA180/`. The account-root URL needs the separate `TPECKA180.github.io` repository.
- GitHub Pages project sites cannot control `https://tpecka180.github.io/robots.txt` from this repository.
- No fresh Google/Yandex verification identifiers were provided for the new URL, so those tags are omitted from this mirror until configured.
