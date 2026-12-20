import WechatPanel from '../panels/WechatPanel'
import McpPanel from '../panels/McpPanel'
import { Link2 } from 'lucide-react'

// 连接（消息平台 + 外部应用/MCP）从插件市场里拆出来，单独成「能力 → 连接」。
// 扫码/开始收发、保存并连接 MCP 都热生效，不需要重启整个元枢服务。
export default function ConnectionsPanel() {
  return (
    <div className="space-y-6" data-slot="connections">
      <section aria-labelledby="connections-title" className="panel !p-4">
        <h2 id="connections-title" className="flex items-center gap-2 text-[15px] font-semibold text-pi-text">
          <Link2 className="h-4 w-4 text-pi-accent" aria-hidden="true" />连接
        </h2>
        <p className="mt-1 text-[12px] leading-6 text-pi-dim">
          把消息平台和外部应用接到小语。扫码后开始收发、保存并连接 MCP 后立即生效，<strong className="font-medium text-pi-text">不用重启整个服务</strong>；改插件/技能包请去「插件市场」。
        </p>
      </section>
      <section aria-label="消息平台">
        <WechatPanel />
        <p className="text-[11px] text-pi-dim2">消息平台在这里单独启停；重连、暂停收发不会重启元枢主服务。</p>
      </section>
      <section aria-labelledby="connections-apps-title" className="panel !p-4">
        <h2 id="connections-apps-title" className="mb-1 text-[15px] font-semibold text-pi-text">应用连接</h2>
        <p className="mb-3 text-[12px] text-pi-dim">外部应用和工具服务通过 MCP 接入：新加的 server 保存后立即连接，断开/重连即时生效，不用重启。</p>
        <McpPanel />
      </section>
      <p className="text-[11px] text-pi-dim2">邮件、推送等其余接入仍在 <a href="#/system" className="text-pi-accent underline underline-offset-2">系统 → 接入模式</a>。</p>
    </div>
  )
}
