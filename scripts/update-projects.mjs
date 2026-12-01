import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CATALOG_PATH = path.join(ROOT, 'data/catalog.json');
const RELEASES_PATH = path.join(ROOT, 'data/releases.json');
const SNAPSHOT_PATH = path.join(ROOT, 'data/github-snapshot.json');
const HEADERS = { accept: 'application/vnd.github+json', 'user-agent': 'TPECKA180-Project-Sync/4.0', 'x-github-api-version': '2022-11-28' };

async function getJson(url, fetcher = fetch) {
  let error;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetcher(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
      if (response.ok) return { response, data: await response.json() };
      error = new Error(`GitHub API HTTP ${response.status} for ${url}`);
      if (![408, 425, 429, 500, 502, 503, 504].includes(response.status)) break;
    } catch (e) { error = e; }
    if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 400 * (2 ** attempt)));
  }
  throw error || new Error('GitHub API request failed');
}

function nextLink(response) {
  const entry = String(response.headers.get('Link') || '').split(/,\s*(?=<)/).find(x => /rel="next"/.test(x));
  return entry?.match(/<([^>]+)>/)?.[1] || null;
}

async function listAll(url, fetcher) {
  const rows = [];
  let current = url, page = 0;
  while (current && page++ < 10) {
    const { response, data } = await getJson(current, fetcher);
    if (!Array.isArray(data)) throw new Error('GitHub API returned a malformed list');
    rows.push(...data);
    current = nextLink(response);
  }
  if (current) throw new Error('GitHub API pagination exceeded its safety limit');
  return rows;
}

function writeAtomic(file, value) {
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + '\n', 'utf8');
  fs.renameSync(temp, file);
}

function equalWithoutCheck(a, b) {
  const copy = value => { const out = structuredClone(value); delete out.checkedAt; return JSON.stringify(out); };
  return copy(a) === copy(b);
}

async function update({ fetcher = fetch, root = ROOT, now = new Date() } = {}) {
  const catalogPath = path.join(root, 'data/catalog.json');
  const releasesPath = path.join(root, 'data/releases.json');
  const snapshotPath = path.join(root, 'data/github-snapshot.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const releaseData = JSON.parse(fs.readFileSync(releasesPath, 'utf8'));
  const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
  const repos = await listAll('https://api.github.com/users/TPECKA180/repos?type=owner&per_page=100', fetcher);
  if (!repos.length || repos.some(repo => repo.owner?.login?.toLowerCase() !== 'tpecka180' || repo.private === true || !repo.full_name)) throw new Error('GitHub repository list failed owner/public validation');

  const known = catalog.projects.map(project => {
    try {
      const parsed = new URL(project.url || '');
      const parts = parsed.pathname.split('/').filter(Boolean);
      return parts.length === 2 && parsed.hostname === 'github.com' ? { project, repoName: parts[1] } : null;
    } catch { return null; }
  }).filter(Boolean);
  const actual = known.map(({ project, repoName }) => {
    const repo = repos.find(item => item.name.toLowerCase() === repoName.toLowerCase());
    if (!repo) return null;
    return { project, repoName, repo };
  }).filter(Boolean);
  if (!actual.length) throw new Error('No catalogued public project repositories matched GitHub');

  const byRepoReleases = await Promise.all(actual.map(async ({ project, repoName, repo }) => {
    const entries = await listAll(`https://api.github.com/repos/${repo.full_name}/releases?per_page=100`, fetcher);
    if (!Array.isArray(entries)) throw new Error(`Malformed releases for ${repo.full_name}`);
    return { project, repoName, repo, entries: entries.filter(x => !x.draft).map(item => ({
      project: project.name, repo: repoName, tag_name: String(item.tag_name || '').slice(0, 100),
      name: String(item.name || item.tag_name || '').slice(0, 250),
      published_at: item.published_at || item.created_at || null,
      url: item.html_url, summary: String(item.body || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 2000)
    })).filter(x => x.tag_name && x.url && /^https:\/\/github\.com\/TPECKA180\//i.test(x.url)) };
  }));

  const nextCatalog = structuredClone(catalog);
  for (const { project, repo, entries } of byRepoReleases) {
    project.stars = Number(repo.stargazers_count || 0);
    project.url = repo.html_url;
    const latest = [...entries].sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || '')))[0];
    if (latest) { project.version = latest.tag_name.replace(/^v/i, ''); project.release = latest.url; project.releasePublishedAt = latest.published_at; }
  }
  const nextReleases = { ...releaseData, items: byRepoReleases.flatMap(x => x.entries).sort((a, b) => String(b.published_at || '').localeCompare(String(a.published_at || ''))).slice(0, 500) };
  const date = now.toISOString();
  nextCatalog.checkedAt = date.slice(0, 10);
  nextReleases.checkedAt = date.slice(0, 10);
  const nextSnapshot = { schemaVersion: 1, checkedAt: date, repositories: actual.length, stars: actual.reduce((sum, item) => sum + Number(item.repo.stargazers_count || 0), 0), releases: nextReleases.items.length };
  const catalogChanged = JSON.stringify(nextCatalog) !== JSON.stringify(catalog);
  const releasesChanged = JSON.stringify(nextReleases) !== JSON.stringify(releaseData);
  const snapshotChanged = JSON.stringify(nextSnapshot) !== JSON.stringify(snapshot);
  const changed = catalogChanged || releasesChanged || snapshotChanged;
  if (changed) {
    writeAtomic(catalogPath, nextCatalog);
    writeAtomic(releasesPath, nextReleases);
    writeAtomic(snapshotPath, nextSnapshot);
  }
  return { changed, repositories: nextSnapshot.repositories, stars: nextSnapshot.stars, releases: nextSnapshot.releases, projectsUpdated: actual.length };
}

async function main() {
  const result = await update();
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${result.changed}\n`);
  console.log(JSON.stringify(result, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Project data\n\n- Public project repositories: ${result.repositories}\n- Stars: ${result.stars}\n- Releases: ${result.releases}\n- Changed: ${result.changed}\n`);
}

export { update };
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch(error => { console.error(error.message || error); process.exitCode = 1; });
