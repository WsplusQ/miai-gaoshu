import {probe,sample,type Params} from './model.mjs'
import {probe as probeC,sample as sampleC} from '../c/model.mjs'
export type P=[number,number,number]
export type Face={pts:P[];color:string;alpha:number;edge?:string}
export type Path={pts:P[];color:string;size:number;dash:boolean;arrow:boolean}
export type Mark={at:P;color:string;title:string}
export const {sin,cos,PI}=Math
export const tau=2*PI
const o:P=[0,0,0]
export const palette={blue:'#3279df',green:'#069b95',warm:'#ed732c',violet:'#9462da',grid:'#88a0be'}
const {blue,green,warm,violet,grid}=palette
const ramp=(t:number)=>'hsl('+(219-50*t)+',68%,'+(54-12*t)+'%)'
const range=(n:number,f:(u:number)=>P)=>Array.from({length:n+1},(_,i)=>f(i/n))
export function geometry(id:string,raw:Params,step:number,stride:number){
 const p={...raw},d=(id==='S28'?sampleC:sample)(id,p).readings as Record<string,number>
 const faces:Face[]=[],lines:Path[]=[],marks:Mark[]=[],base:Path[]=[],legend:[string,string][]=[]
 const tag=(color:string,text:string)=>legend.push([color,text])
 const path=(pts:P[],color=blue,size=2,dash=false,arrow=false,under=false)=>(under?base:lines).push({pts,color,size,dash,arrow})
 const arrow=(u:P,v:P,color:string)=>path([u,v],color,2.7,false,true)
 const mark=(at:P,color:string,title='')=>marks.push({at,color,title})
 const face=(pts:P[],color:string,alpha=.7,edge?:string)=>faces.push({pts,color,alpha,edge})
 const plane=(l:number,h:number,z:number):P[]=>[[l,l,z],[h,l,z],[h,h,z],[l,h,z]]
 const sampleAt=(q:Record<string,number>)=>(id==='S28'?probeC:probe)(id,q,p)
 const vertex=(q:Record<string,number>):P=>{const v=sampleAt(q);return [v.x,v.y,v.z??0]}
 const surface=(x:number,y:number):P=>[x,y,sampleAt({x,y}).z]
 const mesh=(nu:number,nv:number,fn:(u:number,v:number)=>P,tint:(u:number,v:number)=>string,alpha=.72)=>{
  const rows=Array.from({length:nu+1},(_,i)=>range(nv,v=>fn(i/nu,v)))
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   face([rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]],tint((i+.5)/nu,(j+.5)/nv),alpha,'#d9f1ff')
  }
 }
 let center:P=[0,0,0],radius=3,zScale=1,axis=2.5,pet:P|undefined,tip='',flat=false
 const a=Number(p.a),h=Number(p.h),n=Number(p.n),r=Number(p.r),deg=Number(p.deg),rad=deg*PI/180
 switch(id){
 case 'S28':{
  radius=3.4;axis=2.4
  mesh(32,16,(u,v)=>vertex({u,v}),(_,v)=>ramp(.24+.64*v),.42)
  path(range(68,u=>vertex({u,v:.5})),blue,1.45)
  const col=a<0?violet:warm
  if(a!==0)for(const v of [.23,.5,.77])for(let i=0;i<8;i++){
   const {x,y,z,fx,fy,fz}=sampleAt({u:i/8,v})
   const length=.29+.12/Math.abs(a)
   const tail=a>0?0:-length,head=a>0?length:0
   arrow([x+tail*fx,y+tail*fy,z+tail*fz],[x+head*fx,y+head*fy,z+head*fz],col)
  }
  tag(blue,'球面赤道');tag(col,a===0?'零向量场':a<0?'沿半径向内':'沿半径向外')
  tip=a===0?'水流静止，球体仍有体积。':'箭头示意流向，长度作了缩放。通量按向外的单位法向量计算。'
  break
 }
 case 'S13':{
  center=[h*.66,0,0];radius=Math.max(2.55,h*1.24);axis=3.1
  const at=(t:number,u:number)=>vertex({t,u})
  const end:P=[h,0,0],m=Math.max(1,Math.ceil(deg/9))
  const rim=range(m,u=>at(1,u))
  if(deg>0){
   mesh(7,m,at,(t,u)=>ramp(.28+.25*t+.24*cos(u*rad)),.88)
   face([end,...rim],green,.65)
   path(rim,green,2)
  }
  if(deg<360)face([o,end,at(1,0)],warm,.65)
  if(deg>0&&deg<360)face([o,end,at(1,1)],warm,.76)
  path([o,end,at(1,1),o],warm,2.6)
  path(range(84,t=>[h,h*cos(t*tau),h*sin(t*tau)]),grid,1.1,true,false,true)
  tag(blue,'旋转曲面');tag(warm,'当前母线');tag(green,'底面扇形')
  tip='绕 x 轴扫过 '+deg+'°，虚线标出完整的底面。'
  break
 }
 case 'S14':{
  const A:P=[2,0,0],B:P=[d.bx,d.by,0],Z:P=[0,0,d.crossZ]
  center=[.6,0,0];axis=3;radius=4.2;zScale=.62
  face([o,A,vertex({u:1,v:1}),B],blue,.35)
  path([A,vertex({u:1,v:1}),B],blue,1.4,true)
  arrow(o,B,green);arrow(o,A,blue);arrow(o,Z,warm)
  path(range(42,t=>[.78*cos(rad*t),.78*sin(rad*t),0]),violet,2)
  path([B,[d.bx,0,0]],green,1.3,true)
  tag(blue,'向量 a');tag(green,'向量 b');tag(warm,'向量 a × b')
  tip='两向量在 xy 平面上。观察叉积沿 z 轴的方向。'
  break
 }
 case 'S15':{
  zScale=1;axis=2.6;radius=Math.max(3.5,Math.abs(a)*2+Math.abs(Number(p.c))+.7)
  mesh(10,10,(u,v)=>surface(4*u-2,4*v-2),u=>ramp(u),.6)
  const c=Number(p.c),b:P=[0,0,c],f=c/(1+a*a),foot:P=[-a*f,0,f]
  arrow(b,[-a,0,c+1],warm)
  path([o,foot],violet,3.6);mark(foot,violet)
  path([[1,0,0],[1,0,d.height]],green,2,true);mark([1,0,d.height],green)
  tag(warm,'法向量');tag(green,'指定点高度');tag(violet,'垂线段')
  tip='法向量 n = ('+(-a)+', 0, 1)，紫色线段从原点垂直连向平面。'
  break
 }
 case 'S16':{
  radius=2.8;axis=2.4
  mesh(36,18,(u,v)=>[2*cos(tau*u)*sin(PI*v),2*sin(tau*u)*sin(PI*v),2*cos(PI*v)],(u,v)=>ramp(.2+.58*v+.12*sin(tau*u)),.32)
  face(plane(-2.05,2.05,h),green,.22,green)
  const edge=range(96,t=>vertex({t}))
  face(edge,warm,.8);path(edge,warm,2.7)
  path([[0,0,h],edge[0]],warm,2.5);mark([0,0,h],warm)
  tag(blue,'球面');tag(green,'水平平面');tag(warm,'截面圆')
  tip=d.radius===0?'截面退化为一点。':'截面高度 h = '+h+'，橙色线段是截面半径。'
  break
 }
 case 'S17': case 'S18': case 'S19':{
  const hill=id==='S18',cut=id==='S17',b=Number(p.b),t=Number(p.t)
  zScale=hill ? .42:cut ? .22:.28;radius=3.23;axis=2.45
  if(hill){center=[0,0,1.2];axis=2.62}
  if(cut)center=[0,0,2]
  mesh(24,24,(u,v)=>surface(4*u-2,4*v-2),(u,v)=>{
   const x=u*4-2,y=v*4-2
   return ramp(hill?1-(x*x+y*y)/8:cut?(x*x+2*x*y+4)/16:(x*x+b*y*y+8)/20)
  },.85)
  if(cut){
   const along=p.axis==='x',at=(u:number)=>along?surface(u,1):surface(a,u)
   const c=along?a:1,base=at(c),z=base[2],m=d.slope
   const tangent=(u:number):P=>along?[u,1,z+m*(u-c)]:[a,u,z+m*(u-c)]
   path(range(80,u=>at(4*u-2)),violet,3.5)
   path([tangent(Math.max(-2,c-1)),tangent(Math.min(2,c+1))],warm,3)
   mark(base,warm);tag(violet,'截线');tag(warm,'切线')
   tip=along?'固定 y = 1，只改变 x。':'固定 x = '+a+'，沿 y 方向切开。'
  }else if(hill){
   const dx=cos(rad),dy=sin(rad)
   const bound=(v:number,dir:number)=>Math.abs(dir)<1e-10?10:Math.max(0,((dir>0?2:-2)-v)/dir)
   const len=Math.min(stride,bound(a,dx),bound(0,dy))
   const at=(u:number)=>surface(Math.min(2,Math.max(-2,a+u*len*dx)),u*len*dy)
   for(const R of [.5,1,1.5,2])path(range(80,u=>[R*cos(u*tau),R*sin(u*tau),4-R*R]),'#e5ffff',1,true)
   const start=at(0)
   if(a!==0)arrow(start,[a-Math.sign(a)*.7,0,d.height+.7*d.maxRate],violet)
   const direction:P=[a+dx*.84,dy*.84,d.height+.84*d.direction]
   arrow(start,direction,warm)
   mark(start,warm);mark([0,0,4],green)
   path(range(30,u=>at(u*step)),warm,3)
   pet=at(step)
   tag(warm,'所选方向');if(a!==0)tag(violet,'最陡上坡');tag(green,'山顶')
   tip=len<1e-8?'这个方向超出图面，换个角度试试。':step>0?'水平前进 '+(len*step).toFixed(2)+'，高度变化 '+Number((pet[2]-d.height).toFixed(4))+'。方向导数描述出发瞬间。':a===0?'已到山顶，各方向的方向导数均为 0。':'从 (a, 0) 出发，逆时针量角。'
  }else{
   path(range(64,u=>surface(4*u-2,0)),violet,3);path(range(64,u=>surface(0,4*u-2)),warm,3)
   mark(surface(t,0),violet);mark(surface(0,t),warm);mark(o,blue)
   tag(violet,'沿 x 轴');tag(warm,'沿 y 轴');tag(blue,'原点')
   tip='比较 (t, 0) 和 (0, t) 处的高度与原点高度。'
  }
  break
 }
 case 'S20':{
  center=[.5,.5,.73];axis=1.16;radius=1.03;zScale=.67
  const off=p.pick==='mid' ? .5:0
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const a=i/n,b=j/n,c=(i+1)/n,d=(j+1)/n
   const [x,y,z]=surface((i+off)/n,(j+off)/n)
   const cap:P[]=[[a,b,z],[c,b,z],[c,d,z],[a,d,z]]
   const foot:P[]=cap.map(([x,y])=>[x,y,0])
   for(let k=0;k<4&&z>0;k++){
    const l=(k+1)%4
    face([foot[k],foot[l],cap[l],cap[k]],k%2?'#2267b1':'#319dd0',.95,n<=10?'#b9eeff':undefined)
   }
   face(cap,ramp(.44+z*.25),.96,'#b9eeff')
   if(n<=8)mark([x,y,z],warm)
  }
  for(let i=0;i<=8;i++){
   path(range(24,t=>surface(t,i/8)),green,1.1,true)
   path(range(24,t=>surface(i/8,t)),green,1.1,true)
  }
  tag(blue,'近似柱体');tag(green,'真实曲面');if(n<=8)tag(warm,'取样点')
  tip=n===1&&off===0?'左下角高度为 0，第一根柱子与底面重合。':'每格面积 1/'+(n*n)+'，用取样点的高度作为柱高。'
  break
 }
 case 'S21':{
  flat=true;center=[.5,.5,0];axis=1.1;radius=.66
  const xy=(u:number,v:number):P=>p.axis==='x'?[u,v,0]:[v,u,0]
  const lower=range(120,t=>xy(t,sampleAt({t}).lo)),upper=range(120,t=>xy(t,sampleAt({t}).hi))
  face([...lower,...upper.slice().reverse()],blue,.28)
  path(lower,blue);path(upper,green)
  const m=xy(a,d.lo),w=xy(a,d.hi)
  path([m,w],warm,4);mark(m,warm);mark(w,warm)
  for(let i=1;i<15;i++){const t=i/15,g=sampleAt({t});path([xy(t,g.lo),xy(t,g.hi)],blue,.75)}
  tag(blue,'内层下限');tag(green,'内层上限');tag(warm,'当前切片')
  tip=p.axis==='x'?'竖切，固定 x，先对 y 积分。':'横切，固定 y，先对 x 积分。'
  break
 }
 case 'S22':{
  flat=true;const R=r+Number(p.dr)
  center=[R/2,R*sin(rad)/2,0];radius=R*.74;axis=R*1.12
  const edge=(u:number)=>range(60,v=>vertex({u,v}))
  const q=[...edge(0),...edge(1).reverse()]
  face(q,blue,.4);path([...q,q[0]],blue);path([o,vertex({u:1,v:1})],green,1.6,true)
  path(edge(0),warm,3);path([vertex({u:0,v:.5}),vertex({u:1,v:.5})],green,4)
  tag(blue,'扇环');tag(warm,'内弧');tag(green,'径向宽度')
  tip='内弧长乘径向宽度，得到面积的一阶近似。'
  break
 }
 case 'S23':case 'S24':{
  flat=true
  const loop=id==='S24'
  radius=loop?r*1.46:.69;center=loop?o:[.5,.5,0];axis=loop?r*1.22:1.12
  const points=range(96,t=>vertex({t}))
  if(loop)face(points,blue,.16)
  path(points,blue,3.5)
  for(const i of [12,43,77])arrow(points[i-4],points[i],warm)
  if(!loop){mark(points[0],violet,'起');mark(points[96],green,'终')}
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
   const x=loop?(i-2.5)*r*.4:i/5,y=loop?(j-2.5)*r*.4:j/5
   arrow([x,y,0],[x-(loop?y*.19:0),y+x*(loop ? .19:.116),0],green)
  }
  tag(blue,'积分路径');tag(warm,'行进方向');tag(green,'向量场')
  tip=loop?'切换顺时针与逆时针，观察哪些量会变号。':'尝试在同一路径上反向走，比较力场做的功。'
  break
 }
 }
 return {faces,lines,marks,base,legend,center,radius,zScale,axis,pet,tip,flat}
}
export type Geometry=ReturnType<typeof geometry>

