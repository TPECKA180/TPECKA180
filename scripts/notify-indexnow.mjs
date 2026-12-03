const key='d380a80c1e4f450e9bc6fa220c71c445';
const root='https://tpecka180.github.io/TPECKA180';
const locales=['','ru/','es/','de/','fr/','pt-br/','zh-cn/','ja/','ko/','it/'];
// These localized static pages surface synced posts and releases in rendered HTML.
// The workflow runs this only after a successful deployment.
const urls=locales.flatMap(locale=>[
 `${root}/${locale}`,
 `${root}/${locale}activity/`,
 `${root}/${locale}releases/`,
]);
const keyLocation=`${root}/${key}.txt`;
let failures=0;
for(const url of urls){
 const query=new URLSearchParams({url,key,keyLocation});
 try{
  const response=await fetch(`https://api.indexnow.org/indexnow?${query}`,{signal:AbortSignal.timeout(15000)});
  if(response.ok||response.status===202)console.log(`${response.status} ${url}`);
  else{failures++;console.warn(`${response.status} ${url}`)}
 }catch(error){failures++;console.warn(`${url}: ${error.message}`)}
}
if(failures)console.log(`IndexNow accepted ${urls.length-failures}/${urls.length} URL notifications.`);
