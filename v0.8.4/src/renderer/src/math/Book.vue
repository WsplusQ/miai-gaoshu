<script setup lang="ts">
import {computed,ref,watch,defineAsyncComponent} from 'vue'
import {useBook,tex} from './state'
import Notebook from './Notebook.vue'
import Mastery from './Mastery.vue'
import Assignments from './Assignments.vue'
import LessonText from './LessonText.vue'
import {useProgressStore} from '../stores/progress'
import MiMascot from '../components/base/MiMascot.vue'
import {hasLab} from './lab/catalog'
const Guide=defineAsyncComponent(()=>import('./guide/Guide.vue'))
const LabView=defineAsyncComponent(()=>import('./lab/LabView.vue'))
const ArenaView=defineAsyncComponent(()=>import('./arena/ArenaView.vue'))
const b=useBook(),p=useProgressStore(),step=ref(0),show=ref(false),draft=ref('')
const voice=ref<'gentle'|'rigorous'>(localStorage.getItem('lessonVoice')==='rigorous'?'rigorous':'gentle')
const u=computed(()=>b.unit)
const hasVoices=computed(()=>!!(u.value as any).versions)
const v=computed<any>(()=>hasVoices.value?(u.value as any).versions[voice.value]||null:null)
type WalkStep={formula:string;note:string}
type Walk={prompt:string;equation:string;answer:string;steps:WalkStep[]}
const w=computed<Walk|null>(()=>((v.value?.walk||u.value.walk) as Walk|null))
const lead=computed(()=>v.value?.intro||v.value?.guide||u.value.guide)
const concept=computed<any[]>(()=>Array.isArray(v.value?.concept)?v.value.concept:[])
const tip=computed(()=>v.value?.tip||u.value.tip)
const index=computed(()=>b.units.findIndex(x=>x.id===u.value.id))
const list=computed<any[]>(()=>b.tab==='wrong'?b.wrong:b.tab==='exam'?b.exams:u.value.questions)
const done=computed(()=>p.learnedSet.has(b.active))
watch(()=>b.active,()=>{step.value=0;show.value=false;draft.value=''})
function setVoice(x:'gentle'|'rigorous'){
 if(voice.value===x)return
 voice.value=x
 localStorage.setItem('lessonVoice',x)
 step.value=0
 show.value=false
}
function finish(){p.markLearned(b.active,!done.value);void p.flush()}
const titles:Record<string,string>={exam:'考试冲刺',wrong:'错题本',practice:'同步练习',stars:'我的收藏',review:'每日复习'}
</script>
<template>
<!-- 路由过渡只作用于这个固定容器。切换练习场时，异步组件不会继承旧页面的透明入场状态。 -->
<div class="math-page">
<Guide v-if="b.tab==='guide'&&u.id==='1.1'"/>
<ArenaView v-else-if="b.tab==='arena'" :key="b.arenaSeq" />
<LabView v-else-if="b.tab==='lab'||b.tab==='lab-view'" />
<article v-else class="cal book" :class="{readable:b.tab==='read'}">
<Mastery v-if="b.tab==='mastery'"/>
<Notebook v-else-if="b.tab==='notes'"/>
<template v-else>
<div class="flex between trail"><button @click="b.go('read')">{{u.c? (u.c<8?'上册':'下册')+'　/　第 '+u.c+' 章　'+u.chapter:u.chapter}}</button><div class="flex"><Notebook v-if="b.tab==='read'&&u.c" reading :voice="voice"/><button id="star" :disabled="!p.loaded" @click="p.toggleFavorite(b.active);p.flush()">{{p.favoriteSet.has(b.active)?'★ 已收藏':'☆ 收藏本节'}}</button></div></div>
<template v-if="b.tab==='read'">
<section class="sheet intro">
<div class="flex between"><div><small v-if="u.c">同济高等数学 · 第八版</small><h1>{{u.c?'§'+u.id+'　':''}}{{u.title}}</h1></div><MiMascot pose="guide" size="s"/></div>
<div v-if="hasVoices" class="voice-tabs" role="tablist" aria-label="讲解版本">
<button :class="{chosen:voice==='gentle'}" role="tab" :aria-selected="voice==='gentle'" @click="setVoice('gentle')">耐心温柔版</button>
<button :class="{chosen:voice==='rigorous'}" role="tab" :aria-selected="voice==='rigorous'" @click="setVoice('rigorous')">严谨逻辑版</button>
</div>
<button v-if="u.id==='1.1'" style="margin:8px 0 8px 10px;background:var(--mi-blue-ink);color:var(--mi-bg)" class="primary" id="path-enter" @click="b.go('guide')">跟着大肥鱼学 →</button>
<button id="section-lab" v-if="hasLab(u.id)" class="soft" style="margin-left:10px" @click="b.go('lab-view')">本节实验 →</button>
<p class="lead"><LessonText v-if="v" :text="lead"/><template v-else>{{lead}}</template></p>
<div v-if="!concept.length" class="cue"><b>留意一下</b>　{{tip}}</div>
</section>
<section v-if="concept.length" class="sheet concept">
<h2>把道理讲透</h2>
<div v-for="(sec,i) in concept" :key="i" class="concept-item">
<h3><LessonText :text="sec.heading"/></h3>
<p><LessonText :text="sec.text"/></p>
</div>
<div class="cue concept-cue"><b>留意一下</b>　<LessonText :text="tip"/></div>
</section>
<section v-if="w" class="sheet" id="walk">
<div class="flex between"><h2>例题</h2><small>演示不计分</small></div>
<p><LessonText :text="w.prompt"/></p><div class="equation" v-html="tex(w.equation)"></div>
<details><summary>随手算一算</summary><textarea v-model="draft" rows="3" placeholder="同一题切换讲解保留草稿，换节后清空"></textarea></details>
<div class="flex wrap">
<button class="primary" id="walkstep" @click="show=false;step=step===w.steps.length?0:step+1">{{step===0?'一步步讲':step===w.steps.length?'重新推导':'下一步'}}　{{step}} / {{w.steps.length}}</button>
<button class="soft" @click="show=!show">{{show?'收起答案':'看答案'}}</button>
<button v-if="step>0" @click="step--">上一步</button>
</div>
<div v-for="(s,i) in w.steps.slice(0,step)" :key="i" class="step"><b>第 {{i+1}} 步</b><div class="formula" v-html="tex(s.formula)"></div><p><LessonText :text="s.note"/></p></div>
<div v-if="show" class="equation" v-html="tex(w.answer)"></div>
</section>
<section v-else class="sheet"><h2>想一想</h2><p>{{u.example}}</p><p>{{u.more}}</p></section>
<div class="sheet flex wrap between">
<button id="learned" :disabled="!p.loaded" :class="done?'soft':'primary'" @click="finish">{{done?'✓ 已学完 · 撤销':'学完本节'}}</button>
<button v-if="u.c" class="soft" id="arena-section" @click="b.enterArena('section')">本节练习场 →</button>
<button id="practice" class="soft" @click="b.go('practice')">同步练习 · {{u.questions.length}} 题</button>
<button v-if="index+1<b.units.length && (!u.c || b.units[index+1].c!==0)" @click="b.open(b.units[index+1].id)">下一节 →</button>
</div>
</template>
<template v-else>
<section class="sheet"><div class="flex between"><h1>{{titles[b.tab]}}</h1><button @click="b.go('read')">返回导学</button></div>
<template v-if="b.tab==='review'">
<Assignments/><p>从已学的章节里抽题，优先复习最近出错的知识点。复习答对后，错题仍可单独订正。</p><small>纸笔自评通过也计入整卷全对。用提示后通过仍算完成，独立全部通过才获得全对奖励。</small>
<template v-if="p.learnedSet.size"><div class="flex wrap"><select v-model.number="b.reviewSize" aria-label="复习题量" style="width:120px"><option v-for="n in 16" :key="n" :value="n+4">{{n+4}} 道</option></select>
<button id="review" class="primary" @click="b.review()">开始复习</button></div><small>已学 {{p.learnedSet.size}} 节（含补习）。题量不足时按实际题数开练。</small></template>
<button v-else class="soft" @click="b.go('read')">先到课末标记学完本节 →</button></template>
<template v-else-if="b.tab==='stars'">
<p v-if="!b.stars.length">点击课程右上角的 ☆ 就能收藏。</p>
<button v-for="a in b.stars" :key="a.id" class="rowbtn" @click="b.open(a.id)">{{a.c?'§'+a.id+'　':''}}{{a.title}}</button></template>
<template v-else>
<button v-if="b.tab==='wrong'&&b.arenaCount" id="arena-wrong" class="soft wide" @click="b.enterArena('wrong')">练习场专题错题 · {{b.arenaCount}} 道　查看及重做 →</button>
<p v-if="b.tab==='wrong'">{{list.length?'在这里独立重做，通过后移出错题本。':b.arenaCount?'专题错题保留了原题参数，点上方按钮重做。':'暂时没有待订正的题目。'}}</p>
<p v-else-if="b.tab==='exam'">试卷题共 {{list.length}} 道。提交前隐藏提示，纸笔题对照步骤自评。</p>
<p v-else>{{u.title}} · 共 {{list.length}} 题</p>
<button v-if="list.length" class="primary" id="all" @click="b.launch(list,b.tab==='wrong'?'wrong':b.tab==='exam'?'search':'lesson')">按顺序练习全部 →</button>
<button v-if="b.tab==='practice'&&u.id==='1.1'" class="soft" @click="b.go('guide')">分层陪学</button>
<button v-if="b.tab==='practice'" class="soft" @click="b.random()">打乱顺序</button>
<button v-for="(q,i) in list" :key="q.id" class="rowbtn" :data-q="q.id" @click="b.launch([q],b.tab==='wrong'?'wrong':b.tab==='exam'?'search':'lesson')">
<small>{{i+1}}　{{q.raw.role}}　·　{{q.mathMode==='paper'?'纸笔自评':q.mathMode==='choice'?'单选':'自动验算'}} {{b.practiced.has(q.raw.sectionId+':'+q.id)?'　✓ 已练':''}}</small>
{{q.stem}}</button></template>
</section>
</template>
</template>
</article>
</div>
</template>
