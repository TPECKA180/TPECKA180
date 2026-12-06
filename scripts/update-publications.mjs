import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const STORE = path.join(ROOT, 'data/synced-publications.json');
const CATALOG = path.join(ROOT, 'data/catalog.json');
const BASE_URL = (process.env.SITE_BASE_URL || 'https://tpecka180.github.io').replace(/\/+$/, '');
const MAX_IMPORTED = 200;
const MAX_SUMMARY = 320;
const USER_AGENT = 'TPECKA180-Publication-Sync/4.0 (+https://github.com/TPECKA180/TPECKA180)';
const SOURCE_HEADERS = { 'user-agent': USER_AGENT, accept: 'application/json, application/rss+xml, application/xml, text/xml;q=0.9' };

export function textOnly(value = '') {
  return String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\s+/g, ' ').trim();
}

function summaryExcerpt(value = '') {
  const summary = textOnly(value);
  if (summary.length <= MAX_SUMMARY) return summary;
  const clipped = summary.slice(0, MAX_SUMMARY - 1).replace(/\s+\S*$/, '').trimEnd();
  return `${clipped || summary.slice(0, MAX_SUMMARY - 1)}…`;
}

export function normalizeTitle(value = '') {
  return textOnly(value).toLocaleLowerCase().replace(/tpecka180|тр[её]ска180/giu, ' ')
    .replace(/[\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim();
}

function safeDate(value) {
  const date = new Date(value || '');
  return Number.isNaN(date.valueOf()) ? null : date.toISOString();
}

function detectLanguage(title, summary) {
  const text = `${title} ${summary}`;
  const cyrillic = (text.match(/[А-Яа-яЁё]/g) || []).length;
  return cyrillic > Math.max(2, text.length * 0.12) ? 'ru' : 'en';
}

function detectProject(title, tags = [], summary = '') {
  const text = `${title} ${tags.join(' ')} ${summary}`.toLowerCase();
  if (/awesome[\s-]+indie[\s-]+projects|awesome-indie-projects/.test(text)) return 'awesome-indie-projects';
  if (/tziper/.test(text)) return 'tziper180';
  if (/gpu.?shield/.test(text)) return 'gpu-shield';
  if (/living.?planet|civilization|civilisation/.test(text)) return 'living-planet';
  return 'independent';
}

function validArticleUrl(url, source) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && (source === 'dev'
      ? parsed.hostname === 'dev.to' && parsed.pathname.toLowerCase().startsWith('/tpecka180/')
      : parsed.hostname === 'tpecka180.hashnode.dev');
  } catch { return false; }
}

