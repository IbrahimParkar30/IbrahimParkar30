import {readFileSync,writeFileSync} from 'node:fs';
const read=path=>readFileSync(path,'utf8');
const installer=process.argv[2]?read(process.argv[2]):'';
const {username,fullName,location}=JSON.parse(read('profile/config.json'));
const avatar=process.argv[3]?readFileSync(process.argv[3]).toString('base64'):'';
const github='https://github.com/'+username+'/'+username;
const url=github+'/edit/main/.github/workflows/profile-cards.yml';
const content=read('README.md').replace(/<picture><source [^>]+><img (.*?) src="\.\/profile\/cards\/(.+?)-light.svg"><\/picture>/g,(_,attrs,id)=>{
  const card=mode=>readFileSync('profile/cards/'+id+'-'+mode+'.svg').toString('base64');
  return `<img ${attrs} data-dark="${card('dark')}" data-light="${card('light')}">`;
});
const setup=installer?`<details><summary>Update on GitHub</summary>
<section><h2>Update your profile cards</h2>
<p>The update uses your existing profile repository and keeps the daily refresh. The preview shows sample activity. GitHub will fetch your public activity when you commit.</p>
<ol><li><button id="copy">Copy workflow</button> <span id="feedback" role="status"></span></li>
<li><a target="_blank" rel="noopener" href="${url}">Open the GitHub file editor</a> and check the path is <code>.github/workflows/profile-cards.yml</code>.</li>
<li>Replace all the existing text with the copied workflow and choose <b>Commit changes</b>. Check <a target="_blank" rel="noopener" href="${github}/actions">Actions</a> for the update.</li></ol>
<label for="workflow">Review or copy manually</label><textarea id="workflow" spellcheck="false" readonly>${installer.replaceAll('&','&amp;').replaceAll('<','&lt;')}</textarea>
</section></details>`:'';
const html=`<!doctype html><html lang="en"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${username} · Profile preview</title>
<style>
*{box-sizing:border-box}body{--bg:#0d1117;--text:#e6edf3;--muted:#9ba6b1;--line:#30363d;--active:#69ceff;margin:0 auto;padding:0 14px 30px;max-width:1230px;color:var(--text);background:var(--bg);font:14px/1.6 system-ui,sans-serif}
body.light{--bg:white;--text:#1f2328;--muted:#59636e;--line:#d1d9e0;--active:#126a96}
header,nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap}header{margin:20px 0 16px;justify-content:space-between}strong{font:600 14px monospace}
button,summary{cursor:pointer;font:600 13px system-ui;background:transparent;color:var(--muted);padding:8px 12px;border:1px solid var(--line);border-radius:8px}
button[aria-pressed=true],summary,#copy{color:var(--active);border-color:currentColor}summary{list-style:none}
details[open] summary{border-style:dashed}section{padding:10px 22px 20px;background:var(--bg);border:1px solid var(--line);border-radius:15px;max-width:896px;margin-bottom:12px}
a{color:var(--active)}li{margin:10px 0}textarea{width:100%;height:125px;color:inherit;background:inherit;border:1px solid var(--line);padding:10px}
main{border:1px solid var(--line);border-radius:8px;padding:clamp(6px,2.7vw,24px)}
main p{margin:0 0 10px;line-height:0;font-size:0;display:flex;align-items:center;justify-content:space-between;gap:1%}main p:last-child{margin:0}
main a{display:contents}img{height:auto;display:block;max-width:100%}main a:focus-visible img{outline:2px solid var(--active)}
@media(max-width:650px){header{margin:10px 0}button,summary{padding:7px;font-size:12px}main p{margin-bottom:7px}body{padding:0 5px 10px}}
header{padding-bottom:15px;border-bottom:1px solid var(--line);margin-bottom:24px}
.layout{display:grid;grid-template-columns:24% minmax(0,1fr);gap:26px}
aside img{border-radius:50%;border:1px solid var(--line);width:100%}
aside h1{line-height:1.25;margin:16px 0 0;font-size:25px;letter-spacing:-.5px}
aside a{font-size:20px;color:var(--muted);text-decoration:none;font-weight:350}
aside a:hover{text-decoration:underline}aside div{margin-top:16px;color:var(--muted);display:flex;align-items:center;gap:7px}
small{display:block;margin-bottom:18px;font:12px monospace;color:var(--muted)}main{min-width:0}
@media(max-width:850px){.layout{grid-template-columns:1fr;gap:12px}aside{display:flex;align-items:center;gap:16px}aside img{width:76px}aside h1{margin:0;font-size:21px}aside a{font-size:16px}aside div{display:none}header{margin:12px 0}small{margin-bottom:10px}}
</style>
<header><strong>Profile preview</strong>
<nav><button id="dark" aria-pressed="true">Dark</button><button id="light" aria-pressed="false">Light</button><button id="still" aria-pressed="false">Still</button><div id="setup"></div></nav></header>
${setup}
<div class="${avatar?'layout':''}">
${avatar?`<aside><img src="data:image/png;base64,${avatar}" alt="GitHub avatar"><article><h1>${fullName}</h1><a href="${github}">${username}</a><div><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>${location||''}</div></article></aside>`:''}
<main><small>${username} / README.md</small>${content}</main></div>
<script>
const el=id=>document.getElementById(id);
let mode='dark',still=matchMedia('(prefers-reduced-motion:reduce)').matches;
function show(){
 document.body.className=mode;
 for(const k of ['dark','light','still'])el(k).setAttribute('aria-pressed',k==='still'?still:k===mode);
 for(const img of document.querySelectorAll('main img')){
  let data=img.dataset[mode];
  if(still)data=btoa(atob(data).replace('</style>','*{animation:none!important}</style>'));
  img.src='data:image/svg+xml;base64,'+data;
 }
}
el('dark').onclick=()=>{mode='dark';show()};
el('light').onclick=()=>{mode='light';show()};
el('still').onclick=()=>{still=!still;show()};
if(el('copy')){
 const details=document.querySelector('details');
 el('setup').appendChild(details);
 const section=details.querySelector('section');
 document.querySelector('header').after(section);section.hidden=true;
 details.ontoggle=()=>section.hidden=!details.open;
 el('copy').onclick=async()=>{
   const field=el('workflow');
   try{await navigator.clipboard.writeText(field.value);el('feedback').textContent='Copied';}
   catch(e){field.focus();field.select();el('feedback').textContent=document.execCommand('copy')?'Copied':'Press Ctrl+C or Cmd+C to copy.'}
 };
}
show();
</script></html>`;
writeFileSync('preview.html',html);
console.log('Open preview.html in your browser.');
