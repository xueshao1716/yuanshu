import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('computer tool is wired to both engines and local approval',()=>{
  const server=read('server.mjs');
  for(const snippet of ['COMPUTER_TOOL_SCHEMA,','computer_use: (args, ctx) => computerTool(computerUse, args, ctx)','...createComputerRoutes(']) assert.ok(server.includes(snippet),snippet);
  // 2026-11-20 放权：单步确认允许手机/远程批准
  assert.ok(!server.includes("pending?.toolName === 'computer-use' && !isLocalMaintenanceApproval"));
  for(const snippet of ['PHONE_TOOL_SCHEMA,','phone: (args, ctx) => phoneTool(phoneHub','...createPhoneRoutes(','initPhoneTool(']) assert.ok(server.includes(snippet),snippet);
  assert.ok(server.includes('initComputerTool((Type, sessionId) => createPiComputerTool(Type, () => computerUse, sessionId))'));
  assert.equal(server.split('initSessionManager({').length-1,1,'never reset session dependencies when adding a tool');
  assert.ok(read('engine/session/manager.mjs').includes('customTools.push(computerToolFactory('));
  assert.ok(read('engine/session/manager.mjs').includes('() => sm.getSessionId()'));
  assert.ok(read('engine/unified-chat.mjs').includes('defaultExecutor: (name, args, ctx) => _executeUnifiedTool(name, args, ctx)'));
});
test('system UI exposes scoped grant, clear support boundary and stop',()=>{
  const panel=read('frontend/src/components/panels/ComputerUsePanel.tsx');
  for(const word of ['立即停止','免逐步确认','操作会话','屏幕文字','/api/computer/stop','/api/computer/grant','观察哪个窗口在 observe 时决定'])assert.ok(panel.includes(word),word);
  // 2026-12-15：授权不再绑定/切换窗口——面板不拉窗口列表、不提供目标窗口下拉和切换按钮。
  for(const gone of ['目标窗口','切换目标窗口','/api/computer/target','/api/computer/windows'])assert.ok(!panel.includes(gone),`panel should not contain ${gone}`);
  // 2026-10-14：电脑控制是限时授权，归授权中心「桌面操作」；任务页、系统页都不放
  assert.ok(read('frontend/src/pages/Grants.tsx').includes("area === 'desktop' && <ComputerUsePanel />"));
  assert.ok(!read('frontend/src/pages/Tasks.tsx').includes('ComputerUsePanel'));
  assert.ok(!read('frontend/src/pages/System.tsx').includes('<ComputerUsePanel />'));
  assert.ok(panel.includes('selectSession(active.sessionId)'));
  assert.ok(panel.includes("location.hash = '#/chat'"));
  assert.ok(panel.includes('电脑操作（一次授权）'));
  assert.ok(panel.includes('同一窗口') && panel.includes('连续导航'));
  assert.ok(panel.includes('只确认这一步操作'));
});
test('聊天内授权卡：ChatArea 处理 computer-grant 并区分文案；开授权仍只许本机批准',()=>{
  const chat=read('frontend/src/components/chat/ChatArea.tsx');
  assert.ok(chat.includes("computer-site") && chat.includes('确认本次操作'));
  assert.ok(read('server.mjs').includes("pending?.toolName === 'computer-site' && !isLocalMaintenanceApproval(req)"));
  assert.ok(read('engine/agent-pending.mjs').includes("['computer-site', ['网站访问', true]]"));
  for(const word of ["'computer-grant'","'gene-governance'",'允许操作电脑','允许 30 分钟','不允许','ConfirmApi.answer','会话级桌面授权'])assert.ok(chat.includes(word),word);
  // 弹卡走现有 confirm 通道，批准/拒绝回传仍走 /api/agent/confirm
  assert.ok(chat.includes('setConfirm(data)'));
  const server=read('server.mjs');
  assert.ok(server.includes("pending?.toolName === 'computer-grant' && !isLocalMaintenanceApproval(req)"),'computer-grant 批准须本机');
  assert.ok(read('engine/agent-pending.mjs').includes("['computer-grant', ['电脑操作授权', true]]"));
  // 单步 computer-use 仍允许远程批准（2026-11-20 放权不回退）
  assert.ok(!server.includes("pending?.toolName === 'computer-use' && !isLocalMaintenanceApproval"));
});
