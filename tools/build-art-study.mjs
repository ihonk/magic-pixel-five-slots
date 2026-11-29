// Art-only asset build. Never loads game, worker, solver or verification code.
import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {foods,drawFood} from './snack-art-natural.mjs';
import {drawFood as drawOriginal} from './snack-art.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'snacks/art-study');fs.mkdirSync(out,{recursive:true});
const colors={R:'#c6383f',B:'#3d8fe0',G:'#81c94b',Y:'#efc53f',P:'#e2449b'};
const original=foods.map(([,key],index)=>({map:drawOriginal(key,index<5?0:index<10?1:2)}));
const notes={lollipop:'连续旋涡绕向中心，色带宽度随半径变化。',popsicle:'果浆与奶油在冰棒中弯曲交融。',onigiri:'圆润饭团、海苔折边与梅子馅。',fries:'保留薯条轮廓，纸盒改用弧形标记。',donut:'起伏糖霜边缘、弧形莓酱和分散糖粒。',cupcake:'堆叠奶油、弧形莓酱和卷曲纸杯装饰。',pizza:'融化芝士、圆形配料与弯曲青椒。',burger:'圆拱面包、起伏生菜和自然垂落的芝士。',hotdog:'椭圆香肠配弯曲芥末酱。',waffle:'错落圆角凹窝与流动糖浆。',cake:'波浪夹层、奶油滴落与草莓。',icecream:'不同口味的圆润冰淇淋球和滴落边缘。',sushi:'椭圆切面、饭粒与海苔包裹层。',bun:'顶部聚拢的弯曲褶皱。',corn:'错落圆润玉米粒与弯曲叶片。',hawthorn:'独立糖球配弧形糖衣高光。',cookie:'自然饼干边缘与大小不同的巧克力块。',pudding:'焦糖淋面、滴落酱汁与弧形反光。',popcorn:'圆润爆米花与纸盒旋纹。',takoyaki:'酱汁斑块、弧形蛋黄酱与海苔碎。'};
const studies=foods.map(([name,key],index)=>({name,key,map:drawFood(key,index<5?0:index<10?1:2),index,note:notes[key]}));
const svg=map=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" shape-rendering="crispEdges">'+map.flatMap((row,y)=>[...row].flatMap((c,x)=>c==='.'?[]:[`<rect x="${x}" y="${y}" width="1" height="1" fill="${colors[c]}"/>`])).join('')+'</svg>';
for(const item of studies){fs.writeFileSync(path.join(out,item.key+'.svg'),svg(item.map));fs.writeFileSync(path.join(out,item.key+'-before.svg'),svg(original[item.index].map));}
fs.writeFileSync(path.join(out,'maps.json'),JSON.stringify(studies.map(({name,key,map})=>({name,key,map})),null,2)+'\n');
// Dependency-free PNG overview, rendered directly from the same pixel maps.
const width=1000,height=800,rgb=Buffer.alloc(width*height*3);
for(let i=0;i<rgb.length;i+=3){rgb[i]=250;rgb[i+1]=243;rgb[i+2]=232;}
function block(x,y,w,h,color){const c=color.match(/../g).map(v=>parseInt(v,16));for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const p=(yy*width+xx)*3;rgb[p]=c[0];rgb[p+1]=c[1];rgb[p+2]=c[2];}}
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
for(const [i,item] of studies.entries()){
 const ox=i%5*200+26,oy=Math.floor(i/5)*200+8;
 item.map.forEach((row,y)=>[...row].forEach((c,x)=>{if(colors[c])block(ox+x*4,oy+y*4,4,4,colors[c].slice(1));}));
 [...String(i+1).padStart(2,'0')].forEach((n,j)=>[...digits[Number(n)]].forEach((bit,k)=>{if(bit==='1')block(ox+j*10+k%3*2,oy+156+Math.floor(k/3)*2,2,2,'806253');}));
}
function crc(buffer){let c=0xffffffff;for(const b of buffer){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(type,data){const t=Buffer.from(type),size=Buffer.alloc(4),sum=Buffer.alloc(4);size.writeUInt32BE(data.length);sum.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([size,t,data,sum]);}
const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
const scan=Buffer.alloc(height*(width*3+1));for(let y=0;y<height;y++)rgb.copy(scan,y*(width*3+1)+1,y*width*3,(y+1)*width*3);
fs.writeFileSync(path.join(out,'comparison.png'),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(scan)),chunk('IEND',Buffer.alloc(0))]));
const cards=studies.map(s=>`<article><header><span class="number">${String(s.index+1).padStart(2,'0')}</span><h2>${s.name}</h2></header><div class="pair"><figure><img src="${s.key}-before.svg" alt="${s.name}原分区"><figcaption>原版</figcaption></figure><figure><img src="${s.key}.svg" alt="${s.name}自然分区新版"><figcaption>新版</figcaption></figure></div><p>${s.note}</p></article>`).join('');
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>20 张食物图案 · 自然分区</title><style>*{box-sizing:border-box}body{margin:0;background:#faf3e8;color:#49312d;font:16px/1.65 system-ui}main{max-width:1120px;margin:auto;padding:36px 24px}h1{font-size:34px;margin-bottom:10px}.intro{max-width:760px}.intro p{color:#806253}.notice{padding:12px 18px;background:#f1e4d2;border-radius:12px;color:#79543e;font-size:14px}.gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:28px}article{background:#fffdf7;border:1px solid #e4d2bc;border-radius:20px;padding:20px}article header{display:flex;align-items:center;gap:10px;margin-bottom:14px}h2{font-size:21px;margin:0}.number{font-size:13px;color:#a7684b}article p{font-size:14px;color:#806253;margin:8px 0 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}figure{margin:0}img{width:100%;background:#f1e4d2;border-radius:12px;image-rendering:pixelated}figcaption{padding:4px 0;color:#806253;font-size:13px}small{color:#9d5d48;letter-spacing:2px}footer{margin-top:28px;color:#806253;font-size:14px}a{color:#9a4337}@media(max-width:650px){main{padding:24px 14px}.gallery{grid-template-columns:1fr;gap:16px}article{padding:16px}h1{font-size:28px}}</style><main><div class="intro"><small>FOOD ART / 36 × 36</small><h1>让颜色长在食物上</h1><p>20 张食物图案采用旋涡、糖霜、夹层、配料与自然色块。每张左侧为原分区，右侧为已接入可玩关卡的自然分区。</p><div class="notice">自然分区已接入全部二十关，并重新配弹与验证无道具通关。部分图案会跳过进度段，节奏覆盖及难度限制见关卡说明。</div></div><div class="gallery">${cards}</div><footer><a href="maps.json" download>下载新版像素图案数据</a> · <a href="comparison.png">查看总览图</a> · <a href="../">返回可玩二十关</a> · <a href="../../docs/snack-campaign.md">关卡验证说明</a></footer></main></html>`);
console.log('Built twenty art-only comparisons. Campaign files are unchanged.');
