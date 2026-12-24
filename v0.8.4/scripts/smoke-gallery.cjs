// 用单独的临时目录验证打包后的客户端。多次启动共用同一份测试档。
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const assert = require('node:assert/strict')
const bundled = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core')
const { _electron } = require(process.env.PW_CORE || (fs.existsSync(bundled) ? bundled : 'playwright-core'))
const exe = path.resolve(process.argv[2] || 'release/咪爱高数 0.8.0/咪爱高数.exe')
assert.ok(fs.existsSync(exe), '请传入测试版 exe 的路径')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miai-math-test-'))
const profile = path.join(tmp, 'profile')
fs.mkdirSync(profile)
console.log('测试目录', tmp)
const key = f => fs.realpathSync.native(f).toLowerCase()

async function run(label, fn) {
  const app = await _electron.launch({ executablePath: exe, args: ['--user-data-dir='+profile, '--disable-gpu'], timeout: 25000 })
  let page
  try {
    const actual = await app.evaluate(({app}) => app.getPath('userData'))
    assert.equal(key(actual), key(profile), '非测试档，停止操作')
    for (let n=0; n<100 && !page; n++) {
      page = app.windows().find(w => w.url().includes('renderer/index.html'))
      if (!page) await new Promise(r => setTimeout(r, 150))
    }
    assert.ok(page, '未找到原壳版主窗口')
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(9000)
    await page.locator('.book h1').waitFor()
    await page.locator('#learned:enabled').waitFor()
    await fn(page)
    assert.deepEqual(errors, [])
    console.log(label, '通过')
  } catch (e) {
    if (page) await page.screenshot({path:path.join(tmp,label+'.png')}).catch(()=>{})
    throw e
  } finally {
    await app.evaluate(({app}) => app.exit(0)).catch(()=>{})
    await app.close().catch(()=>{})
  }
}
const text = (p, sel, part) => p.locator(sel).filter({hasText: part}).first().waitFor()

const bank=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../src/renderer/src/math/arena/bank.data')))
const rows=new Map(bank.questions.map(q=>[q.id,q]))
const current=async p=>rows.get(await p.locator('#arena-host [data-qid]').getAttribute('data-qid'))
const snap=(p,label)=>p.screenshot({path:path.join(tmp,label+'.png')})
async function correct(p){
 const q=await current(p)
 if(q.options)await p.click('[data-idx="'+q.answer.index+'"]')
 else await p.fill('#arena-host #answer',q.answer.value)
 await p.click('#arena-host #form .main')
 await p.locator('#arena-host #next').waitFor()
 return q
}
async function start(p,n){
 await p.selectOption('#arena-host #count',String(n))
 await p.click('#arena-host #go')
}
const chosen='polish-c05-s02-varupper-01'

async function main(){
 await run('图库和组卷',async p=>{
  await p.click('[title="仓库"]')
  await text(p,'#filter-all','496')
  await text(p,'#balance','0')
  await p.locator('[data-card] img').first().waitFor()
  assert(await p.locator('.activate').first().isDisabled())
  const ids=new Set()
  for(let i=1;i<=25;i++){
    await p.selectOption('select[aria-label="图鉴页码"]',String(i))
    const cards=await p.locator('[data-card]').evaluateAll(els=>els.map(el=>el.dataset.card))
    cards.forEach(id=>ids.add(id))
    const valid=await p.locator('[data-card] img').evaluateAll(els=>Promise.all(els.map(async el=>{
      el.loading='eager';try{await el.decode();return el.naturalWidth>0}catch{return false}
    })))
    assert(valid.every(Boolean),String(i))
  }
  assert.equal(ids.size,496)
  await p.click('#task-arena')
  await p.selectOption('#arena-host #chapter','5')
  await p.selectOption('#arena-host #ratio','40')
  await text(p,'#arena-host #summary','课程 2 题 + 专题 3 题')
  await snap(p,'综合')
  await p.click('#arena-host #topic')
  await p.locator('#arena-host #summary').filter({hasText:/\d+ 个专题/}).first().waitFor()
  await snap(p,'专题')
  await p.click('#arena-host #course')
  await text(p,'#arena-host #total','12 道')
  await snap(p,'课程')
  await p.click('#arena-host #mixed')
  await p.click('#arena-host #all')
  await start(p,5)
  const played=[]
  for(let i=0;i<5;i++){played.push(await correct(p));await p.click('#arena-host #next')}
  assert.equal(played.filter(x=>x.course).length,2)
  await text(p,'.prize','激活次数 +1')
  await p.click('#arena-host #gallery')
  await text(p,'#balance','1')
  await p.fill('#gallery-search','迷之自信')
  await p.click('[data-card="g01"] .art')
  await p.click('.detail .activate')
  await p.locator('.detail .foil').waitFor()
  await text(p,'#balance','0')
  await p.click('.detail header button')
  await p.fill('#gallery-search','')
  await snap(p,'图鉴')
 })
 await run('次日任务隔离与重启',async p=>{
  await p.click('[title="仓库"]')
  await p.locator('[data-card="g01"] .foil').waitFor()
  await text(p,'#task-arena','已领')
  await p.click('#task-arena')
  await start(p,1);await correct(p);await p.click('#arena-host #next')
  await text(p,'.prize','已经领过')
  await p.click('#arena-host #back')
  await p.click('#learned')
  await p.click('[title="每日复习"]')
  await p.click('#review')
  for(let i=0;i<5;i++){
   await text(p,'dialog[open] small',String(i+1)+' / 5')
   if(await p.locator('#reveal').count()){await p.click('#reveal');await p.click('#passed')}
   else{await p.locator('[data-opt]').first().click();await p.click('#submit')}
   await p.click('#next')
  }
  await p.getByText('留着自选',{exact:true}).click()
 })
 await run('保留次数与激活',async p=>{
  await p.click('[title="仓库"]')
  await text(p,'#balance','1')
  await text(p,'#task-arena','已领')
  await text(p,'#task-review','已领')
  await p.click('[data-card="g02"] .activate')
  await text(p,'#balance','0')
  await p.click('#filter-on')
  assert.equal(await p.locator('[data-card] .foil').count(),2)
 })
}
main().catch(e=>{console.error(e);process.exitCode=1})

