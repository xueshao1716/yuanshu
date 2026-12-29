export function safeText(value, limit=600, preserveWhitespace=false) {
  return String(value ?? '').slice(0,32000)
    .replace(/```[\s\S]*?(?:```|$)|`[^\n`]+`/g,'[已隐藏]')
    .replace(/(?:^|\s)(?:[$>]\s+|(?:cmd(?:\.exe)?|powershell|pwsh|bash|sh|curl|git|npm|node|python3?|rm|sudo|wget|ssh|ffmpeg|adb)\s+)[^\n]*/gim,' [命令已隐藏]')
    .replace(/(?:https?:\/\/|[a-z]:[\\/]|\\\\|\/(?:api\/|[\w.-]+\/))\S*/gi,'[地址已隐藏]')
    .replace(/(?:authorization|bearer|cookie|password|passwd|token|secret|api[_-]?key|密码|令牌|密钥)["'\s:=：]+[^\n]*/gi,'[凭据已隐藏]')
    .replace(/\b(?:sk-|ghp_|github_pat_|eyJ)[\w.-]{8,}/g,'[凭据已隐藏]')
    .replace(preserveWhitespace ? /[ \t]+/g : /\s+/g,' ').trim().slice(0,limit)
}

// Render known facts only. Never include the request, response or tool arguments.
export function failureCause(output) {
  const text=String(output??'').slice(0,2048)
  const model=text.match(/模型\s+([\w.-]{1,90})[）)]/)?.[1]
    || text.match(/调用记录：(?:[\w.-]+\/)?([\w.-]{1,90}) failed/)?.[1]
  const code=text.match(/(?:→\s*|HTTP\s*[:：]?\s*|^)([45]\d\d)\b/i)?.[1]
  const reasons={400:'请求参数不符合要求',401:'身份验证失败',403:'没有访问权限',404:'未找到请求的资源',429:'请求受限，请稍后重试'}
  const reason=code ? 'HTTP '+code+'，'+(reasons[code] || (code.startsWith('5')?'服务端异常':'请求失败'))
    : text.includes('账号目录没有该型号')?'当前账号目录没有该型号'
    : /超时|timed? ?out/i.test(text)?'请求超时':''
  return reason ? [safeText(model,90),reason].filter(Boolean).join('：') : ''
}
