export type Candidate={id:string;stem:string;method:string;topic:string;equivalenceId:string;kind:'main'|'extra';assessment:'auto'|'paper'}
export function recommend(state:Record<string,unknown>):{action:string;targetId:string|null;status:string;reason:string;completion:string}
