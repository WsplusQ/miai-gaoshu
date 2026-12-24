import signals from './c/spec.json'
import base from './spec.json'
import a from './a/spec.json'
import space from './b/spec.json'
export const groups=['全部','极限与微分','导数应用','积分与几何','方程与级数','空间与多元','重积分与曲线']
const labels:Record<string,string>={
 S25:'弹簧做功',S26:'微分方程方向场',S27:'阻尼振动',S28:'通量与散度',S29:'幂级数',S30:'傅里叶级数',
 S13:'旋转体',S14:'数量积与叉积',S15:'平面法向量',S16:'球面切片',S17:'偏导数',S18:'方向导数与梯度',
 S19:'鞍点与极值',S20:'二重积分',S21:'交换积分次序',S22:'极坐标面积',S23:'曲线积分',S24:'格林公式',
 L1:'极限与点值',L2:'左右极限',D1:'割线与切线',D2:'尖点可导性',I1:'矩形和',I2:'有向面积',
 S01:'夹逼准则',S02:'微分与增量',S03:'泰勒展开',S04:'牛顿迭代',S05:'单调与凹凸',S06:'积分常数',
 S07:'换元积分',S08:'分部积分',S09:'变上限积分',S10:'弧长近似',S11:'逻辑斯蒂方程',S12:'等比级数'
}
export const labs=[...base.scenes,...a.scenes,...space.scenes,...signals.scenes].map(({id,section,title})=>{
 const [c,s]=section.split('.').map(Number)
 return {id,title,section,tag:labels[id],order:c*100+s,group:id==='S28'?6:space.scenes.some(v=>v.id===id)?(c>=10?6:5):c<=2?1:c===3?2:c<=6?3:4}
}).sort((l,r)=>l.order-r.order)
export const hasLab=(section:string)=>labs.some(s=>s.section===section)
export const completed=(id:string)=>localStorage.getItem('lab.082.'+id)==='done'
export const remember=(id:string)=>{try{localStorage.setItem('lab.082.'+id,'done')}catch{/* No persistent storage */}}

