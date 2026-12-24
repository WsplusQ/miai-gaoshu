// 用单独的临时目录验证打包后的客户端。两次启动共用同一份测试档。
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
  const executablePath = label==='学习与练习' && process.argv[3] ? path.resolve(process.argv[3]) : exe
  const app = await _electron.launch({ executablePath, args: ['--user-data-dir='+profile, '--disable-gpu'], timeout: 25000 })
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
async function main() {
  await run('学习与练习', async p => {
    await text(p, 'h1', '1.1')
    for (let i=0; i<3; i++) await p.click('#walkstep')
    assert.equal(await p.locator('.step').count(),3)
    await p.click('#star')
    await p.click('#learned')
    await text(p,'#rice',/2 碗/)
    await p.click('#checkin')
    await text(p,'#rice',/4 碗/)
    await p.click('#practice')
    const first='[data-q="glm-v1-c01-func-domain-m"]'
    await p.click(first)
    await p.click('[data-opt="0"]')
    await p.click('#submit')
    await text(p,'#result','错题本')
    await p.click('#next')
    await text(p,'#wrong','1')
    await p.click('#wrong')
    await p.click(first)
    await p.click('[data-opt="2"]')
    await p.click('#submit')
    await text(p,'#result','已订正')
    await p.click('#next')
    await text(p,'#wrong','0')
    await p.click('[data-id="1.2"]')
    await p.click('#practice')
    await p.locator('[data-q]').first().click()
    await p.fill('#numeric','5/0')
    await p.click('#submit')
    await text(p,'dialog .bad','不计错')
    assert.equal(await p.locator('#result').count(),0)
    await p.fill('#numeric','0/5')
    await p.click('#submit')
    await text(p,'#result','答对')
    await p.click('#next')
    await p.click('[data-q="glm-v1-c01-limit-concept-t8"]')
    await p.click('#reveal')
    await p.click('#failed')
    await p.click('#next')
    await text(p,'#wrong','1')
    await p.selectOption('select[aria-label="老师讲到哪一节"]','4.3')
    await p.click('[title="每日复习"]')
    await p.click('#review')
    for (let i=0; i<5; i++) {
      await text(p,'dialog[open] small',String(i+1)+' / 5')
      if (await p.locator('#reveal').count()) {
        await p.click('#reveal')
        await p.click('#passed')
      } else {
        await p.locator('[data-opt]').first().click()
        await p.click('#submit')
      }
      await p.click('#next')
    }
    await p.getByText(process.argv[3]?'收下':'留着自选',{exact:true}).first().waitFor()
    await p.screenshot({path:path.join(tmp,'复习完成.png')})
    await p.keyboard.press('Escape')
  })
  await run('重新打开', async p => {
    await text(p,'h1','1.2')
    assert.equal(await p.inputValue('select[aria-label="老师讲到哪一节"]'),'4.3')
    await p.click('[data-id="1.1"]')
    await text(p,'#star','已收藏')
    await text(p,'#learned','已学完')
    await text(p,'#wrong',/[1-9]/)
    await p.screenshot({path:path.join(tmp,'续学.png')})
  })
}
main().catch(e => {console.error(e);process.exitCode=1})

