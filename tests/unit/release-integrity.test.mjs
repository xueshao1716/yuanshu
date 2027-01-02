import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installerFiles } from '../../engine/install-update.mjs';
import { assertBundle, assertAcceptance, releaseSuites } from '../../scripts/release-integrity.mjs';

test('安卓更新检测、下载、手机能力、正式渠道核验逐文件放行', () => {
  for (const [suite, minimum] of Object.entries({
    'app-release': 2, 'app-update-download': 2, 'app-update-notice': 7, 'app-channel': 7,
    'mobile-continuity': 13, 'auto-update': 7, 'release-integrity': 10,
  })) assert.ok(releaseSuites[suite + '.test.mjs'] >= minimum, suite);
});

test('多模型绘图的选路、队列、工具循环、消息流及完整回执不能在发布时被跳过', () => {
  for (const [suite, minimum] of Object.entries({
    'banana-routing': 12, 'image-routing': 19, 'image-batches': 11, 'yuanshu-loop': 14,
    'multi-image-turn': 16, 'chat-stream-stop': 5,
  })) assert.ok(releaseSuites[suite + '.test.mjs'] >= minimum, suite);
});

test('Banana 发布检查拒绝空报告、部分通过和跳过', async () => {
  const { assertBananaReport } = await import('../../scripts/release-integrity.mjs');
  const ok = '# tests 12\n# pass 12\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n';
  for (const bad of ['', ok.replaceAll('12','6'), ok.replace('pass 12','pass 11'), ok.replace('skipped 0','skipped 1')])
    assert.throws(() => assertBananaReport(bad), /Banana/);
  assertBananaReport(ok);
});

const files = {
  'server.mjs': "import './engine/a.mjs';",
  'engine/a.mjs': "export { x } from './b.mjs';",
  'engine/b.mjs': 'export const x=1;',
  'frontend/dist/index.html': '<script src="./assets/index-ab.js"></script>',
  'frontend/dist/assets/index-ab.js': 'const v="3.18.1";import("./lazy.js")',
  'frontend/dist/assets/lazy.js': 'export default 1',
};
const check = (overrides = {}) => {
  const tree = { ...files, ...overrides };
  assertBundle(Object.keys(tree).filter(f => tree[f] != null), f => tree[f], '3.18.1');
};
test('APK 验收脚本检查常驻服务、主动退出和闹钟，而非只验版本', () => {
  const src = fs.readFileSync(new URL('../../scripts/verify-android-apk.ps1', import.meta.url), 'utf8');
  for (const marker of ['SET_ALARM','alarm_set','timer_set','explicitlyStopped','FOREGROUND_SERVICE_SPECIAL_USE'])
    assert.ok(src.includes(marker), marker);
});
test('安装清单检查静态、动态相对导入和前端懒加载资源', () => {
  check();
  assert.throws(() => check({'engine/b.mjs': null}), /engine\/b.mjs/);
  assert.throws(() => check({'engine/a.mjs': "import('./local.mjs')"}), /local.mjs/);
  assert.throws(() => check({'frontend/dist/assets/lazy.js': null}), /lazy.js/);
  assert.throws(() => check({'frontend/dist/assets/index-ab.js': null}), /index-ab.js/);
  assert.throws(() => check({'frontend/dist/assets/index-ab.js': 'const v="3.18.10"'}), /3.18.1/);
});
test('客户端也要逐项核对前端入口依赖，不能遗漏懒加载文件', () => {
  const mirrored = new Set();
  assertBundle(Object.keys(files), f => files[f], '3.18.1', mirrored);
  assert.ok(mirrored.has('frontend/dist/assets/lazy.js'));
  assert.ok(!mirrored.has('server.mjs'));
});
test('两端安装程序只使用已入库资源，禁止从开发机额外捞取 dist', () => {
  const list = installerFiles(args => args.length ? ['frontend/dist/private.js'] : ['server.mjs'], process.cwd());
  assert.ok(!list.includes('frontend/dist/private.js'));
  for (const name of ['build','build-linux']) {
    const src = fs.readFileSync(new URL('../../installer/'+name+'.mjs', import.meta.url), 'utf8');
    assert.ok(src.includes('checkRelease(REPO)') && src.includes('assertBundle(manifest'), name);
  }
});
test('正式分发要求同提交同包真机回执，拒绝换包复用', () => {
  const build = {version:'3.18.1', commit:'a'.repeat(40), sha256:'b'.repeat(64)};
  const receipt = {...build, device:'Android 15', lockScreen:true, reconnect:true, logout:true, revoke:true, upgrade:true};
  assertAcceptance(receipt, build);
  for (const bad of [{}, {...receipt,revoke:false}, {...receipt,sha256:'c'.repeat(64)}, {...receipt,commit:'d'.repeat(40)}])
    assert.throws(() => assertAcceptance(bad, build), /真机/);
});
test('启动器和守护程序只能引用本目录对应的程序', () => {
  for (const name of ['launch-server','watchdog-server']) {
    for (const ext of ['vbs','ps1']) {
      const src = fs.readFileSync(new URL('../../scripts/'+name+'.'+ext, import.meta.url), 'utf8');
      assert.doesNotMatch(src, /[A-Z]:[\\/]pi-web/i);
      assert.ok(src.includes(ext === 'vbs' ? 'WScript.ScriptFullName' : '$PSScriptRoot'));
    }
  }
});
test('离线安装包必须重建同版本桌面壳，最终打包复核提交和哈希', () => {
  const src = fs.readFileSync(new URL('../../installer/build.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes("step === 'desktop'"));
  assert.ok(src.includes('desktopStamp.commit !== release.commit'));
  assert.ok(src.includes('desktopStamp.sha256 !=='));
  assert.ok(src.includes('_${VERSION}_x64-setup.exe'));
  assert.ok(!src.includes('if (fs.existsSync(out)) fs.rmSync(out)'));
});
