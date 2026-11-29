// Curated 36×36 pixel silhouettes. No external images or dependencies.
export const foods=[
 ['棒棒糖','lollipop'],['冰棒','popsicle'],['三角饭团','onigiri'],['薯条','fries'],['甜甜圈','donut'],
 ['纸杯蛋糕','cupcake'],['披萨切片','pizza'],['汉堡','burger'],['热狗','hotdog'],['华夫饼','waffle'],
 ['草莓蛋糕','cake'],['冰淇淋','icecream'],['寿司卷','sushi'],['包子','bun'],['玉米棒','corn'],
 ['糖葫芦','hawthorn'],['曲奇饼','cookie'],['布丁','pudding'],['爆米花','popcorn'],['章鱼烧','takoyaki']
];
export function drawFood(kind,stage=0){
 const grid=Array.from({length:36},()=>Array(36).fill('.'));
 const rect=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&j>=0&&i<36&&j<36)grid[j][i]=c;};
 const ellipse=(x,y,rx,ry,c)=>{for(let j=0;j<36;j++)for(let i=0;i<36;i++)if(((i-x)/rx)**2+((j-y)/ry)**2<=1)grid[j][i]=c;};
 const polygon=(points,c)=>{for(let y=0;y<36;y++)for(let x=0;x<36;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i],[xj,yj]=points[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}if(inside)grid[y][x]=c;}};
 const dots=(positions,c)=>positions.forEach(([x,y])=>rect(x,y,2,2,c));
 switch(kind){
 case 'lollipop':rect(17,20,3,13,'Y');ellipse(18,13,11,11,'P');ellipse(18,13,7,7,'Y');ellipse(18,13,3,3,'P');break;
 case 'popsicle':ellipse(18,9,10,6,'R');rect(8,9,21,17,'R');rect(9,17,19,4,'Y');rect(16,26,5,8,'Y');break;
 case 'onigiri':polygon([[18,3],[33,29],[3,29]],'Y');rect(12,22,12,9,'G');ellipse(18,16,3,3,'R');break;
 case 'fries':for(let i=0;i<7;i++)rect(6+i*3,5+i%3*2,2,17,'Y');polygon([[4,17],[32,17],[28,32],[8,32]],'R');rect(13,22,10,4,'Y');break;
 case 'donut':ellipse(18,18,14,12,'Y');ellipse(18,17,12,10,'P');ellipse(18,18,5,4,'.');dots([[10,12],[24,14],[12,23],[24,21]],'Y');break;
 case 'cupcake':polygon([[6,19],[30,19],[26,32],[10,32]],'Y');ellipse(18,16,13,7,'P');ellipse(18,10,8,6,'P');ellipse(18,5,3,3,'R');break;
 case 'pizza':polygon([[4,5],[33,13],[12,32]],'Y');polygon([[5,7],[29,14],[13,28]],'R');polygon([[4,4],[33,11],[32,15],[3,8]],'Y');dots([[11,11],[20,15],[13,22]],'G');break;
 case 'burger':ellipse(18,12,14,9,'Y');rect(4,13,29,7,'Y');rect(4,19,29,4,'G');rect(3,23,30,4,'R');ellipse(18,28,14,5,'Y');dots([[10,8],[18,6],[25,10]],'P');break;
 case 'hotdog':ellipse(18,18,15,8,'Y');ellipse(18,18,12,4,'R');for(let i=0;i<5;i++)rect(8+i*4,15+i%2*3,4,2,'Y');break;
 case 'waffle':ellipse(18,18,14,13,'Y');for(let i=0;i<5;i++){rect(7+i*5,7,1,22,'R');rect(7,7+i*5,22,1,'R');}rect(15,14,6,5,'P');break;
 case 'cake':polygon([[7,10],[25,5],[30,29],[7,29]],'Y');rect(7,17,22,3,'P');rect(7,24,23,3,'R');ellipse(18,10,11,4,'P');ellipse(18,6,3,3,'R');rect(17,2,2,2,'G');break;
 case 'icecream':polygon([[8,18],[28,18],[18,34]],'Y');ellipse(18,15,13,8,'P');ellipse(13,10,7,7,'P');ellipse(23,10,7,7,'B');ellipse(18,5,3,3,'R');break;
 case 'sushi':rect(5,15,26,12,'G');ellipse(18,15,13,8,'G');ellipse(18,14,11,6,'Y');ellipse(18,14,5,3,'R');rect(11,25,14,2,'B');break;
 case 'bun':ellipse(18,21,14,11,'Y');polygon([[6,17],[10,9],[17,5],[25,9],[30,18]],'Y');for(let i=0;i<4;i++)polygon([[17,8],[9+i*5,21],[11+i*5,22]],'P');rect(8,30,20,2,'R');break;
 case 'corn':rect(16,27,4,7,'Y');ellipse(18,16,8,13,'Y');for(let x=13;x<25;x+=4)rect(x,5,1,22,'R');for(let y=8;y<29;y+=4)rect(11,y,15,1,'R');polygon([[5,19],[15,26],[18,32],[8,29]],'G');polygon([[30,17],[24,28],[18,32],[22,22]],'G');break;
 case 'hawthorn':rect(17,2,2,32,'Y');for(let i=0;i<3;i++){ellipse(18,7+i*9,6,6,'R');rect(15,4+i*9,2,2,'P');}break;
 case 'cookie':ellipse(18,18,14,13,'Y');dots([[11,10],[22,9],[8,18],[17,15],[25,19],[13,24],[21,26]],'R');ellipse(30,8,4,4,'.');break;
 case 'pudding':ellipse(18,29,15,4,'P');polygon([[11,8],[25,8],[31,27],[5,27]],'Y');ellipse(18,9,8,4,'R');rect(11,9,14,3,'R');rect(12,12,3,5,'R');break;
 case 'popcorn':polygon([[5,15],[31,15],[28,32],[8,32]],'R');for(let x=9;x<29;x+=6)rect(x,16,3,15,'Y');for(const [x,y] of [[8,12],[15,8],[23,9],[29,13],[18,14]])ellipse(x,y,5,5,'Y');break;
 case 'takoyaki':polygon([[3,24],[33,24],[29,32],[7,32]],'Y');for(const [x,y] of [[10,20],[24,20],[17,10]]){ellipse(x,y,7,6,'Y');for(let i=0;i<3;i++)rect(x-5+i*4,y-4,2,7,'R');rect(x-2,y-3,3,2,'G');}break;
 }
 // Decorative icing/cross-hatching divides large surfaces into playable regions.
 // Higher chapters use more colours and finer ornament, preserving silhouettes.
 const colors=stage===0?['Y','R','P']:stage===1?['Y','R','P','G']:['Y','R','P','G','B'];
 const size=stage===0?6:stage===1?5:4;
 for(let y=0;y<36;y++)for(let x=0;x<36;x++){
   const c=grid[y][x];if(c==='.')continue;
   const base=stage===0&&c==='G'?'R':c;
   grid[y][x]=base;
   if(y%size===0)grid[y][x]=base==='P'?'Y':'P';
   else if(x%size===0)grid[y][x]=base==='R'?'Y':'R';
   if(stage>0&&y%size===0&&x%size===0)grid[y][x]=colors[(Math.floor(x/size)+Math.floor(y/size))%colors.length];
 }
 return grid.map(row=>row.join(''));
}
