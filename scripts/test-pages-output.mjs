import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const dist=path.resolve('dist');
const base='https://tpecka180.github.io/TPECKA180';
const languages=['','ru','es','de','fr','pt-br','zh-cn','ja','ko','it'];
const importedItems=JSON.parse(fs.readFileSync(path.resolve('data/synced-publications.json'),'utf8')).items;
const suppliedItems=JSON.parse(fs.readFileSync(path.resolve('data/author-supplied-publications.json'),'utf8')).items;
assert.ok(fs.existsSync(path.join(dist,'.nojekyll')),'Jekyll bypass marker missing');
assert.ok(!fs.existsSync(path.join(dist,'server')),'Non-site Worker source must not be published');
for(const language of languages){
 const route=language?`${language}/index.html`:'index.html';
 const file=path.join(dist,route);
 const html=fs.readFileSync(file,'utf8');
 assert.match(html,/rel="canonical" href="https:\/\/tpecka180\.github\.io\/TPECKA180\//,`${route} has wrong canonical URL`);
 assert.match(html,/href="\/TPECKA180\/styles\.css"|href="\.\.\/styles\.css"|href="styles\.css"/,`${route} is missing the correct stylesheet path`);
 assert.ok(html.includes('TPECKA180'),'brand missing from page');
 assert.ok(html.includes('https://tpecka180.branchingdragonfly2.chatgpt.site/'),'reciprocal mirror link missing');
 assert.ok(!html.includes('cT9FCRW2R5odT52mvUnOyld-6GF4FIHaJJigj-S-GGU')&&!html.includes('9546ad8257fa202e'),'old-domain verification token leaked into the mirror');
 assert.equal((html.match(/class="release-card searchable article-list-card"/g)||[]).length,7+importedItems.length+suppliedItems.length,`${route} is missing one or more static publication cards`);
}
const ru=fs.readFileSync(path.join(dist,'ru/index.html'),'utf8');
assert.ok(ru.includes('href="/TPECKA180/assets/avatar.png"'),'project prefix missing from avatar path');
const sitemap=fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8');
assert.equal((sitemap.match(/<loc>/g)||[]).length,270,'Sitemap entry count changed');
assert.ok(sitemap.includes(`${base}/ru/`),'Russian route missing from sitemap');
assert.ok([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].every(m=>m[1].startsWith(`${base}/`)),'Sitemap contains a URL outside the project base path');
assert.ok(fs.readFileSync(path.join(dist,'robots.txt'),'utf8').includes(`${base}/sitemap.xml`),'robots.txt sitemap URL mismatch');
assert.equal(fs.readFileSync(path.join(dist,'d380a80c1e4f450e9bc6fa220c71c445.txt'),'utf8').trim(),'d380a80c1e4f450e9bc6fa220c71c445','IndexNow key file mismatch');
const rss=fs.readFileSync(path.join(dist,'feeds/articles.xml'),'utf8');
for(const article of JSON.parse(fs.readFileSync(path.resolve('data/synced-publications.json'),'utf8')).items)assert.ok(rss.includes(article.devUrl||article.hashnodeUrl),'Synced article missing from RSS');
const pages=fs.readdirSync(dist,{recursive:true}).filter(x=>String(x).endsWith('index.html'));
assert.equal(pages.length,270,`Expected 270 index pages; found ${pages.length}`);
const htmlEscape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const home=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const newsSection=home.split('id="updates"')[1]?.split('</section>')[0]||'';
assert.ok(newsSection,'Static home page has no news content');
const activity=fs.readFileSync(path.join(dist,'activity/index.html'),'utf8');
for(const item of importedItems){
 assert.ok(ru.includes(htmlEscape(item.title)),'Synced title is absent from static HTML');
 assert.ok(ru.includes(htmlEscape(item.summary)),'Synced opening description is absent from static HTML');
 assert.ok(activity.includes(htmlEscape(item.title)),'Synced publication is missing from static chronology');
 if(item.devUrl)assert.ok(activity.includes(item.devUrl),'DEV link is missing from static chronology');
 if(item.hashnodeUrl)assert.ok(activity.includes(item.hashnodeUrl),'Hashnode link is missing from static chronology');
}
for(const item of [...importedItems].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,5))assert.ok(newsSection.includes(htmlEscape(item.title)),'One of the five newest synced publications is missing from static news');
const sourceButtons=ru.match(/class="publication-source-link publication-source-(?:dev|hashnode)"/g)||[];
assert.ok(sourceButtons.length>=2,'DEV and Hashnode source buttons are missing from the static article catalog');
assert.ok(!fs.readFileSync(path.resolve('static/catalog.js'),'utf8').includes('dev.to/api/articles'),'DEV articles must come from the server-built publication snapshot, not temporary browser cards');
const relatedTopic=fs.readFileSync(path.join(dist,'knowledge/ai-agents/index.html'),'utf8');
const agentArticle=importedItems.find(item=>(item.topics||[]).some(tag=>tag.toLowerCase().includes('agent')));
if(agentArticle)assert.ok(relatedTopic.includes(htmlEscape(agentArticle.title)),'Related imported post is missing from its static topic page');
console.log('PASS: GitHub Pages prefix, 10 locale roots, mascot assets, 270 HTML routes, sitemap, robots, and no server directory.');
