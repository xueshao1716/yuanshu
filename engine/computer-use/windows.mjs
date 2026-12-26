import { spawn as spawnProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Public Windows UI Automation only. No Codex runtime, keys, browser profile or helper.
export function createWindowsAdapter({platform=process.platform,spawn=spawnProcess}={}) {
  const supported=platform==='win32';
  const script=fileURLToPath(new URL('./windows-uia.ps1',import.meta.url));
  const executable=path.join(process.env.SystemRoot || 'C:/Windows','System32/WindowsPowerShell/v1.0/powershell.exe');
  const call=(body,{signal}={})=>new Promise((resolve,reject)=>{
    if(!supported) return reject(new Error('当前适配器只支持 Windows'));
    if(signal?.aborted) return reject(new Error('操作已取消'));
    let child, output='', errors='', finished=false;
    const done=(error,result)=>{
      if(finished)return;finished=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);
      error?reject(error):resolve(result);
    };
    const abort=()=>{done(new Error('操作已取消，结果请人工核对'));child?.kill();};
    // 截图/坐标输入可能比控件树慢：SendInput 逐字键入 2000 字或保存大窗口 PNG 给 20 秒。
    const timeoutMs=body?.mode==='screen'||body?.mode==='screen-full'||body?.mode==='mark'||body?.coordinate===true ? 20000 : 12000;
    const timer=setTimeout(()=>{done(new Error('Windows 桌面响应超时，请人工核对后重试观察'));child?.kill();},timeoutMs);
    try {
      child=spawn(executable,['-NoProfile','-NonInteractive','-File',script],{windowsHide:true,shell:false,stdio:['pipe','pipe','pipe']});
      signal?.addEventListener('abort',abort,{once:true});
      child.on('error',e=>done(e));
      child.stdin.on('error',e=>done(e));
      child.stdout.on('data',chunk=>{output+=chunk; if(output.length>256000){done(new Error('Windows 控件响应过大'));child.kill();}});
      child.stderr.on('data',chunk=>{if(errors.length<4000)errors+=chunk;});
      child.on('close',code=>{
        if(finished)return;
        try {const result=JSON.parse(output.replace(/^\uFEFF/,''));if(result.staleBeforeInput===true)return done(Object.assign(new Error('页面或焦点变化，请重新观察'),{code:'STALE_BEFORE_INPUT'}));if(code || result.error)throw new Error(result.error || 'Windows 控件操作失败');done(null,result);}
        catch(e){done(new Error(e instanceof SyntaxError?'Windows 控件响应不可解析':e.message));}
      });
      child.stdin.end(JSON.stringify(body));
    } catch(e){done(e);child?.kill();}
  });
  return {supported,
    // windows 列表里带 foreground 标记；foreground() 直接取当前前台窗口（被黑名单拦截时原生层会报错）。
    windows:async()=> (await call({mode:'windows'})).windows,
    foreground:async(opts)=> (await call({mode:'foreground'},opts)).window,
    refresh:async(window,opts)=>(await call({mode:'refresh',window},opts)).window,
    observe:(window,opts)=>call({mode:'observe',window},opts),
    // 截图：只截授权窗口区域；outPath 由控制器生成（工作区 生成物/桌面截图/），原生层写完返回宽高/屏幕原点。
    screen:(window,{signal,outPath}={})=>call({mode:'screen',window,outPath},{signal}),
    // 2026-12-16：dry-run 预览——在截图副本上按坐标画十字标记（不碰真实桌面）。
    mark:(source,points,{signal,outPath}={})=>call({mode:'mark',source,points,outPath},{signal}),
    // 2026-12-16：全屏（Drive）观察——截整个虚拟桌面；需授权 fullScreen。
    screenFull:({signal,outPath}={})=>call({mode:'screen-full',outPath},{signal}),
    bounds:async(window,opts)=>(await call({mode:'bounds',window},opts)).bounds,
    act:(args,opts)=>call({mode:'act',...args},opts)};
}
