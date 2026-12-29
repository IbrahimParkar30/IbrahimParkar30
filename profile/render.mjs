import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import * as icons from 'simple-icons';
import subsetFont from 'subset-font';
import {sample,streaks,percentages} from './data.mjs';

const local=path=>new URL(path,import.meta.url);
const json=async path=>JSON.parse(await readFile(local(path),'utf8'));
const cfg=await json('config.json');
const optional=err=>{if(err.code!=='ENOENT')throw err;};
let data=await json('data/github.json').catch(optional);
if(!data||data.login!==cfg.username) data=sample();
const photo=await readFile(local(cfg.photo.file)).catch(optional);
async function portrait(){
  if(!photo) return json('portrait.json');
  let img=sharp(photo).rotate().flatten({background:'white'});
  if(cfg.photo.crop) img=img.extract(cfg.photo.crop);
  const pixels=await img.resize(40,40,{fit:'cover'}).greyscale().raw().toBuffer();
  return Array.from({length:40},(_,y)=>Array.from(pixels.subarray(y*40,y*40+40),v=>
    v>=cfg.photo.background?0:Math.min(7,1+Math.floor(7*v/cfg.photo.background))).join(''));
}
const face=await portrait();
const font=await readFile(local('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2'));
const fonts=new Map();
const logos=await json('logos.json');
const themes={
  dark:{tile:'#211112',bg:'#140A0B',line:'#2E1A1C',text:'#FBF3EC',sub:'#A98F8B',
    q:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'],
    portrait:['#24100F','#540e14','#851218','#b91a22','#ec363e','#ff6565','#ff9a8c','#ffd6c2'],
    langs:['#ff565b','#ff9c86','#be2732','#f6cbb7','#82303b']},
  light:{tile:'#F4E6E1',bg:'#FBF3EC',line:'#EAD3CC',text:'#1E0B0C',sub:'#7A5E5A',
    q:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],
    portrait:['#F1E2DD','#50080c','#790d11','#ab1016','#d82e33','#f56b65','#ff9783','#ffc5b3'],
    langs:['#e1141a','#f58272','#94141b','#e9b395','#67252d']}
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const round=v=>Math.round(v*100)/100;
const group=(body,delay=0,fx='pop')=>`<g class="${fx}" style="animation-delay:${round(delay)}s">${body}</g>`;
const rect=(x,y,w,h,fill,r=3,stroke='none')=>`<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const sq=(x,y,s,c,r=3)=>rect(x,y,s,s,c,r);
const line=(x,y,w,h,c)=>rect(x,y,w,h,c,0);
const path=(d,c,width=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
let t,q,theme,chars,accent;
function txt(x,y,str,size=24,c=t.text,anchor='start',max=1300){
  chars+=str;
  return `<text x="${x}" y="${y}" font-size="${round(Math.min(size,max/(.605*str.length)))}" fill="${c}" text-anchor="${anchor}">${esc(str)}</text>`;
}
const fallback={
  pulse:'M2 12h5l3-8 4 16 3-8h5',
  windows:'M2 5l20-3v20L2 19zM2 12h20M11 4v16',
  shell:'M5 3h17l-3 18H2zM8 8l5 4-6 4M13 16h3',
  mail:'M2 5h20v14H2zM2 6l10 8L22 6',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  arrow:'M5 19L19 5M6 5h13v13',
  user:'M5 21v-2a7 6 0 0 1 14 0v2M16 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 3l-4 18'
};
function icon(key,x,y,size,color){
  const item=icons['si'+key];
  return `<g transform="translate(${x} ${y}) scale(${size/24})">`+(item?`<path fill="${color}" d="${item.path}"/>`:path(fallback[key]||fallback.code,color,1.8))+'</g>';
}
const patterns={
  log:['10001','10001','11111','10000','10000'],stack:['11011','11011','00000','11011','11011'],
  stats:['00001','00101','00101','10101','10101'],langs:['11111','11101','11100','10000','10111'],
  year:['00100','01110','11111','11111','01110'],project:['11000','11111','10001','10001','11111'],
  pulse:['000000000','000100000','000100000','000100100','110010101','001010010','000010000','000010000','000000000'],
  shield:['000010000','001111100','110000011','100010001','100111001','010010010','010000010','001000100','000111000'],
  mail:['000000000','111111111','110000011','101000101','100101001','100010001','100000001','111111111','000000000'],
  lock:['000111000','001000100','001000100','011111110','011101110','011101110','011111110','011111110','000000000']
};
function mosaic(key,x,y,step,bg=false){
  const rows=patterns[key]||patterns.project;
  return rows.map((row,j)=>[...row].map((v,i)=>v==='1'?group(sq(x+step*i,y+step*j,step-1.5,(i+j)%4===0?q[3]:accent,1.3),(i+j)*.05):bg?sq(x+step*i,y+step*j,step-1.5,q[0],1.3):'').join('')).join('');
}
function heading(key,title,width=1280,info=''){
  const labels={log:'about',stack:'stack',stats:'stats',langs:'languages',year:'contributions',project:'projects'};
  const label=labels[key]||title;
  const caption=key==='log'?'git log --graph':key==='stack'?'ls ~/tools':key==='project'?'selected repositories':'';
  return group(sq(36,37,14,accent,2)+txt(63,54,label,28),.06,'fade')+
    (caption?group(txt(63+label.length*17+20,53,caption,21,t.sub),.18,'fade'):'')+
    (info?group(txt(width-36,53,info,19,t.sub,'end'),.22,'fade'):'');
}
function style(embedded){
  return `@font-face{font-family:JB;src:url(data:font/woff2;base64,${embedded}) format("woff2")}
