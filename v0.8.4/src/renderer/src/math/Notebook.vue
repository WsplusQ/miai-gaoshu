<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,watch} from 'vue'
import {useBook,tex} from './state'
import {useStudy,tags,type Note} from './study'
import LessonText from './LessonText.vue'
const b=useBook(),study=useStudy(),props=defineProps<{reading?:boolean;voice?:string}>()
const modal=ref<HTMLDialogElement>(),selected=ref(''),find=ref(''),tag=ref(''),remove=ref('')
const notes=computed(()=>study.data.notes.filter(n=>(!tag.value||n.tag===tag.value)&&
 [n.unit,n.body,n.quote,b.byId.get(n.unit)?.title].join(' ').includes(find.value.trim())))
const draft=ref<Note>()
function pick(){
 const sel=getSelection(),anchor=sel?.anchorNode?.parentElement
 selected.value=''
 if(!props.reading||!anchor?.closest('.book .sheet')||anchor.closest('button,textarea,dialog,input')||!sel||sel.isCollapsed||!sel.rangeCount)return
 const range=sel.getRangeAt(0)
 if(!range.endContainer.parentElement?.closest('.book .sheet'))return
 const formula=anchor.closest('.katex')
 if(formula&&formula.contains(sel.focusNode)){
   const inline=formula.closest<HTMLElement>('[data-source]')
   selected.value=inline?.dataset.source||('$$'+formula.querySelector('annotation')?.textContent+'$$')
   return
 }
 const fragment=range.cloneContents()
 fragment.querySelectorAll<HTMLElement>('[data-source]').forEach(t=>t.replaceWith(t.dataset.source||''))
 fragment.querySelectorAll('.katex').forEach(t=>t.replaceWith(t.querySelector('annotation')?.textContent||''))
 fragment.querySelectorAll('.katex-mathml').forEach(t=>t.remove())
 selected.value=(fragment.textContent||'').trim().slice(0,800)
}
function edit(n?:Note){
 draft.value=n?{...n}:{id:crypto.randomUUID(),unit:b.active,tag:tags[0],quote:selected.value,body:'',voice:props.voice||'',at:Date.now()}
 modal.value?.showModal()
}
function save(){
 const n=draft.value
 if(!n||!(n.quote.trim()||n.body.trim()))return
 study.data.notes=[{...n,at:Date.now()},...study.data.notes.filter(x=>x.id!==n.id)]
 modal.value?.close()
 selected.value=''
 getSelection()?.removeAllRanges()
}
function erase(id:string){
 if(remove.value===id){study.data.notes=study.data.notes.filter(n=>n.id!==id);remove.value=''}
 else remove.value=id
}
function isTex(s:string){return s.startsWith('$$')&&s.endsWith('$$')&&s.length>4}
watch(()=>[b.active,props.voice],()=>{selected.value=''})
onMounted(()=>{if(props.reading)document.addEventListener('selectionchange',pick)})
onBeforeUnmount(()=>document.removeEventListener('selectionchange',pick))
</script>
<template>
<template v-if="reading">
<button id="new-note" class="soft" title="选中文句或公式后也能添加批注" @click="edit()">✎ 批注</button>
<button v-if="selected&&!draft" class="primary float-note" @mousedown.prevent @click="edit()">✎ 批注选中内容</button>
</template>
<template v-else>
<section class="sheet">
<small>我的课堂 · {{study.data.notes.length}} 条</small><h1>批注本</h1>
<div class="flex wrap"><input v-model="find" placeholder="查找节号、原文或想法" aria-label="查找批注"><select v-model="tag" aria-label="批注分类"><option value="">全部分类</option><option v-for="t in tags" :key="t">{{t}}</option></select></div>
<p v-if="!notes.length">{{study.data.notes.length?'没有匹配的批注。':'在课堂里选中一句话或公式，点「批注选中内容」，就能收藏到这里。'}}</p>
<article v-for="n in notes" :key="n.id" class="memo-row">
<div class="flex between"><button class="soft" @click="b.open(n.unit)">§{{n.unit}} {{b.byId.get(n.unit)?.title}} ↗</button><small>{{n.tag}} · {{new Date(n.at).toLocaleDateString()}}</small></div>
<p v-if="n.quote" class="quote"><span v-if="isTex(n.quote)" v-html="tex(n.quote.slice(2,-2))"></span><LessonText v-else :text="n.quote"/></p>
<p class="memo-body">{{n.body}}</p>
<button @click="edit(n)">编辑</button><button @click="erase(n.id)">{{remove===n.id?'确认删除':'删除'}}</button><button v-if="remove===n.id" @click="remove=''">取消</button>
</article></section>
</template>
<dialog class="note-dialog" ref="modal" @close="draft=undefined">
<form v-if="draft" @submit.prevent="save">
<small>§{{draft.unit}} · {{b.byId.get(draft.unit)?.title}}</small>
<h2>课堂批注</h2>
<div class="flex wrap"><button v-for="t in tags" :key="t" type="button" :class="{chosen:t===draft.tag}" @click="draft.tag=t">{{t}}</button></div>
<textarea v-model="draft.quote" placeholder="摘录（可选）" rows="2" maxlength="800" aria-label="摘录"></textarea>
<textarea v-model="draft.body" autofocus placeholder="记下自己的想法…" rows="4" maxlength="4000" aria-label="批注内容"></textarea>
<div class="flex between"><button type="button" @click="modal?.close()">取消</button><button class="primary" :disabled="!draft.body.trim()&&!draft.quote.trim()">保存批注</button></div>
</form></dialog>
</template>
