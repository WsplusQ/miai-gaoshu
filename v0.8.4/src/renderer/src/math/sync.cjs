const units=require('./textbook.json'), bank=require('./bank.json');
const byId=new Map(units.map(u=>[u.id,u])), questions=new Map(bank.map(q=>[q.id,q]));
function restore(x={}){
 x=x||{};const only=a=>Array.isArray(a)?[...new Set(a.filter(id=>byId.has(id)))]:[];
 const current=byId.has(x.current)?x.current:'1.1', pick={},work={};
 for(const u of units){const id=x.pick?.[u.id];if(questions.get(id)?.sectionId===u.id)pick[u.id]=id}
 for(const [id,w] of Object.entries(x.work||{}))if(questions.has(id)&&w&&Number.isSafeInteger(w.count)&&w.count>0)work[id]={count:w.count,right:!!w.right,pending:!!w.pending,solved:!!w.solved&&!w.pending,wrong:typeof w.wrong==='string'?w.wrong.slice(0,80):''};
 return {current,started:!!x.started,teacher:byId.has(x.teacher)?x.teacher:'',read:only(x.read),stars:only(x.stars),pick,work};
}
function mode(q){if(q.kind==='choice')return 'choice';if(q.kind==='numeric'&&q.answer.type==='number'&&/^-?(?:\d+\/[1-9]\d*|\d+(?:\.\d+)?)$/.test(q.answer.value))return 'number';return 'paper'}
module.exports={restore,mode,byId,units,bank,questions};
