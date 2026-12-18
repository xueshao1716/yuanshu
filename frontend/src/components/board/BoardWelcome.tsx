import { ArrowRight, Plus, Sparkles, ListTodo, Users } from 'lucide-react'
import type { Session } from '../../types'
import { displayName } from '../../lib/session-sidebar.mjs'

// 微信桥会话名是「微信·<掩码id>」，原样显示就是一串 id；这里沿用侧栏的短名，再标上来源。
function sessionTitle(session: Session) {
  const name = String(session.name || '').trim()
  if (/^微信[·・]/.test(name)) return '微信 · ' + displayName({ ...session, group: 'wechat' })
  return name || '未命名会话'
}

export default function BoardWelcome({ session, loaded, error, isNewAccount = false, onContinue, onNew }: {
  session: Session | null; loaded: boolean; error?: unknown
  isNewAccount?: boolean
  onContinue: () => void; onNew: () => void
}) {
  return <section className="board-welcome" aria-labelledby="board-welcome-title">
    <span className="board-label">{isNewAccount ? '开始使用' : '最近会话'}</span>
    <h2 id="board-welcome-title">{isNewAccount ? '从一件事开始' : session ? sessionTitle(session) : error ? '会话暂不可用' : loaded ? '还没有会话' : '正在读取会话…'}</h2>
    {error && <p role="alert" className="board-notice">{session ? '会话更新失败，显示上次读取的记录。' : '读取失败，仍可新建对话。'}</p>}
    {!isNewAccount && session?.preview && <p className="board-preview">{session.preview}</p>}
    <div className="board-actions">
      {session && <button className="board-primary" type="button" onClick={onContinue}>继续会话<ArrowRight size={17} aria-hidden="true" /></button>}
      <button className={session ? 'board-secondary' : 'board-primary'} type="button" onClick={onNew}><Plus size={17} aria-hidden="true" />{isNewAccount ? '开始对话' : '新建对话'}</button>
    </div>
  </section>
}

export function BoardShortcuts({ onTeam, isNewAccount = false }: { onTeam: () => void; isNewAccount?: boolean }) {
  return <nav className="board-shortcuts" data-slot="board-next" aria-label="工作台快捷入口">
    {!isNewAccount && <h3>快捷入口</h3>}
    <a href="#/workshop"><Sparkles aria-hidden="true" />去创作<ArrowRight aria-hidden="true" /></a>
    {!isNewAccount && <>
      <a href="#/tasks"><ListTodo aria-hidden="true" />去任务<ArrowRight aria-hidden="true" /></a>
      <button type="button" onClick={onTeam}><Users aria-hidden="true" />天团协作<ArrowRight aria-hidden="true" /></button>
    </>}
  </nav>
}
