// 每行：节号 | 问法 | 题式 | 答案 | 步骤公式 | 这一步为什么这样做 | …
const rows = [...require('./walk-start.cjs'), ...require('./walk-integral.cjs'), ...require('./walk-lower.cjs')];
const walks = new Map();
for (const row of rows) {
  const [id, prompt, equation, answer, ...pairs] = row.split('|').map(v => v.trim());
  if (walks.has(id) || !prompt || !equation || !answer || pairs.length < 6 || pairs.length % 2 || pairs.some(v => !v)) throw Error('例题字段或编号有误：'+id);
  const steps=[];
  for(let i=0; i<pairs.length; i+=2) steps.push({formula:pairs[i], note:pairs[i+1]});
  walks.set(id, {prompt, equation, answer, steps});
}
module.exports=walks;
