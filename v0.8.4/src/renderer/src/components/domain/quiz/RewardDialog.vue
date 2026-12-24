<script setup lang="ts">
import { computed, ref } from 'vue'
import MiModal from '../../base/MiModal.vue'
import MiButton from '../../base/MiButton.vue'

import { GALLERY } from '../../../lib/copy'
import { GALLERY_IDS, galleryRemaining } from '../../../../../shared/gallery'
import { rewardImageUrl } from '../../../lib/gallery'
import { useRewardStore } from '../../../stores/reward'

// 每日复习推荐一张，保留次数时也能在图鉴选择其它图片。
const reward = useRewardStore()

/** 正在保存中（防连点弹两个保存框） */
const saving = ref(false)

const id = computed(() => reward.pending?.id ?? null)
/** 打包后是 vite 哈希名，由 lib/gallery.ts 的 glob 认出来；认不出给 null（不摆裂图） */
const url = computed(() => (id.value ? rewardImageUrl(id.value) : null))
const name = computed(() => (id.value ? (GALLERY.TITLES[id.value] ?? id.value) : ''))
/** 图鉴进度：拿主进程合并后返回的那份现算，**不另存一份计数**（计数会漂） */
const have = computed(() =>
  reward.pending ? GALLERY_IDS.length - galleryRemaining(reward.pending.rewards.gallery) : 0
)

async function activate(){
 if(!id.value||saving.value)return
 saving.value=true
 try{if(await reward.activate(id.value))reward.dismiss()}finally{saving.value=false}
}
</script>

<template>
  <MiModal
    :visible="reward.pending != null"
    :width="420"
    :title="reward.pending?.perfect?'复习全对 · 激活次数 +1':'复习完成 · 激活次数 +1'"
    @update:visible="reward.dismiss()"
  >
    <div class="reward-body">
      <!-- 图库里认不出这个 id（表与文件对不上）时 url 为 null：只显示文字，
           不摆一张裂图 —— 那种"半坏"比说清情况更让人困惑 -->
      <img v-if="url" class="reward-img" :src="url" :alt="name" />
      <div v-if="name" class="reward-name">今日推荐 · {{ name }}</div>
      <div v-else class="reward-all">{{ GALLERY.ALL_COLLECTED }}</div>
      <div class="reward-progress">已激活 {{ have }} / {{ GALLERY_IDS.length }} · 次数可留到仓库任选一张</div>
    </div>
    <template #footer>
      <MiButton v-if="id" variant="secondary" :disabled="saving" @click="activate">
        激活这张
      </MiButton>
      <MiButton variant="primary" @click="reward.dismiss()">留着自选</MiButton>
    </template>
  </MiModal>
</template>

<style scoped>
.reward-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.reward-img {
  width: 100%;
  max-width: 320px;
  border-radius: var(--mi-radius);
  /* 图是白底画的，压在深色主题上时给一圈描边，免得像贴了一块白纸 */
  border: 1px solid var(--mi-border);
  display: block;
}
.reward-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--mi-text);
  /* 社区图包的名字是完整表情文案（最长 50+ 字），居中对齐避免折行后左飘 */
  max-width: 100%;
  text-align: center;
  line-height: 1.5;
}
.reward-all {
  font-size: 13px;
  color: var(--mi-text-2);
  line-height: 1.8;
  text-align: center;
}
.reward-progress {
  font-size: 12px;
  color: var(--mi-text-3);
}
</style>
