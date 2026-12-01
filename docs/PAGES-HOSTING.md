# GitHub Pages mirror

The public profile repository is `TPECKA180/TPECKA180`. Its existing `README.md` is preserved. The independent static website is published from the `dist/` build artifact using GitHub Actions, at:

`https://tpecka180.github.io/TPECKA180/`

Because this is a project site, all local root paths and canonical links include `/TPECKA180/`. The preferred account-root URL `https://tpecka180.github.io/` requires a separate repository named `TPECKA180.github.io`; this deployment intentionally uses the existing `TPECKA180` repository instead.

## Automatic updates

- DEV and Hashnode: hourly at minute 17 UTC, plus a manual run.
- Public GitHub project metrics and releases: daily at 06:43 UTC, plus manual runs.
- Site source changes: build and publish after a push to `main`.
- All generated output is validated before deployment. Failed source requests leave saved data intact. Imported DEV/Hashnode articles are static HTML cards with title, opening description and original platform links; the mirror does not create one local detail page per imported post. It retains at most 200 imported stories after both feeds were fetched successfully.
- Actions use GitHub's built-in token for committing refreshed public JSON. No user-managed secret or model call is required. Search-console verification values are optional repository variables (`GOOGLE_SITE_VERIFICATION`, `YANDEX_SITE_VERIFICATION`) and are intentionally blank until the owner obtains verification for this distinct URL.

GitHub scheduled workflows are best-effort; the scheduled time is not a guaranteed publish deadline. Manual runs are available under the repository's Actions tab. The public mirror itself remains available while a sync or deploy is delayed.

## First-time Pages setup

The repository Pages source must be set to **GitHub Actions**. The first successful workflow deployment may enable it automatically; if GitHub requires a one-time owner action, open **Settings → Pages → Build and deployment → Source → GitHub Actions**.

## Search engines and robots

The sitemap and `robots.txt` are generated under `/TPECKA180/`. A project site cannot publish the host-level `/robots.txt`, so crawlers may also use GitHub's host-level robots policy. Submit `https://tpecka180.github.io/TPECKA180/sitemap.xml` directly in each webmaster console after adding the project-site property. Existing Google and Yandex verification tokens belong to the ChatGPT Site and must not be copied here. Obtain new values for this URL and add them as repository variables when available.

IndexNow notifications are attempted after deploy. The public key file is at `https://tpecka180.github.io/TPECKA180/d380a80c1e4f450e9bc6fa220c71c445.txt`; IndexNow responses indicate notification acceptance, not indexing or ranking.
