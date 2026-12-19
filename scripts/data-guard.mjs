#!/usr/bin/env node
// scripts/data-guard.mjs —— 数据保障 CLI（2.250.0）
// 用法：
//   node scripts/data-guard.mjs status [--workspace D:/pi-workspace] [--backup D:/path/backups]
//   node scripts/data-guard.mjs backup [--label 描述] [--passphrase 口令] [--categories projects,tasks]
//   node scripts/data-guard.mjs drill [--snapshot bk_xxx] [--passphrase 口令]
//   node scripts/data-guard.mjs restore --target-workspace DIR --target-sessions DIR --target-agent DIR [--snapshot bk_xxx] [--overwrite]
// 默认：workspace=YUANSHU_WORKSPACE 或 D:\pi-workspace（存在时）；sessions/agent=~/.pi/agent；backup=~/.yuanshu/backups；key=~/.yuanshu/backup.key
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { backupNow, dataGuardStatus, runMigrationDrill, restoreBackup } from '../engine/data-guard.mjs';

const args = process.argv.slice(2);
const cmd = args[0] || 'status';
const flag = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : null; };
const home = os.homedir();
const defaultWs = process.env.YUANSHU_WORKSPACE || (fs.existsSync('D:/pi-workspace') ? 'D:/pi-workspace' : process.cwd());
const sessionsDir = String(flag('sessions') || process.env.YUANSHU_SESSIONS_DIR || path.join(home, '.pi', 'agent', 'sessions'));
const agentDir = String(flag('agent') || process.env.YUANSHU_AGENT_DIR || path.join(home, '.pi', 'agent'));
const backupRoot = String(flag('backup') || process.env.YUANSHU_BACKUP_DIR || path.join(home, '.yuanshu', 'backups'));
const keyFile = String(flag('key-file') || process.env.YUANSHU_BACKUP_KEY_FILE || path.join(home, '.yuanshu', 'backup.key'));
const workspaceRoot = String(flag('workspace') || defaultWs);
const passphrase = typeof flag('passphrase') === 'string' ? flag('passphrase') : undefined;
const print = obj => console.log(JSON.stringify(obj, null, 2));

try {
  if (cmd === 'status') {
    print(dataGuardStatus({ workspaceRoot, sessionsDir, agentDir, backupRoot, keyFile }));
  } else if (cmd === 'backup') {
    const cats = typeof flag('categories') === 'string' ? flag('categories').split(',').map(s => s.trim()).filter(Boolean) : null;
    const r = await backupNow({ workspaceRoot, sessionsDir, agentDir, backupRoot, keyFile, passphrase, label: typeof flag('label') === 'string' ? flag('label') : '', categories: cats });
    print(r);
  } else if (cmd === 'drill') {
    print({ drill: await runMigrationDrill({ backupRoot, keyFile, passphrase, snapshotId: typeof flag('snapshot') === 'string' ? flag('snapshot') : null }) });
  } else if (cmd === 'restore') {
    const tw = flag('target-workspace'), ts = flag('target-sessions'), ta = flag('target-agent');
    if (typeof tw !== 'string' || typeof ts !== 'string' || typeof ta !== 'string') {
      console.error('restore 需要 --target-workspace DIR --target-sessions DIR --target-agent DIR（目标目录须为空，除非 --overwrite）');
      process.exit(2);
    }
    const r = await restoreBackup({
      backupRoot, keyFile, passphrase, snapshotId: typeof flag('snapshot') === 'string' ? flag('snapshot') : null,
      targetWorkspace: tw, targetSessionsDir: ts, targetAgentDir: ta, allowOverwrite: flag('overwrite') === true,
    });
    print(r);
  } else {
    console.error('用法：node scripts/data-guard.mjs status|backup|drill|restore ...');
    process.exit(2);
  }
} catch (e) { console.error(String(e?.message || e)); process.exit(1); }
