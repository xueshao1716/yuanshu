import { useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import { UsageApi, type SessionUsage } from '../../api'
import { Mic, Phone, Paperclip, FileText, SlidersHorizontal } from 'lucide-react'
import ParamsPanel from '../panels/ParamsPanel'
import { WsApi } from '../../api'
import ModelSelect from '../models-ui/ModelSelect'
import { takeDraft, mergeDraft } from '../xiaoyu/companion-draft.mjs'
import { createVoiceRecorder, microphonePreflight } from '../../lib/voice-recorder.mjs'
import { blobToWavBase64 } from '../../lib/wav.mjs'
import { speech } from '../../lib/speech'
import '../composer-toolbar.css'
import { audioFocus } from '../../realtime/focus.mjs'
import { useCallActive } from '../../realtime/use-call-active'
import { composerToken, removeComposerToken, type ComposerToken } from '../../lib/composer-token.mjs'
import { useComposerMenuHeight } from '../../hooks/useComposerMenuHeight'
import { snapshotFile } from '../../lib/supplement-file'
import type { Attachment } from '../../lib/supplement-outbox'

const SLASH_COMMANDS = [
  { cmd: '/new', desc: '新建会话' },
  { cmd: '/legacy', desc: '切换到旧版界面' },
  { cmd: '/compact', desc: '压缩上下文（省 token）' },
  { cmd: '/stats', desc: '查看统计' },
  { cmd: '/help', desc: '显示所有命令' },
]

export type FileAttachment = Attachment

export interface ExecutionBudget {
  rounds: number
  tools: number
  tokens: number | null
  contextWindow: number | null
  outputBudget: number
  deadlineAt: number
}

interface Props {
  drafts?: Map<string, string>
  streaming: boolean
  executionBudget?: ExecutionBudget
  onStop: () => void
  onSend: (text: string, files: FileAttachment[], onSaved: () => void) => void
  /** 成功只表示原件已写入本机，不代表服务端收到。 */
  onSteer?: (text: string, files: FileAttachment[], target?: string) => Promise<boolean>
  scope?: string
  target?: string
  insertSupplement?: React.MutableRefObject<((text:string)=>void) | null>
  onCommand?: (cmd: string) => void
  onVoice?: (dataB64: string, format: string) => void
  voiceBusy?: boolean
  onOpenCall?: () => void
  onVoiceTextReady?: (fn: (t: string) => void) => void
  /** 当前会话：上传必须带上它，否则文件会被挂到别的会话上（真机 bug：传上去聊天里不显示） */
  sessionId?: string | null
  /**
   * 会话还没就绪时向宿主索要一个真实会话 id（新建+切过去并返回）。
   * 真机复现（2026-09-18）：点「新建对话」后立刻传文件，`currentSessionId` 还没落地（列表刷新
   * 还在路上）→ 上传不带 sessionId → 服务端只能猜 → 卡片落到别的会话 → "传上去了但看不见"。
   */
  ensureSession?: () => Promise<string | null>
  /** 上传成功后通知外层刷新消息列表，让文件卡片立刻出现在对话里；参数是服务端回执 */
  onUploaded?: (r: { attachedTo?: string | null; guessedSession?: boolean }) => void
}

export default function SendBox({ scope, target, insertSupplement, drafts, streaming, executionBudget, onStop, onSend, onSteer, onCommand, onVoice, voiceBusy, onOpenCall, onVoiceTextReady, sessionId, ensureSession, onUploaded }: Props) {
  const callActive = useCallActive()
  const taRef = useRef<HTMLTextAreaElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const draftKey = (scope || '') + ':' + (sessionId || '')
  const [value, updateValue] = useState(() => drafts?.get(draftKey) || '')
  const revision = useRef(0)
  const saving = useRef(false)
  const filesFor = useRef(new WeakMap<FileAttachment,string>())
  const [notice,setNotice] = useState('')
  const setValue = (next:React.SetStateAction<string>) => { revision.current++; updateValue(next) }
  useEffect(()=>{
    if (!insertSupplement) return
    insertSupplement.current = text => {
      if (streaming || value.trim() || files.length) { setNotice('请在任务结束后，用空白输入框接收草稿。'); return }
      setNotice('')
      setValue(text)
      taRef.current?.focus()
    }
    return ()=>{insertSupplement.current=null}
  })
  useEffect(() => {
    if (value) drafts?.set(draftKey, value)
    else drafts?.delete(draftKey)
  }, [value, draftKey, drafts])
  useEffect(() => {
    const receive = () => {
      const text = takeDraft(sessionStorage, sessionId)
      if (text) { setValue(v => mergeDraft(v, text)); taRef.current?.focus() }
    }
    receive()
    window.addEventListener('yuanshu-companion-draft', receive)
    return () => window.removeEventListener('yuanshu-companion-draft', receive)
  }, [sessionId])
  const [files, setFiles] = useState<FileAttachment[]>([])
  // 切会话就把上一条会话的附件清掉（2026-09-19 真机 bug：附件是本地 state，
  // 切换会话没清 → 在新会话里发出的消息会带上旧会话的图片，看着就是"不相干的图跑进来了"）。
  // 注意：只在"两个非空会话之间"切换时清，避免新建会话瞬间（null → 新 id）把刚附加的文件抹掉。
  const prevSid = useRef<string | null | undefined>(sessionId)
  useEffect(() => {
    const prev = prevSid.current
    if (prev && sessionId && prev !== sessionId) setFiles([])
    prevSid.current = sessionId
  }, [sessionId])
  const [uploading, setUploading] = useState(false)
  const [slashQuery, setSlashQuery] = useState<string | null>(null)
  const [slashHi, setSlashHi] = useState(0)
  const [atQuery, setAtQuery] = useState<string | null>(null)
  const [atHi, setAtHi] = useState(0)
  const [atResults, setAtResults] = useState<{ name: string; path: string }[]>([])
  const [atLoading, setAtLoading] = useState(false)
  const [atError, setAtError] = useState('')
  const [atReading, setAtReading] = useState(false)
  const tokenRef = useRef<ComposerToken | null>(null)
  const dismissedSelectionRef = useRef<{ value: string; start: number; end: number } | null>(null)
  const readingRef = useRef(false)
  const [micErr, setMicErr] = useState('')
  const [recording, setRecording] = useState(false)
  const [recSeconds, setRecSeconds] = useState(0)
  const recRef = useRef<ReturnType<typeof createVoiceRecorder> | null>(null)
  const [requestingMic, setRequestingMic] = useState(false)
  const [convertingVoice, setConvertingVoice] = useState(false)
  const voiceCallbackRef = useRef(onVoice)
  voiceCallbackRef.current = onVoice
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    onVoiceTextReady?.((t) => setValue(v => (v ? v + ' ' : '') + t))
  }, [onVoiceTextReady])

  useEffect(() => {
    let mounted = true
    const controller = createVoiceRecorder({
      getUserMedia: options => navigator.mediaDevices.getUserMedia(options), Recorder: window.MediaRecorder,
      onState: state => {
        speech.setRecording(state !== 'idle')
        if (recTimerRef.current) clearInterval(recTimerRef.current)
        recTimerRef.current = null
        if (!mounted) return
        setRequestingMic(state === 'requesting'); setRecording(state === 'recording')
        if (state === 'recording') {
          setRecSeconds(0)
          recTimerRef.current = setInterval(() => setRecSeconds(s => s + 1), 1000)
        }
      },
      onError: message => { if (mounted) setMicErr(message) },
      onData: async blob => {
        if (!mounted) return
        setConvertingVoice(true)
        try {
          const b64 = await blobToWavBase64(blob)
          if (mounted) voiceCallbackRef.current?.(b64, 'wav')
        } catch { if (mounted) setMicErr('录音已结束，但音频转换失败，请重新录音或更新浏览器。') }
        finally { if (mounted) setConvertingVoice(false) }
      },
    })
    recRef.current = controller
    return () => { mounted = false; controller.stop(true); recRef.current = null }
  }, [])

  const startRec = () => {
    if (!onVoice || recording || requestingMic || voiceBusy || convertingVoice || audioFocus.isCallActive()) return
    const policy = (document as any).permissionsPolicy || (document as any).featurePolicy
    const error = microphonePreflight({ secure: window.isSecureContext, allowed: policy?.allowsFeature?.('microphone') !== false,
      media: !!navigator.mediaDevices?.getUserMedia, recorder: !!window.MediaRecorder })
    setMicErr(error)
    if (!error) void recRef.current?.start()
  }
  const stopRec = (cancel = false) => recRef.current?.stop(cancel)
  useEffect(() => { if (recording && recSeconds >= 120) stopRec() }, [recording, recSeconds])

  const slashMatches = slashQuery !== null
    ? SLASH_COMMANDS.filter(c => c.cmd.startsWith(slashQuery.toLowerCase()))
    : []
  const showSlash = slashMatches.length > 0

  // 高亮索引跟随过滤结果重置（08-25：菜单键盘导航）
  useEffect(() => { setSlashHi(0) }, [slashQuery])

  useEffect(() => {
    if (atQuery === null) return
    const kw = atQuery.trim()
    let active = true
    setAtResults([]); setAtLoading(true); setAtError('')
    const t = setTimeout(async () => {
      try {
        const items = kw ? (await WsApi.search(kw)).results || []
          : (await WsApi.tree('')).items.filter(i => i.type === 'file')
        if (active) setAtResults(items.slice(0, 6))
      } catch { if (active) setAtError('文件列表加载失败，请重新输入关键词重试。') }
      finally { if (active) setAtLoading(false) }
    }, kw ? 250 : 0)
    return () => { active = false; clearTimeout(t) }
  }, [atQuery])
  useEffect(() => { setAtHi(0) }, [atQuery, atResults.length])
  const showAt = atQuery !== null
  const menuHeight = useComposerMenuHeight(rootRef, showSlash || showAt)
  useEffect(() => {
    rootRef.current?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [slashHi, atHi, atResults, showSlash, showAt, menuHeight])

  const syncToken = (el: HTMLTextAreaElement) => {
    // React can emit select again on keyup. Escape stays dismissed until the
    // text or caret actually changes, instead of reopening the same token.
    const dismissed = dismissedSelectionRef.current
    if (dismissed?.value === el.value && dismissed.start === el.selectionStart && dismissed.end === el.selectionEnd) return
    dismissedSelectionRef.current = null
    const token = composerToken(el.value, el.selectionStart, el.selectionEnd)
    tokenRef.current = token
    setSlashQuery(token?.kind === 'slash' ? token.query : null)
    setAtQuery(token?.kind === 'at' ? token.query : null)
  }

  const pickSlash = (cmd: string) => {
    const token = tokenRef.current
    setValue(v => removeComposerToken(v, token)); setSlashQuery(null)
    tokenRef.current = null
    onCommand?.(cmd)
  }
  const pickAt = async (r: { path: string }) => {
    if (readingRef.current) return
    const token = tokenRef.current, draft = taRef.current?.value, initial = revision.current
    readingRef.current = true; setAtReading(true); setAtError('')
    try {
      if (!files.some(f => f.path === r.path)) {
        const file = canSteer ? await snapshotFile(r.path) : {path:r.path,content:(await WsApi.read(r.path)).content || ''}
        if (canSteer && target) filesFor.current.set(file,target)
        setFiles(prev => prev.some(f => f.path === r.path) ? prev : [...prev,file])
      }
      // Do not erase text that the user edited while the file was loading.
      if (taRef.current?.value === draft && initial === revision.current) {
        setValue(v => removeComposerToken(v, token)); setAtQuery(null); tokenRef.current = null
        requestAnimationFrame(() => { taRef.current?.focus(); taRef.current?.setSelectionRange(token?.start || 0, token?.start || 0) })
      }
    } catch { setAtError('文件读取失败，请重新选择重试。') }
    finally { readingRef.current = false; setAtReading(false) }
  }

  const canSteer = streaming && !!onSteer
  // 2026-10-19 修「软键盘开着时发送要点两次」：
  // 第一次 tap 先把输入框 blur、键盘收起、视口高度变化，click 落在移动后的位置上被丢弃。
  // 做法：pointerdown 时 preventDefault（保焦点、键盘不收起），并立即发送；随后的 click 去重。
  const touchSentAt = useRef(0)
  const sendOnPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return    // 鼠标走原来的 click
    e.preventDefault()
    touchSentAt.current = Date.now()
    doSend()
  }
  const sendOnClick = () => {
    if (Date.now() - touchSentAt.current < 800) return  // 触摸已经发过了
    doSend()
  }
  // 2026-10-20 修：手机上点发送后输入法键盘不收起。
  // 归因：发送后输入框仍然 focus，软键盘就保持展开。触摸/粗指针路径主动失焦（桌面保留焦点好继续打字）。
  const dismissKeyboardOnTouch = () => {
    try {
      const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches
      const touched = Date.now() - touchSentAt.current < 800
      if (coarse || touched) (document.activeElement as HTMLElement | null)?.blur?.()
    } catch { /* 失焦失败不影响发送 */ }
  }
  const doSend = () => {
    // 2026-11-06：发送瞬间输入区会重渲染（发送键→停止键），手指抬起时的 pointerup
    // 会落到下面的「更多」按钮上 —— 一次点击同时"发送"和"打开更多"。
    // 这里 400ms 内让底部导航不接收点击；完全不改布局。
    try {
      document.documentElement.classList.add('nav-tap-guard')
      setTimeout(() => document.documentElement.classList.remove('nav-tap-guard'), 400)
    } catch {}
    const v = value.trim()
    if (readingRef.current || uploading) { setNotice('附件正在读取，请等读取完成后再发送。'); return }
    if (saving.current) { setNotice('上一条正在本机保存，请稍后再发。'); return }
    if (files.some(f=>filesFor.current.get(f) !== (canSteer ? target : undefined))) {
      setNotice('任务已变化，请移除旧附件并重新选择。')
      return
    }
    setNotice('')
    if (canSteer) {
      if (!v && !files.length) return
      if (v.startsWith('/')) { setNotice('补充要求不能使用斜杠命令。'); return }
      const submitted = revision.current
      saving.current = true
      void onSteer!(v,files,target).then(ok => {
        if (!ok) return
        if (revision.current === submitted) { setValue(''); dismissKeyboardOnTouch() }
        setFiles(prev=>prev.filter(f=>!files.includes(f)))
      }).catch(()=>setNotice('未能保存补充，请稍后重试。')).finally(()=>{saving.current=false})
      return
    }
    if (!v || streaming || readingRef.current) return
    const submitted = revision.current
    onSend(v, files, () => {
      setFiles(prev => prev.filter(f => !files.includes(f)))
      if (submitted !== revision.current) return
      setValue(prev => prev === value ? '' : prev)
      setSlashQuery(null); setAtQuery(null)
      if (drafts?.get(draftKey) === value) drafts.delete(draftKey)
    })
    dismissKeyboardOnTouch()
  }

  const onUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return
    setUploading(true)
    setNotice('')
    try {
      if (canSteer) {
        const file = await snapshotFile(f.name,f)
        if (target) filesFor.current.set(file,target)
        setFiles(prev=>[...prev,file])
        return
      }
      const buf = await f.arrayBuffer()
      let bin = ''; const bytes = new Uint8Array(buf)
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      // 会话 id 必须真实：state 里还没有就问宿主要一个（新建+选中），绝不发空 id 让服务端猜
      let sid = sessionId || null
      if (!sid && ensureSession) { try { sid = await ensureSession() } catch {} }
      const d = await WsApi.upload(f.name, btoa(bin), sid || undefined)
      if (d.path) {
        const rd = await WsApi.read(d.path)
        setFiles(prev => [...prev, { path: d.path!, content: rd.content || '' }])
        // 服务端刚往这个会话追加了一条带 file 的消息 → 让外层立刻刷新，卡片才会出现在对话里
        try { onUploaded?.({ attachedTo: d.attachedTo ?? d.sessionId ?? null, guessedSession: !!d.guessedSession }) } catch {}
      }
    } catch (e:any) { setNotice(canSteer ? e.message : '文件上传或读取失败，请重新选择。') }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = '' }
  }

  return (
    <div ref={rootRef} className="relative">
      {(notice || uploading) && <p className="text-xs text-pi-dim" role="status">{uploading ? '正在读取附件…' : notice}</p>}
      {/* 麦克风错误提示*/}
      {requestingMic && <div role="status" className="text-xs text-pi-dim2">请在浏览器或系统弹窗中允许麦克风。<button type="button" className="touch-hit underline" onClick={() => stopRec(true)}>取消申请</button></div>}
      {convertingVoice && <div role="status" className="text-xs text-pi-dim2">正在处理录音…</div>}
      {micErr && <div className="mb-1.5 px-3 py-1.5 rounded-xl bg-pi-red/12 border border-pi-red/30 text-[12px] text-pi-red" role="alert">⚠ {micErr}</div>}
      {/* 斜杠命令菜单 */}
      {showSlash && (
        <div className="absolute bottom-full left-0 right-0 mb-1 panel !p-1 max-h-56 overflow-y-auto z-20" style={{ maxHeight: menuHeight }} role="listbox" aria-label="斜杠命令">
          {slashMatches.map((c, i) => (
            <div key={c.cmd} role="option" aria-selected={i === slashHi}
              className={`px-3 py-2 rounded-pi-sm cursor-pointer flex items-baseline gap-2 ${i === slashHi ? 'bg-pi-bg3' : 'hover:bg-pi-bg-hover'}`}
              onMouseEnter={() => setSlashHi(i)}
              onMouseDown={e => e.preventDefault()} onClick={() => pickSlash(c.cmd)}>
              <span className="font-mono text-[13px] text-pi-accent">{c.cmd}</span>
              <span className="text-[11px] text-pi-dim2">{c.desc}</span>
            </div>
          ))}
        </div>
      )}
      {/* @ 文件引用菜单 */}
      {showAt && (
        <div className="absolute bottom-full left-0 right-0 mb-1 panel !p-1 max-h-56 overflow-y-auto z-20" style={{ maxHeight: menuHeight }} role="listbox" aria-label="引用工作空间文件">
          {(atError || atReading) && <div role={atError ? 'alert' : 'status'} className="px-3 py-2 text-[12px] text-pi-dim2">{atError || '正在读取文件…'}</div>}
          {atResults.length === 0 ? (
            <div role="status" className="px-3 py-2 text-[12px] text-pi-dim2">{atLoading ? '正在查找文件…' : atError ? '' : atQuery ? '没有匹配文件，请换个关键词。' : '当前目录没有文件，输入关键词搜索子目录…'}</div>
          ) : atResults.map((r, i) => (
            <div key={r.path} role="option" aria-selected={i === atHi}
              className={`px-3 py-2 rounded-pi-sm cursor-pointer ${i === atHi ? 'bg-pi-bg3' : 'hover:bg-pi-bg-hover'}`}
              onMouseEnter={() => setAtHi(i)}
              onMouseDown={e => e.preventDefault()} onClick={() => void pickAt(r)}>
              <div className="text-[13px] text-pi-text">{r.name}</div>
              <div className="text-[11px] text-pi-dim2 font-mono truncate">{r.path}</div>
            </div>
          ))}
        </div>
      )}

      {/* 已引用文件 chips */}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-1 pb-1.5">
          {files.map((f,index) => (
            <span key={f.path+index} className="inline-flex max-w-full break-all items-center gap-1 px-2 py-0.5 rounded-pi-pill bg-pi-accent/12 border border-pi-accent/25 text-[11px] text-pi-text">
              <FileText className="w-3 h-3 flex-shrink-0" /> {f.path.split('/').pop() || f.path}
              <button aria-label={'移除附件 '+f.path} className="touch-hit text-pi-dim2 hover:text-pi-red ml-0.5" onClick={() => setFiles(prev => prev.filter(x => x !== f))}>✕</button>
            </span>
          ))}
        </div>
      )}

      <div className="sendbox-shell relative field-container rounded-2xl transition-[background-color,border-color,box-shadow] duration-300">
        <textarea ref={taRef} rows={2} value={value} disabled={streaming && !canSteer}
          placeholder={canSteer ? '补充要求，按 Enter 发送' : '发消息，/ 命令，@ 引用文件'}
          role="combobox"
          aria-expanded={showSlash || showAt}
          aria-label="消息输入框"
          className="w-full bg-transparent border-none outline-none px-3 pt-2 pb-0.5 text-[13px] text-pi-text resize-none placeholder:text-pi-dim2 disabled:opacity-60"
          onChange={e => { setValue(e.target.value); syncToken(e.currentTarget) }}
          onSelect={e => syncToken(e.currentTarget)}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              if (showSlash) { pickSlash(slashMatches[slashHi] ? slashMatches[slashHi].cmd : slashMatches[0].cmd); return }
              if (showAt) { if (atResults.length) void pickAt(atResults[atHi] || atResults[0]); return }
              doSend()
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              // 菜单打开时 ↑↓ 导航高亮项（08-25 评审 P1：菜单不再是纯鼠标组件）
              if (showSlash) {
                e.preventDefault()
                setSlashHi(h => Math.max(0, Math.min(h + (e.key === 'ArrowDown' ? 1 : -1), slashMatches.length - 1)))
              } else if (showAt && atResults.length) {
                e.preventDefault()
                setAtHi(h => Math.max(0, Math.min(h + (e.key === 'ArrowDown' ? 1 : -1), atResults.length - 1)))
              }
            } else if (e.key === 'Escape') {
              dismissedSelectionRef.current = { value: e.currentTarget.value, start: e.currentTarget.selectionStart, end: e.currentTarget.selectionEnd }
              tokenRef.current = null; setSlashQuery(null); setAtQuery(null)
            }
          }} />

        <UsageChip sessionId={sessionId || ''} busy={streaming} budget={streaming ? executionBudget : undefined} />
        {/* 底部操作栏：模型选择 + 工具按钮 */}
        <div className="composer-toolbar">
          {/* 模型选择器（嵌入输入框） */}
          <ModelSelect compact />

          <div className="composer-actions">

          <input ref={fileInputRef} type="file" className="hidden" onChange={onUploadFile} />

          {/* 模型参数（temperature/top_p，会话级） */}
          <ParamsPanel />

          {/* 语音输入 */}
          {onVoice && !streaming && (
            recording ? (
              <span className="inline-flex items-center gap-1">
              <button type="button" onClick={() => stopRec()}
                className="touch-hit h-7 px-2.5 rounded-pi-md bg-red-500/90 text-white text-[11px] font-medium flex items-center gap-1.5 hover:bg-red-500 transition-colors"
                title="停止录音并转写" aria-label="停止录音并转写">
                <span className="rec-wave"><i /><i /><i /><i /><i /></span> {Math.floor(recSeconds / 60)}:{String(recSeconds % 60).padStart(2, '0')}
              </button>
              <button type="button" className="btn-tool-sm touch-hit" aria-label="取消录音" onClick={() => stopRec(true)}>取消</button>
              </span>
            ) : voiceBusy ? (
              <button className="btn-tool-sm" disabled title="语音识别中…">
                <span className="inline-block w-3 h-3 border-[1.5px] border-pi-accent border-t-transparent rounded-full animate-spin" /> 识别中
              </button>
            ) : (
              <button onClick={startRec} disabled={requestingMic || convertingVoice || callActive} className="btn-tool-sm touch-hit" title="语音输入（最长两分钟）" aria-label="语音输入">
                <Mic className="w-4 h-4" strokeWidth={1.8} />
              </button>
            )
          )}

          {/* 附件 */}
          <button className="btn-tool-sm touch-hit" title="附加文件" aria-label="附加文件" onClick={() => fileInputRef.current?.click()} disabled={(streaming && !canSteer) || uploading}>
            {uploading ? <span className="w-4 h-4 rounded-full border-[1.5px] border-pi-accent border-t-transparent animate-spin inline-block" /> : <Paperclip className="w-4 h-4" strokeWidth={1.8} />}
          </button>

          {/* 发送 / 停止 */}
          {onOpenCall && <button type="button" data-voice-entry className="btn-tool-sm composer-call touch-hit" aria-label="语音通话" title="语音通话" onClick={onOpenCall}
            disabled={recording || requestingMic || convertingVoice || voiceBusy || streaming}><Phone className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" /></button>}
          </div>
          <div className="composer-submit">
          {streaming ? (
            <>
            {canSteer && (value.trim() || files.length > 0) && (
              <button onMouseDown={e => e.preventDefault()}
                onPointerDown={sendOnPointerDown} onClick={sendOnClick} title="插话 (Enter)" aria-label="发送插话"
                className="press btn-send h-7 w-7 rounded-full text-white flex items-center justify-center touch-hit">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="12 19 12 5"/><polyline points="5 12 12 5 19 12"/></svg>
              </button>
            )}
            <button onClick={onStop}
              className="h-7 w-7 rounded-full bg-red-500/90 text-white flex items-center justify-center hover:bg-red-500 transition-colors touch-hit"
              title="停止" aria-label="停止生成">
              <span className="w-2.5 h-2.5 bg-white rounded-[2px]" />
            </button>
            </>
          ) : (
            <button onMouseDown={e => e.preventDefault()}
              onPointerDown={sendOnPointerDown} onClick={sendOnClick} title="发送 (Enter)" aria-label="发送消息"
              className="press btn-send h-7 w-7 rounded-full text-white flex items-center justify-center disabled:opacity-40 touch-hit"
              disabled={!value.trim() && files.length === 0}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="12 19 12 5"/><polyline points="5 12 12 5 19 12"/></svg>
            </button>
          )}
          </div>
        </div>
      </div>
    </div>
  )
}

