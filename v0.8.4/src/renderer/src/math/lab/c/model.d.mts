export type Params=Record<string,number|string|boolean>
export type Readings=Record<string,number|null>
export function sample(id:string,p:Params):{readings:Readings}
export function probe(id:string,q:Record<string,number>,p:Params):Record<string,number>
