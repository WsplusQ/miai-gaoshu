// 纯函数，既供单文件页面调用，也供 Node 测试。无需预先知道每套题有多长。
const Arena=(()=>{
 const matches=(q,source)=>source==='mixed'||(source==='course'?q.course===true:!q.course)
 function deal(rows,count,shuffle){
  const byUnit=new Map()
  for(const q of rows){
   const groups=byUnit.get(q.sectionId)||new Map()
   if(!groups.has(q.skillId))groups.set(q.skillId,[])
   groups.get(q.skillId).push(q)
   byUnit.set(q.sectionId,groups)
  }
  // 每节每轮取一个新题型，所有题型抽过一遍后才取第二个参数。
  const units=shuffle([...byUnit.values()].map(b=>shuffle([...b.values()].map(g=>shuffle(g)))))
  const out=[]
  while(out.length<Math.min(count,rows.length)){
   let n=0
   for(const group of units)n=Math.max(n,group.length)
   for(let i=0;i<n;i++)for(const group of units){
    if(group[i]?.length)out.push(group[i].pop())
    if(out.length>=count)return out
   }
  }
  return out
 }
 function verdict(r){
  if(!r.completed&&!r.extra&&!r.engaged)return 'idle'
  if(r.completed===r.total&&r.total>0)return 'perfect'
  if(!r.completed&&!r.extra)return 'comfort'
  return 'progress'
 }
 function parse(s){
  s=s.trim().replaceAll('−','-').replace(/\s*\/\s*/g,'/')
  if(s.length>80||!/^[+-]?(?:\d+\/\d+|\d+(?:\.\d*)?|\.\d+)$/.test(s))return
  if(s.includes('/')){const [n,d]=s.split('/').map(BigInt);if(d)return [n,d];return}
  return [BigInt(s.replace('.','')),10n**BigInt((s.split('.')[1]||'').length)]
 }
 function grade(q,value){
  if(q.kind==='choice')return Number.isInteger(value)&&value>=0&&value<q.options.length?value===q.answer.index:undefined
  const a=parse(value),b=parse(q.answer.value)
  return a&&b?a[0]*b[1]===a[1]*b[0]:undefined
 }
// 按实际库存给出可兑现的配比。某类题量不足时由另一类补足。
function splitMix(rows,count,percent){
 const n=Math.min(count,rows.length),available=rows.filter(x=>x.course).length
 const target=Math.round(n*percent/100)
 const course=Math.max(n-(rows.length-available),Math.min(available,target))
 return {course,topic:n-course,adjusted:course!==target}
}
function plan(rows,count,source,percent,shuffle){
 if(source==='mixed'){
  const size=splitMix(rows,count,percent)
  const result=[...deal(rows.filter(x=>x.course),size.course,shuffle),
   ...deal(rows.filter(x=>!x.course),size.topic,shuffle)]
  return shuffle(result)
 }
 if(source==='course')return deal(rows,count,shuffle)
 // 专练中同一技能先母题，再基础变式、综合和易错。无分层标注的技能按同类变式练。
 const groups=new Map()
 for(const q of rows){
  if(!groups.has(q.skillId))groups.set(q.skillId,[])
  groups.get(q.skillId).push(q)
 }
 const stage=q=>({'母题':0,'基础题':1,'变式题':1,'专题':2,'易错题':3})[q.role]??1
 const ordered=shuffle([...groups.values()]).map(a=>shuffle(a).sort((x,y)=>stage(x)-stage(y)))
 const result=[]
 for(let i=0;result.length<Math.min(count,rows.length);i++){
  for(const a of ordered)if(a[i]&&result.length<count)result.push(a[i])
 }
 return result
}

 return {matches,deal,verdict,grade,splitMix,plan}
})()

export default Arena
