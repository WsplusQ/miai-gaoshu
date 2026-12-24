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

const {cards}=require('../src/renderer/src/math/lab/c/cards.json')
const {scenes}=require('../src/renderer/src/math/lab/c/spec.json')
const shot=(p,name)=>p.screenshot({path:path.join(os.tmpdir(),name+'.png')})
const val=(p,k)=>p.locator('[data-control="'+k+'"]').inputValue()
async function main(){
 await run('实验大厅',async p=>{
  await p.context().setOffline(true)
  await p.click('#lab-nav')
  await p.locator('.lab-tile').first().waitFor()
  assert.equal(await p.locator('.lab-tile').count(),36)

  await p.fill('.lab-search input','弹簧')
  assert.equal(await p.locator('.lab-tile').count(),2)
  await p.click('[data-lab="S25"]')
  for(const [i,s] of scenes.entries()){
   const card=cards[i]
   await p.waitForSelector('[data-active="'+s.id+'"]')
   await p.locator('.labplot').waitFor()
   assert.ok(await p.locator('[data-control]').first().isDisabled())

   await p.click('#lab-free')
   if(s.id!=='S28'){
    const box=await p.locator('.labplot').boundingBox()
    await p.mouse.click(box.x+box.width*454/620,box.y+box.height/2)
    const key=['b','x','t','','x','u'][i]
    assert.ok(Math.abs(+await val(p,key)-[1.5,.5,6,0,.625,.5][i])<.03,s.id+' drag')
   }
   if(s.id==='S27'){
    await p.click('#run-spring')
    await p.waitForFunction(()=>Number(document.querySelector('[data-control="t"]').value)>6.1)
    await p.selectOption('[data-control="b"]','0.5')
    await p.locator('[data-control="t"]').press('Home')
    await p.waitForTimeout(140)
    assert.equal(await val(p,'t'),'0')
    await p.selectOption('[data-control="b"]','2')
   }
   if(s.id==='S28'){
    const plot=p.locator('canvas.solid'),v=await plot.getAttribute('data-view')
    await plot.press('ArrowRight')
    assert.notEqual(await plot.getAttribute('data-view'),v)
    await p.locator('[data-control="a"]').press('Home')
    assert.equal(await p.textContent('[data-metric="divergence"]'),'−6')
    await shot(p,'水流向内')
   }
   if(s.id==='S29'){
    await p.locator('[data-control="x"]').press('End')
    await p.locator('[data-control="n"]').press('End')
    assert.equal(await p.textContent('[data-metric="limit"]'),'发散')
    await shot(p,'幂级数32')
   }
   if(s.id==='S30'){
    await p.locator('[data-control="n"]').press('End')
    await p.locator('[data-control="u"]').press('End')
    assert.equal(await p.textContent('[data-metric="target"]'),'0')
    // Capture the oscillator settings in the isolated test page. Disconnect output.
    await p.evaluate(()=>{
     const create=AudioContext.prototype.createPeriodicWave
     AudioContext.prototype.createPeriodicWave=function(r,i,o){window.audioHz=this.sampleRate;window.coeffs=[...i];return create.call(this,r,i,o)}
     const connect=AudioNode.prototype.connect
     AudioNode.prototype.connect=function(dest,...args){if(dest instanceof AudioDestinationNode)return dest;return connect.call(this,dest,...args)}
    })
    await p.click('#part-wave')
    assert.ok(await p.locator('.signals path[stroke-dasharray="4 2"]').count())
    await p.click('#listen')
    await p.waitForFunction(()=>window.coeffs)
    const coeffs=await p.evaluate(()=>window.coeffs)
    const hz=await p.evaluate(()=>window.audioHz)
    assert.ok(Number.isFinite(hz)&&hz>440)
    assert.equal(coeffs.length,64)
    // 220 Hz 基音。只合成低于奈奎斯特频率的奇次谐波，避免低采样率设备混叠。
    for(let k=0;k<64;k++){
     const expected=k%2===1&&k*220<hz/2?4/(k*Math.PI):0
     assert.ok(Math.abs(coeffs[k]-expected)<1e-6,'harmonic '+k+' at '+hz+' Hz')
    }
    console.log('audio Hz',hz,'highest harmonic',coeffs.findLastIndex(x=>x!==0))
    await p.waitForSelector('#listen[aria-pressed="false"]')
    assert.equal(await p.locator('.signals [role=status]').count(),0)
    await shot(p,'方波32')
   }
   await p.click('#lab-free')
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
   if(i===5){await p.click('#theme');await p.waitForTimeout(240);await shot(p,'方波夜间');await p.click('#theme')}
   console.log(s.id,'预测、两步读数、迁移通过')
   await p.click('#lab-continue')
  }
  await p.getByText('已探索 6 / 36').waitFor()
  await p.fill('.lab-search input','')
  await p.getByText('只看未探索').click()
  assert.equal(await p.locator('.lab-tile').count(),30)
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
   await p.getByText('已探索 6 / 36').waitFor()

   await p.click('[data-lab="S30"]')
   await p.click('[data-choice="0"]')
   assert.match(await p.textContent('.feedback'),/再想一想/)
   await p.click('#lab-play')
   await p.click('#lab-reset')
   await p.waitForTimeout(900)
   assert.equal(await val(p,'n'),'1')
 })
}
main().catch(e=>{console.error(e);process.exitCode=1})
