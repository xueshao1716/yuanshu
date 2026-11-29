// 「关于你」：按标题切段、改正文、删段、旧 id 拒绝（2026-11-29）
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { splitBlocks, readAboutMe, editAboutBlock } from '../../engine/about-me.mjs'

const REL = '# 关系记忆（对用户的了解）\n说明一行\n\n## 称呼\n- 叫他老薛\n\n## 雷点\n- 别说废话\n- 别瞎猜\n'

test('splitBlocks：拼回去等于原文', () => {
  const { head, blocks } = splitBlocks(REL)
  assert.equal(blocks.length, 2)
  assert.equal(blocks[1].heading, '雷点')
  assert.equal([head, ...blocks.map(b => b.raw)].join('\n'), REL)
})

test('改正文 / 删段 / 文件变了旧 id 拒绝 / 记改动', () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'about-me-'))
  try {
    fs.mkdirSync(path.join(ws, '记忆'), { recursive: true })
    fs.writeFileSync(path.join(ws, '记忆', '关系记忆.md'), REL)
    let rel = readAboutMe(ws).find(s => s.key === 'relation')
    assert.deepEqual(rel.blocks.map(b => b.heading), ['称呼', '雷点'])
    const old = rel.blocks[1].id
    editAboutBlock(ws, old, { body: '- 别说废话' })
    let text = fs.readFileSync(path.join(ws, '记忆', '关系记忆.md'), 'utf8')
    assert.match(text, /## 雷点\n- 别说废话\n/)
    assert.doesNotMatch(text, /别瞎猜/)
    assert.match(text, /^# 关系记忆/)
    assert.throws(() => editAboutBlock(ws, old, { body: 'x' }), /刷新/)
    rel = readAboutMe(ws).find(s => s.key === 'relation')
    editAboutBlock(ws, rel.blocks[0].id, { body: null })
    text = fs.readFileSync(path.join(ws, '记忆', '关系记忆.md'), 'utf8')
    assert.doesNotMatch(text, /称呼/)
    assert.match(text, /雷点/)
    const log = fs.readFileSync(path.join(ws, '记忆', '运行时', '关于你-改动.jsonl'), 'utf8').trim().split('\n')
    assert.equal(log.length, 2)
    assert.equal(JSON.parse(log[1]).action, 'delete')
    assert.throws(() => editAboutBlock(ws, 'nope:0:x', {}), /不认识/)
  } finally { fs.rmSync(ws, { recursive: true, force: true }) }
})

test('CRLF 文件：能切段，改完仍是 CRLF、不混排', () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'about-crlf-'))
  try {
    fs.mkdirSync(path.join(ws, '记忆'), { recursive: true })
    const f = path.join(ws, '记忆', '纠正记忆.md')
    fs.writeFileSync(f, '# 纠正记忆\r\n\r\n### 2026-08-19\r\n别乱删文件\r\n\r\n### 2026-08-22\r\n先问再改\r\n')
    const src = readAboutMe(ws).find(s => s.key === 'correction')
    assert.deepEqual(src.blocks.map(b => b.heading), ['2026-08-19', '2026-08-22'])
    assert.equal(src.blocks[0].body, '别乱删文件')
    editAboutBlock(ws, src.blocks[0].id, { body: '别乱删\n要先备份' })
    const out = fs.readFileSync(f, 'utf8')
    assert.ok(out.includes('### 2026-08-19\r\n别乱删\r\n要先备份\r\n'))
    assert.equal(/[^\r]\n/.test(out), false)
  } finally { fs.rmSync(ws, { recursive: true, force: true }) }
})
