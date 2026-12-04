(()=>{
 const root=document.documentElement, lang=root.lang;
 const ui={
 en:{light:'Switch to light theme',dark:'Switch to dark theme',no:'No results match these filters.',live:'Public feeds refreshed in this browser',cached:'Showing the saved public-feed snapshot',fallback:'Live sources unavailable; showing the bundled verified catalog.',release:'Release notes'},
 ru:{light:'Включить светлую тему',dark:'Включить тёмную тему',no:'По этим фильтрам ничего не найдено.',live:'Публичные ленты обновлены в этом браузере',cached:'Показан сохранённый снимок публичных лент',fallback:'Источники временно недоступны; показан проверенный каталог.',release:'Заметки к релизу'},
 es:{light:'Activar tema claro',dark:'Activar tema oscuro',no:'No hay resultados con estos filtros.',live:'Feeds públicos actualizados en este navegador',cached:'Se muestra la copia guardada de los feeds',fallback:'Fuentes no disponibles; se muestra el catálogo verificado.',release:'Notas de la versión'},
 de:{light:'Helles Design aktivieren',dark:'Dunkles Design aktivieren',no:'Keine Treffer für diese Filter.',live:'Öffentliche Feeds in diesem Browser aktualisiert',cached:'Gespeicherter Stand der öffentlichen Feeds wird angezeigt',fallback:'Live-Quellen nicht verfügbar; geprüfter Katalog wird angezeigt.',release:'Release-Notizen'},
 fr:{light:'Activer le thème clair',dark:'Activer le thème sombre',no:'Aucun résultat pour ces filtres.',live:'Flux publics actualisés dans ce navigateur',cached:'Instantané enregistré des flux publics affiché',fallback:'Sources en direct indisponibles ; catalogue vérifié affiché.',release:'Notes de version'},
 'pt-BR':{light:'Ativar tema claro',dark:'Ativar tema escuro',no:'Nenhum resultado para estes filtros.',live:'Feeds públicos atualizados neste navegador',cached:'Exibindo a cópia salva dos feeds públicos',fallback:'Fontes indisponíveis; exibindo o catálogo verificado.',release:'Notas da versão'},
 'zh-CN':{light:'切换浅色主题',dark:'切换深色主题',no:'没有符合筛选条件的结果。',live:'已在此浏览器更新公开信息源',cached:'正在显示已保存的公开信息快照',fallback:'实时来源不可用；正在显示已核验目录。',release:'版本说明'},
 ja:{light:'ライトテーマに切り替える',dark:'ダークテーマに切り替える',no:'条件に一致する結果はありません。',live:'このブラウザーで公開フィードを更新しました',cached:'保存済みの公開フィードを表示しています',fallback:'ライブ情報を取得できません。確認済みカタログを表示します。',release:'リリースノート'},
 ko:{light:'밝은 테마로 전환',dark:'어두운 테마로 전환',no:'이 필터에 맞는 결과가 없습니다.',live:'이 브라우저에서 공개 피드를 업데이트했습니다',cached:'저장된 공개 피드 스냅샷을 표시합니다',fallback:'실시간 출처를 사용할 수 없어 확인된 카탈로그를 표시합니다.',release:'릴리스 노트'},
 it:{light:'Attiva tema chiaro',dark:'Attiva tema scuro',no:'Nessun risultato con questi filtri.',live:'Feed pubblici aggiornati in questo browser',cached:'Visualizzata la copia salvata dei feed pubblici',fallback:'Fonti non disponibili; viene mostrato il catalogo verificato.',release:'Note di rilascio'}
 };
 const t=ui[lang]||ui.en;
 const toggle=document.querySelector('.theme-toggle');
 let saved=null;try{saved=localStorage.getItem('tpecka180-theme')}catch{}
 const setTheme=v=>{root.classList.toggle('theme-dark',v==='dark');toggle?.setAttribute('aria-label',v==='dark'?t.light:t.dark)};
 setTheme(saved||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
 toggle?.addEventListener('click',()=>{const v=root.classList.contains('theme-dark')?'light':'dark';setTheme(v);try{localStorage.setItem('tpecka180-theme',v)}catch{}});
 const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.topbar nav');
 menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
 nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu?.setAttribute('aria-expanded','false')}));
 document.querySelector('#language-select')?.addEventListener('change',e=>{location.href=e.target.value});
 const profileFilter=document.querySelector('#profile-filter');
 profileFilter?.addEventListener('change',()=>document.querySelectorAll('#resource-list .resource-card').forEach(el=>el.hidden=Boolean(profileFilter.value&&el.dataset.category!==profileFilter.value)));
 const projectFilter=document.querySelector('#project-filter'), topicFilter=document.querySelector('#topic-filter'), langFilter=document.querySelector('#article-language-filter'), platformFilter=document.querySelector('#platform-filter'), sortSelect=document.querySelector('#article-sort');
 const articleCards=()=>[...document.querySelectorAll('#article-list .article-list-card')];
 function sortArticles(){const box=document.querySelector('#article-list');if(!box)return;const items=articleCards();items.sort((a,b)=>sortSelect?.value==='title'?(a.dataset.title||'').localeCompare(b.dataset.title||'',lang,{sensitivity:'base'}):(b.dataset.date||'').localeCompare(a.dataset.date||''));items.forEach(el=>box.append(el))}
 function filterArticles(){sortArticles();let n=0;articleCards().forEach(el=>{const p=projectFilter?.value||'',topic=topicFilter?.value||'',language=langFilter?.value||'',platform=platformFilter?.value||'';const platforms=(el.dataset.platforms||'').split(/\s+/);const ok=(!p||el.dataset.project===p)&&(!topic||(el.dataset.search||'').toLowerCase().includes(topic.toLowerCase()))&&(!language||language==='en')&&(!platform||platforms.includes(platform));el.hidden=!ok;if(ok)n++});const count=document.querySelector('#article-count');if(count)count.textContent=String(n)}
 [projectFilter,topicFilter,langFilter,platformFilter,sortSelect].forEach(x=>x?.addEventListener('change',filterArticles));filterArticles();
 const q=document.querySelector('#site-search'), filter=document.querySelector('#search-filter'), results=document.querySelector('#search-results'), empty=document.querySelector('#empty-state');
 function search(){if(!results)return;const query=(q?.value||'').trim().toLocaleLowerCase();const category=filter?.value||'';results.replaceChildren();let found=0;if(query){document.querySelectorAll('.searchable').forEach(el=>{if(el.hidden)return;const text=(el.dataset.search||el.textContent||'').toLocaleLowerCase();const cat=el.dataset.category||el.dataset.kind||'';if(!text.includes(query)||(category&&category!=='project'&&cat&&cat!==category)||(category==='timeline'&&!el.classList.contains('timeline-item'))||(category==='project'&&!el.classList.contains('project-card')))return;const item=document.createElement('a');item.className='search-result';item.href=el.querySelector('a')?.href||'#';const meta=document.createElement('small');meta.textContent=el.classList.contains('project-card')?'PROJECT':el.classList.contains('article-list-card')?'PUBLICATION':el.classList.contains('timeline-item')?'TIMELINE':el.classList.contains('resource-card')?'PROFILE':'PUBLIC ITEM';const title=document.createElement('b');title.textContent=el.querySelector('h3,b')?.textContent||el.textContent.trim().slice(0,110);const desc=document.createElement('p');desc.textContent=el.querySelector('p')?.textContent||'';item.append(meta,title,desc);results.append(item);found++})}if(empty)empty.style.display=query&&!found?'block':'none';}
 q?.addEventListener('input',search);filter?.addEventListener('change',search);

})();;
(function TPECKA180_DEVTOOLS_MASCOT(){
 const key='tpecka180MascotShown';
 const scriptUrl=document.currentScript?.src||new URL('catalog.js',location.href).href;
 const artUrl=new URL('mascot-ascii.txt',scriptUrl).href;
 const greeting='Я TPECKA180 — создаю полную ересь (Введи TPECKA180 в консоли для повторного вызова ненужной ереси)';
 const wasShown=()=>{try{return sessionStorage.getItem(key)==='1'}catch{return Boolean(window.__tpeckaMascotShown)}};
 const markShown=()=>{try{sessionStorage.setItem(key,'1')}catch{window.__tpeckaMascotShown=true}};
 const show=(manual=false)=>{
  if(!manual&&(window.outerWidth-window.innerWidth<=160&&window.outerHeight-window.innerHeight<=160||wasShown()))return;
  markShown();
  fetch(artUrl).then(r=>r.ok?r.text():null).then(art=>{if(!art)return;console.log('%c'+art,'font-family: monospace; font-size: 9px; line-height: 1.05; color: #5b8ff9; font-weight: bold;');console.log('%c'+greeting,'font-family: monospace; font-size: 12px; color: #5b8ff9; font-weight: bold;')}).catch(()=>{});
 };
 const aliases=['TPECKA180','tpecka180','treska180'];
 for(const alias of aliases){
  Object.defineProperty(window,alias,{configurable:true,enumerable:false,get(){show(true);return 'TPECKA180 // Ересь вызвана.'}});
 }
 window.addEventListener('resize',show);show();
})();
