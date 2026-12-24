<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref} from 'vue'
import {useRouter} from 'vue-router'
import {useRewardStore} from '../../stores/reward'
import {useStudy} from '../study'
import {useBook} from '../state'
import {usePetStore} from '../../stores/pet'
import {useQuizStore} from '../../stores/quiz'
import {useSettingsStore} from '../../stores/settings'
import {usePracticeStore} from '../../stores/practice'
import {grantPetRice} from '../../lib/pet-bridge'
import {notifyLocalWrite} from '../../lib/local-write-bus'
import {toast} from '../../components/base/toast'
import {mountField,type ArenaHost} from './field.js'
import styles from './arena.css?inline'
import think from '../../assets/mascot/think-head_01.png'
import soothe from '../../assets/mascot/soothe-head_01.png'
import cheer from '../../assets/mascot/yay_06.png'
import comfort from '../../assets/mascot/soothe_08.png'
import proud from '../../assets/mascot/proud_01.png'
import guide from '../../assets/mascot/guide_01.png'

const rewards=useRewardStore(),router=useRouter()
const b=useBook(),pet=usePetStore(),quiz=useQuizStore(),practice=usePracticeStore(),settings=useSettingsStore()
const study=useStudy()
const field=ref<HTMLElement>(),failed=ref(false)
let dispose:(()=>void)|undefined

async function refreshWrong(){
  notifyLocalWrite('wrongbook')
  await quiz.loadWrongbook()
}
const host:ArenaHost={
  wrongKeys:new Set(),
  task:b.arenaEntry==='transfer'?b.assignment:null,
  course(id){b.open(id,'practice')},
  gallery(){void router.push('/warehouse')},
  async arena(){
    try{return await rewards.arena()}catch{return 'error'}
  },
  error(){toast('保存失败，请稍后再试。','error')},
  async addWrong(key){
    await window.miai.recordWrongbook([{key,source:'arena'}])
    await refreshWrong()
  },
  async clearWrong(key){
    await window.miai.clearWrongbook([key])
    await refreshWrong()
  },
  async record(key,ok,help=false,redo=false){
    study.result(key,ok,help,redo,host.task?.target===key?host.task.origin:'')
    try{
      const file=await window.miai.recordPractice({mode:'arena',items:[{key,ok}]})
      practice.adopt(file)
      notifyLocalWrite('practice')
    }catch{toast('本题练习记录未能保存。','error')}
  },
  async reward(key){
    try{
      const day=new Date().toDateString()
      const id='arena.rice.'+key
      if(localStorage.getItem(id)===day)return 'repeat'
      const before=await window.miai.petInit()
      if(!before)return 'unavailable'
      const after=await grantPetRice('answer')
      if(!after)return 'unavailable'
      await pet.pull()
      if(after.rice<=before.rice)return 'capped'
      localStorage.setItem(id,day)
      pet.pingRiceIn()
      return 'earned'
    }catch{return 'unavailable'}
  }
}

async function init(){
  failed.value=false
  try{
    const wrong=await window.miai.getWrongbook()
    if(!field.value)return
    host.wrongKeys=new Set(wrong.filter(e=>!e.removed&&!e.cleared).map(e=>e.key))
    const root=field.value.shadowRoot||field.value.attachShadow({mode:'open'})
    root.innerHTML='<style></style><header><button id="back">← 返回课程</button><small id="top"></small></header><div id="page"></div><dialog id="lesson"></dialog>'
    root.querySelector('style')!.textContent=styles
    root.getElementById('back')!.onclick=()=>b.go('read')
    dispose=mountField(root,host,[think,soothe,cheer,comfort,proud,guide],b.arenaEntry,b.active)
  }catch(e){console.error(e);failed.value=true}
}
onMounted(init)
onBeforeUnmount(()=>dispose?.())
</script>
<template>
 <section class="arena-view">
  <div v-if="failed" class="cal book">练习场读取失败。<button @click="init">重新读取</button></div>
  <div id="arena-host" ref="field" :data-dark="settings.config.theme==='dark'"></div>
 </section>
</template>
