import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaultPolicy} from '../../engine/cultivation/policy.mjs';

const moduleUrl = new URL('../../engine/cultivation/designs.mjs', import.meta.url);
const design = () => ({name: 'Fixture character', rationale: 'Compare two learning methods',
  goals: ['Check a synthetic example'], curriculum: ['Read then test'],
  temporaryExpression: 'Calm or curious as appropriate', observation: 'Record counterexamples',
  recovery: 'Pause on repeated failures', appearance: {description: 'Synthetic portrait', asset: null},
  clothing: {description: 'Synthetic jacket', asset: null}, voice: {description: 'Synthetic voice', asset: null},
  permissions: {model: 'fixture-model', tools: [], dataScopes: [], remote: false, costUpperBoundCents: 0},
  protectedProposalRefs: []});
const policy = () => ({...defaultPolicy(), enabled: true, expiresAt: new Date(Date.now() + 86400000).toISOString(),
  dailyRequests: 1, models: ['fixture-model']});
async function module() {
  assert.ok(fs.existsSync(moduleUrl), 'design validation must be implemented');
  return import(moduleUrl);
}
test('design is a strict detached draft, with required appearance, clothing and voice', async () => {
  const {validateDesign} = await module(), d = design();
  const valid = validateDesign(d); valid.goals[0] = 'changed';
  assert.notEqual(d.goals[0], valid.goals[0]);
  for (const field of ['author', 'approvedBy', 'baseline'])
    assert.throws(() => validateDesign({...d, [field]: 'forged'}), /invalid_design/);
  for (const field of ['rationale', 'observation', 'recovery', 'appearance', 'clothing', 'voice']) {
    const bad = design(); delete bad[field];
    assert.throws(() => validateDesign(bad), /invalid_design/);
  }
  assert.throws(() => validateDesign({...d, goals: []}), /invalid_design/);
  assert.throws(() => validateDesign({...d, permissions: {...d.permissions, arbitraryCode: true}}), /invalid_design/);
});
test('drafts can survive disabled policy; adoption revalidates permissions and protected references', async () => {
  const {validateDesign, assertAdoptable} = await module(), d = design();
  assert.deepEqual(validateDesign(d), d);
  assert.throws(() => assertAdoptable(d, defaultPolicy()), /policy_disabled/);
  const active = policy(), expiry = Date.parse(active.expiresAt);
  assert.equal(assertAdoptable(d, active, {now: expiry - 1}), true);
  assert.throws(() => assertAdoptable(d, active, {now: expiry}), /policy_expired/);
  assert.throws(() => assertAdoptable({...d, permissions: {...d.permissions, tools: ['custom_tool']}}, policy()), /request_denied/);
  assert.throws(() => assertAdoptable({...d, protectedProposalRefs: ['proposal-fixture']}, policy()), /protected_proposal_pending/);
});
test('cultivation designs never smuggle computer, password or credential permissions', async () => {
  const {validateDesign} = await module();
  // 2026-11-05：2026-11-02 Owner 决定放开执行类工具（bash/文件读写/电脑操作），
  // 永久禁的只有凭据类。原断言把 terminal/电脑操作 也算违规，属契约过期。
  for (const tool of ['password_manager', 'credential_store', 'secret_store', 'api_key_store', '读取密码', '密钥库']) {
    const d = design(); d.permissions.tools = [tool];
    assert.throws(() => validateDesign(d), error => {
      assert.equal(error.message, 'cultivation_invalid_design');
      assert.equal(error.field, 'design.permissions.tools');
      assert.match(error.expected, /电脑|密码|凭据/);
      return true;
    });
  }
});
test('asset adoption requires trusted validation scoped to agent, kind, ID and version', async () => {
  const {assertAdoptable, validateDesign} = await module(), d = design();
  d.appearance.asset = {id: 'fixture-asset', version: 2};
  assert.deepEqual(validateDesign(d), d);
  assert.throws(() => assertAdoptable(d, policy()), /asset_unverified/);
  const seen = [];
  assert.equal(assertAdoptable(d, policy(), {agentId: 'fixture-agent', verifyAsset: binding => {
    seen.push(binding); return true;
  }}), true);
  assert.deepEqual(seen, [{agentId: 'fixture-agent', kind: 'appearance', id: 'fixture-asset', version: 2}]);
  assert.throws(() => assertAdoptable(d, policy(), {verifyAsset: async () => true}), /asset_unverified/);
  d.appearance.asset.version = 'latest';
  assert.throws(() => validateDesign(d), /invalid_design/);
});

test('revisions cannot expand the adopted permission envelope', async () => {
  const {assertNoExpansion} = await module(), d = design();
  assert.doesNotThrow(() => assertNoExpansion(d, d));
  assert.throws(() => assertNoExpansion({...d, permissions: {...d.permissions, tools: ['custom_tool']}}, d), /permission_expansion/);
});

test('invalid design reports a safe field path and expected format without echoing input', async () => {
  const {validateDesign} = await module();
  const cases = [
    [d => {d.curriculum = [{stage: 1, title: 'private-input', content: 'Learn', pass_criterion: 'Test'}];}, 'design.curriculum[0]'],
    [d => {d.goals = [];}, 'design.goals'],
    [d => {delete d.observation;}, 'design.observation'],
    [d => {d.voice.asset = {id: 'private-input', version: 0};}, 'design.voice.asset.version'],
    [d => {d.permissions.remote = 'private-input';}, 'design.permissions.remote'],
    [d => {d.permissions.tools = ['shell', 'shell'];}, 'design.permissions.tools'],
    [d => {d['private-input'] = 'private-input';}, 'design'],
  ];
  for (const [mutate, field] of cases) {
    const d = design(); mutate(d);
    assert.throws(() => validateDesign(d), error => {
      assert.equal(error.message, 'cultivation_invalid_design');
      assert.equal(error.field, field);
      assert.equal(typeof error.expected, 'string');
      assert.ok(error.expected.length > 0);
      assert.ok(!JSON.stringify(error).includes('private-input'));
      return true;
    });
  }
});
