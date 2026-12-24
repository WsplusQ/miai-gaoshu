import Arena from './model.js'
import raw from './bank.data?raw'
const {titles,cards,catalog,meta,questions:all}=JSON.parse(raw)

export function mountField(root,host,pets,entry,section){
let busy=false,stored=false,live=true
async function guard(task){
 if(busy)return
 busy=true
 try {await task()}catch(e){console.error(e);host.error()}
 finally{busy=false}
}
const $=id=>root.getElementById(id)
const top=()=>{if(live)root.host.closest('main.content')?.scrollTo(0,0)}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(id,text,main=false)=>'<button type="button" id="'+id+'" class="'+(main?'main':'')+'">'+text+'</button>'
const on=(id,fn)=>{if($(id))$(id).onclick=e=>{if(!busy)fn(e)}}
const mentor=(n,s)=>'<div class="mentor"><img alt="大肥鱼" src="'+pets[n]+'"><p>'+esc(s)+'</p></div>'
const book=new Map(all.filter(q=>host.wrongKeys.has(q.key)).map(q=>[q.id,q]))
const units=new Map(catalog.map(u=>[u.id,u])),chapters=[...new Set(catalog.map(u=>u.c))]
const sections=c=>catalog.filter(u=>u.c===c)
const byUnit=new Map(catalog.map(u=>[u.id,all.filter(x=>x.sectionId===u.id)]))
let focusSkill=null,consulted=false,chapter=5,selected=new Set(),cross=false,source='mixed',count=5,queue,q,mode,round,attempts,hints,revealed,won,used,added,variant,order,pick
const shuffle=a=>{a=[...a];for(let j=a.length-1;j>0;j--){let k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a}
function page(html){
 $('page').innerHTML=html
 // 只在推演式顶层的分号处断行，分数、上下标与括号里的内容保持完整。
 for(const math of $('page').querySelectorAll('.formula math[display="block"]')){
  const row=math.querySelector('semantics > mrow')
  if(!row||math.getBoundingClientRect().width<math.closest('.formula').clientWidth-32)continue
  let depth=0
  const groups=[[]]
  for(const node of row.children){
   if(node.localName==='mo'){
    if(['(','[','{'].includes(node.textContent))depth++
    if([')',']','}'].includes(node.textContent))depth--
    if(!depth&&node.textContent===';'){groups.push([]);continue}
   }
   if(node.localName!=='mspace'||groups.at(-1).length)groups.at(-1).push(node)
  }
  if(groups.length<2||groups.some(g=>!g.length))continue
  const lines=groups.map(group=>{
   const line=math.cloneNode(false)
   line.append(...group)
   return line
  })
  math.replaceWith(...lines)
 }
 $('top').textContent='练习场待复习 '+book.size+' 题'
}
const formula=(m,label='')=>m?'<div class="formula">'+(label?'<small>'+label+'</small>':'')+m+'</div>':''
function lesson(s,fromQuiz=false){
 const u=units.get(s),w=u.walk,box=$('lesson')
 let n=0
 box.innerHTML='<nav><small>§'+s+'　'+esc(u.title)+'</small>'+btn('close','返回'+(fromQuiz?'作答':'上页'))+'</nav><h2>基础例题</h2><p>'+esc(w.prompt)+'</p>'+formula(w.eq)+'<div id="steps"></div><nav><small id="stepIndex"></small>'+btn('more','看第一步',true)+'</nav>'
 box.showModal();box.scrollTop=0
 on('close',()=>box.close())
 $('stepIndex').textContent='共 '+w.steps.length+' 步'
 on('more',()=>{
  if(n===w.steps.length){box.close();return}
  const x=w.steps[n++]
  $('steps').insertAdjacentHTML('beforeend','<div class="step"><b>第 '+n+' 步</b>'+formula(x.math)+'<p>'+esc(x.note)+'</p></div>')
  $('stepIndex').textContent=n+' / '+w.steps.length
  if(n===w.steps.length)$('steps').insertAdjacentHTML('beforeend',formula(w.result,'例题答案')+'<p>'+esc(u.tip)+'</p>')
  $('more').textContent=n===w.steps.length?'看完了，返回':'看下一步'
  box.scrollTop=box.scrollHeight
 })
}
let ratio=50
const pool=()=>all.filter(x=>selected.has(x.sectionId)&&Arena.matches(x,source)&&(!focusSkill||focusSkill===x.skillId))
function setup(){
 top()
 page('<article class="setup"><nav><h1 id="heading"></h1>'+btn('book','错题本 · '+book.size)+'</nav>'+
 '<div class="tabs" role="group" aria-label="练习模式">'+[['mixed','综合练习'],['topic','专题强化'],['course','课程回练']].map(([id,t])=>btn(id,t)).join('')+'</div>'+
 '<div class="modeinfo"><b id="summary"></b><small id="help"></small><div id="ratioBox" class="row"><label>课程题占比 <select aria-label="课程题占比" id="ratio">'+[20,30,40,50,60,70,80].map(n=>'<option value="'+n+'">'+n+'%</option>').join('')+'</select></label><div class="mixbar"><i></i></div></div></div>'+
 '<div class="row"><select aria-label="选择章节" id="chapter">'+chapters.map(c=>'<option value="'+c+'">第 '+c+' 章　'+esc(sections(c)[0].chapter)+'</option>').join('')+'</select><label class="cross"><input type="checkbox" id="cross">跨章选题</label>'+btn('all','全选本章')+btn('reset','清空')+'</div><div id="sections"></div>'+
 '<nav class="launch"><small id="total" aria-live="polite"></small><div class="row">本轮题量 <select id="count" aria-label="本轮题量">'+[1,2,3,4,5,8,10,15,20].map(n=>'<option>'+n+'</option>').join('')+'</select></div>'+btn('go','开始练习 →',true)+'</nav></article>')
 $('chapter').value=chapter;$('count').value=count;$('cross').checked=cross;$('ratio').value=ratio
 const viable=id=>byUnit.get(id).some(x=>Arena.matches(x,source))
 const mark=()=>sections(chapter).filter(u=>viable(u.id)).forEach(u=>selected.add(u.id))
 const sync=()=>{
  const rows=pool(),n=rows.length,num=Math.min(n,count)
  const mix=Arena.splitMix(rows,count,ratio)
  root.querySelectorAll('[data-skill]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.skill===focusSkill)))
  for(const node of root.querySelectorAll('.unit input'))node.checked=selected.has(node.value)
  const label=focusSkill&&n?meta[rows[0].id].label:''
  const stages=n&&rows.some(x=>x.role==='母题')?' · 母题优先':''
  const scope=selected.size+' 节 · 可用 '+n+' 道'
  const composition='课程 '+mix.course+' 题 + 专题 '+mix.topic+' 题'+(mix.adjusted?'（按库存补足）':'')
  $('summary').textContent=source==='mixed'?'本轮配比　'+composition:source==='topic'?(label?'专练「'+label+'」'+stages:'按考法强化　'+new Set(rows.map(x=>x.skillId)).size+' 个专题'):'教材同步　'+rows.filter(q=>q.options).length+' 道单选 · '+rows.filter(q=>!q.options).length+' 道数值'
  $('total').textContent=(label?'专练「'+label+'」'+stages+'　':source==='mixed'?composition+'　':'')+scope+(cross&&selected.size?'　'+[...selected].join('、'):'')
  $('ratioBox').querySelector('i').style.width=(num?100*mix.course/num:0)+'%'
  $('go').disabled=!n;$('go').textContent=n?'开始练习 · '+num+' 题 →':'请先选题'
 }
 function grid(){
  root.querySelector('.setup').dataset.mode=source
  for(const tab of ['mixed','topic','course'])$(tab).setAttribute('aria-pressed',String(source===tab))
  $('heading').textContent={mixed:'今天练哪几节？',topic:'挑一个考法练透',course:'回到课本，巩固基础'}[source]
  $('ratioBox').hidden=source!=='mixed'
  $('help').textContent={mixed:'勾选小节，再调课程与专题的比例。题量不足时自动补足。',topic:'点标签专练一种考法。分层专题按母题、变式、综合、易错题递进，其余练同类变式。',course:'只抽课程中的自动判分题。纸笔题可从「同步练习」进入。'}[source]
  $('sections').innerHTML=sections(chapter).map(u=>{
   const s=u.id,items=byUnit.get(s),d=items.filter(x=>!x.course),courses=items.filter(x=>x.course),enabled=viable(s)
   const labels=[...new Map(d.map(x=>[x.skillId,meta[x.id].label]))]
   const stats={mixed:'课程 '+courses.length+' 题　·　专题 '+d.length+' 题',topic:labels.length+' 个考法 · '+d.length+' 道题',course:courses.length?courses.map(x=>x.role+' / '+(x.options?'单选':'数值')).join('　'):'本节请回课程做纸笔题'}[source]
   const topics=source!=='topic'?'':'<div class="topics">'+labels.map(([id,name])=>{
    const qs=d.filter(q=>q.skillId===id)
    return '<button type="button" data-skill="'+esc(id)+'">'+esc(name)+'　'+qs.length+' 题'+(qs.some(q=>q.role==='母题')?' · 分层':'')+'</button>'
   }).join('')+'</div>'
   return '<div class="unit'+(enabled?'':' empty')+'"><label><input type="checkbox" value="'+s+'" '+(enabled?'':'disabled')+'><span><b>§'+s+'　'+esc(u.title)+'</b>'+(u.optional?'<em>选学</em>':'')+'<small>'+esc(stats)+'</small></span></label>'+topics+
    '<div class="unitbar">'+(enabled?btn('only'+s,'只选本节'):'')+(source==='course'?btn('sync'+s,'同步练习 ↗'):btn('learn'+s,'看例题 ↗'))+'</div></div>'
  }).join('')
  root.querySelectorAll('[data-skill]').forEach(el=>el.onclick=()=>{
    const id=el.dataset.skill
    focusSkill=focusSkill===id?null:id
    selected=new Set([all.find(x=>x.skillId===id).sectionId]);sync()
  })
  $('sections').querySelectorAll('input').forEach(x=>x.onchange=()=>{
    focusSkill=null;if(x.checked)selected.add(x.value);else selected.delete(x.value);sync()
  })
  sections(chapter).forEach(u=>{
   on('learn'+u.id,()=>lesson(u.id))
   on('sync'+u.id,()=>host.course(u.id))
   on('only'+u.id,()=>{focusSkill=null;selected=new Set([u.id]);sync()})
  });sync()
 }
 $('ratio').onchange=e=>{ratio=Number(e.target.value);sync()}
 $('count').onchange=e=>{count=Number(e.target.value);sync()}
 $('chapter').onchange=e=>{focusSkill=null;chapter=Number(e.target.value);if(!cross){selected.clear();mark()}grid()}
 $('cross').onchange=e=>{focusSkill=null;cross=e.target.checked;if(!cross){selected=new Set([...selected].filter(s=>units.get(s).c===chapter));if(!selected.size)mark()}sync()}
 for(const tab of ['mixed','topic','course'])on(tab,()=>{
   if(tab===source)return
   focusSkill=null;source=tab;selected=new Set([...selected].filter(viable))
   grid()
 })
 on('reset',()=>{selected.clear();focusSkill=null;sync()})
 on('all',()=>{focusSkill=null;mark();sync()})
 on('book',wrong)
 on('go',()=>{
   const rows=pool()
   if(rows.length)start(Arena.plan(rows,count,source,ratio,shuffle),'practice')
 })
 grid()
}

function wrong(){
 top()
 page('<article><h1>练习场错题</h1><p>这里留着当时的具体题目和参数。独立重做答对后移出。</p>'+([...book.values()].map(x=>'<div class="line"><small>§'+x.sectionId+' '+esc(titles[x.sectionId])+'</small><p>'+esc(x.prompt)+'</p>'+btn('redo-'+x.id,'重做这道题')+'</div>').join('')||mentor(0,'暂时没有待复习的题。去挑几道试试吧。'))+'<nav>'+btn('home','选范围')+(book.size?btn('redo','重做全部',true):'')+'</nav></article>')
 on('home',setup);on('redo',()=>start([...book.values()],'review'))
 for(const x of book.values())on('redo-'+x.id,()=>start([x],'review'))
}
function start(list,m){
 if(!list.length)return
 mode=m;queue=list.slice();round={total:list.length,completed:0,solo:0,help:0,fixed:0,extra:0,rice:0,stored:new Set(),engaged:false,first:list[0]}
 used=new Set(list.map(x=>x.id))
 next()
}
function next(){if(!queue.length)return finish();begin(queue.shift(),false)}
function begin(x,v){
 top();stored=false;q=x;variant=v;consulted=false;attempts=hints=0;revealed=won=added=false;pick=null
 order=q.options?shuffle(q.options.map((o,i)=>i)):[]
 draw()
}
function explanation(){
 const m=meta[q.id],ans=q.kind==='choice'?q.options[q.answer.index].text:q.answer.value
 const tip=q.commonErrors?.[0]
 return '<div class="explain"><b>答案　'+esc(ans)+'</b>'+formula(m.method,'从一般式出发')+formula(m.work,'代入本题')+'<ol>'+q.solution.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+(q.options?'<details><summary>逐项看选项</summary>'+order.map((v,i)=>'<p><b>'+('ABCD'[i])+'　'+esc(q.options[v].text)+(v===q.answer.index?' ✓':'')+'</b><br>'+esc(q.options[v].why)+'</p>').join('')+'</details>':'')+(tip?'<p>易错点　'+esc(tip.wrong)+'</p>'+(tip.why&&!q.solution.some(s=>s.includes(tip.why))?'<p>'+esc(tip.why)+'</p>':''):'')+'</div>'
}
async function storeWrong(){
 if(stored)return
 await host.addWrong(q.key)
 stored=true
 await host.record(q.key,false)
 round.engaged=true;book.set(q.id,q);round.stored.add(q.id)
}
async function submit(){
 if(won||revealed)return
 const ok=Arena.grade(q,q.kind==='choice'?pick:$('answer').value)
 if(ok===undefined){$('msg').textContent=q.options?'请先选一个答案。':'请填整数、小数或分数，分母不能为零。本次不计错。';return}
 round.engaged=true
 if(!ok){attempts++;draw();$('answer')?.focus();return}
 if(mode==='review'&&!variant&&!attempts&&!hints&&!consulted){
  await host.clearWrong(q.key)
  book.delete(q.id)
 }
 won=true
 if(variant)round.extra++;else round.completed++
 if(attempts)round.fixed++
 if(consulted||hints||attempts)round.help++;else round.solo++
 await host.record(q.key,true,!!(consulted||hints||attempts),mode==='review'&&!variant)
 added=await host.reward(q.key);if(added==='earned')round.rice++
 draw()
}
function draw(){
 const m=meta[q.id],c=cards[q.skillId],u=units.get(q.sectionId)
 const options=all.filter(x=>x.sectionId===q.sectionId&&x.skillId===q.skillId&&!used.has(x.id))
 const note=won?({earned:'答对啦，给本鱼添了 1 碗白饭！',repeat:'今天这道题已经领过饭啦，复习也值得夸夸。',capped:'答对啦！今天的答题奖励或饭盒已满。',unavailable:'答对啦！暂时无法确认白饭到账。'}[added]):
 revealed?'看完解析，再试着自己算一次吧。':attempts?(c?.pet||'差一点喵。要不要先拆开看，再自己试一遍？'):'先动笔，卡住了就点「不会做」。'
 let html='<article data-qid="'+esc(q.id)+'"><nav><small>'+(variant?'同类变式':mode==='transfer'?(host.task.related?'同节迁移':'隔天变式'):mode==='review'?'错题重做':q.course?'课程回练':'专题强化')+(q.role&&!q.course?' · '+esc(q.role):'')+'　§'+q.sectionId+' '+esc(titles[q.sectionId])+'</small><small>主练 '+(round.total-queue.length)+' / '+round.total+'　🍚 +'+round.rice+'</small></nav><h2>'+(m.stem||esc(q.prompt))+'</h2>'
 if(!won&&!revealed)html+='<form id="form" class="row">'+(q.options?'<div class="options">'+order.map((v,i)=>'<button type="button" aria-pressed="'+(pick===v)+'" data-idx="'+v+'">'+('ABCD'[i])+'　'+esc(q.options[v].text)+'</button>').join('')+'</div>':'<input type="text" autocomplete="off" id="answer" maxlength="80" aria-label="你的答案" placeholder="整数、小数或分数">')+'<button class="main">提交答案</button></form><div role="status" id="msg">'+(attempts?'还没算对，可以直接修改。':'')+'</div>'
 html+=mentor(won?0:attempts||revealed?1:0,note)
 if(won||revealed)html+=explanation()
 else if(hints){
  const cues=q.course?q.hints:[q.useOwnHints?q.hints[0]:c?.ask||q.hints[0],q.useOwnHints?q.hints[1]:c?.method||q.hints[1],...q.hints.slice(2),q.selfCheck||c?.check||u.tip]
  html+='<div class="explain">'+cues.slice(0,hints).map((s,i)=>'<p><b>'+(['先看','方法',...(cues.length===4?['代入']:[]),'自查'][i]||'提示')+'　</b>'+esc(s)+'</p>'+(i===1?formula(m.method):'')).join('')+'</div>'
 }
 if(mode==='transfer'&&!variant)html+='<small>'+(won&&!consulted&&!hints&&!attempts?'独立通过，已完成本次巩固。':'第一次独立答对即可完成巩固，用提示或重试后明天再来。')+'</small>'
 if(won&&mode==='review'&&!variant&&!book.has(q.id))html+='<p>原题已订正，到「复习」查看巩固安排。</p>'
 if(won&&book.has(q.id))html+='<p>错题本保留原题，等下次不看提示独立做对再移出。</p>'
 if(!won&&!revealed){
   html+='<div class="row">'+(hints<(q.course?q.hints.length:q.hints.length+1)?btn('hint',['不会做 · 看思路','下一步怎么做',...(!q.course&&q.hints.length===3?['接下来呢']:[]),'怎样自查'][hints]||'再看提示'):'')+btn('reveal','展开完整解析')+btn('keep','收进错题本')+'</div>'
 }else{
   html+='<div class="row">'+(options.length?btn('variant','出一道变式',true):'')+btn('next',queue.length?'下一题 →':'本轮结算 →',!options.length)+'</div>'
 }
 html+='<nav>'+btn('lessonBtn','回看本节例题')+btn('finish','提前结算')+'</nav></article>'
 const old=$('answer')?.value
 page(html)
 if($('form')){
  if(old&&(attempts||hints))$('answer').value=old
  $('form').onsubmit=e=>{e.preventDefault();void guard(submit)}
  root.querySelectorAll('[data-idx]').forEach(o=>o.onclick=()=>{pick=Number(o.dataset.idx);root.querySelectorAll('[data-idx]').forEach(b=>b.setAttribute('aria-pressed',String(o===b)));$('msg').textContent=''})
 }
 on('hint',()=>{hints++;round.engaged=true;draw()})
 on('lessonBtn',()=>{if(!won&&!revealed){round.engaged=true;consulted=true}lesson(q.sectionId,true)})
 on('reveal',()=>guard(async()=>{await storeWrong();revealed=true;draw()}))
 on('keep',()=>guard(async()=>{await storeWrong();await next()}))
 on('variant',()=>{const x=source==='topic'?Arena.plan(options,1,'topic',ratio,shuffle)[0]:shuffle(options)[0];used.add(x.id);begin(x,true)})
 on('next',()=>guard(next))
 on('finish',()=>guard(async()=>{if(!won&&(attempts||hints))await storeWrong();await finish()}))
}
async function finish(){
 top()
 const r=round,state=Arena.verdict(r),stats=[['主练答对',r.completed+' / '+r.total],['变式答对',r.extra],['当场订正',r.fixed],['本轮白饭','+'+r.rice]]
 const [n,badge,headline,line,alt]={
  idle:[5,'暂时休息','这轮还没开始作答','下次可以先选一道例题，跟本鱼慢慢算。','大肥鱼安静等你'],
  comfort:[3,'本鱼陪你练','先一起弄懂一道吧','这次有点难喵。先看看第一步是怎么想到的，下一次我们从这里出发。','大肥鱼有点失落，坐下来陪你'],
  progress:[4,'本轮小结',r.fixed?'你把算错的题追回来啦！':r.extra?'换个条件，你也算出来啦！':'有进展，接着来喵！','先把卡住的那一步练熟，再挑战剩下的题。','大肥鱼欣慰点头'],
  perfect:[2,'MVP　·　主练全对',r.total+' 题全拿下啦！','本鱼宣布，这轮的主角就是你喵！','大肥鱼高兴地欢呼']
 }[state]
 let prize=''
 if(state==='perfect'&&mode==='practice'){
  const reason=await host.arena()
  const message={granted:'今日 MVP · 图鉴激活次数 +1', 'daily-limit':'今天的 MVP 图鉴奖励已经领过啦',full:'已有足够次数点亮全部图鉴',error:'本轮图鉴奖励未能确认，请到仓库查看'}[reason]
  prize='<div class="prize"><b>'+message+'</b>'+btn('gallery','去图鉴 →')+'</div>'
 }
 const focus=[...r.stored].map(id=>book.get(id)).find(Boolean)||r.first
 page('<article data-outcome="'+state+'"><div class="hero '+state+'"><span class="tag">'+badge+'</span><img alt="'+alt+'" src="'+pets[n]+'"><h1>'+headline+'</h1><p>'+line+'</p></div>'+prize+'<div class="stats">'+stats.map(([s,n])=>'<div><b>'+n+'</b><small>'+s+'</small></div>').join('')+'</div><p>含变式共独立答对 '+r.solo+' 题，借助提示或重试答对 '+r.help+' 题。错题本还留着 '+book.size+' 题。</p><nav>'+btn('home','重新选范围',state==='perfect')+(state==='perfect'?'':btn('look','看 §'+focus.sectionId+' 例题',true))+btn('field-wrong','打开错题本')+'</nav></article>')
 on('gallery',host.gallery);on('home',setup);on('field-wrong',wrong);on('look',()=>lesson(focus.sectionId))
}
chapter=units.get(section)?.c||1
selected=new Set(entry==='section'&&units.has(section)?[section]:sections(chapter).map(u=>u.id))
const assigned=host.task&&all.find(x=>x.key===host.task.target)
if(entry==='transfer'&&assigned)start([assigned],'transfer')
else if(entry==='wrong')wrong();else setup()
return ()=>{
 live=false
 if(!busy&&q&&!stored&&!won&&(attempts||hints))void guard(storeWrong)
}
}
