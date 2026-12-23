const $ = selector => document.querySelector(selector)
const world = $('#world')
const title = '崆峒山的分镜'
const samples = {
  idle:{ current:true },
  working:{ current:true, title, running:true },
  ready:{ current:true, title, completed:true, available:true, seen:false },
  decision:{ current:true, pending:2 },
}
const views = {
  working:['正在整理分镜', '01　整理素材　已完成', '02　编排三个镜头　进行中', '03　检查节奏　等待中'],
  ready:['崆峒山 · 晨雾', '00 — 05 秒　远景｜云从山脊间散开，第一束光落在金顶。', '05 — 09 秒　近景｜沿石阶抬头，檐角的铜铃轻响。', '09 — 15 秒　全景｜镜头越过殿顶，远山次第浮现。'],
  decision:['有两件事想和你商量', '片头从云海切入，还是跟随登山的人？', '片尾保留风声，还是让音乐渐弱？'],
  chat:['上次聊到崆峒山', '想从晨雾拍到金顶，先给我三个镜头。', '好，我从山脊的第一束光开始。'],
  create:['开始创作', '这次以「崆峒山 · 晨雾」为例。切到「完成」，就能打开三镜分镜稿。'],
  more:['更多', '演示称呼只在当前页面生效，留空则只显示问候。'],
}
const mood = { idle:'平静', working:'专注', ready:'轻快', decision:'平静' }
let name = ''
function hello() {
  const now = new Date(), hour = now.getHours()
  $('time').textContent = now.toLocaleString('zh-CN',{month:'long',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'})
  const hi = hour<5?'夜深了':hour<12?'早上好':hour<17?'下午好':hour<19?'傍晚好':'晚上好'
  $('h1').classList.toggle('long',name.length>6)
  $('h1').textContent = hi + (name ? '，'+name : '') + '。'
}
function show([heading,...lines]) {
  $('#heading').textContent = heading
  $('#body').replaceChildren(...lines.map(line => {
    const p = document.createElement('p')
    p.textContent = line
    return p
  }))
  $('dialog').showModal()
}
function setMode(mode) {
  const { state, text, action } = choosePresence(samples[mode])
  world.dataset.state = state
  $('#notice').hidden = !text
  $('#notice span').textContent = text
  $('#notice b').textContent = action + ' →'
  $('#feel').textContent = mood[state]
  document.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.mode===mode))
}
document.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>setMode(btn.dataset.mode))
document.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>{
  const view = btn.dataset.view
  const state = world.dataset.state
  if (view==='board') return show(['今日安排', views[state]?.[0] || '没有待办，今天可以慢一点。'])
  show(views[view])
  if (view==='more') {
    const field = document.createElement('input')
    field.placeholder = '对你的称呼'
    field.setAttribute('aria-label',field.placeholder)
    field.value = name
    field.maxLength = 24
    field.oninput = () => { name = field.value.trim(); hello() }
    $('#body').append(field)
    field.focus()
  }
})
$('#home').onclick=()=>$('main input').focus()
$('#notice').onclick=()=>show(views[world.dataset.state])
$('#mood').onclick=()=>show(['情绪潮汐 · '+$('#feel').textContent, '这里的潮汐随演示状态变化，没有读取真实情绪。'])
$('#close').onclick=()=>$('dialog').close()
$('form').onsubmit=e=>{
  e.preventDefault()
  const draft = $('main input').value.trim()
  if (!draft) return $('main input').focus()
  show(['对话预览',draft,'这条消息没有发送。返回后可以继续编辑。'])
}
$('#phone').onclick=()=>{
  $('#phone').textContent=world.classList.toggle('phone')?'桌面预览':'手机预览'
}
$('#place').onclick=()=>{
  const reading = world.dataset.place === 'coast'
  world.dataset.place = reading ? 'reading' : 'coast'
  $('img').src = '../../../frontend/src/theme/scenes/' + (reading?'window-reading':'star-tide') + '.webp'
  $('#place').textContent = reading?'窗边晚读':'星海相遇'
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused = false
function motion() {
  const still = paused || reduced.matches || document.hidden || navigator.connection?.saveData === true
  world.classList.toggle('still',still)
  const button = $('#motion')
  button.disabled = reduced.matches || navigator.connection?.saveData === true
  button.title = button.disabled?'已跟随系统关闭动态':still?'恢复动效':'暂停动效'
  button.setAttribute('aria-label',button.title)
  button.textContent = still?'▷':'Ⅱ'
}
$('#motion').onclick=()=>{paused=!paused;motion()}
reduced.onchange=motion
document.addEventListener('visibilitychange',motion)
for (let i=0;i<43;i++){
  const dot = document.createElement('i')
  dot.style.cssText = 'left:'+((i*41+3)%98)+'%;top:'+((i*29+5)%67)+'%;animation-delay:-'+i*.7+'s'
  $('#glint').append(dot)
}
hello()
setInterval(hello,60000)
motion()
setMode('idle')
