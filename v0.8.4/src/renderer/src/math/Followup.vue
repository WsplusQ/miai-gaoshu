<script setup lang="ts">
import LessonText from './LessonText.vue'
import MiMascot from '../components/base/MiMascot.vue'
import { ref, nextTick } from 'vue'
import type { FollowupQuestion } from './followup'
const props = defineProps<{ question: FollowupQuestion }>()
const emit = defineEmits<{ back: []; result:[status:string] }>()
const tried=ref(false)
const pick = ref(-1)
const checked = ref(false)
const correct = ref(false)
const busy = ref(false)
const box = ref<HTMLElement>()
function focusItem(selector:string){
 void nextTick(()=>box.value?.querySelector<HTMLElement>(selector)?.focus())
}
function submit() {
  if (busy.value || checked.value || pick.value < 0 || correct.value) return
  busy.value = true
  checked.value = true
  correct.value = pick.value === props.question.answer
  if(correct.value) emit('result',tried.value?'重试后通过':'独立通过')
  else tried.value=true
  focusItem('[role=status]')
  queueMicrotask(() => { busy.value = false })
}
function retry() {
  if (busy.value || correct.value) return
  checked.value = false
  pick.value = -1
  focusItem('input')
}
</script>

<template>
  <section ref="box" class="followup" aria-labelledby="followup-title">
    <div class="flex between">
      <h3 id="followup-title" tabindex="-1">当场再练一题</h3>
      <button type="button" class="soft" @click="emit('back')">回到原解析</button>
    </div>
    <div class="flex"><MiMascot :pose="checked&&!correct?'think':'guide'" size="s"/><div><b>大肥鱼 · {{correct?'这一步做到了！':'换个条件再试试'}}</b><small>不计分，原题仍在错题本</small></div></div>
    <p class="lead cue" :data-prompt="question.prompt"><LessonText :text="question.prompt"/></p>
    <fieldset class="followup-options" :disabled="checked" @keydown.enter.prevent="submit">
      <legend>选出定义域，再核对答案</legend>
      <label v-for="(option, i) in question.options" :key="option.text" class="option" :class="{ chosen: pick === i }">
        <input v-model="pick" type="radio" :value="i" :name="question.id">
        <strong>{{ 'ABCD'[i] }}</strong><span :data-option="option.text"><LessonText :text="option.text"/></span>
      </label>
    </fieldset>
    <div class="flex wrap">
      <button v-if="!checked" type="button" class="primary" :disabled="pick < 0 || busy" @click="submit">核对</button>
      <button v-else-if="!correct" type="button" class="primary" @click="retry">再试一次</button>
      <button v-if="checked" type="button" class="soft" @click="emit('back')">返回原解析</button>
    </div>
    <p v-if="checked && !correct" class="bad" role="status" tabindex="-1"><LessonText :text="question.options[pick]?.why||''"/></p>
    <div v-if="correct" class="good" role="status" tabindex="-1">
      <p><LessonText :text="question.transfer"/></p>
      <p><LessonText :text="question.derivation"/></p>
    </div>
  </section>
</template>

<style scoped>
.followup h3{font-size:18px;outline:none}
.followup .lead{margin:14px 0}
.followup-options{border:0;padding:0;margin:0;min-width:0}
.followup-options legend{font-weight:600;padding:0}
.followup-options .option{box-sizing:border-box;display:flex;align-items:center;gap:12px;border:1px solid var(--mi-border);border-radius:10px;padding:10px 14px;cursor:pointer;margin:7px 0}
.followup-options input[type=radio]{flex:0 0 16px;width:16px;height:16px;padding:0;margin:0;accent-color:var(--mi-blue-ink)}
.followup-options label.chosen,.followup-options:not(:disabled) label:hover{background:var(--mi-blue-light);color:var(--mi-blue-ink);border-color:var(--mi-blue)}
.followup-options label:focus-within{outline:2px solid var(--mi-blue);outline-offset:1px}
.followup-options:disabled label{cursor:default}
.followup [role=status]{outline:none;line-height:1.7}
.followup .good p,.followup .bad{margin:6px 0}
</style>
