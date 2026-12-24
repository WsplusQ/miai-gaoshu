// Produce a compact link table. Do not load the full arena bank during reading.
module.exports=function(lessons){
 const fs=require('node:fs'),bank=JSON.parse(fs.readFileSync('src/renderer/src/math/arena/bank.data','utf8'))
 const arena=bank.questions.filter(q=>!q.course)
 const focus={'1.9':'对数与连续性','3.6':'斜渐近线','3.8':'牛顿迭代','5.5':'伽马函数换元','6.1':'流量累积','6.3':'静水压力','7.1':'指数解代入','7.6':'线性叠加','7.9':'欧拉方程的幂解','7.10':'微分方程组消元','8.4':'直线与平面','8.6':'投影与消元','9.9':'泰勒展开的混合项','9.10':'最小二乘拟合斜率','10.5':'积分号下求导','11.7':'斯托克斯公式','12.6':'一致误差'}
 const links={}
 for(const l of lessons.filter(l=>l.c)){
   const section=arena.filter(t=>t.sectionId===l.id)
   for(const q of l.questions){
     const key=l.id+':'+q.id
     const rank=t=>q.raw.variantIds?.includes(t.id)?0:t.mathMode==='paper'?2:1
     const match=l.questions.filter(t=>t!==q&&t.stem!==q.stem&&t.raw.skillId&&t.raw.skillId===q.raw.skillId).sort((a,b)=>rank(a)-rank(b))
     const related=section.filter(t=>bank.meta[t.id].label===focus[l.id])
     links[key]=match.length?{keys:match.map(t=>l.id+':'+t.id)}:{keys:(related.length?related:section).map(t=>t.key),related:true}
   }
   for(const q of section){
     const same=section.filter(t=>t!==q&&t.skillId===q.skillId&&t.prompt!==q.prompt)
     links[q.key]={keys:(same.length?same:section.filter(t=>t!==q&&t.prompt!==q.prompt)).map(t=>t.key)}
   }
 }
 for(const [k,v] of Object.entries(links))if(!v.keys.length||v.keys.some(t=>!links[t]||t===k))throw Error('缺少可用变式 '+k+' -> '+JSON.stringify(v.keys.filter(t=>!links[t]||t===k)))
 return links
}
