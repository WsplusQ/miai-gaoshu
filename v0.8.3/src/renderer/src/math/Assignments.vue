<script setup lang="ts">
import {useBook} from './state'
import {useStudy} from './study'
const b=useBook(),study=useStudy()
</script>
<template>
<div v-if="study.tasks.length" class="followups">
<strong>隔天巩固 · 今日 {{study.due.length}} 题</strong>
<small>订正后换一道题，第一次独立通过才完成。没有同考点题时，改做同节迁移。</small>
<div v-for="task in study.tasks" :key="task.origin" class="follow-row">
<div><small>§{{task.origin.split(':')[0]}} · {{task.related?'同节迁移':'同考点变式'}}</small>{{b.byId.get(task.origin.split(':')[0])?.title}}</div>
<button v-if="task.day<=study.today" class="primary train" @click="b.train(task)">开始巩固 →</button><small v-else>明天再来</small>
</div></div>
</template>
