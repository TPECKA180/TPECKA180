import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist=path.join(root,'dist');
const prefix=process.env.SITE_PATH_PREFIX||'/TPECKA180';
if(!/^\/[A-Za-z0-9._~-]+$/.test(prefix))throw new Error('SITE_PATH_PREFIX must be a single safe URL path segment');
const allowed=new Set(['.html','.js','.css']);
let updated=0;
function walk(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isDirectory()){
   if(entry.name==='server') { fs.rmSync(file,{recursive:true,force:true}); continue; }
   walk(file); continue;
  }
  if(!allowed.has(path.extname(file).toLowerCase()))continue;
  const before=fs.readFileSync(file,'utf8');
  const after=before
   .replace(/(\b(?:href|src|action|poster|value)=(["']))\/(?!\/|TPECKA180(?:\/|["']))/gi,`$1${prefix}/`)
   .replace(/url\((["']?)\/(?!\/|TPECKA180(?:\/|["']))/gi,`url($1${prefix}/`)
   .replace(/(["'`])\/(?!\/|TPECKA180(?:\/|["'`]))(?=[A-Za-z0-9._~-])/g,`$1${prefix}/`)
   .replace('</footer>',`<a href="https://tpecka180.branchingdragonfly2.chatgpt.site/">${({'ru':'Сайт на ChatGPT','es':'Sitio en ChatGPT','de':'ChatGPT-Site','fr':'Site ChatGPT','pt':'Site no ChatGPT','pt-BR':'Site no ChatGPT','zh':'ChatGPT 网站','zh-CN':'ChatGPT 网站','ja':'ChatGPT サイト','ko':'ChatGPT 사이트','it':'Sito ChatGPT'})[(/<html lang="([^"]+)/.exec(before)||[])[1]]||'ChatGPT Site'}</a></footer>`);
  if(after!==before){fs.writeFileSync(file,after);updated++;}
 }
}
walk(dist);
const mascot=fs.readFileSync(path.join(root,'static','mascot-ascii.txt'),'utf8').replace(/\r?\n+$/,'');
const mascotComment=`<!--\n${mascot.replace(/--/g,'~~')}\n-->`;
let commented=0;
function addMascotComment(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const file=path.join(dir,entry.name);
  if(entry.isDirectory()){addMascotComment(file);continue;}
  if(path.extname(file).toLowerCase()!=='.html')continue;
  const html=fs.readFileSync(file,'utf8');
  if(html.includes('TPECKA180 ASCII mascot'))continue;
  const updated=html.replace(/<body\b[^>]*>/i,opening=>`${opening}\n<!-- TPECKA180 ASCII mascot\n${mascot.replace(/--/g,'~~')}\n-->`);
  if(updated===html)continue;
  fs.writeFileSync(file,updated);commented++;
 }
}
addMascotComment(dist);
fs.writeFileSync(path.join(dist,'.nojekyll'),'');
const index=path.join(dist,'index.html');
if(!fs.existsSync(index))throw new Error('Root index.html was not generated');
console.log(`Prepared GitHub Pages project site at ${prefix}/; updated ${updated} static files and added mascot comments to ${commented} HTML pages.`);
