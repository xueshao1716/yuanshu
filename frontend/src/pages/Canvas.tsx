import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  PenLine as PromptIcon, Sliders, Image as ImageIcon, Download, Upload, Trash2,
  ZoomIn, ZoomOut, Maximize, Crosshair, Loader2, Link2, Unlink, Wand2,
  Type, Undo2, Redo2, ScanSearch, ClipboardList, Telescope, Video, Music,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import CanvasNodeCard from '../components/cards/CanvasNodeCard'
import CommissionPanel from '../components/panels/CommissionPanel'
import ResearchPanel from '../components/panels/ResearchPanel'
import type { CanvasNode, CanvasEdge, CanvasView, Model } from '../types'
import { MediaApi, getToken, getApiBase } from '../api'
import { active, imageId, submitImage, useCanvasHistory, useImages } from '../lib/image-batches'
import { deliveryScope } from '../lib/message-outbox'
import { applyCanvasImage, canvasBatchMatches, missingCanvasBatches } from '../lib/canvas-nodes.mjs'
import { useApp } from '../store'
import { useMediaModel } from '../hooks/useMediaModel'
import {
  CANVAS_LIMITS, NODE_KINDS, createNode, addEdge, removeEdge, incoming,
  resolvePrompt, resolveConfig, resolveRefs, imageReady, imageRequest, nodeSizeFor,
  RenderGuard, selectRenderable, clampZoom, screenToWorld, worldToScreen, zoomAt,
  nextPosition, serializeCanvas, parseCanvas, shouldApplyRemote, mediaRequest,
} from '../lib/canvas-nodes.mjs'

const STORAGE_KEY = 'pi-canvas-doc-v1'
const GRID = 32

type Doc = { nodes: CanvasNode[]; edges: CanvasEdge[]; view: CanvasView }
const imageVersion=(n:CanvasNode,d:Doc)=>deliveryScope(n.id,JSON.stringify([n.url,mediaRequest(n,d.nodes,d.edges).body]))

const EMPTY: Doc = { nodes: [], edges: [], view: { x: 0, y: 0, z: 1 } }

function loadDoc(): Doc {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const r = parseCanvas(raw)
    return r.ok && r.doc ? (r.doc as Doc) : EMPTY
  } catch { return EMPTY }
}

