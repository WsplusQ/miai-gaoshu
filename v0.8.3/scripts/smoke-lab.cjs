// 用单独的临时目录验证打包后的客户端。同一份临时档验证界面读数、交互及进度，保留默认图形加速。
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

const {cards}=require('../src/renderer/src/math/lab/cards.json')
const shot=(p,name)=>p.screenshot({path:path.join(os.tmpdir(),name+'.png')})
const metric=async(p,key)=>Number((await p.textContent('[data-metric="'+key+'"]')).replace('−','-'))
async function test(){
 await run('实验室',async p=>{
  await p.context().setOffline(true)
  await p.click('#lab-nav')
  await p.click('[data-lab="L1"]')
  await p.locator('.labplot').waitFor()
  await p.waitForTimeout(280)
  await shot(p,'开场')
  for(const [i,c] of cards.entries()){
   await p.click('[data-topic="'+Math.floor(i/2)+'"]')
   await p.click('[data-scene="'+c.id+'"]')
   const slider=p.locator('.lab input[type=range]')
   assert.ok(await slider.isDisabled())
   assert.equal(await p.locator('.function-curve').count(),i<2?2:1)
   assert.equal(await p.locator('.lab .tangent').count(),i===2?1:0)
   if(i===1)assert.equal(await p.locator('.hole').count(),2)
   if(i===0||i===2){
    await p.click('#lab-skip')
    const box=await p.locator('.labplot').boundingBox()
    const x=box.x+box.width*319/620,y=box.y+box.height/2
    await p.mouse.move(x+100,y);await p.mouse.down()
    await p.mouse.move(x-box.width*138.5/620,y,{steps:6});await p.mouse.up()
    assert.ok(Math.abs(await metric(p,i?'slope':'left')-2.5)<0.02)
    await p.click('#lab-reset')
   }
   await p.click('[data-choice="'+c.correctIndex+'"]')
   assert.match(await p.textContent('.lab .feedback'),/预测正确/)
   await p.getByText('给我提示',{exact:true}).click()
   assert.equal(await p.textContent('.lab .fishhint'),c.pet)
   await p.getByText('收起提示',{exact:true}).click()
   for(const [j,s] of c.steps.entries()){
    await p.click('#lab-play')
    await p.locator('#lab-next').waitFor()
    await p.waitForTimeout(100)
    assert.ok(await p.locator('#lab-next').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight-40))
    const actual=await metric(p,s.metric)
    assert.ok(Math.abs(actual-s.value)<1e-8,c.id+' '+actual)
    console.log(c.id,s.metric,actual)
    if(i<4&&!j)await p.click('#zoom-local')
    if(i>=4&&j)assert.equal(await p.locator('.lab .bar').count(),32)
    if(j)await shot(p,c.id)
    await p.click('#lab-next')
   }
   await p.click('#transfer')
   await p.locator('.lab .transfer').waitFor()
   if(i===5){
    await slider.press('Home');await slider.press('ArrowRight');await slider.press('ArrowRight')
    assert.equal(await metric(p,'sum'),0)
    assert.equal(await metric(p,'absoluteSum'),0.22222222)
    await slider.press('End');assert.equal(await p.locator('.bar').count(),128)
    await slider.press('Home')
    for(let n=1;n<32;n++)await slider.press('ArrowRight')
   }
   await slider.press('ArrowRight')
   assert.equal(await slider.inputValue(),String([6,2,6,3,33,33][i]))
   assert.ok(await p.locator('.lab').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   if(i===5){await p.click('#theme');await p.waitForTimeout(300);await shot(p,'夜间');await p.click('#theme')}
   await p.click('#lab-continue')
  }
  await p.click('#lab-back')
  await p.locator('#learned:enabled').waitFor()
  for(const [i,id] of ['1.3','2.1','5.1'].entries()){
   await p.selectOption('select[aria-label="切换章节"]',id[0])
   await p.click('[data-id="'+id+'"]')
   await p.click('#section-lab')
   await p.locator('[data-topic="'+i+'"][aria-pressed="true"]').waitFor()
   await p.click('#lab-back')
   await p.locator('#section-lab').waitFor()
  }
 })
 await run('实验重启',async p=>{
  await p.click('#lab-nav')
  await p.getByText('已探索 6 / 36').waitFor()
  await p.click('[data-lab="L1"]')
  await p.click('#lab-skip')
  await p.click('#lab-play')
  await p.click('#lab-reset')
  await p.waitForTimeout(950)
  assert.ok(await p.locator('.lab input[type=range]').isDisabled())
  await p.click('[data-topic="0"]')
  await p.click('[data-choice="0"]')
  assert.match(await p.textContent('.lab .feedback'),/再想一想/)
 })
}
test().catch(e=>{console.error(e);process.exitCode=1})

