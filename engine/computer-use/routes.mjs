import { isLocalMaintenanceApproval } from '../maintenance-approval.mjs';

// 2026-11-20 放权：查看状态、停止可以远程（手机）做——鉴权已由全局令牌把关；
// 开授权（grant / 读窗口）仍只在本机页面，避免远端在你不在电脑前时打开桌面控制。
// 2026-12-15：授权改为会话级，不再绑定/切换窗口；观察目标由 observe 的 window 参数决定（省略用前台窗口）。
export function createComputerRoutes({service,json,readBody}) {
  const handle = (work, localOnly = true) => async (res,req) => {
    res.setHeader?.('Cache-Control','no-store');
    if(localOnly && !isLocalMaintenanceApproval(req)) return json(res,403,{error:'开启电脑操作授权只允许在运行元枢的电脑上操作本机页面；手机上可以查看、批准单步和停止'});
    try {return json(res,200,await work(req));}
    catch(e){return json(res,400,{error:e.message});}
  };
  return [
    ['GET','/api/computer/status',handle(()=>service.status(),false)],
    // 2026-12-25：应用级持久授权列表（opt-in 后生效）；撤销只允许本机操作。
    ['GET','/api/computer/apps',handle(()=>({apps:typeof service.apps==='function'?service.apps():[]}),false)],
    ['POST','/api/computer/apps/revoke',handle(async req=>{const body=await readBody(req,0.01);if(typeof service.revokeApp!=='function')return {ok:true,revoked:false,apps:[]};return service.revokeApp(body?.process||body?.name||'');})],
    ['GET','/api/computer/windows',handle(async()=>({windows:await service.windows()}))],
    // 2026-12-16：授权期间的实时画面预览（JPEG data URL，由 observe screen 触发的后台采集提供）。
    ['GET','/api/computer/live',handle(async()=>(typeof service.liveSnapshot === 'function' ? service.liveSnapshot() : {ok:false,error:'实时预览不可用'}))],
    ['POST','/api/computer/grant',handle(async req=>service.grant(await readBody(req,0.01)))],
    // 兼容旧客户端：授权不再绑定窗口，也不再需要「切换目标窗口」；给出明确提示而不是 404。
    ['POST','/api/computer/target',handle(async()=>{throw new Error('授权不再绑定窗口，也不需要在授权中心切换目标窗口：观察哪个窗口在 observe 时决定（observe 传 window，省略则用当前前台窗口）。请重新观察即可；旧的 windowId 参数可继续传但会被忽略。');})],
    ['POST','/api/computer/stop',handle(()=>service.stop(),false)],
    ['POST','/api/computer/observe',handle(async req=>{const body=await readBody(req,0.01);return service.observe(body?.sessionId,{mode:body?.mode,window:body?.window});})],
  ];
}
