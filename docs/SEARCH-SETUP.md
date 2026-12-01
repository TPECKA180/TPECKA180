# Search engine setup

The mirror can be crawled as a static project site, but publication does not itself register or verify it with Google, Yandex or Bing.

1. Add `https://tpecka180.github.io/TPECKA180/` in Google Search Console and Yandex Webmaster.
2. Obtain new verification values for this exact URL. Do not reuse the values from the ChatGPT Site.
3. Add values as repository variables named `GOOGLE_SITE_VERIFICATION` and `YANDEX_SITE_VERIFICATION`; the existing workflow inserts configured meta tags during the next build.
4. Submit `https://tpecka180.github.io/TPECKA180/sitemap.xml` in each console. Bing can also discover the same sitemap.
5. The generated `robots.txt` is served within the project path. GitHub Pages cannot replace the account host's `/robots.txt` from a project repository, so direct sitemap submission is useful.
6. IndexNow submission is attempted for the ten locale entry pages after each deployment. A successful response is an accepted notification, not proof of crawl or index inclusion.

Search engines choose canonical URLs and can treat two mirrors as duplicate content. The mirror emits self-canonicals under its own GitHub Pages URL; that does not guarantee both mirrors will rank or be indexed independently.
