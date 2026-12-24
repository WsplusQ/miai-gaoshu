export function judge(q:{answer:string; interval?:boolean; why:string; mistakes: Record<string,string>; hints:string[]},raw:string): {kind:'unknown'|'right'|'wrong';text:string}
