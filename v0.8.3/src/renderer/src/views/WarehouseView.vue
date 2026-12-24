<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {useBook} from '../math/state'
import {usePetStore} from '../stores/pet'
import {useProgressStore} from '../stores/progress'
import {useRewardStore} from '../stores/reward'
import {rewardImageUrl} from '../lib/gallery'
import {refreshRewardOverrides} from '../lib/reward-overrides'
import {saveToastOf} from '../lib/warehouse'
import {GALLERY} from '../lib/copy'
import {GALLERY_IDS} from '../../../shared/gallery'
import {todayKey} from '../../../shared/dates'
import {PET_RICE_MAX,PET_SNACK_MAX} from '../../../shared/pet'
import {toast} from '../components/base/toast'

const b=useBook(),pet=usePetStore(),progress=useProgressStore(),rewards=useRewardStore()
const ledger=computed(()=>progress.profile.rewards)
const balance=computed(()=>ledger.value.activations??0)
const owned=computed(()=>new Set(ledger.value.gallery))
const day=ref(todayKey()),query=ref(''),tab=ref('all'),page=ref(1),busy=ref(false)
const dialog=ref<HTMLDialogElement>(),focus=ref(''),recent=ref('')
const cards=GALLERY_IDS.map((id,i)=>({id,n:String(i+1).padStart(3,'0'),name:GALLERY.TITLES[id]||id}))
const active=computed(()=>cards.filter(c=>owned.value.has(c.id)).length)
const filtered=computed(()=>cards.filter(c=>{
 if(tab.value!=='all'&&(tab.value==='on')!==owned.value.has(c.id))return false
 const term=query.value.trim().toLowerCase().replace(/^#/,'')
 return !term||[c.name,c.n,c.id].some(s=>s.toLowerCase().includes(term))
}))
const size=20,pages=computed(()=>Math.max(1,Math.ceil(filtered.value.length/size)))
const shown=computed(()=>filtered.value.slice((page.value-1)*size,page.value*size))
const current=computed(()=>cards.find(c=>c.id===focus.value))
const filters=computed(()=>[['all','全部',cards.length],['off','待激活',cards.length-active.value],['on','已激活',active.value]])
watch([query,tab],()=>{page.value=1})
watch(pages,n=>{page.value=Math.min(page.value,n)})
function preview(id:string){focus.value=id;dialog.value?.showModal()}
function shift(d:number){
 const list=filtered.value
 if(!list.length)return
 const i=list.findIndex(c=>c.id===focus.value)
 const next=i<0?0:(i+list.length+d)%list.length
 focus.value=list[next].id
 page.value=Math.floor(next/size)+1
}
async function activate(id:string){
 if(busy.value||!balance.value||owned.value.has(id))return
 busy.value=true
 try{
  if(await rewards.activate(id)){
    recent.value=id
    if(tab.value==='off'&&!dialog.value?.open)preview(id)
  }
 }finally{busy.value=false}
}
async function save(id:string){
 if(busy.value)return
 busy.value=true
 try{
   const msg=saveToastOf(await window.miai.saveRewardImage(id))
   toast(msg.text,msg.type)
 }catch{toast('图片未能保存。','error')}finally{busy.value=false}
}
let stop:(()=>void)|undefined,timer:number
onMounted(()=>{
 stop=pet.ensurePetPoller()
 void refreshRewardOverrides()
 timer=window.setInterval(()=>{day.value=todayKey()},15000)
})
onBeforeUnmount(()=>{stop?.();window.clearInterval(timer)})
</script>

<template>
<section class="album" v-if="progress.loaded">
 <header class="band">
  <div><small>大肥鱼仓库　 /　 收藏图鉴</small>
   <h1>我的镭射图鉴 <span>{{active}} / {{cards.length}}</span></h1>
   <progress :max="cards.length" :value="active"></progress>
  </div>
  <div class="credit"><b id="balance">{{balance}}</b> 次可激活</div>
 </header>
 <div class="purse"><span>🍚 白饭 {{pet.snap?.rice??'–'}} / {{PET_RICE_MAX}}</span><span>🐟 零食 {{pet.snap?.snacks??'–'}} / {{PET_SNACK_MAX}}</span><span>★ 全对 {{ledger.perfectPasses}} 次</span></div>
 <div class="missions">
  <button id="task-review" @click="b.go('review')"><b>每日复习</b><span>{{(ledger.lastImageDay??'')>=day?'✓ 今日已领':'完成一轮 +1　→'}}</span></button>
  <button id="task-arena" @click="b.enterArena()"><b>练习场 MVP</b><span>{{(ledger.lastArenaDay??'')>=day?'✓ 今日已领':'主练全对 +1　→'}}</span></button>
 </div>
 <p>每天两项任务各奖励一次，次数可以攒。点图放大，选喜欢的激活镭射覆膜。</p>
 <nav>
  <button v-for="[key,label,n] in filters" :key="key" :id="'filter-'+key" :aria-pressed="tab===key" @click="tab=String(key)">{{label}} {{n}}</button>
  <input id="gallery-search" type="search" v-model="query" placeholder="搜图名或编号" aria-label="搜图名或编号" />
 </nav>
 <div class="pager" v-if="filtered.length">
  <button :disabled="page===1" @click="page--">‹ 上一页</button>
  <select aria-label="图鉴页码" v-model.number="page"><option v-for="n in pages" :key="n" :value="n">第 {{n}} / {{pages}} 页</option></select>
  <button :disabled="page===pages" @click="page++">下一页 ›</button>
 </div>
 <p v-else>没有匹配的图片。<button @click="query='';tab='all'">查看全部</button></p>
 <div class="grid">
  <article v-for="c in shown" :key="c.id" :data-card="c.id">
   <button class="art" :class="{foil:owned.has(c.id),fresh:recent===c.id}" @click="preview(c.id)" :aria-label="'放大 '+c.name">
    <img :src="rewardImageUrl(c.id)||undefined" :alt="c.name" loading="lazy" decoding="async" />
    <i>#{{c.n}}</i>
   </button>
   <strong :title="c.name">{{c.name}}</strong>
   <button v-if="owned.has(c.id)" class="save" :disabled="busy" @click="save(c.id)">✦ 已激活 · 保存</button>
   <button v-else class="activate" :disabled="busy||!balance" @click="activate(c.id)">{{balance?'激活 ✧':'待激活'}}</button>
  </article>
 </div>
 <dialog ref="dialog" @keydown.left.prevent="shift(-1)" @keydown.right.prevent="shift(1)" @click.self="dialog?.close()">
  <div v-if="current" class="detail">
   <header><b>#{{current.n}}　{{current.name}}</b><button @click="dialog?.close()">关闭 ×</button></header>
   <div class="art" :class="{foil:owned.has(current.id),fresh:recent===current.id}">
    <img :src="rewardImageUrl(current.id)||undefined" :alt="current.name" />
   </div>
   <footer>
    <button @click="shift(-1)" :disabled="!filtered.length">‹ 上张</button>
    <button v-if="owned.has(current.id)" class="save" :disabled="busy" @click="save(current.id)">✦ 已激活 · 保存原图</button>
    <button v-else class="activate" :disabled="busy||!balance" @click="activate(current.id)">{{balance?'激活这张 · 消耗 1 次':'完成任务后激活'}}</button>
    <button @click="shift(1)" :disabled="!filtered.length">下张 ›</button>
   </footer>
  </div>
 </dialog>
</section>
</template>

<style scoped>
.album{max-width:1000px;margin:auto;color:var(--mi-text);padding-bottom:40px;--line:color-mix(in srgb,currentColor 14%, transparent);--tint:color-mix(in srgb,#65aec9 10%,transparent);font-size:14px}
header,.purse,.missions,nav,.pager,footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
.band{background:radial-gradient(ellipse at 85% 110%,#589a9f,transparent 60%),linear-gradient(110deg,#203656,#385683);color:white;padding:18px 22px;border-radius:20px}
.band small{color:#b7e7eb;letter-spacing:1.4px}.band h1{font-size:23px;margin:7px 0}.band span{font-size:14px;color:#b7e7eb}
progress{height:6px;display:block;border:none;border-radius:6px;overflow:hidden;width:100%}progress::-webkit-progress-bar{background:#ffffff36}progress::-webkit-progress-value{background:#88f6dd}
.credit{padding:9px 14px;background:#ffffff21;border-radius:14px;border:1px solid #ffffff52}.credit b{font-size:24px;padding-right:3px}
.purse{justify-content:flex-start;gap:8px 24px;font-size:13px;margin:14px 2px}
button,input,select{background:var(--mi-card,#ffffff0d);color:inherit;font:inherit;border:1px solid var(--line);padding:7px 10px;border-radius:10px;cursor:pointer}
button:disabled{opacity:.56;cursor:default}button:enabled:hover{border-color:#399da4;background:var(--tint);color:inherit}
.missions button{flex:1 1 200px;display:flex;align-items:center;justify-content:space-between;gap:5px;padding:13px;background:var(--tint)}
.missions span{font-size:13px}p{font-size:13px;color:var(--mi-text-2);margin:12px 0 18px}
nav input{flex:1;min-width:120px;width:150px;cursor:text}nav button[aria-pressed=true],button.activate:enabled{background:#17695e;color:white;border-color:transparent}
.pager{justify-content:center;margin:12px 0;font-size:13px}.pager button,.pager select{border:0;padding:4px 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(136px,100%),1fr));gap:12px}
article{text-align:center;min-width:0;border:1px solid var(--line);padding:6px;border-radius:16px;background:var(--mi-card,#ffffff0d)}
article strong{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;font-size:13px;padding:8px 2px}
article>button:last-child{width:100%;font-size:12px;padding:6px}
.art{background:linear-gradient(145deg,#eaf1ff,#f3f9f8);border-radius:12px;display:grid;position:relative;width:100%;aspect-ratio:1;padding:0;isolation:isolate;overflow:hidden;color:#213a53;border:0}
.art img{width:100%;height:100%;object-fit:contain;position:absolute;inset:0}
.art i{position:absolute;left:4px;top:4px;background:#193049b8;color:white;padding:2px 6px;border-radius:7px;font:11px/1.4 monospace;z-index:3}
.art.foil{background:linear-gradient(120deg,#dffaff,#f8f3ff,#f7ffd9)}
.foil:before,.foil:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;border-radius:inherit}
.foil:after{background:linear-gradient(117deg,transparent 27%,#82fff784 38%,#bd99ff80 44%,#feafd880 49%,#fffbc29c 54%,#adffff77 59%,transparent 72%);background-size:240% 100%;background-position:48% 50%;mix-blend-mode:hard-light}
.foil:before{padding:4px;background:linear-gradient(128deg,#09bdbd,#affbff,#ad85fd,#ff98ac,#ffe980,#48d8e2);mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);mask-composite:exclude;z-index:2}
.foil:hover:after,.foil.fresh:after{animation:glint 1.4s ease-in-out}
@keyframes glint{from{background-position:120% 50%}to{background-position:-20% 50%}}
@media(prefers-reduced-motion:reduce){.foil:after{animation:none!important}}
dialog{margin:auto;border:0;border-radius:22px;padding:0;color:var(--mi-text);background:var(--mi-bg,#edf3fa);max-width:95vw;max-height:94vh}
dialog::backdrop{background:#0b2035a6}.detail{width:min(480px,90vw,72vh);padding:18px}.detail .art{margin:12px 0}.detail header{flex-wrap:nowrap}.detail footer{font-size:13px}.detail header button{white-space:nowrap}
</style>
