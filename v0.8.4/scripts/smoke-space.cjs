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
    page.on('console',m=>{if(['error','warning'].includes(m.type())&&!m.text().startsWith('Canvas2D: Multiple readback')) console.log('console',m.text().slice(0,260))})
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

const {scenes}=require('../src/renderer/src/math/lab/b/spec.json')
const {cards}=require('../src/renderer/src/math/lab/b/cards.json')
const shot=(p,name)=>p.screenshot({path:path.join(os.tmpdir(),name+'.png')})
const control=(p,k)=>p.locator('[data-control="'+k+'"]')
const waitPaint=async p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
const metric=async(p,key)=>Number((await p.textContent('[data-metric="'+key+'"]')).replace('≈ ','').replace('−','-'))
async function checkDrawing(p){
 await waitPaint(p)
 const pixels=await p.locator('.solid').evaluate(c=>{
  const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
  let count=0,sum=0
  for(let i=3;i<rgba.length;i+=4){count+=rgba[i]>0;sum+=rgba[i]*(i%107)}
  return {count,sum}
 })
 assert.ok(pixels.count>200,'图形缺失')
 return pixels.sum
}
async function test(){
 await run('空间实验',async p=>{
  await p.context().setOffline(true);await p.click('#lab-nav')
  await p.waitForSelector('.lab-tile');assert.equal(await p.locator('.lab-tile').count(),36)
  await p.click('[data-group="5"]');assert.equal(await p.locator('.lab-tile').count(),7)
  await p.locator('main.content').evaluate(el=>el.scrollTop=0)
  await p.waitForTimeout(160);await shot(p,'空间目录')
  await p.click('[data-lab="S13"]')
  for(const [i,s] of scenes.entries()){
   const c=cards[i]
   await p.waitForSelector('[data-active="'+s.id+'"]')
   const graph=p.locator('.solid')
   const orig=await checkDrawing(p),home=await graph.getAttribute('data-view')
   const b=await graph.boundingBox()
   await p.mouse.move(b.x+b.width*.5,b.y+b.height*.5)
   await p.mouse.down();await p.mouse.move(b.x+b.width*.63,b.y+b.height*.38,{steps:5});await p.mouse.up()
   const rotated=await checkDrawing(p)
   assert.notEqual(rotated,orig,s.id+' 旋转')
   await p.mouse.wheel(0,-140);await p.waitForTimeout(110)
   assert.notEqual(await checkDrawing(p),rotated,s.id+' 缩放')
   await p.click('#toggle-axes');assert.equal(await p.getAttribute('#toggle-axes','aria-pressed'),'false')
   await p.click('#camera-home')
   assert.equal(await p.getAttribute('#toggle-axes','aria-pressed'),'true')
   assert.equal(await graph.getAttribute('data-view'),home)
   await checkDrawing(p)
   assert.ok(await p.locator('[data-control]').first().isDisabled())
   await p.click('[data-choice="'+c.correctIndex+'"]')
   assert.match(await p.textContent('.feedback'),/预测正确/)
   for(const step of c.steps){
    await p.click('#lab-play')
    await p.waitForSelector('#lab-next')
    await checkDrawing(p)
    const value=await metric(p,step.metric)
    assert.ok(Math.abs(value-step.value)<1e-8,s.id+' '+step.metric+' '+value)
    for(const [k,v] of Object.entries(s[step.state]))assert.equal(await control(p,k).inputValue(),String(v))
    assert.ok(await p.locator('.workshop').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    if(step.state==='first'){
     await p.locator('.viewport').scrollIntoViewIfNeeded();await shot(p,s.id)
     if(s.id==='S18'){
      await p.click('#walk-step')
      await p.waitForTimeout(1070)
      assert.match(await p.textContent('.scope-note'),/高度变化 0\.877|高度变化 0\.878/)
      await shot(p,'爬山')
     }
    }
    await p.click('#lab-next')
   }
   await p.click('#lab-play');await p.waitForSelector('.target-state')
   for(const [k,v] of Object.entries(s.transfer))assert.equal(await control(p,k).inputValue(),String(v))
   await p.click('#transfer');assert.equal(await p.innerText('.transfer'),c.transfer.answer)
   if(s.id==='S18'){
    assert.equal(await metric(p,'maxRate'),0)
    await p.click('#lab-free')
    const el=p.locator('.compass');await el.click({position:{x:5,y:(await el.boundingBox()).height*.5}})
    assert.ok(Math.abs(Number(await control(p,'deg').inputValue()))>=177)
    await control(p,'a').press('Home')
    await p.click('#summit')
    await p.getByText('已登顶',{exact:true}).waitFor()
    assert.equal(await metric(p,'height'),4)
    assert.equal(await metric(p,'direction'),0)
    await p.click('#lab-hall');await p.click('[data-lab="S19"]')
   }else{
    if(s.id==='S20'){
     await control(p,'n').press('End');await p.locator('.viewport').scrollIntoViewIfNeeded()
     assert.equal(await metric(p,'count'),1024)
     await p.click('#theme');await p.waitForTimeout(350);await checkDrawing(p);await shot(p,'夜间柱体');await p.click('#theme')
    }
    await p.click('#lab-continue')
   }
   console.log(s.id,'画布、旋转、缩放、预测、读数、迁移通过')
  }
  await p.getByText('已探索 12 / 36').waitFor()
  await p.click('#lab-back')
  for(const s of scenes){
   await p.selectOption('select[aria-label="切换章节"]',s.section.split('.')[0])
   await p.click('[data-id="'+s.section+'"]')
   await p.click('#section-lab')
   if(s.id==='S13'||s.id==='S22')await p.click('[data-related="'+s.id+'"]')
   await p.waitForSelector('[data-active="'+s.id+'"]')
   await p.click('#lab-back')
  }
 })
 await run('空间重启',async p=>{
  await p.click('#lab-nav');await p.getByText('已探索 12 / 36').waitFor()
  await p.click('[data-lab="S16"]');await p.click('#lab-free')
  await control(p,'h').press('End');assert.equal(await metric(p,'area'),0)
  const before=await checkDrawing(p)
  await p.locator('.cam-tools input').press('End')
  assert.notEqual(await checkDrawing(p),before)
  await p.click('#lab-reset')
  assert.equal(await metric(p,'radius'),2)
 })
}
test().catch(e=>{console.error(e.stack);process.exitCode=1})