function decodeXml(value) {
  return String(value || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&apos;|&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function parseTag(source, name) {
  const match = source.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return match?.[1] || '';
}

function attr(tag, name) {
  return tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(["'])(.*?)\\1`, 'i'))?.[2] || '';
}

export function parseRss(xml, source) {
  if (typeof xml !== 'string' || !/<rss\b/i.test(xml) || !/<channel\b/i.test(xml)) throw new Error(`${source} did not return valid RSS`);
  const items = [];
  for (const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const block = match[1];
    const title = textOnly(decodeXml(parseTag(block, 'title')));
    const url = textOnly(decodeXml(parseTag(block, 'link')));
    const description = decodeXml(parseTag(block, 'description') || parseTag(block, 'content:encoded'));
    const summary = summaryExcerpt(description);
    const date = safeDate(textOnly(decodeXml(parseTag(block, 'pubDate') || parseTag(block, 'dc:date'))));
    const imageTag = block.match(/<(?:enclosure|media:content|media:thumbnail)\b[^>]*>/i)?.[0] || '';
    const image = attr(imageTag, 'url') || attr(imageTag, 'href') || block.match(/<img\b[^>]*src=["'](https:\/\/[^"']+)/i)?.[1] || '';
    const tags = [...block.matchAll(/<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi)].map(x => textOnly(decodeXml(x[1]))).filter(Boolean).slice(0, 12);
    if (title && validArticleUrl(url, source)) items.push({ source, title, url, canonicalUrl: url, summary, publishedAt: date, tags, image: image.startsWith('https://') ? image : null });
  }
  if (!items.length) throw new Error(`${source} RSS had no valid TPECKA180 articles`);
  return items;
}

export function parseDevArticles(input) {
  if (!Array.isArray(input) || !input.length) throw new Error('DEV API returned no articles');
  const items = [];
  for (const raw of input) {
    const title = textOnly(raw.title);
    const url = String(raw.url || raw.canonical_url || '');
    const canonicalUrl = validArticleUrl(raw.canonical_url, 'dev') ? raw.canonical_url : url;
    const summary = summaryExcerpt(raw.description || raw.body_markdown || '');
    if (!title || !validArticleUrl(url, 'dev')) continue;
    items.push({ source: 'dev', title, url, canonicalUrl, summary, publishedAt: safeDate(raw.published_at || raw.published_timestamp), editedAt: safeDate(raw.edited_at), tags: Array.isArray(raw.tag_list) ? raw.tag_list.map(textOnly).slice(0, 12) : [], image: /^https:\/\//.test(raw.cover_image || '') ? raw.cover_image : null });
  }
  if (!items.length) throw new Error('DEV API response contained no valid TPECKA180 articles');
  return items;
}

function linkForNext(header) {
  const entry = String(header || '').split(/,\s*(?=<)/).find(value => /rel="next"/i.test(value));
  return entry?.match(/<([^>]+)>/)?.[1] || null;
}

async function request(fetcher, url, accept = SOURCE_HEADERS.accept) {
  let failure;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetcher(url, { headers: { ...SOURCE_HEADERS, accept }, signal: AbortSignal.timeout(20000) });
      if (response.ok) return response;
      if (![408, 425, 429, 500, 502, 503, 504].includes(response.status)) throw new Error(`HTTP ${response.status}`);
      failure = new Error(`HTTP ${response.status}`);
    } catch (error) { failure = error; }
    if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 300 * (2 ** attempt)));
  }
  throw failure || new Error('Source request failed');
}

export async function fetchDevArticles(fetcher = fetch) {
  const [apiResult, rssResult] = await Promise.allSettled([
    (async () => {
      const items = [];
      for (let page = 1; page <= 20; page++) {
        const response = await request(fetcher, `https://dev.to/api/articles?username=tpecka180&per_page=100&page=${page}`, 'application/json');
        const batch = parseDevArticles(await response.json());
        items.push(...batch);
        if (batch.length < 100 || items.length >= 500) break;
      }
      return items;
    })(),
    (async () => {
      const response = await request(fetcher, 'https://dev.to/feed/tpecka180', 'application/rss+xml, application/xml, text/xml');
      return parseRss(await response.text(), 'dev');
    })()
  ]);
  const apiItems = apiResult.status === 'fulfilled' ? apiResult.value : [];
  const rssItems = rssResult.status === 'fulfilled' ? rssResult.value : [];
  if (!apiItems.length && !rssItems.length) throw new Error(`DEV API and RSS failed: ${apiResult.reason?.message || 'API unavailable'}; ${rssResult.reason?.message || 'RSS unavailable'}`);
  const byUrl = new Map();
  for (const article of [...rssItems, ...apiItems]) {
    const current = byUrl.get(article.url);
    if (!current) byUrl.set(article.url, article);
    else byUrl.set(article.url, {
      ...current,
      ...article,
      summary: article.summary?.length > current.summary?.length ? article.summary : current.summary,
      tags: article.tags?.length ? article.tags : current.tags,
      image: article.image || current.image
    });
  }
  return [...byUrl.values()];
}

export async function fetchHashnodeArticles(fetcher = fetch) {
  const items = [];
  let url = 'https://tpecka180.hashnode.dev/rss.xml';
  const visited = new Set();
  for (let page = 0; url && page < 20; page++) {
    if (visited.has(url)) throw new Error('Hashnode RSS pagination loop detected');
    visited.add(url);
    const response = await request(fetcher, url, 'application/rss+xml, application/xml, text/xml');
    const xml = await response.text();
    items.push(...parseRss(xml, 'hashnode'));
    url = linkForNext(response.headers.get('Link')) || linkForNext(xml.match(/<link\b[^>]*rel=["']next["'][^>]*>/i)?.[0]);
  }
  if (!items.length) throw new Error('Hashnode RSS returned no articles');
  return items;
}

function stableId(article) {
  const text = normalizeTitle(article.title).normalize('NFKD').replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 64) || 'publication';
  const date = (article.publishedAt || '').slice(0, 10).replace(/-/g, '');
  return `${text}-${date}`.toLowerCase();
}

function sameStory(a, b) {
  if (a.canonicalUrl && b.canonicalUrl && a.canonicalUrl === b.canonicalUrl) return true;
  if (a.url && [b.devUrl, b.hashnodeUrl].includes(a.url)) return true;
  const left = normalizeTitle(a.title), right = normalizeTitle(b.title);
  if (left && left === right) return true;
  const trimDescriptor = value => value.replace(/\b(?:ai simulation|artificial intelligence simulation|independent developer|project update)\s*$/i,'').trim();
  const aTitle=trimDescriptor(left), bTitle=trimDescriptor(right);
  const aDate=String(a.publishedAt||a.date||'').slice(0,10), bDate=String(b.publishedAt||b.date||'').slice(0,10);
  return Boolean(aTitle&&bTitle&&aDate&&aDate===bDate&&(aTitle===bTitle||aTitle.startsWith(`${bTitle} `)||bTitle.startsWith(`${aTitle} `)));
}

function upsert(items, incoming) {
  const ownKey=incoming.source==='dev'?'devUrl':'hashnodeUrl';
  const otherKey=incoming.source==='dev'?'hashnodeUrl':'devUrl';
  let row = items.find(existing => existing[ownKey]===incoming.url || (existing[otherKey]&&sameStory(incoming,existing)));
  if (!row) {
    row = { id: stableId(incoming), title: incoming.title, summary: incoming.summary || '', date: incoming.publishedAt || '', editedAt: incoming.editedAt || null, language: detectLanguage(incoming.title, incoming.summary), project: detectProject(incoming.title, incoming.tags, incoming.summary), topics: incoming.tags || [], image: incoming.image || null, canonicalUrl: incoming.canonicalUrl || incoming.url, devUrl: null, hashnodeUrl: null };
    items.push(row);
  }
  const key = incoming.source === 'dev' ? 'devUrl' : 'hashnodeUrl';
  const updates = { [key]: incoming.url };
  if (!row.title || (incoming.source === 'dev' && incoming.title.length > row.title.length)) updates.title = incoming.title;
  if (!row.summary || (incoming.source === 'dev' && incoming.summary.length > row.summary.length)) updates.summary = incoming.summary;
  if (!row.date && incoming.publishedAt) updates.date = incoming.publishedAt;
  if (incoming.editedAt) updates.editedAt = incoming.editedAt;
  if (incoming.image) updates.image = incoming.image;
  if (incoming.tags?.length && (!row.topics?.length || incoming.source === 'dev')) updates.topics = incoming.tags;
  if (incoming.canonicalUrl) updates.canonicalUrl = incoming.canonicalUrl;
  const detectedProject = detectProject(incoming.title, incoming.tags, incoming.summary);
  if (detectedProject !== 'independent') updates.project = detectedProject;
  Object.assign(row, updates);
}

function curatedKeys(catalog) {
  return new Set(catalog.articles.flatMap(a => [normalizeTitle(a.title), a.dev, a.hashnode]).filter(Boolean));
}

export function mergeFeeds(existing, dev, hashnode, catalog, now = new Date().toISOString()) {
  const previous = Array.isArray(existing?.items) ? existing.items : [];
  const items = structuredClone(previous);
  const before = JSON.stringify(items);
  for (const item of dev) upsert(items, item);
  for (const item of hashnode) upsert(items, item);
  const curated = curatedKeys(catalog);
  const unique = [];
  for (const item of items) {
    const norm = normalizeTitle(item.title);
    const asIncoming={...item,url:item.devUrl||item.hashnodeUrl,publishedAt:item.date};
    const overlapsCurated=catalog.articles.some(article=>sameStory(asIncoming,{title:article.title,canonicalUrl:article.dev||article.hashnode,devUrl:article.dev,hashnodeUrl:article.hashnode,date:article.date}));
    if (curated.has(norm) || curated.has(item.devUrl) || curated.has(item.hashnodeUrl) || overlapsCurated) continue;
    const current = unique.find(existing=>sameStory(asIncoming,existing));
    if (!current) unique.push(item);
    else {
      if (!current.devUrl && item.devUrl) current.devUrl = item.devUrl;
      if (!current.hashnodeUrl && item.hashnodeUrl) current.hashnodeUrl = item.hashnodeUrl;
      if (item.summary && (!current.summary || item.summary.length > current.summary.length)) current.summary = item.summary;
      if (item.date && (!current.date || item.date < current.date)) current.date = item.date;
    }
  }
  const ordered = unique.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || a.id.localeCompare(b.id));
  const pruned = dev.length > 0 && hashnode.length > 0 ? Math.max(0, ordered.length - MAX_IMPORTED) : 0;
  const retained = pruned ? ordered.slice(0, MAX_IMPORTED) : ordered;
  if (dev.length > 0 && hashnode.length > 0) for (const item of retained) item.summary = summaryExcerpt(item.summary);
  const changed = JSON.stringify(retained) !== before;
  const priorById = new Map(previous.map(item => [item.id, item]));
  const added = retained.filter(item => !priorById.has(item.id)).length;
  const updated = retained.filter(item => priorById.has(item.id) && JSON.stringify(item) !== JSON.stringify(priorById.get(item.id))).length;
  const retainedIds = new Set(retained.map(item => item.id));
  const removed = previous.filter(item => !retainedIds.has(item.id)).length;
  return { schemaVersion: 1, items: retained, checkedAt: changed ? now : (existing?.checkedAt || null), changed, added, updated, removed };
}

function writeAtomic(file, value) {
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2) + '\n', 'utf8');
  fs.renameSync(temp, file);
}

function writeOutput(name, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

async function main() {
  const existing = JSON.parse(fs.readFileSync(STORE, 'utf8'));
  const catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
  const [devResult, hashnodeResult] = await Promise.allSettled([fetchDevArticles(), fetchHashnodeArticles()]);
  const dev = devResult.status === 'fulfilled' ? devResult.value : [];
  const hashnode = hashnodeResult.status === 'fulfilled' ? hashnodeResult.value : [];
  if (!dev.length && !hashnode.length) throw new Error('Both publication sources failed; previous catalogue preserved');
  const merged = mergeFeeds(existing, dev, hashnode, catalog);
  // Keep the full set when a source fails; only prune after both feeds were valid.
  if (!dev.length || !hashnode.length) {
    merged.items = merged.items.concat(existing.items.filter(old => !merged.items.some(next => next.id === old.id)));
    merged.items.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    if (merged.items.length > MAX_IMPORTED) merged.items = existing.items.length > MAX_IMPORTED ? existing.items : merged.items;
  }
  if (merged.changed) writeAtomic(STORE, { schemaVersion: merged.schemaVersion, items: merged.items, checkedAt: merged.checkedAt });
  const sources = { dev: dev.length ? 'updated' : `preserved: ${String(devResult.reason?.message || devResult.reason || '').slice(0, 200)}`, hashnode: hashnode.length ? 'updated' : `preserved: ${String(hashnodeResult.reason?.message || hashnodeResult.reason || '').slice(0, 200)}` };
  const changedUrls = merged.changed ? ['', 'ru/', 'es/', 'de/', 'fr/', 'pt-br/', 'zh-cn/', 'ja/', 'ko/', 'it/'].map(p => `${BASE_URL}/${p}`) : [];
  writeOutput('changed', String(merged.changed));
  writeOutput('new_count', String(merged.added));
  writeOutput('removed_count', String(merged.removed));
  writeOutput('changed_urls', JSON.stringify(changedUrls));
  console.log(JSON.stringify({ changed: merged.changed, new: merged.added, removed: merged.removed, total: merged.items.length, sources }, null, 2));
  if (merged.changed && process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Article sync\n\n- New unique posts: ${merged.added}\n- Removed from site (older than newest 200): ${merged.removed}\n- Current imported cards: ${merged.items.length}\n- DEV: ${sources.dev}\n- Hashnode: ${sources.hashnode}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch(error => { console.error(error.message || error); process.exitCode = 1; });
