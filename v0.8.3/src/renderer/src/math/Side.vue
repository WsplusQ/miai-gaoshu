<script setup lang="ts">
import {computed,onUnmounted} from 'vue'
import {useBook} from './state'
import {useSettingsStore} from '../stores/settings'
import {useProgressStore} from '../stores/progress'
import {usePetStore} from '../stores/pet'
import {sidebarModeOf} from '../../../shared/layout'
import Ring from '../components/base/MiProgressRing.vue'
import dragon from './dragon.svg'
import {useRoute} from 'vue-router'
const b=useBook(),s=useSettingsStore(),p=useProgressStore(),pet=usePetStore(),r=useRoute()
const rail=computed(()=>sidebarModeOf(s.config.layout)==='rail')
const dark=computed(()=>s.config.theme==='dark')
const stop=pet.ensurePetPoller();onUnmounted(stop)
</script>
<template>
<aside class="cal side" :class="{rail}">
<button class="brand" @click="b.open(b.active)" title="回到当前章节"><img :src="dragon" alt="GPT 龙"><span v-if="!rail"><b>咪爱高数</b><small>同济 · 第八版</small></span></button>
<template v-if="!rail">
<div class="flex stats"><Ring :percent="Math.round(b.learned/82*100)" :size="53"/><div><b>已读 {{b.learned}} / 82 节</b><small>♥ {{pet.affection??'–'}}　饱腹 {{pet.satiety}}%</small></div></div>
<input id="mathSearch" v-model="b.search" placeholder="搜章节或概念　Ctrl K" @keydown.esc="b.search=''" aria-label="搜索章节">
<select v-model="b.chapter" aria-label="切换章节" @change="b.search=''"><option v-for="a in b.chapters" :key="a.c" :value="a.c">{{a.c?'第 '+a.c+' 章　':''}}{{a.chapter}}</option></select>
<div class="flex between"><small>{{b.search?'搜索结果':'课程目录'}}</small><small>{{b.visible.length}} 节</small></div>
<div class="sections">
<button v-for="u in b.visible" :key="u.id" :data-id="u.id" :class="{chosen:u.id===b.active&&r.path==='/learn'}" @click="b.open(u.id)"><span>{{u.c?u.id:'◇'}}</span>{{u.title}}<i>{{p.learnedSet.has(u.id)?'✓':p.favoriteSet.has(u.id)?'★':''}}</i></button>
<small v-if="!b.visible.length">没有找到这一节</small></div>
</template>
<div class="navgrid">
<button class="soft" style="grid-column:1/-1;margin-bottom:4px" id="lab-nav" :class="{chosen:(b.tab==='lab'||b.tab==='lab-view')&&r.path==='/learn'}" title="数学实验室" @click="b.go('lab')">∿ <span>数学实验室 · 动手观察</span></button>
<button class="soft" style="grid-column:1/-1" id="arena-nav" title="数学练习场" @click="b.enterArena()">∫ <span>练习场 · 选范围出题</span></button>
<button title="继续学习" @click="b.open(b.active)">📖 <span>学习</span></button>
<button title="同步练习" @click="b.go('practice')">✎ <span>练习</span></button>
<button title="错题本" id="wrong" @click="b.go('wrong')">📒 <span>错题 {{b.wrong.length+b.arenaCount}}</span></button>
<button title="每日复习" @click="b.go('review')">↻ <span>复习</span></button>
<button title="我的收藏" @click="b.go('stars')">☆ <span>收藏</span></button>
<button title="考试冲刺" @click="b.go('exam')">⚑ <span>冲刺</span></button>
<button title="备忘录" @click="$router.push('/memo')">📝 <span>备忘录</span></button>
<button title="仓库" @click="$router.push('/warehouse')">🎁 <span>仓库</span></button>
<button title="切换主题" id="theme" @click="s.update({theme:dark?'light':'dark'})">{{dark?'☀':'☾'}} <span>{{dark?'日间':'夜间'}}</span></button>
<button title="设置" @click="$router.push('/settings')">⚙ <span>设置</span></button>
<button title="掌握地图" id="mastery" @click="b.go('mastery')">◈ <span>地图</span></button>
<button title="课堂批注本" id="notes" @click="b.go('notes')">✎ <span>批注本</span></button>
</div>
</aside>
</template>
