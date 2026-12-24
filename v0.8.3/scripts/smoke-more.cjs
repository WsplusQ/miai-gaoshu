// 用单独的临时目录验证打包后的客户端。同一份临时档验证界面非透明及多入口切换，保留默认图形加速。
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
  const app = await _electron.launch({ executablePath: exe,cwd:path.dirname(exe), args: ['--user-data-dir='+profile], timeout: 25000 })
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
    page.on('console',m=>{if(['error','warning'].includes(m.type())) console.log('console',m.text().slice(0,260))})
    page.on('requestfailed',r=>console.log('failed',r.url(),r.failure()))
    page.setDefaultTimeout(3500)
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

const {cards}=require('../src/renderer/src/math/lab/a/cards.json')
const {scenes}=require('../src/renderer/src/math/lab/a/spec.json')
const shot=(p,name)=>p.screenshot({path:path.join(os.tmpdir(),name+'.png')})
const val=(p,k)=>p.locator('[data-control="'+k+'"]').inputValue()
async function main(){
 await run('实验大厅',async p=>{
  await p.context().setOffline(true)
  await p.click('#lab-nav')
  await p.locator('.lab-tile').first().waitFor()
  assert.equal(await p.locator('.lab-tile').count(),36)
  await shot(p,'大厅')
  await p.click('[data-group="2"]')
  assert.equal(await p.locator('.lab-tile').count(),3)
  await p.fill('.lab-search input','泰勒')
  assert.equal(await p.locator('.lab-tile').count(),1)
  await p.click('[data-lab="S03"]')
  await p.click('#lab-free')
  await p.selectOption('[data-control="n"]','7')
  const box=await p.locator('.labplot').boundingBox()
  await p.mouse.click(box.x+box.width*459.5/620,box.y+box.height/2)
  assert.ok(Math.abs(Number(await val(p,'x'))-2)<0.05)
  await p.click('#lab-hall')
  await p.fill('.lab-search input','')
  await p.click('[data-group="0"]')
  await p.click('[data-lab="S01"]')
  for(const [i,s] of scenes.entries()){
   const card=cards[i]
   await p.waitForSelector('[data-active="'+s.id+'"]')
   await p.locator('.labplot').waitFor()
   assert.ok(await p.locator('[data-control]').first().isDisabled())
   if(i===2)await shot(p,'预测')
   if(i===3){
    await p.click('#lab-skip')
    await p.selectOption('[data-control="seed"]','flat')
    await p.locator('[data-control="k"]').press('ArrowRight')
    assert.equal(await p.textContent('[data-metric="current"]'),'已停止')
    await p.click('#lab-reset')
   }
   await p.click('[data-choice="'+card.correctIndex+'"]')
   await p.getByText('给我提示',{exact:true}).click()
   assert.equal(await p.innerText('.fishhint'),card.pet)
   await p.getByText('收起提示',{exact:true}).click()
   for(const step of card.steps){
    await p.click('#lab-play')
    await p.waitForSelector('#lab-next')
    const raw=await p.textContent('[data-metric="'+step.metric+'"]')
    const u=Number(raw.replace('≈ ','').replace('−','-'))
    assert.ok(Math.abs(u-step.value)<=1e-8,s.id+' '+raw)
    for(const [k,v] of Object.entries(s[step.state]))assert.equal(await val(p,k),String(v))
    assert.ok(await p.locator('.labplot').evaluate(el=>!/(NaN|Infinity|undefined)/.test(el.innerHTML)))
    assert.ok(await p.locator('.workshop').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    if(step.state==='first')await shot(p,s.id)
    await p.click('#lab-next')
   }
   await p.click('#lab-play')
   await p.waitForSelector('.target-state')
   for(const [k,v] of Object.entries(s.transfer))assert.equal(await val(p,k),String(v))
   await p.click('#transfer')
   assert.equal(await p.innerText('.transfer'),card.transfer.answer)
   if(i===7){await p.click('#theme');await p.waitForTimeout(240);await shot(p,'夜间迁移');await p.click('#theme')}
   console.log(s.id,'预测、两步读数、迁移通过')
   await p.click('#lab-continue')
  }
  await p.getByText('已探索 12 / 36').waitFor()
  await p.getByText('只看未探索').click()
  assert.equal(await p.locator('.lab-tile').count(),24)
  await p.click('#lab-back')
  for(const s of scenes){
   await p.selectOption('select[aria-label="切换章节"]',s.section.split('.')[0])
   await p.click('[data-id="'+s.section+'"]')
   await p.click('#section-lab')
   await p.waitForSelector('[data-active="'+s.id+'"]')
   await p.click('#lab-back')
   await p.waitForSelector('#section-lab')
  }
 })
 await run('重启实验大厅',async p=>{
   await p.click('#lab-nav')
   await p.getByText('已探索 12 / 36').waitFor()
   await p.click('[data-lab="S03"]')
   await p.click('[data-choice="0"]')
   assert.match(await p.textContent('.feedback'),/再想一想/)
   await p.click('#lab-play')
   await p.click('#lab-reset')
   await p.waitForTimeout(900)
   assert.equal(await val(p,'n'),'1')
 })
}
main().catch(e=>{console.error(e);process.exitCode=1})

