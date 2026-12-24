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


async function inspect(p,label){
 try {
  await p.locator('#arena-host #go:enabled').waitFor({timeout:2200})
  await p.waitForFunction(()=>{const host=document.querySelector('#arena-host');if(!host?.shadowRoot?.getElementById('sections')?.children.length)return false;for(let n=host;n;n=n.parentElement)if(Number(getComputedStyle(n).opacity)<.9||n.clientWidth===0)return false;return true},null,{timeout:1500})
 }catch(err){
  console.log(label,p.url(),await p.evaluate(()=>{let m=document.querySelector('main.content'),h=document.querySelector('#arena-host');return [m?.innerHTML.slice(0,400),h?.shadowRoot?.getElementById('page')?.innerHTML.slice(0,160), m?.scrollHeight,m?.scrollTop,getComputedStyle(m.firstElementChild||m).opacity]}));throw err
 }
 console.log('pass',label)
}
async function main(){
 await run('首次进入',async p=>{
 await p.selectOption('select[aria-label="老师讲到哪一节"]','1.5')
 await p.click('[data-id="1.10"]')
 await p.click('#checkin')
 await p.click('#arena-nav')
 await inspect(p,'从 1.10')
 await p.screenshot({path:path.join(tmp,'初次.png')})
 })
 await run('保留位置',async p=>{
 await p.click('#arena-nav')
 await inspect(p,'重启')
 for(const [sel,ready] of [['仓库','#balance'],['设置',null],['备忘录',null],['仓库','#balance']]){
  await p.click('[title="'+sel+'"]')
  if(ready)await p.waitForSelector(ready)
  else await p.waitForTimeout(450)
  await p.click('#arena-nav')
  await inspect(p,sel)
 }
 await p.click('#arena-host #back')
 await p.click('#arena-section')
 await inspect(p,'本节')
 for(let i=0;i<4;i++){
  await p.click('[title="仓库"]')
  await p.waitForTimeout(40+i*20)
  await p.click('#arena-nav')
  await inspect(p,'快切'+i)
 }
 })
}
main().catch(e=>{console.error(e);process.exitCode=1})

