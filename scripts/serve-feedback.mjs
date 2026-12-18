import path from 'node:path'
import { createIntakeServer, forwardIntake } from '../engine/feedback-intake.mjs'
import { defaultWorkspace, workspaceFromEnv } from '../engine/workspace-default.mjs'

const root=path.resolve(process.env.YUANSHU_CWD || workspaceFromEnv() || defaultWorkspace())
const port=Number(process.env.YUANSHU_INTAKE_PORT || 8798)
const target=process.env.YUANSHU_INTAKE_FORWARD_URL?.trim()
const server=createIntakeServer(root)
server.listen(port,'127.0.0.1',()=>{
  console.log('元枢反馈接收端已启动，监听本机端口',port)
  if (target) void forward()
})

// 仅独立远程部署配置转交地址。单批完成后再安排下次，避免重叠。
async function forward(delay=30000) {
  try {
    await forwardIntake(root,target)
    delay=30000
  } catch {
    console.warn('工作台暂未确认，保留工单，稍后重试')
    delay=Math.min(delay*2,900000)
  }
  setTimeout(()=>void forward(delay),delay).unref()
}
