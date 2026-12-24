import type {Params} from '../a/model.mjs'
export type {Params}
export function sample(id:string,p:Params):{readings:Record<string,number>}
export function probe(id:string,q:Record<string,number>,p:Params):Record<string,number>
