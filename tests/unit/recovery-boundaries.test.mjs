import test from 'node:test';
import assert from 'node:assert/strict';
import { withModelFailover } from '../../engine/model/failover.mjs';
import { COMPUTER_TOOL_SCHEMA } from '../../engine/computer-use/tools.mjs';
import { CUA_RUN_CODE_DESCRIPTION } from '../../engine/computer-use/cua-code.mjs';
import { upsertMemoryFact } from '../../engine/memory/facts.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const options = { initial: {provider:'a',id:'a'}, guardChat:true, pickNext:()=>({provider:'b',id:'b'}) };
test('后台调用返回而非抛出 402 也换通道', async () => {
  const r = await withModelFailover({...options, call: m => m.id === 'a' ? {error:'HTTP 402'} : {text:'ok'}});
  assert.equal(r.result.text,'ok');
  assert.equal(r.attempts,2);
});
test('调用工具后通道抛错不重跑，取消后也不重跑', async () => {
  for (const stop of [true,false]) {
    const c = new AbortController();
    let calls = 0;
    await assert.rejects(withModelFailover({...options, signal:c.signal, call: (m, start) => {
      calls++;
      if (stop) c.abort(); else start?.();
      throw new Error('HTTP 402');
    }}), /402/);
    assert.equal(calls,1);
  }
});
test('返回部分正文后不从头执行', async () => {
  const r = await withModelFailover({...options, call: () => ({error:'HTTP 402',text:'partial'})});
  assert.equal(r.attempts,1);
});
test('两种桌面工具都提示优先直接执行并禁止借桌面打开终端', () => {
  for (const desc of [COMPUTER_TOOL_SCHEMA.function.description,CUA_RUN_CODE_DESCRIPTION]) {
    assert.match(desc,/bash.*pwsh/);
    assert.match(desc,/不要.*终端/);
  }
});
test('现行事实精确匹配章节、保留字面量并去除同主题重复旧条', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'ys-fact-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const file = path.join(root,'记忆.md');
  fs.writeFileSync(file,'## 旧模型\r\n- **默认**：保留\r\n## 模型\r\n- **默认**：旧值\r\n- **默认**：重复\r\n## 其他\r\n- **默认**：别动\r\n');
  assert.ok(upsertMemoryFact(root,{section:'模型',topic:'默认',text:'新值 $&'}).ok);
  assert.equal(fs.readFileSync(file,'utf8').replaceAll('\r',''),'## 旧模型\n- **默认**：保留\n## 模型\n- **默认**：新值 $&\n## 其他\n- **默认**：别动\n');
});