/** 用量状态条（2026-10-24）：tok/s、缓存命中率、上下文占用，数据来自 provider 真实 usage */
function UsageChip({ sessionId, busy, budget }: { sessionId: string; busy?: boolean; budget?: ExecutionBudget }) {
  const [now, setNow] = useState(Date.now)
  const deadline = budget?.deadlineAt
  useEffect(() => {
    if (!deadline) return
    setNow(Date.now())
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [deadline])
  // 2026-11-11：轮询只在"执行中"开（4s），空闲不轮询 —— 原来固定 20s 一次，
  // 手机端既费电、又让"20 秒"这个数字混进状态排查里（它从来不管执行状态）。
  const { data, mutate } = useSWR<SessionUsage>(
    sessionId ? ['usage', sessionId] : null,
    () => UsageApi.session(sessionId),
    { refreshInterval: busy ? 4000 : 0, revalidateOnFocus: true, shouldRetryOnError: false },
  )
  // 一轮结束时补最后一次（空闲态不再轮询，否则会把"刚跑完"的用量漏掉）
  const prevBusy = useRef(!!busy)
  useEffect(() => {
    if (prevBusy.current && !busy) void mutate()
    prevBusy.current = !!busy
  }, [busy, mutate])
  if (budget) {
    const minutes = Math.max(0, Math.ceil((budget.deadlineAt - now) / 60_000))
    const usage = budget.tokens === null ? '用量未知' : `${budget.tokens.toLocaleString()} tok`
    const limit = budget.contextWindow === null ? '模型窗口未知' : `模型窗口 ${budget.contextWindow.toLocaleString()} tok`
    return <span className="usage-chip" title={`本次模型回合和工具结果计数；累计用量以模型返回为准。单次输出上限 ${budget.outputBudget.toLocaleString()} tok · ${limit}`}>
      {`${budget.rounds} 轮 · ${budget.tools} 工具 · ${usage} · ${minutes ? `余约 ${minutes} 分钟` : '预算到限'}`}
    </span>
  }
  if (!sessionId || !data || !data.measured) return null
  const parts: string[] = []
  if (typeof data.lastTps === 'number' && data.lastTps > 0) {
    // 2026-10-25：优先显示**最近一轮**的速度。原来只显示全会话中位数，它几乎不动，
    // 用户盯着同一个数字（12）会以为卡住/坏了。中位数仍在 data.tps 里（供调试/其它视图）。
    parts.push(`${data.lastTps} tok/s`)
  } else if (typeof data.tps === 'number' && data.tps > 0) {
    parts.push(data.tpsKind === 'single' ? `${data.tps} tok/s（单轮）` : `${data.tps} tok/s`)
  } else if (typeof data.firstMs === 'number' && data.firstMs > 0) {
    // 生成窗口太短（几十毫秒）时 tok/s 是假数（事件循环攒批，能算出几百），
    // 这时用户真正等的是首字延迟，就显示它。
    parts.push(`首字 ${(data.firstMs / 1000).toFixed(1)}s`)
  }
  if (typeof data.cacheHitRate === 'number') parts.push(`缓存 ${(data.cacheHitRate * 100).toFixed(1)}%`)
  if (typeof data.contextPct === 'number') parts.push(`上下文 ${data.contextPct}%`)
  if (!parts.length) return null
  return (
    <span className="usage-chip" title="本会话真实用量：tok/s = 输出 token ÷（总耗时 − 首字），多轮取中位、单轮标注；生成窗口不足 0.5s 时不报 tok/s 改报首字延迟；缓存命中率 = 缓存读 / 输入侧；上下文 = 最近一轮总 token / 模型窗口">
      {parts.join(' · ')}
    </span>
  )
}
