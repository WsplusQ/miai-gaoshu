<script setup lang="ts">
import { computed } from 'vue'
import { lessonParts } from './inlineMath'

const props = defineProps<{ text: string }>()
const parts = computed(() => lessonParts(props.text))
</script>
<template>
  <template v-for="(part,index) in parts" :key="index">
    <span v-if="part.html" class="lesson-math" :class="{'short-formula':part.source.length<13}" :data-source="part.source" v-html="part.html"></span>
    <template v-else>{{ part.source }}</template>
  </template>
</template>
