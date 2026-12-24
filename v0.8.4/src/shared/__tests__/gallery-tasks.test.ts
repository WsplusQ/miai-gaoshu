import {it,expect} from 'vitest'
import {applyGalleryAction as apply} from '../gallery-tasks'
import {GALLERY_IDS} from '../gallery'
import {migrateProfile} from '../profile-migrate'
const today='2026-12-20'
const base={gallery:['g01'],perfectPasses:4,lastImageDay:null}
it('independent tasks with saved credits, day rollover and duplicate prevention',()=>{
 const a=apply(base,'review',today,null,false).rewards
 const b=apply(a,'arena',today,null,true).rewards
 expect(b.activations).toBe(2)
 expect(b.perfectPasses).toBe(5)
 expect(apply(b,'arena',today,null,true).kind).toBe('daily-limit')
 expect(apply(b,'review','2026-12-18',null,true).kind).toBe('daily-limit')
 expect(apply(b,'review','2026-12-21',null,false).rewards.activations).toBe(3)
 expect(migrateProfile({version:5,rewards:b}).rewards).toEqual(b)
 expect(b.gallery).toEqual(['g01'])
})
it('activation commits once and keeps imported cards',()=>{
 expect(apply(base,'activate',today,'g02',false).kind).toBe('full')
 const one={...base,activations:1}
 expect(apply(one,'activate',today,'g01',false).rewards).toEqual(one)
 expect(apply(one,'activate',today,'unlisted',false).rewards).toEqual(one)
 const a=apply(one,'activate',today,'g02',false).rewards
 expect(a.gallery).toEqual(['g01','g02'])
 expect(a.activations).toBe(0)
 expect(apply(a,'activate',today,'g02',false).rewards).toEqual(a)
 expect(apply({...base,gallery:[...GALLERY_IDS]},'review',today,null,true).kind).toBe('full')
 expect(apply({...base,lastImageDay:today},'review',today,null,true).kind).toBe('daily-limit')
})
