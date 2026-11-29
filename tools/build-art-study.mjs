// Art-only previews. Does not generate, simulate, or replace campaign levels.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'snacks/art-study');fs.mkdirSync(out,{recursive:true});
const colors={R:'#c6383f',B:'#3d8fe0',G:'#81c94b',Y:'#efc53f',P:'#e2449b'};
function candy(){
 const m=Array.from({length:36},()=>Array(36).fill('.'));
 for(let y=0;y<36;y++)for(let x=0;x<36;x++){
  if(x>=16&&x<=18&&y>=22&&y<=34)m[y][x]='Y';
  const dx=x-17,dy=y-13,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  if(r>11.7)continue;
  const swirl=Math.sin(a-r*.67+.7);
  m[y][x]=swirl>.40?'Y':swirl<-.25?'R':'P';
  if(r<1.5)m[y][x]='P';
  // A short, curved glint follows the candy shell.
  if(r>8.7&&r<9.6&&a>-2.75&&a<-1.72)m[y][x]='Y';
 }
 return m.map(row=>row.join(''));
}
function donut(){
 const m=Array.from({length:36},()=>Array(36).fill('.'));
 for(let y=0;y<36;y++)for(let x=0;x<36;x++){
  const dx=(x-17.5)/14.5,dy=(y-17.5)/12.8,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  if(r>1||r<.32+.025*Math.sin(a*3))continue;
  m[y][x]='Y';
  const rim=.86+.07*Math.sin(a*5+.4)+.025*Math.cos(a*3);
  if(r<rim&&r>.37+.025*Math.sin(a*4)){
   m[y][x]='P';
   // Three curling berry-sauce ribbons, each following the icing surface.
   const ribbon=Math.sin(a*3+r*6+Math.sin(a*2)*.7);
   if(ribbon>.70)m[y][x]='R';
  }
 }
 // Scattered small sugar glints rather than a repeated grid of sprinkles.
 for(const [cx,cy,angle] of [[10,10,-.5],[23,9,.6],[29,17,1.1],[23,26,-.8],[10,25,.5],[6,18,1.0]]){
  for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++){
   const u=(x-cx)*Math.cos(angle)+(y-cy)*Math.sin(angle),v=-(x-cx)*Math.sin(angle)+(y-cy)*Math.cos(angle);
   if(u*u/2.3+v*v/.6<=1&&m[y]?.[x]&&m[y][x]!=='.')m[y][x]='Y';
  }
 }
 return m.map(row=>row.join(''));
}
function pizza(){
 const m=Array.from({length:36},()=>Array(36).fill('.'));
 const tri=(x,y,a,b,c)=>{
  const side=(p,q)=>(x-q[0])*(p[1]-q[1])-(p[0]-q[0])*(y-q[1]);
  const s=[side(a,b),side(b,c),side(c,a)];return s.every(v=>v>=0)||s.every(v=>v<=0);
 };
 for(let y=0;y<36;y++)for(let x=0;x<36;x++){
  if(!tri(x,y,[4,5],[32,12],[12,33]))continue;
  m[y][x]='Y';
  const cheeseTop=8+(x-5)*.26+.65*Math.sin(x*.65);
  if(y>cheeseTop&&tri(x,y,[6,7],[30,13],[12,31])){
   m[y][x]='R';
   // Melted cheese makes adjoining lobes and curved edges over the sauce.
   const blobs=[[12,13,6,3.9],[23,15,5.4,3.3],[15,21,5.7,4.2],[13,27,2.8,3.5]];
   for(const [cx,cy,rx,ry] of blobs)if(((x-cx)/rx)**2+((y-cy)/ry)**2<1+.1*Math.sin(x+y))m[y][x]='Y';
  }
 }
 for(const [cx,cy,r] of [[12,14,2.8],[23,15,2.4],[15,23,2.8]]){
  for(let y=0;y<36;y++)for(let x=0;x<36;x++)if(m[y][x]!=='.'&&Math.hypot(x-cx,y-cy)<r+.18*Math.sin(x*2+y))m[y][x]='R';
 }
 for(const [cx,cy] of [[19,12],[11,21],[19,20]]){
  for(let y=0;y<36;y++)for(let x=0;x<36;x++){
   const dx=(x-cx)/2.5,dy=(y-cy)/1.7,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
   if(m[y][x]!=='.'&&r>.55&&r<1.05&&a>-.9&&a<2.4)m[y][x]='G';
  }
 }
 return m.map(row=>row.join(''));
}
const original=JSON.parse(fs.readFileSync(path.join(root,'snacks/levels.json'),'utf8'));
const studies=[{name:'棒棒糖',key:'lollipop',map:candy(),index:0,note:'连续旋涡绕向中心，色带宽度随半径变化。'},
 {name:'甜甜圈',key:'donut',map:donut(),index:4,note:'起伏糖霜边缘、弧形莓酱和分散糖粒。'},
 {name:'披萨',key:'pizza',map:pizza(),index:6,note:'融化芝士、圆形配料与弯曲青椒形成自然色区。'}];
const svg=map=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" shape-rendering="crispEdges">'+map.flatMap((row,y)=>[...row].flatMap((c,x)=>c==='.'?[]:[`<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[c]}"/>`])).join('')+'</svg>';
for(const item of studies){fs.writeFileSync(path.join(out,item.key+'.svg'),svg(item.map));fs.writeFileSync(path.join(out,item.key+'-before.svg'),svg(original[item.index].map));}
fs.writeFileSync(path.join(out,'maps.json'),JSON.stringify(studies.map(({name,key,map})=>({name,key,map})),null,2)+'\n');
const cards=studies.map(s=>`<section><header><h2>${s.name}</h2><p>${s.note}</p></header><div class="pair"><figure><img src="${s.key}-before.svg" alt="${s.name}原网格分区"><figcaption>原版 · 网格切色</figcaption></figure><figure><img src="${s.key}.svg" alt="${s.name}自然分区草图"><figcaption>新版 · 食物结构分区</figcaption></figure></div></section>`).join('');
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>食物图案 · 自然分区草图</title><style>*{box-sizing:border-box}body{margin:0;background:#faf3e8;color:#49312d;font:16px/1.65 system-ui}main{max-width:900px;margin:auto;padding:30px 20px}h1{font-size:30px;margin-bottom:10px}h2{margin:0}p{color:#806253;margin-top:4px}section{background:#fffdf7;border:1px solid #e4d2bc;border-radius:20px;padding:22px;margin-top:22px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0}img{width:100%;background:#f1e4d2;border-radius:14px;image-rendering:pixelated}figcaption{padding:8px 0;color:#806253;font-size:14px}small{color:#9d5d48}footer{margin-top:28px;color:#806253;font-size:14px}@media(max-width:500px){main{padding:20px 14px}section{padding:16px}.pair{gap:10px}h1{font-size:26px}figcaption{font-size:12px}}</style><main><small>ART STUDY / 36 × 36</small><h1>让颜色长在食物上</h1><p>三张自然分区美术草图，保留游戏现有颜色。<br>仅用于确认视觉方向，尚未生成可玩关卡或验证难度。</p>${cards}<footer>当前二十关保持原样。风格确认后，再调整连通结构、队列与难度，制作正式关卡。<br><a href="../">返回当前二十关</a></footer></main></html>`);
console.log('Wrote three art-only comparisons to snacks/art-study/');
