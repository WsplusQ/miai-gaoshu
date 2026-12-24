import { galleryRemaining, isGalleryId, type RewardGrantKind } from './gallery'
import type { ProfileRewards } from './types'

export type GalleryAction='review'|'arena'|'activate'

// 复习与练习场分开计日。完成任务获得可保留的次数，点选图片才扣减。
export function applyGalleryAction(previous:ProfileRewards, action:GalleryAction, day:string,
  id:string|null, perfect:boolean):{rewards:ProfileRewards;kind:RewardGrantKind}{
  const balance=previous.activations??0
  if(action==='activate'){
    if(!id||!isGalleryId(id)||previous.gallery.includes(id)||balance<1)
      return {rewards:previous,kind:'full'}
    return {rewards:{...previous,gallery:[...previous.gallery,id],activations:balance-1},kind:'granted'}
  }
  if(action!=='review'&&(action!=='arena'||!perfect))throw Error('Invalid gallery task')
  const rewards={...previous,perfectPasses:previous.perfectPasses+(perfect?1:0)}
  const key=action==='review'?'lastImageDay':'lastArenaDay'
  if(day<=(previous[key]??''))return {rewards,kind:'daily-limit'}
  if(galleryRemaining(previous.gallery)<=balance)return {rewards,kind:'full'}
  return {rewards:{...rewards,[key]:day,activations:balance+1},kind:'granted'}
}
