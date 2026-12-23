function choosePresence(snapshot) {
  const quiet = { state: 'idle', text: '', action: '' }
  if (snapshot?.current !== true) return quiet
  const { pending, title, completed, available, seen, running } = snapshot
  if (Number.isSafeInteger(pending) && pending > 0) {
    return { state:'decision', text:'有 ' + pending + ' 件事想和你商量。', action:'看一看' }
  }
  if (typeof title !== 'string' || !title.trim()) return quiet
  if (completed && available && seen === false) {
    return { state:'ready', text:title + '整理好了。', action:'查看分镜' }
  }
  if (running) return { state:'working', text:'正在整理' + title + '。', action:'进度' }
  return quiet
}
if (typeof module !== 'undefined') module.exports = choosePresence
