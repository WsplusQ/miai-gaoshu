<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {cards as alternate} from './guide/content.json'
import cards from './reading.json'
import {useBook} from './state'
import {useStudy} from './study'
import LessonText from './LessonText.vue'
const b=useBook(),study=useStudy(),pos=ref(0),panel=ref(''),paused=ref(localStorage.getItem('fish.pause')==='1')
const card=computed(()=>(cards as Record<string,{ask:string;needs:string[][]}>)[b.active])
const v=computed(()=>(b.unit as any).versions)
let main:Element|null=null
function locate(){
 if(!main||panel.value==='more'||panel.value==='needs')return
 const edge=main.getBoundingClientRect().top+main.clientHeight*.42
 const above=(s:string)=>(main!.querySelector(s)?.getBoundingClientRect().top??Infinity)<edge
 pos.value=above('#walk')?2:above('.concept')?1:0
}
onMounted(()=>{main=document.querySelector('main.content');main?.addEventListener('scroll',locate,{passive:true});locate()})
onBeforeUnmount(()=>main?.removeEventListener('scroll',locate))
watch(()=>b.active,()=>{pos.value=0;panel.value=''})
watch(pos,()=>{panel.value=''})
function pause(){paused.value=!paused.value;localStorage.setItem('fish.pause',paused.value?'1':'0')}
function toggle(name:string){panel.value=panel.value===name?'':name;if(!panel.value)locate()}
function got(){study.understood(b.active);panel.value='got'}
</script>
<template>
<div v-if="card&&v" class="fishcoach">
<button v-if="paused" class="soft" @click="pause">开启随堂陪读</button>
<template v-else>
<div class="coachline"><strong>大肥鱼 · {{['读前想想','读到概念','动手之前'][pos]}}</strong><button @click="pause" title="暂停陪读">收起</button></div>
<div aria-live="polite" class="speech">
<template v-if="panel==='got'">记下啦！等你独立做对一道，本鱼就帮你点亮掌握标记。</template>
<template v-else-if="panel==='needs'"><div v-for="item in card.needs" :key="item[0]" class="need"><strong>{{item[0]}}</strong><br><LessonText :text="item[1]"/></div></template>
<template v-else-if="panel==='more'&&b.active==='1.1'"><LessonText :text="alternate[pos===2?1:pos].explain"/><br><LessonText :text="alternate[pos===2?1:pos].example"/></template>
<template v-else-if="panel==='more'"><LessonText :text="pos===2?v.gentle.walk.prompt:v.gentle.concept[pos===1?1:0].text"/></template>
<template v-else><LessonText :text="pos===0?card.ask:pos===1?v.gentle.tip:'先把条件圈出来，试着写第一步。卡住了就点「一步步讲」，本鱼陪你算。'"/></template>
</div>
<div class="coachline"><button id="got" @click="got">我懂啦</button><button id="again" @click="toggle('more')">{{panel==='more'?'收好':'再讲讲'}}</button><button id="needs" @click="toggle('needs')">{{panel==='needs'?'返回':'前置知识'}}</button></div>
</template></div>
<button v-if="study.due.length" class="wide soft" @click="b.go('review')">今日巩固 · {{study.due.length}} 题</button>
</template>
