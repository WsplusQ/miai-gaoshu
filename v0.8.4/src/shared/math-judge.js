const clean=t=>t.trim().replace(/[０-９．／＋－，（）［］]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/−/g,'-').replace(/【/g,'[').replace(/】/g,']');
function rational(raw){
 const t=clean(raw);let a,b;
 if(/^[+-]?\d+\s*\/\s*[+-]?\d+$/.test(t)){[a,b]=t.split('/').map(x=>BigInt(x.trim()));if(!b)return null}
 else if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t)){
  const [whole,part='']=t.split('.');a=BigInt(whole+part);b=10n**BigInt(part.length);
 }else return null;
 return b<0n?[-a,-b]:[a,b];
}
const cmp=([a,b],[c,d])=>a*d<b*c?-1:a*d>b*c?1:0;
function intervals(raw){
 const pieces=clean(raw).split(/[∪uU]/);if(pieces.length>6)return null;
 const xs=[];
 for(const p of pieces){
  const match=p.trim().match(/^([\[(])([^,]+),([^,]+)([\])])$/);if(!match)return null;
  const a=rational(match[2]),b=rational(match[3]);if(!a||!b||cmp(a,b)>=0)return null;
  xs.push({a,b,left:match[1]==='[',right:match[4]===']'});
 }
 xs.sort((x,y)=>cmp(x.a,y.a));const result=[];
 for(const x of xs){const y=result.at(-1);
  if(!y||cmp(y.b,x.a)<0||cmp(y.b,x.a)===0&&!y.right&&!x.left){result.push(x);continue}
  if(!cmp(x.a,y.a))y.left ||= x.left;
  if(cmp(x.b,y.b)>0){y.b=x.b;y.right=x.right}else if(!cmp(x.b,y.b))y.right ||= x.right;
 }
 return result;
}
export function judge(q,raw){
 const invalid={kind:'unknown',text:q.interval?'请输入有限区间，如 [0,1)∪(1,4]。并集可用 U，端点可用分数。未识别，不计错。':'请写整数、小数或分数，分母不能为零。未识别，不计错。'};
 if(typeof raw!=='string'||!raw.trim()||raw.length>80)return invalid;
 const pass={kind:'right',text:q.why},miss=text=>({kind:'wrong',text});
 if(q.interval){const x=intervals(raw),y=intervals(q.answer);if(!x)return invalid;
  if(x.length!==y.length)return miss('检查区间中间是否有不能取的点，以及各段是否能合并。');
  if(x.some((v,i)=>cmp(v.a,y[i].a)||cmp(v.b,y[i].b)))return miss('边界位置还不对。把各个约束分别解出，再取交集。');
  if(x.some((v,i)=>v.left!==y[i].left||v.right!==y[i].right))return miss('边界数值对了。把每个端点代回原式，能取用方括号，不能取用圆括号。');return pass;
 }
 const v=rational(raw);if(!v)return invalid;if(!cmp(v,rational(q.answer)))return pass;
 for(const [key,msg] of Object.entries(q.mistakes))if(!cmp(v,rational(key)))return miss(msg);
 if(!cmp([-v[0],v[1]],rational(q.answer)))return miss('绝对值对了，检查正负号和相减的先后顺序。');return miss(q.hints[0]);
}
