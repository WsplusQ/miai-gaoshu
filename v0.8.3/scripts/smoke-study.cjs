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

const wait=(p,s,t)=>p.locator(s).filter({hasText:t}).first().waitFor()
const snap=(p,n)=>p.screenshot({path:path.join(os.tmpdir(),n+'.png')})
const first='[data-q="glm-v1-c01-func-domain-m"]'
async function choose(p,i){
 await p.click('[data-opt="'+i+'"]')
 await p.click('#submit')
 console.log(await p.innerText('#result'))
 await p.click('#next')
}
async function main(){
await run('陪读与订正',async p=>{
 await p.waitForTimeout(400)
 await snap(p,'陪读')
 await p.click('#needs')
 await wait(p,'.speech','集合')
 await p.click('#again')
 await p.click('#got')
 for(const [term,id] of [['有理化','1.5'],['保号性','1.2'],['等价无穷小','1.7'],['柯西准则','12.2']]){
 await p.fill('#mathSearch',term)
 await p.locator('[data-id="'+id+'"]').waitFor()
 }
 await p.fill('#mathSearch','')
 // Select like a reader, moving focus out of the chapter search input.
 await p.locator('.book .lead').scrollIntoViewIfNeeded()
 const rect=await p.locator('.book .lead').evaluate(el=>{
  if(getComputedStyle(el).userSelect==='none')throw Error('正文不允许选取')
  const t=Array.from(el.childNodes).find(x=>x.nodeType===3&&x.length>=6)
  const range=document.createRange();range.setStart(t,0);range.setEnd(t,6)
  const r=range.getBoundingClientRect()
  return {x:r.x+1,y:r.y+r.height/2,end:r.right-1}
 })
 await p.mouse.move(rect.x,rect.y)
 await p.mouse.down()
 await p.mouse.move(rect.end,rect.y,{steps:12})
 await p.waitForFunction(()=>String(getSelection()).length>=5)
 await p.mouse.up()
 assert.ok((await p.evaluate(()=>String(getSelection()))).length>=5)
 await p.click('.float-note')
 assert.ok((await p.inputValue('.note-dialog textarea')).length>=5)
 await p.fill('[aria-label="批注内容"]','第二次要记得检验定义域')
 await p.click('.note-dialog .primary')
 await p.click('#notes')
 await wait(p,'.memo-row','定义域')
 await p.click('#mastery')
 await wait(p,'[data-unit="1.1"]','已理解')
 await p.click('[data-unit="1.1"] button.soft')
 await p.click(first)
 await choose(p,0)
 await wait(p,'#wrong','1')
 await p.click('#wrong')
 await p.click(first)
 await p.getByText('给我一点提示',{exact:true}).click()
 await choose(p,2)
 await p.waitForTimeout(250)
 await wait(p,'#wrong','1')
 await p.click(first)
 await choose(p,2)
 await wait(p,'#wrong','0')
 await p.click('[title="每日复习"]')
 await wait(p,'.followups','明天再来')
 await p.click('#mastery')
 await wait(p,'[data-unit="1.1"]','待巩固')
 await snap(p,'地图')
})
await run('隔天巩固',async p=>{
 await p.clock.setFixedTime(new Date(Date.now()+86400000))
 await p.click('#notes')
 await wait(p,'.memo-row','第二次')
 await p.click('[title="每日复习"]')
 await p.click('.train')
 await wait(p,'.quiz','隔天变式')
 await choose(p,1)
 await p.click('#mastery')
 await wait(p,'[data-unit="1.1"]','已掌握')
 await p.click('[data-id="1.1"]')
 await p.click('#learned')
 await p.click('[data-id="1.4"]')
 await p.click('#learned')
 await p.click('[title="每日复习"]')
 for(let i=0;i<10;i++){
  await p.click('#review')
  await wait(p,'dialog[open] small','1 / 5')
  await p.click('[aria-label="退出练习"]')
 }
})
}
main().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1})
