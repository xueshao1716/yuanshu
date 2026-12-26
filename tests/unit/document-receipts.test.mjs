import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createUnifiedToolExecutor } from '../../engine/tools/unified-tools.mjs';
import { createAuditGate, withAuditGate } from '../../engine/tools/audit-gate.mjs';
import { checkAuditedRunCompletion, judgeRun } from '../../engine/delivery-gate.mjs';
import { createVerifyCheckExecutor } from '../../engine/tools/verify-check.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'ys-receipts-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const gate = createAuditGate({wsRoot:root});
  const cwd = () => root;
  const execute = withAuditGate(createUnifiedToolExecutor({cwd, safePath:p=>path.resolve(root,p),
    extraExecutors:{verify_check:createVerifyCheckExecutor({cwd})}}),{gate});
  const runId = 'r';
  return { call: (tool,args) => execute(tool,args,{runId}), rows:()=>gate.tail(80),
    complete:()=>checkAuditedRunCompletion(gate.tail(80),runId).complete,
    verdict:()=>judgeRun({rows:gate.tail(80),runId,strictness:'strict'}).verdict };
}
test('文档在锁内写入、追加、编辑，回读证据可独立交付',async t=>{
  const f=fixture(t);
  for (const [tool,args] of [['write',{content:'甲'}],['write',{content:'乙',append:true}],['edit',{oldText:'甲乙',newText:'丙'}]]) {
    const r=await f.call(tool,{path:'报告.md',...args});
    assert.equal(r.isError,false,r.text);
    assert.equal(f.complete(),true);
    assert.equal(f.verdict(),'GREEN');
  }
  assert.equal(f.rows().filter(r=>r.readback===true).length,3);
});
test('文档回读不覆盖代码，空文档也不能交付',async t=>{
  const f=fixture(t);
  await f.call('write',{path:'a.js',content:'invalid code!'});
  await f.call('write',{path:'b.txt',content:'正常'});
  assert.equal(f.complete(),false);
  assert.equal(f.verdict(),'RED');
  const empty=fixture(t);
  await empty.call('write',{path:'empty.md',content:'  '});
  assert.equal(empty.complete(),false);
});
test('核对其他文件不算验证，修改后必须重新检查',async t=>{
  const f=fixture(t);
  await f.call('write',{path:'a.csv',content:'x,1'});
  await f.call('write',{path:'b.txt',content:'正常'});
  const check = target=>f.call('verify_check',{claims:[{kind:'SIZE_GT',target,expected:'0'}]});
  assert.equal((await check('b.txt')).isError,false);
  assert.equal(f.complete(),false);
  await check('a.csv');
  assert.equal(f.complete(),true);
  assert.equal(f.verdict(),'GREEN');
  await f.call('write',{path:'a.csv',content:'x,2'});
  assert.equal(f.complete(),false);
  assert.equal(f.verdict(),'RED');
});
test('只核对代码文件的存在或大小不等于通过代码检查', async t => {
  const f = fixture(t);
  await f.call('write',{path:'broken.js',content:'invalid code!'});
  await f.call('verify_check',{claims:[{kind:'SIZE_GT',target:'broken.js',expected:'0'}]});
  assert.equal(f.complete(),false);
  assert.equal(f.verdict(),'RED');
});
test('同一毫秒内按审计顺序核对路径，断言重试成功可以恢复', () => {
  const rows = [];
  const push = (tool, args, ok) => {
    const base = {tool,at:1,runId:'x',argsHash:tool};
    rows.push({...base,phase:'before',argsPreview:JSON.stringify(args)}, {...base,phase:'after',ok});
  };
  push('write',{path:'目录\\a.csv'},true);
  const args = {claims:[{kind:'EXISTS',target:'目录/a.csv'}]};
  push('verify_check',args,false);
  push('verify_check',args,true);
  assert.equal(checkAuditedRunCompletion(rows,'x').complete,true);
  assert.equal(judgeRun({rows,runId:'x'}).verdict,'GREEN');
});
test('多条断言超出预览后仍只认可核对过的路径', async t => {
  const f=fixture(t);
  await f.call('write',{path:'last.csv',content:'a,1'});
  await f.call('write',{path:'one.txt',content:'x'.repeat(300)});
  const r=await f.call('verify_check',{claims:[{kind:'CONTAINS',target:'one.txt',expected:'x'.repeat(260)},{kind:'EXISTS',target:'last.csv'}]});
  assert.equal(r.isError,false,r.text);
  assert.equal(f.complete(),true);
  assert.equal(f.verdict(),'GREEN');
});
