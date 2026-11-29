// Food-shaped colour regions. No global grid or stripe overlay.
export const foods=[
 ['棒棒糖','lollipop'],['冰棒','popsicle'],['三角饭团','onigiri'],['薯条','fries'],['甜甜圈','donut'],
 ['纸杯蛋糕','cupcake'],['披萨切片','pizza'],['汉堡','burger'],['热狗','hotdog'],['华夫饼','waffle'],
 ['草莓蛋糕','cake'],['冰淇淋','icecream'],['寿司卷','sushi'],['包子','bun'],['玉米棒','corn'],
 ['糖葫芦','hawthorn'],['曲奇饼','cookie'],['布丁','pudding'],['爆米花','popcorn'],['章鱼烧','takoyaki']
];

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
// Each food is drawn in its own material layers. Texture is local decoration.
export function drawFood(kind){
 if(kind==='lollipop')return candy();
 if(kind==='donut')return donut();
 if(kind==='pizza')return pizza();
 const grid=Array.from({length:36},()=>Array(36).fill('.'));
 const paint=(test,color,clip=false)=>{for(let y=0;y<36;y++)for(let x=0;x<36;x++)if(test(x,y)&&(!clip||grid[y][x]!=='.'))grid[y][x]=color;};
 const oval=(cx,cy,rx,ry,c,clip=false)=>paint((x,y)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1,c,clip);
 const blob=(cx,cy,rx,ry,c,phase=0,clip=false)=>paint((x,y)=>{
  const dx=(x-cx)/rx,dy=(y-cy)/ry,a=Math.atan2(dy,dx);
  return Math.hypot(dx,dy)<1+.07*Math.sin(3*a+phase)+.04*Math.cos(5*a-phase);
 },c,clip);
 const polygon=(p,c)=>paint((x,y)=>{let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
 }return inside;},c);
 const curve=(a,b,c,width,color,clip=false)=>{
  for(let i=0;i<=60;i++){
   const t=i/60,u=1-t;
   oval(u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1],width,width,color,clip);
  }
 };
 const spots=(points,color)=>points.forEach(([x,y,r=1.2])=>blob(x,y,r,r*.75,color,x*.4,true));
 switch(kind){
 case 'popsicle':
  oval(18,28,2.1,6,'Y');
  paint((x,y)=>x>=8&&x<=28&&y>=9&&y<=25,'R');oval(18,9,10,6,'R');oval(18,25,10,2,'R');
  paint((x,y)=>y<13+3*Math.sin((x-8)*.22)+1.3*Math.sin(x*.55),'P',true);
  // Pale fruit pulp curls through the berry filling; rounded drip ends.
  curve([9,17],[18,8],[26,19],1.8,'Y',true);
  curve([10,19],[17,27],[26,22],1.4,'P',true);
  oval(12,9,1,2,'Y',true);spots([[24,9],[12,22],[23,20]],'R');
  break;
 case 'onigiri':
  polygon([[18,3],[32,27],[30,30],[6,30],[4,27]],'Y');
  blob(17,17,3.3,3.0,'R',.3,true);
  // A slightly folded seaweed sheet follows the bottom of the rice ball.
  paint((x,y)=>x>=12+.5*Math.sin(y*.6)&&x<=24+Math.sin(y*.7)&&y>22+Math.sin(x*.5),'G',true);
  curve([14,24],[16,21],[17,23],.65,'Y',true);
  spots([[10,22,.6],[19,9,.6],[25,23,.6],[14,13,.6],[25,20,.6]],'R');
  break;
 case 'fries':
  for(const [x,y,lean] of [[7,8,-1],[11,5,1],[15,8,-1],[19,4,1],[23,7,-1],[27,5,0]]){
   polygon([[x,y],[x+2,y],[x+2+lean,24],[x+lean,24]],'Y');
   oval(x+1,y,.9,.7,'Y');
  }
  polygon([[4,18],[32,18],[28,32],[8,32]],'R');
  paint((x,y)=>y>=18&&y<20+1.1*Math.sin((x-5)*.27),'P',true);
  // Curved potato emblem, no cross-hatching on the box or fries.
  curve([12,27],[16,20],[18,27],1,'Y',true);curve([18,27],[21,21],[24,26],1,'Y',true);
  break;
 case 'cupcake':
  polygon([[7,20],[29,20],[26,32],[10,32]],'B');
  curve([11,23],[16,29],[25,26],1.4,'P',true);
  curve([11,29],[18,30],[25,29],.7,'Y',true);
  blob(18,18,13,5.7,'P',.4);blob(18,12,9.5,5.5,'P',1.2);blob(18,7,5.5,4,'P',2);
  curve([9,17],[17,12],[25,16],1.2,'R',true);
  curve([13,10],[18,7],[23,11],1,'Y',true);
  blob(18,3,2,2,'R',0);spots([[12,17],[24,18],[17,11]],'Y');
  break;
 case 'burger':
  blob(18,28,14,4.5,'Y',1);
  blob(18,24,14.5,3.2,'R',.2);
  // Loose lettuce lobes and melted cheese overlap the patty.
  for(const [x,y] of [[7,22],[13,23],[20,22],[27,22]])blob(x,y,4.5,2.5,'G',x);
  polygon([[5,19],[31,19],[27,24],[22,21],[17,24],[13,21],[8,23]],'Y');
  blob(18,18,14,2.5,'R',.5);
  paint((x,y)=>((x-18)/14)**2+((y-13)/9)**2<=1&&y<18+.6*Math.sin(x*.4),'Y');
  spots([[11,9,.9],[18,6,.9],[25,10,.9],[16,12,.8],[24,7,.7]],'P');
  break;
 case 'hotdog':
  blob(18,19,15,8,'Y',0);
  blob(18,17,13.3,4.3,'R',.6,true);
  curve([6,16],[11,20],[15,16],.9,'Y',true);
  curve([15,16],[20,12],[23,17],.9,'Y',true);
  curve([23,17],[26,19],[30,15],.9,'Y',true);
  curve([7,23],[15,27],[27,22],.7,'P',true);
  spots([[8,12,.6],[26,11,.7]],'G');
  break;
 case 'waffle':
  blob(18,18,14,13,'Y',.3);
  // Waffle dimples are rounded and staggered, confined to this food.
  for(const [x,y] of [[12,9],[20,8],[27,13],[8,16],[16,15],[23,20],[12,23],[18,28],[28,26]])blob(x,y,2.0,1.8,'R',x,true);
  // Syrup pools into a curved rivulet over some of the pockets.
  curve([11,8],[23,13],[20,20],1.4,'R',true);curve([20,20],[15,26],[24,28],1.2,'R',true);
  blob(18,15,3.5,2.7,'P',1,true);spots([[14,12],[20,15]],'Y');
  break;
 case 'cake':
  polygon([[7,11],[26,6],[30,29],[7,30]],'Y');
  paint((x,y)=>y>20+.8*Math.sin(x*.4)&&y<24+Math.sin(x*.5),'R',true);
  paint((x,y)=>y>14+.8*Math.sin(x*.35)&&y<17+Math.sin(x*.4),'P',true);
  blob(18,10,11,4.5,'P',.4,true);
  for(const [x,y] of [[11,13],[18,14],[26,12]])oval(x,y,1.4,3,'P',true);
  blob(18,6,3.3,3.3,'R',1);curve([17,3],[18,2],[20,3],.8,'G');
  spots([[11,25],[17,27],[24,25]],'P');
  break;
 case 'icecream':
  polygon([[8,19],[28,19],[18,34]],'Y');
  // Small toasted facets follow the cone rather than spanning the full image.
  curve([13,23],[17,26],[23,23],.6,'R',true);curve([15,28],[18,29],[20,27],.6,'R',true);
  blob(18,17,13,7,'P',.4);blob(12,10,7,7,'P',1.2);blob(23,10,7,7,'B',.7);
  curve([7,12],[11,7],[15,9],1,'Y',true);curve([20,9],[23,6],[27,10],.8,'P',true);
  for(const [x,y,c] of [[11,19,'P'],[24,19,'B']])oval(x,y,1.3,3,c,true);
  blob(18,4,2.4,2.5,'R',1);spots([[11,10],[23,13],[16,18]],'Y');
  break;
 case 'sushi':
  blob(18,29,15,3,'B',0);
  polygon([[5,14],[31,14],[30,25],[25,29],[10,29],[5,25]],'G');
  oval(18,14,13,8,'G');blob(18,13,10.5,6.2,'Y',.4);
  blob(18,13,4.5,3.3,'R',.8);blob(23,12,2.6,2.5,'G',2,true);
  curve([7,19],[9,26],[14,26],.7,'Y',true);spots([[11,11,.6],[15,8,.6],[25,15,.6],[16,17,.6]],'P');
  break;
 case 'bun':
  blob(18,21,14,11,'Y',.5);blob(18,13,10,7,'Y',.8);
  // Short, tapering curved folds gather near the crown.
  curve([16,9],[10,13],[10,20],.75,'P',true);
  curve([18,9],[15,15],[16,22],.8,'P',true);
  curve([20,9],[25,13],[26,20],.7,'P',true);
  curve([20,11],[20,16],[23,21],.65,'P',true);
  curve([8,27],[17,32],[27,27],.7,'R',true);
  spots([[12,15,.6],[23,24,.6]],'Y');
  break;
 case 'corn':
  oval(18,28,1.5,6,'Y');oval(18,16,8,13,'R');
  // Individual curved kernels are offset, with no through-running grid lines.
  for(const [cx,cy] of [[16,5],[20,6],[13,9],[18,10],[23,10],[12,14],[17,14],[22,15],[13,19],[18,19],[23,20],[15,23],[20,24]])blob(cx,cy,1.9,2.0,'Y',cx);
  polygon([[4,18],[12,23],[18,32],[9,29]],'G');polygon([[31,17],[25,27],[18,32],[22,21]],'G');
  curve([7,22],[11,27],[16,30],.6,'Y',true);curve([28,22],[25,27],[20,30],.5,'Y',true);
  break;
 case 'hawthorn':
  curve([18,2],[17,18],[18,34],.7,'Y');
  for(const [x,y,r] of [[17,7,5.3],[19,17,5.7],[17,27,5.6]]){
   blob(x,y,r,r,'R',y);
   curve([x-3,y-1],[x-2,y-4],[x+1,y-3],.8,'P',true);
   oval(x+2,y+2,.8,1.1,'Y',true);
  }
  break;
 case 'cookie':
  blob(18,18,14,13,'Y',.7);oval(31,8,4,4,'.');oval(30,13,2.5,2.5,'.');
  for(const [x,y,r] of [[11,10,2],[22,10,2.5],[8,18,1.7],[17,16,2.6],[26,20,1.8],[13,25,2.2],[22,27,1.6]])blob(x,y,r,r*.8,'R',x,true);
  curve([8,24],[9,29],[15,29],.7,'P',true);
  spots([[13,16,.6],[22,17,.6],[19,23,.6],[25,13,.6]],'P');
  break;
 case 'pudding':
  blob(18,29,15,3,'P',.5);
  polygon([[11,9],[25,9],[30,26],[28,29],[8,29],[6,26]],'Y');
  blob(18,9,8,4,'R',.4);
  curve([12,10],[12,14],[14,16],1.3,'R',true);oval(14,16,1.3,1.8,'R',true);
  curve([23,10],[22,13],[23,15],.8,'R',true);
  curve([11,19],[11,24],[14,25],1,'P',true);
  break;
 case 'popcorn':
  polygon([[5,17],[31,17],[28,32],[8,32]],'R');
  // A paper swirl replaces the repeated vertical bands on the carton.
  curve([10,21],[24,17],[25,24],1.2,'P',true);curve([25,24],[16,30],[12,26],1.2,'P',true);
  blob(18,25,3,2.5,'Y',.4,true);
  for(const [x,y,r] of [[7,14,4],[12,9,4],[20,7,4.5],[27,10,4.3],[30,16,3.8],[21,15,4.7],[13,16,4.2]]){
   blob(x,y,r,r*.8,'Y',x);
   curve([x-2,y],[x,y+2],[x+1,y],.55,'P',true);
  }
  break;
 case 'takoyaki':
  polygon([[3,25],[33,25],[29,32],[7,32]],'Y');
  curve([7,28],[18,31],[29,28],.6,'P',true);
  for(const [x,y] of [[10,21],[25,21],[18,10]]){
   blob(x,y,6.7,5.8,'Y',x);
   blob(x+1,y+1,4.7,3.3,'R',y,true);
   curve([x-4,y],[x-1,y-4],[x+4,y-1],.75,'P',true);
   curve([x-3,y+2],[x+1,y-1],[x+4,y+2],.7,'Y',true);
   spots([[x-2,y-3,.7],[x+2,y,.7],[x,y+3,.6]],'G');
  }
  break;
 default:throw Error('Unknown food: '+kind);
 }
 return grid.map(row=>row.join(''));
}
