<script setup lang="ts">
import {computed,ref} from 'vue'
import {useBook} from './state'
import {useStudy} from './study'
import {useQuizStore} from '../stores/quiz'
import {useProgressStore} from '../stores/progress'
import Assignments from './Assignments.vue'
const b=useBook(),study=useStudy(),p=useProgressStore(),quiz=useQuizStore()
const labels=['未学习','已理解','待巩固','已掌握','需复习']
const filter=ref(-1),chapter=ref(0)
const rows=computed(()=>{
 const wrong=new Set(quiz.wrongbook.filter(e=>!e.removed&&!e.cleared).map(e=>e.key.split(':')[0]))
 const tasks=new Set(study.tasks.map(t=>t.origin.split(':')[0]))
 return b.units.filter(u=>u.c).map(u=>{
  const m=study.data.marks[u.id],aged=m&&study.today-m.at>=14
  const practiced=u.questions.some(q=>b.practiced.has(u.id+':'+q.id))
  const status=wrong.has(u.id)||m?.state==='wrong'||aged?4:tasks.has(u.id)||m?.state==='help'?2:
    m?.state==='solo'?3:practiced?2:m?.state==='read'||p.learnedSet.has(u.id)?1:0
  const reason=wrong.has(u.id)?'有待订正的错题':aged?'已满 14 天，回顾一下':tasks.has(u.id)?'等待隔天巩固':
    m?.state==='help'?'借助提示或重试通过':status===3?(m?.paper?'纸笔自评通过':'独立通过'):status===2?'已有练习记录':''
  return {u,status,reason}
 })
})
const visible=computed(()=>rows.value.filter(r=>(filter.value<0||filter.value===r.status)&&(!chapter.value||r.u.c===chapter.value)))
</script>
<template>
<section class="sheet atlas">
<small>同济第八版 · 12 章</small>
<div class="flex between"><h1>掌握地图</h1><button class="soft" @click="b.go('review')">每日复习 →</button></div>
<p>已掌握 {{rows.filter(r=>r.status===3).length}} / {{rows.length}} 节</p>
<div class="segments"><span v-for="(_,i) in labels" :key="i" :class="'tone'+i" :style="{flex:rows.filter(r=>r.status===i).length}"></span></div>
<div class="flex wrap"><button :class="{chosen:filter<0}" @click="filter=-1">全部</button>
<button v-for="(label,i) in labels" :key="label" :class="{chosen:filter===i}" @click="filter=filter===i?-1:i"><i class="dot" :class="'tone'+i"></i>{{label}} {{rows.filter(r=>r.status===i).length}}</button></div>
<details><summary>状态怎么判断？</summary><p>按节记录。点「我懂啦」或标记学完为已理解。独立通过一道题可标记已掌握，纸笔题注明自评。有错题时优先订正，订正后再独立通过隔天巩固。借助提示或重试算待巩固。新记录满 14 天会提醒复习。旧练习没有提示记录，先列为待巩固。</p></details>
<Assignments/>
<select v-model.number="chapter" aria-label="筛选地图章节"><option :value="0">全部章节</option><option v-for="u in b.chapters.filter(x=>x.c)" :key="u.c" :value="u.c">第 {{u.c}} 章　{{u.chapter}}</option></select>
<p v-if="!visible.length">这个范围暂时没有对应的小节。</p>
<div v-for="{u,status,reason} in visible" :key="u.id" :data-unit="u.id" class="map-row">
<button @click="b.open(u.id)">§{{u.id}}　{{u.title}}<small v-if="reason">{{reason}}</small></button>
<span><i class="dot" :class="'tone'+status"></i>{{labels[status]}}</span>
<button class="soft" @click="b.open(u.id,'practice')">练习</button>
</div>
</section>
</template>