export default function Canvas({ models: modelsProp, bare }: { models?: Model[]; bare?: boolean } = {}) {
  const { models: appModels } = useApp()
  const models = modelsProp ?? appModels
  const { choices: imageModels, modelKey } = useMediaModel(models, 'image')
  // 视频节点要能自己选视频模型（配置节点只列图片模型，选不到 agnes-video-*）
  const { choices: videoModels } = useMediaModel(models, 'video')
  const [doc, setDoc] = useState<Doc>(loadDoc)
  const {feed,warning} = useImages()
  const historyBatches=useCanvasHistory(feed,feed && !warning
    ? missingCanvasBatches(doc.nodes,feed.workspace,feed.batches) : [])
  const drawing=(n:CanvasNode)=>feed?.batches.find(b=>canvasBatchMatches(n,b) && active(b))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [gen, setGen] = useState<{ id: string; startedAt: number } | null>(null)
  const [toast, setToast] = useState('')
  const [renderSet, setRenderSet] = useState<Set<string> | null>(null)
  const [linkFrom, setLinkFrom] = useState<string | null>(null)
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null)

  const stageRef = useRef<HTMLDivElement>(null)
  // 与服务端同步画布：定时回写 + 「这次改动来自服务端，别再回写」的跳过标记
  const syncRef = useRef<{ timer: number | null; skip: boolean }>({ timer: null, skip: false })
  // 已知的服务端 revision：用来判断轮询拿到的是不是新版本
  const revRef = useRef(0)
  const guardRef = useRef(new RenderGuard(CANVAS_LIMITS.render))
  const dragRef = useRef<{ mode: 'pan' | 'node'; id?: string; sx: number; sy: number; wx: number; wy: number } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const genRef = useRef(gen)
  genRef.current = gen

  const { nodes, edges, view } = doc
  // 巡检要用"最新"的文档（生成完成后 patch 还没落进闭包），用 ref 拿当前值
  const docRef = useRef(doc)
  docRef.current = doc
  const say = useCallback((t: string) => { setToast(t); window.setTimeout(() => setToast(''), 2600) }, [])

  // 持久化：本地立即存，服务端防抖同步（模型通过 canvas 工具改的就是这份）
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, serializeCanvas(doc)) } catch { /* 隐私模式/超额，静默 */ }
    const s = syncRef.current
    if (s.skip) { s.skip = false; return }
    if (s.timer) window.clearTimeout(s.timer)
    s.timer = window.setTimeout(() => {
      void fetch(`${getApiBase()}/api/canvas`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: serializeCanvas(doc),
      }).then(async (r) => {
        // 记住服务端 revision，避免轮询把自己的回写当成"她改的"
        if (r.ok) { const j = await r.json().catch(() => null); if (j?.doc?.revision) revRef.current = j.doc.revision }
      }).catch(() => { /* 离线就用本地，不打扰 */ })
      s.timer = null
    }, 700)
  }, [doc])

  // 首屏：服务端文档优先（她可能刚在对话里把链路搭好了）。服务端为空时不覆盖本地。
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(`${getApiBase()}/api/canvas`, { headers: { Authorization: `Bearer ${getToken()}` } })
        if (!res.ok) return
        const data = await res.json()
        const raw = data?.doc
        if (!raw || cancelled || !Array.isArray(raw.nodes) || raw.nodes.length === 0) return
        const parsed = parseCanvas(JSON.stringify({ nodes: raw.nodes, edges: raw.edges, view: raw.view }))
        if (!parsed.ok || !parsed.doc) return
        revRef.current = Number(raw.revision) || 0
        syncRef.current.skip = true
        setDoc(parsed.doc as Doc)
        say('已载入服务端画布（可能包含她刚搭的链路）')
      } catch { /* 保持本地文档 */ }
    })()
    return () => { cancelled = true }
  }, [say])

  // 她改画布后自动同步：轮询服务端 revision，变了就盖上（不打断拖拽/未发出的保存）
  useEffect(() => {
    let stop = false
    const tick = async () => {
      if (stop) return
      try {
        const res = await fetch(`${getApiBase()}/api/canvas`, { headers: { Authorization: `Bearer ${getToken()}` } })
        if (res.ok) {
          const data = await res.json()
          const raw = data?.doc
          if (raw && shouldApplyRemote(revRef.current, raw.revision, {
            pendingSave: !!syncRef.current.timer,
            dragging: !!dragRef.current,
          })) {
            const parsed = parseCanvas(JSON.stringify({ nodes: raw.nodes, edges: raw.edges, view: raw.view }))
            if (parsed.ok && parsed.doc) {
              revRef.current = Number(raw.revision) || 0
              syncRef.current.skip = true
              setDoc(parsed.doc as Doc)
              say('画布已更新（她刚改过），已同步')
            }
          } else if (raw && !revRef.current) {
            revRef.current = Number(raw.revision) || 0
          }
        }
      } catch { /* 网络抖动就跳过这一轮 */ }
    }
    const timer = window.setInterval(tick, 3000)
    return () => { stop = true; window.clearInterval(timer) }
  }, [say])

  // 渲染守卫：只对「视口内可见」的候选做 LRU，超出上限的降级为占位卡片
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const run = () => {
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const v = doc.view
      const visible = nodes.filter(n => {
        const a = worldToScreen({ x: n.x, y: n.y }, v)
        const b = worldToScreen({ x: n.x + n.w, y: n.y + n.h }, v)
        return b.x > -80 && a.x < rect.width + 80 && b.y > -80 && a.y < rect.height + 80
      }).map(n => n.id)
      const { render } = selectRenderable(visible, guardRef.current)
      setRenderSet(new Set(render))
    }
    run()
    const ro = new ResizeObserver(run)
    ro.observe(el)
    return () => ro.disconnect()
  }, [nodes, doc.view])

  // ── 指针交互：平移 / 拖节点 / 拉连线 ──
  const stagePoint = (e: { clientX: number; clientY: number }) => {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return { sx: 0, sy: 0 }
    return { sx: e.clientX - rect.left, sy: e.clientY - rect.top }
  }

  const onStagePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return
    const { sx, sy } = stagePoint(e)
    // 落在节点上：交给卡片自己的回调（卡片对 pointerdown 做了 stopPropagation）
    if ((e.target as HTMLElement).closest('[data-node-id]')) return
    if (linkFrom) { setLinkFrom(null); setPointer(null); return }
    setSelectedId(null)
    dragRef.current = { mode: 'pan', sx, sy, wx: view.x, wy: view.y }
    stageRef.current?.setPointerCapture(e.pointerId)
  }

  const onHeaderPointerDown = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.stopPropagation()
    setSelectedId(id)
    const n = nodes.find(x => x.id === id)
    if (!n) return
    const { sx, sy } = stagePoint(e)
    const w = screenToWorld({ x: sx, y: sy }, view)
    dragRef.current = { mode: 'node', id, sx, sy, wx: w.x - n.x, wy: w.y - n.y }
    stageRef.current?.setPointerCapture(e.pointerId)
  }

  const onStartLink = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.stopPropagation()
    setSelectedId(id)
    setLinkFrom(id)
    const { sx, sy } = stagePoint(e)
    setPointer(screenToWorld({ x: sx, y: sy }, view))
    stageRef.current?.setPointerCapture(e.pointerId)
  }

  const onStagePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    const { sx, sy } = stagePoint(e)
    if (linkFrom) setPointer(screenToWorld({ x: sx, y: sy }, view))
    if (!d) return
    if (d.mode === 'pan') {
      setDoc(cur => ({ ...cur, view: { ...cur.view, x: d.wx + (sx - d.sx), y: d.wy + (sy - d.sy) } }))
      return
    }
    const w = screenToWorld({ x: sx, y: sy }, view)
    setDoc(cur => ({
      ...cur,
      nodes: cur.nodes.map(n => n.id === d.id
        ? { ...n, x: Math.round(w.x - d.wx), y: Math.round(w.y - d.wy) }
        : n),
    }))
  }

  const onStagePointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current
    dragRef.current = null
    if (stageRef.current?.hasPointerCapture?.(e.pointerId)) {
      stageRef.current.releasePointerCapture(e.pointerId)
    }
    if (!d && !linkFrom) return
    // 松手在哪个节点上 → 落地连线。
    // 注意：setPointerCapture 之后 e.target 会永远是 stage，命中测试必须用 elementFromPoint。
    if (linkFrom) {
      const host = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-node-id]') as HTMLElement | null
      const toId = host?.dataset.nodeId
      if (toId && toId !== linkFrom) {
        setDoc(cur => {
          const from = cur.nodes.find(n => n.id === linkFrom)
          const to = cur.nodes.find(n => n.id === toId)
          if (!from || !to) return cur
          const r = addEdge(cur.edges, from, to)
          if (!r.ok) { say(r.reason); return cur }
          return { ...cur, edges: r.edges }
        })
      }
      setLinkFrom(null)
      setPointer(null)
    }
  }

  // 滚轮缩放（原生绑定，React 的 onWheel 是被动监听，preventDefault 会告警）
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12
      setDoc(cur => ({ ...cur, view: zoomAt({ x: e.clientX - rect.left, y: e.clientY - rect.top }, cur.view, factor) }))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  // ── 文档操作 ──
  const patchNode = useCallback((id: string, patch: Partial<CanvasNode>) => {
    setDoc(cur => ({ ...cur, nodes: cur.nodes.map(n => (n.id === id ? { ...n, ...patch } : n)) }))
  }, [])

  const addNode = (kind: CanvasNode['kind']) => {
    const wasEmpty = docRef.current.nodes.length === 0
    setDoc(cur => {
      const template = kind === 'image' ? 'panorama' : 'plain'
      const size = nodeSizeFor(kind, template)
      const pos = nextPosition(cur.nodes, kind, size)
      const n = createNode(kind, {
        ...pos, ...size, template,
        title: NODE_KINDS[kind].label,
        text: kind === 'image' ? '' : '',
      })
      setSelectedId(n.id)
      return { ...cur, nodes: [...cur.nodes, n] }
    })
  }

  const delNode = (id: string) => {
    setDoc(cur => ({
      ...cur,
      nodes: cur.nodes.filter(n => n.id !== id),
      edges: cur.edges.filter(e => e.from !== id && e.to !== id),
    }))
    setSelectedId(s => (s === id ? null : s))
  }

  const unlink = (fromId: string, toId: string) => {
    setDoc(cur => {
      const edge = cur.edges.find(e => e.from === fromId && e.to === toId)
      if (!edge) return cur
      return { ...cur, edges: removeEdge(cur.edges, edge.id) }
    })
  }

  const zoomBy = (factor: number) => {
    const el = stageRef.current
    const rect = el?.getBoundingClientRect()
    const center = { x: (rect?.width ?? 800) / 2, y: (rect?.height ?? 600) / 2 }
    setDoc(cur => ({ ...cur, view: zoomAt(center, cur.view, factor) }))
  }

  // 适配视图（2026-10-19）：把画布上所有节点装进可视区。
  // 之前"复位视图"只是回到 (0,0,100%)，节点加在右边就会跑到屏幕外——用户看不到生成按钮。
  const fitToNodes = useCallback(() => {
    setDoc(cur => {
      if (!cur.nodes.length) return { ...cur, view: { x: 0, y: 0, z: 1 } }
      const el = stageRef.current
      const w = el?.clientWidth || 900
      const h = el?.clientHeight || 600
      const minX = Math.min(...cur.nodes.map(n => n.x))
      const minY = Math.min(...cur.nodes.map(n => n.y))
      const maxX = Math.max(...cur.nodes.map(n => n.x + n.w))
      const maxY = Math.max(...cur.nodes.map(n => n.y + n.h))
      const pad = 48
      const z = Math.min(1.1, Math.max(0.35, Math.min((w - pad * 2) / Math.max(1, maxX - minX), (h - pad * 2) / Math.max(1, maxY - minY))))
      return { ...cur, view: { x: (w - (maxX - minX) * z) / 2 - minX * z, y: (h - (maxY - minY) * z) / 2 - minY * z, z } }
    })
  }, [])

  const resetView = () => setDoc(cur => ({ ...cur, view: { x: 0, y: 0, z: 1 } }))

  // 空画布第一次出现节点时自动适配视图（2026-10-19 反馈"看不到生成按钮，跑出屏幕了"）：
  // 节点被放在视口外，用户会以为按钮不存在。这里只在该临界点触发一次，不干扰手动缩放。
  const prevNodeCount = useRef(0)
  useEffect(() => {
    if (prevNodeCount.current === 0 && nodes.length > 0) window.setTimeout(() => fitToNodes(), 40)
    prevNodeCount.current = nodes.length
  }, [nodes.length, fitToNodes])

  // 版本角标（2026-10-19）：用来判断"页面到底加载的是哪一版"，避免再出现"改了没生效"的来回
  const [buildVersion, setBuildVersion] = useState('')
  useEffect(() => {
    void fetch(`${getApiBase()}/api/system/info`, { headers: { Authorization: `Bearer ${getToken()}` } })
      .then(r => r.json()).then(j => setBuildVersion(String(j?.version || ''))).catch(() => {})
  }, [])

  // ── 画布巡检（2026-10-19）：拿规范核当前画布，尺寸读真实文件头 ──
  const [auditState, setAuditState] = useState<{ ok: boolean; issues: { level: string; code: string; message: string; nodeId?: string }[] } | null>(null)
  const [showCommissions, setShowCommissions] = useState(false)
  const [showResearch, setShowResearch] = useState(false)
  const runAudit = useCallback(async () => {
    try {
      const res = await fetch(`${getApiBase()}/api/canvas/audit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ doc: JSON.parse(serializeCanvas(docRef.current)) }),
      })
      const j = await res.json()
      const issues = Array.isArray(j?.issues) ? j.issues : []
      setAuditState({ ok: !!j?.ok, issues })
      const errors = issues.filter((i: { level: string }) => i.level === 'error').length
      say(errors ? `巡检发现 ${errors} 个问题` : issues.length ? `巡检有 ${issues.length} 条提醒` : '巡检通过')
    } catch { say('巡检失败，稍后再试') }
  }, [say])

  // ── 一键搭链（2026-10-19）：画布对很多人是"不会用"，那就别让他拖节点 ──
  // 空画布上给两个现成结构，点一下就有节点 + 连线，直接按生成。
  const applyTemplate = useCallback((mode: 'poster' | 'directions' | 'video') => {
    const m = imageModels[0] as { provider?: string; id?: string } | undefined
    const provider = m?.provider || ''
    const modelId = m?.id || ''
    const vm = videoModels[0] as { provider?: string; id?: string } | undefined
    const base = '极简海报：一颗悬空的白色陶瓷球，纯黑背景，一条极细白线延伸到画幅边缘，真实摄影质感'
    const dirs = ['居中留白：主体居中、四周大量负空间，柔和顶部冷光', '对角切分：主体偏置，一条对角分割线制造张力', '特写质感：主体占画面大半，浅景深，突出材质']
    setDoc(() => {
      const head = createNode('prompt', {
        x: 60, y: 140,
        title: mode === 'video' ? '视频提示词' : '提示词',
        text: mode === 'video' ? '白色陶瓷球在黑色空间中缓慢自转，细线轻微摆动，镜头缓慢推近，真实摄影质感' : base,
      })
      const nodes = [head]
      const count = mode === 'directions' ? 3 : 1
      for (let i = 0; i < count; i++) {
        nodes.push(createNode(mode === 'video' ? 'video' : 'image', {
          x: 460, y: 60 + i * 300,
          title: mode === 'directions' ? dirs[i].split('：')[0] : mode === 'video' ? '产品短片' : '海报',
          template: 'plain',
          text: mode === 'directions' ? dirs[i] : '',
          provider: mode === 'video' ? (vm?.provider || '') : provider,
          modelId: mode === 'video' ? (vm?.id || '') : modelId,
        }))
      }
      let edges: typeof EMPTY.edges = []
      for (const n of nodes.slice(1)) {
        const r = addEdge(edges, head, n)
        if (r.ok) edges = r.edges
      }
      setSelectedId(nodes[1]?.id || head.id)
      return { nodes, edges, view: { x: 0, y: 0, z: 1 } }
    })
    window.setTimeout(() => fitToNodes(), 40)
    say(mode === 'directions' ? '已搭好 3 个方向：点每个节点上的生成' : mode === 'video' ? '已搭好视频链：点「生成视频」' : '已搭好：点「生成图片」即可')
  }, [imageModels, videoModels, say])

  const clearDoc = () => {
    if (!nodes.length) return
    if (!window.confirm(`清空画布？将删除 ${nodes.length} 个节点，此操作不可撤销。`)) return
    guardRef.current = new RenderGuard(CANVAS_LIMITS.render)
    setSelectedId(null)
    setDoc(EMPTY)
    say('画布已清空')
  }

  const exportDoc = () => {
    const blob = new Blob([serializeCanvas(doc)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `canvas-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    say('已导出画布 JSON')
  }

  const importDoc = async (file: File) => {
    const r = parseCanvas(await file.text())
    if (!r.ok || !r.doc) { say(`导入失败：${r.errors.join('；') || '文件里没有节点'}`); return }
    guardRef.current = new RenderGuard(CANVAS_LIMITS.render)
    setDoc(r.doc as Doc)
    setSelectedId(null)
    say(r.errors.length ? `已导入，跳过 ${r.errors.length} 处无效内容` : '导入完成')
  }

  useEffect(()=>{
    if(!feed || warning || !nodes.some(n=>n.imageTicket)) return
    const finished=[...feed.batches,...historyBatches].filter(b=>!active(b)
      && nodes.some(n=>canvasBatchMatches(n,b)))
    if(!finished.length) return
    setDoc(current=>finished.reduce((d,b)=>applyCanvasImage(d,b,imageVersion),current))
    if(finished.some(b=>b.items[0].url)) window.setTimeout(()=>void runAudit(),400)
  },[feed,warning,nodes,runAudit,historyBatches])

  // 图片优先后台；仅工作台明确关闭时使用原同步接口。
  const generate = async (id: string) => {
    if (genRef.current) { say('已有生成任务在进行，等它完成'); return }
    const node = nodes.find(n => n.id === id)
    if (!node) return
    const ready = imageReady(node, nodes, edges)
    if (!ready.ok) { patchNode(id, { error: ready.reason }); say(ready.reason); return }
    const req = mediaRequest(node, nodes, edges)
    if(req.kind==='image') {
      if(!feed || warning || !feed.initiate) { say(warning || '工作台尚未连接或无出图权限'); return }
      if(drawing(node)) { say('这张图正在绘制'); return }
      if(node.imageTicket && !window.confirm('上一张图的结果还未确认，重新生成可能重复计费。继续吗？')) return
      if(feed.enabled) {
        const requestId=imageId()
        const imageTicket=feed.workspace+':'+requestId
        setGen({id,startedAt:Date.now()})
        patchNode(id,{imageTicket,status:'running',error:''})
        try {
          const batch=await submitImage(feed,{source:'canvas',position:imageVersion(node,doc),...req.body},requestId)
          setDoc(d=>({...d,nodes:d.nodes.map(n=>n.imageTicket===imageTicket
            ? {...n,imageTicket:feed.workspace+':'+batch.id} : n)}))
        } catch(e:any) {
          setDoc(d=>({...d,nodes:d.nodes.map(n=>n.imageTicket===imageTicket
            ? {...n,status:'error',error:e.message,imageTicket:e.status?undefined:imageTicket} : n)}))
        } finally { setGen(null) }
        return
      }
    }
    setGen({ id, startedAt: Date.now() })
    patchNode(id, { status: 'running', error: '', imageTicket:undefined })
    try {
      if (req.kind === 'video') {
        let r = await MediaApi.video(req.body)
        let guard = 0
        // 视频多半是异步任务：拿到 task_id 就轮询，最长约 5 分钟
        while (!r?.video && r?.task_id && guard < 60) {
          await new Promise(res => window.setTimeout(res, 5000))
          r = await MediaApi.video({ provider: req.body.provider, modelId: req.body.modelId, task_id: r.task_id })
          guard += 1
        }
        if (r?.video) {
          patchNode(id, { status: 'done', url: r.video, error: '' })
          say('视频生成完成')
          window.setTimeout(() => void runAudit(), 400)
        } else {
          patchNode(id, { status: 'error', error: r?.error || (r?.task_id ? '视频任务还没回来，稍后重试' : '接口没有返回视频') })
          say('视频生成失败：' + (r?.error || '接口没有返回视频'))
        }
      } else {
        const r = await MediaApi.image(req.body)
        if (r?.image) {
          patchNode(id, { status: 'done', url: r.image, error: '' })
          say('出图完成')
          // 生成完顺手巡检一次：比例/规范这类问题当场就能看出来
          window.setTimeout(() => void runAudit(), 400)
        } else {
          patchNode(id, { status: 'error', error: r?.error || '接口没有返回图片' })
          say('出图失败：' + (r?.error || '接口没有返回图片'))
        }
      }
    } catch (e) {
      patchNode(id, { status: 'error', error: String(e) })
      say('生成失败：' + String(e))
    } finally {
      setGen(null)
    }
  }

  const selected = selectedId ? nodes.find(n => n.id === selectedId) ?? null : null
  const selDerived = useMemo(() => (selected ? {
    prompt: resolvePrompt(selected, nodes, edges),
    config: resolveConfig(selected, nodes, edges),
    refs: resolveRefs(selected, nodes, edges),
  } : null), [selected, nodes, edges])
  const selReady = useMemo(() => (selected && ['image', 'video'].includes(selected.kind) ? imageReady(selected, nodes, edges) : { ok: false, reason: '' }), [selected, nodes, edges])
  const selIncoming = useMemo(() => (selected ? incoming(selected.id, edges) : []), [selected, edges])

  const zoomPct = Math.round(clampZoom(view.z) * 100)

  return (
    <div className={`flex-1 min-h-0 flex flex-col ${bare ? '' : 'page-enter'}`}>
      {!bare && (
        <div className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3">
          <PageHeader title="对比台" description="这里用来并排比较：同一个提示词挂多张图、或把一张图的风格接到下一张。只想要一张图，回对话说一句就行，不用来这儿。" />
          {buildVersion && <p className="text-[10px] text-pi-dim2 mt-1">当前版本 v{buildVersion}（看到的按钮不对就按 Ctrl+Shift+R 硬刷新）</p>}
        </div>
      )}

      {/* 工具栏 */}
      <div className={`flex-none pb-3 flex flex-wrap items-center gap-1.5 ${bare ? 'px-3 sm:px-6' : 'px-3 sm:px-6'}`}>
        <div className="flex items-center gap-1 mr-1">
          <button className="btn-tool !min-h-11 sm:!min-h-9" title="添加文本节点" onClick={() => addNode('text')}>
            <Type className="w-3.5 h-3.5" /><span className="hidden sm:inline">文本</span>
          </button>
          <button className="btn-tool !min-h-11 sm:!min-h-9" title="添加提示词节点" onClick={() => addNode('prompt')}>
            <PromptIcon className="w-3.5 h-3.5" /><span className="hidden sm:inline">提示词</span>
          </button>
          <button className="btn-tool !min-h-11 sm:!min-h-9" title="添加配置节点" onClick={() => addNode('config')}>
            <Sliders className="w-3.5 h-3.5" /><span className="hidden sm:inline">配置</span>
          </button>
          <button className="btn-tool !min-h-11 sm:!min-h-9" title="添加图片节点" onClick={() => addNode('image')}>
            <ImageIcon className="w-3.5 h-3.5" /><span className="hidden sm:inline">图片</span>
          </button>
          {/* 2026-10-19：视频/音频节点引擎早就支持，但工具栏一直没有入口——用户当然"不知道怎么出视频" */}
          <button className="btn-tool !min-h-11 sm:!min-h-9" title="添加视频节点（提示词 → 视频 → 生成视频）" onClick={() => addNode('video')}>
            <Video className="w-3.5 h-3.5" /><span className="hidden sm:inline">视频</span>
          </button>
          <button className="btn-tool !min-h-11 sm:!min-h-9" title="添加音频节点（放素材与链接）" onClick={() => addNode('audio')}>
            <Music className="w-3.5 h-3.5" /><span className="hidden sm:inline">音频</span>
          </button>
        </div>
        <div className="w-px h-6 bg-pi-border-soft mx-0.5" />
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="导入 JSON" onClick={() => fileRef.current?.click()}>
          <Upload className="w-3.5 h-3.5" />
        </button>
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="导出 JSON" onClick={exportDoc} disabled={!nodes.length}>
          <Download className="w-3.5 h-3.5" />
        </button>
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="清空画布" onClick={clearDoc} disabled={!nodes.length}>
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="画布巡检：拿规范核当前画布（比例/必需文案/交付件数）" onClick={() => void runAudit()} disabled={!nodes.length}>
          <ScanSearch className="w-3.5 h-3.5" /><span className="hidden sm:inline">巡检</span>
        </button>
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="设计委托：交付件清单 + 额度熔断 + 执行报告" onClick={() => setShowCommissions(true)}>
          <ClipboardList className="w-3.5 h-3.5" /><span className="hidden sm:inline">委托</span>
        </button>
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="后台调研：给主题，自己搜完交带溯源链接的报告" onClick={() => setShowResearch(true)}>
          <Telescope className="w-3.5 h-3.5" /><span className="hidden sm:inline">调研</span>
        </button>
        <div className="w-px h-6 bg-pi-border-soft mx-0.5" />
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="缩小" onClick={() => zoomBy(1 / 1.2)}>
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="text-[11px] text-pi-dim2 w-10 text-center tabular-nums">{zoomPct}%</span>
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="放大" onClick={() => zoomBy(1.2)}>
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button className="btn-tool !min-h-11 sm:!min-h-9" title="适配视图：把所有节点装进可视区" onClick={fitToNodes}>
          <Maximize className="w-3.5 h-3.5" />
        </button>
        <div className="ml-auto flex items-center gap-2 text-[11px] text-pi-dim2">
          {gen && <span className="flex items-center gap-1 text-pi-accent"><Loader2 className="w-3 h-3 animate-spin" />生成中…</span>}
          <span>{nodes.length} 节点 · {edges.length} 连线</span>
        </div>
      </div>

      {/* 舞台 + 检查器 */}
      <div className={`flex-1 min-h-0 flex gap-3 ${bare ? 'px-3 sm:px-6 pb-3 sm:pb-4' : 'px-3 sm:px-6 pb-3 sm:pb-6'}`}>
        <div
          ref={stageRef}
          data-testid="canvas-stage"
          className={`relative flex-1 min-h-0 min-w-0 overflow-hidden rounded-pi-lg border border-pi-border-soft bg-pi-bg1 ${linkFrom ? 'cursor-crosshair' : ''}`}
          style={{
            backgroundImage: 'radial-gradient(circle, var(--pi-border) 1px, transparent 1px)',
            backgroundSize: `${GRID * view.z}px ${GRID * view.z}px`,
            backgroundPosition: `${view.x}px ${view.y}px`,
            touchAction: 'none',
          }}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={onStagePointerUp}
          onPointerCancel={onStagePointerUp}
        >
          {/* 空画布引导（2026-10-19）：不要求用户理解节点编辑器，直接给现成结构 */}
          {!nodes.length && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4">
              <div className="w-[min(520px,94%)] rounded-pi-md bg-pi-bg2/95 border border-pi-border-soft shadow-lg p-5">
                <h3 className="text-[14px] font-medium text-pi-text">画布是给「要同时出多张、还要互相对比」的场景用的</h3>
                <p className="text-[12px] text-pi-dim mt-1.5 leading-relaxed">
                  日常只做一张图，其实不用来这儿——回对话框说一句「做一张极简海报」，我会自己把节点和连线搭好。
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="btn-tool !min-h-9" onClick={() => applyTemplate('poster')}>一键搭：单张海报</button>
                  <button type="button" className="btn-tool !min-h-9" onClick={() => applyTemplate('directions')}>一键搭：三方向对比</button>
                  <button type="button" className="btn-tool !min-h-9" onClick={() => applyTemplate('video')}>一键搭：视频</button>
                  <button type="button" className="btn-tool !min-h-9" onClick={() => { window.location.hash = '#/chat' }}>回对话让她搭</button>
                </div>
                <p className="text-[11px] text-pi-dim2 mt-3">
                  搭好之后：点节点上的「生成图片」出图；要出视频就加一个「视频」节点，连上提示词后点「生成视频」。
                </p>
              </div>
            </div>
          )}
          <div className="absolute inset-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
            {/* 连线层 */}
            <svg className="absolute left-0 top-0 overflow-visible pointer-events-none" style={{ width: 1, height: 1 }}>
              <defs>
                <marker id="canvas-arrow" viewBox="0 0 8 8" refX="6" refY="4"
                  markerWidth={8 / view.z} markerHeight={8 / view.z} markerUnits="userSpaceOnUse" orient="auto">
                  <path d="M0,0 L8,4 L0,8 z" fill="var(--pi-accent)" />
                </marker>
              </defs>
              {edges.map(e => {
                const a = nodes.find(n => n.id === e.from)
                const b = nodes.find(n => n.id === e.to)
                if (!a || !b) return null
                const x1 = a.x + a.w, y1 = a.y + a.h / 2
                const x2 = b.x, y2 = b.y + b.h / 2
                const dx = Math.max(60, Math.abs(x2 - x1) * 0.5)
                return (
                  <path key={e.id}
                    d={`M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`}
                    fill="none" stroke="var(--pi-accent)" strokeWidth={2 / view.z} opacity={0.75}
                    markerEnd="url(#canvas-arrow)" />
                )
              })}
              {linkFrom && pointer && (() => {
                const a = nodes.find(n => n.id === linkFrom)
                if (!a) return null
                const x1 = a.x + a.w, y1 = a.y + a.h / 2
                const dx = Math.max(60, Math.abs(pointer.x - x1) * 0.5)
                return <path d={`M ${x1} ${y1} C ${x1 + dx} ${y1}, ${pointer.x - dx} ${pointer.y}, ${pointer.x} ${pointer.y}`}
                  fill="none" stroke="var(--pi-accent)" strokeWidth={2 / view.z} strokeDasharray={`${6 / view.z} ${4 / view.z}`} opacity={0.9} />
              })()}
            </svg>

            {/* 节点层 */}
            {nodes.map(n => {
              const derived = {
                prompt: resolvePrompt(n, nodes, edges),
                config: resolveConfig(n, nodes, edges),
              }
              const ready = n.kind === 'image' ? imageReady(n, nodes, edges) : { ok: false, reason: '' }
              return (
                <CanvasNodeCard
                  key={n.id}
                  node={n}
                  selected={n.id === selectedId}
                  degraded={renderSet !== null && !renderSet.has(n.id)}
                  derived={derived}
                  busy={gen?.id === n.id || !!drawing(n)}
                  imageBatchId={drawing(n)?.id}
                  imageScope={feed?.scope}
                  ready={ready}
                  imageModels={imageModels}
                  videoModels={videoModels}
                  modelKey={modelKey}
                  onSelect={() => setSelectedId(n.id)}
                  onPatch={p => patchNode(n.id, p)}
                  onHeaderPointerDown={onHeaderPointerDown(n.id)}
                  onStartLink={onStartLink(n.id)}
                  onDelete={() => delNode(n.id)}
                  onGenerate={() => generate(n.id)}
                />
              )
            })}
          </div>

          {/* 空状态 */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-pi-dim2 pointer-events-none">
              <Crosshair className="w-8 h-8 opacity-50" />
              <div className="text-sm">画布是空的</div>
              <div className="text-[11px]">从上方加一个「提示词」和一个「配置」节点，连到「图片」节点上就能出图</div>
            </div>
          )}

          {/* 连线模式提示 */}
          {linkFrom && (
            <div className="absolute left-1/2 -translate-x-1/2 top-3 px-3 py-1.5 rounded-pi-pill bg-pi-accent text-pi-on-accent text-[11px] shadow-lg flex items-center gap-1.5 pointer-events-none">
              <Link2 className="w-3 h-3" />拖到图片节点上松手即连线，点空白处取消
            </div>
          )}
        </div>

        {/* 检查器 */}
        <aside className="hidden lg:flex w-72 shrink-0 flex-col gap-3 overflow-y-auto">
          {!selected && (
            <div className="panel !p-3 text-[11px] text-pi-dim2 leading-relaxed">
              <div className="text-xs font-semibold text-pi-text mb-1.5">怎么出图 / 出视频</div>
              <ul className="space-y-1 list-disc pl-3.5">
                <li>① 加「提示词」节点，写下要的画面</li>
                <li>② 加「图片」或「视频」节点，把提示词拖一条线连过去</li>
                <li>③ 选中那个节点，在<b className="text-pi-text">这里或节点右下角</b>点「生成图片 / 生成视频」</li>
                <li>想让一张图当参考：把图片节点连到另一个图片/视频节点</li>
              </ul>
            </div>
          )}
          {selected && selDerived && (
            <div className="panel !p-3 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-pi-text truncate">{selected.title || NODE_KINDS[selected.kind].label}</span>
                <span className="text-[10px] text-pi-dim2 px-1.5 rounded-pi-pill bg-pi-bg2 border border-pi-border-soft shrink-0">{NODE_KINDS[selected.kind].label}</span>
                <button className="btn-tool !px-1.5 !min-h-0 !py-0.5 ml-auto" title="删除节点" onClick={() => delNode(selected.id)}>
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              {/* 检查器里的生成入口（2026-10-19）：节点上的按钮被画布边缘裁掉时，这里一定点得到 */}
              {['image', 'video'].includes(selected.kind) && (
                <div>
                  <button className="btn-primary w-full !text-[12px] !min-h-0 !py-2 disabled:opacity-60"
                    disabled={selected.status === 'running' || !selReady.ok}
                    title={selReady.ok ? (selected.kind === 'video' ? '生成视频' : '生成图片') : selReady.reason}
                    onClick={() => void generate(selected.id)}>
                    {selected.status === 'running'
                      ? <><Loader2 className="w-3.5 h-3.5 animate-spin inline mr-1.5" />生成中…</>
                      : <><Wand2 className="w-3.5 h-3.5 inline mr-1.5" />{selected.kind === 'video' ? '生成视频' : '生成图片'}</>}
                  </button>
                  {!selReady.ok && <p className="text-[10px] text-pi-dim2 mt-1 leading-snug">{selReady.reason}</p>}
                </div>
              )}

              <label className="block">
                <span className="text-[10px] text-pi-dim2">标题</span>
                <input className="input-pi !min-h-0 !py-1 text-[11px] mt-0.5" value={selected.title}
                  onChange={e => patchNode(selected.id, { title: e.target.value })} />
              </label>

              {selected.kind !== 'image' && (
                <label className="block">
                  <span className="text-[10px] text-pi-dim2">{selected.kind === 'prompt' ? '提示词正文' : '展示名（可选）'}</span>
                  {selected.kind === 'prompt' ? (
                    <textarea className="input-pi text-[11px] resize-none h-24 mt-0.5" value={selected.text}
                      onChange={e => patchNode(selected.id, { text: e.target.value })} />
                  ) : (
                    <input className="input-pi !min-h-0 !py-1 text-[11px] mt-0.5" value={selected.model}
                      onChange={e => patchNode(selected.id, { model: e.target.value })} />
                  )}
                </label>
              )}

              {selected.kind === 'image' && (
                <>
                  <div className="rounded-pi-sm border border-pi-border-soft p-2 space-y-1">
                    <div className="text-[10px] text-pi-dim2">实际送入 /api/image 的提示词</div>
                    <div className="text-[11px] text-pi-text leading-snug max-h-32 overflow-y-auto whitespace-pre-wrap break-all">
                      {selDerived.prompt.text || '（空）'}
                    </div>
                    <div className="text-[10px] text-pi-dim2">
                      {selDerived.prompt.inherited ? `继承自上游提示词节点` : '来自本节点输入'}
                      {' · '}{selDerived.config.template === 'panorama' ? '全景模板已注入' : '原样模板'}
                      {' · '}{selDerived.refs.length ? `参考图 ${selDerived.refs.length} 张（取第一张）` : '无参考图'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button className="btn-primary !text-[11px] !px-2 !min-h-0 !py-1 flex-1 disabled:opacity-50"
                      disabled={gen !== null || !!drawing(selected) || !selReady.ok}
                      title={selReady.ok ? '生成' : selReady.reason}
                      onClick={() => generate(selected.id)}>
                      {gen?.id === selected.id ? <><Loader2 className="w-3 h-3 animate-spin inline mr-1" />生成中</> : <><Wand2 className="w-3 h-3 inline mr-1" />生成</>}
                    </button>
                    {selected.url && (
                      <a className="btn-tool !min-h-0 !py-1 !px-2 !text-[11px]" href={selected.url} target="_blank" rel="noreferrer">打开原图</a>
                    )}
                  </div>
                  {!selReady.ok && selected.status !== 'running' && <div className="text-[10px] text-pi-dim2 leading-snug">{selReady.reason}</div>}
                  {selected.error && <div className="text-[10px] text-pi-red leading-snug break-all">{selected.error}</div>}
                </>
              )}

              {selIncoming.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] text-pi-dim2">上游连线</div>
                  {selIncoming.map(e => {
                    const from = nodes.find(n => n.id === e.from)
                    return (
                      <div key={e.id} className="flex items-center gap-1.5 text-[11px]">
                        <span className="text-pi-dim2">{e.kind === 'prompt' ? '提示词' : '配置'}</span>
                        <span className="text-pi-text truncate flex-1">{from?.title || e.from}</span>
                        <button className="btn-tool !px-1 !min-h-0 !py-0.5" title="删除这条连线"
                          onClick={() => unlink(e.from, e.to)}>
                          <Unlink className="w-3 h-3" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {showCommissions && <CommissionPanel onClose={() => setShowCommissions(false)} />}
      {showResearch && <ResearchPanel onClose={() => setShowResearch(false)} />}

      {auditState && (
        <div className="fixed right-4 bottom-16 z-50 w-[min(420px,92vw)] max-h-[46vh] overflow-y-auto rounded-pi-md bg-pi-bg2 border border-pi-border-soft shadow-lg p-3" role="status" aria-label="画布巡检结果">
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-[12px] font-medium ${auditState.ok ? 'text-pi-success' : 'text-pi-red'}`}>
              {auditState.ok ? '巡检通过' : '巡检发现问题'}
            </span>
            <button type="button" className="btn-tool !px-2 !py-0.5 text-[11px]" onClick={() => setAuditState(null)}>关闭</button>
          </div>
          {auditState.issues.length === 0 ? (
            <p className="text-[11px] text-pi-dim">没有发现偏离。</p>
          ) : (
            <ul className="space-y-1">
              {auditState.issues.slice(0, 12).map((it, i) => (
                <li key={`${it.code}-${i}`} className="text-[11px] leading-snug flex gap-1.5">
                  <span className={it.level === 'error' ? 'text-pi-red' : it.level === 'warn' ? 'text-pi-warn' : 'text-pi-dim2'}>
                    {it.level === 'error' ? '❌' : it.level === 'warn' ? '⚠️' : 'ℹ️'}
                  </span>
                  <span className="text-pi-text break-all">{it.message}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-3 py-2 rounded-pi-md bg-pi-bg2 border border-pi-border-soft text-[12px] text-pi-text shadow-lg max-w-[90vw]" role="status">
          {toast}
        </div>
      )}
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) void importDoc(f); e.target.value = '' }} />
    </div>
  )
}
