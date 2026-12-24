// 用单独的临时目录验证打包后的客户端。同一份临时档验证界面非透明及多入口切换，保留默认图形加速。
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const assert = require('node:assert/strict')
const bundled = path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core')
const { _electron } = require(process.env.PW_CORE || (fs.existsSync(bundled) ? bundled : 'playwright-core'))
let exe = path.resolve(process.argv[2] || 'release/咪爱高数 0.8.0/咪爱高数.exe')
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

async function main(){
 const next=path.resolve(process.argv[3])
 assert.ok(fs.existsSync(next))
 await run('旧版模拟学习',async p=>{
  await p.click('[data-id="1.5"]')
  await p.locator('.voice-tabs button').last().click()
  await p.click('#star')
  await p.click('#learned')
  await p.selectOption('select[aria-label="老师讲到哪一节"]','4.3')
  if(process.argv[4]==='lab'){
   await p.click('#lab-nav')
   if(await p.locator('.lab-tile').first().waitFor({timeout:1600}).then(()=>true,()=>false))await p.click('[data-lab="L1"]')
   await p.click('#lab-skip')
   for(let i=0;i<2;i++){await p.click('#lab-play');await p.click('#lab-next')}
   await p.locator('#lab-continue').waitFor()
   await p.click('#lab-back')
  }
  await p.waitForTimeout(750)
 })
 exe=next
 await run('新版读档',async p=>{
  assert.match(await p.innerText('.book h1'),/1\.5/)
  assert.match(await p.innerText('#star'),/已收藏/)
  assert.match(await p.innerText('#learned'),/已学完/)
  assert.match(await p.innerText('.voice-tabs .chosen'),/严谨/)
  assert.equal(await p.inputValue('select[aria-label="老师讲到哪一节"]'),'4.3')
  if(process.argv[4]==='lab'){
   await p.click('#lab-nav')
   await p.getByText('已探索 1 / 36').waitFor()
   assert.match(await p.innerText('[data-lab="L1"]'),/✓/)
   await p.click('#lab-back')
  }
  await p.click('#mastery')
  assert.match(await p.innerText('[data-unit="1.5"]'),/已理解/)
 })
}
main().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1})
