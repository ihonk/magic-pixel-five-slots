import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {foods,drawFood} from './snack-art-natural.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),out=path.join(root,'snacks');
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(path.join(out,'levels'),{recursive:true});
function worker(){
 const context={console,Math,Date,Uint8Array,Float32Array,Int32Array,ArrayBuffer,setTimeout,clearTimeout,postMessage:()=>{}};
 context.self=context;vm.createContext(context);
 context.importScripts=(...scripts)=>{for(const script of scripts){const name=script.replace(/\?.*$/,'').replace(/^\.\//,'');vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});}};
 vm.runInContext(fs.readFileSync(path.join(root,'generator-worker.js'),'utf8'),context);
 return context;
}
const levels=[];
const previous=process.argv.includes('--resume')&&fs.existsSync(path.join(out,'levels.json'))?JSON.parse(fs.readFileSync(path.join(out,'levels.json'))):[];
for(let i=0;i<foods.length;i++){
 const [name,kind]=foods[i],chapter=i<5?1:i<10?2:3,coefficient=[.2,.35,.5][chapter-1];
 const map=drawFood(kind,chapter-1);
 if(previous[i]?.generation?.selectionVersion==='natural-demand-v2'&&JSON.stringify(previous[i].map)===JSON.stringify(map)){levels.push(previous[i]);console.log(i+1,name,'resume');continue;}
 const w=worker();let best=null,score=Infinity,passed=0,eligible=0,maxHeavyShare=0,minSingleShare=1;
 for(let attempt=0;attempt<60;attempt++){
  const options={seed:'SNACKS-NATURAL-02-'+(i+1),difficulty:chapter===1?'easy':chapter===2?'normal':'hard',rhythm:chapter===1?'steady':['rising','falling','alternating'][Math.floor(attempt/20)],pairs:chapter===1?0:chapter===2?(i<7?0:1):1,locks:chapter===3?(i<15?1:2):chapter===2&&i===9?1:0,lockHits:chapter===3&&i>=15?2:1,map};
  let level;try{level=w.MFLevel.generateCandidate(options,attempt);}catch{continue;}
  const verification=w.verify(level,chapter===1?2:attempt%3);
  if(!verification)continue;
  passed++;
  const counts=Array(6).fill(0);for(const s of verification.samples)counts[Math.min(5,Math.floor(s.progress*6))]++;
  // Natural components can skip progress bins in one legal shot. Do not invent coverage.
  const observed=verification.measured.map((value,index)=>counts[index]?value:null);
  const units=level.lanes.flat();
  const real=observed.filter(value=>value!==null);
  const mean=real.reduce((a,b)=>a+b,0)/real.length;
  const rhythmComplete=counts.every(n=>n>0);
  const rhythmMatches=rhythmComplete&&w.MFLevel.matchesRhythm(verification.measured,options.rhythm);
  const bands=chapter===1?[8,30]:chapter===2?[26,43]:[38,64];
  if(mean<bands[0]||mean>bands[1])continue;
  const heavyShare=units.filter(unit=>unit.charges>=4).length/units.length;
  const singleShare=units.filter(unit=>unit.charges===1).length/units.length;
  eligible++;maxHeavyShare=Math.max(maxHeavyShare,heavyShare);minSingleShare=Math.min(minSingleShare,singleShare);
  // Prefer a majority of 4–5 shots when the real demand allows it. Never pad ammo.
  const fit=Math.abs(mean-coefficient*100)+(rhythmMatches?0:2)+(heavyShare>.5?0:25)+singleShare*10;
  if(fit<score){score=fit;verification.stageSamples=counts;verification.observedPressure=observed;verification.rhythmStatus=rhythmComplete?(rhythmMatches?'matched':'not-matched'):'insufficient-coverage';verification.usedProps=0;verification.propLog=[];
   best=JSON.parse(JSON.stringify({...level,name,verification,generation:{...level.generation,chapter,campaignCoefficient:coefficient,template:kind,pressureMetricVersion:'observed-bin-p75-v1',artVersion:'natural-2',ammunitionPolicy:'actual-colour-demand',selectionVersion:'natural-demand-v2',rhythmAcceptance:'reported-only'},stats:{...level.stats,meanPressure:+mean.toFixed(2)}}));}
  // Inspect the complete fixed budget so low-ammo exceptions are evidence-based.
 }
 assert.ok(best,'No qualifying candidate for '+(i+1)+' '+name+'; passed='+passed);
 best.generation.selection={attempts:60,passed,eligible,score:+score.toFixed(3),maxHeavyShare:+maxHeavyShare.toFixed(4),minSingleShare:+minSingleShare.toFixed(4)};
 levels.push(best);
 console.log(i+1,name,'chapter',chapter,'mean',best.stats.meanPressure,'wizards',best.stats.wizards,'coverage',best.verification.stageSamples,'curve',best.verification.measured);
}
assert.equal(levels.length,20);
const means=[1,2,3].map(ch=>{const items=levels.filter(l=>l.generation.chapter===ch);return items.reduce((s,l)=>s+l.stats.meanPressure,0)/items.length;});
assert.ok(means[0]+3<means[1]&&means[1]+3<means[2],'chapter observed pressure must rise');
for(const level of levels)level.generation.pressureMetricVersion='observed-bin-p75-v1';
fs.writeFileSync(path.join(out,'levels.json'),JSON.stringify(levels,null,2)+'\n');
const clean=levels.map(l=>({version:l.version,name:l.name,map:l.map,lanes:l.lanes,links:l.links,locks:l.locks}));
for(let i=0;i<levels.length;i++)fs.writeFileSync(path.join(out,'levels',String(i+1).padStart(2,'0')+'.json'),JSON.stringify(levels[i],null,2)+'\n');
fs.writeFileSync(path.join(out,'levels.js'),'window.__MF_CAMPAIGN='+JSON.stringify(clean)+';\n');
let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replaceAll('src="./','src="../').replaceAll('href="./generator.html"','href="../generator.html"').replace('href="./snacks/"','href="index.html"');
html=html.replace('<script src="../game.js', '<script src="./levels.js?v=snacks-natural-2"></script>\n<script src="../game.js');
html=html.replace('<a href="index.html">20 关小吃之旅</a>','');
html=html.replace('<title>','<title>小吃之旅 · ').replace('<a href="?level=4">锁区试炼</a>','<a href="index.html">20 关选关</a>');
fs.writeFileSync(path.join(out,'play.html'),html);
const offline=html.replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>'<script>'+fs.readFileSync(path.resolve(out,src.split('?')[0]),'utf8')+'</script>');
fs.writeFileSync(path.join(out,'offline.html'),offline);
const palette={R:'#c6383f',B:'#3d8fe0',G:'#81c94b',Y:'#efc53f',P:'#e2449b'};
const picture=level=>'<svg viewBox="0 0 36 36" shape-rendering="crispEdges" role="img" aria-label="'+level.name+'">'+level.map.flatMap((row,y)=>[...row].flatMap((c,x)=>c==='.'?[]:[`<rect x="${x}" y="${y}" width="1" height="1" fill="${palette[c]}"/>`])).join('')+'</svg>';
const sections=[1,2,3].map(ch=>`<section><h2>${['第一站 · 初尝小吃','第二站 · 多一点挑战','第三站 · 小吃达人'][ch-1]}</h2><p>${['第 1–5 关 · 三色入门，无绑定、无锁区','第 6–10 关 · 队列变化，逐步认识绑定与锁区','第 11–20 关 · 多色调度，搭配绑定与一至两块锁区'][ch-1]}</p><div class="grid">${levels.flatMap((level,i)=>level.generation.chapter!==ch?[]:[`<a class="card" href="play.html?level=${i+1}&v=snacks-natural-2">${picture(level)}<span>${String(i+1).padStart(2,'0')} / ${level.name}</span><small>${level.stats.wizards} 名法师 · ${level.links.length} 对绑定 · ${level.locks.length} 块锁区</small></a>`]).join('')}</div></section>`).join('');
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#fbf4e8"><title>小吃之旅 · 20 关</title><style>*{box-sizing:border-box}body{margin:0;background:#fbf4e8;color:#49312d;font:16px/1.6 system-ui,sans-serif}main{max-width:1000px;margin:auto;padding:30px 20px}header{padding:24px 0 30px;border-bottom:1px solid #e6d4bd}h1{font-size:38px;margin:12px 0}h2{margin:36px 0 6px}p{margin:6px 0 18px;color:#7a6053}.badge{font-size:12px;letter-spacing:2px;color:#a84c3c}.start{display:inline-block;background:#a94335;color:white;padding:12px 25px;border-radius:12px;text-decoration:none}.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}.card{background:#fffdf8;border:1px solid #e6d4bd;border-radius:18px;padding:14px;text-decoration:none;color:inherit;transition:transform .15s}.card:hover{transform:translateY(-3px)}.card svg{width:100%;border-radius:12px;background:#f4e8d9}.card span{display:block;font-weight:700}.card small{font-size:11px;color:#8d7565}footer{font-size:13px;margin-top:35px;color:#8d7565}@media(max-width:700px){.grid{grid-template-columns:repeat(2,1fr)}h1{font-size:30px}}</style><main><header><span class="badge">MAGIC FEVER / SNACK JOURNEY</span><h1>今天，来一点小吃</h1><p>20 张食物像素图，从初次施法到队列调度。<br>每关加一格、随手换、激光炮各可用一次。</p><a class="start" href="play.html?level=1&v=snacks-natural-2">从第 1 关开始 →</a><p><a href="art-study/">查看自然分区图案 · 全 20 张新旧对比</a></p></header>${sections}<footer>每关均通过正式游戏逻辑无道具、无复活模拟验证，并保留可回放记录。难度为规则压力估计，尚未经过真人校准。法师最多五次弹药，按实际同色需求分配。<br><a href="levels.json" download>下载关卡包与验证记录</a> · <a href="offline.html" download>下载离线版</a> · <a href="../index.html">返回原版演示</a></footer></main></html>`);
console.log('Chapter mean pressures:',means);
