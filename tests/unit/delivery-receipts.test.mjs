import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAuditGate, withAuditGate } from '../../engine/tools/audit-gate.mjs';
import { createVerifyCheckExecutor } from '../../engine/tools/verify-check.mjs';
import { checkAuditedRunCompletion, judgeRun, extractEvidence } from '../../engine/delivery-gate.mjs';

function fixture(t, cwd) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-delivery-'));
  t.after(() => fs.rmSync(root, { recursive:true, force:true }));
  const gate = createAuditGate({wsRoot:root, cwd, now:()=>1});
  const ctx = {runId:'r', session:'s'};
  function call(tool, args, ok=true, resultPreview='', scope=ctx) {
    const {id} = gate.before({...scope, tool, args});
    gate.after({...scope, tool, argsHash:id, ok, resultPreview});
  }
  const rows = () => gate.tail(100);
  function expect(green) {
    const delivery = judgeRun({rows:rows(), runId:'r', strictness:'strict'});
    const completion = checkAuditedRunCompletion(rows(),'r');
    assert.equal(delivery.verdict, green ? 'GREEN':'RED', delivery.reasons.join(';'));
    assert.equal(completion.complete,green,completion.message);
    return completion.message || '';
  }
  return {root,gate,call,rows,expect, bash:(command,...args)=>call('bash',{command},...args),
    write:file=>call('write',{path:file}), check:(claims,ok)=>call('verify_check',{claims},ok)};
}

test('长命令按真实目标验收；不扩充敏感预览，不给同名文件放行', t=>{
  const f=fixture(t);
  f.write('src/a.mjs');
  f.write('other/a.mjs');
  f.bash('cd "'+f.root+'" && node --check "src/a.mjs" && echo SYNTAX_OK && python -c "print(\''+'x '.repeat(180)+'hidden-value\')"');
  assert.equal(JSON.stringify(f.rows()).includes('hidden-value'),false);
  assert.deepEqual(judgeRun({rows:f.rows(),runId:'r'}).uncovered,['other/a.mjs']);
  assert.match(f.expect(false), /a\.mjs.*(语法|测试)/);
  f.bash('node --check other/a.mjs');
  f.expect(true);
  f.write('src/a.mjs');
  f.expect(false);
});

test('伪造、掩盖退出码、跨轮和跨会话的检查均无效',t=>{
  const f=fixture(t);
  f.write('a.mjs');
  for (const cmd of ['node --check a.mjs || true','cd . && echo "node --check a.mjs"','node --check a.mjs; echo done','cd other && node --check a.mjs']) {
    f.bash(cmd);
    f.expect(false);
  }
  f.bash('node --check a.mjs',true,'',{runId:'other',session:'s'});
  f.bash('node --check a.mjs',true,'',{runId:'r',session:'other'});
  f.expect(false);
});

test('手工列出的交付文件也要逐一验证，长复合命令不能覆盖其他文件',t=>{
  const f=fixture(t);
  f.bash('cd "'+f.root+'" && node --check a.mjs && echo '+'ok '.repeat(100));
  const other=path.join(f.root,'b.mjs');
  const result=judgeRun({rows:f.rows(),runId:'r',changedFiles:[path.join(f.root,'a.mjs'),other]});
  assert.deepEqual(result.uncovered,[other]);
});

test('检查成功后又改为绝对路径写入，旧证据作废；重新检查可恢复',t=>{
  // 仅审计日志落在临时目录；模拟项目路径不能含 tmp/Temp，否则按草稿排除。
  const project = path.resolve(path.parse(os.tmpdir()).root, 'ys-delivery-project');
  const f=fixture(t,project);
  f.write('a.mjs');
  f.bash('node --check a.mjs');
  f.expect(true);
  f.write(path.join(project,'a.mjs'));
  f.expect(false);
  f.bash('cd . && npm run test');
  f.expect(true);
});

test('复合命令的后半段失败不能只靠语法检查清掉；伪装输出不算验证',t=>{
  const f=fixture(t);
  f.write('a.mjs');
  f.bash('node -e "console.log(\'node --test\')"');
  f.expect(false);
  f.bash('node --check a.mjs && npm run lint',false);
  f.bash('node --check a.mjs');
  f.expect(false);
  f.bash('node --check a.mjs && npm run lint');
  f.expect(true);
});

test('一条成功的长检查也能解除同目标的单独语法错误',t=>{
  const f=fixture(t);
  f.write('a.mjs');
  f.bash('node --check a.mjs',false);
  f.bash('cd . && node --check ./a.mjs && echo SYNTAX_OK && python -c "print(1);print(2)"');
  f.expect(true);
});

test('不认识的命令只能由原样成功重试解除，不能代替验证',t=>{
  const f=fixture(t);
  f.write('a.mjs');
  f.bash('custom-tool --mode a',false);
  f.bash('custom-tool --mode b');
  f.bash('node --check a.mjs');
  f.expect(false);
  f.bash('custom-tool --mode a');
  f.expect(true);
  f.write('b.mjs');
  f.bash('custom-tool --mode a');
  f.expect(false);
});

test('带目录前缀的定向测试只覆盖匹配的模块',t=>{
  const f=fixture(t);
  f.write('src/a.mjs');
  f.write('src/b.mjs');
  f.bash('cd . && node --test tests/a.test.mjs');
  assert.deepEqual(judgeRun({rows:f.rows(),runId:'r'}).uncovered,['src/b.mjs']);
  f.bash('node --test tests/b.test.mjs');
  f.expect(true);
});

