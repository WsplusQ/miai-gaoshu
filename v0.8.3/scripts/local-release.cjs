// 本地免安装目录。源程序、Electron 运行时和数学内容的许可证各自保留。
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const asar=require('@electron/asar')
const dest=path.resolve(process.argv[2]||'release/咪爱高数 0.8.0')
const from='node_modules/electron/dist'
const pkg=require('../package.json')
const stage=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'miai-calculus-stage-'))
const copy=(f,t)=>fs.cpSync(f,t,{recursive:true})
async function main(){
 fs.mkdirSync(dest,{recursive:true})
 for(const f of fs.readdirSync(from)){
  if(f==='resources'||f==='electron.exe')continue
  copy(path.join(from,f),path.join(dest,f))
 }
 const exe=path.join(stage,'math.exe')
 copy(from+'/electron.exe',exe)
 // rcedit 0.2 无法读取带中文的文件参数。仅向它传递相对文件名。
 copy('resources/icon.ico',path.join(stage,'icon.ico'))
 execFileSync(path.resolve('node_modules/electron-winstaller/vendor/rcedit.exe'),['math.exe','--set-icon','icon.ico','--set-version-string','ProductName','咪爱高数','--set-version-string','FileDescription','咪爱高数 · 同济第八版','--set-file-version',pkg.version.replace('-', '.'),'--set-product-version',pkg.version.replace('-', '.')],{cwd:stage})
 copy(exe,path.join(dest,'咪爱高数.exe'))
 const appDir=path.join(stage,'app')
 const res=path.join(dest,'resources')
 fs.mkdirSync(res,{recursive:true})
 copy('out',path.join(appDir,'out'))
 for(const f of ['LICENSE','LICENSES','THIRD-PARTY-NOTICES.md','THIRD-PARTY-CODE-NOTICES.md']){
  copy(f,path.join(res,f));copy(f,path.join(appDir,f))
 }
 for(const f of ['docs/comfyui_workflow.json','docs/comfyui_workflow.md'])if(fs.existsSync(f)) copy(f,path.join(appDir,f))
 copy('node_modules/katex/LICENSE',path.join(res,'KaTeX-LICENSE.txt'))
 copy('out/pet-helper/NOTICE.txt',path.join(res,'dsh-pet-NOTICE.txt'))
 copy('高数版说明.md',path.join(dest,'使用说明.md'))
 fs.writeFileSync(path.join(appDir,'package.json'),JSON.stringify({name:pkg.name,productName:pkg.build.productName,main:pkg.main,version:pkg.version}))
 await asar.createPackage(appDir,path.join(res,'app.asar'))
 console.log('打包完成',dest,fs.statSync(path.join(res,'app.asar')).size)
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 // 只清理本次 mkdtempSync 创建的独立目录。
 fs.rmSync(stage,{recursive:true,force:true,maxRetries:3})
})

