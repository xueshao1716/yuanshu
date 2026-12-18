const button = document.querySelector('button')
const { core, window: windows } = window.__TAURI__
window.setPortrait = src => {
  if (!src) { button.textContent = '语'; return }
  const img = new Image()
  img.alt = ''
  img.onerror = () => { button.textContent = '语' }
  img.src = src
  button.replaceChildren(img)
}
core.invoke('bubble_ready').then(window.setPortrait)
let down
button.onpointerdown = e => {
  if (e.button !== 0) return
  down = [e.screenX, e.screenY]
  button.setPointerCapture(e.pointerId)
}
button.onpointermove = e => {
  if (!down || Math.hypot(e.screenX-down[0],e.screenY-down[1]) < 4) return
  down = null
  button.releasePointerCapture(e.pointerId)
  windows.getCurrentWindow().startDragging()
}
button.onpointercancel = () => { down = null }
button.onpointerup = e => {
  if (down && e.button === 0) core.invoke('restore_workspace')
  down = null
}
button.onclick = e => { if (e.detail === 0) core.invoke('restore_workspace') }
document.oncontextmenu = e => e.preventDefault()
