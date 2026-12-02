import assert from 'node:assert/strict';
import { fetchDevArticles, mergeFeeds, normalizeTitle, parseDevArticles, parseRss, textOnly } from './update-publications.mjs';

assert.equal(textOnly('<p>Hello&nbsp; &amp; <b>world</b></p>'),'Hello & world');
assert.equal(normalizeTitle('Title — TPECKA180'),normalizeTitle('Title'));
const dev=parseDevArticles([{title:'An article',url:'https://dev.to/tpecka180/an-article-1234',canonical_url:'https://dev.to/tpecka180/an-article-1234',description:'<p>Opening</p>',published_at:'2026-12-01T10:00:00Z',tag_list:['ai']}]);
assert.equal(dev.length,1);
assert.equal(dev[0].summary,'Opening');
const latestDevRss=`<?xml version="1.0"?><rss version="2.0"><channel><item><title><![CDATA[Latest DEV article — TPECKA180]]></title><link>https://dev.to/tpecka180/latest-dev-article-abcd</link><description><![CDATA[Latest opening]]></description><pubDate>Wed, 02 Dec 2026 16:32:57 GMT</pubDate></item></channel></rss>`;
const combinedDev=await fetchDevArticles(async url=>url.includes('/api/articles?')
  ? new Response(JSON.stringify([{title:'An older article',url:'https://dev.to/tpecka180/an-older-article-1234',canonical_url:'https://dev.to/tpecka180/an-older-article-1234',published_at:'2026-12-01T10:00:00Z'}]))
  : new Response(latestDevRss));
assert.ok(combinedDev.some(item=>item.url.endsWith('/latest-dev-article-abcd')),'DEV RSS should supply new posts missing from the cached API listing');
const rssFallback=await fetchDevArticles(async url=>{if(url.includes('/api/articles?'))throw new Error('API unavailable');return new Response(latestDevRss)});
assert.equal(rssFallback.length,1,'DEV RSS should keep synchronization working when the API fails');
const rss=`<?xml version="1.0"?><rss version="2.0"><channel><item><title><![CDATA[An article]]></title><link>https://tpecka180.hashnode.dev/an-article</link><description><![CDATA[Opening from Hashnode]]></description><pubDate>Tue, 01 Dec 2026 10:03:00 GMT</pubDate></item></channel></rss>`;
const hashnode=parseRss(rss,'hashnode');
assert.equal(hashnode.length,1);
const latestHashnodeRss=`<?xml version="1.0"?><rss version="2.0"><channel><item><title><![CDATA[Latest DEV article]]></title><link>https://tpecka180.hashnode.dev/latest-dev-article</link><description><![CDATA[Latest opening]]></description><pubDate>Wed, 02 Dec 2026 16:32:57 GMT</pubDate></item></channel></rss>`;
const crosspostedLatest=mergeFeeds({schemaVersion:1,items:[]},combinedDev,parseRss(latestHashnodeRss,'hashnode'),{articles:[]},'2026-12-02T17:00:00Z').items.filter(item=>item.title.includes('Latest DEV article'));
assert.equal(crosspostedLatest.length,1,'DEV RSS and Hashnode RSS cross-posts should produce one card');
assert.ok(crosspostedLatest[0].devUrl&&crosspostedLatest[0].hashnodeUrl,'cross-post card should retain both publication links');
assert.ok(parseRss(rss.replace('Opening from Hashnode','x'.repeat(500)),'hashnode')[0].summary.length<=320,'RSS descriptions should stay a short opening excerpt');
const merged=mergeFeeds({schemaVersion:1,items:[]},dev,hashnode,{articles:[]},'2026-12-01T11:00:00Z');
assert.equal(merged.items.length,1,'cross-posts with the same title must merge');
assert.ok(merged.items[0].devUrl&&merged.items[0].hashnodeUrl);
const slightVariant={...hashnode[0],title:'An article AI simulation',publishedAt:'2026-12-01T10:03:00Z'};
const fuzzy=mergeFeeds({schemaVersion:1,items:[]},dev,[slightVariant],{articles:[]},'2026-12-01T11:00:00Z');
assert.equal(fuzzy.items.length,1,'same-day cross-post suffix variant must merge');
const splitSourceRows={schemaVersion:1,items:[{id:'dev-row',title:'An article',date:'2026-12-01T10:00:00Z',canonicalUrl:dev[0].url,devUrl:dev[0].url,hashnodeUrl:null},{id:'hashnode-row',title:'An article AI simulation',date:'2026-12-01T10:03:00Z',canonicalUrl:hashnode[0].url,devUrl:null,hashnodeUrl:hashnode[0].url}]};
const reconciled=mergeFeeds(splitSourceRows,dev,[slightVariant],{articles:[]},'2026-12-01T11:00:00Z');
assert.equal(reconciled.items.length,1,'previously split cross-post rows must be reconciled');
const previous={schemaVersion:1,items:Array.from({length:205},(_,i)=>({id:`item-${i}`,title:`old ${i}`,date:`2026-01-${String((i%28)+1).padStart(2,'0')}`}))};
const retained=mergeFeeds(previous,dev,hashnode,{articles:[]},'2026-12-01T11:00:00Z');
assert.equal(retained.items.length,200,'successful paired feeds must retain no more than 200 imports');
const partial=mergeFeeds(previous,dev,[],{articles:[]},'2026-12-01T11:00:00Z');
assert.ok(partial.items.length>=previous.items.length,'missing feed must not prune prior posts');
console.log('PASS: feed parsing, safe text, cross-post dedupe, 200-item retention and partial-source preservation.');
