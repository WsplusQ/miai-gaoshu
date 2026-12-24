<script setup lang="ts">
import Buddy from './Buddy.vue'
import {useBook} from './state'
import {usePetStore} from '../stores/pet'
import {useProgressStore} from '../stores/progress'
import {computed} from 'vue'
import MiMascot from '../components/base/MiMascot.vue'
const b=useBook(),p=useProgressStore(),pet=usePetStore()
const gaps=computed(()=>b.teacher?b.units.slice(0,b.units.findIndex(u=>u.id===b.teacher)).filter(u=>u.c&&!u.optional&&!p.learnedSet.has(u.id)):[])
</script>
<template>
<aside class="cal right">
<section><div class="flex between"><b>课堂跟随</b><small>独立标记</small></div>
<select v-model="b.teacher" aria-label="老师讲到哪一节"><option value="">老师讲到哪一节？</option><option v-for="u in b.units.filter(u=>u.c)" :key="u.id" :value="u.id">§{{u.id}}　{{u.title}}</option></select>
<button class="soft wide" :disabled="!b.teacher" @click="b.open(b.teacher)">跟到课堂 →</button>
<button v-if="gaps.length" @click="b.open(gaps[0].id)">补读此前 {{gaps.length}} 节必修课</button></section>
<section><b>随课练习</b><p>{{b.unit.title}} · {{b.unit.questions.length}} 题</p>
<button class="soft wide" @click="b.go('practice')">挑一道试试</button>
<button class="wide" @click="b.go('review')">每日复习　↗</button></section>
<Buddy v-if="b.tab==='read'&&b.unit.c&&$route.path==='/learn'"/>
<section class="petbox"><MiMascot pose="think" size="m"/>
<div class="flex between"><b>大肥鱼</b><button id="checkin" class="soft" :disabled="!p.loaded||p.checkedInToday" @click="p.checkInToday().then(()=>pet.pull())">{{p.checkedInToday?'已签到':'签到'}}</button></div>
<p id="rice">🍚 {{pet.rice}} 碗　·　好感 {{pet.affection??'–'}}</p>
<div class="flex"><button class="soft" :disabled="pet.rice<1||pet.satiety>=100" @click="pet.feed()">喂饭</button><button class="soft" @click="pet.pat()">摸摸</button><button @click="pet.setEnabled(!pet.enabled)">{{pet.enabled?'收起':'唤醒'}}</button></div></section>
<small class="credits">使用 MiSans 字体<br>桌宠与动画 · dsh-pet<br>https://github.com/PC2005-cloud/dsh-pet</small>
</aside>
</template>
