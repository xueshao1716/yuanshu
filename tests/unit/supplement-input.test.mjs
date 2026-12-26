import test from 'node:test'
import assert from 'node:assert/strict'
import { buildConstraint, supplementInput, referenceDigest } from '../../engine/supplement-input.mjs'
import { baseline,sourceVersion } from '../../engine/client-contract.mjs'
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
test('只认可受信目录和已有 Android 验收项，不把混合指令、真机、版本变更当作授权',()=>{
  const contract={version:sourceVersion(),baseline,clients:['android','linux','win-shell','win-full']}
  const match = (text,root='E:/build',c=contract)=>buildConstraint(c,root,text)
  assert.ok(match('安装包放 E 盘'))
  assert.ok(match('保留安卓手机控制和客户端更新'))
  assert.ok(!match('保留安卓手机控制和客户端更新','E:/build',{...contract,clients:['linux']}))
  assert.ok(!match('安装包放 E 盘','D:/out'))
  for (const s of ['安装包放 E 盘，发布','安装包放 E 盘，改签名','新增真机操作','只打手机端','换版本']) assert.ok(!match(s))
})
test('图像按模型能力整条处理；文件引用校验内容和工作区',t=>{
  const root=mkdtempSync(join(tmpdir(),'reference-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const image={path:'a.png',image:'data:image/png;base64,iVBORw0KGgo=',content:''}
  const row={id:'a',message:'see',files:[image]}
  assert.throws(()=>supplementInput(row),/图片/)
  assert.equal(supplementInput(row,{vision:true}).content[1].image_url.url,image.image)
  assert.throws(()=>referenceDigest(root,'../x.pdf'))
  const path='foo.pdf'
  writeFileSync(join(root,path),'test')
  row.files=[{path,digest:referenceDigest(root,path),content:''}]
  assert.match(supplementInput(row,{root}).content,/sha256/)
  writeFileSync(join(root,path),'changed')
  assert.throws(()=>supplementInput(row,{root}),/变化/)
})
