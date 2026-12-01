import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.dirname(fileURLToPath(import.meta.url));
const dist=path.join(root,'dist');
const configuredBase=new URL(process.env.SITE_BASE_URL||'https://tpecka180.github.io/TPECKA180');
const base=configuredBase.origin;
const basePath=configuredBase.pathname.replace(/\/+$/,'');
const langs=['en','ru','es','de','fr','pt-br','zh-cn','ja','ko','it'];
const htmlFiles=[];
function walk(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,item.name);if(item.isDirectory())walk(p);else if(item.name==='index.html')htmlFiles.push(p)}}
walk(dist);
const errors=[];
const catalogData=JSON.parse(fs.readFileSync(path.join(root,'data/catalog.json'),'utf8'));
const articles=catalogData.articles;
const synced=JSON.parse(fs.readFileSync(path.join(root,'data/synced-publications.json'),'utf8'));
const externalPaths=catalogData.projects.map(x=>x.site).filter(Boolean).map(x=>{try{return new URL(x).pathname.split('/').filter(Boolean)[0]}catch{return null}}).filter(Boolean);
if(htmlFiles.length!==270)errors.push(`Expected 270 index pages; found ${htmlFiles.length}`);
if(articles.length!==7)errors.push(`Expected 7 curated article records; found ${articles.length}`);
if((synced.items||[]).length>200)errors.push(`Imported publication limit exceeded: ${synced.items.length}`);
for(const file of htmlFiles){
 const source=fs.readFileSync(file,'utf8');
 const rel=path.relative(dist,file).split(path.sep).join('/');
 const current=`/${rel.replace(/index\.html$/,'')}`;
 const lang=source.match(/<html lang="([^"]+)"/)?.[1];
 if(!lang)errors.push(`${rel}: no html language`);
 if((source.match(/<h1\b/g)||[]).length!==1)errors.push(`${rel}: expected one H1`);
 if(!source.includes('name="description"'))errors.push(`${rel}: no meta description`);
 if(!source.includes('rel="canonical"'))errors.push(`${rel}: no canonical`);
 if(!source.includes('hreflang="x-default"'))errors.push(`${rel}: no x-default alternate`);
 if(!source.includes('application/ld+json'))errors.push(`${rel}: no structured data`);
 if(process.env.REQUIRE_SITE_VERIFICATION==='true'&&!source.includes('google-site-verification'))errors.push(`${rel}: verification tag missing`);
 const ids=new Set([...source.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 for(const m of source.matchAll(/\b(?:href|src)="([^"]+)"/g)){
  const raw=m[1];
  if(raw.startsWith('mailto:')||raw.startsWith('tel:')||raw.startsWith('data:'))continue;
  let u;try{u=new URL(raw,base+basePath+current)}catch{errors.push(`${rel}: malformed URL ${raw}`);continue}
  if(u.origin!==base)continue;
  if(basePath&&!u.pathname.startsWith(basePath+'/')&&u.pathname!==basePath) {if(externalPaths.some(prefix=>u.pathname.startsWith(`/${prefix}/`)))continue;errors.push(`${rel}: local URL is outside site base path: ${raw}`);continue;}
  let local=decodeURIComponent(basePath?u.pathname.slice(basePath.length):u.pathname);
  if(local.endsWith('/'))local+='index.html';
  const target=path.resolve(dist,`.${local}`);
  if(!target.startsWith(dist+path.sep)&&target!==path.join(dist,'index.html')){errors.push(`${rel}: path escapes output: ${raw}`);continue}
  if(!fs.existsSync(target)){errors.push(`${rel}: missing local target ${raw}`);continue}
  if(u.hash&&target.endsWith('.html')){
   const targetText=fs.readFileSync(target,'utf8');
   if(!new RegExp(`\\bid=["']${u.hash.slice(1).replace(/[.*+?^${}()|[\\]\\]/g,'\\$&')}["']`).test(targetText))errors.push(`${rel}: missing anchor ${raw}`);
  }
 }
}
const xml=fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8');
const sitemapCount=(xml.match(/<loc>/g)||[]).length;
if(sitemapCount!==270)errors.push(`Sitemap should contain 270 URLs; found ${sitemapCount}`);
if(!xml.includes(`${configuredBase.origin}${basePath}/`))errors.push('Sitemap does not use configured site base URL');
for(const lang of langs){const file=lang==='en'?path.join(dist,'index.html'):path.join(dist,lang,'index.html');if(!fs.existsSync(file))errors.push(`Missing locale route: ${lang}`)}
for(const route of ['rss.xml','feeds/articles.xml','feeds/releases.xml','public/catalog.json'])if(!fs.existsSync(path.join(dist,route)))errors.push(`Missing open feed/catalog: ${route}`);
for(const lang of langs){const prefix=lang==='en'?'':lang+'/';for(const route of ['activity/','knowledge/','engineering-lab/','media/','ecosystem/','releases/','articles/dzen-living-planet-memory/'])if(!fs.existsSync(path.join(dist,prefix,route,'index.html')))errors.push(`Missing localized 3.0 route: ${prefix}${route}`)}
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log(`PASS: ${htmlFiles.length} pages, 10 locale roots, ${articles.length+(synced.items||[]).length} unique curated/imported article cards, ${sitemapCount} sitemap URLs, local links/assets/anchors, SEO metadata and structured data.`);
