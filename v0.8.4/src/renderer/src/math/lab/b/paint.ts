import {type Geometry,type P,type Path,palette} from './geometry'
export type Camera={yaw:number;pitch:number;zoom:number;axes:boolean;opacity:number}
type Screen=[number,number,number]
export function project(g:Geometry,c:Camera){
 const ca=Math.cos(c.yaw),sa=Math.sin(c.yaw),cb=Math.cos(c.pitch),sb=Math.sin(c.pitch)
 const scale=c.zoom*116/g.radius
 return ([x,y,z]:P):Screen=>{
  x-=g.center[0];y-=g.center[1];z=(z-g.center[2])*g.zScale
  const w=-sa*x+ca*y
  return [310+scale*(ca*x+sa*y),134-scale*(sb*w+cb*z),cb*w-sb*z]
 }
}
export function paint(canvas:HTMLCanvasElement,g:Geometry,c:Camera){
 const ctx=canvas.getContext('2d')!
 const dpi=Math.min(3,Math.max(1,devicePixelRatio*canvas.clientWidth/620))
 const w=Math.round(620*dpi),h=Math.round(264*dpi)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.setTransform(w/620,0,0,h/264,0,0)
 ctx.clearRect(0,0,620,264)
 ctx.lineJoin='round';ctx.lineCap='round'
 const at=project(g,c)
 const dark=document.documentElement.dataset.theme==='dark'
 const fg=dark?'#d9eaff':'#405984',bg=dark?'#182638':'#f6faff'
 function line(pts:Screen[],close:boolean){
  ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1])
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1])
  if(close)ctx.closePath()
 }
 function text(p:Screen,label:string,color:string){
  if(!label)return
  const x=Math.min(595,Math.max(4,p[0]+5)),y=Math.min(260,Math.max(13,p[1]-4))
  ctx.font='bold 13px system-ui';ctx.lineWidth=3;ctx.strokeStyle=bg;ctx.strokeText(label,x,y)
  ctx.fillStyle=color;ctx.fillText(label,x,y)
 }
 function draw(s:Path){
  const pts=s.pts.map(at)
  line(pts,false)
  if(s.dash)ctx.setLineDash([4,4])
  ctx.strokeStyle=s.color;ctx.lineWidth=s.size;ctx.stroke()
  ctx.setLineDash([])
  if(!s.arrow)return
  const [u,v]=pts[0],[x,y]=pts[1],d=Math.hypot(x-u,y-v)
  if(d<1.5)return
  const len=Math.min(10,d*.6),ct=len*(x-u)/d,st=len*(y-v)/d
  ctx.beginPath();ctx.moveTo(x,y)
  ctx.lineTo(x-ct-st*.45,y-st+ct*.45);ctx.lineTo(x-ct+st*.45,y-st-ct*.45)
  ctx.closePath();ctx.fillStyle=s.color;ctx.fill()
 }
 const labels:[Screen,string][]=[]
 if(c.axes){
  for(let j=0;j<(g.flat?2:3);j++){
   const a:P=[0,0,0],b:P=[0,0,0]
   a[j]=g.center[j]===0?-g.axis:-g.axis*.08
   b[j]=g.axis
   ctx.globalAlpha=.68;draw({pts:[a,b],color:fg,size:1.15,dash:false,arrow:true})
   labels.push([at(b),'xyz'[j]])
  }
  ctx.globalAlpha=1
 }
 g.base.forEach(draw)
 // Orthographic projection. Paint the farthest polygons first. Guides overlay the mesh.
 const surfaces=g.faces.map(f=>{
  const pts=f.pts.map(at)
  return {f,pts,z:pts.reduce((a,v)=>a+v[2],0)/pts.length}
 }).sort((a,b)=>b.z-a.z)
 for(const {f,pts} of surfaces){
  line(pts,true)
  ctx.globalAlpha=f.alpha*c.opacity
  ctx.fillStyle=f.color;ctx.fill()
  ctx.lineWidth=f.edge ? .66:.4
  ctx.globalAlpha=c.opacity*(f.edge ? .55:f.alpha)
  ctx.strokeStyle=f.edge||f.color;ctx.stroke()
 }
 ctx.globalAlpha=1
 g.lines.forEach(draw)
 for(const m of g.marks){
  const p=at(m.at)
  ctx.beginPath();ctx.arc(p[0],p[1],g.marks.length>10?2.25:4.4,0,6.284)
  ctx.strokeStyle=bg;ctx.lineWidth=1.5;ctx.fillStyle=m.color;ctx.fill();ctx.stroke()
  text(p,m.title,fg)
 }
 labels.forEach(([p,k])=>text(p,k,fg))
}