text{font-family:JB,monospace;font-variant-ligatures:none}
@keyframes pop{0%,100%{opacity:0;transform:scale(.4)}3%{opacity:1;transform:scale(1.06)}5%,83%{opacity:1;transform:scale(1)}87%{opacity:0;transform:scale(.4)}}
@keyframes fade{0%,86%,100%{opacity:0}4%,83%{opacity:1}}
@keyframes drop{0%{opacity:0;transform:translateY(-50px)}3%,80%{opacity:1;transform:translateY(0)}86%,100%{opacity:0;transform:translateY(6px)}}
@keyframes flip{0%,88%,100%{opacity:0;transform:scaleX(0)}5%,83%{opacity:1;transform:scaleX(1)}}
@keyframes draw{0%,87%,100%{transform:scaleY(0)}4%,83%{transform:scaleY(1)}}
@keyframes noise{0%,6%,100%{opacity:.85}12%,89%{opacity:0}}
@keyframes glint{0%,16%,26%,100%{opacity:0}21%{opacity:.85}}
@keyframes light{0%,80%,100%{opacity:0}1%,77%{opacity:1}}
.noise,.glint{opacity:0}
@media (prefers-reduced-motion:no-preference){
.pop,.fade,.flip,.draw,.drop,.noise,.glint,.light{transform-box:fill-box;transform-origin:center;animation:pop 13s ease-in-out infinite backwards}
.fade{animation-name:fade}.flip{animation-name:flip}.draw{animation-name:draw;transform-origin:top}.drop{animation-name:drop}.noise{animation-name:noise}.glint{animation-name:glint}.light{animation-name:light}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;
}
const manifest=[];
async function card(id,width,height,alt,draw,href=''){
  chars='';
  const body=draw();
  const glyphs=[...new Set(chars)].sort().join('');
  if(!fonts.has(glyphs)) fonts.set(glyphs,(await subsetFont(font,glyphs,{targetFormat:'woff2'})).toString('base64'));
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${esc(alt)}</title><style>${style(fonts.get(glyphs))}</style><rect x="1" y="1" width="${width-2}" height="${height-2}" rx="17" fill="${t.bg}" stroke="${t.line}" stroke-width="2"/>${body}</svg>`;
  await writeFile(local(`cards/${id}-${theme}.svg`),svg);
  if(theme==='dark')manifest.push({id,alt,href});
}
// Each letter is seven 5-bit rows.
const alphabet={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
 D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
 G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
 J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
 V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31]
};
function header(){
  let out='',pixels='',sparkle='',noise='';
  for(let n=0;n<=78;n++){
    let band='';
    for(let i=0;i<40;i++){
      const j=n-i;
      if(j<0||j>=40)continue;
      band+=sq(32+i*9,31+j*9,8.08,t.portrait[+face[j][i]],1.3);
    }
    out+=group(band,n*.014,'fade');
  }
  const name=cfg.name.toUpperCase();
  if(!/^[A-Z]{1,8}$/.test(name))throw Error('Use 1 to 8 letters for name');
  const cols=name.length*6-1,step=Math.min(21,814/(cols+2)),start=433;
  let seed=811;
  for(let i=-1;i<=cols;i++){
    let lit='',random='';
    for(let j=-1;j<8;j++){
      const x=start+(i+1)*step,y=155+(j-3.5)*step;
      const tone=(seed=seed*16807%2147483647)%12;
      out+=sq(x,y,step-2.65,tone<4?t.tile:q[0],2.7);
      if(tone>6)random+=sq(x,y,step-2.65,q[tone>10?3:tone>8?2:1],2.7);
      if(i>=0&&i<cols&&j>=0&&j<7&&i%6<5 && alphabet[name[Math.floor(i/6)]][j]&(16>>(i%6))){
        lit+=sq(x,y,step-2.2,j<4?accent:q[3],2.5);
      }
    }
    const offset=1.02*(i+1)/cols;
    noise+=group(random,offset,'noise');
    pixels+=group(lit,.4+offset);
    sparkle+=group(lit.replaceAll(accent,t.text).replaceAll(q[3],t.text),offset,'glint');
  }
  return out+noise+pixels+sparkle+
    group(txt(435,313,cfg.role,36,t.text,'start',805),.8,'fade')+
    group(icon('user',435,347,25,accent)+txt(475,368,cfg.fullName,24,t.sub,'start',308)+
      (cfg.location?icon('pin',808,347,25,accent)+txt(848,368,cfg.location,24,t.sub,'start',397):''),1.0,'fade');
}
function about(){
  let out=heading('log','about');
  cfg.about.forEach(([msg,date],i)=>{
    const y=108+i*54,delay=.22+.36*i;
    const hash=createHash('sha256').update(msg).digest('hex').slice(0,7);
    if(i)out+=group(rect(48,y-64,4,56,q[2],1),delay-.34,'draw');
    out+=group(sq(41,y-17,18,i?q[2]:accent,4)+txt(83,y,hash,21,t.sub)+
      (!i?txt(202,y,'(HEAD -> main)',21,accent):'')+
      txt(i?202:403,y,msg,23,t.text,'start',i?878:677)+txt(1242,y,date,20,t.sub,'end'),delay,'fade');
  });
  return out;
}
function stack(){
  return heading('stack','stack')+cfg.stack.map(([name,key],i)=>{
    const x=34+153*(i%8),y=83+134*Math.floor(i/8);
    const logo=key==='Gnubash'&&theme==='dark'?logos.BashDark:logos[key];
    const mark=logo
      ? '<image x="'+(x+43)+'" y="'+(y+19)+'" width="54" height="54" href="data:image/png;base64,'+logo+'"/>'
      : icon(key,x+43,y+19,54,theme==='dark'?'#f1f5fa':'#152436');
    return group(rect(x,y,140,121,t.tile,10)+mark+txt(x+70,y+103,name,20,t.text,'middle',126),i*.073,'flip');
  }).join('');
}
const sampleTag=data.sample?'Sample data':'';
const metrics=['commits','prs','issues','stars','repos'];
const labels=['Commits','PRs','Issues','Stars','Repos'];
const compact=n=>new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(n);
function stats(){
  const vals=metrics.map(k=>data.stats[k]),max=Math.max(1,...vals);
  let out=heading('stats','GitHub stats',630,sampleTag||data.stats.followers+' followers');
  vals.forEach((v,i)=>{
    const x=88+i*114,rows=Math.ceil(Math.log1p(v)/Math.log1p(max)*10);
    for(let j=0;j<rows;j++)
      out+=times(4,k=>group(sq(x-36+19*k,306-j*19,16,q[1+Math.floor(j*3/Math.max(1,rows-1))]),.18*i+.075*j+.022*k,'drop'));
    out+=group(txt(x,305-rows*19,compact(v),30,t.text,'middle',108)+txt(x,359,labels[i],21,t.sub,'middle'),.22+i*.18+.066*rows,'fade');
  });
  return out+txt(315,402,'Past year   /   stars & repos today',18,t.sub,'middle');
}
const languages=percentages(data.languages);
function languageChart(){
  let out=heading('langs','Languages',630,sampleTag);
  const cells=languages.flatMap(({pct},i)=>Array(pct).fill(i));
  out+=times(100,i=>group(sq(37+27*(i%10),99+27*Math.floor(i/10),23,t.langs[cells[i]]||q[0],4),.018*i));
  if(!languages.length) out+=txt(350,231,'No code yet',24,t.sub);
  languages.forEach(({name,pct},i)=>{
    const y=141+46*i+(5-languages.length)*23;
    out+=group(sq(339,y-17,17,t.langs[i])+txt(369,y,name,22,t.text,'start',159)+
      txt(594,y,pct?pct+'%':'<1%',22,t.sub,'end'),.3+i*.22,'fade');
  });
  return out+txt(315,402,'1 square = 1% of code by bytes',18,t.sub,'middle');
}
const {days}=data,{best,current,sum}=streaks(days);
function date(str,year=false){
  return new Date(str).toLocaleDateString('en-US',{month:'short',day:'numeric',year:year?'numeric':undefined,timeZone:'UTC'});
}
function span(run){
  return !run.length?'No active days':run.length===1?date(run[0],true):date(run[0])+' - '+date(run.at(-1));
}
function calendar(){
  const start=new Date(days[0][0]).getUTCDay(), ncols=Math.ceil((days.length+start)/7);
  const step=835/ncols;
  let out=heading('year','contributions',1280,sampleTag||date(days[0][0],true)+' - '+date(days.at(-1)[0],true));
  let lastMonth=-4;
  const peak=Math.max(1,...days.map(d=>d[1]));
  days.forEach(([iso,n],i)=>{
    const col=Math.floor((i+start)/7),row=(i+start)%7,x=89+col*step,y=145+row*step;
    if(iso.endsWith('-01')&&col>lastMonth+2&&col<=ncols-2){
      out+=txt(round(x),124,new Date(iso).toLocaleDateString('en-US',{timeZone:'UTC',month:'short'}),17,t.sub);
      lastMonth=col;
    }
    const shade=n?Math.min(4,Math.ceil(4*Math.sqrt(n/peak))):0;
    out+=group(sq(x,y,step-2.9,q[shade],2.7),.017*col+.033*row);
    const idx=best.indexOf(iso);
    if(idx>=0)out+=group(rect(x,y,step-2.9,step-2.9,accent,2.7,t.text),1.18+1.16*idx/best.length,'light');
  });
  ['Mon','Wed','Fri'].forEach((s,i)=>out+=txt(34,round(157+(1+2*i)*step),s,17,t.sub));
  out+=rect(36,295,15,15,accent,3,t.text)+txt(64,309,'Longest streak',19,t.sub)+txt(687,309,'Less',18,t.sub)+
    times(5,i=>sq(743+i*23,294,17,q[i]))+txt(868,309,'More',18,t.sub);
  out+=line(954,91,1,233,t.line);
  [[sum,'total',date(days[0][0],true)+' - '+date(days.at(-1)[0],true)],[current.length,'current',span(current)],[best.length,'longest',span(best)]].forEach(([v,key,when],i)=>{
    const y=123+i*82;
    out+=group(txt(986,y,compact(v)+(i?'d':''),32,i===2?accent:t.text,'start',106)+txt(1244,y,key,20,t.sub,'end')+
      txt(986,y+29,when,18,t.sub,'start',258),.4+i*.35,'fade');
  });
  return out;
}
function wrap(text,n){
  const rows=[''];
  for(const word of text.split(/\s+/)){
    if((rows.at(-1)+' '+word).trim().length>n&&rows.at(-1))rows.push('');
    rows[rows.length-1]=(rows.at(-1)+' '+word).trim();
  }
  return rows;
}
function project(p){
  const colors=Object.fromEntries(languages.map(({name},i)=>[name,t.langs[i]]));
  let out=mosaic(p.icon,34,28,7,false)+group(txt(114,67,p.name,29,t.text,'start',436)+icon('arrow',563,38,31,t.sub),.17,'fade');
  const rows=wrap(p.description,40);
  if(rows.length>3)throw Error('Shorten project description for '+p.name);
  rows.forEach((s,i)=>out+=group(txt(34,125+i*31,s,23,t.sub,'start',563),.36+i*.13,'fade'));
  out+=group(`<circle cx="44" cy="220" r="8" fill="${colors[p.language]||accent}"/>`+txt(64,228,p.language,21),.75,'fade');
  let right=597;
  [...p.tags].reverse().forEach((tag,i)=>{
    const w=tag.length*11.6+27;right-=w;
    out+=group(rect(right,201,w,38,t.tile,6)+txt(round(right+w/2),227,tag,19,t.text,'middle'),.88+.13*i);
    right-=11;
  });
  return out;
}
function footer(){
  return group(txt(36,59,'$',27,accent)+txt(70,59,'git push origin main',27),0,'fade')+
    times(61,i=>group(sq(36+i*19.9,87,15.5,q[i<12?2:i<38?3:4]),.028*i))+
    group(txt(1243,59,'Everything up-to-date',24,t.sub,'end'),1.86,'fade');
}
await mkdir(local('cards/'),{recursive:true});
for(theme of ['dark','light']){
  t=themes[theme]; q=t.q;accent=theme==='dark'?q[4]:q[3];
  const prefix=sampleTag?sampleTag+' - ':'';
  await card('header',1280,420,[cfg.fullName,cfg.role,cfg.location].filter(Boolean).join(' | '),header);
  await card('about',1280,89+54*cfg.about.length,'About: '+cfg.about.map(a=>a.join(' - ')).join('. '),about);
  await card('stack',1280,102+134*Math.ceil(cfg.stack.length/8),'Tools: '+cfg.stack.map(a=>a[0]).join(', '),stack);
  await card('stats',630,432,prefix+metrics.map((k,i)=>labels[i]+': '+data.stats[k]).join(', '),stats);
  await card('languages',630,432,prefix+'Languages: '+languages.map(r=>r.name+' '+r.pct+'%').join(', '),languageChart);
  await card('streak',1280,361,prefix+sum+' contributions. Current streak: '+current.length+(current.length===1?' day':' days')+'. Longest: '+best.length+(best.length===1?' day.':' days.'),calendar);
  await card('projects',1280,86,'Selected projects',()=>heading('project','projects'));
  for(const [i,p] of cfg.projects.entries())await card('project-'+(i+1),630,268,p.name+' - '+p.description,()=>project(p),p.url);
  const w=Math.floor(1230/cfg.links.length);
  for(const [i,[label,key,url]] of cfg.links.entries()){
    await card('link-'+(i+1),w,78,label,()=>{
      const x=Math.round(w/2-label.length*7.5-25);
      return group(icon(key,x,21,36,key==='Youtube'?'#ff373c':t.text)+txt(x+50,48,label,25),.18*i,'flip');
    },url);
  }
  await card('footer',1280,137,'git push origin main - Everything up-to-date',footer);
}
function picture({id,alt,href}){
  const width=id.startsWith('link-')?(cfg.links.length===4?23:Math.floor(97/cfg.links.length)):['stats','languages'].includes(id)||id.startsWith('project-')?49:100;
  const src='profile/cards/'+id;
  const image=`<picture><source media="(prefers-color-scheme: dark)" srcset="./${src}-dark.svg"><img width="${width}%" alt="${esc(alt)}" src="./${src}-light.svg"></picture>`;
  if(!href)return image;
  if(!/^(https:\/\/|mailto:)/.test(href))throw Error('Use an HTTPS or mailto link.');
  return `<a href="${esc(href)}">${image}</a>`;
}
const rows=[[0],cfg.links.map((_,i)=>11+i),[1],[2],[3,4],[5],[6],[7,8],[9,10],[manifest.length-1]];
const readme=rows.map(row=>'<p align="center">\n'+row.map(i=>picture(manifest[i])).join('\n')+'\n</p>').join('\n\n')+'\n';
await writeFile(local('../README.md'),readme);
console.log('Rendered '+manifest.length*2+' SVGs and README.md. '+(sampleTag||'GitHub data'));
