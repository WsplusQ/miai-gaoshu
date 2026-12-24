<script setup lang="ts">
import {computed,ref,watch,onMounted} from 'vue'
import {useBook} from '../state'
import {labs,groups,completed} from './catalog'
import LegacyLab from './LegacyLab.vue'
import Workshop from './a/Workshop.vue'
import './lab.css'
import './hall.css'
const b=useBook()
const id=ref(b.tab==='lab-view'?labs.find(l=>l.section===b.active)?.id||'':'')
const filter=ref(0),query=ref(''),unseen=ref(false)
const progress=ref(labs.map(l=>completed(l.id)))
const last=ref(localStorage.getItem('lab.last')||'')
const recent=computed(()=>labs.find(l=>l.id===last.value))
const visible=computed(()=>labs.filter((l,i)=>(!filter.value||l.group===filter.value)&&(!unseen.value||!progress.value[i])&&
 (l.title+l.tag+l.section+l.id+groups[l.group]).toLowerCase().includes(query.value.trim().toLowerCase().replace(/^§/,''))))
function open(key:string){id.value=key;b.go('lab-view')}
function refresh(){
 progress.value=labs.map(l=>completed(l.id))
 last.value=localStorage.getItem('lab.last')||''
}
function clear(){filter.value=0;query.value='';unseen.value=false}
watch(()=>b.tab,t=>{if(t==='lab'){refresh();id.value=''}})
onMounted(refresh)
// Small schematics for the catalogue. Full plots are computed by each model.
const sketches:Record<string,string[]>={
 L1:['M5 55 L100 13','M52 32 V57'],L2:['M5 58 L49 41 M55 25 L101 8','M52 41V25'],
 D1:['M6 60 Q68 60 97 6','M15 66L94 15'],D2:['M4 11 L53 58 L102 11','M13 18 L63 67'],
 S01:['M4 4Q52 64 101 4 M4 64Q52 4 101 64','M5 14 Q28 56 40 35 T72 33 L101 56'],
 S02:['M4 60 Q75 57 100 5','M6 65L95 27 V14'],
 S03:['M3 34 C22 99 42 34 53 34 S85 -24 103 34','M3 12 C34 99 64 -25 103 55'],
 S04:['M8 62 C34 -72 57 98 98 9','M14 53 L70 12 V53 L42 34'],
 S05:['M4 52 C40 -64 63 129 102 14','M23 12 L80 56'],
 S06:['M10 4Q51 83 93 4','M10 24Q51 103 93 24'],
 S07:['M4 63 C45 2 71 66 100 6','M16 65 C50 8 58 66 88 3'],
 S08:['M13 60 V8 H90 V60 Z','M13 21 H90 M67 8 V60'],
 I1:['M5 61Q80 56 100 3','M5 61H28V58H51V50H74V35H99V61'],
 I2:['M5 59 L100 6','M6 35V53H29V35H76V15H99V35Z'],
 S09:['M5 56L100 6','M5 31Q48 100 100 13'],
 S10:['M6 7 A87 55 0 0 1 93 62','M6 7L65 22L93 62'],
 S11:['M4 61C66 61 35 14 102 14','M4 5Q37 16 102 14'],
 S13:['M16 35L78 5A16 30 0 1 1 78 65Z','M78 5A16 30 0 0 0 78 65 M16 35H78'],
 S14:['M8 53H65L95 16H38Z','M8 53L37 16 M8 53L8 5'],
 S15:['M6 37L37 9L99 27L68 55Z','M52 33L62 3 M52 33L43 62'],
 S16:['M25 34A27 27 0 1 0 79 34A27 27 0 1 0 25 34','M29 24A23 7 0 1 1 75 24A23 7 0 1 1 29 24'],
 S17:['M8 58Q63 40 92 5 M18 65Q80 50 101 20','M27 13L72 58 M22 58L89 18'],
 S18:['M4 59Q52 -45 102 59 M24 27Q52 42 81 27 M12 43Q52 62 93 43','M84 45L57 16L69 18 M57 16L58 27'],
 S19:['M7 9Q52 65 99 9 M7 25Q52 81 99 25','M10 60Q52 6 96 60'],
 S20:['M8 57V41H28V57 M33 57V32H53V57 M58 57V23H78V57 M83 57V9H99V57','M4 42Q64 37 101 4'],
 S21:['M14 56L91 8Q86 56 14 56','M56 30V49 M38 41H73'],
 S22:['M9 56H94A85 85 0 0 0 78 7L9 56','M67 56A58 58 0 0 0 56 23'],
 S23:['M12 58Q92 58 92 6','M12 58L92 6 M54 46V20'],
 S25:['M14 56L90 12V56Z','M14 56V12H90'],
 S26:['M8 50Q40 53 58 30T98 13','M12 25l9 1M33 23l9 -2M55 17l7 -6M78 47l7 -6M58 56l7 -6M28 38l9 -2'],
 S27:['M9 10C22 12 24 56 43 52S60 19 76 24S89 42 99 41','M9 10Q48 27 99 30'],
 S28:['M29 34a24 24 0 1 0 48 0a24 24 0 1 0 -48 0M29 34a24 8 0 1 0 48 0a24 8 0 1 0 -48 0','M32 27L11 18l6 10M74 42l21 9 -6 -10M60 16l8 -12 1 9'],
 S29:['M14 42Q46 40 67 30T86 6','M25 8V60M81 8V60'],
 S30:['M6 34C14 66 20 47 29 50S44 66 53 34S69 15 78 18S93 2 100 34','M6 51H53V17H100'],
 S24:['M23 34A29 27 0 1 0 81 34A29 27 0 1 0 23 34','M22 34V18L16 25 M81 34V50L87 44'],
 S12:['M6 59L22 39L38 25L54 18L74 14L101 12','M6 48L26 21L45 48L65 21L85 48L101 21']
}
</script>
<template>
 <LegacyLab v-if="id && !id.startsWith('S')" :key="id" :initial="id"/>
 <Workshop v-else-if="id" :key="id" :id="id" @open="open"/>
 <article class="cal book lab lobby" v-else>
  <header class="lab-row"><h1>数学实验室</h1><button class="soft" id="lab-back" @click="b.go('read')">返回原课 →</button></header>
  <div class="lab-row lab-summary">
   <div><strong>已探索 {{progress.filter(Boolean).length}} / {{labs.length}}</strong>
    <div class="lab-bits"><i v-for="(v,i) of progress" :class="{filled:v}" :key="i"></i></div>
   </div>
   <button v-if="recent" @click="open(recent.id)">上次 · {{recent.tag}} →</button>
   <button v-else @click="open('S18')">带大肥鱼爬山 →</button>
  </div>
  <div class="lab-row lab-search">
   <input type="search" aria-label="搜索实验" placeholder="搜实验、知识点或节号" v-model="query">
   <button :aria-pressed="unseen" @click="unseen=!unseen">只看未探索</button>
  </div>
  <nav class="labnav"><button v-for="(g,i) of groups" :key="g" :data-group="i" :aria-pressed="i===filter" @click="filter=i">{{g}}</button></nav>
  <div class="lab-grid">
   <button v-for="l of visible" :key="l.id" :data-lab="l.id" class="lab-tile" @click="open(l.id)">
    <svg viewBox="0 0 106 68" aria-hidden="true">
     <path d="M4 34H102 M53 4V64" stroke="var(--rule)" stroke-width="1.5"/>
     <path v-for="(d,i) of sketches[l.id]" :key="i" :d="d" stroke-width="3.2" :stroke="i?'var(--warm)':'var(--ocean)'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>
    <span><small>§{{l.section}} · {{l.tag}}</small><strong>{{l.title}}</strong></span>
    <span class="sea" v-if="progress[labs.indexOf(l)]" aria-label="已探索">✓</span><span v-else>›</span>
   </button>
  </div>
  <div class="sheet" v-if="!visible.length">没有符合条件的实验。<button class="soft" @click="clear">显示全部</button></div>
  <small class="labfoot">实验不计分，探索进度保存在这台电脑上。</small>
 </article>
</template>