test('修正路径写法或重排断言后认同一验证，不让弱证明、不同预期抵消失败',t=>{
  const f=fixture(t);
  f.write('a.mjs');
  f.bash('node --check ./a.mjs',false);
  f.bash('cd . && node --check "a.mjs"');
  f.expect(true);
  const count={kind:'COUNT',target:'a.json',match:'pending',expected:'0'};
  const line={kind:'LINE_EQ',target:'b.json',line:2,expected:'abc'};
  f.check([count,line],false);
  f.check([{kind:'EXISTS',target:'a.json'},{...count,expected:1},{...count,match:'other'},line]);
  assert.match(f.expect(false), /COUNT/);
  f.check([{...count,op:'==',target:path.join(f.root,'a.json'),expected:0}]);
  f.expect(true);
  f.bash('npm run lint',false);
  f.bash('npm test');
  assert.match(f.expect(false),/lint/);
});

test('只读 JSON 探查和脚本重试可恢复，不能抵消其他命令失败',t=>{
  const f=fixture(t);
  const read="python - <<'EOF'\nimport json\nd=json.load(open('a.json',encoding='utf-8'))\n";
  f.bash(read+"print(d.get('items'))\nEOF",false,"AttributeError: 'list' object has no attribute 'get'");
  f.write('a.mjs');
  f.bash('node a.mjs',false,'ESM error');
  f.bash('node a.mjs');
  f.bash('node a.mjs && '+read+"print(d['items'])\nEOF",false,'TypeError: string indices must be integers');
  f.bash('node --check a.mjs');
  f.expect(false);
  f.bash(read+'print(len(d))\nEOF');
  f.bash('node ./a.mjs');
  f.expect(true);
  assert.equal(extractEvidence(f.rows()).failures.length,3);
  f.bash('deploy',false,'permission denied');
  f.expect(false);
});

test('脚本复跑时打印退出码必须真是 0，切目录后的 JSON 结构探查可纠正',t=>{
  const f=fixture(t);
  const head="cd . && python - <<'EOF'\nimport json,os\nd=json.load(open(os.path.expanduser('~/data.json'),encoding='utf-8'))\n";
  f.bash(head+"print(d['items'])\nEOF",false,'TypeError: string indices must be integers');
  f.bash(head+"print(list(d.keys()))\nEOF");
  f.write('a.mjs');
  f.bash('node a.mjs',false,'error');
  f.bash('node --check a.mjs');
  f.bash('node a.mjs; echo "exit=$?"',true,'exit=1');
  f.expect(false);
  f.bash('node a.mjs; echo "exit=$?"',true,'exit=0');
  f.expect(true);
});

test('内容在路径之前时，不能用文件断言代替代码检查或漏掉两处改动',t=>{
  const f=fixture(t);
  for (const file of ['a.mjs','b.mjs']) f.call('write',{content:'long '.repeat(90),path:file});
  f.check([{kind:'EXISTS',target:'a.mjs'},{kind:'EXISTS',target:'b.mjs'}]);
  f.expect(false);
  f.bash('node --check b.mjs');
  f.expect(false);
  f.bash('node --check a.mjs');
  f.expect(true);
});

test('命令取数失败可改用同文件同条件的直接计数；已取得的真实反例不可抵消',async t=>{
  for (const commandOk of [false,true]) {
    const f=fixture(t);
    const file=path.join(f.root,'data.json');
    fs.writeFileSync(file,'[{"status": "done"}]');
    const verify=createVerifyCheckExecutor({cwd:f.root,run:async()=>({ok:commandOk,code:commandOk?0:1,stdout:commandOk?'2':'',stderr:'unavailable'})});
    const call=withAuditGate((name,args)=>verify(args),{gate:f.gate});
    const check=claims=>call('verify_check',{claims},{runId:'r',sessionId:'s'});
    f.write('data.json');
    const command="python -c \"import json,io;p=json.load(io.open('data.json',encoding='utf-8'));print(sum(1 for x in p if x.get('status')=='pending'))\"";
    const wrapped="cd . && "+command.replace('print(sum(1 for x in p',"it=p['items'] if isinstance(p,dict) else p;print(sum(1 for x in it");
    await check([{kind:'CONTAINS',command,target:'x',expected:'0'},{kind:'EXISTS',target:'data.json'},
      {kind:'CONTAINS',command:wrapped,target:'x',expected:'0'}]);
    const count={kind:'COUNT',target:file,match:'"status": "pending"',expected:'0'};
    await check([{...count,match:'"other": "pending"'},{kind:'EXISTS',target:file}]);
    f.expect(false);
    await check([count]);
    f.expect(!commandOk);
  }
});

test('一批里只须重试失败项，不能拿另一个文件的成功替代',async t=>{
  const f=fixture(t);
  const verify=createVerifyCheckExecutor({cwd:f.root});
  const call=withAuditGate((name,args)=>verify(args),{gate:f.gate});
  const check=claims=>call('verify_check',{claims},{runId:'r',sessionId:'s'});
  const a={kind:'EXISTS',target:'a.json'}, b={kind:'EXISTS',target:'b.json'};
  f.write('a.json');
  fs.writeFileSync(path.join(f.root,'b.json'),'[]');
  await check([a,b]);
  await check([b]);
  f.expect(false);
  fs.writeFileSync(path.join(f.root,'a.json'),'[]');
  await check([a]);
  f.expect(true);
});
