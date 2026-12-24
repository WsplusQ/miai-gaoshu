export interface ArenaHost {
  wrongKeys: Set<string>
  task:{origin:string;target:string;related:boolean}|null
  arena():Promise<string>
  course(id:string):void
  gallery():void
  error(): void
  record(key:string,ok:boolean,help?:boolean,redo?:boolean): Promise<void>
  addWrong(key:string): Promise<void>
  clearWrong(key:string): Promise<void>
  reward(key:string): Promise<string>
}
export function mountField(root:ShadowRoot,host:ArenaHost,pets:string[],entry:string,section:string):()=>void
