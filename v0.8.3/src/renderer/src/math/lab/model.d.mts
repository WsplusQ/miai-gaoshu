export type Params={d?:number;at?:number|null;h?:number;n?:number;pick?:string}
type Point=[number,number]
type Line={m:number;b:number}
type Geometry={
 left:Point;right:Point;holes:Point[];dot:Point|null
 base:Point;moving:Point;secant:Line;tangent:Line|null
 rects:{x0:number;x1:number;sampleX:number;height:number}[]
}
export type Frame={readings:Record<string,number|null>;geometry:Partial<Geometry>}
export function curve(id:string,x:number,params:Params):number|null
export function sample(id:string,params:Params):Frame
