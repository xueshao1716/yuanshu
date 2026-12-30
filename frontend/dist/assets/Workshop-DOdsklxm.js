const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./WebsiteBoard-DV1hI9nB.js","./rolldown-runtime-hePW80VL.js","./jsx-runtime-DE3RlOCf.js","./api-BLfgp1hU.js","./index-CWbQd6BM.js","./chevron-down-CwtpD2AI.js","./createLucideIcon-B1sPyTw0.js","./ThemedSelect-DrA04_Qs.js","./check-B_asMByl.js","./use-swr-emll9s78-BSfBiuhO.js","./circle-check-Dl7SCT4c.js","./Toast-DgRtZvWo.js","./circle-alert-BEVluJUN.js","./loader-circle-e1OfOWP8.js","./index-D0zZGt1o.css","./WebsiteBoard-DtnLcLeT.css"])))=>i.map(i=>d[i]);
import{n as e,r as t}from"./rolldown-runtime-hePW80VL.js";import{n,t as r}from"./jsx-runtime-DE3RlOCf.js";import{t as i}from"./ThemedSelect-DrA04_Qs.js";import{N as a,P as o,Z as s,at as c,bt as l,f as u,k as d,lt as f,ot as p,st as m,u as h}from"./api-BLfgp1hU.js";import{r as g,t as _}from"./use-swr-emll9s78-BSfBiuhO.js";import{t as v}from"./createLucideIcon-B1sPyTw0.js";import{t as y}from"./check-B_asMByl.js";import{t as b}from"./circle-check-Dl7SCT4c.js";import{r as x}from"./Toast-DgRtZvWo.js";import{t as S}from"./loader-circle-e1OfOWP8.js";import{n as C,t as w}from"./Gallery-Dlm874xo.js";import{t as T}from"./smartphone-BdO9Q0bG.js";import{A as E,An as D,At as O,Bt as k,G as A,Gt as j,Ht as M,J as N,Jn as P,K as F,Kt as I,O as L,Pt as ee,Tt as te,U as ne,Ut as R,W as re,_n as ie,_t as ae,ar as oe,en as se,mn as ce,nr as le,pn as ue,qn as de,rr as fe,tr as pe,vt as me,wn as he,wt as ge,xn as _e,yt as ve}from"./index-CWbQd6BM.js";import{t as z}from"./PageHeader-BYP_ByVw.js";import{t as ye}from"./useMediaModel-HrGH-YHK.js";import be,{t as xe}from"./Canvas-B1FYHcDG.js";var B=v(`book-open`,[[`path`,{d:`M12 5v16`,key:`1f6ucr`}],[`path`,{d:`M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z`,key:`1fyvmf`}]]),Se=v(`box`,[[`path`,{d:`M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z`,key:`hh9hay`}],[`path`,{d:`m3.3 7 8.7 5 8.7-5`,key:`g66t2b`}],[`path`,{d:`M12 22V12`,key:`d0xqtd`}]]),V=v(`clapperboard`,[[`path`,{d:`m12.296 3.464 3.02 3.956`,key:`qash78`}],[`path`,{d:`M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z`,key:`1h7j8b`}],[`path`,{d:`M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z`,key:`4lm6w1`}],[`path`,{d:`m6.18 5.276 3.1 3.899`,key:`zjj9t3`}]]),H=v(`library`,[[`path`,{d:`m16 6 4 14`,key:`ji33uf`}],[`path`,{d:`M12 6v14`,key:`1n7gus`}],[`path`,{d:`M8 8v12`,key:`1gg7y9`}],[`path`,{d:`M4 4v16`,key:`6qkkli`}]]),Ce=v(`redo-2`,[[`path`,{d:`m15 14 5-5-5-5`,key:`12vg1m`}],[`path`,{d:`M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13`,key:`6uklza`}]]),we=v(`rotate-cw`,[[`path`,{d:`M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8`,key:`1p45f6`}],[`path`,{d:`M21 3v5h-5`,key:`1q7to0`}]]),Te=v(`undo-2`,[[`path`,{d:`M9 14 4 9l5-5`,key:`102s5s`}],[`path`,{d:`M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11`,key:`f3b9sd`}]]),U=t(n(),1),W=r();function Ee(e,t){let{models:n,currentModel:r}=de(),i=n.filter(E),[a,o]=(0,U.useState)(()=>{try{return localStorage.getItem(e)||``}catch{return``}}),s=i.map(e=>`${e.provider}/${e.id}`),c=i.find(e=>/flash/i.test(e.id)&&!/image|video/i.test(e.id)),l=c?`${c.provider}/${c.id}`:``,u=t!=null&&t.preferFlash&&l?l:s.includes(r)?r:s[0]||``;return{value:a||u,set:t=>{o(t);try{localStorage.setItem(e,t)}catch{}},textModels:i}}function De({value:e,onChange:t,textModels:n,label:r=`模型`}){return n.length?(0,W.jsxs)(`label`,{className:`text-xs text-pi-dim flex flex-col sm:flex-row sm:items-center gap-1.5 w-full sm:w-auto whitespace-nowrap shrink-0`,children:[r,(0,W.jsxs)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:max-w-[260px]`,value:e,onChange:e=>t(e.target.value),children:[e&&!n.some(t=>`${t.provider}/${t.id}`===e)&&(0,W.jsx)(`option`,{value:e,disabled:!0,children:`已选模型不可用，请重新选择`}),n.map(e=>(0,W.jsxs)(`option`,{value:`${e.provider}/${e.id}`,children:[e.name,`（`,e.provider,`）`,e.free?` · 免费`:``]},`${e.provider}/${e.id}`))]})]}):(0,W.jsx)(`span`,{className:`text-[11px] text-pi-dim2`,children:`没有可用文本模型——先到模型管理添加`})}function Oe({kind:e,onPick:t}){let{data:n}=_(`artifacts`,()=>p.artifacts(),{revalidateOnFocus:!0,dedupingInterval:8e3}),r=e===`image`?`图片`:`视频`,i=((n==null?void 0:n.artifacts)||[]).filter(e=>e.type===r).slice(0,24);return i.length?(0,W.jsxs)(`div`,{className:`space-y-2`,children:[(0,W.jsxs)(`div`,{className:`flex items-center gap-1.5 text-[11px] text-pi-dim2`,children:[(0,W.jsx)(M,{className:`w-3.5 h-3.5`}),(0,W.jsx)(`span`,{children:`往期`}),(0,W.jsx)(`span`,{className:`text-pi-dim2`,children:`点开回看，有提示词会填回`})]}),(0,W.jsx)(`div`,{className:`media-history-row flex gap-2 overflow-x-auto pb-1`,children:i.map(n=>(0,W.jsx)(`button`,{type:`button`,onClick:()=>t(n),className:`flex-shrink-0 w-24 min-h-11 rounded-pi-md overflow-hidden border border-pi-border-soft hover:border-pi-accent/40 bg-black/30`,title:n.prompt||n.name,children:e===`image`?(0,W.jsx)(`img`,{src:l(n.url),alt:``,className:`w-24 h-24 object-cover`}):(0,W.jsx)(`video`,{src:l(n.url),muted:!0,playsInline:!0,preload:`metadata`,className:`w-24 h-24 object-cover bg-black`})},n.path))})]}):null}var ke={"wanxiang-portrait":`万像人物`,"wanxiang-design":`万像设计`,"seedance-25":`Seedance`,"shortform-genesis":`SHORTFORM`};function Ae({kind:e,idea:t,draft:n,onFilled:r}){let i=Ee(`pi_workshop_model_expand_${e}`,{preferFlash:!0}),[a,o]=(0,U.useState)(!1),[s,l]=(0,U.useState)(``),[u,d]=(0,U.useState)(``);return(0,W.jsxs)(`div`,{className:`flex flex-col gap-2 min-w-0`,children:[(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center gap-2 min-w-0`,children:[(0,W.jsx)(De,{label:`填充模型`,value:i.value,onChange:i.set,textModels:i.textModels}),(0,W.jsxs)(`button`,{type:`button`,className:`btn-tool text-xs min-h-11 w-full sm:w-auto disabled:opacity-60 inline-flex items-center justify-center gap-1.5`,onClick:async()=>{let a=String(t||``).trim();if(a.length<2){l(e===`html`?`先写一句主题`:`先写一句想画或想拍的`);return}o(!0),l(``),d(``);try{let t=await c.expandPrompt({kind:e,idea:a,draft:n,model:i.value});if(!t.prompt){l(t.error||`填充失败`);return}if(r({prompt:t.prompt,fields:t.fields||{}}),t.source===`fallback`){d(`模型没赶上，用了规则扩写`);return}let o=t.modelName||t.model||``,s=(t.skills||[]).map(e=>ke[e]||e),u=[o&&`用了 ${o}`,s.length&&`带了 ${s.join(`、`)}`].filter(Boolean);d(u.join(` · `))}catch(e){l((e==null?void 0:e.message)||String(e))}finally{o(!1)}},disabled:a,children:[(0,W.jsx)(O,{className:`w-3.5 h-3.5`}),a?`填充中…`:`智能填充`]})]}),u&&(0,W.jsx)(`span`,{className:`text-[11px] text-pi-dim2`,children:u}),s&&(0,W.jsx)(`span`,{className:`text-xs text-pi-red truncate`,children:s})]})}var je=[`1024x1024`,`832x1472`,`1472x832`],Me={"1024x1024":`方形 1:1`,"832x1472":`竖版 9:16`,"1472x832":`横版 16:9`};function Ne({onClose:e,onGenerated:t,prompt:n,onPromptChange:r}){let{models:a}=de(),{choices:o,selection:s,setSelection:c,selectedModel:u,modelKey:f}=ye(a,`image`),[p,m]=(0,U.useState)(`1024x1024`),[h,_]=(0,U.useState)(``),v=n??h,y=r??_,[b,x]=(0,U.useState)(!1),[S,C]=(0,U.useState)(null),[w,T]=(0,U.useState)(``),[E,D]=(0,U.useState)(1),{feed:O,warning:k}=N(),j=((O==null?void 0:O.batches)||[]).filter(e=>e.source===`workshop`).sort((e,t)=>t.created-e.created),M=(0,U.useRef)(new Set);return(0,U.useEffect)(()=>{for(let e of j)re(e)?M.current.add(e.requestId):M.current.delete(e.requestId)&&e.items.some(e=>e.url)&&(t(),g(`artifacts`))},[j,t]),(0,W.jsxs)(`div`,{className:`panel !p-3 mb-4 space-y-3`,children:[(0,W.jsxs)(`div`,{className:`flex items-center gap-2`,children:[(0,W.jsxs)(`span`,{className:`text-sm font-semibold text-pi-text inline-flex items-center gap-1.5`,children:[(0,W.jsx)(ce,{className:`w-4 h-4`}),` 生成图片`]}),(0,W.jsx)(`span`,{className:`hidden sm:inline text-[11px] text-pi-dim2`,children:`生成后自动存入「生成物/图片」`}),e&&(0,W.jsx)(`button`,{className:`btn-tool !px-2 ml-auto`,onClick:e,children:(0,W.jsx)(ae,{className:`w-4 h-4`})})]}),(0,W.jsx)(Oe,{kind:`image`,onPick:e=>{e.prompt&&y(e.prompt),C(e.url),T(``)}}),o.length===0?(0,W.jsxs)(`div`,{className:`text-sm text-pi-dim py-2`,children:[`尚未配置图像模型。`,(0,W.jsx)(`a`,{href:`#/models`,className:`text-pi-text underline underline-offset-4`,children:`去配置`})]}):(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:flex-wrap gap-2`,children:[(0,W.jsxs)(i,{"aria-label":`绘图模型`,disabled:b,className:`input-pi min-h-11 !py-2 text-xs w-full sm:max-w-[260px]`,value:u?s:``,onChange:e=>c(e.target.value),children:[!u&&(0,W.jsx)(`option`,{value:``,disabled:!0,children:`所选模型已不可用，请重新选择`}),o.map(e=>(0,W.jsxs)(`option`,{value:f(e),children:[e.name,`（`,e.provider,`）`,e.free?` · 免费`:``]},f(e)))]}),(0,W.jsx)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-36`,value:p,onChange:e=>m(e.target.value),children:je.map(e=>(0,W.jsx)(`option`,{value:e,children:Me[e]},e))}),(O==null?void 0:O.enabled)&&(0,W.jsx)(i,{"aria-label":`生成张数`,className:`input-pi min-h-11 text-xs sm:w-24`,value:E,onChange:e=>D(Number(e.target.value)),children:[1,2,3,4,5,6].map(e=>(0,W.jsxs)(`option`,{value:e,children:[e,` 张`]},e))})]}),(0,W.jsx)(`textarea`,{className:`input-pi text-[13px] resize-none min-h-[88px]`,rows:3,placeholder:`描述画面、光线和风格`,value:v,onChange:e=>y(e.target.value)}),(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2`,children:[(0,W.jsx)(`button`,{className:`btn-primary text-xs px-4 min-h-11 w-full sm:w-auto shrink-0 whitespace-nowrap min-w-[76px] disabled:opacity-60`,onClick:async()=>{if(!(b||!v.trim()||!u)){if(!O||k||!O.initiate){T(k||`工作台尚未连接或无出图权限`);return}x(!0),T(``);try{let e=u;if(O.enabled){let t=A();M.current.add(t),await F(O,{source:`workshop`,provider:e.provider,modelId:e.id,prompt:v.trim(),size:p,count:E},t);return}let n=await d.image({provider:e.provider,modelId:e.id,prompt:v.trim(),size:p});n.image?(C(n.image),t(),g(`artifacts`)):T(n.error||`未返回图片`)}catch(e){T((e==null?void 0:e.message)||String(e))}finally{x(!1)}}},disabled:b||!v.trim()||!u,children:b?O!=null&&O.enabled?`提交中…`:`生成中…`:`生成`}),(0,W.jsx)(Ae,{kind:`image`,idea:v,onFilled:({prompt:e})=>y(e)}),w&&(0,W.jsx)(`span`,{role:`alert`,className:`text-xs text-pi-red break-words`,children:w})]}),S&&(0,W.jsxs)(`div`,{className:`flex flex-col items-start gap-2 pt-1`,children:[(0,W.jsx)(`img`,{src:l(S),alt:`生成结果`,className:`max-w-full max-h-[60dvh] rounded-pi-md object-contain cursor-zoom-in`,onClick:()=>window.open(l(S),`_blank`)}),(0,W.jsx)(`a`,{className:`text-xs text-pi-accent hover:underline mt-1`,href:l(S),target:`_blank`,rel:`noreferrer`,children:`新窗口查看 ↗`})]})]}),j.filter((e,t)=>t<2||re(e)).map(e=>(0,W.jsx)(ne,{id:e.id,workspace:e.workspace},e.id))]})}var Pe=[`5`,`8`,`10`,`12`],Fe=[`720P`,`960P`],Ie={"16:9":`横版 16:9`,"9:16":`竖版 9:16`};function G({onGenerated:e,prompt:t,onPromptChange:n,seconds:r,onSecondsChange:a,frame:o,onFrameChange:s}){let{models:c}=de(),{choices:u,selection:f,setSelection:p,selectedModel:m,modelKey:h}=ye(c,`video`),[_,v]=(0,U.useState)(`720P`),[y,b]=(0,U.useState)(``),[x,S]=(0,U.useState)(`10`),[C,w]=(0,U.useState)(`16:9`),T=t??y,E=n??b,D=r??x,O=a??S,k=o??C,A=s??w,[j,M]=(0,U.useState)(!1),[N,P]=(0,U.useState)(``),[F,I]=(0,U.useState)(null),[L,ee]=(0,U.useState)(``);return(0,W.jsxs)(`div`,{className:`panel !p-3 mb-4 space-y-3`,children:[(0,W.jsxs)(`div`,{className:`flex items-center gap-2`,children:[(0,W.jsxs)(`span`,{className:`text-sm font-semibold text-pi-text inline-flex items-center gap-1.5`,children:[(0,W.jsx)(ie,{className:`w-4 h-4`}),` 生成视频`]}),(0,W.jsx)(`span`,{className:`hidden sm:inline text-[11px] text-pi-dim2`,children:`生成后自动存入「生成物/视频」`})]}),(0,W.jsx)(Oe,{kind:`video`,onPick:e=>{e.prompt&&E(e.prompt),I(e.url),ee(``)}}),u.length===0?(0,W.jsxs)(`div`,{className:`text-sm text-pi-dim py-2`,children:[`尚未配置视频模型。`,(0,W.jsx)(`a`,{href:`#/models`,className:`text-pi-text underline underline-offset-4`,children:`去配置`})]}):(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:flex-wrap gap-2`,children:[(0,W.jsxs)(i,{"aria-label":`视频模型`,disabled:j,className:`input-pi min-h-11 !py-2 text-xs w-full sm:max-w-[260px]`,value:m?f:``,onChange:e=>p(e.target.value),children:[!m&&(0,W.jsx)(`option`,{value:``,disabled:!0,children:`所选模型已不可用，请重新选择`}),u.map(e=>(0,W.jsxs)(`option`,{value:h(e),children:[e.name,`（`,e.provider,`）`,e.free?` · 免费`:``]},h(e)))]}),(0,W.jsx)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-28`,value:D,onChange:e=>O(e.target.value),children:Pe.map(e=>(0,W.jsxs)(`option`,{value:e,children:[e,` 秒`]},e))}),(0,W.jsx)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-28`,value:_,onChange:e=>v(e.target.value),children:Fe.map(e=>(0,W.jsx)(`option`,{value:e,children:e},e))}),(0,W.jsx)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-32`,value:k,onChange:e=>A(e.target.value),children:Object.entries(Ie).map(([e,t])=>(0,W.jsx)(`option`,{value:e,children:t},e))})]}),(0,W.jsx)(`textarea`,{className:`input-pi text-[13px] resize-none min-h-[88px]`,rows:4,placeholder:`描述场景、动作和运镜`,value:T,onChange:e=>E(e.target.value)}),(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2`,children:[(0,W.jsx)(`button`,{className:`btn-primary text-xs px-4 min-h-11 w-full sm:w-auto disabled:opacity-60`,onClick:async()=>{if(!(j||!T.trim()||!m)){M(!0),ee(``),I(null),P(`排队中…`);try{let t=m,n=await d.video({provider:t.provider,modelId:t.id,prompt:T.trim(),seconds:D,size:_,aspect_ratio:k,mode:`text`});if(n.video){I(n.video),e==null||e(),g(`artifacts`);return}let r=n.task_id;if(!r){ee(n.error||`未返回任务号`);return}for(let n=0;n<48;n++){P(`出片中… 已等 ${(n+1)*5} 秒`),await new Promise(e=>setTimeout(e,5e3));let i=await d.video({provider:t.provider,modelId:t.id,task_id:r,prompt:T.trim()});if(i.video){I(i.video),e==null||e(),g(`artifacts`);return}if(i.error&&i.status!==`pending`){ee(i.error);return}}ee(`出片超时（约 4 分钟）。任务可能还在排队，可稍后到生成物/视频看。`)}catch(e){ee((e==null?void 0:e.message)||String(e))}finally{M(!1),P(``)}}},disabled:j||!T.trim()||!m,children:j?N||`出片中…`:`生成`}),(0,W.jsx)(Ae,{kind:`video`,idea:T,onFilled:({prompt:e})=>E(e)}),L&&(0,W.jsx)(`span`,{role:`alert`,className:`text-xs text-pi-red break-words`,children:L})]}),F&&(0,W.jsxs)(`div`,{className:`space-y-2 pt-1`,children:[(0,W.jsx)(`video`,{controls:!0,playsInline:!0,src:l(F),className:`w-full max-w-[960px] max-h-[60dvh] object-contain rounded-pi-lg border border-pi-border-soft bg-black`}),(0,W.jsx)(`a`,{className:`text-xs text-pi-accent hover:underline`,href:l(F),target:`_blank`,rel:`noreferrer`,children:`新窗口查看 ↗`})]})]})]})}function K(e){return{subject:``,action:``,scene:``,look:``,memory:``,quality:`720P 清晰`,constraint:`无字幕无BGM无变形`,seconds:`10`,frame:`16:9`,physics:null,...e}}function Le(e,t,n,r){return{motion:e,env:t,material:n,optical:r}}var Re={free:K({name:`自由`,icon:`◇`,lighting:`光线有方向`,camera:`一次一个运镜`,style:`写实`,lookHint:`{subject}在{scene}里{action}。{lighting}。镜头{camera}。{style}。能看清衣服料子、光的方向和地点质感。`,physics:Le(`动作一次做完，幅度清楚`,`环境和人有接触`,`衣服有重量和褶皱`,`光有方向，脸或主体上有主高光`),beats:[{t:`0-2`,role:`起`,shot:`中全景·第三人称·稳定器`,text:`先看清{subject}和{scene}，动作还没做完`},{t:`2-5`,role:`承`,shot:`中景·第三人称·跟拍`,text:`{action}展开，镜头跟着走，只推进不收`},{t:`5-8`,role:`转`,shot:`近景·第三人称·慢动作`,text:`最清楚的一拍，这是记忆点`},{t:`8-10`,role:`合`,shot:`中景·第三人称·缓动定格`,text:`动作收住，停在还能读的一帧`}]}),hook:K({name:`急推钩子`,icon:`⚡`,frame:`9:16`,lighting:`硬顶光切开半张脸`,camera:`先藏正脸，0.5秒急推到眼睛`,style:`竖屏短视频写实`,memory:`急推停住时眼睛里的高光`,lookHint:`{subject}在{scene}里{action}。先不给正脸。{lighting}。镜头{camera}。眼睛里要有高光。`,physics:Le(`抬头或转脸用 0.4 秒，衣领或帽檐晚半拍`,`环境可以微晃，光斑从旁边扫过`,`皮肤和布料有纹理，不要塑料脸`,`硬顶光切开半张脸，瞳孔里倒映光源`),beats:[{t:`0-2`,role:`起`,shot:`近景·俯视·稳定器`,text:`先不给正脸，只给{subject}的局部和晃动的{scene}`},{t:`2-5`,role:`承`,shot:`特写·第三人称·急推`,text:`抬头或转脸，0.5秒推到眼睛，开始{action}`},{t:`5-8`,role:`转`,shot:`近景·略仰·微持`,text:`对上镜头半秒，环境光从旁边扫过`},{t:`8-10`,role:`合`,shot:`中近景·第三人称·定格`,text:`重新低下或转开，只留顶光和肩膀`}]}),cinematic:K({name:`一镜跟拍`,icon:`🎞`,lighting:`环境光有冷暖差`,camera:`侧面缓跟，结束停在半身`,style:`电影感写实`,memory:`停住时半身入画，下摆或衣角还在动`,lookHint:`{subject}在{scene}里{action}。能看清衣服料子和地面质感。{lighting}。镜头{camera}。{style}。停住时半身入画，衣角还在动。`,physics:Le(`步速约 0.8m/s，停住用两步刹车，衣角晚半拍`,`地面或空气要有可看见的反应（水膜、尘、雾）`,`衣服有重量和褶皱，不要塑料光`,`环境光有冷暖差，停住时半身高光稳定`),beats:[{t:`0-2`,role:`起`,shot:`中全景·侧面·稳定器`,text:`{subject}从画面边缘走进{scene}，先看见脚或倒影`},{t:`2-5`,role:`承`,shot:`中景·侧面·缓跟`,text:`步频稳，镜头贴着走，不切，开始{action}`},{t:`5-8`,role:`转`,shot:`中近景·侧面·缓跟`,text:`靠近停点，放慢最后两步`},{t:`8-10`,role:`合`,shot:`半身·略侧·定格`,text:`停住，半身入画，衣角还在动，环境还在`}]}),product:K({name:`产品特写`,icon:`📦`,seconds:`8`,lighting:`侧窗柔光，物体轮廓一圈光`,camera:`桌面平推到特写，手可入画轻转`,style:`商业静物`,memory:`手指转动时轮廓光走半圈`,beats:[{t:`0-2`,role:`起`,shot:`中近景·俯侧·固定`,text:`物体静置，先看清材质`},{t:`2-5`,role:`承`,shot:`近景·平视·慢推`,text:`贴着桌面推近，细节出来`},{t:`5-7`,role:`转`,shot:`特写·平视·微摇`,text:`手入画，转过一小角，高光跟着走`},{t:`7-8`,role:`合`,shot:`特写·平视·定格`,text:`手离开，物体停住`}]}),hold:K({name:`情绪凝视`,icon:`👁`,lighting:`阴天漫射或窗边柔光，几乎无硬影`,camera:`过肩跟拍转微仰，动作幅度很小`,style:`情绪电影感`,memory:`微微抬头或停步的那一拍`,beats:[{t:`0-2`,role:`起`,shot:`中全景·过肩·稳定器`,text:`先看见地点，人在画里往深处走`},{t:`2-5`,role:`承`,shot:`中景·过肩·跟拍`,text:`跟住，环境细节比表情先清楚`},{t:`5-8`,role:`转`,shot:`近景·微仰·慢动作`,text:`停步或抬头，记忆点只做一次`},{t:`8-10`,role:`合`,shot:`中近景·微仰·定格`,text:`继续往前或低下，不另加人物`}]}),chase:K({name:`跟跑急停`,icon:`🏃`,lighting:`路灯或阳光切开背景`,camera:`侧面跟拍，结束急停`,style:`运动纪实`,memory:`急停时一口呼吸散开`,beats:[{t:`0-2`,role:`起`,shot:`全景·侧面·稳定器`,text:`人从远处过来，先看清动作再看清脸`},{t:`2-5`,role:`承`,shot:`中景·侧面·跟拍`,text:`步频稳，镜头贴着跑`},{t:`5-8`,role:`转`,shot:`中近景·侧面·跟拍`,text:`呼吸变重，环境从身边掠过`},{t:`8-10`,role:`合`,shot:`中近景·侧面·急停`,text:`刹住，上身前倾再回正`}]}),exit:K({name:`转身离场`,icon:`🚪`,lighting:`逆光或冷环境光，人走后地点还在`,camera:`缓推近再拉开到空景`,style:`写实电影感`,memory:`人影被环境挡住，只剩衣角翻一下`,beats:[{t:`0-2`,role:`起`,shot:`中全景·背面·稳定器`,text:`背对镜头站住，先看清衣服和地点`},{t:`2-5`,role:`承`,shot:`中景·背面略侧·缓推`,text:`头微偏，准备走，环境开始吞人`},{t:`5-8`,role:`转`,shot:`中近景·侧面·缓推`,text:`转身离开，人影被挡住或走出画`},{t:`8-10`,role:`合`,shot:`中全景·第三人称·拉开`,text:`镜头留在空地点，人不在了`}]}),dance:K({name:`跟舞`,icon:`💃`,lighting:`主光跟着人走，背景不要抢`,camera:`身体跟拍，锁住轮廓，一次一个动作`,style:`舞蹈写实`,memory:`动作做到顶的那一拍定住轮廓`,beats:[{t:`0-2`,role:`起`,shot:`中全景·正面略侧·稳定器`,text:`先看清全身和场地，准备动`},{t:`2-5`,role:`承`,shot:`中景·侧面·跟拍`,text:`动作展开，镜头锁腰线和手脚`},{t:`5-8`,role:`转`,shot:`中近景·略低·跟拍`,text:`做到最清楚的一拍，不切镜`},{t:`8-10`,role:`合`,shot:`中景·正面·缓收`,text:`收势站住，轮廓还在`}]}),talk:K({name:`口播特写`,icon:`🎤`,frame:`9:16`,lighting:`脸前柔光，背景干净`,camera:`锁死近景，只允许极小呼吸感`,style:`竖屏口播写实`,memory:`说到重点时眼神停一下`,lookHint:`{subject}对着镜头说话，{scene}在身后虚一点。{lighting}。口型清楚，不烧字幕。镜头{camera}。`,physics:Le(`下颌和喉结随口型动，肩几乎不动`,`背景干净，不要第三人入画`,`皮肤有毛孔，衣服领口清楚`,`脸前柔光，眼睛里有一小块高光`),beats:[{t:`0-2`,role:`起`,shot:`近景·平视·固定`,text:`{subject}脸进画，先看清五官和{scene}`},{t:`2-5`,role:`承`,shot:`近景·平视·固定`,text:`开口{action}，口型清楚，不晃`},{t:`5-8`,role:`转`,shot:`特写·平视·微推`,text:`重点句，眼神停一下`},{t:`8-10`,role:`合`,shot:`近景·平视·固定`,text:`说完，表情收住`}]}),dialogue:K({name:`双人对谈`,icon:`💬`,lighting:`主光在说话的人脸上，听的人略暗半档`,camera:`过肩起，正反打各一次，口型对上`,style:`对话电影感写实`,memory:`开口那一拍，两人眼神对上`,constraint:`无字幕无BGM无变形；只这两个人，不烧对白文字`,lookHint:`{subject}在{scene}里{action}。两人面对面或斜侧。{lighting}。镜头{camera}。口型清楚，不烧字幕。`,physics:Le(`说话时下颌喉结动，听的人眨眼点头，不要大幅度比划`,`座位或桌面有接触，杯子衣袖可入画不抢`,`衣服有褶皱重量，皮肤不是塑料`,`主光打在说话的人脸上，听的人暗半档`),beats:[{t:`0-2`,role:`起`,shot:`双人中景·过肩·稳定器`,text:`先看清两个人和{scene}，谁坐哪边`},{t:`2-5`,role:`承`,shot:`过肩·听的人`,text:`听的人肩线和后脑切画面，对方开口{action}，口型清楚`},{t:`5-8`,role:`转`,shot:`近景·正反打`,text:`切到说话的人眼睛和嘴，只这一句`},{t:`8-10`,role:`合`,shot:`双人中景·定格`,text:`回到两人，反应收住，不添第三人`}]}),interview:K({name:`采访对谈`,icon:`🎙`,lighting:`被访者脸前柔光，提问者可以剪影`,camera:`过肩听问，被访者近景回答`,style:`纪实访谈写实`,memory:`被访者答到要点时眼神停一下`,constraint:`无字幕无BGM无变形；只这两个人，不烧对白文字`,lookHint:`{subject}在{scene}接受采访，正在{action}。{lighting}。镜头{camera}。口型清楚，不烧字幕。`,physics:Le(`被访者口型清楚，提问者只出肩或后脑`,`话筒或桌面可以入画，不要字幕条`,`衣服领口清楚，皮肤有纹理`,`主光在被访者眼睛里留高光`),beats:[{t:`0-2`,role:`起`,shot:`双人中景·过肩·稳定器`,text:`提问者过肩，先看清{subject}和{scene}`},{t:`2-5`,role:`承`,shot:`近景·被访者·固定`,text:`提问结束，{subject}开口{action}，口型清楚`},{t:`5-8`,role:`转`,shot:`特写·眼睛·微推`,text:`答到要点，眼神停一下`},{t:`8-10`,role:`合`,shot:`中近景·定格`,text:`说完，表情收住，提问者不出正脸`}]}),reveal:K({name:`由点到面`,icon:`🔍`,lighting:`先暗后亮，或焦点从局部拉到全景`,camera:`从细节拉开到能读的全身或全场`,style:`揭晓感写实`,memory:`拉开后第一次看清全貌的那一帧`,beats:[{t:`0-2`,role:`起`,shot:`特写·俯或侧·固定`,text:`只给一个局部，先不解释`},{t:`2-5`,role:`承`,shot:`近景·缓慢拉开`,text:`局部还在，周围开始进来`},{t:`5-8`,role:`转`,shot:`中景·拉开`,text:`看清这是谁、在哪`},{t:`8-10`,role:`合`,shot:`中全景·定格`,text:`全貌停住，不再加新信息`}]}),food:K({name:`食物升烟`,icon:`🍜`,seconds:`8`,lighting:`侧逆光把蒸汽照出来`,camera:`45度推近，可切到俯拍特写`,style:`食物广告写实`,memory:`蒸汽在光里成形的一拍`,beats:[{t:`0-2`,role:`起`,shot:`中近景·45度·固定`,text:`器皿静置，蒸汽刚起`},{t:`2-5`,role:`承`,shot:`近景·平视·慢推`,text:`推到食材质感，蒸汽变浓`},{t:`5-7`,role:`转`,shot:`特写·略俯·微摇`,text:`筷子或手入画一下，不挡主体`},{t:`7-8`,role:`合`,shot:`近景·45度·定格`,text:`手离开，蒸汽还在升`}]}),fight:K({name:`近身一招`,icon:`⚔`,lighting:`硬光切开动作，不要满屏特效`,camera:`中景跟住一招，不切第二个人`,style:`动作写实`,memory:`招式打满时衣摆或尘土翻起`,beats:[{t:`0-2`,role:`起`,shot:`中全景·侧面·稳定器`,text:`对峙或起势，先看清距离`},{t:`2-5`,role:`承`,shot:`中景·侧面·跟拍`,text:`蓄力，重心和手脚交代清楚`},{t:`5-8`,role:`转`,shot:`中近景·略低·跟拍`,text:`一招打满，只这一下`},{t:`8-10`,role:`合`,shot:`中景·侧面·定格`,text:`收势，尘土或衣摆落下`}]})},ze={metro:{name:`地铁钩子`,icon:`🚇`,subject:`地铁里的年轻人`,action:`突然抬头直视镜头`,scene:`晚高峰拥挤车厢`,lighting:`顶灯冷白，窗外城市光一闪一闪`,camera:`0.5 秒急推到眼睛`,style:`竖屏短视频写实`,quality:`720P 清晰`,constraint:`无字幕无BGM无变形无多余正脸`,seconds:`10`,frame:`9:16`,look:`二十出头，旧棒球帽檐压到眉骨，卫衣领口起球，耳机线从领口垂出来。车厢挤满肩膀，他起初低头看掌心屏幕的冷光。顶灯是冷白灯管，窗外灯火横着刮过去。`,memory:`第3秒：瞳孔里倒映一排灯管，帽檐阴影切开半张脸`,beats:[{t:`0-2`,role:`起`,shot:`近景·俯视·稳定器`,text:`只看见帽檐、鼻尖和发亮的手机，人群肩膀在晃，先不给正脸`},{t:`2-5`,role:`承`,shot:`特写·第三人称·急推`,text:`他猛地抬头，0.5 秒推到眼睛，瞳孔里一排灯管`},{t:`5-8`,role:`转`,shot:`近景·略仰·微持`,text:`对上镜头半秒，喉结动一下，车厢晃一下，窗外光从左扫到右`},{t:`8-10`,role:`合`,shot:`中近景·第三人称·定格`,text:`他又低下头，帽檐重新压住眼睛，只剩顶灯和晃动的肩膀`}],physics:{motion:`抬头用 0.4 秒，颈椎带动帽檐，耳机线延迟半拍甩起来`,env:`车厢横向微晃 2–3cm，窗外光斑速度约 15m/s 横扫`,material:`棉卫衣起球，帽檐尼龙发旧，手机玻璃反光率高`,optical:`顶灯 5600K 冷白，脸一半在帽檐阴影里，屏幕在下颌留一块青光`}},coat:{name:`风衣雨街`,icon:`🧥`,subject:`穿深色风衣的人`,action:`沿湿地面缓步走到转角停住`,scene:`雨后空街`,lighting:`霓虹倒影，远处一盏暖黄路灯`,camera:`侧面缓跟，结束停在半身`,style:`电影感写实`,quality:`720P 清晰`,constraint:`无字幕无BGM无抖动无多余人物`,seconds:`10`,frame:`16:9`,look:`深灰风衣下摆湿了一圈，肩线宽，看不清年纪。雨停了，柏油路面还反着红蓝霓虹。远处一盏钠灯把转角墙皮照成脏黄。没有第二个人。`,memory:`第8秒：停在转角，半身入画，风衣下摆还在滴水`,beats:[{t:`0-2`,role:`起`,shot:`中全景·侧面·稳定器`,text:`人从画面左边缘走进湿街，先看见倒影再看见腿`},{t:`2-5`,role:`承`,shot:`中景·侧面·缓跟`,text:`步频慢，鞋底揭开一层水膜，霓虹在水里碎开`},{t:`5-8`,role:`转`,shot:`中近景·侧面·缓跟`,text:`靠近转角，路灯暖黄压过霓虹，他放慢最后两步`},{t:`8-10`,role:`合`,shot:`半身·略侧·定格`,text:`在墙角停住，下摆滴两滴水，脸仍半隐在领子里`}],physics:{motion:`步速约 0.8m/s，转角刹车用两步，重心前倾再收回`,env:`积水 2–4mm，鞋底揭水有短暂镜面，随即碎成波纹`,material:`风衣棉混纺吸了水，下摆变重；柏油粗颗粒，反光不均`,optical:`霓虹在水里是长条高光，路灯 3200K 只照亮转角 3 米`}},cup:{name:`黑陶杯`,icon:`☕`,subject:`一只哑光黑陶瓷杯`,action:`蒸汽升起，手指入画轻轻转杯`,scene:`原木桌面浅景深`,lighting:`窗边柔光，杯口一圈轮廓光`,camera:`桌面平推到特写`,style:`商业静物`,quality:`720P 清晰`,constraint:`无字幕无BGM无变形无多余文字`,seconds:`8`,frame:`16:9`,look:`哑光黑陶，杯壁能看见拉坯细棱，杯口一圈薄釉。原木桌有浅刮痕。窗光从左侧进来，蒸汽在光里才看得见。`,memory:`第5秒：食指转动杯身，杯口轮廓光跟着走半圈`,beats:[{t:`0-2`,role:`起`,shot:`中近景·俯侧·固定`,text:`杯子静置，蒸汽刚从杯口冒出一缕`},{t:`2-5`,role:`承`,shot:`近景·平视·慢推`,text:`镜头贴着桌面推近，蒸汽变浓，能看见杯壁拉坯痕迹`},{t:`5-7`,role:`转`,shot:`特写·平视·微摇`,text:`手指入画，沿杯身转过 30 度，轮廓光在杯口走半圈`},{t:`7-8`,role:`合`,shot:`特写·平视·定格`,text:`手指离开，杯子停住，蒸汽还在升`}],physics:{motion:`转杯角速度很慢，约 15°/s；蒸汽上升 0.2m/s，遇光才显形`,env:`室内无风，蒸汽垂直；桌面微反光但不抢主体`,material:`陶体哑光反光率低，只有杯口釉面一条窄高光`,optical:`左侧窗光柔，杯口逆光一圈，背景原木虚成暖色块`}},rain:{name:`雨巷情绪`,icon:`🌧`,subject:`撑油纸伞的女子`,action:`抬头看雨，雨点滴在伞面`,scene:`青石板老巷`,lighting:`阴天漫射，地面湿反光`,camera:`过肩跟拍转微仰`,style:`雨巷电影感`,quality:`720P 清晰`,constraint:`无字幕无BGM无身份漂移`,seconds:`10`,frame:`16:9`,look:`藏青短袄，伞骨是老竹，伞面桐油发暗，边缘有一处修补。青石板缝里是积水，墙根返潮，墙上旧广告纸泡皱了。看不清五官，只能看见下颌和伞缘。`,memory:`第6秒：一滴雨打在伞面，油膜抖一下，她微微抬头`,beats:[{t:`0-2`,role:`起`,shot:`中全景·过肩·稳定器`,text:`先看见巷子和湿石板，人在伞下往里走`},{t:`2-5`,role:`承`,shot:`中景·过肩·跟拍`,text:`伞缘切画面上沿，雨丝斜着，脚步踩起浅水花`},{t:`5-8`,role:`转`,shot:`近景·微仰·慢动作`,text:`一滴雨打在伞面，她抬头，下巴和伞骨同时入画`},{t:`8-10`,role:`合`,shot:`中近景·微仰·定格`,text:`雨还在下，她把伞又低了一寸，继续往巷深处走`}],physics:{motion:`步速慢，抬头只有 10 度；伞面受击微颤，立刻复原`,env:`雨丝连续，石板缝积水反光，墙根返潮发暗`,material:`桐油伞面疏水，水珠滚向伞骨；短袄吸潮，袖口颜色更深`,optical:`阴天漫射，几乎无硬影，地面是唯一高光`}},night:{name:`城市夜跑`,icon:`🏃`,subject:`夜跑的人`,action:`沿江堤跑过，呼吸可见`,scene:`城市江边跑道`,lighting:`路灯暖黄切开冷蓝夜色`,camera:`侧面跟拍，结束急停`,style:`运动纪实`,quality:`720P 清晰`,constraint:`无字幕无BGM无多余路人特写`,seconds:`10`,frame:`16:9`,look:`深色跑衣，反光条只在路灯下亮一下。头发被汗贴在额角。江是一条冷色，桥灯远得像针。跑道是旧塑胶，接缝能看见。`,memory:`第8秒：急停，一口白气从嘴边散开，反光条亮一下`,beats:[{t:`0-2`,role:`起`,shot:`全景·侧面·稳定器`,text:`人从远处跑来，先是反光条两点，再看清身体`},{t:`2-5`,role:`承`,shot:`中景·侧面·跟拍`,text:`步频稳，臂摆小，路灯一盏盏从头顶过`},{t:`5-8`,role:`转`,shot:`中近景·侧面·跟拍`,text:`呼吸变重，嘴边开始冒白气，鞋底打在塑胶上`},{t:`8-10`,role:`合`,shot:`中近景·侧面·急停`,text:`他刹住，身体前倾再回正，白气散开，远处桥灯还在`}],physics:{motion:`配速均匀，急停两步刹住，惯性让上身前倾`,env:`江风从右侧来，白气被吹斜；塑胶接缝有轻微磕绊感`,material:`跑衣薄，反光条是细玻璃微珠；额角汗是小片，不是飞溅`,optical:`路灯 3200K 切开 7000K 夜空，脸只在灯下亮一帧`}},xianxia:{name:`仙侠一遁`,icon:`⚔`,subject:`青衣修士`,action:`转身遁入夜色，衣袂扬起后只剩空山`,scene:`空旷山道，远处孤灯`,lighting:`冷月光，山雾贴地`,camera:`缓推近再拉开`,style:`仙侠写实电影感`,quality:`720P 清晰`,constraint:`无字幕无BGM无变形无额外人物`,seconds:`10`,frame:`16:9`,look:`青衣洗白了，交领右衽，腰间一块没抛光的旧玉。人二十出头，鬓角有风霜，没有飘带和法术光。碎石土路一侧是断崖灌木，石龛里一盏豆油灯在抖。月光从薄云后头来，雾贴着地面走。`,memory:`第6秒：袖口一卷，人影被雾吞掉，只剩衣角在月色里翻一下`,beats:[{t:`0-2`,role:`起`,shot:`中全景·背面·稳定器`,text:`他背对镜头站在道心，灯在画面右后，先看清衣服和空山`},{t:`2-5`,role:`承`,shot:`中景·背面略侧·缓推`,text:`头微偏，旧玉碰着衣襟响一下，雾从脚踝往上爬`},{t:`5-8`,role:`转`,shot:`中近景·侧面·缓推`,text:`转身，袖口一卷，人影被雾吞掉，衣角在月色里翻一下`},{t:`8-10`,role:`合`,shot:`中全景·第三人称·拉开`,text:`镜头留在空道，灯还在抖，尘土落回地面，人没了`}],physics:{motion:`转身用一拍，衣摆因惯性晚半拍扬起；人影不是淡出，是被雾挡住`,env:`雾贴地，厚度到膝；豆油灯焰高约 1cm，被山风吹歪`,material:`旧棉青衣吸潮发沉，玉是哑光，碎石土路一踩就起细土`,optical:`月光 7000K 冷，灯 2700K 只照亮龛前一小圈，没有剑光`}}},Be={...Re,...ze},Ve=[{re:/地铁|车厢/,src:`冷白顶灯`},{re:/月|夜色|空山|山道|仙/,src:`冷月光`},{re:/孤灯|豆油|茶馆|油灯/,src:`暖油灯`},{re:/雨巷|青石|油纸|阴天/,src:`阴天漫射`},{re:/雨街|霓虹|湿街/,src:`霓虹倒影`},{re:/路灯|江堤|夜跑/,src:`暖黄路灯`},{re:/窗|书房|桌面|原木/,src:`窗边柔光`}],He=[`硬顶光`,`冷白顶灯`,`冷月光`,`暖油灯`,`暖黄路灯`,`霓虹倒影`,`阴天漫射`,`窗边柔光`,`侧窗柔光`,`环境光`,`脸前柔光`,`逆光`,`冷环境光`];function Ue(e=``,t=``){let n=`${e} ${t}`;for(let{re:e,src:t}of Ve)if(e.test(n))return t;return``}function We(e){let t=String(e||``).trim();if(!t)return{source:``,shape:``};if(/主光|说话|听的人|被访者/.test(t))return{source:``,shape:t};for(let e of He)if(t.startsWith(e))return{source:e,shape:t.slice(e.length).replace(/^[，,\s]+/,``).trim()};return{source:t,shape:``}}function Ge(e,t,n){return!e&&!t?n||`光线有方向`:t?e?t.startsWith(`切开`)?`${e}${t}`:`${e}，${t.replace(/^有/,``)}`:t:e}function Ke(e=``,t=``){let n=`${e} ${t}`;return/山道|空山|仙|青衣|古装/.test(n)?`古装布料和山道要能认`:/地铁|车厢/.test(n)?`车厢顶灯和人群肩膀要能认`:/雨巷|青石|油纸/.test(n)?`湿石板和伞面要能认`:/茶馆/.test(n)?`茶馆桌椅和衣袖要能认`:``}function qe(e,t={}){if(!e)return{lighting:``,camera:``,style:``,constraint:``,seconds:`10`,frame:`16:9`};let n=e.camera||`一次一个运镜`,r=e.constraint||`无字幕无BGM无变形`,i=e.seconds||`10`,a=e.frame||`16:9`;if(t.lightingLocked&&String(t.lighting||``).trim())return{lighting:t.lighting,camera:n,style:e.style||`写实`,constraint:r,seconds:i,frame:a};let o=We(e.lighting),s=Ge(Ue(t.scene,t.subject)||o.source,o.shape,e.lighting),c=Ke(t.scene,t.subject),l=e.style||`写实`;return{lighting:s,camera:n,style:c&&!l.includes(c.slice(0,2))?`${l}，${c}`:l,constraint:r,seconds:i,frame:a}}function Je(e){return String(e||``).split(/[，,]/)[0].trim()||e}function Ye(e){return/遁|离开|走远|离场|只剩/.test(e)}function Xe(e,t){let n=`${(e==null?void 0:e.name)||``}${JSON.stringify((e==null?void 0:e.beats)||[])}${t||``}`;return/对白|口播|采访|一问一答|正反打|过肩/.test(n)}function Ze(e,t){return/山道|空山|雾|孤灯/.test(e)?`雾贴地，脚下碎石起细土，远处灯焰被风吹歪`:/地铁|车厢/.test(e)?`车厢横向微晃，窗外光斑横扫`:/雨巷|青石|油纸/.test(e)?`雨丝连续，石板缝积水反光`:/茶馆/.test(e)?`座位或桌面有接触，蒸汽可见`:/雨街|霓虹|湿/.test(e)?`积水揭起一层水膜，霓虹在水里碎开`:t||`环境和人有接触`}function Qe(e){return[`${e.subject}在${e.scene}。正在${e.action}。`,`${e.lighting}。`,/急推|先藏正脸/.test(e.camera)?`先不给正脸。`:``,`镜头${e.camera}。`,/急推/.test(e.camera)?`眼睛里要有高光。`:``,`${e.style}。能看清衣服料子、光的方向和地点质感。`].filter(Boolean).join(``)}function $e(e,t){let n=Array.isArray(e==null?void 0:e.beats)&&e.beats.length?e.beats:[{t:`0-2`,role:`起`,shot:`中全景·稳定器`},{t:`2-5`,role:`承`,shot:`中景·跟拍`},{t:`5-8`,role:`转`,shot:`近景`},{t:`8-10`,role:`合`,shot:`中景·缓收`}];if(Xe(e,t.action))return n.map(e=>({...e,shot:String(e.shot||``).replace(/\{(\w+)\}/g,(e,n)=>t[n]??``),text:String(e.text||``).replace(/\{(\w+)\}/g,(e,n)=>t[n]??``)}));let r=Je(t.action),i=Ye(t.action),a=/急推|先藏正脸/.test(t.camera);return n.map((e,n)=>{let o;return o=n===0?a?`先不给正脸，只给${t.subject}的衣袖和${t.scene}，${r}还没做完`:`先看清${t.subject}和${t.scene}，${r}还没做完，衣服料子清楚`:n===1?a?`0.5秒推到眼睛，开始${t.action}`:`${t.action}展开，镜头按${t.camera}走`:n===2?i?`${r}做到最清楚，人影被环境吞掉`:`${r}做到最清楚的一拍，这是记忆点`:i?`${t.scene}还在，人不在了`:`动作收住，停在还能读的一帧，不另加人物`,{...e,text:o}})}function et(e,t){let n=(e==null?void 0:e.physics)||{},r=`${Je(t.action)}一次做完，衣摆因惯性晚半拍`;return n.motion&&!/抬头或转脸|帽檐/.test(n.motion)&&(r=`${r}。${n.motion}`),{motion:r,env:Ze(t.scene,n.env),material:n.material&&!/帽檐/.test(n.material)?n.material:`衣服有重量和褶皱，不要塑料光`,optical:t.lighting}}function tt(e,t,n){if(String(n||``).trim())return String(n).trim();let r=Je(t.action);return Ye(t.action)?`${r}最清楚的那一拍`:e!=null&&e.memory&&!/眼睛|镜头/.test(e.memory)?String(e.memory).replace(/\{(\w+)\}/g,(e,n)=>t[n]??``):`${r}最清楚的那一拍`}function nt(e,t={}){let n=qe(e,t),r=String(t.subject||``).trim()||`一个人`,i=String(t.action||``).trim()||`做一个清楚的动作`,a=String(t.scene||``).trim()||`一个可辨认的地点`,o=String(t.lighting||``).trim()||n.lighting,s=String(t.camera||``).trim()||n.camera,c=String(t.style||``).trim()||n.style,l={subject:r,action:i,scene:a,lighting:o,camera:s,style:c};return{...n,lighting:o,camera:s,style:c,look:Qe(l),beats:$e(e,l),physics:et(e,l),memory:tt(e,l,t.memory)}}function rt(e,t){return String(e||``).replace(/\{(\w+)\}/g,(e,n)=>t[n]??``)}function it(...e){for(let t of e){let e=String(t??``).trim();if(e)return e}return``}function at(e,t){return typeof e==`string`?rt(e,t):(e||[]).map(e=>({...e,shot:rt(e.shot,t),text:rt(e.text,t)}))}function ot(e){return typeof e==`string`?e:(e||[]).map(e=>`[${e.t}秒 ${e.role}] ${e.shot} | ${e.text}`).join(`
`)}function st(e){return e?[`- 主体运动：${e.motion}`,`- 环境交互：${e.env}`,`- 材质：${e.material}`,`- 光学：${e.optical}`].join(`
`):``}function ct(e,t){if(e!=null&&e.lookHint)return rt(e.lookHint,t);if(e!=null&&e.look){let n=e.look;return t.subject&&e.subject&&t.subject!==e.subject&&(n=n.replaceAll(e.subject,t.subject)),n}return`${t.subject}在${t.scene}${t.action}。${t.lighting}。镜头${t.camera}。${t.style}。能看清衣服料子、光的方向和地点质感。`}function lt(e){return e?[`subject`,`action`,`scene`].some(t=>String(e[t]||``).trim()):!1}function ut(e,t){return lt(e)?[`subject`,`action`,`scene`].some(n=>{let r=String(t[n]??``).trim();return r&&r!==String(e[n]||``).trim()}):!1}function dt(e={}){let t=e.card||Be[e.sceneKey]||null,n=ut(t,e),r=it(e.subject,t==null?void 0:t.subject,`一个人`),i=it(e.action,t==null?void 0:t.action,`做一个清楚的动作`),a=it(e.scene,t==null?void 0:t.scene,`一个可辨认的地点`),o=!!String(e.lighting??``).trim(),s=nt(t,{subject:r,action:i,scene:a,lighting:e.lighting,camera:e.camera,style:e.style,lightingLocked:o,memory:e.memory}),c={subject:r,action:i,scene:a,lighting:o?it(e.lighting):it(s.lighting,t==null?void 0:t.lighting,`自然光`),camera:it(e.camera,s.camera,t==null?void 0:t.camera,`固定机位`),style:it(e.style,s.style,t==null?void 0:t.style,`写实`)},l=it(e.quality,t==null?void 0:t.quality,`720P 清晰`),u=it(e.constraint,t==null?void 0:t.constraint,`无字幕无BGM无变形`),d=it(e.seconds,t==null?void 0:t.seconds,`10`),f=it(e.frame,t==null?void 0:t.frame,`16:9`),p=lt(t)&&!n,m=it(e.memory),h=n&&(!m||m===(t==null?void 0:t.memory))?s.memory:it(m,p?t==null?void 0:t.memory:s.memory,s.memory),g=p?ct(t,c):s.look,_=at(it(e.beats)||p&&(t==null?void 0:t.beats)||s.beats,c),v=p?t==null?void 0:t.physics:s.physics;if(e.richness===`lite`)return`${g} ${c.action}。${c.lighting}。镜头${c.camera}。核心记忆点：${h}。${u}。时长${d}秒，画幅${f}，${l}。`;let y=[`【总览】${g}`,`【记忆点】${h}`,`【时间轴】\n${ot(_)}`],b=st(v);return b&&y.push(`【物理】\n${b}`),y.push(`【锁定】${u}；身份与服装不漂移；一次一个主要运镜。`),y.push(`【规格】时长${d}秒，画幅${f}，${l}。`),y.join(`
`)}var ft=Object.keys(Re),pt=Object.keys(ze),mt=Re.free,ht=({label:e,children:t})=>(0,W.jsxs)(`div`,{children:[(0,W.jsx)(`label`,{className:`block text-[11px] text-pi-dim2 mb-1 tracking-wide`,children:e}),t]});function gt({onUsePrompt:e,onSpecChange:t}){let[n,r]=(0,U.useState)(`free`),[a,o]=(0,U.useState)(``),[s,c]=(0,U.useState)(``),[l,u]=(0,U.useState)(``),[d,f]=(0,U.useState)(mt.lighting),[p,m]=(0,U.useState)(mt.camera),[h,g]=(0,U.useState)(mt.style),[_,v]=(0,U.useState)(mt.constraint),[b,x]=(0,U.useState)(mt.seconds),[S,C]=(0,U.useState)(mt.frame),[w,T]=(0,U.useState)(``),[E,D]=(0,U.useState)(``),[k,A]=(0,U.useState)(`standard`),[j,M]=(0,U.useState)(``),[N,P]=(0,U.useState)(``),[F,I]=(0,U.useState)(``),L=(0,U.useRef)({lighting:mt.lighting,camera:mt.camera,style:mt.style,memory:``}),ee=e=>{f(e.lighting),m(e.camera),g(e.style),v(e.constraint),x(e.seconds),C(e.frame),L.current={...L.current,lighting:e.lighting,camera:e.camera,style:e.style},t==null||t({seconds:e.seconds,frame:e.frame})},te=e=>{let t=Re[e];if(!t)return;r(e),T(``);let n=nt(t,{subject:a,action:s,scene:l});ee(n),D(n.memory),L.current={...L.current,memory:n.memory}},ne=e=>{let t=ze[e];t&&(r(e),o(t.subject),c(t.action),u(t.scene),D(t.memory||``),T(``),ee({lighting:t.lighting,camera:t.camera,style:t.style,constraint:t.constraint,seconds:t.seconds,frame:t.frame}))},R=e=>{let t=Re[n];if(!t||d!==L.current.lighting)return;let r=nt(t,{subject:e.subject??a,action:e.action??s,scene:e.scene??l});f(r.lighting),g(r.style),(!E||E===L.current.memory)&&D(r.memory),L.current={...L.current,lighting:r.lighting,style:r.style,memory:r.memory}},re=(0,U.useMemo)(()=>dt({sceneKey:n,subject:a,action:s,scene:l,lighting:d,camera:p,style:h,quality:`720P 清晰`,constraint:_,seconds:b,frame:S,richness:k,beats:w,memory:E}),[n,a,s,l,d,p,h,_,b,S,k,w,E]);return(0,W.jsxs)(`div`,{className:`space-y-4`,children:[(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-3`,children:[(0,W.jsxs)(`div`,{children:[(0,W.jsx)(`h3`,{className:`text-[13px] font-semibold text-pi-text mb-1`,children:`运镜骨架`}),(0,W.jsx)(`p`,{className:`text-[11px] text-pi-dim2 mb-2`,children:`只改怎么拍和画幅，不改你写的人。`}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1.5`,children:ft.map(e=>(0,W.jsxs)(`button`,{type:`button`,onClick:()=>te(e),className:`px-2.5 min-h-11 rounded-full text-[11px] chip border transition-colors duration-fast ${n===e?`chip-pill is-on font-medium`:`chip-pill is-off`}`,children:[Re[e].icon,` `,Re[e].name]},e))})]}),(0,W.jsxs)(`div`,{children:[(0,W.jsx)(`h3`,{className:`text-[13px] font-semibold text-pi-text mb-1`,children:`示例成稿`}),(0,W.jsx)(`p`,{className:`text-[11px] text-pi-dim2 mb-2`,children:`参考片，点了会换主体和场景。`}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1.5`,children:pt.map(e=>(0,W.jsxs)(`button`,{type:`button`,onClick:()=>ne(e),className:`px-2.5 min-h-11 rounded-full text-[11px] chip border transition-colors duration-fast ${n===e?`chip-pill is-on font-medium`:`chip-pill is-off`}`,children:[ze[e].icon,` `,ze[e].name]},e))})]})]}),(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-3`,children:[(0,W.jsx)(`h3`,{className:`text-[13px] font-semibold text-pi-text`,children:`镜头卡 · 主体 / 动作 / 场景`}),(0,W.jsx)(ht,{label:`主体`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:a,onChange:e=>{o(e.target.value),R({subject:e.target.value})}})}),(0,W.jsx)(ht,{label:`动作`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:s,onChange:e=>{c(e.target.value),R({action:e.target.value})}})}),(0,W.jsx)(ht,{label:`场景`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:l,onChange:e=>{u(e.target.value),R({scene:e.target.value})}})}),(0,W.jsxs)(`div`,{className:`grid grid-cols-2 gap-2`,children:[(0,W.jsx)(ht,{label:`光影`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:d,onChange:e=>f(e.target.value)})}),(0,W.jsx)(ht,{label:`运镜`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:p,onChange:e=>m(e.target.value)})})]}),(0,W.jsx)(ht,{label:`风格`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:h,onChange:e=>g(e.target.value)})}),(0,W.jsx)(ht,{label:`约束`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:_,onChange:e=>v(e.target.value)})}),(0,W.jsxs)(`div`,{className:`grid grid-cols-2 gap-2`,children:[(0,W.jsx)(ht,{label:`时长`,children:(0,W.jsx)(i,{className:`input-pi !py-2 text-[12px] min-h-11`,value:b,onChange:e=>{x(e.target.value),t==null||t({seconds:e.target.value,frame:S})},children:[`5`,`8`,`10`,`12`].map(e=>(0,W.jsxs)(`option`,{value:e,children:[e,` 秒`]},e))})}),(0,W.jsx)(ht,{label:`画幅`,children:(0,W.jsxs)(i,{className:`input-pi !py-2 text-[12px] min-h-11`,value:S,onChange:e=>{C(e.target.value),t==null||t({seconds:b,frame:e.target.value})},children:[(0,W.jsx)(`option`,{value:`16:9`,children:`横版 16:9`}),(0,W.jsx)(`option`,{value:`9:16`,children:`竖版 9:16`})]})})]}),(0,W.jsx)(`div`,{className:`flex gap-1.5`,children:[[`lite`,`精简`],[`standard`,`标准`]].map(([e,t])=>(0,W.jsx)(`button`,{type:`button`,onClick:()=>A(e),className:`px-2.5 py-1 rounded-full text-[11px] chip border ${k===e?`chip-pill is-on`:`chip-pill is-off`}`,children:t},e))}),k===`standard`&&(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(ht,{label:`记忆点`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:E,onChange:e=>D(e.target.value),placeholder:`第几秒看见什么`})}),(0,W.jsx)(ht,{label:`时间轴（可改）`,children:(0,W.jsx)(`textarea`,{className:`input-pi text-[12px] min-h-[72px] resize-none`,rows:2,placeholder:`空着就用镜头卡的起承转合`,value:w,onChange:e=>T(e.target.value)})})]}),(0,W.jsx)(ht,{label:`一句话灵感`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,placeholder:`谁、在哪、做什么。空着就按当前格子扩写。`,value:j,onChange:e=>M(e.target.value)})}),(0,W.jsx)(Ae,{kind:`video`,idea:j||[a,s,l].filter(Boolean).join(`，`),draft:re,onFilled:({prompt:t,fields:r})=>{let i={subject:(r==null?void 0:r.subject)||a,action:(r==null?void 0:r.action)||s,scene:(r==null?void 0:r.scene)||l};r!=null&&r.subject&&o(r.subject),r!=null&&r.action&&c(r.action),r!=null&&r.scene&&u(r.scene);let d=nt(Re[n]||Be[n],i),p=(r==null?void 0:r.lighting)||d.lighting,h=(r==null?void 0:r.camera)||d.camera,_=(r==null?void 0:r.style)||d.style;f(p),m(h),g(_),L.current={lighting:p,camera:h,style:_,memory:(r==null?void 0:r.memory)||d.memory},D((r==null?void 0:r.memory)||d.memory),r!=null&&r.beats&&T(r.beats),P(t),e==null||e(t)}})]}),(0,W.jsxs)(`button`,{type:`button`,onClick:()=>{P(re),e==null||e(re),t==null||t({seconds:b,frame:S})},className:`w-full py-3 min-h-11 rounded-pi-lg bg-gradient-to-r from-pi-accent to-pi-accent2 text-white font-semibold text-sm tracking-wider hover:brightness-110 transition-colors duration-fast`,children:[(0,W.jsx)(O,{className:`w-4 h-4 inline mr-2`}),`生成提示词`]}),N&&(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-3`,children:[(0,W.jsxs)(`div`,{className:`flex items-center justify-between`,children:[(0,W.jsx)(`span`,{className:`text-[13px] font-semibold text-pi-text`,children:`生成结果`}),(0,W.jsxs)(`div`,{className:`flex items-center gap-1.5`,children:[e&&(0,W.jsx)(`button`,{type:`button`,onClick:()=>e(N),className:`btn-tool text-xs`,children:`填入出片框`}),(0,W.jsx)(`button`,{type:`button`,onClick:async()=>{if(N)try{await navigator.clipboard.writeText(N),I(`1`),setTimeout(()=>I(``),1500)}catch{}},className:`btn-tool text-xs inline-flex items-center gap-1.5`,children:F?(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(y,{className:`w-3.5 h-3.5 text-emerald-400`}),`已复制`]}):(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(he,{className:`w-3.5 h-3.5`}),`复制`]})})]})]}),(0,W.jsx)(`pre`,{className:`bg-black/30 rounded-pi-md p-3 text-[12px] text-pi-dim whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto font-mono`,children:N})]})]})}var _t=[[`TitleSlide`,`封面页`],[`SectionHeader`,`章节页`],[`TitleAndContent`,`标题+内容`],[`TwoColumnText`,`双栏文本`],[`ContentWithCaption`,`图文说明`],[`BulletList`,`要点列表`],[`BlankSlide`,`空白页`]];function vt({jsonPath:e,initialSlides:t,onRebuilt:n}){let[r,a]=(0,U.useState)(()=>t.map(e=>({layout:e.layout||`BulletList`,title:e.title||``,content:Array.isArray(e.content)?[...e.content]:[]}))),[o,s]=(0,U.useState)(!1),[l,u]=(0,U.useState)(``),d=(0,U.useMemo)(()=>JSON.stringify(r)!==JSON.stringify(t),[r,t]),f=(e,t)=>a(n=>n.map((n,r)=>r===e?{...n,...t}:n)),p=r.findIndex(e=>!e.title.trim());return(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-2`,children:[(0,W.jsxs)(`div`,{className:`flex items-center gap-2`,children:[(0,W.jsx)(`span`,{className:`text-xs font-semibold text-pi-text`,children:`大纲预览 · 可编辑`}),(0,W.jsxs)(`span`,{className:`text-[10px] text-pi-dim2`,children:[r.length,` 页`,d?` · 有改动`:``]}),(0,W.jsxs)(`span`,{className:`ml-auto flex items-center gap-2`,children:[l&&(0,W.jsx)(`span`,{className:`text-[11px] text-red-400 truncate max-w-56`,title:l,children:l}),(0,W.jsxs)(`button`,{className:`btn-primary text-[11px] px-3 py-1.5 inline-flex items-center gap-1.5 disabled:opacity-50`,disabled:o||p>=0,onClick:async()=>{if(!(o||p>=0)){s(!0),u(``);try{let t=await c.rebuildPptx({jsonPath:e,slides:r},{timeoutMs:12e4});t.ok&&n(t.file)}catch(e){u(String((e==null?void 0:e.message)||e).slice(0,200))}finally{s(!1)}}},title:p>=0?`第 ${p+1} 页标题为空`:`用修改后的大纲重新生成 .pptx（本地秒级）`,children:[o?(0,W.jsx)(S,{className:`w-3.5 h-3.5 animate-spin`}):(0,W.jsx)(R,{className:`w-3.5 h-3.5`}),o?`重建中…`:`重新生成 PPTX`]})]})]}),(0,W.jsx)(`div`,{className:`space-y-2 max-h-[26rem] overflow-y-auto pr-1`,children:r.map((e,t)=>(0,W.jsxs)(`div`,{className:`rounded-pi-md border p-2.5 space-y-2 ${e.title.trim()?`border-pi-border-soft`:`border-red-500/40`} bg-pi-bg2/40`,children:[(0,W.jsxs)(`div`,{className:`flex items-center gap-2`,children:[(0,W.jsx)(`span`,{className:`w-5 h-5 rounded-pi-sm bg-pi-bg3 text-[10px] font-mono font-bold flex items-center justify-center text-pi-dim flex-shrink-0`,children:t+1}),(0,W.jsx)(i,{className:`input-pi !py-1 text-[11px] w-28`,value:e.layout,onChange:e=>f(t,{layout:e.target.value}),children:_t.map(([e,t])=>(0,W.jsx)(`option`,{value:e,children:t},e))}),(0,W.jsx)(`span`,{className:`text-[10px] text-pi-dim2 hidden sm:inline font-mono`,children:e.layout}),(0,W.jsx)(`button`,{className:`ml-auto touch-hit p-1 text-pi-dim2 hover:text-pi-red`,title:`删除此页`,onClick:()=>a(e=>e.filter((e,n)=>n!==t)),children:(0,W.jsx)(te,{className:`w-3.5 h-3.5`})})]}),(0,W.jsx)(`input`,{className:`input-pi !py-1.5 text-[12px] font-medium`,placeholder:`页标题（必填）`,value:e.title,onChange:e=>f(t,{title:e.target.value})}),(0,W.jsxs)(`div`,{className:`space-y-1`,children:[e.content.map((n,r)=>(0,W.jsxs)(`div`,{className:`flex items-center gap-1.5`,children:[(0,W.jsx)(`span`,{className:`w-1 h-1 rounded-full bg-pi-dim2 flex-shrink-0`}),(0,W.jsx)(`input`,{className:`input-pi !py-1 text-[11px]`,placeholder:`要点`,value:n,onChange:n=>f(t,{content:e.content.map((e,t)=>t===r?n.target.value:e)})}),(0,W.jsx)(`button`,{className:`touch-hit p-0.5 text-pi-dim2 hover:text-pi-red flex-shrink-0`,title:`删要点`,onClick:()=>f(t,{content:e.content.filter((e,t)=>t!==r)}),children:(0,W.jsx)(te,{className:`w-3 h-3`})})]},r)),(0,W.jsxs)(`button`,{className:`text-[10px] text-pi-dim2 hover:text-pi-accent inline-flex items-center gap-0.5 px-1`,onClick:()=>f(t,{content:[...e.content,``]}),children:[(0,W.jsx)(I,{className:`w-3 h-3`}),`要点`]})]})]},t))}),(0,W.jsxs)(`button`,{className:`text-[11px] text-pi-dim hover:text-pi-accent inline-flex items-center gap-1 px-1`,onClick:()=>a(e=>[...e,{layout:`BulletList`,title:``,content:[``]}]),children:[(0,W.jsx)(I,{className:`w-3.5 h-3.5`}),`添加一页`]})]})}function yt({kind:e}){var t,n;let[r,a]=(0,U.useState)(``),[o,s]=(0,U.useState)(10),[u,d]=(0,U.useState)(`专业商务`),[f,p]=(0,U.useState)(``),[m,h]=(0,U.useState)(``),[g,v]=(0,U.useState)(!1),[y,b]=(0,U.useState)([]),[x,S]=(0,U.useState)([]),[T,E]=(0,U.useState)([]),D=(0,U.useRef)(null),[O,k]=(0,U.useState)(null),[A,j]=(0,U.useState)(`html`),[N,P]=(0,U.useState)(`navy`),[F,I]=(0,U.useState)(null),L=(0,U.useRef)(null),[ee,te]=(0,U.useState)(``),[ne,R]=(0,U.useState)(``),re=_(`ppt-history`,()=>c.pptHistory(),{revalidateOnFocus:!1}),ie=_(`ppt-themes`,()=>c.pptThemes(),{revalidateOnFocus:!1}),[ae,oe]=(0,U.useState)(!1),[ce,le]=(0,U.useState)(``),[ue,de]=(0,U.useState)(``),[fe,pe]=(0,U.useState)(!1),me=((t=ie.data)==null?void 0:t.themes)||[{key:`navy`,label:`商务深蓝`},{key:`magazine`,label:`杂志暖调`},{key:`dark`,label:`暗色科技`},{key:`riso`,label:`单色 Riso`}],he=async()=>{if(!(fe||!ce.trim())){pe(!0);try{var e,t,n;let r=await c.distillTheme({url:ce.trim(),name:ue.trim()});ve(`· 已提炼主题「${r.label}」（bg ${(e=r.tokens)==null?void 0:e.bg} / accent ${(t=r.tokens)==null?void 0:t.accent}），已入库可选用`),await((n=ie.mutate)==null?void 0:n.call(ie)),P(r.key),oe(!1),le(``),de(``)}catch(e){ve(`[提炼失败] `+((e==null?void 0:e.message)||String(e)))}finally{pe(!1)}}},ge=async e=>{let t=e.json||``;if(!(!t||ee)){te(e.id),R(``);try{var n;let i=(((n=e.file)==null?void 0:n.path)||t).split(`/`).slice(0,-1).join(`/`);if(i.includes(`/ppthtml-`)){var r;let t=await c.galleryDeck(i);if(!((r=t.pages)!=null&&r.length))throw Error(`设计稿没有可预览页面`);j(`html`),k(null),I(t),ve(`[往期] 已载入设计稿：${e.theme||e.id}`);return}let a=await fetch(l(`/api/ws/file?path=${encodeURIComponent(t)}`));if(!a.ok)throw Error(`读取历史失败（${a.status}）`);let o=await a.json(),s=Array.isArray(o)?o:o==null?void 0:o.slides;if(!Array.isArray(s)||!s.length)throw Error(`历史大纲为空或格式不受支持`);j(`classic`),I(null),k({jsonPath:t,slides:s}),ve(`[往期] 已载入经典 PPT 大纲：${e.theme||e.id}`)}catch(e){R(`载入失败：${String((e==null?void 0:e.message)||e).slice(0,120)}`)}finally{te(``)}}},_e=Ee(`pi_workshop_model_ppt`),ve=e=>b(t=>[...t.slice(-200),e]);return(0,W.jsxs)(`div`,{className:`space-y-4`,children:[(0,W.jsx)(w,{}),(((n=re.data)==null||(n=n.entries)==null?void 0:n.length)??0)>0&&(0,W.jsxs)(`div`,{className:`space-y-1.5`,children:[(0,W.jsxs)(`div`,{className:`flex items-center gap-1.5 flex-wrap text-[11px]`,children:[(0,W.jsx)(M,{className:`w-3.5 h-3.5 text-pi-dim2`}),(0,W.jsx)(`span`,{className:`text-pi-dim2`,children:`往期：`}),re.data.entries.slice(0,5).map(e=>{var t,n,r;let i=String(((t=e.file)==null?void 0:t.path)||e.json||``).includes(`/ppthtml-`);return(0,W.jsx)(`button`,{disabled:!e.json||!!ee,className:`px-2 py-1 rounded-pi-pill bg-pi-bg2/60 border border-pi-border-soft text-pi-dim hover:text-pi-text hover:border-pi-accent/40 transition-colors truncate max-w-48 disabled:opacity-50`,title:e.json?i?`载入设计稿预览`:`载入大纲可再编辑重建`:`无大纲快照`,onClick:()=>e.json&&ge(e),children:ee===e.id?`载入中…`:(0,W.jsxs)(W.Fragment,{children:[(n=e.theme)==null?void 0:n.slice(0,14),((r=e.theme)==null?void 0:r.length)>14?`…`:``]})},e.id)})]}),ne&&(0,W.jsx)(`div`,{className:`text-[11px] text-pi-red px-1`,role:`alert`,children:ne})]}),(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-3`,children:[(0,W.jsx)(`input`,{className:`input-pi text-[13px] min-h-11`,placeholder:`PPT 主题，如：Q3 产品复盘汇报`,value:r,onChange:e=>a(e.target.value)}),A===`html`&&(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center gap-2`,children:[(0,W.jsx)(`input`,{className:`input-pi text-[13px] min-h-11 w-full sm:w-40`,placeholder:`动词，如：对照`,value:m,onChange:e=>h(e.target.value),maxLength:8}),(0,W.jsx)(Ae,{kind:`html`,idea:r,onFilled:({fields:e})=>{e!=null&&e.verb&&h(e.verb)}}),(0,W.jsx)(`span`,{className:`text-[11px] text-pi-dim2`,children:`整套一个动作。空着会按主题推断。`})]}),(0,W.jsxs)(`div`,{className:`grid grid-cols-1 sm:flex sm:flex-wrap gap-2`,children:[(0,W.jsxs)(`label`,{className:`text-xs text-pi-dim flex flex-col sm:flex-row sm:items-center gap-1.5`,children:[`页数`,(0,W.jsx)(`input`,{type:`number`,min:3,max:25,className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-20`,value:o,onChange:e=>s(+e.target.value)})]}),(0,W.jsxs)(`label`,{className:`text-xs text-pi-dim flex flex-col sm:flex-row sm:items-center gap-1.5`,children:[`风格`,(0,W.jsxs)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-28`,value:u,onChange:e=>d(e.target.value),children:[(0,W.jsx)(`option`,{children:`专业商务`}),(0,W.jsx)(`option`,{children:`学术汇报`}),(0,W.jsx)(`option`,{children:`简约科技`}),(0,W.jsx)(`option`,{children:`创意活泼`}),(0,W.jsx)(`option`,{children:`国风典雅`})]})]}),(0,W.jsxs)(`label`,{className:`text-xs text-pi-dim flex flex-col sm:flex-row sm:items-center gap-1.5`,children:[`受众`,(0,W.jsx)(`input`,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-32`,placeholder:`可选`,value:f,onChange:e=>p(e.target.value)})]}),(0,W.jsx)(De,{value:_e.value,onChange:_e.set,textModels:_e.textModels})]}),ae&&(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center gap-2 text-xs`,children:[(0,W.jsx)(`span`,{className:`text-pi-dim2`,children:`提炼：`}),(0,W.jsx)(`input`,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:flex-1`,placeholder:`粘贴喜欢的网页 URL…`,value:ce,onChange:e=>le(e.target.value)}),(0,W.jsx)(`input`,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-28`,placeholder:`主题名（可选）`,value:ue,onChange:e=>de(e.target.value)}),(0,W.jsx)(`button`,{className:`btn-primary text-xs px-3 min-h-11 w-full sm:w-auto disabled:opacity-50`,disabled:fe||!ce.trim(),onClick:he,children:fe?`提炼中…`:`生成模板`})]}),(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center gap-2`,children:[(0,W.jsx)(`div`,{className:`inline-flex rounded-pi-md border border-pi-border-soft overflow-hidden w-full sm:w-auto`,children:[[`html`,`设计稿`],[`classic`,`经典 PPT`]].map(([e,t])=>(0,W.jsx)(`button`,{onClick:()=>j(e),className:`flex-1 sm:flex-none min-h-11 px-3 text-[11px] transition-colors ${A===e?`bg-pi-accent text-pi-on-accent font-medium`:`text-pi-dim hover:text-pi-text hover:bg-pi-bg-hover`}`,children:t},e))}),A===`html`&&(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center gap-2`,children:[(0,W.jsxs)(`label`,{className:`text-xs text-pi-dim flex flex-col sm:flex-row sm:items-center gap-1.5`,children:[`模板`,(0,W.jsx)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-32`,value:N,onChange:e=>P(e.target.value),children:me.map(e=>(0,W.jsxs)(`option`,{value:e.key,children:[e.label,(e.builtin,``)]},e.key))})]}),(0,W.jsx)(`button`,{className:`min-h-11 text-[11px] px-3 rounded-pi-md border border-dashed border-pi-border-soft text-pi-dim hover:text-pi-accent hover:border-pi-accent/50 transition-colors w-full sm:w-auto`,onClick:()=>oe(e=>!e),title:`从喜欢的网页提取配色与字体，生成新模板`,children:`从网址提炼模板`})]})]})]}),(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center gap-2`,children:[g?(0,W.jsx)(`button`,{className:`min-h-11 w-full sm:w-auto px-4 rounded-pi-md bg-red-500/90 text-white text-xs font-medium`,onClick:()=>{var e,t;(e=D.current)==null||e.call(D),(t=L.current)==null||t.call(L),v(!1),ve(`[已手动停止]`)},children:`停止`}):(0,W.jsx)(`button`,{className:`btn-primary text-xs px-4 min-h-11 w-full sm:w-auto`,onClick:A===`html`?()=>{if(g||!r.trim())return;v(!0),b([]),S([]),E([]),I(null),k(null);let e={theme:r.trim(),pages:o,themeKey:N,audience:f,verb:m.trim(),model:_e.value};L.current=c.runHtml(e,e=>{let t=e.data||{};switch(e.type){case`note`:ve(`· `+(t.text||``));break;case`tool`:E(e=>{var n,r,i;return[...e,{id:t.id||`t`+Date.now(),name:t.name||`tool`,args:String(((n=t.args)==null?void 0:n.command)||((r=t.args)==null?void 0:r.path)||((i=t.args)==null?void 0:i.prompt)||``).slice(0,100)||JSON.stringify(t.args||{}).slice(0,100),status:`running`}]});break;case`tool_end`:E(e=>e.map(e=>e.id===t.id?{...e,status:t.isError?`error`:`done`,output:(t.output||``).slice(0,120)}:e));break;case`deck_meta`:I({dir:t.dir,pages:[]}),ve(`[清单] ${t.count} 页 · 模板 ${t.themeKey}`);break;case`deck_lint`:ve(t.ok?`[硬质检] ✓ 通过（${t.total} 个提示，0 error）`:`[硬质检] ${t.errors} 个 error / ${t.total} 个提示，详见 ${t.dir}/lint-report.json`);break;case`deck_page`:I(e=>e&&{...e,pages:[...e.pages,{file:t.file,title:t.title,layout:t.layout,html:t.html}]});break;case`error`:ve(`[错误] `+(t.message||`未知错误`)),/fetch|network|failed/i.test(t.message||``)&&ve(`· 连接中断，但后台仍在生成——稍后刷新页面从「往期」载入结果即可`),v(!1);break;case`done`:ve(t.ok?`[完成]`:`[警告] 流程结束，未检测到产物`),v(!1)}})}:()=>{if(g||!r.trim())return;v(!0),b([]),S([]),E([]),k(null);let t={theme:r.trim(),pages:o,style:u,audience:f,model:_e.value},n=!1;D.current=c.run(e,t,e=>{let t=e.data||{};switch(e.type){case`note`:ve(`· `+(t.text||``));break;case`tool`:{let e=typeof t.args==`object`&&t.args!==null?t.args.command||t.args.path||t.args.prompt||JSON.stringify(t.args).slice(0,100):String(t.args||``);E(n=>[...n,{id:t.id||`t`+Date.now(),name:t.name||`tool`,args:e,status:`running`}]);break}case`tool_end`:E(e=>e.map(e=>e.id===t.id?{...e,status:t.isError?`error`:`done`,output:(t.output||``).slice(0,120)}:e));break;case`delta`:break;case`json`:t.path&&Array.isArray(t.slides)&&(k({jsonPath:t.path,slides:t.slides}),ve(`[大纲] 已就绪，可在下方预览编辑`));break;case`file`:t.path&&(S(e=>[...e,t]),ve(`[产物] ${t.name}`));break;case`error`:ve(`[错误] `+(t.message||t.error||`未知错误`));break;case`done`:n=!0,!t.file&&!x.length?ve(t.ok?`[完成]`:`[警告] 流程结束，未检测到产物`):ve(`[完成]`),v(!1)}e.type===`done`&&(n||v(!1))})},children:A===`html`?`开始生成设计稿`:`开始生成 PPT`}),(0,W.jsx)(`span`,{className:`text-[11px] text-pi-dim2 leading-relaxed`,children:A===`html`?`每页一张设计过的 HTML 画布，浏览器真渲染，可改文案/导出 PDF`:`走 ppt-generator 技能全流程，产出可二次编辑的 .pptx`})]}),T.length>0&&(0,W.jsx)(`div`,{className:`space-y-1.5`,children:T.map((e,t)=>(0,W.jsxs)(`div`,{className:`panel !p-2.5 flex items-start gap-2.5`,children:[(0,W.jsx)(`span`,{className:`mt-0.5 w-5 h-5 rounded-pi-sm flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${e.status===`running`?`bg-pi-accent/20 text-pi-accent`:e.status===`error`?`bg-red-500/15 text-red-400`:`bg-emerald-500/15 text-emerald-300`}`,children:e.status===`running`?(0,W.jsx)(`span`,{className:`w-2.5 h-2.5 rounded-full border-[1.5px] border-pi-accent/25 border-t-pi-accent animate-spin`}):e.status===`error`?`✕`:`✓`}),(0,W.jsxs)(`div`,{className:`min-w-0 flex-1`,children:[(0,W.jsxs)(`div`,{className:`flex items-center gap-2 text-[12px]`,children:[(0,W.jsx)(`span`,{className:`font-mono font-semibold text-pi-text`,children:e.name}),(0,W.jsx)(`span`,{className:`text-[10px] ${e.status===`running`?`text-pi-accent`:e.status===`error`?`text-red-400`:`text-pi-dim2`}`,children:e.status===`running`?`执行中`:e.status===`error`?`出错`:`完成`})]}),e.args&&(0,W.jsx)(`div`,{className:`text-[11px] text-pi-dim font-mono truncate mt-0.5`,children:e.args}),e.output&&(0,W.jsx)(`div`,{className:`text-[11px] text-pi-dim2 mt-0.5 line-clamp-2`,children:e.output})]})]},e.id||t))}),y.length>0&&(0,W.jsx)(`div`,{className:`panel !p-3 max-h-56 overflow-y-auto font-mono text-[12px] leading-relaxed`,children:y.map((e,t)=>(0,W.jsx)(`div`,{className:e.startsWith(`[错误]`)?`text-red-400`:e.startsWith(`[完成]`)||e.startsWith(`[产物]`)?`text-emerald-300`:e.startsWith(`[警告]`)?`text-amber-300`:`text-pi-dim`,children:e},t))}),A===`html`&&F&&F.pages.length>0&&(0,W.jsx)(C,{pages:F.pages,dir:F.dir}),O&&(0,W.jsx)(vt,{jsonPath:O.jsonPath,initialSlides:O.slides,onRebuilt:e=>{S(t=>[e,...t.filter(t=>t.path!==e.path)]),ve(`[重建] ${e.name}（${(e.size/1024).toFixed(0)} KB）`),re.mutate()}}),x.length>0&&(0,W.jsx)(`div`,{className:`space-y-1.5`,children:x.map(e=>(0,W.jsxs)(`a`,{href:l(`/api/ws/file?path=${encodeURIComponent(e.path)}`),target:`_blank`,rel:`noreferrer`,className:`panel !p-3 flex items-center gap-2.5 glow-hover`,children:[(0,W.jsx)(se,{className:`w-4 h-4 flex-shrink-0`}),(0,W.jsx)(`span`,{className:`text-[13px] text-pi-text flex-1 truncate`,children:e.name}),e.size?(0,W.jsxs)(`span`,{className:`text-[10px] text-pi-dim2`,children:[(e.size/1024).toFixed(0),` KB`]}):null,(0,W.jsx)(`span`,{className:`text-xs text-pi-accent`,children:`下载 ↗`})]},e.path))})]})}var bt=[[`xianxia`,`仙侠`],[`urban`,`都市`],[`scifi`,`科幻`],[`history`,`历史`],[`mystery`,`悬疑`],[`horror`,`恐怖`]],xt=[`第三人称`,`第一人称`,`上帝视角`],St=[[``,`全部`],[`draft`,`草稿`],[`building`,`构建中`],[`writing`,`连载`],[`revising`,`修订`],[`archived`,`归档`]],Ct=e=>{var t;return((t=bt.find(([t])=>t===e))==null?void 0:t[1])||e},wt=e=>{var t;return((t=St.find(([t])=>t===e))==null?void 0:t[1])||`草稿`},Tt=e=>e&&e!==`第三人称`?` · ${e}`:``;function Et({onOpen:e}){var t;let{data:n,mutate:r,isLoading:a}=_(`novel-books`,()=>o.books(),{revalidateOnFocus:!1}),[s,c]=(0,U.useState)(!1),[l,u]=(0,U.useState)(``),[d,f]=(0,U.useState)({title:``,genre:`xianxia`,narrator:`第三人称`,protagonist:``,setting:``}),[p,m]=(0,U.useState)(!1),h=((n==null?void 0:n.books)||[]).filter(e=>!l||e.status===l),g=async()=>{if(!(!d.title.trim()||p)){m(!0);try{let t=await o.create({title:d.title.trim(),genre:d.genre,narrator:d.narrator,protagonist:d.protagonist.trim(),setting:d.setting.trim()});t.id&&(await r(),e(t.id),c(!1),f({title:``,genre:`xianxia`,narrator:`第三人称`,protagonist:``,setting:``}))}finally{m(!1)}}},v=async(e,t)=>{e.stopPropagation(),confirm(`删除《${t.title}》？章节和设定都会清掉。`)&&(await o.remove(t.id),await r())};return(0,W.jsxs)(`div`,{className:`space-y-4`,children:[(0,W.jsxs)(`div`,{className:`flex flex-col sm:flex-row sm:items-center gap-2`,children:[(0,W.jsxs)(`button`,{className:`btn-primary text-xs px-3.5 min-h-11 w-full sm:w-auto flex items-center justify-center gap-1.5`,onClick:()=>c(e=>!e),children:[(0,W.jsx)(I,{className:`w-3.5 h-3.5`}),`新建作品`]}),(0,W.jsxs)(`span`,{className:`text-[11px] text-pi-dim2`,children:[(n==null||(t=n.books)==null?void 0:t.length)||0,` 本 · 按管道节点推进`]}),(0,W.jsx)(`div`,{className:`flex gap-1 overflow-x-auto pb-0.5 sm:ml-auto`,children:St.map(([e,t])=>(0,W.jsx)(`button`,{onClick:()=>u(e),className:`px-3 min-h-11 rounded-full text-[11px] border whitespace-nowrap ${l===e?`bg-pi-accent text-pi-on-accent border-pi-accent`:`text-pi-dim border-pi-border-soft`}`,children:t},e||`all`))})]}),s&&(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-2.5`,children:[(0,W.jsx)(`input`,{className:`input-pi min-h-11 text-[13px]`,placeholder:`书名 *`,value:d.title,onChange:e=>f(t=>({...t,title:e.target.value}))}),(0,W.jsxs)(`div`,{className:`grid grid-cols-1 sm:flex sm:flex-wrap gap-2`,children:[(0,W.jsxs)(`label`,{className:`text-xs text-pi-dim flex flex-col sm:flex-row sm:items-center gap-1.5`,children:[`题材`,(0,W.jsx)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-24`,value:d.genre,onChange:e=>f(t=>({...t,genre:e.target.value})),children:bt.map(([e,t])=>(0,W.jsx)(`option`,{value:e,children:t},e))})]}),(0,W.jsxs)(`label`,{className:`text-xs text-pi-dim flex flex-col sm:flex-row sm:items-center gap-1.5`,children:[`叙事`,(0,W.jsx)(i,{className:`input-pi min-h-11 !py-2 text-xs w-full sm:w-24`,value:d.narrator,onChange:e=>f(t=>({...t,narrator:e.target.value})),children:xt.map(e=>(0,W.jsx)(`option`,{children:e},e))})]})]}),(0,W.jsx)(`input`,{className:`input-pi min-h-11 text-[13px]`,placeholder:`主角设定（可选）`,value:d.protagonist,onChange:e=>f(t=>({...t,protagonist:e.target.value}))}),(0,W.jsx)(`textarea`,{className:`input-pi text-[13px] min-h-[60px] resize-y`,placeholder:`世界观/金手指（可选）`,value:d.setting,onChange:e=>f(t=>({...t,setting:e.target.value}))}),(0,W.jsx)(`div`,{className:`flex justify-stretch sm:justify-end`,children:(0,W.jsx)(`button`,{className:`btn-primary text-xs px-4 min-h-11 w-full sm:w-auto disabled:opacity-50`,disabled:!d.title.trim()||p,onClick:g,children:p?`创建中…`:`建档`})})]}),!a&&h.length===0&&!s&&(0,W.jsxs)(`div`,{className:`panel !p-8 text-center`,children:[(0,W.jsx)(H,{className:`w-8 h-8 mx-auto text-pi-dim2 mb-2`,strokeWidth:1.5}),(0,W.jsx)(`p`,{className:`text-[13px] text-pi-dim`,children:`书架空空——建一本，从产品化开始`})]}),(0,W.jsx)(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3`,children:h.map(t=>(0,W.jsx)(`button`,{onClick:()=>e(t.id),className:`panel !p-3.5 text-left glow-hover group relative`,children:(0,W.jsxs)(`div`,{className:`flex items-start gap-2.5`,children:[(0,W.jsx)(`span`,{className:`mt-0.5 w-9 h-9 rounded-pi-sm bg-pi-accent/15 flex items-center justify-center flex-shrink-0`,children:(0,W.jsx)(B,{className:`w-4 h-4 text-pi-accent`,strokeWidth:1.8})}),(0,W.jsxs)(`div`,{className:`min-w-0 flex-1`,children:[(0,W.jsxs)(`div`,{className:`text-[13px] font-semibold text-pi-text truncate group-hover:text-pi-accent transition-colors duration-fast`,children:[`《`,t.title,`》`]}),(0,W.jsxs)(`div`,{className:`text-[11px] text-pi-dim mt-0.5`,children:[Ct(t.genre),` · `,wt(t.status),` · `,t.chapters,` 章`,Tt(t.narrator)]}),(0,W.jsxs)(`div`,{className:`text-[11px] text-pi-dim2 mt-0.5`,children:[`管道 `,t.pipelineReady??0,`/`,t.pipelineTotal??0]}),t.protagonist&&(0,W.jsx)(`div`,{className:`text-[11px] text-pi-dim2 truncate mt-0.5`,children:t.protagonist})]}),(0,W.jsxs)(`span`,{role:`button`,tabIndex:0,className:`touch-hit p-1.5 rounded-pi-md text-pi-dim2 hover:text-pi-red`,title:`删除`,onClick:e=>v(e,t),onKeyDown:e=>{e.key===`Enter`&&v(e,t)},children:[(0,W.jsx)(te,{className:`w-3.5 h-3.5`}),(0,W.jsx)(`span`,{className:`sr-only`,children:`删除`})]})]})},t.id))})]})}function Dt(e){return String(e).padStart(3,`0`)}function Ot({id:e,chapters:t,onChanged:n}){let[r,i]=(0,U.useState)(null);return(0,W.jsxs)(`div`,{"data-slot":`novel-chapters`,className:`panel !p-3 space-y-2`,children:[(0,W.jsxs)(`div`,{className:`flex items-baseline gap-2`,children:[(0,W.jsx)(`h3`,{className:`text-[12px] font-semibold text-pi-text`,children:`已写章节`}),(0,W.jsxs)(`span`,{className:`text-[11px] text-pi-dim2`,children:[t.length,` 章`]})]}),t.length===0&&(0,W.jsx)(`p`,{className:`text-[12px] text-pi-dim2`,children:`还没有章节。设定齐了之后点「自动写第 1 章」。写出后可以在这里查看、预览、修改。`}),t.map(e=>(0,W.jsxs)(`div`,{className:`flex items-center gap-2 py-1.5 border-t border-pi-border-soft`,children:[(0,W.jsx)(B,{className:`w-4 h-4 text-pi-dim shrink-0`,strokeWidth:1.8}),(0,W.jsxs)(`div`,{className:`flex-1 min-w-0`,children:[(0,W.jsxs)(`div`,{className:`text-[13px] truncate`,children:[`第`,Dt(e.no),`章`,e.title?` · ${e.title}`:``]}),!!e.chars&&(0,W.jsxs)(`div`,{className:`text-[11px] text-pi-dim2`,children:[e.chars,` 字`]})]}),(0,W.jsx)(`button`,{className:`btn-ghost text-xs px-2.5 py-1.5 whitespace-nowrap`,onClick:()=>i({ch:e,mode:`preview`}),children:`查看`}),(0,W.jsx)(`button`,{className:`btn-ghost text-xs px-2.5 py-1.5 whitespace-nowrap`,onClick:()=>i({ch:e,mode:`edit`}),children:`修改`})]},e.file)),r&&(0,W.jsx)(kt,{id:e,ch:r.ch,mode:r.mode,onMode:e=>i({ch:r.ch,mode:e}),onClose:()=>i(null),onSaved:()=>n==null?void 0:n()})]})}function kt({id:e,ch:t,mode:n,onMode:r,onClose:i,onSaved:a}){let{data:s,error:c,mutate:l}=_([`novel-chapter`,e,t.file],([,e,t])=>o.chapter(e,t),{revalidateOnFocus:!1}),[u,d]=(0,U.useState)(``),[f,p]=(0,U.useState)(!1),[m,h]=(0,U.useState)(``);return(0,U.useEffect)(()=>{(s==null?void 0:s.content)!=null&&d(s.content)},[s==null?void 0:s.content]),(0,U.useEffect)(()=>{let e=e=>{e.key===`Escape`&&i()};return window.addEventListener(`keydown`,e),()=>window.removeEventListener(`keydown`,e)},[i]),(0,W.jsxs)(`div`,{className:`fixed inset-0 z-[var(--pi-z-modal)] flex flex-col bg-pi-bg`,children:[(0,W.jsxs)(`div`,{className:`h-12 flex items-center gap-2 px-3 border-b border-pi-border-soft flex-shrink-0`,children:[(0,W.jsx)(`button`,{className:`touch-hit p-2 rounded-pi-md hover:bg-pi-bg2 text-pi-dim`,"aria-label":`关闭`,onClick:i,children:(0,W.jsx)(ae,{className:`w-4 h-4`})}),(0,W.jsxs)(`span`,{className:`text-[13px] font-medium truncate`,children:[`第`,Dt(t.no),`章`,t.title?` · ${t.title}`:``]}),!!(s!=null&&s.content)&&n===`preview`&&(0,W.jsxs)(`span`,{className:`text-[10px] text-pi-dim2`,children:[s.content.length,` 字`]}),(0,W.jsx)(`div`,{className:`ml-auto flex items-center gap-2`,children:n===`preview`?(0,W.jsx)(`button`,{className:`btn-ghost text-xs px-3 py-1.5 whitespace-nowrap`,onClick:()=>r(`edit`),children:`修改`}):(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(`button`,{className:`btn-ghost text-xs px-3 py-1.5 whitespace-nowrap`,onClick:()=>r(`preview`),children:`预览`}),(0,W.jsx)(`button`,{className:`btn-primary text-xs px-3 py-1.5 whitespace-nowrap disabled:opacity-50`,disabled:f,onClick:async()=>{p(!0),h(``);try{let n=await o.saveChapter({id:e,file:t.file,content:u});n.error?h(n.error):(await l(),a())}catch(e){h((e==null?void 0:e.message)||String(e))}finally{p(!1)}},children:f?`保存中…`:`保存`})]})})]}),m&&(0,W.jsx)(`div`,{className:`px-3 py-1.5 text-[12px] text-red-400`,children:m}),n===`edit`?(0,W.jsx)(`textarea`,{className:`flex-1 min-h-0 input-pi !rounded-none border-0 text-[15px] leading-[1.95] p-4 sm:px-6`,value:u,onChange:e=>d(e.target.value)}):(0,W.jsx)(`div`,{className:`flex-1 overflow-y-auto px-4 sm:px-6 py-5`,children:(0,W.jsx)(`article`,{className:`max-w-2xl mx-auto text-[15px] leading-[1.95] whitespace-pre-wrap text-pi-text`,children:c?(0,W.jsx)(`span`,{className:`text-red-400 text-[13px]`,children:`加载失败`}):s?s.content:`加载中…`})})]})}var At=[{id:`product`,label:`产品化`,phase:`产品化`,kind:`md`,generate:!0},{id:`voice`,label:`叙事声音`,phase:`五层`,kind:`md`,generate:!0},{id:`world`,label:`世界观`,phase:`五层`,kind:`md`,generate:!0},{id:`characters`,label:`人物`,phase:`五层`,kind:`md`,generate:!0},{id:`outline`,label:`大纲`,phase:`五层`,kind:`md`,generate:!0},{id:`canon`,label:`硬事实`,phase:`五层`,kind:`md`,generate:!0},{id:`state`,label:`世界状态`,phase:`真相`,kind:`json`},{id:`hooks`,label:`伏笔`,phase:`真相`,kind:`json`},{id:`ledger`,label:`资源账本`,phase:`真相`,kind:`json`},{id:`subplots`,label:`支线`,phase:`真相`,kind:`json`},{id:`arcs`,label:`情感弧`,phase:`真相`,kind:`json`},{id:`matrix`,label:`信息边界`,phase:`真相`,kind:`json`},{id:`summaries`,label:`章摘要`,phase:`真相`,kind:`json`},{id:`write`,label:`写章`,phase:`写作`,kind:`write`},{id:`revise`,label:`修订`,phase:`修订`,kind:`revise`},{id:`export`,label:`导出`,phase:`导出`,kind:`export`}],jt=[[`draft`,`草稿`],[`building`,`构建中`],[`writing`,`连载`],[`revising`,`修订`],[`archived`,`归档`]],Mt={xianxia:`仙侠`,urban:`都市`,scifi:`科幻`,history:`历史`,mystery:`悬疑`,horror:`恐怖`};function Nt(e){let t=String(e||``);return t.includes(`待构建`)||t.includes(`尚未导出`)}function Pt(){let[e,t]=(0,U.useState)(!1),[n,r]=(0,U.useState)([]),[i,a]=(0,U.useState)([]),o=(0,U.useRef)(null),s=e=>r(t=>[...t.slice(-200),e]);return{running:e,log:n,steps:i,start:e=>{t(!0),r([]),a([]),o.current=e},onEv:(e,n)=>{let r=e.data||{};if(e.type===`note`&&s(`· `+(r.text||``)),e.type===`tool`){let e=typeof r.args==`object`&&r.args!==null?r.args.command||r.args.path||r.args.prompt||JSON.stringify(r.args).slice(0,100):String(r.args||``);a(t=>[...t,{id:r.id||`t`+Date.now(),name:r.name||`tool`,args:e,status:`running`}])}e.type===`tool_end`&&a(e=>e.map(e=>e.id===r.id?{...e,status:r.isError?`error`:`done`,output:(r.output||``).slice(0,120)}:e)),e.type===`error`&&(s(`[错误] `+(r.message||`未知错误`)),t(!1)),e.type===`done`&&(t(!1),r.ok&&(s(`[完成]`),n==null||n()))},stop:()=>{var e;(e=o.current)==null||e.call(o),t(!1),s(`[已手动停止]`)}}}function Ft({id:e,onBack:t}){let{data:n,error:r,mutate:a}=_([`novel-detail`,e],([,e])=>o.detail(e),{revalidateOnFocus:!1}),s=n!=null&&n.pipeline&&n.pipeline.length>0?n.pipeline:At.map(e=>({...e,generate:!!e.generate,ready:!1,chars:0})),[c,l]=(0,U.useState)(`product`),u=s.find(e=>e.id===c)||s[0],[d,f]=(0,U.useState)(``),[p,m]=(0,U.useState)(``),[h,g]=(0,U.useState)(``),v=Pt(),y=Ee(`pi_workshop_model_novel`),b=(n==null?void 0:n.meta)||{},x=(n==null?void 0:n.chapters)||[],S=(n==null?void 0:n.nextCh)||1,C=[`product`,`voice`,`world`,`characters`,`outline`,`canon`].every(e=>{var t;return(t=s.find(t=>t.id===e))==null?void 0:t.ready});(0,U.useEffect)(()=>{typeof(n==null?void 0:n.notes)==`string`&&m(n.notes)},[e,n==null?void 0:n.notes]),(0,U.useEffect)(()=>{!u||u.kind===`write`||u.kind===`revise`||o.node(e,u.id).then(e=>{e.content!=null&&f(e.content)}).catch(()=>f(``))},[e,u==null?void 0:u.id,u==null?void 0:u.kind,u==null?void 0:u.ready,u==null?void 0:u.chars]);let w=t=>{o.saveNotes({id:e,notes:p}).catch(()=>{}).finally(t)},T=async()=>{u&&(await o.saveNode({id:e,node:u.id,content:d}),a())},E=()=>{v.running||w(()=>v.start(o.studio({id:e,note:p,model:y.value},e=>v.onEv(e,()=>a()))))},O=()=>{!(u!=null&&u.generate)||v.running||w(()=>v.start(o.advance({id:e,node:u.id,note:p,model:y.value},t=>v.onEv(t,()=>{a(),o.node(e,u.id).then(e=>f(e.content||``))}))))},k=()=>{v.running||w(()=>v.start(o.write({id:e,note:p,model:y.value},e=>v.onEv(e,()=>a()))))},A=()=>{v.running||w(()=>v.start(o.revise({id:e,note:p,model:y.value},e=>v.onEv(e,()=>a()))))},j=async()=>{let t=await o.export(e);g(t.content||``),a()};if(r)return(0,W.jsx)(`div`,{className:`panel !p-6 text-[13px] text-red-400`,children:`加载失败`});if(!n)return(0,W.jsx)(`div`,{className:`panel !p-6 text-[13px] text-pi-dim2`,children:`加载中…`});if(n.error)return(0,W.jsx)(`div`,{className:`panel !p-6 text-[13px] text-red-400`,children:n.error});let M=Array.from(new Set(s.map(e=>e.phase)));return(0,W.jsxs)(`div`,{className:`space-y-4`,children:[(0,W.jsxs)(`button`,{className:`flex items-center gap-1 text-xs text-pi-dim hover:text-pi-text min-h-11`,onClick:t,children:[(0,W.jsx)(D,{className:`w-3.5 h-3.5`}),`返回书架`]}),(0,W.jsxs)(`div`,{className:`panel !p-3 flex items-baseline gap-2.5 flex-wrap`,children:[(0,W.jsxs)(`h2`,{className:`text-[17px] font-bold text-pi-text min-w-0 truncate`,children:[`《`,b.title,`》`]}),(0,W.jsx)(i,{className:`input-pi !py-2 text-[11px] w-24 min-h-11`,value:b.status||`draft`,onChange:t=>o.update({id:e,status:t.target.value}).then(()=>a()),children:jt.map(([e,t])=>(0,W.jsx)(`option`,{value:e,children:t},e))}),(0,W.jsxs)(`span`,{className:`text-[11px] text-pi-dim`,children:[Mt[b.genre]||b.genre,` · `,b.narrator||`第三人称`,` · `,x.length,` 章 · 第 `,S,` 章`]})]}),(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-2`,children:[(0,W.jsx)(`label`,{className:`text-[12px] font-semibold text-pi-text`,children:`我的意见`}),(0,W.jsx)(`p`,{className:`text-[11px] text-pi-dim2`,children:`管道自动生成设定和章节。你只需要随时改意见，再点自动生成 / 自动写 / 按意见修订。`}),(0,W.jsx)(`textarea`,{className:`input-pi text-[13px] min-h-[72px]`,placeholder:`例如：偏日常少装逼；第一章就掉马；反派要聪明…`,value:p,onChange:e=>m(e.target.value),onBlur:()=>o.saveNotes({id:e,notes:p}).catch(()=>{})}),(0,W.jsx)(De,{value:y.value,onChange:y.set,textModels:y.textModels}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-2`,children:v.running?(0,W.jsx)(`button`,{className:`min-h-11 px-4 rounded-pi-md bg-red-500/90 text-white text-xs w-full sm:w-auto`,onClick:v.stop,children:`停止`}):(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(`button`,{className:`btn-primary text-xs px-3 min-h-11 whitespace-nowrap w-full sm:w-auto`,onClick:E,children:C?`按意见重做设定`:`自动生成设定`}),(0,W.jsxs)(`button`,{className:`btn-primary text-xs px-3 min-h-11 whitespace-nowrap w-full sm:w-auto`,onClick:k,disabled:!C,children:[`自动写第 `,S,` 章`]}),(0,W.jsx)(`button`,{className:`btn-ghost text-xs px-3 min-h-11 whitespace-nowrap w-full sm:w-auto`,onClick:A,disabled:!x.length,children:`按意见修订`})]})})]}),(0,W.jsx)(Ot,{id:e,chapters:x,onChanged:()=>a()}),(0,W.jsxs)(`div`,{"data-slot":`novel-pipeline`,className:`flex flex-col lg:flex-row gap-4 items-start`,children:[(0,W.jsx)(`nav`,{className:`w-full lg:w-44 flex flex-col gap-3`,children:M.map(e=>(0,W.jsxs)(`div`,{children:[(0,W.jsx)(`div`,{className:`text-[10px] text-pi-dim2 px-1 mb-1`,children:e}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1 lg:flex-col lg:gap-0.5`,children:s.filter(t=>t.phase===e).map(e=>(0,W.jsxs)(`button`,{onClick:()=>l(e.id),className:`px-2.5 min-h-11 rounded-pi-md text-[12px] whitespace-nowrap lg:w-full lg:text-left ${c===e.id?`bg-pi-accent text-pi-on-accent`:`text-pi-dim hover:text-pi-text bg-pi-bg2/50 lg:bg-transparent`}`,children:[(0,W.jsx)(`span`,{className:`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${e.ready?`bg-emerald-400`:`bg-pi-dim2`}`}),e.ready?e.label:`${e.label} · 待生成`]},e.id))})]},e))}),(0,W.jsxs)(`div`,{className:`flex-1 min-w-0 space-y-3`,children:[(u==null?void 0:u.kind)===`export`&&(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-2.5`,children:[(0,W.jsx)(`button`,{className:`btn-primary text-xs px-4 min-h-11 w-full sm:w-auto`,onClick:j,children:`导出全书`}),h&&(0,W.jsx)(`pre`,{className:`text-[12px] whitespace-pre-wrap max-h-96 overflow-y-auto text-pi-dim`,children:h})]}),u&&u.kind!==`write`&&u.kind!==`revise`&&u.kind!==`export`&&(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-2.5`,children:[Nt(d)&&(0,W.jsx)(`p`,{className:`text-[12px] text-pi-dim`,children:`还没生成。上面填意见，点「自动生成设定」会一次写完产品化、五层和硬事实。`}),(0,W.jsx)(`textarea`,{className:`input-pi text-[13px] min-h-[280px] font-mono`,value:Nt(d)?``:d,placeholder:Nt(d)?`生成后这里会变成设定正文，也可以先手写`:``,onChange:e=>f(e.target.value)}),(0,W.jsxs)(`div`,{className:`flex gap-2 flex-wrap`,children:[(0,W.jsx)(`button`,{className:`btn-ghost text-xs px-3 min-h-11 whitespace-nowrap w-full sm:w-auto`,onClick:T,children:`保存`}),u.generate&&!v.running&&(0,W.jsx)(`button`,{className:`btn-ghost text-xs px-3 min-h-11 whitespace-nowrap w-full sm:w-auto`,onClick:O,children:`按意见重做`})]})]}),((u==null?void 0:u.kind)===`write`||(u==null?void 0:u.kind)===`revise`)&&(0,W.jsxs)(`p`,{className:`text-[12px] text-pi-dim2`,children:[`用上方「自动写第 `,S,` 章」和「按意见修订」。已写章节在上面查看、预览、修改。`]}),v.steps.length>0&&(0,W.jsx)(`div`,{className:`space-y-1.5`,children:v.steps.map((e,t)=>(0,W.jsxs)(`div`,{className:`panel !p-2.5 text-[12px] font-mono`,children:[e.name,` · `,e.status,e.args?` · ${e.args}`:``]},e.id||t))}),v.log.length>0&&(0,W.jsx)(`div`,{className:`panel !p-3 max-h-40 overflow-y-auto font-mono text-[12px] text-pi-dim`,children:v.log.map((e,t)=>(0,W.jsx)(`div`,{children:e},t))})]})]})]})}function It(){let[e,t]=(0,U.useState)(null);return e?(0,W.jsx)(Ft,{id:e,onBack:()=>t(null)}):(0,W.jsx)(Et,{onOpen:t})}function Lt(e){return{look:``,outfit:``,expression:``,shot:`半身特写`,angle:`平视`,pose:``,lighting:`窗边柔光`,mood:`唯美朦胧`,style:`自然光写实主义`,bg:``,...e}}var Rt={free:Lt({name:`自由`,icon:`◇`}),mugshot:Lt({name:`证件裁切`,icon:`🪪`,pose:`中性微闭口，视线看镜头正中，双肩平行，头顶留白`,lighting:`窗边柔光`,mood:`温暖柔和`,style:`自然光写实主义`,bg:`纯白背景`}),threequarter:Lt({name:`商务斜侧`,icon:`💼`,pose:`四十五度斜侧坐，双手自然，腰背挺直`,lighting:`三点式布光`,mood:`温暖柔和`,style:`自然光写实主义`,bg:`浅灰无缝背景`}),vgroup:Lt({name:`集体站位`,icon:`👥`,shot:`全身`,pose:`多人V形站位，中间的人落在中轴，双肩后展`,lighting:`三点式布光`,mood:`温暖柔和`,style:`自然光写实主义`,bg:`干净无缝背景，顶部留白`}),chiaroscuro:Lt({name:`高对比单灯`,icon:`🖤`,pose:`稳重坐姿，双手自然`,lighting:`戏剧聚光`,mood:`高对比戏剧`,style:`胶片质感`,bg:`纯黑背景`}),editorial:Lt({name:`戏剧光影`,icon:`🎭`,shot:`全身`,pose:`动态姿势，肢体舒展，一次一个动作`,lighting:`戏剧聚光`,mood:`高对比戏剧`,style:`editorial_fashion`,bg:`纯色背景`}),closeup:Lt({name:`眼部特写`,icon:`👁`,shot:`特写`,pose:`焦点锁在眼睛，肩线可出画`,lighting:`电影级冷暖光对冲`,mood:`清冷淡雅`,style:`电影海报`,bg:`浅景深虚化`}),ornate:Lt({name:`全身华丽`,icon:`🏮`,shot:`全身`,angle:`微仰视`,pose:`全身入画，肢体有停顿，不堆第二个人`,lighting:`金色辉光`,mood:`唯美朦胧`,style:`工笔画`,bg:`干净可辨的环境`}),concept:Lt({name:`概念构图`,icon:`✨`,shot:`全身`,pose:`夸张比例，主体完整`,lighting:`电影级冷暖光对冲`,mood:`赛博霓虹`,style:`概念艺术`,bg:`超现实但仍能读的空间`}),street:Lt({name:`环境人像`,icon:`🛤`,shot:`七分身`,pose:`站在环境里，人和地点同时可读`,lighting:`窗边柔光`,mood:`复古胶片`,style:`胶片质感`,bg:`真实街道或室内，浅景深`}),dance:Lt({name:`全身动态`,icon:`💃`,shot:`全身`,pose:`一次一个动作做到顶，轮廓完整`,lighting:`戏剧聚光`,mood:`高对比戏剧`,style:`电影海报`,bg:`干净场地，不抢人`}),product:Lt({name:`人加物`,icon:`📦`,shot:`半身特写`,pose:`手持或轻触一件物品，物品材质清楚`,lighting:`窗边柔光`,mood:`温暖柔和`,style:`自然光写实主义`,bg:`浅景深桌面或墙面`})},zt={idcard:{name:`标准证件照`,icon:`🪪`,look:`面部对称，五官端正，双眼位于同一水平线，鼻子挺拔`,outfit:`深色有领上衣，无logo，无手表，无现代饰品`,pose:`中性微闭口，视线看镜头正中，双肩平行，头顶占画面10%`,lighting:`均匀柔和光线，面部无高光，背景纯色无渐变`,style:`标准证件`,bg:`纯白背景`},business:{name:`商务形象照`,icon:`💼`,look:`面容干净，专业气质，眼神沉稳`,outfit:`深色西装两件套（藏青/碳灰），衬衫第二颗扣系上`,pose:`45度斜侧坐，十指交叉前置大腿，腰背挺直`,lighting:`1.4m八角柔光箱45度主光+反光板补光+轮廓光`,style:`极简商务`,bg:`纯白/浅灰无缝背景`},group:{name:`集体商务宣传照`,icon:`👥`,look:`团队专业形象，气质统一`,outfit:`统一深色商务着装`,pose:`V形站位，CEO居中轴线，双肩后展`,lighting:`双柔光箱左右35度主光+补光+轮廓光`,style:`专业商务`,bg:`哑光深蓝无缝背景，顶部留白`},dark:{name:`深色商务肖像`,icon:`🖤`,look:`面部轮廓硬朗，眼神深邃`,outfit:`深色系服装，强调质感`,pose:`稳重坐姿，双手自然`,lighting:`高对比影棚人像，单一光源顶部偏左，纯黑背景`,style:`高对比影棚`,bg:`纯黑色无细节背景`},art:{name:`艺术写真（戏剧光影）`,icon:`🎭`,look:`艺术气质，情绪张力`,outfit:`飘逸质感服装，层次丰富`,pose:`动态姿势，肢体舒展`,lighting:`戏剧聚光，强明暗对比，光晕扩散`,style:`editorial_fashion`,bg:`纯色背景（可带光晕）`},gufeng:{name:`古风华丽肖像`,icon:`🏮`,look:`皮肤雪白，眼睛狭长眼尾上挑，长睫毛`,outfit:`华丽繁复垂坠大发冠，珠宝流苏，钻石水晶珍珠大项链`,pose:`全身特写，高级构图，肢体动作有张力`,lighting:`华丽光影，唯美朦胧，极致超清`,style:`工笔画`,bg:`古风宫廷背景`},qingxu:{name:`情绪化电影感特写`,icon:`🎞`,look:`发丝凌乱透冷光，天真无辜眼神凝视镜头`,outfit:`艳丽粉底碎花短袖袄，民国风味`,pose:`特写，焦点锁定眼部折射光斑`,lighting:`电影级冷暖光对冲，明暗高对比，柔焦虚化`,style:`电影海报`,bg:`民国街道虚化背景`},chuangyi:{name:`创意艺术与概念肖像`,icon:`✨`,look:`独特气质，辨识度高的五官`,outfit:`流体金属质感服装，未来主义配饰`,pose:`夸张比例，创意构图`,lighting:`赛博霓虹光效，动态光斑`,style:`概念艺术`,bg:`超现实环境`}};({...Rt,...zt});function Bt(e,t={}){if(!e)return{lighting:``,mood:``,style:``,shot:``,angle:``,pose:``,bg:``};let n=e.mood||``,r=e.shot||`半身特写`,i=e.angle||`平视`,a=e.pose||``,o=String(t.bg||``).trim()||e.bg||``;if(t.lightingLocked&&String(t.lighting||``).trim())return{lighting:t.lighting,mood:n,style:e.style||`写实`,shot:r,angle:i,pose:a,bg:o};let s=`${t.bg||``} ${t.outfit||``} ${t.look||``}`,c=e.lighting||`窗边柔光`,l=/聚光|单灯|戏剧|高对比/.test(`${e.lighting||``}${e.name||``}`);/宫廷|发冠|古风|珠宝/.test(s)?c=l?`宫廷暖金，戏剧聚光切开轮廓`:`金色侧光，丝绸和珠宝有高光`:/霓虹|赛博|金属/.test(s)?c=`霓虹冷暖对冲，金属反光`:/街|民国|胶片/.test(s)&&(c=l?`${e.lighting}，街道侧光`:`街道自然光，浅景深`);let u=/宫廷|发冠|古风/.test(s)&&e.style&&e.style!==`工笔画`?`${e.style}，古装料子清楚`:e.style||`写实`;return{lighting:c,mood:n,style:u,shot:r,angle:i,pose:a,bg:o}}function Vt(...e){for(let t of e){let e=String(t??``).trim();if(e)return e}return``}function Ht(e={}){let t=Vt(e.gender,`人`),n=e.age?`${e.age}岁`:``,r=Vt(e.ptype),i=r&&r!==`真人`?r:`写实人像`,a=Vt(e.face),o=Vt(e.look,`面容端正，五官协调`),s=Vt(e.skintone),c=[e.height&&`${e.height}cm`,e.weight&&`${e.weight}kg`,e.body&&`${e.body}身形`].filter(Boolean).join(`，`),l=Vt(e.expression,`自然表情`),u=Vt(e.outfit,`得体的衣服`),d=Vt(e.shot,`半身`),f=Vt(e.angle,`平视`),p=Vt(e.pose,`自然站姿`),m=Vt(e.lighting,`自然光`),h=Vt(e.mood),g=Vt(e.style,`写实`),_=Vt(e.bg,`干净背景`),v=Array.isArray(e.tech)?e.tech.filter(Boolean).join(`，`):Vt(e.tech),y=[`${[n&&`${n}${t}`,!n&&t,i,a].filter(Boolean).join(`，`)}。${o}${s?`，肤色${s}`:``}。${c?`${c}。`:``}${l}。`,`身着${u}。${d}，${f}，${p}。`,`背景是${_}。${m}${h?`，${h}氛围`:``}。${g}。`];return v?y.push(`${v}。画面里不要字幕、水印、多余肢体或畸形手指。`):y.push(`画面里不要字幕、水印、多余肢体或畸形手指。`),y.join(``)}var Ut=Object.keys(Rt),Wt=Object.keys(zt),Gt=[`窗边柔光`,`三点式布光`,`电影级冷暖光对冲`,`逆光剪影`,`戏剧聚光`,`梦幻柔焦`,`金色辉光`],Kt=[`自然光写实主义`,`editorial_fashion`,`工笔画`,`水墨漫画融合`,`胶片质感`,`电影海报`,`概念艺术`],qt=[`唯美朦胧`,`清冷淡雅`,`温暖柔和`,`高对比戏剧`,`复古胶片`,`赛博霓虹`,`水墨意境`],Jt=[`半身特写`,`全身`,`特写`,`七分身`,`胸部以上`],Yt=[`平视`,`仰视`,`俯视`,`微仰视`];function Xt(e,t,n){return t.includes(e||``)?e:n}var Zt=e=>e[Math.floor(Math.random()*e.length)],Qt=`没有多余肢体，没有六根手指，没有畸形，没有模糊，没有水印，没有文字，没有丑陋`,$t=`不是卡通，不是动画，不是3D渲染，不是塑料感，不是游戏画面`,en=`没有杂乱背景，没有其他人，没有无关物体`,tn={没有多余肢体:`肢体完整`,没有六根手指:`五指自然`,没有畸形:`形态正常`,没有模糊:`画面清晰`,没有水印:`无水印`,没有文字:`无文字`,没有丑陋:`五官端正`,不是卡通:`真人写实`,不是动画:`非动画`,不是3D渲染:`照片质感`,不是塑料感:`真实皮肤纹理`,不是游戏画面:`非游戏风格`,没有杂乱背景:`纯净背景`,没有其他人:`单人画面`,没有无关物体:`主体聚焦`},nn={gender:[`女性`,`男性`],scene:Ut,style:[`自然光写实主义`,`editorial_fashion`,`工笔画`,`水墨漫画融合`,`胶片质感`,`电影海报`,`概念艺术`],body:[`沙漏形`,`梨形`,`矩形`,`倒三角`,`纤细型`,`匀称型`],lighting:[`窗边柔光`,`三点式布光`,`电影级冷暖光对冲`,`逆光剪影`,`戏剧聚光`,`梦幻柔焦`,`金色辉光`]},rn=({v:e,set:t,label:n})=>(0,W.jsxs)(`label`,{className:`flex items-center gap-2.5 cursor-pointer`,children:[(0,W.jsx)(`span`,{className:`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ${e?`bg-pi-accent`:`bg-pi-border-soft`}`,onClick:()=>t(!e),children:(0,W.jsx)(`span`,{className:`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${e?`translate-x-4`:``}`})}),(0,W.jsx)(`span`,{className:`text-[12px] transition-colors ${e?`text-pi-text font-medium`:`text-pi-dim`}`,children:n})]}),an=({label:e,children:t})=>(0,W.jsxs)(`div`,{children:[(0,W.jsx)(`label`,{className:`block text-[11px] text-pi-dim2 mb-1 tracking-wide`,children:e}),t]});function on({onUsePrompt:e}={}){let[t,n]=(0,U.useState)(`free`),[r,a]=(0,U.useState)(`女性`),[o,s]=(0,U.useState)(28),[c,l]=(0,U.useState)(`真人`),[u,d]=(0,U.useState)(``),[f,p]=(0,U.useState)(168),[m,h]=(0,U.useState)(52),[g,_]=(0,U.useState)(`沙漏形`),[v,b]=(0,U.useState)(`鹅蛋脸`),[x,S]=(0,U.useState)(`瓷白`),[C,w]=(0,U.useState)(``),[T,E]=(0,U.useState)(`半身特写`),[D,k]=(0,U.useState)(`平视`),[A,j]=(0,U.useState)(``),[M,N]=(0,U.useState)(``),[P,F]=(0,U.useState)(`窗边柔光`),[I,L]=(0,U.useState)(`唯美朦胧`),[ee,te]=(0,U.useState)(`自然光写实主义`),[ne,R]=(0,U.useState)(``),[re,ie]=(0,U.useState)(!0),[ae,oe]=(0,U.useState)(!0),[se,ce]=(0,U.useState)(!1),[le,ue]=(0,U.useState)(!1),[de,fe]=(0,U.useState)(!1),[pe,me]=(0,U.useState)(`dreamina`),[ge,_e]=(0,U.useState)(!0),[ve,z]=(0,U.useState)(!0),[ye,be]=(0,U.useState)(!1),[xe,B]=(0,U.useState)(!1),[Se,V]=(0,U.useState)(.5),[H,Ce]=(0,U.useState)(new Set([`gender`])),[we,Te]=(0,U.useState)(``),[Ee,De]=(0,U.useState)(``),[Oe,ke]=(0,U.useState)(``),[je,Me]=(0,U.useState)(``),Ne=(0,U.useCallback)(e=>{let t=Rt[e];if(!t)return;n(e);let r=Bt(t,{look:u,outfit:C,bg:ne});r.shot&&E(Xt(r.shot,Jt,`半身特写`)),r.angle&&k(Xt(r.angle,Yt,`平视`)),r.pose&&j(r.pose),r.mood&&L(r.mood),F(r.lighting),te(r.style),!ne&&r.bg&&R(r.bg)},[u,C,ne]),Pe=(0,U.useCallback)(e=>{let t=zt[e];t&&(n(e),d(t.look),w(t.outfit),j(t.pose),R(t.bg),te(t.style),F(t.lighting))},[]),Fe=(0,U.useCallback)(()=>{let t=r,n=ee,i=g,a=P,s=[];if(xe){let e=(e,t)=>H.has(e)?null:Math.random()<Se?Zt([...t]):null;if(!H.has(`gender`)){let n=e(`gender`,nn.gender);n&&(t=n)}let r=e(`style`,nn.style);r&&(n=r,s.push(`风格`));let o=e(`body`,nn.body);o&&(i=o,s.push(`身形`));let c=e(`lighting`,nn.lighting);c&&(a=c,s.push(`光影`))}let l=x,d=u||`面容端正，五官协调`,p=C||`简约得体的服装`,h=A||`自然站姿，重心稳定`,_=M||`自然微笑，眼神有神`,y=ne||`纯色背景`,b=a;ae&&(b+=`（零器材模式：自然天幕光，无电线，无灯架，无器材入镜）`);let S=[];re&&S.push(`超清画质高细节，极致细节，干净光滑的画面`),se&&S.push(`真实皮肤纹理，毛孔清晰可见，照片级真实感`),le&&S.push(`黄金分割构图，引导线引导视线，画面平衡有张力`),de&&S.push(`情绪光晕，光晕自然扩散，氛围感强`);let w=Ht({ptype:c,gender:t,age:o,face:v,look:d,skintone:l,height:f,weight:m,body:i,expression:_,outfit:p,shot:T,angle:D,pose:h,lighting:b,mood:I,style:n,bg:y,tech:S});if(ke(w),e==null||e(w),pe===`dreamina`){let e=[];ge&&e.push(Qt),ve&&e.push($t),ye&&e.push(en);let t=e.join(`，`),n=[`五官端正:0.85`,`肢体自然:0.85`,`真实皮肤纹理:0.85`];re&&n.unshift(`超清画质:0.9`);let r=t.split(`，`).filter(Boolean).map(e=>`${tn[e]||e}:0.85`).join(`, `);De((s.length?`【赌图命中】${s.join(` / `)}\n\n`:``)+`【画面描述】\n${w}\n\n【权重调整】\n${n.join(`, `)}${r?`
`+r:``}\n\n【质量保障】\n${t}`)}else if(pe===`mj`){let e=[];ge&&e.push(...Qt.split(`，`)),ve&&e.push(...$t.split(`，`)),ye&&e.push(...en.split(`，`)),De(w+`

--style raw --stylize 600 --ar 2:3`+(e.length?` --no `+e.join(`, `):``))}else{let e=[...Qt.split(`，`)];ve&&e.push(...$t.split(`，`)),ye&&e.push(...en.split(`，`)),De(w+`

Negative prompt: `+e.filter(Boolean).join(`, `)+`

ControlNet: openpose + depth | LoRA: <lora:body_proportion_v2:0.7>`)}},[r,o,c,u,f,m,g,v,x,C,T,D,A,M,P,I,ee,ne,re,ae,se,le,de,pe,ge,ve,ye,xe,Se,H,e]),Ie=(0,U.useCallback)(async()=>{if(Ee)try{await navigator.clipboard.writeText(Ee),Me(`1`),setTimeout(()=>Me(``),1500)}catch{}},[Ee]);return(0,W.jsxs)(`div`,{className:`space-y-4`,children:[(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-3`,children:[(0,W.jsxs)(`div`,{children:[(0,W.jsxs)(`h3`,{className:`text-[13px] font-semibold text-pi-text mb-1 flex items-center gap-2`,children:[(0,W.jsx)(`span`,{className:`w-5 h-5 rounded-full bg-pi-accent/15 text-pi-accent text-[10px] font-bold flex items-center justify-center`,children:`1`}),`构图骨架`]}),(0,W.jsx)(`p`,{className:`text-[11px] text-pi-dim2 mb-2`,children:`只改怎么拍和光影，不改你写的脸和衣服。`}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1.5`,children:Ut.map(e=>(0,W.jsxs)(`button`,{type:`button`,onClick:()=>Ne(e),className:`px-2.5 min-h-11 rounded-full text-[11px] chip border transition-colors duration-fast ${t===e?`chip-pill is-on font-medium`:`chip-pill is-off`}`,children:[Rt[e].icon,` `,Rt[e].name]},e))})]}),(0,W.jsxs)(`div`,{children:[(0,W.jsx)(`h3`,{className:`text-[13px] font-semibold text-pi-text mb-1`,children:`示例成稿`}),(0,W.jsx)(`p`,{className:`text-[11px] text-pi-dim2 mb-2`,children:`参考片，点了会换外貌和服装。`}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1.5`,children:Wt.map(e=>(0,W.jsxs)(`button`,{type:`button`,onClick:()=>Pe(e),className:`px-2.5 min-h-11 rounded-full text-[11px] chip border transition-colors duration-fast ${t===e?`chip-pill is-on font-medium`:`chip-pill is-off`}`,children:[zt[e].icon,` `,zt[e].name]},e))})]})]}),(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-3`,children:[(0,W.jsxs)(`h3`,{className:`text-[13px] font-semibold text-pi-text mb-2.5 flex items-center gap-2`,children:[(0,W.jsx)(`span`,{className:`w-5 h-5 rounded-full bg-pi-accent/15 text-pi-accent text-[10px] font-bold flex items-center justify-center`,children:`2`}),`基本信息`]}),(0,W.jsxs)(`div`,{className:`grid grid-cols-3 gap-2`,children:[(0,W.jsx)(an,{label:`性别`,children:(0,W.jsxs)(i,{className:`input-pi !py-1.5 text-[12px]`,value:r,onChange:e=>a(e.target.value),children:[(0,W.jsx)(`option`,{children:`女性`}),(0,W.jsx)(`option`,{children:`男性`})]})}),(0,W.jsx)(an,{label:`年龄`,children:(0,W.jsx)(`input`,{type:`number`,min:16,max:80,className:`input-pi !py-1.5 text-[12px]`,value:o,onChange:e=>s(+e.target.value)})}),(0,W.jsx)(an,{label:`类型`,children:(0,W.jsxs)(i,{className:`input-pi !py-1.5 text-[12px]`,value:c,onChange:e=>l(e.target.value),children:[(0,W.jsx)(`option`,{children:`真人`}),(0,W.jsx)(`option`,{children:`古风`}),(0,W.jsx)(`option`,{children:`漫画`})]})})]}),(0,W.jsx)(an,{label:`外貌特征`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px]`,placeholder:`皮肤/脸型/五官。空着就一句话填。`,value:u,onChange:e=>d(e.target.value)})}),(0,W.jsxs)(`div`,{className:`grid grid-cols-2 gap-2`,children:[(0,W.jsx)(an,{label:`身高 cm`,children:(0,W.jsx)(`input`,{type:`number`,className:`input-pi !py-1.5 text-[12px]`,value:f,onChange:e=>p(+e.target.value)})}),(0,W.jsx)(an,{label:`体重 kg`,children:(0,W.jsx)(`input`,{type:`number`,className:`input-pi !py-1.5 text-[12px]`,value:m,onChange:e=>h(+e.target.value)})})]}),(0,W.jsxs)(`div`,{className:`grid grid-cols-3 gap-2`,children:[(0,W.jsx)(an,{label:`身材`,children:(0,W.jsxs)(i,{className:`input-pi !py-1.5 text-[12px]`,value:g,onChange:e=>_(e.target.value),children:[(0,W.jsx)(`option`,{children:`沙漏形`}),(0,W.jsx)(`option`,{children:`梨形`}),(0,W.jsx)(`option`,{children:`矩形`}),(0,W.jsx)(`option`,{children:`倒三角`}),(0,W.jsx)(`option`,{children:`纤细型`}),(0,W.jsx)(`option`,{children:`匀称型`})]})}),(0,W.jsx)(an,{label:`脸型`,children:(0,W.jsxs)(i,{className:`input-pi !py-1.5 text-[12px]`,value:v,onChange:e=>b(e.target.value),children:[(0,W.jsx)(`option`,{children:`鹅蛋脸`}),(0,W.jsx)(`option`,{children:`瓜子脸`}),(0,W.jsx)(`option`,{children:`圆脸`}),(0,W.jsx)(`option`,{children:`方脸`}),(0,W.jsx)(`option`,{children:`心形脸`}),(0,W.jsx)(`option`,{children:`长脸`})]})}),(0,W.jsx)(an,{label:`肤色`,children:(0,W.jsxs)(i,{className:`input-pi !py-1.5 text-[12px]`,value:x,onChange:e=>S(e.target.value),children:[(0,W.jsx)(`option`,{children:`瓷白`}),(0,W.jsx)(`option`,{children:`暖白`}),(0,W.jsx)(`option`,{children:`蜜色`}),(0,W.jsx)(`option`,{children:`小麦色`})]})})]}),(0,W.jsx)(an,{label:`服装`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px]`,placeholder:`服装描述。空着就一句话填。`,value:C,onChange:e=>w(e.target.value)})}),(0,W.jsxs)(`div`,{className:`grid grid-cols-2 gap-2`,children:[(0,W.jsx)(an,{label:`景别`,children:(0,W.jsxs)(i,{className:`input-pi !py-1.5 text-[12px]`,value:T,onChange:e=>E(e.target.value),children:[(0,W.jsx)(`option`,{children:`半身特写`}),(0,W.jsx)(`option`,{children:`全身`}),(0,W.jsx)(`option`,{children:`特写`}),(0,W.jsx)(`option`,{children:`七分身`}),(0,W.jsx)(`option`,{children:`胸部以上`})]})}),(0,W.jsx)(an,{label:`视角`,children:(0,W.jsxs)(i,{className:`input-pi !py-1.5 text-[12px]`,value:D,onChange:e=>k(e.target.value),children:[(0,W.jsx)(`option`,{children:`平视`}),(0,W.jsx)(`option`,{children:`仰视`}),(0,W.jsx)(`option`,{children:`俯视`}),(0,W.jsx)(`option`,{children:`微仰视`})]})})]}),(0,W.jsx)(an,{label:`肢体动作`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px]`,placeholder:`肢体动作描述`,value:A,onChange:e=>j(e.target.value)})}),(0,W.jsx)(an,{label:`表情`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px]`,placeholder:`表情描述`,value:M,onChange:e=>N(e.target.value)})})]}),(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-3`,children:[(0,W.jsxs)(`h3`,{className:`text-[13px] font-semibold text-pi-text mb-2.5 flex items-center gap-2`,children:[(0,W.jsx)(`span`,{className:`w-5 h-5 rounded-full bg-pi-accent/15 text-pi-accent text-[10px] font-bold flex items-center justify-center`,children:`3`}),`光影 · 氛围 · 风格`]}),(0,W.jsxs)(an,{label:`光影`,children:[(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:P,onChange:e=>F(e.target.value)}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1.5 mt-1.5`,children:Gt.map(e=>(0,W.jsx)(`button`,{type:`button`,onClick:()=>F(e),className:`px-2 py-1 rounded-full text-[11px] chip border ${P===e?`chip-pill is-on`:`chip-pill is-off`}`,children:e},e))})]}),(0,W.jsxs)(an,{label:`氛围`,children:[(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:I,onChange:e=>L(e.target.value)}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1.5 mt-1.5`,children:qt.map(e=>(0,W.jsx)(`button`,{type:`button`,onClick:()=>L(e),className:`px-2 py-1 rounded-full text-[11px] chip border ${I===e?`chip-pill is-on`:`chip-pill is-off`}`,children:e},e))})]}),(0,W.jsxs)(an,{label:`风格`,children:[(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,value:ee,onChange:e=>te(e.target.value)}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1.5 mt-1.5`,children:Kt.map(e=>(0,W.jsx)(`button`,{type:`button`,onClick:()=>te(e),className:`px-2 py-1 rounded-full text-[11px] chip border ${ee===e?`chip-pill is-on`:`chip-pill is-off`}`,children:e},e))})]}),(0,W.jsx)(an,{label:`背景`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px]`,placeholder:`背景环境描述`,value:ne,onChange:e=>R(e.target.value)})})]}),(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-2.5`,children:[(0,W.jsx)(`h3`,{className:`text-[13px] font-semibold text-pi-text mb-2.5`,children:`技术增强 & 输出`}),(0,W.jsx)(rn,{v:re,set:ie,label:`超高清画质（UHQ）`}),(0,W.jsx)(rn,{v:ae,set:oe,label:`零器材模式`}),(0,W.jsx)(rn,{v:se,set:ce,label:`去AI化真实感`}),(0,W.jsx)(rn,{v:le,set:ue,label:`构图系统`}),(0,W.jsx)(rn,{v:de,set:fe,label:`情绪光晕`}),(0,W.jsx)(`hr`,{className:`border-pi-border-soft my-2`}),(0,W.jsx)(an,{label:`输出平台`,children:(0,W.jsx)(`div`,{className:`flex gap-1.5`,children:[[`dreamina`,`即梦`],[`mj`,`MJ`],[`sd`,`SD`]].map(([e,t])=>(0,W.jsx)(`button`,{onClick:()=>me(e),className:`px-2.5 py-1 rounded-full text-[11px] chip border transition-colors duration-fast ${pe===e?`chip-pill is-on`:`chip-pill is-off`}`,children:t},e))})}),(0,W.jsxs)(`div`,{className:`flex items-center gap-3`,children:[(0,W.jsx)(rn,{v:ge,set:_e,label:`通用质量过滤`}),(0,W.jsx)(rn,{v:ve,set:z,label:`写实强化`}),(0,W.jsx)(rn,{v:ye,set:be,label:`纯净背景`})]}),(0,W.jsx)(`hr`,{className:`border-pi-border-soft my-2`}),(0,W.jsxs)(`div`,{className:`flex items-center gap-2.5 flex-wrap`,children:[(0,W.jsx)(rn,{v:xe,set:B,label:`🎲 赌图模式`}),xe&&(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)(`label`,{className:`text-[11px] text-pi-dim flex items-center gap-1.5`,children:[`命中概率`,(0,W.jsx)(`input`,{type:`range`,min:10,max:90,step:5,value:Math.round(Se*100),onChange:e=>V(e.target.value/100),className:`w-24 accent-pi-accent`}),(0,W.jsxs)(`span`,{className:`text-pi-text font-mono w-8 text-right`,children:[Math.round(Se*100),`%`]})]}),(0,W.jsxs)(`div`,{className:`flex items-center gap-1`,children:[(0,W.jsx)(`span`,{className:`text-[10px] text-pi-dim2`,children:`锁定:`}),[`gender`,`style`,`body`,`lighting`].map(e=>(0,W.jsx)(`button`,{onClick:()=>Ce(t=>{let n=new Set(t);return n.has(e)?n.delete(e):n.add(e),n}),className:`px-1.5 py-0.5 rounded-full text-[10px] border ${H.has(e)?`bg-pi-accent/15 text-pi-accent border-pi-accent/40`:`bg-transparent text-pi-dim2 border-pi-border-soft`}`,children:{gender:`性别`,style:`风格`,body:`身形`,lighting:`光影`}[e]},e))]})]})]})]}),(0,W.jsxs)(`div`,{className:`space-y-2`,children:[(0,W.jsx)(an,{label:`一句话灵感`,children:(0,W.jsx)(`input`,{className:`input-pi text-[12px] min-h-11`,placeholder:`谁、在哪、什么气质。空着就按当前格子生成。`,value:we,onChange:e=>Te(e.target.value)})}),(0,W.jsx)(Ae,{kind:`image`,idea:we||[u,C,A,ne,`${r}${o}岁`].filter(Boolean).join(`，`),draft:Oe,onFilled:({prompt:t,fields:n})=>{n!=null&&n.look&&d(n.look),n!=null&&n.outfit&&w(n.outfit),n!=null&&n.pose&&j(n.pose),n!=null&&n.expression&&N(n.expression),n!=null&&n.bg&&R(n.bg),n!=null&&n.lighting&&F(n.lighting),n!=null&&n.style&&te(n.style),n!=null&&n.mood&&L(n.mood),ke(t),De(t),e==null||e(t)}})]}),(0,W.jsxs)(`button`,{onClick:Fe,className:`w-full py-3 rounded-pi-lg bg-gradient-to-r from-pi-accent to-pi-accent2 text-white font-semibold text-sm tracking-wider hover:brightness-110 transition-colors duration-fast`,children:[(0,W.jsx)(O,{className:`w-4 h-4 inline mr-2`}),`生成提示词`]}),Ee&&(0,W.jsxs)(`div`,{className:`panel !p-3 space-y-3`,children:[(0,W.jsxs)(`div`,{className:`flex items-center justify-between`,children:[(0,W.jsx)(`span`,{className:`text-[13px] font-semibold text-pi-text`,children:`生成结果`}),(0,W.jsxs)(`div`,{className:`flex items-center gap-1.5`,children:[e&&(0,W.jsx)(`button`,{onClick:()=>e(Oe||Ee),className:`btn-tool text-xs`,children:`填入出图框`}),(0,W.jsx)(`button`,{onClick:Ie,className:`btn-tool text-xs inline-flex items-center gap-1.5`,children:je?(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(y,{className:`w-3.5 h-3.5 text-emerald-400`}),`已复制`]}):(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(he,{className:`w-3.5 h-3.5`}),`复制`]})})]})]}),(0,W.jsx)(`pre`,{className:`bg-black/30 rounded-pi-md p-3 text-[12px] text-pi-dim whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto font-mono`,children:Ee})]})]})}var sn=(0,U.lazy)(()=>P(()=>import(`./WebsiteBoard-DV1hI9nB.js`).then(e=>e.t),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]),import.meta.url));function cn(){return(0,W.jsx)(U.Suspense,{fallback:(0,W.jsx)(`p`,{role:`status`,className:`text-pi-dim py-8`,children:`正在打开网站工坊…`}),children:(0,W.jsx)(sn,{})})}var ln=[`characters`,`locations`,`props`,`wardrobe`,`rules`];function un(e,t,n,r){let i={...e.bible,style:{...e.bible.style,...t.style}};for(let n of ln){let r=e.bible[n]||[],a=Array.isArray(t[n])?t[n]:[],o=r.map(e=>({...e}));for(let e of a){let t=o.findIndex(t=>t.id&&t.id===e.id||t.name&&t.name===e.name||t.text&&t.text===e.text);t>=0?o[t]={...o[t],...Object.fromEntries(Object.entries(e).filter(([,e])=>e!==``&&e!=null))}:o.push(e)}i[n]=o.map((e,t)=>({...e,id:String(e.id||`${n}-${t+1}`),name:String(e.name||e.text||``)}))}return{bible:i,scenes:e.scenes.map(e=>{var i,a,o,s,c;if(e.id!==n)return e;let l=e.beats.find(e=>e.id===r)||{id:r,kind:`image`,prompt:``,references:[]},u={...l,kind:[`novel`,`image`,`video`].includes((i=t.beat)==null?void 0:i.kind)?t.beat.kind:l.kind,prompt:((a=t.beat)==null||(a=a.prompt)==null?void 0:a.trim())||l.prompt,dialogue:((o=t.beat)==null||(o=o.dialogue)==null?void 0:o.trim())||l.dialogue};return{...e,title:((s=t.scene)==null||(s=s.title)==null?void 0:s.trim())||e.title,summary:((c=t.scene)==null||(c=c.summary)==null?void 0:c.trim())||e.summary,beats:e.beats.some(e=>e.id===r)?e.beats.map(e=>e.id===r?u:e):[...e.beats,u]}})}}var dn=new Set([`id`,`refImage`,`ref`]);function fn(e){return Object.fromEntries([...ln.map(t=>[t,(e[t]||[]).map(e=>Object.entries(e).filter(([e,t])=>!dn.has(e)&&t).map(([,e])=>e).join(`；`)).join(`
`)]),[`style`,Object.values(e.style||{}).join(`；`)]])}function pn(e,t){let n=fn(e),r={...e};for(let i of ln){if(t[i]===n[i])continue;let a=(t[i]||``).split(`
`).map(e=>e.trim()).filter(Boolean),o=Array.isArray(e[i])?e[i]:[];r[i]=a.map((e,t)=>{let n=o.find(t=>String((t==null?void 0:t.name)||``)===e||String((t==null?void 0:t.text)||``)===e)||o[t];return n?{...n,id:String(n.id||`${i}-${t+1}`),name:e,text:e}:{id:`${i}-${t+1}`,name:e,text:e}})}return t.style!==n.style&&(r.style={visual:t.style}),r}function mn({busy:e,onStart:t,children:n}){let[r,a]=(0,U.useState)(``),[o,s]=(0,U.useState)(`novel`);return(0,W.jsxs)(`section`,{className:`story-start`,children:[(0,W.jsx)(`h2`,{children:`从一个想法，开始一个故事`}),(0,W.jsx)(`p`,{children:`你定方向，AI 整理人物和开场。先完成一段，再沿着同一份设定往下创作。`}),(0,W.jsx)(`label`,{htmlFor:`story-idea`,children:`描述你的故事`}),(0,W.jsx)(`textarea`,{id:`story-idea`,value:r,onChange:e=>a(e.target.value),disabled:e,placeholder:`例如：一个胆小的少年穿越到武道世界，靠谨慎和智慧慢慢变强。先写雨夜破庙的开场。`,rows:5}),(0,W.jsxs)(`div`,{className:`story-examples`,children:[(0,W.jsx)(`span`,{children:`试试：`}),[`一个胆小少年在武道世界慢慢变强`,`女孩登上雾海列车，寻找失踪的父亲`].map(t=>(0,W.jsx)(`button`,{disabled:e,onClick:()=>a(t),children:t},t))]}),n&&(0,W.jsxs)(`details`,{className:`story-settings`,children:[(0,W.jsxs)(`summary`,{children:[`选择构思模型 `,(0,W.jsx)(`span`,{children:`也可以交给元枢自动选择`})]}),n]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsxs)(`label`,{children:[`先做什么`,(0,W.jsxs)(i,{value:o,disabled:e,onChange:e=>s(e.target.value),children:[(0,W.jsx)(`option`,{value:`novel`,children:`小说段落`}),(0,W.jsx)(`option`,{value:`image`,children:`故事画面`}),(0,W.jsx)(`option`,{value:`video`,children:`视频片段`})]})]}),(0,W.jsx)(`button`,{className:`btn-primary`,disabled:e||!r.trim(),onClick:()=>t(r.trim(),o),children:`让 AI 搭好开场`})]}),(0,W.jsx)(`p`,{className:`story-hint`,children:`先生成可修改的草稿，不会立即调用生图或视频模型。`})]})}var hn=[{id:`cinematic-real`,name:`电影感写实`,tags:[`写实`,`通用`],visual:`电影感写实摄影，浅景深，自然光为主，肤色真实，胶片颗粒轻微，35mm 镜头质感`,tone:`克制、留白，情绪藏在动作与停顿里，不靠旁白解释`},{id:`three-d-movie`,name:`3D 动画电影`,tags:[`3D`,`合家欢`],visual:`皮克斯风格 3D 动画电影质感，圆润造型，柔和全局光，材质细腻，色温暖`,tone:`明快、有幽默感，冲突用夸张动作与表情表达`},{id:`guoman-2d`,name:`国漫二维`,tags:[`二维`,`国风`],visual:`国漫二维赛璐璐动画，线条利落，色彩饱和，背景有大面积留白与山水意趣`,tone:`热血与义气并重，台词短促有力`},{id:`wuxia-ink`,name:`水墨武侠`,tags:[`水墨`,`国风`],visual:`水墨意境，墨色浓淡分层，人物以线描为主，背景写意留白，偶有飞白笔触`,tone:`留白与暗示为主，动作写意，重意境轻图解`},{id:`documentary`,name:`纪录片手持`,tags:[`写实`,`纪实`],visual:`手持纪实摄影，现场光，构图不完美但真实，轻微呼吸感，无调色滤镜`,tone:`平视、不煽情，让被拍的人自己说话`},{id:`film-noir`,name:`黑色电影`,tags:[`黑白`,`悬疑`],visual:`黑白高对比，硬光与大面积阴影，百叶窗条纹光，湿地面反光`,tone:`冷硬、宿命感，对白简短、话里有话`},{id:`cyberpunk`,name:`赛博朋克`,tags:[`科幻`,`霓虹`],visual:`赛博朋克夜景，霓虹与湿地面反光，蓝紫与青色主调，体积光，高密度城市细节`,tone:`疏离、焦虑，信息过载下的人情味`},{id:`anime-jp`,name:`日式动画`,tags:[`二维`,`青春`],visual:`日式电视动画质感，平涂色彩，干净的轮廓线，天空与云占比大，光斑与逆光`,tone:`细腻、含蓄，情绪靠停顿与长镜表达`},{id:`healing-daily`,name:`治愈日常`,tags:[`写实`,`治愈`],visual:`低饱和暖调，柔和自然光，生活质感道具，浅景深，安静留白`,tone:`温和、不说教，用小事推进`},{id:`short-drama-hook`,name:`短剧强钩子`,tags:[`短剧`,`竖屏`],visual:`竖屏构图，人物近景为主，光线清晰不晦涩，画面对比强，信息一眼可读`,tone:`前 3 秒出冲突，每集结尾留钩子，台词直给不绕弯`}];function gn(e){return hn.find(t=>t.id===e)}function _n({values:e,busy:t,characters:n,locations:r=[],props:a=[],externalAssets:o=0,colorCardId:s=``,globalColorCardId:c=``,onPortrait:u,onAssetRef:d,onLocalizeAll:f,onColorCard:p,onChange:m,onSave:h}){var g,_,v;let y=e=>/^https?:/i.test(String(e||``)),b=n.filter(e=>e.refImage).length;return(0,W.jsxs)(`details`,{className:`story-settings`,children:[(0,W.jsxs)(`summary`,{children:[`人物与连续性设定 `,(0,W.jsx)(`span`,{children:`每一段都会使用，展开修改`})]}),o>0&&(0,W.jsxs)(`div`,{className:`story-external`,children:[(0,W.jsxs)(`span`,{children:[`有 `,(0,W.jsx)(`strong`,{children:o}),` 个产物还挂在外站临时链接上（会过期）。参考图与产出都算在内。`]}),(0,W.jsx)(`button`,{type:`button`,className:`btn-ghost`,disabled:t||!f,onClick:f,children:`把外站的产物拉到本地`})]}),[{key:`character`,label:`角色定妆照`,list:n,hint:`锁住人物外貌`,cta:`生成定妆照`},{key:`location`,label:`场景参考图`,list:r,hint:`锁住"同一个地方"的样子，避免环境漂移`,cta:`生成场景图`},{key:`prop`,label:`道具参考图`,list:a,hint:`锁住关键道具的材质与细节`,cta:`生成道具图`}].filter(e=>e.list.length>0).map(e=>{let n=e.list.filter(e=>e.refImage).length;return(0,W.jsxs)(`div`,{className:`story-portraits`,children:[(0,W.jsxs)(`div`,{className:`story-portraits-head`,children:[(0,W.jsx)(`strong`,{children:e.label}),(0,W.jsxs)(`span`,{className:`story-hint`,children:[e.hint,`（已有 `,n,`/`,e.list.length,`）`]})]}),(0,W.jsx)(`div`,{className:`story-portrait-list`,children:e.list.map(n=>{let r=e.key===`character`&&Array.isArray(n.looks)?n.looks:[],i=r.filter(e=>e.refImage).length,a=r.length&&r[0].refImage||n.refImage;return(0,W.jsxs)(`div`,{className:`story-portrait-card`,children:[a?(0,W.jsx)(`img`,{src:l(String(a)),alt:`${n.name||n.id} 的参考图`}):(0,W.jsx)(`div`,{className:`story-portrait-empty`,"aria-hidden":`true`,children:`未生成`}),(0,W.jsx)(`strong`,{title:n.name||n.id,children:n.name||n.id}),r.length>0&&(0,W.jsxs)(`span`,{className:`story-hint`,children:[`已添加形象 `,i,`/`,r.length]}),y(n.refImage)&&(0,W.jsx)(`span`,{className:`story-portrait-warn`,children:`外链 · 会过期`}),e.key===`character`&&(0,W.jsxs)(`div`,{className:`story-look-row`,children:[(0,W.jsx)(`span`,{className:`story-look-title`,children:`形象`}),(0,W.jsxs)(`div`,{className:`story-look-list`,children:[r.map(e=>(0,W.jsx)(`span`,{className:`story-look${e.refImage?` is-done`:``}`,title:e.refImage?`已生成`:`还没生成`,children:(0,W.jsx)(`button`,{type:`button`,className:`story-look-btn`,disabled:t,onClick:()=>u(n,e.name),children:e.name||`形象`})},e.id||e.name)),r.length===0&&(0,W.jsx)(`span`,{className:`story-hint`,children:`还没有形象变体`}),(0,W.jsx)(`button`,{type:`button`,className:`story-look-add`,disabled:t,title:`换装、雨夜、便装……每种形象各生成一张；换装段落才有一致的参考图`,onClick:()=>{let e=window.prompt(`新形象叫什么？（例如：战斗装束 / 便装 / 雨夜）`,``);e&&e.trim()&&u(n,e.trim())},children:`＋ 新增形象`})]}),r.length>0&&(0,W.jsxs)(`span`,{className:`story-hint`,children:[`已生成 `,i,`/`,r.length]})]}),(0,W.jsx)(`div`,{className:`story-actions`,children:(0,W.jsx)(`button`,{type:`button`,className:`btn-ghost`,disabled:t,title:e.key===`character`?`重新生成基础形象（脸与体格的那张基准图）`:void 0,onClick:()=>e.key===`character`?u(n):d==null?void 0:d(e.key,n),children:n.refImage?`重新生成`:e.cta})})]},n.id)})})]},e.key)}),n.length>0&&b<n.length&&(0,W.jsx)(`p`,{className:`story-hint`,children:`还没有定妆照的角色只能靠文字描述，人物一致性会差很多。`}),(0,W.jsxs)(`div`,{className:`story-style-presets`,children:[(0,W.jsxs)(`label`,{children:[`统一画风`,(0,W.jsxs)(i,{"aria-label":`风格预设`,disabled:t,defaultValue:``,onChange:t=>{let n=gn(t.target.value);n&&m({...e,style:`${n.visual}；${n.tone}（${n.name}）`})},children:[(0,W.jsx)(`option`,{value:``,children:`选一个预设填进「文字与画面风格」`}),hn.map(e=>(0,W.jsxs)(`option`,{value:e.id,children:[e.name,`（`,e.tags.join(`/`),`）`]},e.id))]})]}),(0,W.jsxs)(`span`,{className:`story-hint`,children:[`预置了 `,hn.length,` 种画风，选完仍可手改`]})]}),(0,W.jsxs)(`div`,{className:`story-color-cards`,children:[(0,W.jsxs)(`div`,{className:`story-color-cards-head`,children:[(0,W.jsx)(`strong`,{children:`配色卡`}),(0,W.jsx)(`span`,{className:`story-hint`,children:s?`这一部戏单独用「${((g=oe(s))==null?void 0:g.name)||s}」，每一镜的提示词都会按它写色调`:c?`跟随全局「${((_=oe(c))==null?void 0:_.name)||c}」（在主题页「创作配色卡」里改）`:`两套 ${le.length} 组，选了就写进画面/视频提示词的「色调」`})]}),(0,W.jsxs)(`div`,{className:`story-color-card-list`,children:[(0,W.jsx)(`button`,{type:`button`,className:`story-color-card-none${s?``:` is-active`}`,disabled:t,"aria-pressed":!s,onClick:()=>p==null?void 0:p(``),children:c?`跟随全局（${((v=oe(c))==null?void 0:v.name)||c}）`:`不指定`}),Object.values(pe).map(e=>(0,W.jsxs)(`div`,{className:`story-color-card-group`,children:[(0,W.jsx)(`span`,{className:`story-color-card-group-name`,children:e.name}),(0,W.jsx)(`div`,{className:`story-color-card-list`,children:le.filter(t=>t.family===e.id).map(e=>{let n=s===e.id;return(0,W.jsxs)(`button`,{type:`button`,disabled:t,"aria-pressed":n,"aria-label":`配色卡 ${e.name}：${e.top} 到 ${e.bottom}`,title:`${e.top} → ${e.bottom}`,className:`story-color-card${n?` is-active`:``}`,onClick:()=>p==null?void 0:p(e.id),children:[(0,W.jsx)(`span`,{className:`story-color-card-swatch`,style:{background:fe(e)}}),(0,W.jsx)(`span`,{className:`story-color-card-name`,children:e.name})]},e.id)})})]},e.id))]})]}),(0,W.jsx)(`div`,{className:`story-settings-grid`,children:[[`characters`,`人物与外貌`],[`locations`,`场景`],[`wardrobe`,`服装`],[`props`,`道具`],[`rules`,`必须遵守的规则`],[`style`,`文字与画面风格`]].map(([n,r])=>(0,W.jsxs)(`label`,{children:[r,(0,W.jsx)(`textarea`,{value:e[n]||``,rows:3,disabled:t,onChange:t=>m({...e,[n]:t.target.value}),placeholder:`补充${r}`})]},n))}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:h,children:`保存设定`})]})}function vn({colorCardId:e,toneOverride:t=``,note:n=``,global:r=!1}){var i;let a=oe(e);if(!a)return null;let o=String(t||``).trim(),s=((i=pe[a.family||`morandi`])==null?void 0:i.short)||``;return(0,W.jsxs)(`div`,{className:`story-color-chip`,"data-color-card":a.id,children:[(0,W.jsx)(`span`,{className:`story-color-chip-swatch`,style:{background:fe(a)},"aria-hidden":`true`}),(0,W.jsxs)(`span`,{className:`story-color-chip-text`,children:[(0,W.jsxs)(`strong`,{children:[`配色 · `,a.name,s?`（${s}）`:``,r?` · 跟随全局`:``]}),(0,W.jsxs)(`span`,{className:`story-color-chip-hex`,children:[a.top,` → `,a.bottom,` · 竖向渐变、上深下浅`]}),o?(0,W.jsxs)(`em`,{className:`story-color-chip-override`,children:[`这一段破格：`,o]}):(0,W.jsx)(`em`,{className:`story-color-chip-inherit`,children:n||`这一段按整片配色写「色调」`})]})]})}var yn={queued:`待执行`,running:`正在生成`,failed:`生成失败`,succeeded:`已生成`,degraded:`已生成 · 请核对连续性`};function bn(e){let t=(e.outputAssets||[]).find(e=>(e.type===`image`||e.type===`video`)&&e.url);return t?{type:t.type,src:l(String(t.url))}:null}var xn=e=>{var t,n;return[{k:`模型`,v:`${((t=e.model)==null?void 0:t.provider)||`?`}/${((n=e.model)==null?void 0:n.id)||`?`}`},{k:`seed`,v:e.seed==null?`（没记）`:String(e.seed)},{k:`状态`,v:yn[e.status]||e.status},{k:`生成时间`,v:e.createdAt?new Date(e.createdAt).toLocaleString(`zh-CN`):`—`},{k:`参数`,v:Object.entries(e.params||{}).map(([e,t])=>`${e}=${t}`).join(` / `)||`—`},{k:`耗时`,v:e.finishedAt&&e.createdAt?`${Math.max(0,Math.round((new Date(e.finishedAt).getTime()-new Date(e.createdAt).getTime())/1e3))} 秒`:`—`}]};function Sn({run:e,saving:t,onSave:n}){let r=e.outputAssets||[];return r.length?(0,W.jsx)(W.Fragment,{children:r.map((r,i)=>{let a=String(r.url||``),o=a?l(a):``,s=r.type===`video`?`mp4`:r.type===`image`?`png`:`txt`;return(0,W.jsxs)(`div`,{className:`story-output`,children:[r.type===`image`&&o&&(0,W.jsx)(`img`,{src:o,alt:`本段生成画面`}),r.type===`video`&&o&&(0,W.jsx)(`video`,{src:o,controls:!0,playsInline:!0,preload:`metadata`}),r.type===`text`&&(0,W.jsx)(`div`,{className:`story-prose`,children:String(r.text||``)}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[o&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>n(a,`故事-${e.beatId}-v${e.id.slice(0,6)}-${i+1}.${s}`),children:t?`保存中…`:`下载这一版`}),o&&(0,W.jsx)(`a`,{href:o,target:`_blank`,rel:`noopener noreferrer`,children:`打开原文件`})]})]},r.id||i)})}):(0,W.jsx)(`div`,{className:`story-output-empty`,children:e.status===`running`?`模型正在生成，完成后结果会出现在这里。`:`这一版没有产出成品。`})}function Cn({scene:e,beat:t,busy:n,onRerun:r,onCheck:i,onDelete:a,onLocalize:o,onAdopt:s,canAdopt:c}){let l=(e.outputs||[]).filter(e=>e.beatId===t.id).slice().reverse(),[u,d]=(0,U.useState)(``),[p,m]=(0,U.useState)(!1),[h,g]=(0,U.useState)(``),[_,v]=(0,U.useState)(!1),[y,b]=(0,U.useState)([]),x=e=>b(t=>t.includes(e)?t.filter(t=>t!==e):t.length>=4?[...t.slice(1),e]:[...t,e]),S=y.map(e=>l.find(t=>t.id===e)).filter(Boolean),C=async(e,t)=>{m(!0);try{d(await f(e,t,d))}catch(e){d((e==null?void 0:e.message)||`下载未完成，请重试`)}finally{m(!1)}},w=e=>l.length-l.findIndex(t=>t.id===e.id);return(0,W.jsxs)(`section`,{className:`story-results${S.length>=2?` is-compare`:``}`,"aria-label":`生成预览`,children:[(0,W.jsxs)(`div`,{className:`story-section-head`,children:[(0,W.jsx)(`h2`,{children:`本段结果`}),(0,W.jsx)(`span`,{children:l.length?`${l.length} 个版本 · 全部保留，新的在最上面`:`还没有成品`})]}),l.length>1&&(0,W.jsxs)(`div`,{className:`story-version-strip`,children:[(0,W.jsx)(`div`,{className:`story-version-strip-items`,children:l.map(e=>{var n;let r=bn(e),i=y.includes(e.id);return(0,W.jsxs)(`button`,{type:`button`,className:`story-version-thumb${i?` is-on`:``}${t.chosenRunId===e.id?` is-chosen`:``}`,onClick:()=>x(e.id),title:`第 ${w(e)} 版 · ${yn[e.status]||e.status}${e.seed==null?``:` · seed ${e.seed}`}（点击加入/移出对比）`,children:[(r==null?void 0:r.type)===`video`?(0,W.jsx)(`video`,{src:r.src,muted:!0,playsInline:!0,preload:`metadata`}):r?(0,W.jsx)(`img`,{src:r.src,alt:`第 ${w(e)} 版`}):(0,W.jsx)(`span`,{className:`story-version-thumb-none`,children:((n=yn[e.status])==null?void 0:n.slice(0,2))||`—`}),(0,W.jsxs)(`em`,{children:[`v`,w(e)]}),t.chosenRunId===e.id&&(0,W.jsx)(`i`,{className:`story-version-thumb-badge`,children:`采用`})]},e.id)})}),(0,W.jsxs)(`div`,{className:`story-version-strip-side`,children:[(0,W.jsx)(`span`,{className:`story-hint`,children:y.length?`已选 ${y.length} 版对比`:`点缩略图选 2~4 版并排对比`}),y.length>0&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!!n,onClick:()=>b([]),children:`取消对比`})]})]}),S.length>=2&&(0,W.jsx)(`div`,{className:`story-compare`,"aria-label":`版本并排对比`,children:(0,W.jsx)(`div`,{className:`story-compare-grid`,style:{gridTemplateColumns:`repeat(${Math.min(S.length,4)}, minmax(0,1fr))`},children:S.map(e=>{var r;let i=bn(e);return(0,W.jsxs)(`div`,{className:`story-compare-cell`,children:[(0,W.jsxs)(`div`,{className:`story-compare-head`,children:[(0,W.jsxs)(`strong`,{children:[`第 `,w(e),` 版`]}),t.chosenRunId===e.id?(0,W.jsx)(`span`,{className:`story-version-badge`,children:`成片采用`}):null]}),(0,W.jsx)(`div`,{className:`story-compare-media`,children:(i==null?void 0:i.type)===`video`?(0,W.jsx)(`video`,{src:i.src,controls:!0,muted:!0,playsInline:!0,preload:`metadata`}):i?(0,W.jsx)(`img`,{src:i.src,alt:`第 ${w(e)} 版`}):(0,W.jsx)(`div`,{className:`story-output-empty`,children:`这一版没有可视产物`})}),(0,W.jsx)(`dl`,{className:`story-compare-meta`,children:xn(e).map(e=>(0,W.jsxs)(`div`,{className:`story-compare-row`,children:[(0,W.jsx)(`dt`,{children:e.k}),(0,W.jsx)(`dd`,{title:e.v,children:e.v})]},e.k))}),(r=e.degradation)!=null&&r.length?(0,W.jsx)(`p`,{className:`story-hint`,children:e.degradation.join(`；`)}):null,s&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!!n||t.chosenRunId===e.id,onClick:()=>s(e),children:t.chosenRunId===e.id?`已采用`:`采用这一版`})]},e.id)})})}),!l.length&&(0,W.jsx)(`div`,{className:`story-output-empty`,children:`本段还没有成品。检查左侧内容，然后点击“生成当前段落/画面/视频”。`}),l.map((e,u)=>{var d,f,m,b;return(0,W.jsxs)(`article`,{className:`story-version`,children:[(0,W.jsxs)(`div`,{className:`story-version-head`,children:[(0,W.jsxs)(`strong`,{children:[`第 `,l.length-u,` 版`]}),t.chosenRunId===e.id&&(0,W.jsx)(`span`,{className:`story-version-badge`,children:`成片采用`}),(0,W.jsxs)(`span`,{children:[yn[e.status]||e.status,` · `,(d=e.model)==null?void 0:d.provider,`/`,(f=e.model)==null?void 0:f.id,` · `,new Date(e.createdAt).toLocaleString(`zh-CN`),e.seed==null?``:` · seed ${e.seed}`]}),(0,W.jsxs)(`label`,{className:`story-version-pick`,children:[(0,W.jsx)(`input`,{type:`checkbox`,checked:y.includes(e.id),onChange:()=>x(e.id)}),` 加入对比`]})]}),(m=e.degradation)!=null&&m.length?(0,W.jsxs)(`div`,{role:e.status===`failed`?`alert`:`note`,className:`story-notice`,children:[e.degradation.join(`；`),e.status===`failed`?`。可以更换模型后重试，已有版本仍保留。`:``]}):null,(0,W.jsx)(Sn,{run:e,saving:p,onSave:C}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[s&&(0,W.jsx)(`button`,{className:`btn-primary`,disabled:!!n||t.chosenRunId===e.id,onClick:()=>s(e),children:t.chosenRunId===e.id?`成片采用这一版`:c===!1?`采用这一版（非视频片段）`:`采用这一版`}),i&&e.status===`running`&&e.taskId&&(0,W.jsxs)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>i(e),children:[`查一次（任务号 `,String(e.taskId).slice(0,12),`）`]}),r&&(0,W.jsxs)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>r(e),children:[`照这版重跑 · 同 seed`,e.seed==null?`（这一版没记 seed）`:` ${e.seed}`]}),o&&(e.outputAssets||[]).some(e=>/^https?:/i.test(String(e.url||``)))&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>o(e),children:`外链产物 · 下载到本地`}),a&&h!==e.id&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>{g(e.id),v(!1)},children:`删除这一版`})]}),a&&h===e.id&&(0,W.jsxs)(`div`,{className:`story-confirm`,role:`alertdialog`,"aria-label":`确认删除第 ${l.length-u} 版`,children:[(0,W.jsxs)(`p`,{children:[`要删掉`,(0,W.jsxs)(`strong`,{children:[`第 `,l.length-u,` 版`]}),`（`,yn[e.status]||e.status,(b=e.outputAssets)!=null&&b.length?` · ${e.outputAssets.length} 个成品`:``,`）。删记录不可恢复。`]}),(0,W.jsxs)(`label`,{children:[(0,W.jsx)(`input`,{type:`checkbox`,checked:_,disabled:n,onChange:e=>v(e.target.checked)}),` 只从列表里移除，文件留着`]}),(0,W.jsxs)(`p`,{className:`story-hint`,children:[_?`文件会留在工作空间里，可以从「资产」里找回来。`:(0,W.jsxs)(W.Fragment,{children:[`文件也会一起删——但`,(0,W.jsx)(`strong`,{children:`只要还有别的地方（别的段、别的项目）在用它，就会自动保留`}),`，并告诉你原因。`]}),e.status===`running`?` 这一版还在排队，上游出的片子删掉后就收不回来了。`:``]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`button`,{className:`btn-primary`,disabled:n,onClick:()=>{a(e,{keepFiles:_}),g(``)},children:`确认删除`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>g(``),children:`取消`})]})]})]},e.id)}),u&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:u})]})}var wn={queued:`待执行`,running:`正在生成`,failed:`生成失败`,succeeded:`已生成`,degraded:`已生成 · 请核对连续性`},Tn={novel:`段落`,image:`画面`,video:`视频`};function En({project:e,onPick:t}){let[n,r]=(0,U.useState)(``),[i,a]=(0,U.useState)(!1),[o,s]=(0,U.useState)(!0),[c,u]=(0,U.useState)(!0),{products:d,counts:p,films:m,hidden:h}=(0,U.useMemo)(()=>{let t=new Map,n=0;for(let r of e.scenes||[])for(let e of r.beats||[])n+=1,t.set(e.id,{no:n,prompt:e.prompt||``,sceneTitle:r.title||``});let r=[],i={image:0,video:0,text:0},a=0;for(let n of e.scenes||[])for(let e of n.outputs||[]){let o=e.outputAssets||[];if(!o.length&&(a+=1,c))continue;let s=t.get(e.beatId),l=Number.isFinite(e.beatNo);r.push({run:e,sceneTitle:e.sceneTitle||(s==null?void 0:s.sceneTitle)||n.title||``,beatNo:l?Number(e.beatNo):(s==null?void 0:s.no)??0,beatPrompt:(s==null?void 0:s.prompt)||``,stamped:l});for(let e of o)i[e.type]!=null&&(i[e.type]+=1)}return r.sort((e,t)=>String(t.run.createdAt).localeCompare(String(e.run.createdAt))),{products:r,counts:i,films:[...e.films||[]].reverse(),hidden:a}},[e,c]),g=async(e,t)=>{a(!0);try{r(await f(e,t,r))}catch(e){r((e==null?void 0:e.message)||`下载未完成，请重试`)}finally{a(!1)}},_=p.image+p.video+p.text;return(0,W.jsx)(`section`,{className:`story-products`,"aria-label":`作品列表`,children:(0,W.jsxs)(`details`,{open:o,onToggle:e=>s(e.currentTarget.open),children:[(0,W.jsxs)(`summary`,{children:[(0,W.jsx)(`span`,{className:`story-products-title`,children:`作品列表`}),(0,W.jsx)(`span`,{className:`story-products-count`,children:`${d.length} 次生成 · 成品 ${_} 个（画面 ${p.image} / 视频 ${p.video} / 正文 ${p.text}）${m.length?` · 成片 ${m.length} 版`:``}`})]}),(0,W.jsxs)(`div`,{className:`story-products-tools`,children:[(0,W.jsxs)(`label`,{className:`story-products-filter`,children:[(0,W.jsx)(`input`,{type:`checkbox`,checked:c,onChange:e=>u(e.target.checked)}),`只看有产物的`]}),!c&&h>0&&(0,W.jsxs)(`span`,{className:`story-hint`,children:[`另有 `,h,` 次运行没有产出（失败或未接引擎）`]})]}),m.length>0&&(0,W.jsxs)(`div`,{className:`story-films`,children:[(0,W.jsxs)(`h3`,{className:`story-films-title`,children:[`成片 · `,m.length,` 版`]}),(0,W.jsx)(`ul`,{className:`story-film-list`,children:m.map((e,t)=>(0,W.jsxs)(`li`,{className:`story-film-item`,children:[(0,W.jsx)(`video`,{className:`story-product-thumb`,src:l(e.url),controls:!0,playsInline:!0,preload:`metadata`}),(0,W.jsxs)(`div`,{className:`story-film-meta`,children:[(0,W.jsxs)(`strong`,{children:[`第 `,m.length-t,` 版 · `,e.clipCount,` 段拼接`,e.method===`copy`?`（单段直落）`:``]}),(0,W.jsx)(`span`,{children:new Date(e.createdAt).toLocaleString(`zh-CN`)}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`a`,{href:l(e.url),target:`_blank`,rel:`noopener noreferrer`,children:`打开成片`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:i,onClick:()=>g(e.url,`成片-第${m.length-t}版.mp4`),children:`下载成片`})]})]})]},e.id))})]}),!d.length&&(0,W.jsx)(`div`,{className:`story-output-empty`,children:c&&h>0?`这个项目还没有跑出过成品，但有 ${h} 次运行没有产出——勾掉「只看有产物的」可以看到它们失败的具体原因。`:`这个项目还没有跑出过成品。生成之后，每一次都会留在这里，不会被后来的覆盖。`}),d.length>0&&(0,W.jsx)(`div`,{className:`story-product-grid`,children:d.map(e=>{var n;let r=e.run.outputAssets||[],a=r.find(e=>e.type!==`text`)||r[0],o=String((a==null?void 0:a.url)||``),s=r.filter(e=>e.type===`text`&&e.text).map(e=>String(e.text)).join(`
`),c=r.filter(e=>String(e.url||``)),u=e.stamped?``:`（按当前分镜顺序推算）`;return(0,W.jsxs)(`article`,{className:`story-product-card`,children:[(0,W.jsxs)(`div`,{className:`story-product-card-head`,children:[(0,W.jsxs)(`strong`,{children:[e.beatNo?`第 ${e.beatNo} 段${u}`:`未编号段`,` · `,Tn[e.run.kind]||e.run.kind]}),(0,W.jsx)(`span`,{children:wn[e.run.status]||e.run.status})]}),(0,W.jsxs)(`div`,{className:`story-product-meta`,children:[e.sceneTitle?`${e.sceneTitle} · `:``,new Date(e.run.createdAt).toLocaleString(`zh-CN`)]}),(a==null?void 0:a.type)===`image`&&o&&(0,W.jsx)(`img`,{className:`story-product-thumb`,src:l(o),alt:`第 ${e.beatNo} 段画面`}),(a==null?void 0:a.type)===`video`&&o&&(0,W.jsx)(`video`,{className:`story-product-thumb`,src:l(o),controls:!0,playsInline:!0,preload:`metadata`}),s&&(0,W.jsxs)(`div`,{className:`story-product-prose`,children:[s.slice(0,240),s.length>240?`…`:``]}),!r.length&&(n=e.run.degradation)!=null&&n.length?(0,W.jsx)(`div`,{className:`story-product-fail`,children:e.run.degradation.join(`；`)}):null,e.beatPrompt&&(0,W.jsx)(`div`,{className:`story-product-prompt`,children:e.beatPrompt.slice(0,80)}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:i,onClick:()=>t(e.run.beatId),children:`定位到本段`}),c.map((t,n)=>{let r=t.type===`video`?`mp4`:t.type===`image`?`png`:`txt`;return(0,W.jsxs)(`button`,{className:`btn-ghost`,disabled:i,onClick:()=>g(String(t.url),`故事-第${e.beatNo}段-${e.run.id.slice(0,6)}.${r}`),children:[`下载 `,n+1]},t.id||n)}),o&&(0,W.jsx)(`a`,{href:l(o),target:`_blank`,rel:`noopener noreferrer`,children:`打开`})]})]},e.run.id)})}),n&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:n})]})})}var Dn={image:`画面`,video:`视频`,text:`文本`},On=4e3;function kn({materials:e,busy:t,onChange:n}){let[r,a]=(0,U.useState)(!1),[s,c]=(0,U.useState)(`artifact`),[u,d]=(0,U.useState)(`image`),[f,m]=(0,U.useState)(``),[h,g]=(0,U.useState)(``),[v,y]=(0,U.useState)(``),[b,x]=(0,U.useState)(``),[S,C]=(0,U.useState)(!1),{data:w}=_(r?`story-artifacts`:null,()=>p.artifacts(),{revalidateOnFocus:!1,dedupingInterval:15e3}),{data:T}=_(r&&s===`novel`?`story-novels`:null,()=>o.books(),{revalidateOnFocus:!1}),{data:E}=_(r&&s===`novel`&&h?`story-novel-${h}`:null,()=>o.detail(h),{revalidateOnFocus:!1}),D=(w==null?void 0:w.artifacts)||[],O=(T==null?void 0:T.books)||[],k=(E==null?void 0:E.chapters)||[],A=e=>/image|图片/i.test(e.type)||/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(e.name)?`image`:/video|视频/i.test(e.type)||/\.(mp4|webm|mov|mkv)$/i.test(e.name)?`video`:``,j=D.filter(e=>A(e)===u),M=(t,n,r)=>e.some(e=>e.type===t&&(n?e.url===n:e.text===r)),N=(t,r)=>{if(r){x(`这一段已经挂过同一个素材了`);return}n([...e,t]),x(``)};return(0,W.jsxs)(`div`,{className:`story-materials`,children:[(0,W.jsxs)(`div`,{className:`story-materials-head`,children:[(0,W.jsxs)(`span`,{children:[`本段素材 · `,e.length?`${e.length} 个`:`未挂载`]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>a(e=>!e),children:r?`收起`:`从别处挂素材`})]}),e.length>0&&(0,W.jsx)(`ul`,{className:`story-material-chips`,children:e.map(r=>(0,W.jsxs)(`li`,{className:`story-material-chip`,children:[r.type===`image`&&r.url&&(0,W.jsx)(`img`,{src:l(r.url),alt:r.name||`素材`}),(0,W.jsxs)(`span`,{className:`story-material-name`,title:r.name||r.url,children:[Dn[r.type]||r.type,` · `,r.name||r.url]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>n(e.filter(e=>e.id!==r.id)),children:`移除`})]},r.id))}),r&&(0,W.jsxs)(`div`,{className:`story-material-picker`,children:[(0,W.jsxs)(`div`,{className:`story-material-tabs`,children:[(0,W.jsx)(`button`,{className:s===`artifact`?`is-active`:``,onClick:()=>c(`artifact`),children:`工作台产物`}),(0,W.jsx)(`button`,{className:s===`novel`?`is-active`:``,onClick:()=>c(`novel`),children:`小说正文`})]}),s===`artifact`&&(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)(`div`,{className:`story-material-row`,children:[(0,W.jsxs)(i,{"aria-label":`素材类型`,value:u,onChange:e=>{d(e.target.value),m(``)},children:[(0,W.jsx)(`option`,{value:`image`,children:`画面`}),(0,W.jsx)(`option`,{value:`video`,children:`视频`})]}),(0,W.jsxs)(i,{"aria-label":`选择产物`,value:f,onChange:e=>m(e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:j.length?`从生成物里选（${j.length} 个）`:`生成物里还没有这类文件`}),j.slice(0,200).map(e=>(0,W.jsx)(`option`,{value:e.url,children:e.name},e.url))]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t||!f,onClick:()=>{let e=j.find(e=>e.url===f);if(!e){x(`先选一个产物`);return}let t=u;N({id:`in-${Date.now().toString(36)}`,type:t,name:e.name,url:e.url,path:e.path},M(t,e.url)),m(``)},children:`挂上`})]}),(0,W.jsx)(`p`,{className:`story-hint`,children:`来源：AI 绘画 / 视频工坊的产物（工作空间「生成物」）。画面素材会作为图生图/参考图，视频素材会作为 reference 输入。`})]}),s===`novel`&&(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)(`div`,{className:`story-material-row`,children:[(0,W.jsxs)(i,{"aria-label":`选择小说`,value:h,onChange:e=>{g(e.target.value),y(``)},children:[(0,W.jsx)(`option`,{value:``,children:O.length?`选一本书`:`小说工坊里还没有书`}),O.map(e=>(0,W.jsx)(`option`,{value:e.id,children:e.title||e.id},e.id))]}),(0,W.jsxs)(i,{"aria-label":`选择章节`,value:v,onChange:e=>y(e.target.value),disabled:!h,children:[(0,W.jsx)(`option`,{value:``,children:h?k.length?`选一章`:`这本书还没有章节`:`先选书`}),k.map(e=>(0,W.jsxs)(`option`,{value:e.file,children:[e.title||e.file,`（`,e.chars??e.size,` 字）`]},e.file))]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t||S||!v,onClick:async()=>{if(!h||!v){x(`先选一本书和一章`);return}C(!0);try{let e=await o.chapter(h,v),t=String(e.content||``).trim();if(!t){x(`这一章还是空的`);return}let n=O.find(e=>e.id===h),r=`${(n==null?void 0:n.title)||h} · ${v}`,i=t.slice(0,On);N({id:`in-${Date.now().toString(36)}`,type:`text`,name:r,text:i},M(`text`,void 0,i)),y(``),x(t.length>On?`已挂载，正文超过 ${On} 字，只取前 ${On} 字`:`已挂载这一章正文`)}catch(e){x((e==null?void 0:e.message)||`这一章没读出来`)}finally{C(!1)}},children:S?`读取中…`:`挂上正文`})]}),(0,W.jsxs)(`p`,{className:`story-hint`,children:[`正文会作为这一段的创作依据写进提示词（最多 `,On,` 字），内容存在项目里，源文件删了也不影响。`]})]}),b&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:b})]})]})}function An(e){return{images:e===`image`?1:e===`video`?4:0,prefer:e===`image`?`material`:`portrait`}}function jn(e,t){let n=An(t),r=e&&typeof e==`object`?e:{},i=Number(r.images);return{images:Number.isFinite(i)?Math.max(0,Math.min(4,Math.round(i))):n.images,prefer:r.prefer===`material`||r.prefer===`portrait`?r.prefer:n.prefer}}function Mn(e,t){return t.images?`${t.images} 张 · ${t.prefer===`material`?`素材优先`:`定妆照优先`}`:`不用参考图`}function Nn(e){if(!e)return{};let t={};return[`novel`,`image`,`video`].includes(e.kind)&&(t.kind=e.kind),e.negative&&(t.negative=e.negative),t}var Pn={novel:`文字`,image:`画面`,video:`视频`};function Fn({current:e,busy:t,onApply:n,onApplyToProject:r,defaultRecipeId:i,onSetDefault:a,onPatchProject:o}){let{data:c,mutate:l}=_(`story-recipes`,()=>s.recipes(),{revalidateOnFocus:!1,dedupingInterval:1e4}),u=(c==null?void 0:c.recipes)||[],[d,f]=(0,U.useState)(!1),[p,m]=(0,U.useState)(``),[h,g]=(0,U.useState)(``),[v,y]=(0,U.useState)(``),b=(0,U.useRef)(null),x=async()=>{if(!p.trim()){y(`给这个配方起个名字，否则下次认不出它`);return}try{let t=await s.saveRecipe({name:p.trim(),note:h.trim(),kind:e.kind,model:e.model||{provider:`auto`,id:`auto`},params:e.params||{},negative:e.negative||``,reference:e.reference,seed:e.seed??null,variants:e.variants||1});await l(),m(``),g(``),y(`配方「${t.recipe.name}」已保存（同名会覆盖）`)}catch(e){y((e==null?void 0:e.message)||`配方没存上`)}},S=async e=>{try{let t=await s.deleteRecipe(e.id);await l(),y(t.ok?`已删除「${e.name}」`:`没有这个配方`)}catch(e){y((e==null?void 0:e.message)||`删除失败`)}},C=async()=>{try{let e=await s.exportRecipes(),t=new Blob([JSON.stringify(e,null,2)],{type:`application/json`}),n=URL.createObjectURL(t),r=document.createElement(`a`);r.href=n,r.download=`元枢-故事配方-${new Date().toISOString().slice(0,10)}.json`,r.click(),URL.revokeObjectURL(n),y(`已导出 ${e.recipes.length} 个配方`)}catch(e){y((e==null?void 0:e.message)||`导出失败`)}},w=async e=>{try{var t;let n=await e.text(),r=await s.importRecipes(JSON.parse(n));await l();let i=(t=r.skipped)!=null&&t.length?`，跳过 ${r.skipped.length} 条（${r.skipped.map(e=>e.name).slice(0,3).join(`、`)}）`:``;y(`导入完成：新增 ${r.added} 个、覆盖 ${r.updated} 个${i}`)}catch(e){y((e==null?void 0:e.message)||`导入失败，确认是这个格式的 JSON`)}};return(0,W.jsxs)(`div`,{className:`story-recipes`,children:[(0,W.jsxs)(`div`,{className:`story-recipes-head`,children:[(0,W.jsxs)(`span`,{children:[`配方 · `,u.length?`${u.length} 个`:`还没有`]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>f(e=>!e),children:d?`收起`:`配方`})]}),d&&(0,W.jsxs)(`div`,{className:`story-recipes-body`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[`配方只存`,(0,W.jsx)(`strong`,{children:`工艺`}),`（类型 / 模型 / 尺寸 / 负向 / seed / 变体数），不存提示词与台词——换配方不会动你的故事。`]}),u.length>0&&(0,W.jsx)(`ul`,{className:`story-recipe-list`,children:u.map(e=>{var o,s;return(0,W.jsxs)(`li`,{className:`story-recipe-item${e.id===i?` is-default`:``}`,children:[(0,W.jsxs)(`div`,{className:`story-recipe-meta`,children:[(0,W.jsxs)(`strong`,{children:[e.name,e.id===i?` · 项目默认`:``]}),(0,W.jsxs)(`span`,{children:[Pn[e.kind]||e.kind,` · `,(o=e.model)==null?void 0:o.provider,`/`,(s=e.model)==null?void 0:s.id,Object.keys(e.params||{}).length?` · ${Object.values(e.params).join(`/`)}`:``,` · 参考图 `,Mn(e.kind,e.reference||{images:1,prefer:`portrait`}),e.negative?` · 有负向`:``,e.variants>1?` · ${e.variants} 版`:``,e.seed==null?``:` · seed ${e.seed}`]}),e.note&&(0,W.jsx)(`span`,{children:e.note})]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>n(e),children:`套用`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>r(e),children:`套用到本项目所有段落`}),a&&(e.id===i?(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>a(``),children:`取消项目默认`}):(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>a(e.id),children:`设为项目默认`})),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>S(e),children:`删除`})]})]},e.id)})}),(0,W.jsxs)(`div`,{className:`story-recipe-save`,children:[(0,W.jsx)(`input`,{"aria-label":`配方名称`,value:p,disabled:t,onChange:e=>m(e.target.value),placeholder:`把当前设置存成配方，起个名字`}),(0,W.jsx)(`input`,{"aria-label":`配方备注`,value:h,disabled:t,onChange:e=>g(e.target.value),placeholder:`备注（可选）`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:x,children:`保存当前设置`})]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t||!u.length,onClick:C,children:`导出全部`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>{var e;return(e=b.current)==null?void 0:e.click()},children:`导入 JSON`}),(0,W.jsx)(`input`,{ref:b,type:`file`,accept:`application/json,.json`,style:{display:`none`},onChange:e=>{var t;let n=(t=e.target.files)==null?void 0:t[0];n&&w(n),e.target.value=``}}),o&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:o,children:`刷新项目`})]}),v&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:v})]})]})}function In({project:e,busy:t,onPatchProject:n}){var r;let[a,o]=(0,U.useState)(!1),[c,l]=(0,U.useState)(`txt`),[u,d]=(0,U.useState)(``),[f,p]=(0,U.useState)(!1),{data:m,mutate:h}=_(a?`story-script-stats-${e.id}`:null,()=>s.scriptStats(e.id),{revalidateOnFocus:!1});return(0,W.jsxs)(`div`,{className:`story-script`,children:[(0,W.jsxs)(`div`,{className:`story-script-head`,children:[(0,W.jsxs)(`span`,{children:[`剧本 · `,m?`${m.scenes} 场 / ${m.dialogueLines} 句台词`:`要素统计`,m!=null&&(r=m.speakers)!=null&&r.length?` / ${m.speakers.length} 个说话人`:``]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>{o(e=>!e),h()},children:a?`收起`:`剧本与导出`})]}),a&&(0,W.jsxs)(`div`,{className:`story-script-body`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[`导出用的是`,(0,W.jsx)(`strong`,{children:`剧本要素`}),`：场景标题（场景设定里的内外景/地点/时间）、动作（「本段动作」留空则用画面描述）、 角色与台词（从「本段台词」按「角色名：台词」拆出来）、转场（「转场」字段）。`]}),m&&(0,W.jsxs)(`div`,{className:`story-script-stats`,children:[(0,W.jsxs)(`span`,{children:[`场景 `,m.scenes]}),(0,W.jsxs)(`span`,{children:[`动作 `,m.actions]}),(0,W.jsxs)(`span`,{children:[`台词 `,m.dialogueLines]}),(0,W.jsxs)(`span`,{children:[`转场 `,m.transitions]}),(0,W.jsxs)(`span`,{children:[`说话人：`,m.speakers.length?m.speakers.slice(0,6).join(`、`):`（还没有台词）`]})]}),(0,W.jsxs)(`div`,{className:`story-script-row`,children:[(0,W.jsxs)(`label`,{children:[`格式`,(0,W.jsxs)(i,{"aria-label":`导出格式`,value:c,disabled:t||f,onChange:e=>l(e.target.value),children:[(0,W.jsx)(`option`,{value:`txt`,children:`中文剧本（.txt）`}),(0,W.jsx)(`option`,{value:`fountain`,children:`Fountain（.fountain）`}),(0,W.jsx)(`option`,{value:`fdx`,children:`Final Draft（.fdx）`})]})]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t||f,onClick:async()=>{p(!0),d(``);try{let t=await s.exportScript(e.id,{format:c}),n=new Blob([t.body],{type:t.mime}),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=t.filename,i.click(),URL.revokeObjectURL(r),d(`已导出 ${t.filename}（${t.stats.scenes} 场 · ${t.stats.dialogueLines} 句台词 · ${t.stats.speakers.length} 个说话人）`)}catch(e){d((e==null?void 0:e.message)||`导出失败`)}finally{p(!1)}},children:f?`导出中…`:`导出剧本`}),n&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:n,children:`刷新`})]}),(0,W.jsxs)(`p`,{className:`story-hint`,children:[`FDX 结构按公开约定生成（Scene Heading / Action / Character / Parenthetical / Dialogue / Transition）；本机没有 Final Draft，所以`,(0,W.jsx)(`strong`,{children:`没有真机打开验证过`}),`。`]}),u&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:u})]})]})}function Ln({project:e,sceneId:t,beatId:n,characters:r,turns:a,busy:o,onDone:c,onPick:l}){var u;let[d,f]=(0,U.useState)(!1),[p,m]=(0,U.useState)(((u=r[0])==null?void 0:u.id)||``),[h,g]=(0,U.useState)(``),[_,v]=(0,U.useState)(``),[y,b]=(0,U.useState)(!1),x=r.find(e=>e.id===p)||r[0],S=async()=>{if(!h.trim()){v(`先说一句你想对他说的话`);return}b(!0),v(``);try{c((await s.playground(e.id,{sceneId:t,beatId:n,characterId:x==null?void 0:x.id,message:h.trim()})).project),g(``)}catch(e){v((e==null?void 0:e.message)||`角色没回话，过会儿再试`)}finally{b(!1)}};return(0,W.jsxs)(`div`,{className:`story-playground`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`与角色对台词 · `,a.length?`${a.length} 句`:`还没试过`]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:o,onClick:()=>f(e=>!e),children:d?`收起`:`试戏（Playground）`})]}),d&&(0,W.jsxs)(`div`,{className:`story-playground-body`,children:[!r.length&&(0,W.jsx)(`p`,{className:`story-hint`,children:`这个故事还没有角色：先在下方设定里加一个，或让 AI 补一段设定。`}),r.length>0&&(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)(`div`,{className:`story-playground-row`,children:[(0,W.jsxs)(`label`,{children:[`扮演谁`,(0,W.jsx)(i,{"aria-label":`试戏角色`,value:p,disabled:o||y,onChange:e=>{m(e.target.value),l==null||l(e.target.value)},children:r.map(e=>(0,W.jsx)(`option`,{value:e.id,children:e.name||e.id},e.id))})]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:o||y||!a.length,onClick:async()=>{b(!0);try{c((await s.playgroundClear(e.id,{sceneId:t,beatId:n})).project),v(`已清空这一段的试戏记录`)}catch(e){v((e==null?void 0:e.message)||`清空失败`)}finally{b(!1)}},children:`清空记录`})]}),a.length>0&&(0,W.jsx)(`ul`,{className:`story-playground-turns`,children:a.map((e,t)=>(0,W.jsxs)(`li`,{className:`story-playground-turn is-${e.role}`,children:[(0,W.jsx)(`span`,{children:e.role===`character`?(x==null?void 0:x.name)||`角色`:`你`}),(0,W.jsx)(`p`,{children:e.text})]},t))}),(0,W.jsxs)(`div`,{className:`story-playground-row`,children:[(0,W.jsx)(`input`,{"aria-label":`对角色说的话`,value:h,disabled:o||y,onChange:e=>g(e.target.value),onKeyDown:e=>{e.key===`Enter`&&!e.shiftKey&&(e.preventDefault(),S())},placeholder:`对 TA 说一句（比如：用这段台词的反应试探他）`}),(0,W.jsx)(`button`,{className:`btn-primary`,disabled:o||y||!x,onClick:S,children:y?`他在想…`:`说`})]}),(0,W.jsx)(`p`,{className:`story-hint`,children:`角色只能依据设定与「全剧至今」说话，不许编新设定、不许给创作建议；回复不入正片，只留在这一段的试戏记录里（最多 20 句）。`})]}),_&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:_})]})]})}function Rn({project:e,busy:t,onDone:n,onPickScene:r}){let{data:a,mutate:o}=_(`story-episodes-${e.id}`,()=>s.episodes(e.id),{revalidateOnFocus:!1}),[c,l]=(0,U.useState)(!1),[u,d]=(0,U.useState)(``),[f,p]=(0,U.useState)(``),[m,h]=(0,U.useState)(``),g=(a==null?void 0:a.episodes)||[],v=(a==null?void 0:a.groups)||[],y=async(e,t)=>{d(``);try{let e=await t();await o(),d(e)}catch(t){d((t==null?void 0:t.message)||`${e}没成功`)}},b=()=>y(`建集`,async()=>{let t=await s.addEpisode(e.id,{title:f.trim()||void 0,targetSeconds:Number(m)>0?Number(m):void 0});return n(t.project),p(``),h(``),`已新建「${t.episode.title}」`}),x=(t,r)=>y(`改集`,async()=>(n((await s.updateEpisode(e.id,{episodeId:t.id,...r})).project),`已保存`)),S=t=>y(`删集`,async()=>(n((await s.removeEpisode(e.id,{episodeId:t.id})).project),`已删除「${t.title}」——里面的场回到「未分集」，一个都没丢`)),C=(t,r)=>y(`指派`,async()=>(n((await s.assignScene(e.id,{sceneId:t,episodeId:r||void 0})).project),r?`已归到该集`:`已放回「未分集」`));return(0,W.jsxs)(`div`,{className:`story-episodes`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`分集 · `,g.length?`${g.length} 集`:`未分集`,a!=null&&a.unassigned?`（${a.unassigned} 场未分集）`:``]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>l(e=>!e),children:c?`收起`:`分集`})]}),c&&(0,W.jsxs)(`div`,{className:`story-episodes-body`,children:[(0,W.jsx)(`p`,{className:`story-hint`,children:`短剧/系列按集组织：一集包含若干场。没归集的场留在「未分集」，不会被强行塞进某一集；删集只解绑，不删场。`}),(0,W.jsxs)(`div`,{className:`story-episodes-add`,children:[(0,W.jsx)(`input`,{"aria-label":`新集标题`,value:f,disabled:t,onChange:e=>p(e.target.value),placeholder:`新一集的标题（可留空，自动叫「第 N 集」）`}),(0,W.jsx)(`input`,{"aria-label":`单集目标时长`,value:m,disabled:t,onChange:e=>h(e.target.value.replace(/[^0-9]/g,``)),placeholder:`目标时长（秒，可留空）`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:b,children:`新建一集`})]}),g.length>0&&(0,W.jsx)(`ul`,{className:`story-episode-list`,children:g.map(e=>{let n=e.stats;return(0,W.jsxs)(`li`,{className:`story-episode-item`,children:[(0,W.jsxs)(`div`,{className:`story-episode-head`,children:[(0,W.jsx)(`input`,{"aria-label":`第 ${e.no} 集标题`,defaultValue:e.title,disabled:t,onBlur:t=>{let n=t.target.value.trim();n&&n!==e.title&&x(e,{title:n})}}),(0,W.jsxs)(`span`,{children:[n?`${n.scenes} 场 / ${n.beats} 段 · 已出 ${n.withOutput}${n.running?` · 排队 ${n.running}`:``}${n.failed?` · 失败 ${n.failed}`:``}`:``,e.targetSeconds?` · 目标 ${e.targetSeconds}s`:``]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>S(e),children:`删除本集`})]}),(0,W.jsx)(`textarea`,{"aria-label":`第 ${e.no} 集梗概`,defaultValue:e.summary,rows:2,disabled:t,placeholder:`这一集讲什么（写清冲突与钩子）`,onBlur:t=>{let n=t.target.value.trim();n!==e.summary&&x(e,{summary:n})}})]},e.id)})}),(0,W.jsx)(`div`,{className:`story-episode-groups`,children:v.map((e,n)=>{var a;return(0,W.jsxs)(`div`,{className:`story-episode-group`,children:[(0,W.jsxs)(`div`,{className:`story-episode-group-head`,children:[e.episode?`第 ${e.episode.no} 集 · ${e.episode.title}`:`未分集`,(0,W.jsxs)(`span`,{children:[e.scenes.length,` 场`]})]}),(0,W.jsx)(`ul`,{children:e.scenes.map(n=>{var a;return(0,W.jsxs)(`li`,{children:[(0,W.jsx)(`button`,{className:`story-link`,onClick:()=>r==null?void 0:r(n.id),children:n.title||n.id}),(0,W.jsxs)(`span`,{children:[n.beats,` 段`]}),(0,W.jsxs)(i,{"aria-label":`${n.title||n.id} 归属`,disabled:t,value:((a=e.episode)==null?void 0:a.id)||``,onChange:e=>C(n.id,e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:`未分集`}),g.map(e=>(0,W.jsxs)(`option`,{value:e.id,children:[`第 `,e.no,` 集 · `,e.title]},e.id))]})]},n.id)})})]},((a=e.episode)==null?void 0:a.id)||`loose-${n}`)})}),u&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:u})]})]})}var zn=6e4;function Bn({project:e,busy:t,onDone:n}){var r,a;let[c,l]=(0,U.useState)(!1),[u,d]=(0,U.useState)(`text`),[f,p]=(0,U.useState)(``),[m,h]=(0,U.useState)(``),[g,v]=(0,U.useState)([]),[y,b]=(0,U.useState)(`4`),[x,S]=(0,U.useState)(`90`),[C,w]=(0,U.useState)(``),[T,E]=(0,U.useState)(null),[D,O]=(0,U.useState)(``),[k,A]=(0,U.useState)(!1),{data:j}=_(c&&u===`novel`?`story-adapt-novels`:null,()=>o.books(),{revalidateOnFocus:!1}),{data:M}=_(c&&u===`novel`&&m?`story-adapt-book-${m}`:null,()=>o.detail(m),{revalidateOnFocus:!1}),N=(j==null?void 0:j.books)||[],P=(M==null?void 0:M.chapters)||[],F=u===`novel`?P.filter(e=>g.includes(e.file)).reduce((e,t)=>e+(t.chars||0),0):f.trim().length,I=F>zn,L=!t&&!k&&F>0,ee=e.adaptations||[],te=async t=>{O(``),A(!0);try{let i=await s.adapt(e.id,{...u===`text`?{sourceText:f}:{bookId:m,chapterFiles:g},episodes:Number(y)||void 0,secondsPerEpisode:Number(x)||void 0,idea:C.trim()||void 0,preview:t});if(E(i),t)O(i.note||`已读取原文`);else{var r;i.project&&n(i.project);let e=[`已改编出 ${i.episodeCount||0} 集 / ${i.sceneCount||0} 场 / ${i.beatCount||0} 段`];i.retried&&e.push(`模型第一次给的集数不够，已自动再要了一次`),i.firstEpisodeCount&&i.firstEpisodeCount!==i.episodeCount&&e.push(`第一次只给了 ${i.firstEpisodeCount} 集`),(r=i.incomplete)!=null&&r.length&&e.push(`未解析出来：${i.incomplete.join(`、`)}`),i.short&&e.push(`集数仍少于要求，可以再点一次或把改编要求写具体些`),O(e.join(`；`))}}catch(e){O((e==null?void 0:e.message)||(t?`预览没成功`:`改编没成功`))}finally{A(!1)}},ne=e=>v(t=>t.includes(e)?t.filter(t=>t!==e):[...t,e]),R=T==null?void 0:T.source,re=(T==null?void 0:T.episodesCreated)||[];return(0,W.jsxs)(`div`,{className:`story-adapt`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`原著改编`,ee.length?` · 改编过 ${ee.length} 次`:``]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>l(e=>!e),children:c?`收起`:`导入原著`})]}),c&&(0,W.jsxs)(`div`,{className:`story-adapt-body`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[`把小说原文交给改编编剧，一次产出`,(0,W.jsx)(`strong`,{children:`分集大纲`}),`：每集有标题与梗概，每集下面挂好场与段落（含台词）， 并登记人物与关系。段落类型由改编决定（文字/画面/视频），不会被项目默认配方一律抹平成同一种。`]}),(0,W.jsxs)(`div`,{className:`story-adapt-modes`,children:[(0,W.jsx)(`button`,{className:u===`text`?`btn-ghost on`:`btn-ghost`,disabled:k,onClick:()=>d(`text`),children:`粘贴正文`}),(0,W.jsx)(`button`,{className:u===`novel`?`btn-ghost on`:`btn-ghost`,disabled:k,onClick:()=>d(`novel`),children:`从小说工坊导入`})]}),u===`text`?(0,W.jsx)(`textarea`,{"aria-label":`小说原文`,rows:8,value:f,disabled:k,placeholder:`把小说正文粘贴进来（建议一次一章或一个完整段落，超长会截断）`,onChange:e=>p(e.target.value)}):(0,W.jsxs)(`div`,{className:`story-adapt-novel`,children:[(0,W.jsxs)(i,{"aria-label":`选择小说`,value:m,disabled:k,onChange:e=>{h(e.target.value),v([])},children:[(0,W.jsx)(`option`,{value:``,children:`选一本书…`}),N.map(e=>(0,W.jsx)(`option`,{value:e.id,children:e.title||e.id},e.id))]}),m&&!P.length&&(0,W.jsx)(`p`,{className:`story-hint`,children:`这本书还没有章节。`}),P.length>0&&(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(`div`,{className:`story-adapt-chapters`,children:P.map(e=>(0,W.jsxs)(`label`,{children:[(0,W.jsx)(`input`,{type:`checkbox`,checked:g.includes(e.file),disabled:k,onChange:()=>ne(e.file)}),(0,W.jsx)(`span`,{children:e.title||e.file}),(0,W.jsxs)(`span`,{children:[e.chars||0,` 字`]})]},e.file))}),(0,W.jsxs)(`div`,{className:`story-adapt-bulk`,children:[(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:k,onClick:()=>v(P.map(e=>e.file)),children:`全选`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:k,onClick:()=>v([]),children:`清空`}),(0,W.jsx)(`span`,{children:`不选 = 改编整本`})]})]})]}),(0,W.jsxs)(`div`,{className:`story-adapt-opts`,children:[(0,W.jsxs)(`label`,{children:[`集数`,(0,W.jsx)(`input`,{"aria-label":`集数`,value:y,disabled:k,onChange:e=>b(e.target.value.replace(/[^0-9]/g,``))})]}),(0,W.jsxs)(`label`,{children:[`单集秒数`,(0,W.jsx)(`input`,{"aria-label":`单集秒数`,value:x,disabled:k,onChange:e=>S(e.target.value.replace(/[^0-9]/g,``))})]}),(0,W.jsx)(`span`,{className:I?`story-adapt-warn`:``,children:F?`原文 ${F} 字${I?`（超 ${zn} 字上限，只取前 ${zn} 字）`:``}`:`还没有原文`})]}),(0,W.jsx)(`input`,{"aria-label":`改编要求`,value:C,disabled:k,placeholder:`改编要求（可留空）：如保留双男主、加快节奏、第一集结尾留反转`,onChange:e=>w(e.target.value)}),(0,W.jsxs)(`div`,{className:`story-adapt-actions`,children:[(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!F||k,onClick:()=>te(!0),children:k?`处理中…`:`预览（不调模型）`}),(0,W.jsx)(`button`,{disabled:!L,onClick:()=>te(!1),children:k?`改编中…`:`生成分集大纲`})]}),D&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:D}),R&&(0,W.jsx)(`div`,{className:`story-adapt-source`,children:(0,W.jsxs)(`div`,{className:`story-adapt-source-head`,children:[`原文来源：`,R.kind===`novel`?`小说工坊 · ${R.title||R.bookId}（${R.chapters.length} 章）`:R.kind===`text`?`粘贴正文`:`无`,R.kind===`novel`&&(0,W.jsxs)(`span`,{children:[` · `,(R.chapters||[]).map(e=>`${e.title} ${e.chars}字`).join(`、`)]})]})}),(T==null||(r=T.overview)==null?void 0:r.logline)&&(0,W.jsxs)(`p`,{className:`story-adapt-logline`,children:[`梗概：`,T.overview.logline]}),!!(T!=null&&(a=T.overview)!=null&&(a=a.relationships)!=null&&a.length)&&(0,W.jsx)(`ul`,{className:`story-adapt-relations`,children:T.overview.relationships.map((e,t)=>(0,W.jsxs)(`li`,{children:[e.from,` → `,e.to,e.note?`：${e.note}`:``]},t))}),re.length>0&&(0,W.jsx)(`ul`,{className:`story-adapt-episodes`,children:re.map(e=>(0,W.jsxs)(`li`,{children:[(0,W.jsxs)(`strong`,{children:[`第 `,e.no,` 集 · `,e.title]}),(0,W.jsxs)(`span`,{children:[e.sceneCount,` 场`]}),e.summary&&(0,W.jsx)(`p`,{children:e.summary})]},e.id))}),ee.length>0&&(0,W.jsxs)(`details`,{className:`story-adapt-history`,children:[(0,W.jsxs)(`summary`,{children:[`改编记录（`,ee.length,`）`]}),(0,W.jsx)(`ul`,{children:[...ee].reverse().map(e=>{var t,n,r,i,a,o;return(0,W.jsxs)(`li`,{children:[(0,W.jsx)(`span`,{children:(t=e.at)==null?void 0:t.replace(`T`,` `).slice(0,16)}),(0,W.jsx)(`span`,{children:((n=e.source)==null?void 0:n.kind)===`novel`?`《${e.source.title||e.source.bookId}》${((r=e.source.chapters)==null?void 0:r.length)||0} 章`:`粘贴正文`}),(0,W.jsxs)(`span`,{children:[((i=e.source)==null?void 0:i.chars)||0,` 字`,(a=e.source)!=null&&a.truncated?`（实际用 ${e.source.usedChars}）`:``]}),(0,W.jsxs)(`span`,{children:[e.episodeCount,` 集 / `,e.sceneCount,` 场 / `,e.beatCount,` 段`]}),((o=e.model)==null?void 0:o.id)&&(0,W.jsx)(`span`,{children:e.model.id})]},e.id)})})]})]})]})}var Vn={builtin:`预置`,project:`从项目存的`,user:`我存的`},Hn=e=>typeof e==`string`?e:[e.title,e.detail||e.text].filter(Boolean).join(`：`);function Un({project:e,busy:t,onDone:n}){let{data:r,mutate:a}=_(`story-methods`,()=>s.methods(),{revalidateOnFocus:!1}),[o,c]=(0,U.useState)(!1),[l,u]=(0,U.useState)(``),[d,f]=(0,U.useState)(``),[p,m]=(0,U.useState)(``),h=(r==null?void 0:r.methods)||[],g=h.find(t=>t.id===e.methodId),v=h.find(e=>e.id===l)||g,y=async e=>{m(``);try{let t=await e();await a(),m(t)}catch(e){m((e==null?void 0:e.message)||`没成功`)}},b=t=>y(async()=>{var r,i;let a=await s.applyMethod(e.id,{methodId:t});if(n(a.project),!t)return`已解除方法包，之后的生成按普通流程走。`;let o=[a.applied.episodes?`给 ${a.applied.episodes} 个还没排时长的集写上目标时长 ${(r=a.method)==null?void 0:r.targetSeconds} 秒`:`集时长保持你排过的，不动`];return a.applied.style&&o.push(`画风为空，写入了方法包的画风建议`),`已套用「${(i=a.method)==null?void 0:i.name}」：${o.join(`；`)}。一键分镜与原著改编会照这套方法走。`}),x=()=>y(async()=>{let t=await s.captureMethod(e.id,{name:d.trim()||`${e.title} 的打法`});return f(``),u(t.method.id),`已把「${t.capturedFrom.title}」跑通的打法存成方法包「${t.method.name}」，别的项目也能直接用。`}),S=e=>y(async()=>{let t=await s.saveMethod({...e,id:void 0,name:`${e.name}（我的）`,source:`user`});return u(t.method.id),`已复制成「${t.method.name}」，现在可以改它。`}),C=t=>y(async()=>{let r=await s.deleteMethod(t.id);return e.methodId===t.id&&n((await s.applyMethod(e.id,{methodId:``})).project),r.ok?`已删掉「${t.name}」`:`这条不在可删范围里`});return(0,W.jsxs)(`div`,{className:`story-method`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`创作方法包`,g?` · ${g.name}`:` · 未选`]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>c(e=>!e),children:o?`收起`:`方法包`})]}),o&&(0,W.jsxs)(`div`,{className:`story-method-body`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[`方法包管`,(0,W.jsx)(`strong`,{children:`怎么拍`}),`（一集多长、每集几场、前几秒要出什么、什么时候算做完）， 配方管`,(0,W.jsx)(`strong`,{children:`怎么生成`}),`（类型、模型、尺寸、负向、seed、参考图）。两者刻意分开：换画风不必换方法，换方法也不必重调参数。 套用后一键分镜与原著改编会照这套方法走。`]}),(0,W.jsxs)(`div`,{className:`story-method-pick`,children:[(0,W.jsxs)(i,{"aria-label":`选择方法包`,disabled:t,value:l||e.methodId||``,onChange:e=>u(e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:`看一个方法包…`}),h.map(e=>(0,W.jsxs)(`option`,{value:e.id,children:[e.name,`（`,Vn[e.source]||e.source,`）`]},e.id))]}),(0,W.jsx)(`button`,{className:`btn-primary`,disabled:t||!l,onClick:()=>b(l),children:`套用到本项目`}),e.methodId&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>b(``),children:`解除`})]}),v&&(0,W.jsxs)(`div`,{className:`story-method-card`,children:[(0,W.jsxs)(`div`,{className:`story-method-title`,children:[(0,W.jsx)(`strong`,{children:v.name}),(0,W.jsx)(`span`,{children:Vn[v.source]||v.source}),(0,W.jsx)(`span`,{children:v.reasoning===`thinking`?`深思档（先规划再执行）`:`快档（轻量单轮）`}),(0,W.jsxs)(`span`,{children:[`单集 `,v.targetSeconds,` 秒 · 每集约 `,v.scenesPerEpisode,` 场 · 每场约 `,v.beatsPerScene,` 段`]})]}),v.goal&&(0,W.jsx)(`p`,{className:`story-method-goal`,children:v.goal}),v.steps.length>0&&(0,W.jsx)(`ol`,{className:`story-method-steps`,children:v.steps.map((e,t)=>(0,W.jsxs)(`li`,{children:[(0,W.jsx)(`strong`,{children:e.title||`第 ${t+1} 步`}),e.detail?`：${e.detail}`:``]},t))}),v.rules.length>0&&(0,W.jsxs)(`div`,{className:`story-method-block`,children:[(0,W.jsx)(`span`,{children:`必须遵守`}),(0,W.jsx)(`ul`,{children:v.rules.map((e,t)=>(0,W.jsx)(`li`,{children:Hn(e)},t))})]}),v.checklist.length>0&&(0,W.jsxs)(`div`,{className:`story-method-block`,children:[(0,W.jsx)(`span`,{children:`交付前过一遍`}),(0,W.jsx)(`ul`,{children:v.checklist.map((e,t)=>(0,W.jsx)(`li`,{children:Hn(e)},t))})]}),v.deliverables.length>0&&(0,W.jsxs)(`div`,{className:`story-method-block`,children:[(0,W.jsx)(`span`,{children:`该拿出的东西`}),(0,W.jsx)(`ul`,{children:v.deliverables.map((e,t)=>(0,W.jsx)(`li`,{children:Hn(e)},t))})]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[e.methodId!==v.id&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>b(v.id),children:`套用到本项目`}),v.source===`builtin`?(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>S(v),children:`复制成我的（内置不可改）`}):(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>C(v),children:`删除`})]})]}),(0,W.jsxs)(`div`,{className:`story-method-save`,children:[(0,W.jsx)(`input`,{"aria-label":`方法包名字`,value:d,disabled:t,placeholder:`把「${e.title}」跑通的打法存成方法包（留空自动命名）`,onChange:e=>f(e.target.value)}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:x,children:`从当前项目存成方法包`})]}),(0,W.jsxs)(`p`,{className:`story-hint`,children:[`存下来的是`,(0,W.jsx)(`strong`,{children:`结构与配比`}),`（几集、每集几场、每场几段、目标时长、用了哪些类型），不会把你这个项目的提示词和台词抄进去——抄了内容就不能跨项目用了。`]}),p&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:p})]})]})}var Wn={succeeded:`已生成`,degraded:`已生成 · 有降级项`};function Gn(e){if(e==null||!Number.isFinite(e))return`时长未知`;if(e<60)return`${Math.round(e*10)/10} 秒`;let t=Math.floor(e/60);return`${t} 分 ${Math.round((e-t*60)*10)/10} 秒`}var Kn=(e,t)=>t.versionNo??e.candidates.indexOf(t)+1;function qn(e){let t=String(e||``).split(`?`)[0].match(/\.(mp4|webm|mov|mkv|m4v)$/i);return t?t[1].toLowerCase():`mp4`}function Jn({plan:e,picks:t,dropped:n,busy:r,onPick:i,onMove:a,onDrop:o,onRestore:s}){let[c,u]=(0,U.useState)(``),[d,p]=(0,U.useState)(``),[m,h]=(0,U.useState)([]),g=(0,U.useMemo)(()=>new Map(e.beats.map(e=>[e.beatId,e])),[e]),_=t.map(e=>({pick:e,beat:g.get(e.beatId)})).filter(e=>!!e.beat),v=e.beats.filter(e=>!_.some(t=>t.beat.beatId===e.beatId)),y=_.map(e=>{var t;return e.pick.runId?(t=e.beat.candidates.find(t=>t.runId===e.pick.runId))==null?void 0:t.durationSec:null}),b=y.filter(e=>e!=null&&Number.isFinite(e)),x=y.length-b.length,S=b.reduce((e,t)=>e+t,0),C=_.length?x===0?Gn(S):b.length?`${Gn(S)}（还有 ${x} 段没探到时长，未计入）`:`时长未知（引擎没探到这几段的时长）`:`还没选任何一段进片子`,w=async(e,t,n)=>{p(``);let r=`成片-第${e.beatNo}段-v${n}.${qn(t.url)}`;try{p(await f(t.url,r,p))}catch(e){p((e==null?void 0:e.message)||`这一段没导出成功，可以再试一次`)}},T=(e,t,d)=>{let f=t!=null&&t.runId?e.candidates.find(e=>e.runId===t.runId):void 0,p=n.includes(e.beatId),g=!f,v=(f==null?void 0:f.url)||``,y=f?Kn(e,f):0;return(0,W.jsxs)(`li`,{className:`story-film-timeline-seg${g?` is-none`:``}${p?` is-dropped`:``}`,children:[(0,W.jsx)(`div`,{className:`story-film-timeline-frame`,children:v&&!m.includes(v)?(0,W.jsx)(`video`,{className:`story-film-timeline-thumb`,src:l(v),muted:!0,playsInline:!0,preload:`metadata`,onError:()=>h(e=>[...e,v])}):(0,W.jsx)(`span`,{className:`story-film-timeline-blank`,children:f?`这一段预览打不开`:`还没有片段`})}),(0,W.jsxs)(`div`,{className:`story-film-timeline-meta`,children:[(0,W.jsxs)(`strong`,{children:[`第 `,e.beatNo,` 段`]}),d>0&&d!==e.beatNo&&(0,W.jsxs)(`em`,{className:`story-film-timeline-slot`,children:[`成片第 `,d,` 段`]}),p&&(0,W.jsx)(`em`,{className:`story-film-timeline-slot`,children:`不要这一段`}),(0,W.jsx)(`span`,{className:`story-film-timeline-dur`,children:v?Gn(f==null?void 0:f.durationSec):`没有片段，算不出时长`}),(0,W.jsx)(`span`,{className:`story-film-timeline-vers`,children:e.usableCount?`可用 ${e.usableCount} 版`:e.candidates.length?`有 ${e.candidates.length} 版，但都不可用`:`还没有片段`}),(0,W.jsx)(`span`,{className:`story-film-timeline-now`,children:f?`当前用第 ${y} 版`:p?`这一版没进成片`:`没选进成片`}),(0,W.jsx)(`p`,{className:`story-film-timeline-title`,title:e.title,children:e.title||`（没写内容）`}),!e.usableCount&&(0,W.jsx)(`p`,{className:`story-film-timeline-why`,children:e.candidates.length?`这一段有 ${e.candidates.length} 版，但都不是可用的片子（文件已被移走，也不是能下载的链接）`:`这一段还没有成功的视频；先给它生成一段视频再合成`})]}),(0,W.jsxs)(`div`,{className:`story-film-timeline-actions`,children:[(0,W.jsxs)(`button`,{className:`btn-ghost story-film-timeline-history-btn`,disabled:r,"aria-expanded":c===e.beatId,"aria-label":`第 ${e.beatNo} 段用哪一版`,onClick:()=>u(t=>t===e.beatId?``:e.beatId),children:[`版本历史（`,e.candidates.length,`）`]}),f&&!p&&(0,W.jsx)(`button`,{className:`btn-ghost story-film-timeline-export`,disabled:r,onClick:()=>void w(e,f,y),children:`导出这一段`}),!p&&d>0&&(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:r||d<=1,onClick:()=>a(d-1,-1),children:`上移`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:r||d>=_.length,onClick:()=>a(d-1,1),children:`下移`})]}),!p&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:r,onClick:()=>o(e.beatId),children:`整段不要`}),p&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:r,onClick:()=>s(e.beatId),children:`加回来`})]}),c===e.beatId&&(0,W.jsx)(`ul`,{className:`story-film-timeline-history`,"aria-label":`第 ${e.beatNo} 段的历史版本`,children:[...e.candidates].reverse().map(n=>{let a=Kn(e,n),o=!!(t!=null&&t.runId)&&(t==null?void 0:t.runId)===n.runId;return(0,W.jsxs)(`li`,{className:`story-film-timeline-ver${o?` is-on`:``}`,children:[(0,W.jsx)(`button`,{className:`btn-ghost story-film-timeline-pick`,disabled:r||!n.localable||o,"aria-label":`第 ${e.beatNo} 段用第 ${a} 版`,onClick:()=>i(e.beatId,n.runId),children:o?`正在用这一版`:`用这一版`}),(0,W.jsxs)(`span`,{className:`story-film-timeline-ver-label`,children:[`第 `,a,` 版 · `,Wn[n.status]||n.status,n.seed==null?``:` · seed ${n.seed}`,n.chosen?` ·（你在本段结果里采用过）`:``]}),(0,W.jsxs)(`span`,{className:`story-film-timeline-ver-note`,children:[n.durationSec==null?n.exists?`时长未知`:`外链，还没下载到本地`:Gn(n.durationSec),n.exists?``:` · 外链（合成时先下载到本地）`,n.localable?``:` · 不可用（本地文件没了，也不是能下载的链接）`]})]},n.runId)})})]},e.beatId)};return(0,W.jsxs)(`div`,{className:`story-film-timeline`,"aria-label":`片段时间轴`,children:[(0,W.jsxs)(`div`,{className:`story-film-timeline-head`,children:[(0,W.jsx)(`strong`,{className:`story-film-timeline-name`,children:`片段时间轴`}),(0,W.jsxs)(`span`,{className:`story-film-timeline-count`,children:[`进成片 `,_.length,` 段 · 分镜共 `,e.total,` 段（有可用版本 `,e.usable,` 段）`]}),(0,W.jsxs)(`span`,{className:`story-film-timeline-total`,children:[`总时长 `,C]})]}),(0,W.jsxs)(`p`,{className:`story-hint`,children:[`顺序就是成片里的先后`,(0,W.jsx)(`strong`,{children:`（默认与分镜顺序一致）`}),`；点「版本历史」换这一段用第几版， 只改这一版的选用，`,(0,W.jsx)(`strong`,{children:`不会重跑合成`}),`。版本号跟「本段结果」里一致（最新的号最大）。`]}),e.beats.length?(0,W.jsxs)(`ol`,{className:`story-film-timeline-track`,children:[_.map((e,t)=>T(e.beat,e.pick,t+1)),v.map(e=>T(e,null,0))]}):(0,W.jsx)(`p`,{className:`story-hint`,children:`这个项目还没有分镜段落。`}),d&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:d})]})}function Yn({project:e,busy:t,onDone:n,onNotice:r,onError:i}){var a;let[o,c]=(0,U.useState)(!1),[l,u]=(0,U.useState)(null),[d,f]=(0,U.useState)(``),[p,m]=(0,U.useState)(!1),[h,g]=(0,U.useState)([]),[_,v]=(0,U.useState)([]),[y,b]=(0,U.useState)(``),x=async()=>{m(!0),b(``);try{let t=await s.filmPlan(e.id,{durations:!0});u(t),f(e.id),g(t.beats.filter(e=>e.recommendedRunId).map(e=>({beatId:e.beatId,runId:e.recommendedRunId}))),v([])}catch(e){b((e==null?void 0:e.message)||`拿不到片段清单`)}finally{m(!1)}};return(0,U.useEffect)(()=>{x()},[e.id]),(0,W.jsxs)(`div`,{className:`story-film`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`合成成片`,l!=null&&l.usable&&o?` · 可拼 ${l.usable}/${l.total} 段`:``]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>c(e=>!e),children:o?`收起`:`挑片段合成`})]}),y&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:y}),p&&d!==e.id&&(0,W.jsx)(`p`,{className:`story-hint`,children:`正在读可用的片段…`}),l&&d===e.id&&(0,W.jsx)(Jn,{plan:l,picks:h,dropped:_,busy:t||p,onPick:(e,t)=>g(n=>{let r=n.findIndex(t=>t.beatId===e),i=n.filter(t=>t.beatId!==e);return r<0?[...i,{beatId:e,runId:t}]:(i.splice(r,0,{beatId:e,runId:t}),i)}),onMove:(e,t)=>g(n=>{let r=[...n],i=e+t;return i<0||i>=r.length?n:([r[e],r[i]]=[r[i],r[e]],r)}),onDrop:e=>{v(t=>t.includes(e)?t:[...t,e]),g(t=>t.filter(t=>t.beatId!==e))},onRestore:e=>{v(t=>t.filter(t=>t!==e)),g(t=>{var n;return t.some(t=>t.beatId===e)?t:[...t,{beatId:e,runId:((n=l.beats.find(t=>t.beatId===e))==null?void 0:n.recommendedRunId)||``}]})}}),o&&l&&d===e.id&&(0,W.jsxs)(`div`,{className:`story-film-body`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[(0,W.jsx)(`strong`,{children:`默认就是原来那套`}),`（每段用最新可用的一版、按分镜顺序）——改了才按你的来。 上面时间轴的顺序就是成片里的先后。 外站临时链接的片段会`,(0,W.jsx)(`strong`,{children:`先下载到本地再拼`}),`（并写回项目），不用你手动处理。`]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`button`,{className:`btn-primary`,disabled:t||p||!h.length,onClick:async()=>{if(!h.length){b(`一段都没选，先至少留一段。`);return}m(!0),b(``);try{let t=await s.film(e.id,{clips:h});t.project&&n(t.project);let i=t.skipped||[],a=t.localized||[];r(`成片已生成：${t.clipCount} 段拼接完成${t.method===`copy`?`（只有一段，直接落盘）`:``}，按你挑的版本与顺序。${a.length?` 其中 ${a.length} 段原本是外站临时链接，已先下载到本地再拼（并写回项目）。`:``}${i.length?` 有 ${i.length} 段没拼进去：${i.map(e=>e.reason).join(`；`)}`:``}`),await x()}catch(e){i((e==null?void 0:e.message)||`合成失败`)}finally{m(!1)}},children:p?`合成中…`:`按这个顺序合成（${h.length} 段）`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t||p,onClick:()=>void x(),children:`重置成默认`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t||p,onClick:()=>g(e=>[...e].reverse()),children:`整体倒序`})]}),(a=e.films)!=null&&a.length?(0,W.jsxs)(`p`,{className:`story-hint`,children:[`成片历史里有 `,e.films.length,` 版；这一版会记下用了哪几段的哪一版，可以在「作品」里对着看。`]}):null]})]})}function Xn({projects:e,currentId:t,busy:n,onOpen:r,onNew:i,onRefresh:a,onDone:o,onNotice:c,onError:l}){let[u,d]=(0,U.useState)(!1),[f,p]=(0,U.useState)(``),[m,h]=(0,U.useState)(!1),[g,_]=(0,U.useState)(``),v=e.find(e=>e.id===t),y=async e=>{_(e.id);try{let t=await s.deleteProject(e.id,m?{deleteFiles:!0}:{});p(``),o(e.id);let n=(t.files||[]).filter(e=>!e.deleted&&e.reason);c(`已删除「${t.title}」。${m?`产物文件：清掉 ${t.fileDeleted} 个${n.length?`，保留 ${n.length} 个（${n.map(e=>e.reason).join(`；`)}）`:``}。`:`产物文件没动，还在工作区里。`}副本留在 story-projects/.trash/，改回来即可恢复。`)}catch(e){l((e==null?void 0:e.message)||`删除项目失败`)}finally{_(``)}},b=e=>{let t=(e.scenes||[]).reduce((e,t)=>e+(t.beats||[]).length,0),n=(e.films||[]).length,r=(e.episodes||[]).length;return`${(e.scenes||[]).length} 场 / ${t} 段${r?` / ${r} 集`:``}${n?` / 成片 ${n}`:``}`};return(0,W.jsxs)(`div`,{className:`story-projects`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`项目`,e.length?` · 共 ${e.length} 个`:``,v?` · 当前「${v.title}」`:``]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>{d(e=>!e),u||a()},children:u?`收起`:`项目`})]}),u&&(0,W.jsxs)(`div`,{className:`story-projects-body`,children:[(0,W.jsxs)(`div`,{className:`story-projects-bar`,children:[(0,W.jsx)(`button`,{className:`btn-primary`,disabled:n,onClick:i,children:`新故事`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n,onClick:a,children:`刷新`}),(0,W.jsx)(`span`,{className:`story-hint`,children:`点「打开」才切换当前项目（不会因为你翻列表就换掉正在写的东西）。`})]}),!e.length&&(0,W.jsx)(`p`,{className:`story-hint`,children:`还没有项目。点「新故事」写一句想法就能开始。`}),(0,W.jsx)(`ul`,{className:`story-project-list`,children:e.map(e=>(0,W.jsxs)(`li`,{className:`story-project-item${e.id===t?` is-current`:``}`,children:[(0,W.jsxs)(`div`,{className:`story-project-main`,children:[(0,W.jsx)(`strong`,{children:e.title}),(0,W.jsx)(`span`,{children:b(e)}),(0,W.jsxs)(`span`,{children:[`改动于 `,new Date(e.updatedAt).toLocaleString(`zh-CN`)]}),e.id===t&&(0,W.jsx)(`span`,{className:`story-project-badge`,children:`当前`})]}),e.logline&&(0,W.jsx)(`p`,{className:`story-project-logline`,children:String(e.logline).slice(0,120)}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[e.id!==t&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>{r(e),d(!1)},children:`打开`}),f!==e.id&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n||g===e.id,onClick:()=>{p(e.id),h(!1)},children:`删除`})]}),f===e.id&&(0,W.jsxs)(`div`,{className:`story-confirm`,role:`alertdialog`,"aria-label":`确认删除项目 ${e.title}`,children:[(0,W.jsxs)(`p`,{children:[`要删掉整个项目`,(0,W.jsxs)(`strong`,{children:[`「`,e.title,`」`]}),`（`,b(e),`）。这是不可逆的操作。`]}),(0,W.jsxs)(`label`,{children:[(0,W.jsx)(`input`,{type:`checkbox`,checked:m,disabled:n,onChange:e=>h(e.target.checked)}),` 连产物文件一起删（只删没有被别的项目引用的）`]}),(0,W.jsxs)(`p`,{className:`story-hint`,children:[m?`没被别处引用的产物文件会被删除；还被引用的会保留并告诉你原因。`:`产物文件会留着——工作区里还能从「资产」找到它们。`,`项目本身会留一份副本在 `,(0,W.jsx)(`code`,{children:`story-projects/.trash/`}),`，改回来即可恢复。`]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`button`,{className:`btn-primary`,disabled:n||g===e.id,onClick:()=>y(e),children:g===e.id?`删除中…`:`确认删除`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n||g===e.id,onClick:()=>p(``),children:`取消`})]})]})]},e.id))})]})]})}function Zn(){return(0,W.jsxs)(`div`,{className:`story-skeleton`,role:`status`,"aria-live":`polite`,"aria-label":`正在加载故事`,children:[(0,W.jsxs)(`div`,{className:`story-skeleton-bar`,"aria-hidden":`true`,children:[(0,W.jsx)(`span`,{className:`story-skeleton-pill`}),(0,W.jsx)(`span`,{className:`story-skeleton-pill`}),(0,W.jsx)(`span`,{className:`story-skeleton-pill`}),(0,W.jsx)(`span`,{className:`story-skeleton-pill`}),(0,W.jsx)(`span`,{className:`story-skeleton-line is-wide`})]}),(0,W.jsxs)(`div`,{className:`story-skeleton-layout`,"aria-hidden":`true`,children:[(0,W.jsxs)(`div`,{className:`story-skeleton-col is-side`,children:[(0,W.jsx)(`span`,{className:`story-skeleton-line is-short`}),(0,W.jsx)(`span`,{className:`story-skeleton-line`}),(0,W.jsx)(`span`,{className:`story-skeleton-line`}),(0,W.jsx)(`span`,{className:`story-skeleton-line`}),(0,W.jsx)(`span`,{className:`story-skeleton-line is-short`}),(0,W.jsx)(`span`,{className:`story-skeleton-line`})]}),(0,W.jsxs)(`div`,{className:`story-skeleton-col is-main`,children:[(0,W.jsx)(`span`,{className:`story-skeleton-line is-title`}),(0,W.jsx)(`span`,{className:`story-skeleton-line`}),(0,W.jsx)(`span`,{className:`story-skeleton-block`}),(0,W.jsx)(`span`,{className:`story-skeleton-line is-short`}),(0,W.jsx)(`span`,{className:`story-skeleton-block`})]}),(0,W.jsxs)(`div`,{className:`story-skeleton-col is-side`,children:[(0,W.jsx)(`span`,{className:`story-skeleton-line is-title`}),(0,W.jsx)(`span`,{className:`story-skeleton-block is-thumb`}),(0,W.jsx)(`span`,{className:`story-skeleton-line`}),(0,W.jsx)(`span`,{className:`story-skeleton-line is-short`})]})]})]})}function Qn({project:e,busy:t,onDone:n,onNotice:r,onError:i}){let[a,o]=(0,U.useState)(!1),[c,l]=(0,U.useState)(``),[u,d]=(0,U.useState)(String((e.episodes||[]).length||12)),[f,p]=(0,U.useState)(null),[m,h]=(0,U.useState)(null),[g,_]=(0,U.useState)(``),[v,y]=(0,U.useState)(``),b=f||e.craft||null;(0,U.useEffect)(()=>{if(!a||f||!e.craft)return;let t=!0;return s.craftAudit(e.id,{plannedEpisodes:Number(u)||void 0}).then(e=>{t&&h(e.audit)}).catch(()=>{}),()=>{t=!1}},[a,f,e.id,e.craft,u]);let x=async()=>{_(`gen`),y(``);try{let t=await s.storyEngine(e.id,{idea:c.trim()||void 0,episodes:Number(u)||void 0});p(t.engine),h(t.audit),r(`深度构思已生成草稿：${t.engine.units.length} 个矛盾单元、${t.engine.episodeMap.length} 集地图、${t.engine.ledger.setups.length} 条伏笔${t.retried?`（模型第一次没给 JSON，重试过一次）`:``}。确认后再保存。`)}catch(e){y((e==null?void 0:e.message)||`深度构思没成功`)}finally{_(``)}},S=async()=>{if(b){_(`save`),y(``);try{let t=await s.saveCraft(e.id,{craft:b});n(t.project),p(null),h(t.audit),r(`构思已保存到项目：后面的分集与生成都会它为准。`)}catch(e){y((e==null?void 0:e.message)||`保存构思失败`)}finally{_(``)}}},C=async()=>{_(`map`),y(``);try{let t=await s.applyEpisodeMap(e.id,{});n(t.project),r(t.created.length?`按分集地图建了 ${t.created.length} 集${t.skipped?`（${t.skipped} 集已存在，没覆盖你改过的）`:``}，每集的目标与钩子都写进集里了。`:`地图里的集都已经存在，没有新建。`)}catch(e){y((e==null?void 0:e.message)||`建集失败`)}finally{_(``)}},w=((m==null?void 0:m.issues)||[]).filter(e=>e.level===`warn`),T=((m==null?void 0:m.issues)||[]).filter(e=>e.level===`info`);return(0,W.jsxs)(`div`,{className:`story-craft`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`深度构思`,b?` · ${b.units.length} 单元 / ${b.episodeMap.length} 集${w.length?` · ${w.length} 处要修`:``}`:` · 还没做`]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t,onClick:()=>o(e=>!e),children:a?`收起`:`深度构思`})]}),a&&(0,W.jsxs)(`div`,{className:`story-craft-body`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[`这里定的是**那口气**（情绪契约）、人物的`,(0,W.jsx)(`b`,{children:`欲望/秘密/弧光/语言指纹`}),`、矛盾按单元怎么跑、 每集停在哪个钩子上，以及**伏笔埋在第几集、第几集回收**。 一条矛盾烧满全剧是最常见的废稿原因——单元硬帽超过 30 集，体检会拦你一下。`]}),(0,W.jsxs)(`div`,{className:`story-craft-gen`,children:[(0,W.jsx)(`input`,{"aria-label":`构思方向`,value:c,disabled:t||g===`gen`,placeholder:`想加的方向（可留空）：如 女主视角、每集一个反转、结尾回到开场那场雨`,onChange:e=>l(e.target.value)}),(0,W.jsxs)(`label`,{children:[`计划集数`,(0,W.jsx)(`input`,{"aria-label":`计划集数`,value:u,disabled:t||g===`gen`,onChange:e=>d(e.target.value.replace(/[^0-9]/g,``))})]}),(0,W.jsx)(`button`,{className:`btn-primary`,disabled:t||g===`gen`,onClick:x,children:g===`gen`?`构思中…`:b?`重新构思（覆盖草稿）`:`开始深度构思`}),f&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t||g===`save`,onClick:S,children:g===`save`?`保存中…`:`确认并保存到项目`})]}),v&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:v}),f&&(0,W.jsx)(`p`,{className:`story-notice`,children:`这是**草稿**，还没写进项目。看一遍，改不动的直接说，确认了再保存。`}),!!(w.length||T.length)&&(0,W.jsxs)(`div`,{className:`story-craft-audit`,children:[(0,W.jsx)(`strong`,{children:`构思体检`}),(0,W.jsxs)(`ul`,{children:[w.map((e,t)=>(0,W.jsx)(`li`,{className:`is-warn`,children:e.message},`w${t}`)),T.map((e,t)=>(0,W.jsx)(`li`,{className:`is-info`,children:e.message},`i${t}`))]}),(0,W.jsx)(`p`,{className:`story-hint`,children:`机检只查结构（伏笔有没有回收集、每集有没有钩子、单元矛盾有没有硬帽），查不了"好不好看"。`})]}),b&&(0,W.jsxs)(W.Fragment,{children:[(0,W.jsxs)(`div`,{className:`story-craft-block`,children:[(0,W.jsx)(`strong`,{children:`情绪契约`}),(0,W.jsx)(`p`,{children:b.emotionContract.line||`（没写）`}),!!b.emotionContract.neverDo.length&&(0,W.jsxs)(`p`,{className:`story-hint`,children:[`绝不违背：`,b.emotionContract.neverDo.join(`；`)]})]}),!!b.characters.length&&(0,W.jsxs)(`div`,{className:`story-craft-block`,children:[(0,W.jsx)(`strong`,{children:`人物四件套`}),(0,W.jsx)(`ul`,{className:`story-craft-cast`,children:b.characters.map((e,t)=>(0,W.jsxs)(`li`,{children:[(0,W.jsx)(`b`,{children:e.name}),e.slot?(0,W.jsx)(`span`,{className:`story-craft-slot`,children:e.slot}):null,(0,W.jsxs)(`div`,{children:[`欲望：`,e.desire||`—`]}),(0,W.jsxs)(`div`,{children:[`秘密：`,e.secret||`—`]}),(0,W.jsxs)(`div`,{children:[`弧光：`,e.arc||`—`]}),(0,W.jsxs)(`div`,{className:e.voicePrint?``:`is-warn`,children:[`语言指纹：`,e.voicePrint||`缺（没有它，两个角色的台词会一个腔调）`]})]},t))})]}),!!b.units.length&&(0,W.jsxs)(`div`,{className:`story-craft-block`,children:[(0,W.jsx)(`strong`,{children:`矛盾单元`}),(0,W.jsx)(`ul`,{className:`story-craft-units`,children:b.units.map((e,t)=>(0,W.jsxs)(`li`,{className:e.cap&&e.cap>30?`is-warn`:``,children:[(0,W.jsxs)(`b`,{children:[`第 `,e.no,` 单元`]}),e.episodes?`（${e.episodes}）`:``,e.cap?`硬帽 ${e.cap} 集`:``,(0,W.jsx)(`div`,{children:e.spine||`—`}),e.rounds?(0,W.jsxs)(`div`,{className:`story-hint`,children:[`回合：`,e.rounds]}):null,(0,W.jsxs)(`div`,{className:`story-hint`,children:[`接缝：火种 `,e.seam.ember||`—`,`｜对手 `,e.seam.opponent||`—`,`｜弧光 `,e.seam.arc||`—`]})]},t))})]}),!!b.episodeMap.length&&(0,W.jsxs)(`div`,{className:`story-craft-block`,children:[(0,W.jsx)(`strong`,{children:`分集地图`}),(0,W.jsx)(`div`,{className:`story-actions`,children:(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:t||g===`map`,onClick:C,children:g===`map`?`建集中…`:`按地图建集（写进项目的「集」）`})}),(0,W.jsx)(`ul`,{className:`story-craft-map`,children:b.episodeMap.map((e,t)=>(0,W.jsxs)(`li`,{children:[(0,W.jsxs)(`b`,{children:[`第 `,e.no,` 集`]}),(0,W.jsxs)(`div`,{children:[`目标：`,e.goal||`—`]}),(0,W.jsxs)(`div`,{className:e.coldOpen?`story-hint`:`is-warn`,children:[`前 3 秒：`,e.coldOpen||`缺`]}),(0,W.jsxs)(`div`,{className:e.hook?`story-hint`:`is-warn`,children:[`断章钩子：`,e.hook||`缺`]})]},t))})]}),!!b.ledger.setups.length&&(0,W.jsxs)(`div`,{className:`story-craft-block`,children:[(0,W.jsx)(`strong`,{children:`伏笔账`}),(0,W.jsx)(`ul`,{className:`story-craft-ledger`,children:b.ledger.setups.map((e,t)=>(0,W.jsxs)(`li`,{className:e.payoffAt?``:`is-warn`,children:[(0,W.jsxs)(`span`,{children:[`埋第 `,e.setupAt??`?`,` 集`]}),(0,W.jsx)(`span`,{className:e.payoffAt?``:`is-bad`,children:e.payoffAt?`第 ${e.payoffAt} 集回收`:`没写回收集`}),(0,W.jsx)(`span`,{children:e.text})]},t))})]}),!!b.beats.length&&(0,W.jsxs)(`div`,{className:`story-craft-block`,children:[(0,W.jsx)(`strong`,{children:`因果节拍`}),(0,W.jsx)(`ol`,{className:`story-craft-beats`,children:b.beats.map((e,t)=>(0,W.jsxs)(`li`,{className:/然后|接着|之后/.test(e.link)?`is-warn`:``,children:[e.event,(0,W.jsx)(`span`,{className:`story-craft-link`,children:e.link||`—`}),e.changes.length?(0,W.jsxs)(`span`,{className:`story-hint`,children:[`改变：`,e.changes.join(`、`)]}):null]},t))})]}),!!b.ledger.rules.length&&(0,W.jsxs)(`div`,{className:`story-craft-block`,children:[(0,W.jsx)(`strong`,{children:`规则账（不许破的）`}),(0,W.jsx)(`ul`,{children:b.ledger.rules.map((e,t)=>(0,W.jsx)(`li`,{children:e.text},t))})]})]})]})]})}var $n={ok:`没发现硬问题`,info:`有可改进`,warn:`有硬问题`};function er({project:e,sceneId:t,busy:n,onDone:r,onNotice:i,onError:a}){let[o,c]=(0,U.useState)(!1),[l,u]=(0,U.useState)(null),[d,f]=(0,U.useState)(null),[p,m]=(0,U.useState)(``),[h,g]=(0,U.useState)(``),[_,v]=(0,U.useState)([]),y=async()=>{m(`audit`),g(``);try{let n=await s.dialogueAudit(e.id,t?{sceneId:t}:{});u(n)}catch(e){g((e==null?void 0:e.message)||`台词体检失败`)}finally{m(``)}},b=async()=>{m(`doctor`),g(``);try{let n=await s.dialogueDoctor(e.id,t?{sceneId:t}:{});f(n),u({scenes:[{sceneId:n.sceneId,title:n.sceneTitle,beats:[{beatId:``,beatKind:``,budgetSec:null,audit:n.audit}]}],totals:{beats:1,chars:n.audit.speech.chars,warn:n.audit.issues.filter(e=>e.level===`warn`).length,info:n.audit.issues.filter(e=>e.level===`info`).length},notes:{}}),i(`台词诊断完成：${n.doctor.lines.length} 句里改了 ${n.doctor.changed} 句${n.retried?`（模型第一次没给 JSON，重试过一次）`:``}。逐条看，采纳哪条就写回哪条。`)}catch(e){g((e==null?void 0:e.message)||`台词诊断失败`)}finally{m(``)}},x=async(t,n,o)=>{let c=e.scenes.flatMap(e=>(e.beats||[]).map(t=>({scene:e,beat:t}))).find(({beat:e})=>String(e.dialogue||``).includes(n));if(!c){a(`找不到这句台词在哪一段了（可能刚被改过），刷新后再试`);return}m(n);try{let a=String(c.beat.dialogue||``).replace(n,o),l=e.scenes.map(e=>e.id===c.scene.id?{...e,beats:e.beats.map(e=>e.id===c.beat.id?{...e,dialogue:a}:e)}:e);r((await s.patchProject(e.id,{scenes:l})).project),v(e=>[...e,n]),i(`已采纳这句：${t}「${o.slice(0,30)}${o.length>30?`…`:``}」`)}catch(e){a((e==null?void 0:e.message)||`写回台词失败`)}finally{m(``)}},S=(l==null?void 0:l.scenes)||[];return(0,W.jsxs)(`div`,{className:`story-dialogue`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`台词`,l?` · ${l.totals.beats} 段 / ${l.totals.chars} 字${l.totals.warn?` · ${l.totals.warn} 处硬问题`:``}`:``]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>{c(e=>!e),!o&&!l&&y()},children:o?`收起`:`台词`})]}),o&&(0,W.jsxs)(`div`,{className:`story-dialogue-body`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[`台词按 `,(0,W.jsx)(`strong`,{children:`3.5~5 字/秒`}),`算（标点不计入字数，另算停顿）。单句超过 24 字就得拆镜—— 这是同行用一千多个项目换来的经验值。体检`,(0,W.jsx)(`strong`,{children:`不花模型钱`}),`；诊断才调模型。`,t?`（当前只体检选中的这一场）`:`（体检全项目）`]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n||p===`audit`,onClick:y,children:p===`audit`?`体检中…`:`台词体检（不花钱）`}),(0,W.jsx)(`button`,{className:`btn-primary`,disabled:n||p===`doctor`,onClick:b,children:p===`doctor`?`诊断中…`:`台词诊断与重构（调模型）`})]}),h&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:h}),!!S.length&&(0,W.jsx)(`div`,{className:`story-dialogue-audit`,children:S.map(e=>(0,W.jsxs)(`div`,{className:`story-dialogue-scene`,children:[(0,W.jsxs)(`div`,{className:`story-dialogue-scene-head`,children:[(0,W.jsx)(`strong`,{children:e.title||`未命名场景`}),(0,W.jsxs)(`span`,{children:[e.beats.length,` 段有台词`]})]}),e.beats.map(e=>(0,W.jsxs)(`div`,{className:`story-dialogue-beat is-${e.audit.level}`,children:[(0,W.jsxs)(`div`,{className:`story-dialogue-metrics`,children:[(0,W.jsxs)(`span`,{children:[e.audit.speech.chars,` 字`]}),(0,W.jsxs)(`span`,{children:[`需 `,e.audit.speech.minSec,`~`,e.audit.speech.maxSec,` 秒`]}),e.budgetSec?(0,W.jsxs)(`span`,{className:e.audit.speech.minSec>e.budgetSec?`is-bad`:``,children:[`这段预算 `,e.budgetSec,` 秒`]}):null,(0,W.jsx)(`span`,{children:$n[e.audit.level]||e.audit.level}),(0,W.jsx)(`span`,{children:e.audit.speakers.map(e=>`${e.speaker} ${e.lines}句`).join(` · `)})]}),!!e.audit.issues.length&&(0,W.jsx)(`ul`,{className:`story-dialogue-issues`,children:e.audit.issues.map((e,t)=>(0,W.jsxs)(`li`,{className:`is-${e.level}`,children:[e.dim?`【${e.dim}】`:``,e.message,e.text?(0,W.jsxs)(`em`,{children:[`「`,String(e.text).slice(0,34),String(e.text).length>34?`…`:``,`」`]}):null]},t))}),!!e.audit.humanDims.length&&(0,W.jsxs)(`p`,{className:`story-hint`,children:[`机检查不了：`,e.audit.humanDims.join(`、`),`——「金句够不够狠」「潜台词够不够深」只能人看，别把体检通过当成台词好。`]})]},e.beatId||`x`))]},e.sceneId))}),d&&(0,W.jsxs)(`div`,{className:`story-dialogue-doctor`,children:[(0,W.jsxs)(`div`,{className:`story-doctor-head`,children:[(0,W.jsxs)(`strong`,{children:[d.sceneTitle||`这一场`,` · 诊断结果`]}),(0,W.jsxs)(`span`,{children:[d.model.provider,`/`,d.model.id,d.retried?` · 重试过`:``]})]}),d.doctor.summary&&(0,W.jsx)(`p`,{className:`story-doctor-summary`,children:d.doctor.summary}),(0,W.jsx)(`ul`,{className:`story-doctor-lines`,children:d.doctor.lines.map((e,t)=>(0,W.jsxs)(`li`,{className:`story-doctor-line${_.includes(e.original)?` is-adopted`:``}`,children:[(0,W.jsxs)(`div`,{className:`story-doctor-orig`,children:[(0,W.jsx)(`span`,{children:`原`}),e.speaker?`${e.speaker}：`:``,e.original]}),e.rewritten&&e.rewritten!==e.original?(0,W.jsxs)(`div`,{className:`story-doctor-new`,children:[(0,W.jsx)(`span`,{children:`改`}),e.rewritten]}):(0,W.jsxs)(`div`,{className:`story-doctor-keep`,children:[(0,W.jsx)(`span`,{children:`留`}),`这一句不用动`]}),!!e.reasons.length&&(0,W.jsx)(`ul`,{className:`story-doctor-reasons`,children:e.reasons.map((e,t)=>(0,W.jsx)(`li`,{children:e},t))}),e.thin&&(0,W.jsxs)(`p`,{className:`story-hint is-warn`,children:[`这条改写只给了 `,e.reasons.length,` 条依据（要求 ≥3 条）——依据不足，看清楚再决定。`]}),!!e.shots.length&&(0,W.jsxs)(`div`,{className:`story-doctor-shots`,children:[(0,W.jsx)(`span`,{children:`拆镜建议`}),e.shots.map((e,t)=>(0,W.jsxs)(`div`,{children:[(0,W.jsx)(`em`,{children:e.shot}),e.text,(0,W.jsxs)(`span`,{children:[e.chars,` 字`]})]},t))]}),e.rewritten&&e.rewritten!==e.original&&!_.includes(e.original)&&(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n||p===e.original,onClick:()=>x(e.speaker,e.original,e.rewritten),children:p===e.original?`写回中…`:`采纳这一条（写回台词）`}),_.includes(e.original)&&(0,W.jsx)(`span`,{className:`story-doctor-adopted`,children:`已采纳`})]},t))}),!!d.doctor.keep.length&&(0,W.jsxs)(`details`,{className:`story-doctor-keep-list`,children:[(0,W.jsxs)(`summary`,{children:[`模型认为不用动的（`,d.doctor.keep.length,`）`]}),(0,W.jsx)(`ul`,{children:d.doctor.keep.map((e,t)=>(0,W.jsx)(`li`,{children:e},t))})]}),(0,W.jsx)(`p`,{className:`story-hint`,children:`采纳只替换这一句，同段其它台词一个字不动。诊断是草稿——它给的理由你不认，就别采纳。`})]})]})]})}var tr=5e3,nr=3e4,rr=6e5,ir={novel:`文字`,image:`画面`,video:`视频`},ar=e=>new Promise(t=>setTimeout(t,e));function or({project:e,selectedSceneId:t,busy:n,onDone:r}){let[i,a]=(0,U.useState)(!1),[o,c]=(0,U.useState)(`pending`),[l,u]=(0,U.useState)(`idle`),[d,f]=(0,U.useState)([]),[p,m]=(0,U.useState)(``),h=(0,U.useRef)(!1),g=(e.scenes||[]).find(e=>e.id===t),_=g==null?void 0:g.episodeId,v=e=>e.flatMap(e=>(e.beats||[]).map(t=>{var n;return{sceneId:e.id,beatId:t.id,kind:t.kind,label:`${e.title||e.id} · ${(t.prompt||t.dialogue||t.id).replace(/\s+/g,` `).slice(0,24)}`,seconds:Number((n=t.params)==null?void 0:n.seconds)>0?Number(t.params.seconds):void 0}})),y=(t,n)=>{var r;return(((r=e.scenes.find(e=>e.id===t))==null?void 0:r.outputs)||[]).some(e=>e.beatId===n&&e.status===`succeeded`)},b=(t=>{let n=v(e.scenes);return t===`scene`?g?v([g]):[]:t===`episode`?_?v(e.scenes.filter(e=>e.episodeId===_)):[]:t===`pending`?n.filter(e=>!y(e.sceneId,e.beatId)):n})(o),x=b.filter(e=>y(e.sceneId,e.beatId)).length,S=(e=>({novel:e.filter(e=>e.kind===`novel`).length,image:e.filter(e=>e.kind===`image`).length,video:e.filter(e=>e.kind===`video`).length,videoSeconds:e.filter(e=>e.kind===`video`).reduce((e,t)=>e+(t.seconds||5),0)}))(b),C=l===`idle`&&b.length>0&&(S.video>0||b.length>=4),w=l===`running`,T=async()=>{if(!b.length){m(`这个范围里没有段落`);return}h.current=!1,u(`running`),m(``);let t=[...b];f(t.map(e=>({key:e.beatId,label:e.label,kind:e.kind,status:`pending`})));let n=(e,t)=>f(n=>n.map(n=>n.key===e?{...n,...t}:n)),i=[],a=0,o=0,c=t.length;for(let[u,d]of t.entries()){if(h.current){n(d.beatId,{status:`skipped`,note:`已停止，未提交`});continue}m(`正在提交 ${u+1}/${c}：${ir[d.kind]||d.kind}`),n(d.beatId,{status:`submitted`});try{var l;let t=await s.run(e.id,{sceneId:d.sceneId,beatId:d.beatId,kind:d.kind});t.project&&r(t.project);let c=(l=t.runs)!=null&&l.length?t.runs:[t.run],u=c.filter(e=>(e==null?void 0:e.status)===`running`&&(e==null?void 0:e.taskId)),f=c.filter(e=>(e==null?void 0:e.status)===`failed`);if(u.length){for(let e of u)i.push({key:d.beatId,sceneId:d.sceneId,runId:e.id,label:d.label});n(d.beatId,{status:`waiting`,note:`已排队 ${u.length} 个任务号`})}else f.length?(a+=1,n(d.beatId,{status:`failed`,note:f.map(e=>{var t;return(t=e.degradation)==null?void 0:t.join(`；`)}).filter(Boolean).join(`；`)||`生成失败`})):(o+=1,n(d.beatId,{status:`done`,note:c.length>1?`${c.length} 版已返回`:`已返回`}))}catch(e){a+=1,n(d.beatId,{status:`failed`,note:String((e==null?void 0:e.message)||e)})}}if(!i.length){u(`idle`),m(`提交完成：${o} 段已返回${a?`，${a} 段失败（见下表）`:``}${h.current?`（已按停止中断）`:``}`);return}m(`已提交完毕，正在等上游出片（${i.length} 个任务号）……`);let d=Date.now()+rr,p=tr;for(;i.length&&Date.now()<d&&!h.current;){await ar(p);let t;try{t=await s.checkRuns(e.id,{runIds:i.map(e=>e.runId)})}catch{p=Math.min(p*2,nr);continue}t.project&&r(t.project);let c=new Map((t.results||[]).map(e=>[e.runId,e]));for(let e of[...i]){let t=c.get(e.runId);if(!t){i.splice(i.indexOf(e),1),a+=1,n(e.key,{status:`failed`,note:`查不到这次运行了（项目可能被改过）`});continue}if(t.settled){if(i.splice(i.indexOf(e),1),t.status===`failed`){var g;a+=1,n(e.key,{status:`failed`,note:((g=t.degradation)==null?void 0:g.join(`；`))||`上游返回失败`})}else o+=1,n(e.key,{status:`done`,note:t.status===`degraded`?`到了，但有降级项：${(t.degradation||[]).join(`；`)}`:`已落盘`})}}p=i.length>4?tr:Math.min(Math.round(p*1.5),nr),m(`等待上游：还剩 ${i.length} 个任务号（已出 ${o} 段${a?`，失败 ${a} 段`:``}）`)}u(`idle`),i.length?m(`等满 ${Math.round(rr/6e4)} 分钟还有 ${i.length} 个没出片。任务号还在，「这不是失败」——在上方对应段落点「查一次」继续问，或再点一次批量。`):m(`这一批结束：${o} 段出片${a?`，${a} 段失败（见下表）`:``}${h.current?`（已按停止中断，未提交的段落保持原样）`:``}`)};return(0,W.jsxs)(`div`,{className:`story-batch`,children:[(0,W.jsxs)(`div`,{className:`story-head`,children:[(0,W.jsxs)(`span`,{children:[`批量生成`,i&&b.length?` · ${sr(o)} ${b.length} 段（已出 ${x}）`:``]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:n,onClick:()=>a(e=>!e),children:i?`收起`:`批量`})]}),i&&(0,W.jsxs)(`div`,{className:`story-batch-body`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[`逐段串行提交，再统一等上游出片——视频创建成功只算「排上队」，超窗不算失败（任务号留着，可单独「查一次」）。 批量用`,(0,W.jsx)(`strong`,{children:`每段自己的类型`}),`与项目默认配方；要调 seed / 尺寸 / 参考图，仍用上面的单段表单。`]}),(0,W.jsxs)(`div`,{className:`story-batch-scopes`,children:[(0,W.jsxs)(`label`,{children:[(0,W.jsx)(`input`,{type:`radio`,name:`story-batch-scope`,disabled:w,checked:o===`scene`,onChange:()=>c(`scene`)}),`当前场`,g?`（${v([g]).length} 段）`:`（未选中）`]}),(0,W.jsxs)(`label`,{children:[(0,W.jsx)(`input`,{type:`radio`,name:`story-batch-scope`,disabled:w,checked:o===`episode`,onChange:()=>c(`episode`)}),`当前集`,_?`（${v(e.scenes.filter(e=>e.episodeId===_)).length} 段）`:`（当前场未分集）`]}),(0,W.jsxs)(`label`,{children:[(0,W.jsx)(`input`,{type:`radio`,name:`story-batch-scope`,disabled:w,checked:o===`pending`,onChange:()=>c(`pending`)}),`全项目未出片（`,v(e.scenes).filter(e=>!y(e.sceneId,e.beatId)).length,` 段）`]}),(0,W.jsxs)(`label`,{children:[(0,W.jsx)(`input`,{type:`radio`,name:`story-batch-scope`,disabled:w,checked:o===`all`,onChange:()=>c(`all`)}),`全项目（`,v(e.scenes).length,` 段）`]})]}),l===`confirm`&&(0,W.jsxs)(`div`,{className:`story-batch-confirm`,role:`alertdialog`,"aria-label":`确认这次批量生成`,children:[(0,W.jsxs)(`p`,{children:[`这次会`,(0,W.jsx)(`strong`,{children:`真实调用`}),`：`,[S.novel?`${S.novel} 段文字续写`:``,S.image?`${S.image} 张画面`:``,S.video?`${S.video} 段视频（合计约 ${S.videoSeconds} 秒）`:``].filter(Boolean).join(` + `)]}),(0,W.jsx)(`p`,{className:`story-hint`,children:`视频要等上游出片，通常几分钟；额度由各平台各自计费，元枢不代扣也不退。跑之前可以先用「检查生成输入」看单段的实际提示词。`}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsxs)(`button`,{className:`btn-primary`,onClick:T,children:[`确认，跑这 `,b.length,` 段`]}),(0,W.jsx)(`button`,{className:`btn-ghost`,onClick:()=>{u(`idle`),m(`已取消，什么都没提交。`)},children:`取消`})]})]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[C&&(0,W.jsx)(`button`,{className:`btn-primary`,disabled:n||!b.length,onClick:()=>{u(`confirm`),m(``)},children:`开始批量生成（${b.length} 段）`}),l===`idle`&&!C&&(0,W.jsx)(`button`,{className:`btn-primary`,disabled:n||!b.length,onClick:T,children:`开始批量生成（${b.length} 段）`}),w&&(0,W.jsx)(`button`,{className:`btn-ghost`,onClick:()=>{h.current=!0,m(`已请求停止：当前这一段提交完就停，剩下的不会提交。`)},children:`停止`})]}),p&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:p}),d.length>0&&(0,W.jsx)(`ul`,{className:`story-batch-rows`,children:d.map(e=>(0,W.jsxs)(`li`,{className:`story-batch-${e.status}`,children:[(0,W.jsx)(`span`,{className:`story-batch-kind`,children:ir[e.kind]||e.kind}),(0,W.jsx)(`span`,{className:`story-batch-label`,children:e.label}),(0,W.jsx)(`span`,{className:`story-batch-status`,children:cr(e.status)}),e.note&&(0,W.jsx)(`span`,{className:`story-batch-note`,children:e.note})]},e.key))})]})]})}function sr(e){return e===`scene`?`当前场`:e===`episode`?`当前集`:e===`pending`?`全项目未出片`:`全项目`}function cr(e){return e===`pending`?`待提交`:e===`submitted`?`提交中`:e===`waiting`?`等上游`:e===`done`?`已出`:e===`failed`?`失败`:`已跳过`}var lr={bible:`story-panel-bible`,script:`story-panel-script`,assets:`story-panel-settings`,shots:`story-panel-beat`,film:`story-panel-film`};function ur({flow:e,busy:t,onAction:n}){if(!e)return null;let r=new Map(e.allowed_actions.map(e=>[e.action,e])),i=e.recommended_actions.map(e=>r.get(e)).filter(Boolean),a=[`段落 ${e.progress.beats.done}/${e.progress.beats.total}`,e.progress.beats.running?`进行中 ${e.progress.beats.running}`:``,e.progress.beats.failed?`失败 ${e.progress.beats.failed}`:``,`定妆照 ${e.progress.assets.portraits}/${e.progress.assets.characters}`,e.progress.assets.missingRefs?`缺参考图 ${e.progress.assets.missingRefs}`:``,`可用片段 ${e.progress.clips.usable}`,e.progress.external?`外链产物 ${e.progress.external}`:``].filter(Boolean).join(` · `);return(0,W.jsxs)(`div`,{className:`story-flow`,"aria-label":`流水线状态`,title:a,children:[(0,W.jsx)(`div`,{className:`story-flow-steps`,children:e.steps.map((t,n)=>(0,W.jsxs)(`span`,{className:`story-flow-step${t.id===e.current_step?` is-current`:``}${t.done?` is-done`:``}`,title:t.hint,children:[(0,W.jsx)(`b`,{children:t.done?`✓`:n+1}),t.label,n<e.steps.length-1&&(0,W.jsx)(`i`,{className:`story-flow-chevron`,children:`›`})]},t.id))}),(0,W.jsx)(`div`,{className:`story-flow-body`,children:(0,W.jsx)(`p`,{className:`story-flow-headline`,title:`${e.headline}｜${a}`,children:e.headline})}),(0,W.jsxs)(`div`,{className:`story-flow-actions`,children:[i.length>0&&(0,W.jsx)(`button`,{className:`btn-primary`,disabled:!!t,onClick:()=>n(i[0].action),title:lr[i[0].panel]?`跳到「${i[0].label}」`:i[0].label,children:i[0].label},i[0].action),i.length>1&&(0,W.jsxs)(`details`,{className:`story-flow-more`,children:[(0,W.jsx)(`summary`,{children:`其他动作`}),(0,W.jsx)(`div`,{className:`story-flow-more-list`,children:i.slice(1).map(e=>(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!!t,onClick:()=>n(e.action),title:lr[e.panel]?`跳到「${e.label}」`:e.label,children:e.label},e.action))})]})]}),e.blocked_actions.length>0&&(0,W.jsxs)(`details`,{className:`story-flow-blocked`,children:[(0,W.jsxs)(`summary`,{children:[e.blocked_actions.length,` 个动作现在做不了（点开看原因）`]}),(0,W.jsx)(`ul`,{children:e.blocked_actions.map(e=>(0,W.jsxs)(`li`,{children:[(0,W.jsx)(`b`,{children:e.label}),`：`,e.message,(0,W.jsx)(`code`,{children:e.reason_code})]},e.action))})]})]})}var dr={id:`beat-1`,kind:`novel`,prompt:``,references:[]},fr={novel:`段落`,image:`画面`,video:`视频`},pr=e=>`${e.provider}::${e.id}`,mr=e=>{let[t,...n]=e.split(`::`);return t&&n.length?{provider:t,id:n.join(`::`)}:void 0},hr=(e,t)=>e.enabled!==!1&&L(e)[t===`novel`?`chat`:t]===!0;function gr(){var e,t,n,r,o,c,u;let[d,f]=(0,U.useState)([]),[p,m]=(0,U.useState)(null),[g,v]=(0,U.useState)(!0),[y,b]=(0,U.useState)(``),[x,S]=(0,U.useState)(``),[C,w]=(0,U.useState)(``),[T,E]=(0,U.useState)(``),[D,O]=(0,U.useState)({}),[k,A]=(0,U.useState)(null),[j,M]=(0,U.useState)([]),[N,P]=(0,U.useState)(``),[F,I]=(0,U.useState)(``),[L,ee]=(0,U.useState)(`novel`),[te,ne]=(0,U.useState)(``),[R,re]=(0,U.useState)(``),[ie,ae]=(0,U.useState)([]),[se,ce]=(0,U.useState)(``),[le,ue]=(0,U.useState)(``),[de,fe]=(0,U.useState)(`1`),[pe,me]=(0,U.useState)([]),[he,ge]=(0,U.useState)(null),[_e,ve]=(0,U.useState)({}),[z,ye]=(0,U.useState)({images:1,prefer:`material`}),[be,xe]=(0,U.useState)(``),[B,Se]=(0,U.useState)({size:``,angle:``,move:``,light:``,tone:``,ending:``,carry:``}),[V,H]=(0,U.useState)(``),[Ce,we]=(0,U.useState)({interior:`interior`,location:``,timeOfDay:``}),[Te,Ee]=(0,U.useState)(``),[De,Oe]=(0,U.useState)(()=>window.innerWidth>640),[ke,Ae]=(0,U.useState)(``),[je,Me]=(0,U.useState)(`6`),[Ne,Pe]=(0,U.useState)(``),[Fe,Ie]=(0,U.useState)(null),G=(p==null?void 0:p.scenes.find(e=>e.id===y||e.beats.some(e=>e.id===y)))||(p==null?void 0:p.scenes[0]),K=(G==null?void 0:G.beats.find(e=>e.id===y))||(G==null?void 0:G.beats[0])||(G?dr:void 0),Le=j.filter(e=>hr(e,L)),Re=mr(N),ze=!!(N&&!Le.some(e=>pr(e)===N)),Be=!!(F&&!j.some(e=>pr(e)===F&&hr(e,`novel`))),Ve=e=>O(fn(e.bible)),He=e=>{m(e),f(t=>[e,...t.filter(t=>t.id!==e.id)])},Ue=e=>{var t;m(e),b((e==null||(t=e.scenes[0])==null||(t=t.beats[0])==null?void 0:t.id)||``),e&&Ve(e),A(null),Ee(``),w(``),E(``)};(0,U.useEffect)(()=>{if(K){ee(K.kind),ne(K.prompt),re(K.dialogue||``),ae(K.inputs||[]),ce(K.negative||``),ue(``),ye(jn(K.reference,K.kind)),xe(K.action||``),H(K.transition||``);let e=K.shot||{};Se({size:e.size||``,angle:e.angle||``,move:e.move||``,light:e.light||``,tone:e.tone||``,ending:e.ending||``,carry:e.carry||``})}A(null),Ee(``)},[p==null?void 0:p.id,K==null?void 0:K.id,K==null?void 0:K.kind,K==null?void 0:K.prompt,K==null?void 0:K.dialogue,K==null?void 0:K.inputs,K==null?void 0:K.negative,K==null?void 0:K.action,K==null?void 0:K.transition,K==null?void 0:K.shot]),(0,U.useEffect)(()=>{let e=G==null?void 0:G.slug;we({interior:(e==null?void 0:e.interior)||`interior`,location:(e==null?void 0:e.location)||``,timeOfDay:(e==null?void 0:e.timeOfDay)||``})},[p==null?void 0:p.id,G==null?void 0:G.id,G==null||(e=G.slug)==null?void 0:e.interior,G==null||(t=G.slug)==null?void 0:t.location,G==null||(n=G.slug)==null?void 0:n.timeOfDay]);let We=e=>{ee(e),P(``),Ee(``),ye(jn(void 0,e))},Ge=async()=>{S(`正在加载故事`),w(``);try{let e=await s.listProjects();f(e.projects),Ue(e.projects.find(e=>e.id===(p==null?void 0:p.id))||e.projects[0]||null)}catch(e){w(e.message||`加载失败，请刷新重试`)}finally{S(``),v(!1)}};(0,U.useEffect)(()=>{Ge(),a.list().then(e=>M(e.models||[])).catch(()=>w(`模型列表加载失败，请刷新页面重试`))},[]);let Ke=async(e,t)=>{if(!x){S(e),w(``),E(``);try{await t()}catch(e){w((e==null?void 0:e.message)||`操作未完成，请重试`)}finally{S(``)}}},qe=async(e,t,n)=>{if(Be)throw Error(`已选构思模型不可用，请重新选择`);let r=await s.assist(e.id,`目标输出：${fr[n]}。\n${t}`,mr(F));A({...r.assist,beat:{...r.assist.beat,kind:n}}),E(`AI 草稿已准备好，查看后点击“采用并保存设定”。`)},Je=(e,t)=>Ke(`AI 正在整理人物与开场`,async()=>{if(Be)throw Error(`已选构思模型不可用，请重新选择`);let n=await s.createProject({title:e.slice(0,24),logline:e}),r=await s.patchProject(n.project.id,{scenes:[{id:`scene-1`,index:1,title:`开场`,summary:e,beats:[{...dr,kind:t,prompt:e}],outputs:[]}]});He(r.project),Ve(r.project),b(`beat-1`),ee(t),ne(e),await qe(r.project,e,t)}),Ye=async()=>{if(!p)throw Error(`请先开始一个故事`);let e=p.scenes.length?p.scenes:[{id:`scene-1`,index:1,title:`开场`,summary:p.logline||``,beats:[],outputs:[]}],t=G||e[0],n={};for(let[e,t]of Object.entries(B))String(t||``).trim()&&(n[e]=String(t).trim());let r={...K||dr,kind:L,prompt:te.trim(),dialogue:R.trim(),inputs:ie,negative:se.trim(),action:be.trim(),transition:V.trim(),...Object.keys(n).length?{shot:n}:{}};Object.keys(n).length||delete r.shot;let i={...Ce.location.trim()?{location:Ce.location.trim()}:{},...Ce.timeOfDay.trim()?{timeOfDay:Ce.timeOfDay.trim()}:{},...Ce.interior===`interior`?{}:{interior:Ce.interior}},a=await s.patchProject(p.id,{bible:pn(p.bible,D),scenes:e.map(e=>e.id===t.id?{...e,...Object.keys(i).length?{slug:i}:{},beats:e.beats.some(e=>e.id===r.id)?e.beats.map(e=>e.id===r.id?r:e):[...e.beats,r]}:e)});return He(a.project),Ve(a.project),{project:a.project,sceneId:t.id,beatId:r.id}},Xe=()=>Ke(`AI 正在完善本段`,async()=>{let e=await Ye();await qe(e.project,`故事梗概：${e.project.logline||``}\n本段方向：${te}\n已有段落：${JSON.stringify(e.project.scenes).slice(-1e4)}\n只完善当前段落，保留已确定的人物设定。`,L)}),Ze=()=>Ke(`正在保存设定与本段草稿`,async()=>{if(!p||!G||!K||!k)return;let e=await s.patchProject(p.id,un(p,k,G.id,K.id));He(e.project),Ve(e.project),A(null),E(`人物、服装、风格和本段内容已一起保存，现在可以生成。`)}),Qe=()=>({...le.trim()&&Number.isFinite(Number(le.trim()))?{seed:Number(le.trim())}:{},...Number(de)>1?{variants:Number(de)}:{},...se.trim()?{negative:se.trim()}:{},...Object.keys(_e).length?{params:_e}:{},reference:z}),$e=[`1024x1024`,`832x1472`,`1472x832`],et=[`720P`,`1080P`],tt=[`5`,`10`],nt=(e,t)=>ve(n=>{let r={...n};return t?r[e]=t:delete r[e],r}),{data:rt,mutate:it}=_(`story-recipes`,()=>s.recipes(),{revalidateOnFocus:!1,dedupingInterval:1e4}),at=async(e,t)=>Ke(t,async()=>{if(!p)return;let n=await s.patchProject(p.id,e);He(n.project),E(t)}),ot=e=>at({defaultRecipeId:e||void 0},e?`已设为项目默认配方，新段落会自动套用它的类型与负向`:`已取消项目默认配方`),st=((rt==null?void 0:rt.recipes)||[]).find(e=>e.id===(p==null?void 0:p.defaultRecipeId)),ct=(e,t)=>Ke(t?`正在把「${e.name}」套用到全部段落`:`正在套用配方「${e.name}」`,async()=>{var n;if(!p)return;if([`novel`,`image`,`video`].includes(e.kind)&&ee(e.kind),(n=e.model)!=null&&n.provider&&e.model.provider!==`auto`&&P(pr(e.model)),ce(e.negative||``),ue(e.seed==null?``:String(e.seed)),fe(String(e.variants||1)),ve({...e.params||{}}),ye(jn(e.reference,e.kind)),Ee(``),!t){var r;E(`已套用配方「${e.name}」：${fr[e.kind]||e.kind} / ${((r=e.model)==null?void 0:r.provider)||`auto`}${e.negative?` / 带负向`:``}${e.variants>1?` / ${e.variants} 版`:``}`);return}let i=p.scenes.map(t=>({...t,beats:(t.beats||[]).map(t=>({...t,...[`novel`,`image`,`video`].includes(e.kind)?{kind:e.kind}:{},negative:e.negative||``}))})),a=await s.patchProject(p.id,{scenes:i});He(a.project),E(`配方「${e.name}」已套用到本项目全部 ${i.reduce((e,t)=>{var n;return e+(((n=t.beats)==null?void 0:n.length)||0)},0)} 段（类型与负向）`)}),lt=()=>Ke(`正在生成${fr[L]}，请稍候`,async()=>{if(ze)throw Error(`已选生成模型不可用，请重新选择`);let e=await Ye();try{var t;let n=await s.run(e.project.id,{sceneId:e.sceneId,beatId:e.beatId,kind:L,...Re?{model:Re}:{},...Qe()});He(n.project),me(n.plan||[]);let r=((t=n.runs)==null?void 0:t.length)||1,i=(n.runs||[n.run]).filter(e=>e.status===`running`&&e.taskId),a=(n.runs||[n.run]).filter(e=>e.status===`failed`),o=(n.runs||[n.run]).filter(e=>e.status===`degraded`);i.length?(E(`已排上队（${i.length} 个任务号），正在等上游出片——期间可以继续做别的事，也可以随时点「查一次」。`),ut(e.project.id,e.sceneId,i,n.pollWindowMs||6e5)):a.length?w(a.map(e=>{var t;return(t=e.degradation)==null?void 0:t.join(`；`)}).join(` ／ `)||`生成失败，请更换模型重试`):o.length?E(`${r>1?`${r} 版已返回`:`本段结果已返回`}，但有降级项要看（见下方执行链的「注意」）。`):E(r>1?`${r} 版已返回，都是同参换 seed 的变体，挑一版用。`:`本段结果已返回，请预览核对，再从此处继续。`)}catch(t){let n=await s.getProject(e.project.id).catch(()=>null);throw n&&He(n.project),t}}),ut=async(e,t,n,r)=>{let i=new Set(n.map(e=>e.id)),a=Date.now()+r;for(;i.size&&Date.now()<a;){await new Promise(e=>setTimeout(e,5e3));for(let n of[...i]){let r;try{r=await s.checkRun(e,{sceneId:t,runId:n})}catch{continue}if(r.project&&He(r.project),r.settled){var o;i.delete(n),r.status===`failed`?w(((o=r.run)==null||(o=o.degradation)==null?void 0:o.join(`；`))||`上游返回失败`):E(r.status===`degraded`?`片子到了，但有降级项（见该版本上的说明）。`:`片子到了，已落盘。`)}}}i.size&&E(`等满 ${Math.round(r/6e4)} 分钟还没出片——任务号还在，可以点该版本的「查一次」继续问。`)},dt=e=>Ke(`正在向上游问一次`,async()=>{var t;if(!p||!G)return;let n=await s.checkRun(p.id,{sceneId:G.id,runId:e.id});He(n.project),n.settled?n.status===`failed`?w(((t=n.run)==null||(t=t.degradation)==null?void 0:t.join(`；`))||`上游返回失败`):E(`片子到了，已落盘。`):E(`还在排队（上游状态：${n.upstream||`pending`}）${n.waitedMs?`，已等 ${Math.round(n.waitedMs/6e4)} 分钟`:``}——不是失败，可以过会儿再点。`)}),ft=()=>Ke(`正在检查生成输入`,async()=>{if(ze)throw Error(`已选生成模型不可用，请重新选择`);let e=await Ye(),t=await s.previewRun(e.project.id,{sceneId:e.sceneId,beatId:e.beatId,kind:L,model:Re||{provider:`auto`,id:`auto`},...Qe()});Ee(t.context.prompt),me(t.plan||[]),ge(t.timeline||null),E(`以下是「实际将执行」的完整链路与提示词；尚未调用生成模型。`)}),pt=e=>Ke(`正在照这一版重跑（同模型 · 同 seed）`,async()=>{var t,n,r;if(!p||!G||!K)return;let i=await s.run(p.id,{sceneId:G.id,beatId:K.id,kind:e.kind,...(t=e.model)!=null&&t.id?{model:e.model}:{},...Number.isFinite(e.seed)?{seed:Number(e.seed)}:{},...e.negative?{negative:e.negative}:{},...e.params&&Object.keys(e.params).length?{params:e.params}:{}});He(i.project),me(i.plan||[]),((n=i.run)==null?void 0:n.status)===`failed`?w(((r=i.run.degradation)==null?void 0:r.join(`；`))||`重跑失败`):E(`已照第 ${G.outputs.filter(e=>e.beatId===K.id).length} 版重跑（seed ${e.seed??`未记录`}）。`)}),mt=()=>Ke(`AI 正在构思下一段`,async()=>{let e=await Ye(),t=e.project.scenes.find(t=>t.id===e.sceneId),n=t.beats.find(t=>t.id===e.beatId),r={id:`beat-${Date.now()}`,kind:L,prompt:`承接上一段的结尾，推进下一件具体事件，保持人物与设定一致，不重复开场。`,references:n.references||[],inheritFromBeatId:n.id,...Nn(st)},i=await s.patchProject(e.project.id,{scenes:e.project.scenes.map(e=>e.id===t.id?{...e,beats:[...e.beats,r]}:e)});He(i.project),b(r.id),await qe(i.project,`为下一段构思具体情节：${r.prompt}\n之前的段落和实际产出：${JSON.stringify(t).slice(-1e4)}`,L)}),[ht,gt]=(0,U.useState)(``);(0,U.useEffect)(()=>{h.get().then(e=>gt((e==null?void 0:e.colorCardId)||``)).catch(()=>{})},[]);let _t=(p==null?void 0:p.colorCardId)||ht||``,vt=e=>Ke(`正在保存配色`,async()=>{var t,n;let r=await s.patchProject(p.id,{colorCardId:e});He(r.project);let i=(t=oe(e))==null?void 0:t.name;E(e?`配色已保存：这一部戏的画面提示词会按「${i}」写「色调」`:ht?`已改为跟随全局配色（${((n=oe(ht))==null?void 0:n.name)||ht}）`:`已取消配色卡，画面色调回到画风默认`)}),yt=()=>Ke(`正在保存设定`,async()=>{if(p){let e=await s.patchProject(p.id,{bible:pn(p.bible,D)});He(e.project),Ve(e.project),E(`设定已保存`)}}),bt=(e,t)=>Ke(`正在生成「${e.name||e.id}」${t?`的「${t}」形象`:`的定妆照`}`,async()=>{var n;if(!p)return;let r=await s.portrait(p.id,{characterId:e.id,...t?{lookName:t}:{}});He(r.project),Ve(r.project),r.image?E(`「${((n=r.character)==null?void 0:n.name)||e.name||e.id}」的定妆照已保存；后续画面与视频会带上它作为参考图。`):w(r.error||`定妆照生成失败，请换一个图像模型再试`)}),xt=(e,t)=>Ke(`正在生成「${t.name||t.id}」的参考图`,async()=>{var n;if(!p)return;let r=await s.assetRef(p.id,{assetType:e,assetId:t.id});He(r.project),Ve(r.project);let i=e===`location`?`场景参考图`:`道具参考图`;r.image?E(`「${((n=r.asset)==null?void 0:n.name)||t.name||t.id}」的${i}已保存；这一段的提示词里出现它的名字时就会带上它。`):w(r.error||`${i}生成失败，请换一个图像模型再试`)}),St=async(e=p==null?void 0:p.id,t=L)=>{if(!e){Ie(null);return}try{Ie(await s.lint(e,{kind:t}))}catch{Ie(null)}};(0,U.useEffect)(()=>{St(p==null?void 0:p.id,L)},[p==null?void 0:p.id,L]);let Ct=()=>Ke(`AI 正在排 ${je} 段分镜`,async()=>{if(!p)throw Error(`请先开始一个故事`);let e=await s.storyboard(p.id,{idea:ke.trim(),count:Number(je)||6});He(e.project),Ve(e.project),Ae(``);let t=e.project.scenes.flatMap(e=>e.beats).slice(-1)[0];t&&b(t.id);let n=Array.isArray(e.characterNames)?e.characterNames.filter(Boolean):[];E(`已追加 ${e.beatCount} 段分镜（${e.sceneCount} 场），继承链已自动串好，可以逐段生成。${n.length?`同时登记了 ${n.length} 个角色：${n.slice(0,4).join(`、`)}${n.length>4?` 等`:``}——现在可以给他们生成定妆照锁定长相。`:``}`),await St(e.project.id)}),wt=()=>Ke(`正在合成成片（按分镜顺序拼接）`,async()=>{var e,t;if(!p)throw Error(`请先开始一个故事`);let n=await s.film(p.id);n.project&&He(n.project),Pe(((e=n.film)==null?void 0:e.url)||n.url),E(`成片已生成：${n.clipCount} 段拼接完成${n.method===`copy`?`（只有一段，直接落盘）`:``}，已归档到工作空间并记入项目，共 ${(((t=n.project)==null?void 0:t.films)||p.films||[]).length} 版。`)}),Tt=(e,t)=>Ke(`正在删除这一版`,async()=>{if(!(!p||!G))try{let n=await s.deleteRun(p.id,{sceneId:G.id,runId:e.id,...t.keepFiles?{keepFiles:!0}:{}});He(n.project);let r=n.files.filter(e=>!e.deleted&&e.reason&&!/你选了/.test(e.reason));E(`已删除这一版（该段还剩 ${n.remaining} 版）。${n.fileDeleted?`文件也删了 ${n.fileDeleted} 个。`:``}${r.length?`保留文件：${r.map(e=>e.reason).join(`；`)}`:``}${t.keepFiles?`文件按你的选择留着。`:``}`)}catch(e){throw w(`${(e==null?void 0:e.message)||`删除失败`}`),e}}),Et=e=>Ke(`正在把这一版下载到本地`,async()=>{if(!p||!G)return;let t=await s.localizeRun(p.id,{sceneId:G.id,runId:e.id});He(t.project),t.failed?w(`有 ${t.failed} 个产物还是没能下载到本地：${t.results.filter(e=>!e.ok).map(e=>e.reason).join(`；`)}`):E(`这一版的 ${t.localized} 个产物已下载到本地，地址已换成工作区里的文件——外站链接失效也不影响了。`)}),Dt=()=>Ke(`正在把外站的产物拉到本地`,async()=>{if(!p)return;let e=await s.localize(p.id,{scope:`all`});He(e.project),Ve(e.project);let t=(e.items||[]).filter(e=>!e.ok);e.localized===0&&!t.length?E(`没有需要下载的：项目里的产物都已经在本地了。`):t.length?w(`拉到本地：成功 ${e.localized} 个，失败 ${t.length} 个 —— ${t.map(e=>`${e.label||e.assetId||e.runId}：${e.reason}`).join(`；`)}`):E(`已把 ${e.localized} 个外站产物下载到本地并写回项目——外站链接失效也不影响了。（挂载素材不重复落盘：它引用的是别的工作台的产物。）`)}),Ot=(G==null?void 0:G.outputs.filter(e=>e.beatId===(K==null?void 0:K.id)))||[],kt=e=>Ke(e.id===(K==null?void 0:K.chosenRunId)?`正在取消采用`:`正在采用这一版`,async()=>{if(!p||!G||!K)return;let t=e.id===K.chosenRunId,n=p.scenes.map(n=>n.id===G.id?{...n,beats:n.beats.map(n=>{if(n.id!==K.id)return n;let r={...n};return t?delete r.chosenRunId:r.chosenRunId=e.id,r})}:n),r=await s.patchProject(p.id,{scenes:n});He(r.project),E(t?`已取消采用：合成成片时按最新的可用版本推荐。`:`已采用这一版${e.seed==null?``:`（seed ${e.seed}）`}：合成成片时默认用它，不用每段再挑一次。`)}),At=async()=>{if(p)try{let e=await s.getProject(p.id);He(e.project)}catch{}},jt=e=>{let t=((p==null?void 0:p.scenes)||[]).flatMap(e=>e.outputs||[]),n=((p==null?void 0:p.bible.characters)||[]).find(e=>!(e.refImage||e.ref||e.portrait)),r=(p==null?void 0:p.bible.locations)||[],i=(p==null?void 0:p.bible.props)||[],a=[...r,...i].find(e=>!(e.refImage||e.ref||e.anchor)),o={edit_outline:()=>{E(`在右栏「人物与设定」里补梗概与人物，保存后这条状态会跟着变。`)},generate_storyboard:()=>Ct(),next_beat:()=>mt(),generate_portrait:()=>n?bt(n):E(`所有角色都有定妆照了`),generate_asset_ref:()=>a?xt(r.includes(a)?`location`:`prop`,a):E(`场景与道具的参考图都齐了`),generate_shot:()=>lt(),retry_failed:()=>{let e=t.find(e=>e.status===`failed`);return e?pt(e):E(`没有失败的段落`)},check_running:()=>{let e=t.find(e=>e.status===`running`);return e?dt(e):E(`没有进行中的任务`)},localize_external:()=>Dt(),compose_film:()=>wt()}[e];if(!o){E(`这个动作还没接上：${e}`);return}Promise.resolve(o()).then(At).catch(()=>{})},Mt=Ot.some(e=>{var t;return(t=e.outputAssets)==null?void 0:t.length}),Nt=(p==null?void 0:p.films)||[],Pt=Nt.length?Nt[Nt.length-1]:null,Ft=(Pt==null?void 0:Pt.url)||Ne,It=((p==null?void 0:p.bible.characters)||[]).filter(e=>e.refImage||e.ref).length,Lt=p?[...[`characters`,`locations`,`props`,`wardrobe`].flatMap(e=>p.bible[e]||[]).map(e=>e.refImage),...(p.scenes||[]).flatMap(e=>(e.outputs||[]).flatMap(e=>(e.outputAssets||[]).map(e=>e.url)))].filter(e=>/^https?:/i.test(String(e||``))).length:0;return(0,W.jsxs)(`div`,{className:`story-workbench story-workbench-embedded`,children:[(0,W.jsx)(Xn,{projects:d,currentId:p==null?void 0:p.id,busy:!!x,onOpen:Ue,onNew:()=>Ue(null),onRefresh:()=>void Ge(),onDone:e=>{f(t=>t.filter(t=>t.id!==e)),(p==null?void 0:p.id)===e&&Ue(null)},onNotice:E,onError:w}),(0,W.jsxs)(`div`,{"aria-live":`polite`,children:[x&&!g&&(0,W.jsxs)(`p`,{role:`status`,className:`story-notice`,children:[x,`…`]}),T&&(0,W.jsx)(`p`,{role:`status`,className:`story-notice`,children:T})]}),C&&(0,W.jsx)(`p`,{role:`alert`,className:`story-notice story-error`,children:C}),Be&&(0,W.jsx)(`p`,{role:`alert`,className:`story-notice story-error`,children:`已选构思模型不可用，请重新选择；不会自动换用其他模型。`}),g?(0,W.jsx)(Zn,{}):p?(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(ur,{flow:p.flow,busy:!!x,onAction:jt}),(0,W.jsxs)(`div`,{className:`story-layout`,children:[(0,W.jsxs)(`details`,{open:De,onToggle:e=>Oe(e.currentTarget.open),className:`story-timeline`,children:[(0,W.jsxs)(`summary`,{children:[`分镜时间线 · `,p.scenes.reduce((e,t)=>e+t.beats.length,0),` 段`]}),(0,W.jsx)(`ol`,{children:p.scenes.flatMap(e=>(e.beats.length?e.beats:[dr]).map(t=>({s:e,b:t}))).map(({s:e,b:t},n)=>{var r,i,a,o,s;let c=(r=e.outputs)==null?void 0:r.filter(e=>e.beatId===t.id).slice(-1)[0];return(0,W.jsx)(`li`,{children:(0,W.jsxs)(`button`,{disabled:!!x,"aria-current":(K==null?void 0:K.id)===t.id?`step`:void 0,onClick:()=>b(t.id),title:t.prompt||t.dialogue||``,children:[(0,W.jsxs)(`span`,{children:[`第 `,n+1,` 段 · `,fr[t.kind],t.dialogue?` · 有台词`:``,(i=t.inputs)!=null&&i.length?` · 素材 ${t.inputs.length}`:``]}),(0,W.jsx)(`strong`,{children:((a=t.prompt)==null?void 0:a.slice(0,14))||((o=t.dialogue)==null||(o=o.split(`
`)[0])==null?void 0:o.slice(0,14))||`等待开场`}),(0,W.jsxs)(`span`,{children:[(c==null?void 0:c.status)===`failed`?`生成失败`:c!=null&&(s=c.outputAssets)!=null&&s.length?`已有成品`:(c==null?void 0:c.status)===`running`?`正在生成`:`待生成`,t.inheritFromBeatId?` · 承接前文`:``]})]})},t.id)})})]}),(0,W.jsxs)(`main`,{className:`story-main`,children:[(0,W.jsxs)(`div`,{className:`story-steps`,children:[(0,W.jsx)(`span`,{className:`is-ready`,children:`1 想法已建立`}),(0,W.jsx)(`span`,{className:(r=p.bible.characters)!=null&&r.length?`is-ready`:``,children:`2 确定人物与设定`}),(0,W.jsx)(`span`,{className:Mt?`is-ready`:``,children:`3 生成并预览`})]}),(0,W.jsxs)(`section`,{className:`story-studio`,"aria-label":`制作台`,children:[(0,W.jsxs)(`div`,{className:`story-studio-row`,children:[(0,W.jsxs)(`label`,{className:`story-studio-count`,children:[`段数`,(0,W.jsx)(i,{"aria-label":`分镜段数`,value:je,disabled:!!x,onChange:e=>Me(e.target.value),children:[`4`,`6`,`8`,`10`,`12`].map(e=>(0,W.jsx)(`option`,{value:e,children:e},e))})]}),(0,W.jsx)(`input`,{className:`story-studio-idea`,"aria-label":`分镜想法`,placeholder:`想讲什么（可留空，按梗概排）`,value:ke,disabled:!!x,onChange:e=>Ae(e.target.value)}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!!x,onClick:Ct,children:`一键分镜`}),(0,W.jsx)(`button`,{className:`btn-primary`,disabled:!!x,onClick:wt,children:`合成成片`}),Ft&&(0,W.jsxs)(`a`,{className:`story-studio-link`,href:l(Ft),target:`_blank`,rel:`noreferrer`,children:[`打开成片`,Nt.length>1?`（第 ${Nt.length} 版）`:``]})]}),Fe&&(0,W.jsxs)(`div`,{className:`story-lint story-lint-${Fe.summary.level}`,children:[(0,W.jsxs)(`span`,{className:`story-lint-head`,children:[`连续性体检 · 角色 `,Fe.summary.characters,`（定妆照 `,Fe.summary.portraits,`）· `,Fe.summary.scenes,` 场 `,Fe.summary.beats,` 段`]}),Fe.issues.length===0?(0,W.jsx)(`span`,{className:`story-lint-ok`,children:`条件齐备，可以开始生成。`}):(0,W.jsxs)(W.Fragment,{children:[(0,W.jsx)(`ul`,{children:Fe.issues.slice(0,2).map(e=>(0,W.jsx)(`li`,{className:`story-lint-item story-lint-item-${e.level}`,children:e.message},`${e.code}-${e.message}`))}),Fe.issues.length>2&&(0,W.jsxs)(`details`,{className:`story-lint-more`,children:[(0,W.jsxs)(`summary`,{children:[`还有 `,Fe.issues.length-2,` 条`]}),(0,W.jsx)(`ul`,{children:Fe.issues.slice(2,12).map(e=>(0,W.jsx)(`li`,{className:`story-lint-item story-lint-item-${e.level}`,children:e.message},`${e.code}-${e.message}`))})]})]})]})]}),(0,W.jsxs)(`div`,{className:`story-editor-layout`,children:[(0,W.jsxs)(`section`,{className:`story-editor`,children:[(0,W.jsxs)(`div`,{className:`story-section-head`,children:[(0,W.jsx)(`h2`,{children:(G==null?void 0:G.title)||`故事开场`}),(0,W.jsx)(`span`,{children:K!=null&&K.inheritFromBeatId?`承接前文`:`故事起点`})]}),(0,W.jsxs)(`div`,{className:`story-form-row`,children:[(0,W.jsxs)(`label`,{children:[`输出类型`,(0,W.jsxs)(i,{"aria-label":`选择输出类型`,disabled:!!x,value:L,onChange:e=>We(e.target.value),children:[(0,W.jsx)(`option`,{value:`novel`,children:`小说段落`}),(0,W.jsx)(`option`,{value:`image`,children:`故事画面`}),(0,W.jsx)(`option`,{value:`video`,children:`视频片段`})]})]}),(0,W.jsxs)(`label`,{children:[`生成模型`,(0,W.jsxs)(i,{"aria-label":`选择模型`,disabled:!!x,value:N,onChange:e=>P(e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:`自动选择模型`}),ze&&(0,W.jsx)(`option`,{value:N,disabled:!0,children:`已选模型不可用`}),Le.map(e=>(0,W.jsxs)(`option`,{value:pr(e),children:[e.name||e.id,`（`,e.provider,`）`]},pr(e)))]})]})]}),ze&&(0,W.jsx)(`p`,{role:`alert`,className:`story-notice story-error`,children:`已选生成模型不可用，请重新选择；不会自动换用其他模型。`}),(0,W.jsxs)(`label`,{children:[`本段内容`,(0,W.jsx)(`textarea`,{"aria-label":`本段内容`,disabled:!!x,value:te,onChange:e=>{ne(e.target.value),Ee(``)},rows:6,placeholder:`写下本段想发生的事，或让 AI 帮你完善`})]}),(0,W.jsxs)(`label`,{children:[`本段台词 · 对白`,(0,W.jsx)(`textarea`,{"aria-label":`本段台词`,disabled:!!x,value:R,onChange:e=>{re(e.target.value),Ee(``)},rows:4,placeholder:`一行一句，写成「角色名：台词」。这是故事的骨头——人物说了什么，比镜头怎么推更重要。`})]}),(0,W.jsxs)(`div`,{className:`story-form-row`,children:[(0,W.jsxs)(`label`,{children:[`构思模型`,(0,W.jsxs)(i,{value:F,disabled:!!x,onChange:e=>I(e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:`自动选择文本模型`}),Be&&(0,W.jsx)(`option`,{value:F,disabled:!0,children:`已选模型不可用`}),j.filter(e=>hr(e,`novel`)).map(e=>(0,W.jsxs)(`option`,{value:pr(e),children:[e.name||e.id,`（`,e.provider,`）`]},pr(e)))]})]}),(0,W.jsx)(`div`,{className:`story-actions`,children:(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!!x||Be,onClick:Xe,children:`让 AI 完善本段`})})]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsxs)(`button`,{className:`btn-primary`,disabled:!!x||ze||!te.trim(),onClick:lt,children:[`生成当前`,fr[L]]}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!!x||ze||!te.trim(),onClick:ft,children:`检查生成输入`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!!x||Be||!Mt,onClick:mt,children:`从此处继续 · AI 构思下一段`})]}),!Mt&&(0,W.jsx)(`p`,{className:`story-hint`,children:`先生成本段成品，再继续下一段。结果不满意时可以修改内容重新生成，旧版本会保留。`}),k&&(0,W.jsxs)(`div`,{className:`story-draft`,children:[(0,W.jsx)(`h3`,{children:`AI 草稿 · 确认后一起保存`}),(0,W.jsx)(`p`,{children:(o=k.scene)==null?void 0:o.summary}),(0,W.jsx)(`p`,{children:(c=k.beat)==null?void 0:c.prompt}),(0,W.jsxs)(`p`,{className:`story-hint`,children:[`人物：`,((u=k.characters)==null?void 0:u.map(e=>[e.name,e.appearance].filter(Boolean).join(` · `)).join(`；`))||`沿用既有设定`]}),(0,W.jsxs)(`div`,{className:`story-actions`,children:[(0,W.jsx)(`button`,{className:`btn-primary`,disabled:!!x,onClick:Ze,children:`采用并保存设定`}),(0,W.jsx)(`button`,{className:`btn-ghost`,disabled:!!x,onClick:()=>A(null),children:`暂不采用`})]})]}),(0,W.jsxs)(`details`,{className:`story-fold`,children:[(0,W.jsxs)(`summary`,{children:[`场景 · 动作`,(0,W.jsx)(`span`,{children:`内外景 / 地点 / 时间 / 转场`})]}),(0,W.jsxs)(`div`,{className:`story-form-row`,children:[(0,W.jsxs)(`label`,{children:[`本段动作 · 剧本动作行`,(0,W.jsx)(`input`,{"aria-label":`本段动作`,disabled:!!x,value:be,onChange:e=>{xe(e.target.value),Ee(``)},placeholder:`留空则导出时用「本段内容」（画面描述）兜底`})]}),(0,W.jsxs)(`label`,{children:[`转场`,(0,W.jsx)(`input`,{"aria-label":`转场`,disabled:!!x,value:V,onChange:e=>H(e.target.value),placeholder:`例如 切至 / CUT TO:`})]})]}),(0,W.jsxs)(`div`,{className:`story-form-row`,children:[(0,W.jsxs)(`label`,{children:[`内外景`,(0,W.jsxs)(i,{"aria-label":`内外景`,disabled:!!x,value:Ce.interior,onChange:e=>we({...Ce,interior:e.target.value}),children:[(0,W.jsx)(`option`,{value:`interior`,children:`内景`}),(0,W.jsx)(`option`,{value:`exterior`,children:`外景`}),(0,W.jsx)(`option`,{value:`mixed`,children:`内外景`})]})]}),(0,W.jsxs)(`label`,{children:[`地点`,(0,W.jsx)(`input`,{"aria-label":`场景地点`,disabled:!!x,value:Ce.location,onChange:e=>we({...Ce,location:e.target.value}),placeholder:`留空用场景名`})]}),(0,W.jsxs)(`label`,{children:[`时间`,(0,W.jsx)(`input`,{"aria-label":`场景时间`,disabled:!!x,value:Ce.timeOfDay,onChange:e=>we({...Ce,timeOfDay:e.target.value}),placeholder:`例如 夜 / 清晨`})]})]})]}),(0,W.jsxs)(`details`,{className:`story-fold`,children:[(0,W.jsxs)(`summary`,{children:[`生成参数 · 素材`,(0,W.jsx)(`span`,{children:`参考图 / 负向提示 / seed / 尺寸`})]}),(0,W.jsx)(kn,{materials:ie,busy:!!x,onChange:e=>{ae(e),Ee(``)}}),(0,W.jsxs)(`label`,{children:[`本段负向提示词 · 不要出现什么`,(0,W.jsx)(`textarea`,{"aria-label":`本段负向提示词`,disabled:!!x,value:se,onChange:e=>{ce(e.target.value),Ee(``)},rows:2,placeholder:`一行一条，例如：多余的手指、文字水印、现代服装`})]}),(0,W.jsxs)(`div`,{className:`story-form-row`,children:[(0,W.jsxs)(`label`,{children:[`seed（留空=每版现掷并记下来）`,(0,W.jsx)(`input`,{"aria-label":`seed`,disabled:!!x,value:le,onChange:e=>ue(e.target.value.replace(/[^0-9]/g,``)),placeholder:`填数字即锁定，可复现`})]}),(0,W.jsxs)(`label`,{children:[`一次出几版`,(0,W.jsx)(i,{"aria-label":`变体数量`,value:de,disabled:!!x,onChange:e=>fe(e.target.value),children:[`1`,`2`,`3`,`4`].map(e=>(0,W.jsxs)(`option`,{value:e,children:[e,` 版`]},e))})]}),L===`image`&&(0,W.jsxs)(`label`,{children:[`尺寸`,(0,W.jsxs)(i,{"aria-label":`尺寸`,disabled:!!x,value:_e.size||``,onChange:e=>nt(`size`,e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:`默认`}),$e.map(e=>(0,W.jsx)(`option`,{value:e,children:e},e))]})]}),L===`video`&&(0,W.jsxs)(`label`,{children:[`尺寸`,(0,W.jsxs)(i,{"aria-label":`尺寸`,disabled:!!x,value:_e.size||``,onChange:e=>nt(`size`,e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:`默认`}),et.map(e=>(0,W.jsx)(`option`,{value:e,children:e},e))]})]}),L===`video`&&(0,W.jsxs)(`label`,{children:[`时长`,(0,W.jsxs)(i,{"aria-label":`时长`,disabled:!!x,value:_e.seconds||``,onChange:e=>nt(`seconds`,e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:`默认`}),tt.map(e=>(0,W.jsxs)(`option`,{value:e,children:[e,` 秒`]},e))]})]})]}),L!==`novel`&&(0,W.jsxs)(`div`,{className:`story-form-row`,children:[(0,W.jsxs)(`label`,{children:[`参考图张数`,(0,W.jsx)(i,{"aria-label":`参考图张数`,disabled:!!x,value:String(z.images),onChange:e=>ye({...z,images:Number(e.target.value)}),children:[`0`,`1`,`2`,`3`,`4`].map(e=>(0,W.jsx)(`option`,{value:e,children:e===`0`?`不用`:`${e} 张`},e))})]}),(0,W.jsxs)(`label`,{children:[`谁优先`,(0,W.jsxs)(i,{"aria-label":`参考图优先`,disabled:!!x||z.images===0,value:z.prefer,onChange:e=>ye({...z,prefer:e.target.value}),children:[(0,W.jsx)(`option`,{value:`material`,children:`挂载素材优先`}),(0,W.jsx)(`option`,{value:`portrait`,children:`定妆照优先`})]})]}),(0,W.jsxs)(`span`,{className:`story-hint`,children:[`当前：`,Mn(L,z)]})]})]}),(0,W.jsxs)(`details`,{className:`story-fold`,children:[(0,W.jsxs)(`summary`,{children:[`剧本 · 分集 · 配方`,(0,W.jsx)(`span`,{children:`导出剧本 / 分集结构 / 生成配方`})]}),(0,W.jsx)(Fn,{current:{kind:L,model:Re||{provider:`auto`,id:`auto`},params:_e,negative:se.trim(),reference:z,seed:le.trim()?Number(le.trim()):null,variants:Number(de)||1},busy:!!x,onApply:e=>ct(e,!1),onApplyToProject:e=>ct(e,!0),defaultRecipeId:(p==null?void 0:p.defaultRecipeId)||``,onSetDefault:ot,onChanged:()=>void it(),onPatchProject:()=>void Ge()}),(0,W.jsx)(In,{project:p,busy:!!x,onPatchProject:()=>void Ge()}),(0,W.jsx)(Rn,{project:p,busy:!!x,onDone:He,onPickScene:b})]}),(0,W.jsxs)(`details`,{className:`story-fold`,children:[(0,W.jsxs)(`summary`,{children:[`构思 · 方法 · 台词`,(0,W.jsx)(`span`,{children:`深度构思 / 创作方法 / 台词专科`})]}),(0,W.jsx)(Un,{project:p,busy:!!x,onDone:He}),(0,W.jsx)(Qn,{project:p,busy:!!x,onDone:He,onNotice:E,onError:w}),(0,W.jsx)(er,{project:p,sceneId:G==null?void 0:G.id,busy:!!x,onDone:He,onNotice:E,onError:w})]}),(0,W.jsxs)(`details`,{className:`story-fold`,children:[(0,W.jsxs)(`summary`,{children:[`成片 · 改编 · 批量`,(0,W.jsx)(`span`,{children:`合成成片 / 小说改编 / 批量生成`})]}),(0,W.jsx)(Yn,{project:p,busy:!!x,onDone:He,onNotice:E,onError:w}),(0,W.jsx)(Bn,{project:p,busy:!!x,onDone:He}),(0,W.jsx)(or,{project:p,selectedSceneId:G==null?void 0:G.id,busy:!!x,onDone:He})]}),(0,W.jsxs)(`details`,{className:`story-fold`,children:[(0,W.jsxs)(`summary`,{children:[`排练场`,(0,W.jsx)(`span`,{children:`让角色自己演一遍，看台词顺不顺`})]}),G&&K&&(0,W.jsx)(Ln,{project:p,sceneId:G.id,beatId:K.id,characters:p.bible.characters||[],turns:K.playground||[],busy:!!x,onDone:He})]}),(0,W.jsx)(`div`,{className:`story-form-row story-fold-tip`,children:(0,W.jsxs)(`span`,{className:`story-hint`,children:[L===`novel`?`续写会带上已保存的设定和继承段落的实际正文。`:`已生成的定妆照会作为真实参考图注入（画面走图生图、视频走 reference），用来锁住人物外貌；还没有定妆照的角色只能靠文字描述。当前 ${It}/${(p.bible.characters||[]).length} 个角色有定妆照。`,L===`video`?` 每次生成一个视频片段，攒够成功的片段后用左侧「合成成片」拼成长片。`:``]})}),L!==`novel`&&(0,W.jsx)(W.Fragment,{children:(0,W.jsxs)(`details`,{className:`story-fold`,children:[(0,W.jsxs)(`summary`,{children:[`镜头规格`,(0,W.jsx)(`span`,{children:`景别 / 机位 / 运镜 / 光线 / 落幅（画面与视频用）`})]}),(0,W.jsxs)(`div`,{className:`story-form-row story-shot-spec`,children:[(0,W.jsxs)(`label`,{children:[`景别`,(0,W.jsxs)(i,{"aria-label":`景别`,disabled:!!x,value:B.size,onChange:e=>{Se({...B,size:e.target.value}),Ee(``)},children:[(0,W.jsx)(`option`,{value:``,children:`不指定`}),[`大远景`,`远景`,`全景`,`中全景`,`中景`,`中近景`,`近景`,`特写`,`大特写`].map(e=>(0,W.jsx)(`option`,{value:e,children:e},e))]})]}),(0,W.jsxs)(`label`,{children:[`机位`,(0,W.jsxs)(i,{"aria-label":`机位`,disabled:!!x,value:B.angle,onChange:e=>{Se({...B,angle:e.target.value}),Ee(``)},children:[(0,W.jsx)(`option`,{value:``,children:`不指定`}),[`平视`,`俯拍`,`仰拍`,`斜角`,`过肩`,`主观`].map(e=>(0,W.jsx)(`option`,{value:e,children:e},e))]})]}),(0,W.jsxs)(`label`,{children:[`运镜`,(0,W.jsxs)(i,{"aria-label":`运镜`,disabled:!!x,value:B.move,onChange:e=>{Se({...B,move:e.target.value}),Ee(``)},children:[(0,W.jsx)(`option`,{value:``,children:`不指定`}),[`固定`,`缓缓推近`,`拉远`,`横移`,`跟拍`,`摇镜`,`升降`,`环绕`,`手持`].map(e=>(0,W.jsx)(`option`,{value:e,children:e},e))]})]}),(0,W.jsxs)(`label`,{children:[`光线`,(0,W.jsx)(`input`,{"aria-label":`光线`,disabled:!!x,value:B.light,onChange:e=>{Se({...B,light:e.target.value}),Ee(``)},placeholder:`例如 窗外折射的柔和自然光`})]}),(0,W.jsxs)(`label`,{children:[`色调`,(0,W.jsx)(`input`,{"aria-label":`色调`,disabled:!!x,value:B.tone,onChange:e=>{Se({...B,tone:e.target.value}),Ee(``)},placeholder:`留空就是整片配色；写了就是这一镜破格`})]})]}),_t&&(0,W.jsx)(vn,{colorCardId:_t,toneOverride:B.tone,note:`镜头规格里的「色调」留空时，这一镜就按整片配色走`}),(0,W.jsxs)(`div`,{className:`story-form-row story-shot-spec`,children:[(0,W.jsxs)(`label`,{children:[`落幅`,(0,W.jsx)(`textarea`,{"aria-label":`落幅`,disabled:!!x,rows:2,value:B.ending,onChange:e=>{Se({...B,ending:e.target.value}),Ee(``)},placeholder:`这一镜最后定格在哪，例如 落幅定格在她落寞无助的侧脸（不写，剪起来就是跳的）`})]}),(0,W.jsxs)(`label`,{children:[`承接`,(0,W.jsx)(`textarea`,{"aria-label":`承接`,disabled:!!x,rows:2,value:B.carry,onChange:e=>{Se({...B,carry:e.target.value}),Ee(``)},placeholder:`从上一镜的哪个落点接起，例如 承接上一镜她关上冰柜门的落点`})]})]}),(0,W.jsx)(`p`,{className:`story-hint`,children:`镜头规格会编译成提示词最前面那几句（景别+机位 → 光线/色调/质感 → 画面 → 运镜 → 落幅 → 承接）。留空不编造；点「检查生成输入」能看到编译后的全文。`})]})}),Te&&(0,W.jsxs)(`details`,{open:!0,children:[(0,W.jsx)(`summary`,{children:`本次生成输入`}),_t&&(0,W.jsx)(vn,{colorCardId:_t,global:!p.colorCardId}),pe.length>0&&(0,W.jsxs)(`div`,{className:`story-plan`,children:[(0,W.jsx)(`p`,{className:`story-hint`,children:`这条链路就是接下来真正会执行的东西（预览与实跑共用同一份计算，不是另算一遍给你看的）。`}),(0,W.jsx)(`dl`,{children:pe.map(e=>(0,W.jsxs)(`div`,{className:`story-plan-row`,children:[(0,W.jsx)(`dt`,{children:e.label}),(0,W.jsx)(`dd`,{children:e.detail})]},e.label))})]}),(0,W.jsxs)(`details`,{children:[(0,W.jsx)(`summary`,{children:`编译后的提示词全文`}),(0,W.jsx)(`div`,{className:`story-prose`,children:Te})]}),he&&he.lines.length>0&&(0,W.jsxs)(`div`,{className:`story-line-timeline`,children:[(0,W.jsxs)(`p`,{className:`story-hint`,children:[`台词时间轴 · 共 `,he.total,`s（`,he.lines.length,` 句，按 `,he.rate,` 字/秒估） —— 秒数是估计，锚点才是真的：改一句，只有它和它之后会移动，前面的不动。`]}),(0,W.jsx)(`ol`,{children:he.lines.map(e=>(0,W.jsxs)(`li`,{children:[(0,W.jsxs)(`code`,{children:[e.start.toFixed(1),`–`,e.end.toFixed(1),`s`]}),(0,W.jsx)(`b`,{children:e.speaker}),(0,W.jsx)(`span`,{children:e.text}),(0,W.jsx)(`i`,{title:`稳定身份：同一句改标点也不变，删别句也不影响它`,children:e.id})]},e.id))})]})]})]}),G&&K&&(0,W.jsx)(Cn,{scene:G,beat:K,busy:!!x,onRerun:pt,onCheck:dt,onDelete:Tt,onLocalize:Et,onAdopt:kt,canAdopt:L===`video`})]}),(0,W.jsx)(_n,{values:D,busy:!!x,characters:p.bible.characters||[],locations:p.bible.locations||[],props:p.bible.props||[],externalAssets:Lt,onPortrait:bt,onAssetRef:xt,onLocalizeAll:Dt,colorCardId:p.colorCardId,globalColorCardId:ht,onColorCard:vt,onChange:O,onSave:yt}),(0,W.jsx)(En,{project:p,onPick:b})]})]})]}):(0,W.jsx)(mn,{busy:!!x,onStart:Je,children:(0,W.jsxs)(`label`,{className:`story-model-select`,children:[`构思模型`,(0,W.jsxs)(i,{value:F,disabled:!!x,onChange:e=>I(e.target.value),children:[(0,W.jsx)(`option`,{value:``,children:`自动选择文本模型`}),Be&&(0,W.jsx)(`option`,{value:F,disabled:!0,children:`已选模型不可用`}),j.filter(e=>hr(e,`novel`)).map(e=>(0,W.jsxs)(`option`,{value:pr(e),children:[e.name||e.id,`（`,e.provider,`）`]},pr(e)))]})]})})]})}var _r,vr,yr,br,xr,Sr,Cr,wr,Tr,Er={LEFT:0,MIDDLE:1,RIGHT:2,ROTATE:0,DOLLY:1,PAN:2},Dr={ROTATE:0,PAN:1,DOLLY_PAN:2,DOLLY_ROTATE:3},Or=1e3,kr=1001,Ar=1002,jr=1003,Mr=1004,Nr=1005,Pr=1006,Fr=1007,Ir=1008,Lr=1009,Rr=1010,zr=1011,Br=1012,Vr=1013,Hr=1014,Ur=1015,Wr=1016,Gr=1017,Kr=1018,qr=1020,Jr=35902,Yr=35899,Xr=1021,Zr=1022,Qr=1023,$r=1026,ei=1027,ti=1028,ni=1029,ri=1030,ii=1031,ai=1033,oi=33776,si=33777,ci=33778,li=33779,ui=35840,di=35841,fi=35842,pi=35843,mi=36196,hi=37492,gi=37496,_i=37488,vi=37489,yi=37490,bi=37491,xi=37808,Si=37809,Ci=37810,wi=37811,Ti=37812,Ei=37813,Di=37814,Oi=37815,ki=37816,Ai=37817,ji=37818,Mi=37819,Ni=37820,Pi=37821,Fi=36492,Ii=36494,Li=36495,Ri=36283,zi=36284,Bi=36285,Vi=36286,Hi=2300,Ui=2301,Wi=2302,Gi=2303,Ki=2400,qi=2401,Ji=2402,Yi=3200,Xi=`srgb`,Zi=`srgb-linear`,Qi=`linear`,$i=`srgb`,ea=7680,ta=35044,na=2e3;function ra(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function ia(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function aa(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function oa(){let e=aa(`canvas`);return e.style.display=`block`,e}var sa={};function ca(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function la(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function q(...e){e=la(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function J(...e){e=la(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function ua(...e){let t=e.join(` `);t in sa||(sa[t]=!0,q(...e))}function da(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var fa={0:1,2:6,4:7,3:5,1:0,6:2,7:4,5:3},pa=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},ma=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),ha=1234567,ga=Math.PI/180,_a=180/Math.PI;function va(){let e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0,r=Math.random()*4294967295|0;return(ma[e&255]+ma[e>>8&255]+ma[e>>16&255]+ma[e>>24&255]+`-`+ma[t&255]+ma[t>>8&255]+`-`+ma[t>>16&15|64]+ma[t>>24&255]+`-`+ma[n&63|128]+ma[n>>8&255]+`-`+ma[n>>16&255]+ma[n>>24&255]+ma[r&255]+ma[r>>8&255]+ma[r>>16&255]+ma[r>>24&255]).toLowerCase()}function ya(e,t,n){return Math.max(t,Math.min(n,e))}function ba(e,t){return(e%t+t)%t}function xa(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)}function Sa(e,t,n){return e===t?0:(n-e)/(t-e)}function Ca(e,t,n){return(1-n)*e+n*t}function wa(e,t,n,r){return Ca(e,t,1-Math.exp(-n*r))}function Ta(e,t=1){return t-Math.abs(ba(e,t*2)-t)}function Ea(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*(3-2*e))}function Da(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t),e*e*e*(e*(e*6-15)+10))}function Oa(e,t){return e+Math.floor(Math.random()*(t-e+1))}function ka(e,t){return e+Math.random()*(t-e)}function Aa(e){return e*(.5-Math.random())}function ja(e){e!==void 0&&(ha=e);let t=ha+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function Ma(e){return e*ga}function Na(e){return e*_a}function Pa(e){return!(e&e-1)&&e!==0}function Fa(e){return 2**Math.ceil(Math.log(e)/Math.LN2)}function Ia(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function La(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:q(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}}function Ra(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return e/4294967295;case Uint16Array:return e/65535;case Uint8Array:return e/255;case Int32Array:return Math.max(e/2147483647,-1);case Int16Array:return Math.max(e/32767,-1);case Int8Array:return Math.max(e/127,-1);default:throw Error(`THREE.MathUtils: Invalid component type.`)}}function za(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return Math.round(e*4294967295);case Uint16Array:return Math.round(e*65535);case Uint8Array:return Math.round(e*255);case Int32Array:return Math.round(e*2147483647);case Int16Array:return Math.round(e*32767);case Int8Array:return Math.round(e*127);default:throw Error(`THREE.MathUtils: Invalid component type.`)}}var Ba={DEG2RAD:ga,RAD2DEG:_a,generateUUID:va,clamp:ya,euclideanModulo:ba,mapLinear:xa,inverseLerp:Sa,lerp:Ca,damp:wa,pingpong:Ta,smoothstep:Ea,smootherstep:Da,randInt:Oa,randFloat:ka,randFloatSpread:Aa,seededRandom:ja,degToRad:Ma,radToDeg:Na,isPowerOfTwo:Pa,ceilPowerOfTwo:Fa,floorPowerOfTwo:Ia,setQuaternionFromProperEuler:La,normalize:za,denormalize:Ra};Cr=Symbol.iterator;var Y=class{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ya(this.x,e.x,t.x),this.y=ya(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ya(this.x,e,t),this.y=ya(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ya(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ya(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Cr](){yield this.x,yield this.y}};_r=Y,_r.prototype.isVector2=!0;var Va=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:q(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ya(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}};wr=Symbol.iterator;var X=class{constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Ua.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Ua.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ya(this.x,e.x,t.x),this.y=ya(this.y,e.y,t.y),this.z=ya(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ya(this.x,e,t),this.y=ya(this.y,e,t),this.z=ya(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ya(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Ha.copy(this).projectOnVector(e),this.sub(Ha)}reflect(e){return this.sub(Ha.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ya(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[wr](){yield this.x,yield this.y,yield this.z}};vr=X,vr.prototype.isVector3=!0;var Ha=new X,Ua=new Va,Z=class{constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return ua(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(Wa.makeScale(e,t)),this}rotate(e){return ua(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(Wa.makeRotation(-e)),this}translate(e,t){return ua(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(Wa.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}};yr=Z,yr.prototype.isMatrix3=!0;var Wa=new Z,Ga=new Z().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ka=new Z().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function qa(){let e={enabled:!0,workingColorSpace:Zi,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n?e:(this.spaces[t].transfer===`srgb`&&(e.r=Ya(e.r),e.g=Ya(e.g),e.b=Ya(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=Xa(e.r),e.g=Xa(e.g),e.b=Xa(e.b)),e)},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?Qi:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[t].toXYZ).multiply(this.spaces[n].fromXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(t,n){return ua(`ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace().`),e.workingToColorSpace(t,n)},toWorkingColorSpace:function(t,n){return ua(`ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking().`),e.colorSpaceToWorking(t,n)}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[Zi]:{primaries:t,whitePoint:r,transfer:Qi,toXYZ:Ga,fromXYZ:Ka,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:Xi},outputColorSpaceConfig:{drawingBufferColorSpace:Xi}},[Xi]:{primaries:t,whitePoint:r,transfer:$i,toXYZ:Ga,fromXYZ:Ka,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:Xi}}}),e}var Ja=qa();function Ya(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function Xa(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var Za,Qa=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Za===void 0&&(Za=aa(`canvas`)),Za.width=e.width,Za.height=e.height;let t=Za.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=Za}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=aa(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=Ya(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(Ya(t[e]/255)*255):t[e]=Ya(t[e]);return{data:t,width:e.width,height:e.height}}return q(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},$a=0,eo=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:$a++}),this.uuid=va(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width,t.height,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(to(r[t].image)):e.push(to(r[t]))}else e=to(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function to(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?Qa.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(q(`Texture: Unable to serialize Texture.`),{})}var no=0,ro=new X,io=class e extends pa{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=kr,i=kr,a=Pr,o=Ir,s=Qr,c=Lr,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:no++}),this.uuid=va(),this.name=``,this.source=new eo(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new Y(0,0),this.repeat=new Y(1,1),this.center=new Y(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Z,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.normalized=!1}get width(){return this.source.getSize(ro).x}get height(){return this.source.getSize(ro).y}get depth(){return this.source.getSize(ro).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){q(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];if(r===void 0){q(`Texture.setValues(): property '${t}' does not exist.`);continue}r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Or:e.x-=Math.floor(e.x);break;case kr:e.x=e.x<0?0:1;break;case Ar:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case Or:e.y-=Math.floor(e.y);break;case kr:e.y=e.y<0?0:1;break;case Ar:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};io.DEFAULT_IMAGE=null,io.DEFAULT_MAPPING=300,io.DEFAULT_ANISOTROPY=1,Tr=Symbol.iterator;var ao=class{constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ya(this.x,e.x,t.x),this.y=ya(this.y,e.y,t.y),this.z=ya(this.z,e.z,t.z),this.w=ya(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ya(this.x,e,t),this.y=ya(this.y,e,t),this.z=ya(this.z,e,t),this.w=ya(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ya(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Tr](){yield this.x,yield this.y,yield this.z,yield this.w}};br=ao,br.prototype.isVector4=!0;var oo=class extends pa{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Pr,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ao(0,0,e,t),this.scissorTest=!1,this.viewport=new ao(0,0,e,t),this.textures=[];let r=new io({width:e,height:t,depth:n.depth}),i=n.count;for(let e=0;e<i;e++)this.textures[e]=r.clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Pr,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new eo(n)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},so=class extends oo{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},co=class extends io{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=jr,this.minFilter=jr,this.wrapR=kr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},lo=class extends io{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=jr,this.minFilter=jr,this.wrapR=kr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},uo=class e{constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/fo.setFromMatrixColumn(e,0).length(),i=1/fo.setFromMatrixColumn(e,1).length(),a=1/fo.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(mo,e,ho)}lookAt(e,t,n){let r=this.elements;return vo.subVectors(e,t),vo.lengthSq()===0&&(vo.z=1),vo.normalize(),go.crossVectors(n,vo),go.lengthSq()===0&&(Math.abs(n.z)===1?vo.x+=1e-4:vo.z+=1e-4,vo.normalize(),go.crossVectors(n,vo)),go.normalize(),_o.crossVectors(vo,go),r[0]=go.x,r[4]=_o.x,r[8]=vo.x,r[1]=go.y,r[5]=_o.y,r[9]=vo.y,r[2]=go.z,r[6]=_o.z,r[10]=vo.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],M=r[14],N=r[3],P=r[7],F=r[11],I=r[15];return i[0]=a*x+o*T+s*k+c*N,i[4]=a*S+o*E+s*A+c*P,i[8]=a*C+o*D+s*j+c*F,i[12]=a*w+o*O+s*M+c*I,i[1]=l*x+u*T+d*k+f*N,i[5]=l*S+u*E+d*A+f*P,i[9]=l*C+u*D+d*j+f*F,i[13]=l*w+u*O+d*M+f*I,i[2]=p*x+m*T+h*k+g*N,i[6]=p*S+m*E+h*A+g*P,i[10]=p*C+m*D+h*j+g*F,i[14]=p*w+m*O+h*M+g*I,i[3]=_*x+v*T+y*k+b*N,i[7]=_*S+v*E+y*A+b*P,i[11]=_*C+v*D+y*j+b*F,i[15]=_*w+v*O+y*M+b*I,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=fo.set(r[0],r[1],r[2]).length(),o=fo.set(r[4],r[5],r[6]).length(),s=fo.set(r[8],r[9],r[10]).length();i<0&&(a=-a),po.copy(this);let c=1/a,l=1/o,u=1/s;return po.elements[0]*=c,po.elements[1]*=c,po.elements[2]*=c,po.elements[4]*=l,po.elements[5]*=l,po.elements[6]*=l,po.elements[8]*=u,po.elements[9]*=u,po.elements[10]*=u,t.setFromRotationMatrix(po),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=na,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=na,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}};xr=uo,xr.prototype.isMatrix4=!0;var fo=new X,po=new uo,mo=new X(0,0,0),ho=new X(1,1,1),go=new X,_o=new X,vo=new X,yo=new uo,bo=new Va,xo=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(ya(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-ya(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(ya(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-ya(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(ya(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-ya(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:q(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return yo.makeRotationFromQuaternion(e),this.setFromRotationMatrix(yo,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return bo.setFromEuler(this),this.setFromQuaternion(bo,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};xo.DEFAULT_ORDER=`XYZ`;var So=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&(1<<e|0))}},Co=0,wo=new X,To=new Va,Eo=new uo,Do=new X,Oo=new X,ko=new X,Ao=new Va,jo=new X(1,0,0),Mo=new X(0,1,0),No=new X(0,0,1),Po={type:`added`},Fo={type:`removed`},Io={type:`childadded`,child:null},Lo={type:`childremoved`,child:null},Ro=class e extends pa{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Co++}),this.uuid=va(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new X,n=new xo,r=new Va,i=new X(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new uo},normalMatrix:{value:new Z}}),this.matrix=new uo,this.matrixWorld=new uo,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new So,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return To.setFromAxisAngle(e,t),this.quaternion.multiply(To),this}rotateOnWorldAxis(e,t){return To.setFromAxisAngle(e,t),this.quaternion.premultiply(To),this}rotateX(e){return this.rotateOnAxis(jo,e)}rotateY(e){return this.rotateOnAxis(Mo,e)}rotateZ(e){return this.rotateOnAxis(No,e)}translateOnAxis(e,t){return wo.copy(e).applyQuaternion(this.quaternion),this.position.add(wo.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(jo,e)}translateY(e){return this.translateOnAxis(Mo,e)}translateZ(e){return this.translateOnAxis(No,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Eo.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Do.copy(e):Do.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),Oo.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Eo.lookAt(Oo,Do,this.up):Eo.lookAt(Do,Oo,this.up),this.quaternion.setFromRotationMatrix(Eo),r&&(Eo.extractRotation(r.matrixWorld),To.setFromRotationMatrix(Eo),this.quaternion.premultiply(To.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(J(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Po),Io.child=e,this.dispatchEvent(Io),Io.child=null):J(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Fo),Lo.child=e,this.dispatchEvent(Lo),Lo.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Eo.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Eo.multiply(e.parent.matrixWorld)),e.applyMatrix4(Eo),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Po),Io.child=e,this.dispatchEvent(Io),Io.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Oo,e,ko),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Oo,Ao,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,this.name!==``&&(r.name=this.name),this.castShadow===!0&&(r.castShadow=!0),this.receiveShadow===!0&&(r.receiveShadow=!0),this.visible===!1&&(r.visible=!1),this.frustumCulled===!1&&(r.frustumCulled=!1),this.renderOrder!==0&&(r.renderOrder=this.renderOrder),this.static!==!1&&(r.static=this.static),Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.matrixAutoUpdate===!1&&(r.matrixAutoUpdate=!1),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}};Ro.DEFAULT_UP=new X(0,1,0),Ro.DEFAULT_MATRIX_AUTO_UPDATE=!0,Ro.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var zo=class extends Ro{constructor(){super(),this.isGroup=!0,this.type=`Group`}},Bo={type:`move`},Vo=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new zo,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new zo,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new X,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new X),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new zo,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new X,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new X,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.rotation,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n),i!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.rotation,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,n),r===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Bo)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new zo;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Ho={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Uo={h:0,s:0,l:0},Wo={h:0,s:0,l:0};function Go(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<1/2?t:n<2/3?e+(t-e)*6*(2/3-n):e}var Q=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Xi){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Ja.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=Ja.workingColorSpace){return this.r=e,this.g=t,this.b=n,Ja.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=Ja.workingColorSpace){if(e=ba(e,1),t=ya(t,0,1),n=ya(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=Go(i,r,e+1/3),this.g=Go(i,r,e),this.b=Go(i,r,e-1/3)}return Ja.colorSpaceToWorking(this,r),this}setStyle(e,t=Xi){function n(t){t!==void 0&&parseFloat(t)<1&&q(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseInt(i[1],10))/100,Math.min(100,parseInt(i[2],10))/100,Math.min(100,parseInt(i[3],10))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:q(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);q(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Xi){let n=Ho[e.toLowerCase()];return n===void 0?q(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Ya(e.r),this.g=Ya(e.g),this.b=Ya(e.b),this}copyLinearToSRGB(e){return this.r=Xa(e.r),this.g=Xa(e.g),this.b=Xa(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Xi){return Ja.workingToColorSpace(Ko.copy(this),e),Math.round(ya(Ko.r*255,0,255))*65536+Math.round(ya(Ko.g*255,0,255))*256+Math.round(ya(Ko.b*255,0,255))}getHexString(e=Xi){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Ja.workingColorSpace){Ja.workingToColorSpace(Ko.copy(this),t);let n=Ko.r,r=Ko.g,i=Ko.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=Ja.workingColorSpace){return Ja.workingToColorSpace(Ko.copy(this),t),e.r=Ko.r,e.g=Ko.g,e.b=Ko.b,e}getStyle(e=Xi){Ja.workingToColorSpace(Ko.copy(this),e);let t=Ko.r,n=Ko.g,r=Ko.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(Uo),this.setHSL(Uo.h+e,Uo.s+t,Uo.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Uo),e.getHSL(Wo);let n=Ca(Uo.h,Wo.h,t),r=Ca(Uo.s,Wo.s,t),i=Ca(Uo.l,Wo.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ko=new Q;Q.NAMES=Ho;var qo=class extends Ro{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new xo,this.environmentIntensity=1,this.environmentRotation=new xo,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}},Jo=new X,Yo=new X,Xo=new X,Zo=new X,Qo=new X,$o=new X,es=new X,ts=new X,ns=new X,rs=new X,is=new ao,as=new ao,os=new ao,ss=class e{constructor(e=new X,t=new X,n=new X){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),Jo.subVectors(e,t),r.cross(Jo);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){Jo.subVectors(r,t),Yo.subVectors(n,t),Xo.subVectors(e,t);let a=Jo.dot(Jo),o=Jo.dot(Yo),s=Jo.dot(Xo),c=Yo.dot(Yo),l=Yo.dot(Xo),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,Zo)!==null&&Zo.x>=0&&Zo.y>=0&&Zo.x+Zo.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,Zo)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,Zo.x),s.addScaledVector(a,Zo.y),s.addScaledVector(o,Zo.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return is.setScalar(0),as.setScalar(0),os.setScalar(0),is.fromBufferAttribute(e,t),as.fromBufferAttribute(e,n),os.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(is,i.x),a.addScaledVector(as,i.y),a.addScaledVector(os,i.z),a}static isFrontFacing(e,t,n,r){return Jo.subVectors(n,t),Yo.subVectors(e,t),Jo.cross(Yo).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Jo.subVectors(this.c,this.b),Yo.subVectors(this.a,this.b),Jo.cross(Yo).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;Qo.subVectors(r,n),$o.subVectors(i,n),ts.subVectors(e,n);let s=Qo.dot(ts),c=$o.dot(ts);if(s<=0&&c<=0)return t.copy(n);ns.subVectors(e,r);let l=Qo.dot(ns),u=$o.dot(ns);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0)return a=s/(s-l),t.copy(n).addScaledVector(Qo,a);rs.subVectors(e,i);let f=Qo.dot(rs),p=$o.dot(rs);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector($o,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return es.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(es,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(Qo,a).addScaledVector($o,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},cs=class{constructor(e=new X(1/0,1/0,1/0),t=new X(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(us.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(us.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=us.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,us):us.fromBufferAttribute(r,t),us.applyMatrix4(e.matrixWorld),this.expandByPoint(us);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),ds.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),ds.copy(e.boundingBox)),ds.applyMatrix4(e.matrixWorld),this.union(ds)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,us),us.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(vs),ys.subVectors(this.max,vs),fs.subVectors(e.a,vs),ps.subVectors(e.b,vs),ms.subVectors(e.c,vs),hs.subVectors(ps,fs),gs.subVectors(ms,ps),_s.subVectors(fs,ms);let t=[0,-hs.z,hs.y,0,-gs.z,gs.y,0,-_s.z,_s.y,hs.z,0,-hs.x,gs.z,0,-gs.x,_s.z,0,-_s.x,-hs.y,hs.x,0,-gs.y,gs.x,0,-_s.y,_s.x,0];return!Ss(t,fs,ps,ms,ys)||(t=[1,0,0,0,1,0,0,0,1],!Ss(t,fs,ps,ms,ys))?!1:(bs.crossVectors(hs,gs),t=[bs.x,bs.y,bs.z],Ss(t,fs,ps,ms,ys))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,us).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(us).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ls[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ls[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ls[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ls[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ls[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ls[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ls[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ls[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ls),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ls=[new X,new X,new X,new X,new X,new X,new X,new X],us=new X,ds=new cs,fs=new X,ps=new X,ms=new X,hs=new X,gs=new X,_s=new X,vs=new X,ys=new X,bs=new X,xs=new X;function Ss(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){xs.fromArray(e,a);let o=i.x*Math.abs(xs.x)+i.y*Math.abs(xs.y)+i.z*Math.abs(xs.z),s=t.dot(xs),c=n.dot(xs),l=r.dot(xs);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var Cs=new X,ws=new Y,Ts=0,Es=class extends pa{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Ts++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=ta,this.updateRanges=[],this.gpuType=Ur,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)ws.fromBufferAttribute(this,t),ws.applyMatrix3(e),this.setXY(t,ws.x,ws.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Cs.fromBufferAttribute(this,t),Cs.applyMatrix3(e),this.setXYZ(t,Cs.x,Cs.y,Cs.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Cs.fromBufferAttribute(this,t),Cs.applyMatrix4(e),this.setXYZ(t,Cs.x,Cs.y,Cs.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Cs.fromBufferAttribute(this,t),Cs.applyNormalMatrix(e),this.setXYZ(t,Cs.x,Cs.y,Cs.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Cs.fromBufferAttribute(this,t),Cs.transformDirection(e),this.setXYZ(t,Cs.x,Cs.y,Cs.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=Ra(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=za(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Ra(t,this.array)),t}setX(e,t){return this.normalized&&(t=za(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Ra(t,this.array)),t}setY(e,t){return this.normalized&&(t=za(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Ra(t,this.array)),t}setZ(e,t){return this.normalized&&(t=za(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Ra(t,this.array)),t}setW(e,t){return this.normalized&&(t=za(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=za(t,this.array),n=za(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=za(t,this.array),n=za(n,this.array),r=za(r,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=za(t,this.array),n=za(n,this.array),r=za(r,this.array),i=za(i,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==``&&(e.name=this.name),this.usage!==35044&&(e.usage=this.usage),e}dispose(){this.dispatchEvent({type:`dispose`})}},Ds=class extends Es{constructor(e,t,n){super(new Uint16Array(e),t,n)}},Os=class extends Es{constructor(e,t,n){super(new Uint32Array(e),t,n)}},ks=class extends Es{constructor(e,t,n){super(new Float32Array(e),t,n)}},As=new cs,js=new X,Ms=new X,Ns=class{constructor(e=new X,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?As.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;js.subVectors(e,this.center);let t=js.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(js,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Ms.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(js.copy(e.center).add(Ms)),this.expandByPoint(js.copy(e.center).sub(Ms))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},Ps=0,Fs=new uo,Is=new Ro,Ls=new X,Rs=new cs,zs=new cs,Bs=new X,Vs=class e extends pa{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Ps++}),this.uuid=va(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(ra(e)?Os:Ds)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new Z().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Fs.makeRotationFromQuaternion(e),this.applyMatrix4(Fs),this}rotateX(e){return Fs.makeRotationX(e),this.applyMatrix4(Fs),this}rotateY(e){return Fs.makeRotationY(e),this.applyMatrix4(Fs),this}rotateZ(e){return Fs.makeRotationZ(e),this.applyMatrix4(Fs),this}translate(e,t,n){return Fs.makeTranslation(e,t,n),this.applyMatrix4(Fs),this}scale(e,t,n){return Fs.makeScale(e,t,n),this.applyMatrix4(Fs),this}lookAt(e){return Is.lookAt(e),Is.updateMatrix(),this.applyMatrix4(Is.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ls).negate(),this.translate(Ls.x,Ls.y,Ls.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new ks(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&q(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new cs);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){J(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new X(-1/0,-1/0,-1/0),new X(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Rs.setFromBufferAttribute(n),this.morphTargetsRelative?(Bs.addVectors(this.boundingBox.min,Rs.min),this.boundingBox.expandByPoint(Bs),Bs.addVectors(this.boundingBox.max,Rs.max),this.boundingBox.expandByPoint(Bs)):(this.boundingBox.expandByPoint(Rs.min),this.boundingBox.expandByPoint(Rs.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&J(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ns);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){J(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new X,1/0);return}if(e){let n=this.boundingSphere.center;if(Rs.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];zs.setFromBufferAttribute(n),this.morphTargetsRelative?(Bs.addVectors(Rs.min,zs.min),Rs.expandByPoint(Bs),Bs.addVectors(Rs.max,zs.max),Rs.expandByPoint(Bs)):(Rs.expandByPoint(zs.min),Rs.expandByPoint(zs.max))}Rs.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)Bs.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(Bs));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)Bs.fromBufferAttribute(a,t),o&&(Ls.fromBufferAttribute(e,t),Bs.add(Ls)),r=Math.max(r,n.distanceToSquared(Bs))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&J(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){J(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new Es(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[];for(let e=0;e<n.count;e++)o[e]=new X,s[e]=new X;let c=new X,l=new X,u=new X,d=new Y,f=new Y,p=new Y,m=new X,h=new X;function g(e,t,r){c.fromBufferAttribute(n,e),l.fromBufferAttribute(n,t),u.fromBufferAttribute(n,r),d.fromBufferAttribute(i,e),f.fromBufferAttribute(i,t),p.fromBufferAttribute(i,r),l.sub(c),u.sub(c),f.sub(d),p.sub(d);let a=1/(f.x*p.y-p.x*f.y);isFinite(a)&&(m.copy(l).multiplyScalar(p.y).addScaledVector(u,-f.y).multiplyScalar(a),h.copy(u).multiplyScalar(f.x).addScaledVector(l,-p.x).multiplyScalar(a),o[e].add(m),o[t].add(m),o[r].add(m),s[e].add(h),s[t].add(h),s[r].add(h))}let _=this.groups;_.length===0&&(_=[{start:0,count:e.count}]);for(let t=0,n=_.length;t<n;++t){let n=_[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)g(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let v=new X,y=new X,b=new X,x=new X;function S(e){b.fromBufferAttribute(r,e),x.copy(b);let t=o[e];v.copy(t),v.sub(b.multiplyScalar(b.dot(t))).normalize(),y.crossVectors(x,t);let n=y.dot(s[e])<0?-1:1;a.setXYZW(e,v.x,v.y,v.z,n)}for(let t=0,n=_.length;t<n;++t){let n=_[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)S(e.getX(t+0)),S(e.getX(t+1)),S(e.getX(t+2))}this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new Es(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new X,i=new X,a=new X,o=new X,s=new X,c=new X,l=new X,u=new X;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Bs.fromBufferAttribute(e,t),Bs.normalize(),e.setXYZ(t,Bs.x,Bs.y,Bs.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new Es(a,r,i)}if(this.index===null)return q(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=i[e],o=t(a,r);n.setAttribute(e,o)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=o[e],a=t(n,r);i.push(a)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,this.name!==``&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},Hs=0,Us=class extends pa{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Hs++}),this.uuid=va(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Q(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ea,this.stencilZFail=ea,this.stencilZPass=ea,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){q(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];if(r===void 0){q(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,this.name!==``&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==1&&(n.blending=this.blending),this.side!==0&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==204&&(n.blendSrc=this.blendSrc),this.blendDst!==205&&(n.blendDst=this.blendDst),this.blendEquation!==100&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==3&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==519&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==7680&&(n.stencilFail=this.stencilFail),this.stencilZFail!==7680&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==7680&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.allowOverride===!1&&(n.allowOverride=!1),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==`round`&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==`round`&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Q().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessRange=e.iridescenceThicknessRange),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new Y().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Y().fromArray(e.clearcoatNormalScale)),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},Ws=new X,Gs=new X,Ks=new X,qs=new X,Js=new X,Ys=new X,Xs=new X,Zs=class{constructor(e=new X,t=new X(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,Ws)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=Ws.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(Ws.copy(this.origin).addScaledVector(this.direction,t),Ws.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){Gs.copy(e).add(t).multiplyScalar(.5),Ks.copy(t).sub(e).normalize(),qs.copy(this.origin).sub(Gs);let i=e.distanceTo(t)*.5,a=-this.direction.dot(Ks),o=qs.dot(this.direction),s=-qs.dot(Ks),c=qs.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(Gs).addScaledVector(Ks,d),f}intersectSphere(e,t){Ws.subVectors(e.center,this.origin);let n=Ws.dot(this.direction),r=Ws.dot(Ws)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,Ws)!==null}intersectTriangle(e,t,n,r,i){Js.subVectors(t,e),Ys.subVectors(n,e),Xs.crossVectors(Js,Ys);let a=this.direction.dot(Xs),o;if(a>0){if(r)return null;o=1}else if(a<0)o=-1,a=-a;else return null;qs.subVectors(this.origin,e);let s=o*this.direction.dot(Ys.crossVectors(qs,Ys));if(s<0)return null;let c=o*this.direction.dot(Js.cross(qs));if(c<0||s+c>a)return null;let l=-o*qs.dot(Xs);return l<0?null:this.at(l/a,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Qs=class extends Us{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new Q(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new xo,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},$s=new uo,ec=new Zs,tc=new Ns,nc=new X,rc=new X,ic=new X,ac=new X,oc=new X,sc=new X,cc=new X,lc=new X,uc=class extends Ro{constructor(e=new Vs,t=new Qs){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){sc.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(oc.fromBufferAttribute(s,e),a?sc.addScaledVector(oc,r):sc.addScaledVector(oc.sub(t),r))}t.add(sc)}return t}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),tc.copy(n.boundingSphere),tc.applyMatrix4(i),ec.copy(e.ray).recast(e.near),!(tc.containsPoint(ec.origin)===!1&&(ec.intersectSphere(tc,nc)===null||ec.origin.distanceToSquared(nc)>(e.far-e.near)**2))&&($s.copy(i).invert(),ec.copy(e.ray).applyMatrix4($s),(n.boundingBox===null||ec.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,ec)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);r=fc(this,p,e,n,c,l,u,a,d,f),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);r=fc(this,a,e,n,c,l,u,i,s,f),r&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;r=fc(this,p,e,n,c,l,u,a,s,d),r&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;r=fc(this,a,e,n,c,l,u,i,o,d),r&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function dc(e,t,n,r,i,a,o,s){let c;if(c=t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s),c===null)return null;lc.copy(s),lc.applyMatrix4(e.matrixWorld);let l=n.ray.origin.distanceTo(lc);return l<n.near||l>n.far?null:{distance:l,point:lc.clone(),object:e}}function fc(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,rc),e.getVertexPosition(c,ic),e.getVertexPosition(l,ac);let u=dc(e,t,n,r,rc,ic,ac,cc);if(u){let e=new X;ss.getBarycoord(cc,rc,ic,ac,e),i&&(u.uv=ss.getInterpolatedAttribute(i,s,c,l,e,new Y)),a&&(u.uv1=ss.getInterpolatedAttribute(a,s,c,l,e,new Y)),o&&(u.normal=ss.getInterpolatedAttribute(o,s,c,l,e,new X),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new X,materialIndex:0};ss.getNormal(rc,ic,ac,t.normal),u.face=t,u.barycoord=e}return u}var pc=class extends io{constructor(e=null,t=1,n=1,r,i,a,o,s,c=jr,l=jr,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},mc=new X,hc=new X,gc=new Z,_c=class{constructor(e=new X(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=mc.subVectors(n,t).cross(hc.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(mc),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||gc.getNormalMatrix(e),r=this.coplanarPoint(mc).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}},vc=new Ns,yc=new Y(.5,.5),bc=new X,xc=class{constructor(e=new _c,t=new _c,n=new _c,r=new _c,i=new _c,a=new _c){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=na,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),vc.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),vc.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(vc)}intersectsSprite(e){return vc.center.set(0,0,0),vc.radius=.7071067811865476+yc.distanceTo(e.center),vc.applyMatrix4(e.matrixWorld),this.intersectsSphere(vc)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(bc.x=r.normal.x>0?e.max.x:e.min.x,bc.y=r.normal.y>0?e.max.y:e.min.y,bc.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(bc)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Sc=class extends Us{constructor(e){super(),this.isLineBasicMaterial=!0,this.type=`LineBasicMaterial`,this.color=new Q(16777215),this.map=null,this.linewidth=1,this.linecap=`round`,this.linejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},Cc=new X,wc=new X,Tc=new uo,Ec=new Zs,Dc=new Ns,Oc=new X,kc=new X,Ac=class extends Ro{constructor(e=new Vs,t=new Sc){super(),this.isLine=!0,this.type=`Line`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let e=1,r=t.count;e<r;e++)Cc.fromBufferAttribute(t,e-1),wc.fromBufferAttribute(t,e),n[e]=n[e-1],n[e]+=Cc.distanceTo(wc);e.setAttribute(`lineDistance`,new ks(n,1))}else q(`Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Dc.copy(n.boundingSphere),Dc.applyMatrix4(r),Dc.radius+=i,e.ray.intersectsSphere(Dc)===!1)return;Tc.copy(r).invert(),Ec.copy(e.ray).applyMatrix4(Tc);let o=i/((this.scale.x+this.scale.y+this.scale.z)/3),s=o*o,c=this.isLineSegments?2:1,l=n.index,u=n.attributes.position;if(l!==null){let n=Math.max(0,a.start),r=Math.min(l.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=l.getX(i),r=l.getX(i+1),a=jc(this,e,Ec,s,n,r,i);a&&t.push(a)}if(this.isLineLoop){let i=l.getX(r-1),a=l.getX(n),o=jc(this,e,Ec,s,i,a,r-1);o&&t.push(o)}}else{let n=Math.max(0,a.start),r=Math.min(u.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=jc(this,e,Ec,s,i,i+1,i);n&&t.push(n)}if(this.isLineLoop){let i=jc(this,e,Ec,s,r-1,n,r-1);i&&t.push(i)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function jc(e,t,n,r,i,a,o){let s=e.geometry.attributes.position;if(Cc.fromBufferAttribute(s,i),wc.fromBufferAttribute(s,a),n.distanceSqToSegment(Cc,wc,Oc,kc)>r)return;Oc.applyMatrix4(e.matrixWorld);let c=t.ray.origin.distanceTo(Oc);if(!(c<t.near||c>t.far))return{distance:c,point:kc.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}var Mc=new X,Nc=new X,Pc=class extends Ac{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type=`LineSegments`}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let e=0,r=t.count;e<r;e+=2)Mc.fromBufferAttribute(t,e),Nc.fromBufferAttribute(t,e+1),n[e]=e===0?0:n[e-1],n[e+1]=n[e]+Mc.distanceTo(Nc);e.setAttribute(`lineDistance`,new ks(n,1))}else q(`LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}},Fc=class extends io{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Ic=class extends io{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Lc=class extends io{constructor(e,t,n=Hr,r,i,a,o=jr,s=jr,c,l=$r,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new eo(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}},Rc=class extends Lc{constructor(e,t=Hr,n=301,r,i,a=jr,o=jr,s,c=$r){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},zc=class extends io{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Bc=class e extends Vs{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new ks(c,3)),this.setAttribute(`normal`,new ks(l,3)),this.setAttribute(`uv`,new ks(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new X;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Vc=class e extends Vs{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new ks(p,3)),this.setAttribute(`normal`,new ks(m,3)),this.setAttribute(`uv`,new ks(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}};function Hc(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(Wc(i))i.isRenderTargetTexture?(q(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(Wc(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function Uc(e){let t={};for(let n=0;n<e.length;n++){let r=Hc(e[n]);for(let e in r)t[e]=r[e]}return t}function Wc(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function Gc(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function Kc(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Ja.workingColorSpace}var qc={clone:Hc,merge:Uc},Jc=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Yc=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Xc=class extends Us{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Jc,this.fragmentShader=Yc,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Hc(e.uniforms),this.uniformsGroups=Gc(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new Q().setHex(r.value);break;case`v2`:this.uniforms[n].value=new Y().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new X().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new ao().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new Z().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new uo().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Zc=class extends Xc{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},Qc=class extends Us{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new Q(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new Y(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new xo,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},$c=class extends Us{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=Yi,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},el=class extends Us{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function tl(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}var nl=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];validate_interval:{seek:{let a;linear_scan:{forward_scan:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break forward_scan;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break seek}a=t.length;break linear_scan}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break seek}a=n,n=0;break linear_scan}break validate_interval}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},rl=class extends nl{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ki,endingEnd:Ki}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case qi:i=e,o=2*t-n;break;case Ji:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case qi:a=e,s=2*n-t;break;case Ji:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},il=class extends nl{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},al=class extends nl{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},ol=class extends nl{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=(n-t)/(r-t),S,C,w,T,E;for(let e=0;e<8;e++){S=x*x,C=S*x,w=1-x,T=w*w,E=T*w;let e=E*t+3*T*x*g+3*w*S*y+C*r-n;if(Math.abs(e)<1e-10)break;let i=3*T*(g-t)+6*w*x*(y-g)+3*S*(r-y);if(Math.abs(i)<1e-10)break;x-=e/i,x=Math.max(0,Math.min(1,x))}i[p]=E*o+3*T*x*_+3*w*S*b+C*m}return i}},sl=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=tl(t,this.TimeBufferType),this.values=tl(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:tl(e.times,Array),values:tl(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t)}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new al(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new il(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new rl(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new ol(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case Hi:t=this.InterpolantFactoryMethodDiscrete;break;case Ui:t=this.InterpolantFactoryMethodLinear;break;case Wi:t=this.InterpolantFactoryMethodSmooth;break;case Gi:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return q(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Hi;case this.InterpolantFactoryMethodLinear:return Ui;case this.InterpolantFactoryMethodSmooth:return Wi;case this.InterpolantFactoryMethodBezier:return Gi}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(J(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(J(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){J(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){J(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&ia(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){J(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===Wi,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,r=new n(this.name,e,t);return r.createInterpolant=this.createInterpolant,r}};sl.prototype.ValueTypeName=``,sl.prototype.TimeBufferType=Float32Array,sl.prototype.ValueBufferType=Float32Array,sl.prototype.DefaultInterpolation=Ui;var cl=class extends sl{constructor(e,t,n){super(e,t,n)}};cl.prototype.ValueTypeName=`bool`,cl.prototype.ValueBufferType=Array,cl.prototype.DefaultInterpolation=Hi,cl.prototype.InterpolantFactoryMethodLinear=void 0,cl.prototype.InterpolantFactoryMethodSmooth=void 0;var ll=class extends sl{constructor(e,t,n,r){super(e,t,n,r)}};ll.prototype.ValueTypeName=`color`;var ul=class extends sl{constructor(e,t,n,r){super(e,t,n,r)}};ul.prototype.ValueTypeName=`number`;var dl=class extends nl{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)Va.slerpFlat(i,0,a,c-o,a,c,s);return i}},fl=class extends sl{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new dl(this.times,this.values,this.getValueSize(),e)}};fl.prototype.ValueTypeName=`quaternion`,fl.prototype.InterpolantFactoryMethodSmooth=void 0;var pl=class extends sl{constructor(e,t,n){super(e,t,n)}};pl.prototype.ValueTypeName=`string`,pl.prototype.ValueBufferType=Array,pl.prototype.DefaultInterpolation=Hi,pl.prototype.InterpolantFactoryMethodLinear=void 0,pl.prototype.InterpolantFactoryMethodSmooth=void 0;var ml=class extends sl{constructor(e,t,n,r){super(e,t,n,r)}};ml.prototype.ValueTypeName=`vector`;var hl=class extends Ro{constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new Q(e),this.intensity=t}dispose(){this.dispatchEvent({type:`dispose`})}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},gl=class extends hl{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(Ro.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Q(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},_l=new uo,vl=new X,yl=new X,bl=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Y(512,512),this.mapType=Lr,this.map=null,this.mapPass=null,this.matrix=new uo,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new xc,this._frameExtents=new Y(1,1),this._viewportCount=1,this._viewports=[new ao(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera,n=this.matrix;vl.setFromMatrixPosition(e.matrixWorld),t.position.copy(vl),yl.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(yl),t.updateMatrixWorld(),_l.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(_l,t.coordinateSystem,t.reversedDepth),t.coordinateSystem===2001||t.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(_l)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},xl=new X,Sl=new Va,Cl=new X,wl=class extends Ro{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new uo,this.projectionMatrix=new uo,this.projectionMatrixInverse=new uo,this.coordinateSystem=na,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(xl,Sl,Cl),Cl.x===1&&Cl.y===1&&Cl.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(xl,Sl,Cl.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(xl,Sl,Cl),Cl.x===1&&Cl.y===1&&Cl.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(xl,Sl,Cl.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},Tl=new X,El=new Y,Dl=new Y,Ol=class extends wl{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=_a*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(ga*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return _a*2*Math.atan(Math.tan(ga*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Tl.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Tl.x,Tl.y).multiplyScalar(-e/Tl.z),Tl.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Tl.x,Tl.y).multiplyScalar(-e/Tl.z)}getViewSize(e,t){return this.getViewBounds(e,El,Dl),t.subVectors(Dl,El)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(ga*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},kl=class extends wl{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Al=class extends bl{constructor(){super(new kl(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},jl=class extends hl{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(Ro.DEFAULT_UP),this.updateMatrix(),this.target=new Ro,this.shadow=new Al}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},Ml=-90,Nl=1,Pl=class extends Ro{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new Ol(Ml,Nl,e,t);r.layers=this.layers,this.add(r);let i=new Ol(Ml,Nl,e,t);i.layers=this.layers,this.add(i);let a=new Ol(Ml,Nl,e,t);a.layers=this.layers,this.add(a);let o=new Ol(Ml,Nl,e,t);o.layers=this.layers,this.add(o);let s=new Ol(Ml,Nl,e,t);s.layers=this.layers,this.add(s);let c=new Ol(Ml,Nl,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.generateMipmaps;n.texture.generateMipmaps=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.generateMipmaps=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},Fl=class extends Ol{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}},Il=`\\[\\]\\.:\\/`,Ll=RegExp(`[\\[\\]\\.:\\/]`,`g`),Rl=`[^\\[\\]\\.:\\/]`,zl=`[^`+Il.replace(`\\.`,``)+`]`,Bl=`((?:WC+[\\/:])*)`.replace(`WC`,Rl),Vl=`(WCOD+)?`.replace(`WCOD`,zl),Hl=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,Rl),Ul=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,Rl),Wl=RegExp(`^`+Bl+Vl+Hl+Ul+`$`),Gl=[`material`,`materials`,`bones`,`map`],Kl=class{constructor(e,t,n){let r=n||ql.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},ql=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(Ll,``)}static parseTrackName(e){let t=Wl.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);Gl.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){q(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){J(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){J(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){J(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){J(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){J(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){J(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){J(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){let e=n.nodeName;J(`PropertyBinding: Trying to update property for track: `+e+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){J(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){J(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ql.Composite=Kl,ql.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},ql.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},ql.prototype.GetterByBindingType=[ql.prototype._getValue_direct,ql.prototype._getValue_array,ql.prototype._getValue_arrayElement,ql.prototype._getValue_toArray],ql.prototype.SetterByBindingTypeAndVersioning=[[ql.prototype._setValue_direct,ql.prototype._setValue_direct_setNeedsUpdate,ql.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ql.prototype._setValue_array,ql.prototype._setValue_array_setNeedsUpdate,ql.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ql.prototype._setValue_arrayElement,ql.prototype._setValue_arrayElement_setNeedsUpdate,ql.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ql.prototype._setValue_fromArray,ql.prototype._setValue_fromArray_setNeedsUpdate,ql.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Jl=class{constructor(e=!0){this.autoStart=e,this.startTime=0,this.oldTime=0,this.elapsedTime=0,this.running=!1,q(`Clock: This module has been deprecated. Please use THREE.Timer instead.`)}start(){this.startTime=performance.now(),this.oldTime=this.startTime,this.elapsedTime=0,this.running=!0}stop(){this.getElapsedTime(),this.running=!1,this.autoStart=!1}getElapsedTime(){return this.getDelta(),this.elapsedTime}getDelta(){let e=0;if(this.autoStart&&!this.running)return this.start(),0;if(this.running){let t=performance.now();e=(t-this.oldTime)/1e3,this.oldTime=t,this.elapsedTime+=e}return e}},Yl=class{constructor(e=1,t=0,n=0){this.radius=e,this.phi=t,this.theta=n}set(e,t,n){return this.radius=e,this.phi=t,this.theta=n,this}copy(e){return this.radius=e.radius,this.phi=e.phi,this.theta=e.theta,this}makeSafe(){let e=1e-6;return this.phi=ya(this.phi,e,Math.PI-e),this}setFromVector3(e){return this.setFromCartesianCoords(e.x,e.y,e.z)}setFromCartesianCoords(e,t,n){return this.radius=Math.sqrt(e*e+t*t+n*n),this.radius===0?(this.theta=0,this.phi=0):(this.theta=Math.atan2(e,n),this.phi=Math.acos(ya(t/this.radius,-1,1))),this}clone(){return new this.constructor().copy(this)}};Sr=class{constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}},Sr.prototype.isMatrix2=!0;var Xl=class extends Pc{constructor(e=10,t=10,n=4473924,r=8947848){n=new Q(n),r=new Q(r);let i=t/2,a=e/t,o=e/2,s=[],c=[];for(let e=0,l=0,u=-o;e<=t;e++,u+=a){s.push(-o,0,u,o,0,u),s.push(u,0,-o,u,0,o);let t=e===i?n:r;t.toArray(c,l),l+=3,t.toArray(c,l),l+=3,t.toArray(c,l),l+=3,t.toArray(c,l),l+=3}let l=new Vs;l.setAttribute(`position`,new ks(s,3)),l.setAttribute(`color`,new ks(c,3));let u=new Sc({vertexColors:!0,toneMapped:!1});super(l,u),this.type=`GridHelper`}dispose(){this.geometry.dispose(),this.material.dispose()}},Zl=class extends pa{constructor(e,t=null){super(),this.object=e,this.domElement=t,this.enabled=!0,this.state=-1,this.keys={},this.mouseButtons={LEFT:null,MIDDLE:null,RIGHT:null},this.touches={ONE:null,TWO:null}}connect(e){if(e===void 0){q(`Controls: connect() now requires an element.`);return}this.domElement!==null&&this.disconnect(),this.domElement=e}disconnect(){}dispose(){}update(){}};function Ql(e,t,n,r){let i=$l(r);switch(n){case Xr:return e*t;case ti:return e*t/i.components*i.byteLength;case ni:return e*t/i.components*i.byteLength;case ri:return e*t*2/i.components*i.byteLength;case ii:return e*t*2/i.components*i.byteLength;case Zr:return e*t*3/i.components*i.byteLength;case Qr:return e*t*4/i.components*i.byteLength;case ai:return e*t*4/i.components*i.byteLength;case oi:case si:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case ci:case li:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case di:case pi:return Math.max(e,16)*Math.max(t,8)/4;case ui:case fi:return Math.max(e,8)*Math.max(t,8)/2;case mi:case hi:case _i:case vi:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case gi:case yi:case bi:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case xi:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case Si:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case Ci:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case wi:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case Ti:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case Ei:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case Di:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case Oi:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case ki:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Ai:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case ji:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case Mi:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Ni:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Pi:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case Fi:case Ii:case Li:return Math.ceil(e/4)*Math.ceil(t/4)*16;case Ri:case zi:return Math.ceil(e/4)*Math.ceil(t/4)*8;case Bi:case Vi:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function $l(e){switch(e){case Lr:case Rr:return{byteLength:1,components:1};case Br:case zr:case Wr:return{byteLength:2,components:1};case Gr:case Kr:return{byteLength:2,components:4};case Hr:case Vr:case Ur:return{byteLength:4,components:1};case Jr:case Yr:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`185`}})),typeof window<`u`&&(window.__THREE__?q(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`185`);function eu(){let e=null,t=!1,n=null,r=null;function i(t,a){n(t,a),r=e.requestAnimationFrame(i)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function tu(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var nu={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,cube_uv_reflection_fragment:`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
		vec3 iridescenceFresnelDielectric;
		vec3 iridescenceFresnelMetallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
vec3 BRDF_GGX_Multiscatter( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 singleScatter = BRDF_GGX( lightDir, viewDir, normal, material );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 dfgV = texture2D( dfgLUT, vec2( material.roughness, dotNV ) ).rg;
	vec2 dfgL = texture2D( dfgLUT, vec2( material.roughness, dotNL ) ).rg;
	vec3 FssEss_V = material.specularColorBlended * dfgV.x + material.specularF90 * dfgV.y;
	vec3 FssEss_L = material.specularColorBlended * dfgL.x + material.specularF90 * dfgL.y;
	float Ess_V = dfgV.x + dfgV.y;
	float Ess_L = dfgL.x + dfgL.y;
	float Ems_V = 1.0 - Ess_V;
	float Ems_L = 1.0 - Ess_L;
	vec3 Favg = material.specularColorBlended + ( 1.0 - material.specularColorBlended ) * 0.047619;
	vec3 Fms = FssEss_V * FssEss_L * Favg / ( 1.0 - Ems_V * Ems_L * Favg + EPSILON );
	float compensationFactor = Ems_V * Ems_L;
	vec3 multiScatter = Fms * compensationFactor;
	return singleScatter + multiScatter;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnelDielectric, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceFresnelMetallic, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( material.iridescenceFresnelDielectric, material.iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#ifdef USE_LIGHT_PROBES_GRID
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		irradiance += getLightProbeGridIrradiance( probeWorldPos, probeWorldNormal );
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#ifdef USE_LIGHT_PROBES_GRID
uniform highp sampler3D probesSH;
uniform vec3 probesMin;
uniform vec3 probesMax;
uniform vec3 probesResolution;
vec3 getLightProbeGridIrradiance( vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 resMinusOne = res - 1.0;
	vec3 probeSpacing = gridRange / resMinusOne;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.0, 1.0 );
	uvw = uvw * resMinusOne / res + 0.5 / res;
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},$={common:{diffuse:{value:new Q(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Z},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Z}},envmap:{envMap:{value:null},envMapRotation:{value:new Z},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Z}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Z}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Z},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Z},normalScale:{value:new Y(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Z},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Z}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Z}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Z}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Q(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new X},probesMax:{value:new X},probesResolution:{value:new X}},points:{diffuse:{value:new Q(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0},uvTransform:{value:new Z}},sprite:{diffuse:{value:new Q(16777215)},opacity:{value:1},center:{value:new Y(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Z},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0}}},ru={basic:{uniforms:Uc([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.fog]),vertexShader:nu.meshbasic_vert,fragmentShader:nu.meshbasic_frag},lambert:{uniforms:Uc([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.fog,$.lights,{emissive:{value:new Q(0)},envMapIntensity:{value:1}}]),vertexShader:nu.meshlambert_vert,fragmentShader:nu.meshlambert_frag},phong:{uniforms:Uc([$.common,$.specularmap,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.fog,$.lights,{emissive:{value:new Q(0)},specular:{value:new Q(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:nu.meshphong_vert,fragmentShader:nu.meshphong_frag},standard:{uniforms:Uc([$.common,$.envmap,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.roughnessmap,$.metalnessmap,$.fog,$.lights,{emissive:{value:new Q(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:nu.meshphysical_vert,fragmentShader:nu.meshphysical_frag},toon:{uniforms:Uc([$.common,$.aomap,$.lightmap,$.emissivemap,$.bumpmap,$.normalmap,$.displacementmap,$.gradientmap,$.fog,$.lights,{emissive:{value:new Q(0)}}]),vertexShader:nu.meshtoon_vert,fragmentShader:nu.meshtoon_frag},matcap:{uniforms:Uc([$.common,$.bumpmap,$.normalmap,$.displacementmap,$.fog,{matcap:{value:null}}]),vertexShader:nu.meshmatcap_vert,fragmentShader:nu.meshmatcap_frag},points:{uniforms:Uc([$.points,$.fog]),vertexShader:nu.points_vert,fragmentShader:nu.points_frag},dashed:{uniforms:Uc([$.common,$.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:nu.linedashed_vert,fragmentShader:nu.linedashed_frag},depth:{uniforms:Uc([$.common,$.displacementmap]),vertexShader:nu.depth_vert,fragmentShader:nu.depth_frag},normal:{uniforms:Uc([$.common,$.bumpmap,$.normalmap,$.displacementmap,{opacity:{value:1}}]),vertexShader:nu.meshnormal_vert,fragmentShader:nu.meshnormal_frag},sprite:{uniforms:Uc([$.sprite,$.fog]),vertexShader:nu.sprite_vert,fragmentShader:nu.sprite_frag},background:{uniforms:{uvTransform:{value:new Z},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:nu.background_vert,fragmentShader:nu.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Z}},vertexShader:nu.backgroundCube_vert,fragmentShader:nu.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:nu.cube_vert,fragmentShader:nu.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:nu.equirect_vert,fragmentShader:nu.equirect_frag},distance:{uniforms:Uc([$.common,$.displacementmap,{referencePosition:{value:new X},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:nu.distance_vert,fragmentShader:nu.distance_frag},shadow:{uniforms:Uc([$.lights,$.fog,{color:{value:new Q(0)},opacity:{value:1}}]),vertexShader:nu.shadow_vert,fragmentShader:nu.shadow_frag}};ru.physical={uniforms:Uc([ru.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Z},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Z},clearcoatNormalScale:{value:new Y(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Z},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Z},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Z},sheen:{value:0},sheenColor:{value:new Q(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Z},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Z},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Z},transmissionSamplerSize:{value:new Y},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Z},attenuationDistance:{value:0},attenuationColor:{value:new Q(0)},specularColor:{value:new Q(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Z},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Z},anisotropyVector:{value:new Y},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Z}}]),vertexShader:nu.meshphysical_vert,fragmentShader:nu.meshphysical_frag};var iu={r:0,b:0,g:0},au=new uo,ou=new Z;ou.set(-1,0,0,0,1,0,0,0,1);function su(e,t,n,r,i,a){let o=new Q(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&(i.isCubeTexture||i.mapping===306)?(l===void 0&&(l=new uc(new Bc(1,1,1),new Xc({name:`BackgroundCubeMaterial`,uniforms:Hc(ru.backgroundCube.uniforms),vertexShader:ru.backgroundCube.vertexShader,fragmentShader:ru.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(au.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isCubeTexture&&i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(ou),l.material.toneMapped=Ja.getTransfer(i.colorSpace)!==$i,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new uc(new Vc(2,2),new Xc({name:`BackgroundMaterial`,uniforms:Hc(ru.background.uniforms),vertexShader:ru.background.vertexShader,fragmentShader:ru.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=Ja.getTransfer(i.colorSpace)!==$i,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(iu,Kc(e)),n.buffers.color.setClear(iu.r,iu.g,iu.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function cu(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.stride,p=s.offset;if(t.isInstancedInterleavedBuffer){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function lu(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function uu(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&n!==1015&&!i)}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(q(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.logarithmicDepthBuffer===!0,f=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`);n.reversedDepthBuffer===!0&&f===!1&&q(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function du(e){let t=this,n=null,r=0,i=!1,a=!1,o=new _c,s=new Z,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var fu=4,pu=[.125,.215,.35,.446,.526,.582],mu=20,hu=256,gu=new kl,_u=new Q,vu=null,yu=0,bu=0,xu=!1,Su=new X,Cu=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._sigmas=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Su}=i;vu=this._renderer.getRenderTarget(),yu=this._renderer.getActiveCubeFace(),bu=this._renderer.getActiveMipmapLevel(),xu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);let s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(e,n,r,s,o),t>0&&this._blur(s,0,0,t),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Au(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ku(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=2**this._lodMax}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(vu,yu,bu),this._renderer.xr.enabled=xu,e.scissorTest=!1,Eu(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),vu=this._renderer.getRenderTarget(),yu=this._renderer.getActiveCubeFace(),bu=this._renderer.getActiveMipmapLevel(),xu=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:Pr,minFilter:Pr,generateMipmaps:!1,type:Wr,format:Qr,colorSpace:Zi,depthBuffer:!1},r=Tu(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Tu(e,t,n);let{_lodMax:r}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods,sigmas:this._sigmas}=wu(r)),this._blurMaterial=Ou(r,e,t),this._ggxMaterial=Du(r,e,t)}return r}_compileMaterial(e){let t=new uc(new Vs,e);this._renderer.compile(t,gu)}_sceneToCubeUV(e,t,n,r,i){let a=new Ol(90,1,t,n),o=[1,-1,1,1,1,1],s=[1,1,1,-1,-1,-1],c=this._renderer,l=c.autoClear,u=c.toneMapping;c.getClearColor(_u),c.toneMapping=0,c.autoClear=!1,c.state.buffers.depth.getReversed()&&(c.setRenderTarget(r),c.clearDepth(),c.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new uc(new Bc,new Qs({name:`PMREM.Background`,side:1,depthWrite:!1,depthTest:!1})));let d=this._backgroundBox,f=d.material,p=!1,m=e.background;m?m.isColor&&(f.color.copy(m),e.background=null,p=!0):(f.color.copy(_u),p=!0);for(let t=0;t<6;t++){let n=t%3;n===0?(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x+s[t],i.y,i.z)):n===1?(a.up.set(0,0,o[t]),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y+s[t],i.z)):(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y,i.z+s[t]));let l=this._cubeSize;Eu(r,n*l,t>2?l:0,l,l),c.setRenderTarget(r),p&&c.render(d,a),c.render(e,a)}c.toneMapping=u,c.autoClear=l,e.background=m}_textureToCubeUV(e,t){let n=this._renderer,r=e.mapping===301||e.mapping===302;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=Au()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=ku());let i=r?this._cubemapMaterial:this._equirectMaterial,a=this._lodMeshes[0];a.material=i;let o=i.uniforms;o.envMap.value=e;let s=this._cubeSize;Eu(t,0,0,3*s,2*s),n.setRenderTarget(t),n.render(a,gu)}_applyPMREM(e){let t=this._renderer,n=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let t=1;t<r;t++)this._applyGGXFilter(e,t-1,t);t.autoClear=n}_applyGGXFilter(e,t,n){let r=this._renderer,i=this._pingPongRenderTarget,a=this._ggxMaterial,o=this._lodMeshes[n];o.material=a;let s=a.uniforms,c=n/(this._lodMeshes.length-1),l=t/(this._lodMeshes.length-1),u=Math.sqrt(c*c-l*l)*(0+c*1.25),{_lodMax:d}=this,f=this._sizeLods[n],p=3*f*(n>d-fu?n-d+fu:0),m=4*(this._cubeSize-f);s.envMap.value=e.texture,s.roughness.value=u,s.mipInt.value=d-t,Eu(i,p,m,3*f,2*f),r.setRenderTarget(i),r.render(o,gu),s.envMap.value=i.texture,s.roughness.value=0,s.mipInt.value=d-n,Eu(e,p,m,3*f,2*f),r.setRenderTarget(e),r.render(o,gu)}_blur(e,t,n,r,i){let a=this._pingPongRenderTarget;this._halfBlur(e,a,t,n,r,`latitudinal`,i),this._halfBlur(a,e,n,n,r,`longitudinal`,i)}_halfBlur(e,t,n,r,i,a,o){let s=this._renderer,c=this._blurMaterial;a!==`latitudinal`&&a!==`longitudinal`&&J(`blur direction must be either latitudinal or longitudinal!`);let l=this._lodMeshes[r];l.material=c;let u=c.uniforms,d=this._sizeLods[n]-1,f=isFinite(i)?Math.PI/(2*d):2*Math.PI/39,p=i/f,m=isFinite(i)?1+Math.floor(3*p):mu;m>mu&&q(`sigmaRadians, ${i}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${mu}`);let h=[],g=0;for(let e=0;e<mu;++e){let t=e/p,n=Math.exp(-t*t/2);h.push(n),e===0?g+=n:e<m&&(g+=2*n)}for(let e=0;e<h.length;e++)h[e]=h[e]/g;u.envMap.value=e.texture,u.samples.value=m,u.weights.value=h,u.latitudinal.value=a===`latitudinal`,o&&(u.poleAxis.value=o);let{_lodMax:_}=this;u.dTheta.value=f,u.mipInt.value=_-n;let v=this._sizeLods[r];Eu(t,3*v*(r>_-fu?r-_+fu:0),4*(this._cubeSize-v),3*v,2*v),s.setRenderTarget(t),s.render(l,gu)}};function wu(e){let t=[],n=[],r=[],i=e,a=e-fu+1+pu.length;for(let o=0;o<a;o++){let a=2**i;t.push(a);let s=1/a;o>e-fu?s=pu[o-e+fu-1]:o===0&&(s=0),n.push(s);let c=1/(a-2),l=-c,u=1+c,d=[l,l,u,l,u,u,l,l,u,u,l,u],f=new Float32Array(108),p=new Float32Array(72),m=new Float32Array(36);for(let e=0;e<6;e++){let t=e%3*2/3-1,n=e>2?0:-1,r=[t,n,0,t+2/3,n,0,t+2/3,n+1,0,t,n,0,t+2/3,n+1,0,t,n+1,0];f.set(r,18*e),p.set(d,12*e);let i=[e,e,e,e,e,e];m.set(i,6*e)}let h=new Vs;h.setAttribute(`position`,new Es(f,3)),h.setAttribute(`uv`,new Es(p,2)),h.setAttribute(`faceIndex`,new Es(m,1)),r.push(new uc(h,null)),i>fu&&i--}return{lodMeshes:r,sizeLods:t,sigmas:n}}function Tu(e,t,n){let r=new so(e,t,n);return r.texture.mapping=306,r.texture.name=`PMREM.cubeUv`,r.scissorTest=!0,r}function Eu(e,t,n,r,i){e.viewport.set(t,n,r,i),e.scissor.set(t,n,r,i)}function Du(e,t,n){return new Xc({name:`PMREMGGXConvolution`,defines:{GGX_SAMPLES:hu,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:ju(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float roughness;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359

			// Van der Corput radical inverse
			float radicalInverse_VdC(uint bits) {
				bits = (bits << 16u) | (bits >> 16u);
				bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
				bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
				bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
				bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
				return float(bits) * 2.3283064365386963e-10; // / 0x100000000
			}

			// Hammersley sequence
			vec2 hammersley(uint i, uint N) {
				return vec2(float(i) / float(N), radicalInverse_VdC(i));
			}

			// GGX VNDF importance sampling (Eric Heitz 2018)
			// "Sampling the GGX Distribution of Visible Normals"
			// https://jcgt.org/published/0007/04/01/
			vec3 importanceSampleGGX_VNDF(vec2 Xi, vec3 V, float roughness) {
				float alpha = roughness * roughness;

				// Section 4.1: Orthonormal basis
				vec3 T1 = vec3(1.0, 0.0, 0.0);
				vec3 T2 = cross(V, T1);

				// Section 4.2: Parameterization of projected area
				float r = sqrt(Xi.x);
				float phi = 2.0 * PI * Xi.y;
				float t1 = r * cos(phi);
				float t2 = r * sin(phi);
				float s = 0.5 * (1.0 + V.z);
				t2 = (1.0 - s) * sqrt(1.0 - t1 * t1) + s * t2;

				// Section 4.3: Reprojection onto hemisphere
				vec3 Nh = t1 * T1 + t2 * T2 + sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2)) * V;

				// Section 3.4: Transform back to ellipsoid configuration
				return normalize(vec3(alpha * Nh.x, alpha * Nh.y, max(0.0, Nh.z)));
			}

			void main() {
				vec3 N = normalize(vOutputDirection);
				vec3 V = N; // Assume view direction equals normal for pre-filtering

				vec3 prefilteredColor = vec3(0.0);
				float totalWeight = 0.0;

				// For very low roughness, just sample the environment directly
				if (roughness < 0.001) {
					gl_FragColor = vec4(bilinearCubeUV(envMap, N, mipInt), 1.0);
					return;
				}

				// Tangent space basis for VNDF sampling
				vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
				vec3 tangent = normalize(cross(up, N));
				vec3 bitangent = cross(N, tangent);

				for(uint i = 0u; i < uint(GGX_SAMPLES); i++) {
					vec2 Xi = hammersley(i, uint(GGX_SAMPLES));

					// For PMREM, V = N, so in tangent space V is always (0, 0, 1)
					vec3 H_tangent = importanceSampleGGX_VNDF(Xi, vec3(0.0, 0.0, 1.0), roughness);

					// Transform H back to world space
					vec3 H = normalize(tangent * H_tangent.x + bitangent * H_tangent.y + N * H_tangent.z);
					vec3 L = normalize(2.0 * dot(V, H) * H - V);

					float NdotL = max(dot(N, L), 0.0);

					if(NdotL > 0.0) {
						// Sample environment at fixed mip level
						// VNDF importance sampling handles the distribution filtering
						vec3 sampleColor = bilinearCubeUV(envMap, L, mipInt);

						// Weight by NdotL for the split-sum approximation
						// VNDF PDF naturally accounts for the visible microfacet distribution
						prefilteredColor += sampleColor * NdotL;
						totalWeight += NdotL;
					}
				}

				if (totalWeight > 0.0) {
					prefilteredColor = prefilteredColor / totalWeight;
				}

				gl_FragColor = vec4(prefilteredColor, 1.0);
			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Ou(e,t,n){let r=new Float32Array(mu),i=new X(0,1,0);return new Xc({name:`SphericalGaussianBlur`,defines:{n:mu,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:r},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:ju(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function ku(){return new Xc({name:`EquirectangularToCubeUV`,uniforms:{envMap:{value:null}},vertexShader:ju(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Au(){return new Xc({name:`CubemapToCubeUV`,uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:ju(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function ju(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}var Mu=class extends so{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new Fc(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Bc(5,5,5),i=new Xc({name:`CubemapFromEquirect`,uniforms:Hc(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new uc(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=Pr),new Pl(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}};function Nu(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new Mu(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new Cu(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new Cu(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function Pu(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&ua(`WebGLRenderer: `+e+` extension not supported.`),t}}}function Fu(e,t,n,r){let i={},a=new WeakMap;function o(e){let s=e.target;s.index!==null&&t.remove(s.index);for(let e in s.attributes)t.remove(s.attributes[e]);s.removeEventListener(`dispose`,o),delete i[s.id];let c=a.get(s);c&&(t.remove(c),a.delete(s)),r.releaseStatesOfGeometry(s),s.isInstancedBufferGeometry===!0&&delete s._maxInstanceCount,n.memory.geometries--}function s(e,t){return i[t.id]===!0?t:(t.addEventListener(`dispose`,o),i[t.id]=!0,n.memory.geometries++,t)}function c(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function l(e){let n=[],r=e.index,i=e.attributes.position,o=0;if(i===void 0)return;if(r!==null){let e=r.array;o=r.version;for(let t=0,r=e.length;t<r;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];n.push(r,i,i,a,a,r)}}else{let e=i.array;o=i.version;for(let t=0,r=e.length/3-1;t<r;t+=3){let e=t+0,r=t+1,i=t+2;n.push(e,r,r,i,i,e)}}let s=new(i.count>=65535?Os:Ds)(n,1);s.version=o;let c=a.get(e);c&&t.remove(c),a.set(e,s)}function u(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)}return{get:s,update:c,getWireframeAttribute:u}}function Iu(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function Lu(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:J(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Ru(e,t,n){let r=new WeakMap,i=new ao;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new co(h,p,m,u);g.type=Ur,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new Y(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function zu(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var Bu={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Vu(e,t,n,r,i,a){let o=new so(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,depthTexture:i?new Lc(t,n):void 0}),s=new so(t,n,{type:Wr,depthBuffer:!1,stencilBuffer:!1}),c=new Vs;c.setAttribute(`position`,new ks([-1,3,0,-1,-1,0,3,-1,0],3)),c.setAttribute(`uv`,new ks([0,2,0,0,2,0],2));let l=new Zc({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),u=new uc(c,l),d=new kl(-1,1,1,-1,0,1),f=null,p=null,m=!1,h,g=null,_=[],v=!1;this.setSize=function(e,t){o.setSize(e,t),s.setSize(e,t);for(let n=0;n<_.length;n++){let r=_[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){_=e,v=_.length>0&&_[0].isRenderPass===!0;let t=o.width,n=o.height;for(let e=0;e<_.length;e++){let r=_[e];r.setSize&&r.setSize(t,n)}},this.begin=function(e,t){if(m||e.toneMapping===0&&_.length===0)return!1;if(g=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return v===!1&&e.setRenderTarget(o),h=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return v},this.end=function(e,t){e.toneMapping=h,m=!0;let n=o,r=s;for(let i=0;i<_.length;i++){let a=_[i];if(a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1)){let e=n;n=r,r=e}}if(f!==e.outputColorSpace||p!==e.toneMapping){f=e.outputColorSpace,p=e.toneMapping,l.defines={},Ja.getTransfer(f)===`srgb`&&(l.defines.SRGB_TRANSFER=``);let t=Bu[p];t&&(l.defines[t]=``),l.needsUpdate=!0}l.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(g),e.render(u,d),g=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){o.depthTexture&&o.depthTexture.dispose(),o.dispose(),s.dispose(),c.dispose(),l.dispose()}}var Hu=new io,Uu=new Lc(1,1),Wu=new co,Gu=new lo,Ku=new Fc,qu=[],Ju=[],Yu=new Float32Array(16),Xu=new Float32Array(9),Zu=new Float32Array(4);function Qu(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=qu[i];if(a===void 0&&(a=new Float32Array(i),qu[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function $u(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function ed(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function td(e,t){let n=Ju[t];n===void 0&&(n=new Int32Array(t),Ju[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function nd(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function rd(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if($u(n,t))return;e.uniform2fv(this.addr,t),ed(n,t)}}function id(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if($u(n,t))return;e.uniform3fv(this.addr,t),ed(n,t)}}function ad(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if($u(n,t))return;e.uniform4fv(this.addr,t),ed(n,t)}}function od(e,t){let n=this.cache,r=t.elements;if(r===void 0){if($u(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),ed(n,t)}else{if($u(n,r))return;Zu.set(r),e.uniformMatrix2fv(this.addr,!1,Zu),ed(n,r)}}function sd(e,t){let n=this.cache,r=t.elements;if(r===void 0){if($u(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),ed(n,t)}else{if($u(n,r))return;Xu.set(r),e.uniformMatrix3fv(this.addr,!1,Xu),ed(n,r)}}function cd(e,t){let n=this.cache,r=t.elements;if(r===void 0){if($u(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),ed(n,t)}else{if($u(n,r))return;Yu.set(r),e.uniformMatrix4fv(this.addr,!1,Yu),ed(n,r)}}function ld(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function ud(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if($u(n,t))return;e.uniform2iv(this.addr,t),ed(n,t)}}function dd(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if($u(n,t))return;e.uniform3iv(this.addr,t),ed(n,t)}}function fd(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if($u(n,t))return;e.uniform4iv(this.addr,t),ed(n,t)}}function pd(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function md(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if($u(n,t))return;e.uniform2uiv(this.addr,t),ed(n,t)}}function hd(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if($u(n,t))return;e.uniform3uiv(this.addr,t),ed(n,t)}}function gd(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if($u(n,t))return;e.uniform4uiv(this.addr,t),ed(n,t)}}function _d(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;this.type===e.SAMPLER_2D_SHADOW?(Uu.compareFunction=n.isReversedDepthBuffer()?518:515,a=Uu):a=Hu,n.setTexture2D(t||a,i)}function vd(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Gu,i)}function yd(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTextureCube(t||Ku,i)}function bd(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||Wu,i)}function xd(e){switch(e){case 5126:return nd;case 35664:return rd;case 35665:return id;case 35666:return ad;case 35674:return od;case 35675:return sd;case 35676:return cd;case 5124:case 35670:return ld;case 35667:case 35671:return ud;case 35668:case 35672:return dd;case 35669:case 35673:return fd;case 5125:return pd;case 36294:return md;case 36295:return hd;case 36296:return gd;case 35678:case 36198:case 36298:case 36306:case 35682:return _d;case 35679:case 36299:case 36307:return vd;case 35680:case 36300:case 36308:case 36293:return yd;case 36289:case 36303:case 36311:case 36292:return bd}}function Sd(e,t){e.uniform1fv(this.addr,t)}function Cd(e,t){let n=Qu(t,this.size,2);e.uniform2fv(this.addr,n)}function wd(e,t){let n=Qu(t,this.size,3);e.uniform3fv(this.addr,n)}function Td(e,t){let n=Qu(t,this.size,4);e.uniform4fv(this.addr,n)}function Ed(e,t){let n=Qu(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Dd(e,t){let n=Qu(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Od(e,t){let n=Qu(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function kd(e,t){e.uniform1iv(this.addr,t)}function Ad(e,t){e.uniform2iv(this.addr,t)}function jd(e,t){e.uniform3iv(this.addr,t)}function Md(e,t){e.uniform4iv(this.addr,t)}function Nd(e,t){e.uniform1uiv(this.addr,t)}function Pd(e,t){e.uniform2uiv(this.addr,t)}function Fd(e,t){e.uniform3uiv(this.addr,t)}function Id(e,t){e.uniform4uiv(this.addr,t)}function Ld(e,t,n){let r=this.cache,i=t.length,a=td(n,i);$u(r,a)||(e.uniform1iv(this.addr,a),ed(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?Uu:Hu;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function Rd(e,t,n){let r=this.cache,i=t.length,a=td(n,i);$u(r,a)||(e.uniform1iv(this.addr,a),ed(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Gu,a[e])}function zd(e,t,n){let r=this.cache,i=t.length,a=td(n,i);$u(r,a)||(e.uniform1iv(this.addr,a),ed(r,a));for(let e=0;e!==i;++e)n.setTextureCube(t[e]||Ku,a[e])}function Bd(e,t,n){let r=this.cache,i=t.length,a=td(n,i);$u(r,a)||(e.uniform1iv(this.addr,a),ed(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||Wu,a[e])}function Vd(e){switch(e){case 5126:return Sd;case 35664:return Cd;case 35665:return wd;case 35666:return Td;case 35674:return Ed;case 35675:return Dd;case 35676:return Od;case 5124:case 35670:return kd;case 35667:case 35671:return Ad;case 35668:case 35672:return jd;case 35669:case 35673:return Md;case 5125:return Nd;case 36294:return Pd;case 36295:return Fd;case 36296:return Id;case 35678:case 36198:case 36298:case 36306:case 35682:return Ld;case 35679:case 36299:case 36307:return Rd;case 35680:case 36300:case 36308:case 36293:return zd;case 36289:case 36303:case 36311:case 36292:return Bd}}var Hd=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=xd(t.type)}},Ud=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Vd(t.type)}},Wd=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Gd=/(\w+)(\])?(\[|\.)?/g;function Kd(e,t){e.seq.push(t),e.map[t.id]=t}function qd(e,t,n){let r=e.name,i=r.length;for(Gd.lastIndex=0;;){let a=Gd.exec(r),o=Gd.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Kd(n,l===void 0?new Hd(s,e,t):new Ud(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new Wd(s),Kd(n,e)),n=e}}}var Jd=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);qd(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Yd(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Xd=37297,Zd=0;function Qd(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var $d=new Z;function ef(e){Ja._getMatrix($d,Ja.workingColorSpace,e);let t=`mat3( ${$d.elements.map(e=>e.toFixed(4))} )`;switch(Ja.getTransfer(e)){case Qi:return[t,`LinearTransferOETF`];case $i:return[t,`sRGBTransferOETF`];default:return q(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function tf(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+Qd(e.getShaderSource(t),r)}return i}function nf(e,t){let n=ef(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,`}`].join(`
`)}var rf={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function af(e,t){let n=rf[t];return n===void 0?(q(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var of=new X;function sf(){return Ja.getLuminanceCoefficients(of),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${of.x.toFixed(4)}, ${of.y.toFixed(4)}, ${of.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function cf(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(df).join(`
`)}function lf(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function uf(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function df(e){return e!==``}function ff(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function pf(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var mf=/^[ \t]*#include +<([\w\d./]+)>/gm;function hf(e){return e.replace(mf,_f)}var gf=new Map;function _f(e,t){let n=nu[t];if(n===void 0){let e=gf.get(t);if(e!==void 0)n=nu[e],q(`WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.`,t,e);else throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`)}return hf(n)}var vf=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function yf(e){return e.replace(vf,bf)}function bf(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function xf(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var Sf={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function Cf(e){return Sf[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var wf={301:`ENVMAP_TYPE_CUBE`,302:`ENVMAP_TYPE_CUBE`,306:`ENVMAP_TYPE_CUBE_UV`};function Tf(e){return e.envMap===!1?`ENVMAP_TYPE_CUBE`:wf[e.envMapMode]||`ENVMAP_TYPE_CUBE`}var Ef={302:`ENVMAP_MODE_REFRACTION`};function Df(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:Ef[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var Of={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function kf(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:Of[e.combine]||`ENVMAP_BLENDING_NONE`}function Af(e){let t=e.envMapCubeUVHeight;if(t===null)return null;let n=Math.log2(t)-2,r=1/t;return{texelWidth:1/(3*Math.max(2**n,112)),texelHeight:r,maxMip:n}}function jf(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Cf(n),l=Tf(n),u=Df(n),d=kf(n),f=Af(n),p=cf(n),m=lf(a),h=i.createProgram(),g,_,v=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(df).join(`
`),g.length>0&&(g+=`
`),_=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(df).join(`
`),_.length>0&&(_+=`
`)):(g=[xf(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(df).join(`
`),_=[xf(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,f?`#define CUBEUV_TEXEL_WIDTH `+f.texelWidth:``,f?`#define CUBEUV_TEXEL_HEIGHT `+f.texelHeight:``,f?`#define CUBEUV_MAX_MIP `+f.maxMip+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.numLightProbeGrids>0?`#define USE_LIGHT_PROBES_GRID`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:nu.tonemapping_pars_fragment,n.toneMapping===0?``:af(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,nu.colorspace_pars_fragment,nf(`linearToOutputTexel`,n.outputColorSpace),sf(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(df).join(`
`)),o=hf(o),o=ff(o,n),o=pf(o,n),s=hf(s),s=ff(s,n),s=pf(s,n),o=yf(o),s=yf(s),n.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,g=[p,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+g,_=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+_);let y=v+g+o,b=v+_+s,x=Yd(i,i.VERTEX_SHADER,y),S=Yd(i,i.FRAGMENT_SHADER,b);i.attachShader(h,x),i.attachShader(h,S),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(h,0,`position`):i.bindAttribLocation(h,0,n.index0AttributeName),i.linkProgram(h);function C(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(h)||``,r=i.getShaderInfoLog(x)||``,a=i.getShaderInfoLog(S)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(h,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,h,x,S);else{let e=tf(i,x,`vertex`),n=tf(i,S,`fragment`);J(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(h,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):q(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:g},fragmentShader:{log:c,prefix:_}})}i.deleteShader(x),i.deleteShader(S),w=new Jd(i,h),T=uf(i,h)}let w;this.getUniforms=function(){return w===void 0&&C(this),w};let T;this.getAttributes=function(){return T===void 0&&C(this),T};let E=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return E===!1&&(E=i.getProgramParameter(h,Xd)),E},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(h),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Zd++,this.cacheKey=t,this.usedTimes=1,this.program=h,this.vertexShader=x,this.fragmentShader=S,this}var Mf=0,Nf=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Pf(e),t.set(e,n)),n}},Pf=class{constructor(e){this.id=Mf++,this.code=e,this.usedTimes=0}};function Ff(e){return e===1030||e===37490||e===36285}function If(e,t,n,r,i,a){let o=new So,s=new Nf,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f=r.precision,p={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function m(e){return c.add(e),e===0?`uv`:`uv${e}`}function h(i,o,l,u,h,g){let _=u.fog,v=h.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=x&&x.mapping===306?x.image.height:null,C=p[i.type];i.precision!==null&&(f=r.getMaxPrecision(i.precision),f!==i.precision&&q(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,f,`instead.`));let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0;v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3);let D,O,k,A;if(C){let e=ru[C];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),M=e.state.buffers.depth.getReversed(),N=h.isInstancedMesh===!0,P=h.isBatchedMesh===!0,F=!!i.map,I=!!i.matcap,L=!!x,ee=!!i.aoMap,te=!!i.lightMap,ne=!!i.bumpMap&&i.wireframe===!1,R=!!i.normalMap,re=!!i.displacementMap,ie=!!i.emissiveMap,ae=!!i.metalnessMap,oe=!!i.roughnessMap,se=i.anisotropy>0,ce=i.clearcoat>0,le=i.dispersion>0,ue=i.iridescence>0,de=i.sheen>0,fe=i.transmission>0,pe=se&&!!i.anisotropyMap,me=ce&&!!i.clearcoatMap,he=ce&&!!i.clearcoatNormalMap,ge=ce&&!!i.clearcoatRoughnessMap,_e=ue&&!!i.iridescenceMap,ve=ue&&!!i.iridescenceThicknessMap,z=de&&!!i.sheenColorMap,ye=de&&!!i.sheenRoughnessMap,be=!!i.specularMap,xe=!!i.specularColorMap,B=!!i.specularIntensityMap,Se=fe&&!!i.transmissionMap,V=fe&&!!i.thicknessMap,H=!!i.gradientMap,Ce=!!i.alphaMap,we=i.alphaTest>0,Te=!!i.alphaHash,U=!!i.extensions,W=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(W=e.toneMapping);let Ee={shaderID:C,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:f,batching:P,batchingColor:P&&h._colorsTexture!==null,instancing:N,instancingColor:N&&h.instanceColor!==null,instancingMorph:N&&h.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:Ja.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:F,matcap:I,envMap:L,envMapMode:L&&x.mapping,envMapCubeUVHeight:S,aoMap:ee,lightMap:te,bumpMap:ne,normalMap:R,displacementMap:re,emissiveMap:ie,normalMapObjectSpace:R&&i.normalMapType===1,normalMapTangentSpace:R&&i.normalMapType===0,packedNormalMap:R&&i.normalMapType===0&&Ff(i.normalMap.format),metalnessMap:ae,roughnessMap:oe,anisotropy:se,anisotropyMap:pe,clearcoat:ce,clearcoatMap:me,clearcoatNormalMap:he,clearcoatRoughnessMap:ge,dispersion:le,iridescence:ue,iridescenceMap:_e,iridescenceThicknessMap:ve,sheen:de,sheenColorMap:z,sheenRoughnessMap:ye,specularMap:be,specularColorMap:xe,specularIntensityMap:B,transmission:fe,transmissionMap:Se,thicknessMap:V,gradientMap:H,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Ce,alphaTest:we,alphaHash:Te,combine:i.combine,mapUv:F&&m(i.map.channel),aoMapUv:ee&&m(i.aoMap.channel),lightMapUv:te&&m(i.lightMap.channel),bumpMapUv:ne&&m(i.bumpMap.channel),normalMapUv:R&&m(i.normalMap.channel),displacementMapUv:re&&m(i.displacementMap.channel),emissiveMapUv:ie&&m(i.emissiveMap.channel),metalnessMapUv:ae&&m(i.metalnessMap.channel),roughnessMapUv:oe&&m(i.roughnessMap.channel),anisotropyMapUv:pe&&m(i.anisotropyMap.channel),clearcoatMapUv:me&&m(i.clearcoatMap.channel),clearcoatNormalMapUv:he&&m(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ge&&m(i.clearcoatRoughnessMap.channel),iridescenceMapUv:_e&&m(i.iridescenceMap.channel),iridescenceThicknessMapUv:ve&&m(i.iridescenceThicknessMap.channel),sheenColorMapUv:z&&m(i.sheenColorMap.channel),sheenRoughnessMapUv:ye&&m(i.sheenRoughnessMap.channel),specularMapUv:be&&m(i.specularMap.channel),specularColorMapUv:xe&&m(i.specularColorMap.channel),specularIntensityMapUv:B&&m(i.specularIntensityMap.channel),transmissionMapUv:Se&&m(i.transmissionMap.channel),thicknessMapUv:V&&m(i.thicknessMap.channel),alphaMapUv:Ce&&m(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(R||se),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:h.isPoints===!0&&!!v.attributes.uv&&(F||Ce),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&R===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:M,skinning:h.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:g.length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:W,decodeVideoTexture:F&&i.map.isVideoTexture===!0&&Ja.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:ie&&i.emissiveMap.isVideoTexture===!0&&Ja.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:U&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(U&&i.extensions.multiDraw===!0||P)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Ee.vertexUv1s=c.has(1),Ee.vertexUv2s=c.has(2),Ee.vertexUv3s=c.has(3),c.clear(),Ee}function g(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(_(n,t),v(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function _(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapCubeUVHeight),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.morphAttributeCount),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function v(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function y(e){let t=p[e.type],n;if(t){let e=ru[t];n=qc.clone(e.uniforms)}else n=e.uniforms;return n}function b(t,n){let r=u.get(n);return r===void 0?(r=new jf(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function x(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function S(e){s.remove(e)}function C(){s.dispose()}return{getParameters:h,getProgramCacheKey:g,getUniforms:y,acquireProgram:b,releaseProgram:x,releaseShaderCache:S,programs:l,dispose:C}}function Lf(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function Rf(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function zf(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function Bf(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.push(u):a.transparent===!0?i.push(u):n.push(u)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t,a){n.length>1&&n.sort(e||Rf),r.length>1&&r.sort(t||zf),i.length>1&&i.sort(t||zf),a&&(n.reverse(),r.reverse(),i.reverse())}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function Vf(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new Bf,e.set(t,[i])):n>=r.length?(i=new Bf,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function Hf(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`DirectionalLight`:n={direction:new X,color:new Q};break;case`SpotLight`:n={position:new X,direction:new X,color:new Q,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new X,color:new Q,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new X,skyColor:new Q,groundColor:new Q};break;case`RectAreaLight`:n={color:new Q,position:new X,halfWidth:new X,halfHeight:new X}}return e[t.id]=n,n}}}function Uf(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Y};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Y};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Y,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var Wf=0;function Gf(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Kf(e){let t=new Hf,n=Uf(),r={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new X);let i=new X,a=new uo,o=new uo;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0;i.sort(Gf);for(let e=0,y=i.length;e<y;e++){let y=i[e],b=y.color,x=y.intensity,S=y.distance,C=null;if(y.shadow&&y.shadow.map&&(C=y.shadow.map.texture.format===1030?y.shadow.map.texture:y.shadow.map.depthTexture||y.shadow.map.texture),y.isAmbientLight)a+=b.r*x,o+=b.g*x,s+=b.b*x;else if(y.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(y.sh.coefficients[e],x);v++}else if(y.isDirectionalLight){let e=t.get(y);if(e.color.copy(y.color).multiplyScalar(y.intensity),y.castShadow){let e=y.shadow,t=n.get(y);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[c]=t,r.directionalShadowMap[c]=C,r.directionalShadowMatrix[c]=y.shadow.matrix,p++}r.directional[c]=e,c++}else if(y.isSpotLight){let e=t.get(y);e.position.setFromMatrixPosition(y.matrixWorld),e.color.copy(b).multiplyScalar(x),e.distance=S,e.coneCos=Math.cos(y.angle),e.penumbraCos=Math.cos(y.angle*(1-y.penumbra)),e.decay=y.decay,r.spot[u]=e;let i=y.shadow;if(y.map&&(r.spotLightMap[g]=y.map,g++,i.updateMatrices(y),y.castShadow&&_++),r.spotLightMatrix[u]=i.matrix,y.castShadow){let e=n.get(y);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[u]=e,r.spotShadowMap[u]=C,h++}u++}else if(y.isRectAreaLight){let e=t.get(y);e.color.copy(b).multiplyScalar(x),e.halfWidth.set(y.width*.5,0,0),e.halfHeight.set(0,y.height*.5,0),r.rectArea[d]=e,d++}else if(y.isPointLight){let e=t.get(y);if(e.color.copy(y.color).multiplyScalar(y.intensity),e.distance=y.distance,e.decay=y.decay,y.castShadow){let e=y.shadow,t=n.get(y);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[l]=t,r.pointShadowMap[l]=C,r.pointShadowMatrix[l]=y.shadow.matrix,m++}r.point[l]=e,l++}else if(y.isHemisphereLight){let e=t.get(y);e.skyColor.copy(y.color).multiplyScalar(x),e.groundColor.copy(y.groundColor).multiplyScalar(x),r.hemi[f]=e,f++}}d>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=$.LTC_FLOAT_1,r.rectAreaLTC2=$.LTC_FLOAT_2):(r.rectAreaLTC1=$.LTC_HALF_1,r.rectAreaLTC2=$.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let y=r.hash;(y.directionalLength!==c||y.pointLength!==l||y.spotLength!==u||y.rectAreaLength!==d||y.hemiLength!==f||y.numDirectionalShadows!==p||y.numPointShadows!==m||y.numSpotShadows!==h||y.numSpotMaps!==g||y.numLightProbes!==v)&&(r.directional.length=c,r.spot.length=u,r.rectArea.length=d,r.point.length=l,r.hemi.length=f,r.directionalShadow.length=p,r.directionalShadowMap.length=p,r.pointShadow.length=m,r.pointShadowMap.length=m,r.spotShadow.length=h,r.spotShadowMap.length=h,r.directionalShadowMatrix.length=p,r.pointShadowMatrix.length=m,r.spotLightMatrix.length=h+g-_,r.spotLightMap.length=g,r.numSpotLightShadowsWithMaps=_,r.numLightProbes=v,y.directionalLength=c,y.pointLength=l,y.spotLength=u,y.rectAreaLength=d,y.hemiLength=f,y.numDirectionalShadows=p,y.numPointShadows=m,y.numSpotShadows=h,y.numSpotMaps=g,y.numLightProbes=v,r.version=Wf++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=t.matrixWorldInverse;for(let t=0,f=e.length;t<f;t++){let f=e[t];if(f.isDirectionalLight){let e=r.directional[n];e.direction.setFromMatrixPosition(f.matrixWorld),i.setFromMatrixPosition(f.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(d),n++}else if(f.isSpotLight){let e=r.spot[c];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),e.direction.setFromMatrixPosition(f.matrixWorld),i.setFromMatrixPosition(f.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(d),c++}else if(f.isRectAreaLight){let e=r.rectArea[l];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),o.identity(),a.copy(f.matrixWorld),a.premultiply(d),o.extractRotation(a),e.halfWidth.set(f.width*.5,0,0),e.halfHeight.set(0,f.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),l++}else if(f.isPointLight){let e=r.point[s];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),s++}else if(f.isHemisphereLight){let e=r.hemi[u];e.direction.setFromMatrixPosition(f.matrixWorld),e.direction.transformDirection(d),u++}}}return{setup:s,setupView:c,state:r}}function qf(e){let t=new Kf(e),n=[],r=[],i=[];function a(e){d.camera=e,n.length=0,r.length=0,i.length=0}function o(e){n.push(e)}function s(e){r.push(e)}function c(e){i.push(e)}function l(){t.setup(n)}function u(e){t.setupView(n,e)}let d={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:d,setupLights:l,setupLightsView:u,pushLight:o,pushShadow:s,pushLightProbeGrid:c}}function Jf(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new qf(e),t.set(n,[a])):r>=i.length?(a=new qf(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var Yf=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Xf=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Zf=[new X(1,0,0),new X(-1,0,0),new X(0,1,0),new X(0,-1,0),new X(0,0,1),new X(0,0,-1)],Qf=[new X(0,-1,0),new X(0,-1,0),new X(0,0,1),new X(0,0,-1),new X(0,-1,0),new X(0,-1,0)],$f=new uo,ep=new X,tp=new X;function np(e,t,n){let r=new xc,i=new Y,a=new Y,o=new ao,s=new $c,c=new el,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new Xc({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Y},radius:{value:4}},vertexShader:Yf,fragmentShader:Xf}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new Vs;m.setAttribute(`position`,new Es(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new uc(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(q(`WebGLShadowMap: PCFSoftShadowMap has been deprecated. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){q(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){q(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new so(i.x,i.y,{format:ri,type:Wr,minFilter:Pr,magFilter:Pr,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new Lc(i.x,i.y,Ur),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=$r,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=jr,d.map.depthTexture.magFilter=jr}else l.isPointLight?(d.map=new Mu(i.x),d.map.depthTexture=new Rc(i.x,Hr)):(d.map=new so(i.x,i.y),d.map.depthTexture=new Lc(i.x,i.y,Hr)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=$r,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=Pr,d.map.depthTexture.magFilter=Pr):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=jr,d.map.depthTexture.magFilter=jr);d.camera.updateProjectionMatrix()}let g=d.map.isWebGLCubeRenderTarget?6:1;for(let t=0;t<g;t++){if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),ep.setFromMatrixPosition(l.matrixWorld),e.position.copy(ep),tp.copy(e.position),tp.add(Zf[t]),e.up.copy(Qf[t]),e.lookAt(tp),e.updateMatrixWorld(),n.makeTranslation(-ep.x,-ep.y,-ep.z),$f.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix($f,e.coordinateSystem,e.reversedDepth)}else d.updateMatrices(l);r=d.getFrustum(),b(n,s,d.camera,l,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null&&(n.mapPass=new so(i.x,i.y,{format:ri,type:Wr})),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value=n.mapSize,f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value=n.mapSize,p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s){if(n.visible===!1)return;if(n.layers.test(i.layers)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&s===3)&&(!n.frustumCulled||r.intersectsObject(n))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),c=n.material;if(Array.isArray(c)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=c[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,s);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(c.visible){let t=y(n,c,o,s);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let c=n.children;for(let e=0,t=c.length;e<t;e++)b(c[e],i,a,o,s)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function rp(e,t){function n(){let t=!1,n=new ao,r=null,i=new ao(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ae(e.DEPTH_TEST):oe(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=fa[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ae(e.STENCIL_TEST):oe(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c=new WeakMap,l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new Q(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,M=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),N=!1,P=0,F=e.getParameter(e.VERSION);F.indexOf(`WebGL`)===-1?F.indexOf(`OpenGL ES`)!==-1&&(P=parseFloat(/^OpenGL ES (\d)/.exec(F)[1]),N=P>=2):(P=parseFloat(/^WebGL (\d)/.exec(F)[1]),N=P>=1);let I=null,L={},ee=e.getParameter(e.SCISSOR_BOX),te=e.getParameter(e.VIEWPORT),ne=new ao().fromArray(ee),R=new ao().fromArray(te);function re(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ie={};ie[e.TEXTURE_2D]=re(e.TEXTURE_2D,e.TEXTURE_2D,1),ie[e.TEXTURE_CUBE_MAP]=re(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ie[e.TEXTURE_2D_ARRAY]=re(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ie[e.TEXTURE_3D]=re(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),ae(e.DEPTH_TEST),o.setFunc(3),me(!1),he(1),ae(e.CULL_FACE),fe(0);function ae(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function oe(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function se(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function ce(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function le(t){return h!==t&&(e.useProgram(t),h=t,!0)}let ue={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ue[103]=e.MIN,ue[104]=e.MAX;let de={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function fe(t,n,r,i,a,o,s,c,l,u){if(t===0){g===!0&&(oe(e.BLEND),g=!1);return}if(g===!1&&(ae(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:J(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:J(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:J(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:J(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}return}a=a||n,o=o||r,s=s||i,(n!==v||a!==x)&&(e.blendEquationSeparate(ue[n],ue[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(de[r],de[i],de[o],de[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function pe(t,n){t.side===2?oe(e.CULL_FACE):ae(e.CULL_FACE);let r=t.side===1;n&&(r=!r),me(r),t.blending===1&&t.transparent===!1?fe(0):fe(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),_e(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ae(e.SAMPLE_ALPHA_TO_COVERAGE):oe(e.SAMPLE_ALPHA_TO_COVERAGE)}function me(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function he(t){t===0?oe(e.CULL_FACE):(ae(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function ge(t){t!==k&&(N&&e.lineWidth(t),k=t)}function _e(t,n,r){t?(ae(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n),e.polygonOffset(n,r))):oe(e.POLYGON_OFFSET_FILL)}function ve(t){t?ae(e.SCISSOR_TEST):oe(e.SCISSOR_TEST)}function z(t){t===void 0&&(t=e.TEXTURE0+M-1),I!==t&&(e.activeTexture(t),I=t)}function ye(t,n,r){r===void 0&&(r=I===null?e.TEXTURE0+M-1:I);let i=L[r];i===void 0&&(i={type:void 0,texture:void 0},L[r]=i),(i.type!==t||i.texture!==n)&&(I!==r&&(e.activeTexture(r),I=r),e.bindTexture(t,n||ie[t]),i.type=t,i.texture=n)}function be(){let t=L[I];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function xe(){try{e.compressedTexImage2D(...arguments)}catch(e){J(`WebGLState:`,e)}}function B(){try{e.compressedTexImage3D(...arguments)}catch(e){J(`WebGLState:`,e)}}function Se(){try{e.texSubImage2D(...arguments)}catch(e){J(`WebGLState:`,e)}}function V(){try{e.texSubImage3D(...arguments)}catch(e){J(`WebGLState:`,e)}}function H(){try{e.compressedTexSubImage2D(...arguments)}catch(e){J(`WebGLState:`,e)}}function Ce(){try{e.compressedTexSubImage3D(...arguments)}catch(e){J(`WebGLState:`,e)}}function we(){try{e.texStorage2D(...arguments)}catch(e){J(`WebGLState:`,e)}}function Te(){try{e.texStorage3D(...arguments)}catch(e){J(`WebGLState:`,e)}}function U(){try{e.texImage2D(...arguments)}catch(e){J(`WebGLState:`,e)}}function W(){try{e.texImage3D(...arguments)}catch(e){J(`WebGLState:`,e)}}function Ee(t){return d[t]===void 0?e.getParameter(t):d[t]}function De(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function Oe(t){ne.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ne.copy(t))}function ke(t){R.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),R.copy(t))}function Ae(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),r.set(t,i))}function je(t,n){let r=l.get(n).get(t);c.get(n)!==r&&(e.uniformBlockBinding(n,r,t.__bindingPointIndex),c.set(n,r))}function Me(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},I=null,L={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new Q(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,ne.set(0,0,e.canvas.width,e.canvas.height),R.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:ae,disable:oe,bindFramebuffer:se,drawBuffers:ce,useProgram:le,setBlending:fe,setMaterial:pe,setFlipSided:me,setCullFace:he,setLineWidth:ge,setPolygonOffset:_e,setScissorTest:ve,activeTexture:z,bindTexture:ye,unbindTexture:be,compressedTexImage2D:xe,compressedTexImage3D:B,texImage2D:U,texImage3D:W,pixelStorei:De,getParameter:Ee,updateUBOMapping:Ae,uniformBlockBinding:je,texStorage2D:we,texStorage3D:Te,texSubImage2D:Se,texSubImage3D:V,compressedTexSubImage2D:H,compressedTexSubImage3D:Ce,scissor:Oe,viewport:ke,reset:Me}}function ip(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Y,u=new WeakMap,d=new Set,f,p=new WeakMap,m=!1;try{m=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function h(e,t){return m?new OffscreenCanvas(e,t):aa(`canvas`)}function g(e,t,n){let r=1,i=xe(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=h(n,a));let o=t?h(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),q(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&q(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function _(e){return e.generateMipmaps}function v(t){e.generateMipmap(t)}function y(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function b(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];q(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||q(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?Qi:Ja.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function x(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,q(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function S(e,t){return _(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps!==void 0&&e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function C(e){let t=e.target;t.removeEventListener(`dispose`,C),T(t),t.isVideoTexture&&u.delete(t),t.isHTMLTexture&&d.delete(t)}function w(e){let t=e.target;t.removeEventListener(`dispose`,w),D(t)}function T(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&E(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function E(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function D(t){let n=r.get(t);if(t.depthTexture&&(t.depthTexture.dispose(),r.remove(t.depthTexture)),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let i=t.textures;for(let t=0,n=i.length;t<n;t++){let n=r.get(i[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(i[t])}r.remove(t)}let O=0;function k(){O=0}function A(){return O}function j(e){O=e}function M(){let e=O;return e>=i.maxTextures&&q(`WebGLTextures: Trying to use `+e+` texture units while this GPU supports only `+i.maxTextures),O+=1,e}function N(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function P(t,i){let a=r.get(t);if(t.isVideoTexture&&ye(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)q(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)q(`WebGLRenderer: Texture marked for update but image is incomplete`);else{oe(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function F(t,i){let a=r.get(t);if(t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version){oe(a,t,i);return}t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i)}function I(t,i){let a=r.get(t);if(t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version){oe(a,t,i);return}n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function L(t,i){let a=r.get(t);if(t.isCubeDepthTexture!==!0&&t.version>0&&a.__version!==t.version){se(a,t,i);return}n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let ee={[Or]:e.REPEAT,[kr]:e.CLAMP_TO_EDGE,[Ar]:e.MIRRORED_REPEAT},te={[jr]:e.NEAREST,[Mr]:e.NEAREST_MIPMAP_NEAREST,[Nr]:e.NEAREST_MIPMAP_LINEAR,[Pr]:e.LINEAR,[Fr]:e.LINEAR_MIPMAP_NEAREST,[Ir]:e.LINEAR_MIPMAP_LINEAR},ne={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function R(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&q(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,ee[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ee[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ee[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,te[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,te[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ne[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function re(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,C));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=N(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&E(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function ie(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ae(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=ie(n.start,r.width,4),c=ie(t.start,r.width,4);n.start<=i+1&&a===c&&ie(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function oe(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=re(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=Ja.getPrimaries(Ja.workingColorSpace),r=o.colorSpace===``?null:Ja.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=g(o.image,!1,i.maxTextureSize);t=be(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=b(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);R(c,o);let h,y=o.mipmaps,C=o.isVideoTexture!==!0,w=f.__version===void 0||l===!0,T=u.dataReady,E=S(o,t);if(o.isDepthTexture)m=x(o.format===ei,o.type),w&&(C?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(y.length>0){C&&w&&n.texStorage2D(e.TEXTURE_2D,E,m,y[0].width,y[0].height);for(let t=0,i=y.length;t<i;t++)h=y[t],C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else C?(w&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&ae(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){C&&w&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,y[0].width,y[0].height,t.depth);for(let i=0,a=y.length;i<a;i++)if(h=y[i],o.format!==1023){if(r!==null){if(C){if(T){if(o.layerUpdates.size>0){let t=Ql(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}o.clearLayerUpdates()}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else q(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else C?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data)}else{C&&w&&n.texStorage2D(e.TEXTURE_2D,E,m,y[0].width,y[0].height);for(let t=0,i=y.length;t<i;t++)h=y[t],o.format===1023?C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?q(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):C?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(C){if(w&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=Ql(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)C?(w&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(w){if(C)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(y.length>0){if(C&&w){let t=xe(y[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=y.length;t<i;t++)h=y[t],C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(C){if(w){let r=xe(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);_(o)&&v(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function se(t,o,s){if(o.image.length!==6)return;let c=re(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=Ja.getPrimaries(Ja.workingColorSpace),r=o.colorSpace===``?null:Ja.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=g(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=be(o,m[e]);let h=m[0],y=a.convert(o.format,o.colorSpace),x=a.convert(o.type),C=b(o.internalFormat,y,x,o.normalized,o.colorSpace),w=o.isVideoTexture!==!0,T=u.__version===void 0||c===!0,E=l.dataReady,D=S(o,h);R(e.TEXTURE_CUBE_MAP,o);let O;if(f){w&&T&&n.texStorage2D(e.TEXTURE_CUBE_MAP,D,C,h.width,h.height);for(let t=0;t<6;t++){O=m[t].mipmaps;for(let r=0;r<O.length;r++){let i=O[r];o.format===1023?w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,y,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,C,i.width,i.height,0,y,x,i.data):y===null?q(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):w?E&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,y,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,C,i.width,i.height,0,i.data)}}}else{if(O=o.mipmaps,w&&T){O.length>0&&D++;let t=xe(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,D,C,t.width,t.height)}for(let t=0;t<6;t++)if(p){w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,y,x,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,m[t].width,m[t].height,0,y,x,m[t].data);for(let r=0;r<O.length;r++){let i=O[r].image[t].image;w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,y,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,C,i.width,i.height,0,y,x,i.data)}}else{w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,y,x,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,y,x,m[t]);for(let r=0;r<O.length;r++){let i=O[r];w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,y,x,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,C,y,x,i.image[t])}}}_(o)&&v(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function ce(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=b(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),z(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,ve(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function le(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=x(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;z(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ve(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ve(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=b(o.internalFormat,c,l,o.normalized,o.colorSpace);z(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ve(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ve(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ue(t,i,o){let c=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let l=r.get(i.depthTexture);if(l.__renderTarget=i,(!l.__webglTexture||i.depthTexture.image.width!==i.width||i.depthTexture.image.height!==i.height)&&(i.depthTexture.image.width=i.width,i.depthTexture.image.height=i.height,i.depthTexture.needsUpdate=!0),c){if(l.__webglInit===void 0&&(l.__webglInit=!0,i.depthTexture.addEventListener(`dispose`,C)),l.__webglTexture===void 0){l.__webglTexture=e.createTexture(),n.bindTexture(e.TEXTURE_CUBE_MAP,l.__webglTexture),R(e.TEXTURE_CUBE_MAP,i.depthTexture);let t=a.convert(i.depthTexture.format),r=a.convert(i.depthTexture.type),o;i.depthTexture.format===1026?o=e.DEPTH_COMPONENT24:i.depthTexture.format===1027&&(o=e.DEPTH24_STENCIL8);for(let n=0;n<6;n++)e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0,o,i.width,i.height,0,t,r,null)}}else P(i.depthTexture,0);let u=l.__webglTexture,d=ve(i),f=c?e.TEXTURE_CUBE_MAP_POSITIVE_X+o:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)z(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)z(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function de(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)ue(i.__webglFramebuffer[e],t,e);else{let e=t.texture.mipmaps;e&&e.length>0?ue(i.__webglFramebuffer[0],t,0):ue(i.__webglFramebuffer,t,0)}}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),le(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else{let r=t.texture.mipmaps;if(r&&r.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),le(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}}n.bindFramebuffer(e.FRAMEBUFFER,null)}function fe(t,n,i){let a=r.get(t);n!==void 0&&ce(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&de(t)}function pe(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,w);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&z(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=b(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=ve(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),le(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),R(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps&&i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)ce(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else ce(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);_(i)&&v(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),R(c,a),ce(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),_(a)&&v(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),R(r,i),i.mipmaps&&i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)ce(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else ce(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);_(i)&&v(r),n.unbindTexture()}t.depthBuffer&&de(t)}function me(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(_(a)){let t=y(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),v(t),n.unbindTexture()}}}let he=[],ge=[];function _e(t){if(t.samples>0){if(z(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer);let f=t.texture.mipmaps;f&&f.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(he.length=0,ge.length=0,he.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.resolveDepthBuffer===!1&&(he.push(l),ge.push(l),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,ge)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,he))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.resolveDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function ve(e){return Math.min(i.maxSamples,e.samples)}function z(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function ye(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function be(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(Ja.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&q(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):J(`WebGLTextures: Unsupported texture color space:`,n)),t}function xe(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=M,this.resetTextureUnits=k,this.getTextureUnits=A,this.setTextureUnits=j,this.setTexture2D=P,this.setTexture2DArray=F,this.setTexture3D=I,this.setTextureCube=L,this.rebindTextures=fe,this.setupRenderTarget=pe,this.updateRenderTargetMipmap=me,this.updateMultisampleRenderTarget=_e,this.setupDepthRenderbuffer=de,this.setupFrameBufferTexture=ce,this.useMultisampledRTT=z,this.isReversedDepthBuffer=function(){return n.buffers.depth.getReversed()}}function ap(e,t){function n(n,r=``){let i,a=Ja.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var op=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,sp=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,cp=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new zc(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Xc({vertexShader:op,fragmentShader:sp,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new uc(new Vc(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},lp=class extends pa{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new cp,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new Y,C=null,w=new Ol;w.viewport=new ao;let T=new Ol;T.viewport=new ao;let E=[w,T],D=new Fl,O=null,k=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new Vo,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new Vo,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new Vo,b[e]=t),t.getHandSpace()};function A(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function j(){r.removeEventListener(`select`,A),r.removeEventListener(`selectstart`,A),r.removeEventListener(`selectend`,A),r.removeEventListener(`squeeze`,A),r.removeEventListener(`squeezestart`,A),r.removeEventListener(`squeezeend`,A),r.removeEventListener(`end`,j),r.removeEventListener(`inputsourceschange`,M);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}O=null,k=null,h.reset();for(let e in g)delete g[e];e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,ne.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&q(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&q(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,A),r.addEventListener(`selectstart`,A),r.addEventListener(`selectend`,A),r.addEventListener(`squeeze`,A),r.addEventListener(`squeezestart`,A),r.addEventListener(`squeezeend`,A),r.addEventListener(`end`,j),r.addEventListener(`inputsourceschange`,M),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?ei:$r,a=_.stencil?qr:Hr);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new so(d.textureWidth,d.textureHeight,{format:Qr,type:Lr,depthTexture:new Lc(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new so(f.framebufferWidth,f.framebufferHeight,{format:Qr,type:Lr,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ne.setContext(r),ne.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function M(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}let N=new X,P=new X;function F(e,t,n){N.setFromMatrixPosition(t.matrixWorld),P.setFromMatrixPosition(n.matrixWorld);let r=N.distanceTo(P),i=t.projectionMatrix.elements,a=n.projectionMatrix.elements,o=i[14]/(i[10]-1),s=i[14]/(i[10]+1),c=(i[9]+1)/i[5],l=(i[9]-1)/i[5],u=(i[8]-1)/i[0],d=(a[8]+1)/a[0],f=o*u,p=o*d,m=r/(-u+d),h=m*-u;if(t.matrixWorld.decompose(e.position,e.quaternion,e.scale),e.translateX(h),e.translateZ(m),e.matrixWorld.compose(e.position,e.quaternion,e.scale),e.matrixWorldInverse.copy(e.matrixWorld).invert(),i[10]===-1)e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse);else{let t=o+m,n=s+m,i=f-h,a=p+(r-h),u=c*s/n*t,d=l*s/n*t;e.projectionMatrix.makePerspective(i,a,u,d,t,n),e.projectionMatrixInverse.copy(e.projectionMatrix).invert()}}function I(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),D.near=T.near=w.near=t,D.far=T.far=w.far=n,(O!==D.near||k!==D.far)&&(r.updateRenderState({depthNear:D.near,depthFar:D.far}),O=D.near,k=D.far),D.layers.mask=e.layers.mask|6,w.layers.mask=D.layers.mask&-5,T.layers.mask=D.layers.mask&-3;let i=e.parent,a=D.cameras;I(D,i);for(let e=0;e<a.length;e++)I(a[e],i);a.length===2?F(D,w,T):D.projectionMatrix.copy(w.projectionMatrix),L(e,D,i)};function L(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=_a*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return D},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(D)},this.getCameraTexture=function(e){return g[e]};let ee=null;function te(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==D.cameras.length&&(D.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=E[n];o===void 0&&(o=new Ol,o.layers.enable(n),o.viewport=new ao,E[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(D.matrix.copy(o.matrix),D.matrix.decompose(D.position,D.quaternion,D.scale)),i===!0&&D.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new zc,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}ee&&ee(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let ne=new eu;ne.setAnimationLoop(te),this.setAnimationLoop=function(e){ee=e},this.dispose=function(){}}},up=new uo,dp=new Z;dp.set(-1,0,0,0,1,0,0,0,1);function fp(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,Kc(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(up.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(dp),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessRange[0],e.iridescenceThicknessMaximum.value=t.iridescenceThicknessRange[1],t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function pp(e,t,n,r){let i={},a={},o=[],s=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(e,t){let n=t.program;r.uniformBlockBinding(e,n)}function l(e,n){let o=i[e.id];o===void 0&&(g(e),o=u(e),i[e.id]=o,e.addEventListener(`dispose`,v));let s=n.program;r.updateUBOMapping(e,s);let c=t.render.frame;a[e.id]!==c&&(f(e),a[e.id]=c)}function u(t){let n=d();t.__bindingPointIndex=n;let r=e.createBuffer(),i=t.__size,a=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,r),e.bufferData(e.UNIFORM_BUFFER,i,a),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,n,r),r}function d(){for(let e=0;e<s;e++)if(o.indexOf(e)===-1)return o.push(e),e;return J(`WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached.`),0}function f(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)p(t[n],e,n,a);else p(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function p(t,n,r,i){if(h(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=_(i);m(i,t.__data,e),typeof i!=`number`&&typeof i!=`boolean`&&!i.isMatrix3&&!ArrayBuffer.isView(i)&&(e+=a.storage/Float32Array.BYTES_PER_ELEMENT)}}else m(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function m(e,t,n){typeof e==`number`||typeof e==`boolean`?t[0]=e:e.isMatrix3?(t[0]=e.elements[0],t[1]=e.elements[1],t[2]=e.elements[2],t[3]=0,t[4]=e.elements[3],t[5]=e.elements[4],t[6]=e.elements[5],t[7]=0,t[8]=e.elements[6],t[9]=e.elements[7],t[10]=e.elements[8],t[11]=0):ArrayBuffer.isView(e)?t.set(new e.constructor(e.buffer,e.byteOffset,t.length)):e.toArray(t,n)}function h(e,t,n,r){let i=e.value,a=t+`_`+n;if(r[a]===void 0)return r[a]=typeof i==`number`||typeof i==`boolean`?i:ArrayBuffer.isView(i)?i.slice():i.clone(),!0;{let e=r[a];if(typeof i==`number`||typeof i==`boolean`){if(e!==i)return r[a]=i,!0}else if(ArrayBuffer.isView(i))return!0;else if(e.equals(i)===!1)return e.copy(i),!0}return!1}function g(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let e=0,t=r.length;e<t;e++){let t=r[e],i=Array.isArray(t.value)?t.value:[t.value];for(let e=0,r=i.length;e<r;e++){let r=i[e],a=_(r),o=n%16,s=o%a.boundary,c=o+s;n+=s,c!==0&&16-c<a.storage&&(n+=16-c),t.__data=new Float32Array(a.storage/Float32Array.BYTES_PER_ELEMENT),t.__offset=n,n+=a.storage}}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function _(e){let t={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(t.boundary=4,t.storage=4):e.isVector2?(t.boundary=8,t.storage=8):e.isVector3||e.isColor?(t.boundary=16,t.storage=12):e.isVector4?(t.boundary=16,t.storage=16):e.isMatrix3?(t.boundary=48,t.storage=48):e.isMatrix4?(t.boundary=64,t.storage=64):e.isTexture?q(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(t.boundary=16,t.storage=e.byteLength):q(`WebGLRenderer: Unsupported uniform value type.`,e),t}function v(t){let n=t.target;n.removeEventListener(`dispose`,v);let r=o.indexOf(n.__bindingPointIndex);o.splice(r,1),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function y(){for(let t in i)e.deleteBuffer(i[t]);o=[],i={},a={}}return{bind:c,update:l,dispose:y}}var mp=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),hp=null;function gp(){return hp===null&&(hp=new pc(mp,16,16,ri,Wr),hp.name=`DFG_LUT`,hp.minFilter=Pr,hp.magFilter=Pr,hp.wrapS=kr,hp.wrapT=kr,hp.generateMipmaps=!1,hp.needsUpdate=!0),hp}var _p=class{constructor(e={}){let{canvas:t=oa(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=Lr}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([ai,ii,ni]),g=new Set([Lr,Hr,Br,qr,Gr,Kr]),_=new Uint32Array(4),v=new Int32Array(4),y=new X,b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=Xi;let j=0,M=0,N=null,P=-1,F=null,I=new ao,L=new ao,ee=null,te=new Q(0),ne=0,R=t.width,re=t.height,ie=1,ae=null,oe=null,se=new ao(0,0,R,re),ce=new ao(0,0,R,re),le=!1,ue=new xc,de=!1,fe=!1,pe=new uo,me=new X,he=new ao,ge={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},_e=!1;function ve(){return N===null?ie:1}let z=n;function ye(e,n){return t.getContext(e,n)}try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r185`),t.addEventListener(`webglcontextlost`,Re,!1),t.addEventListener(`webglcontextrestored`,ze,!1),t.addEventListener(`webglcontextcreationerror`,Be,!1),z===null){let t=`webgl2`;if(z=ye(t,e),z===null)throw ye(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}}catch(e){throw J(`WebGLRenderer: `+e.message),e}let be,xe,B,Se,V,H,Ce,we,Te,U,W,Ee,De,Oe,ke,Ae,je,Me,Ne,Pe,Fe,Ie,G;function K(){be=new Pu(z),be.init(),Fe=new ap(z,be),xe=new uu(z,be,e,Fe),B=new rp(z,be),xe.reversedDepthBuffer&&d&&B.buffers.depth.setReversed(!0),O=z.createFramebuffer(),k=z.createFramebuffer(),A=z.createFramebuffer(),Se=new Lu(z),V=new Lf,H=new ip(z,be,B,V,xe,Fe,Se),Ce=new Nu(T),we=new tu(z),Ie=new cu(z,we),Te=new Fu(z,we,Se,Ie),U=new zu(z,Te,we,Ie,Se),Me=new Ru(z,xe,H),ke=new du(V),W=new If(T,Ce,be,xe,Ie,ke),Ee=new fp(T,V),De=new Vf,Oe=new Jf(be),je=new su(T,Ce,B,U,p,s),Ae=new np(T,U,xe),G=new pp(z,Se,xe,B),Ne=new lu(z,be,Se),Pe=new Iu(z,be,Se),Se.programs=W.programs,T.capabilities=xe,T.extensions=be,T.properties=V,T.renderLists=De,T.shadowMap=Ae,T.state=B,T.info=Se}K(),m!==1009&&(w=new Vu(m,t.width,t.height,o,r,i));let Le=new lp(T,z);this.xr=Le,this.getContext=function(){return z},this.getContextAttributes=function(){return z.getContextAttributes()},this.forceContextLoss=function(){let e=be.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=be.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ie},this.setPixelRatio=function(e){e!==void 0&&(ie=e,this.setSize(R,re,!1))},this.getSize=function(e){return e.set(R,re)},this.setSize=function(e,n,r=!0){if(Le.isPresenting){q(`WebGLRenderer: Can't change size while VR device is presenting.`);return}R=e,re=n,t.width=Math.floor(e*ie),t.height=Math.floor(n*ie),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.getDrawingBufferSize=function(e){return e.set(R*ie,re*ie).floor()},this.setDrawingBufferSize=function(e,n,r){R=e,re=n,ie=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009){J(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);return}if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){q(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])},this.getCurrentViewport=function(e){return e.copy(I)},this.getViewport=function(e){return e.copy(se)},this.setViewport=function(e,t,n,r){e.isVector4?se.set(e.x,e.y,e.z,e.w):se.set(e,t,n,r),B.viewport(I.copy(se).multiplyScalar(ie).round())},this.getScissor=function(e){return e.copy(ce)},this.setScissor=function(e,t,n,r){e.isVector4?ce.set(e.x,e.y,e.z,e.w):ce.set(e,t,n,r),B.scissor(L.copy(ce).multiplyScalar(ie).round())},this.getScissorTest=function(){return le},this.setScissorTest=function(e){B.setScissorTest(le=e)},this.setOpaqueSort=function(e){ae=e},this.setTransparentSort=function(e){oe=e},this.getClearColor=function(e){return e.copy(je.getClearColor())},this.setClearColor=function(){je.setClearColor(...arguments)},this.getClearAlpha=function(){return je.getClearAlpha()},this.setClearAlpha=function(){je.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=h.has(t)}if(e){let e=N.texture.type,t=g.has(e),n=je.getClearColor(),r=je.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,z.clearBufferuiv(z.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,z.clearBufferiv(z.COLOR,0,v))}else r|=z.COLOR_BUFFER_BIT}t&&(r|=z.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=z.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&z.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,Re,!1),t.removeEventListener(`webglcontextrestored`,ze,!1),t.removeEventListener(`webglcontextcreationerror`,Be,!1),je.dispose(),De.dispose(),Oe.dispose(),V.dispose(),Ce.dispose(),U.dispose(),Ie.dispose(),G.dispose(),W.dispose(),Le.dispose(),Le.removeEventListener(`sessionstart`,qe),Le.removeEventListener(`sessionend`,Je),Ye.stop()};function Re(e){e.preventDefault(),ca(`WebGLRenderer: Context Lost.`),E=!0}function ze(){ca(`WebGLRenderer: Context Restored.`),E=!1;let e=Se.autoReset,t=Ae.enabled,n=Ae.autoUpdate,r=Ae.needsUpdate,i=Ae.type;K(),Se.autoReset=e,Ae.enabled=t,Ae.autoUpdate=n,Ae.needsUpdate=r,Ae.type=i}function Be(e){J(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function Ve(e){let t=e.target;t.removeEventListener(`dispose`,Ve),He(t)}function He(e){Ue(e),V.remove(e)}function Ue(e){let t=V.get(e).programs;t!==void 0&&(t.forEach(function(e){W.releaseProgram(e)}),e.isShaderMaterial&&W.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=ge);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=at(e,t,n,r,i);B.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Te.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Ie.setup(i,r,s,n,c);let h,g=Ne;if(c!==null&&(h=we.get(c),g=Pe,g.setIndex(h)),i.isMesh)r.wireframe===!0?(B.setLineWidth(r.wireframeLinewidth*ve()),g.setMode(z.LINES)):g.setMode(z.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),B.setLineWidth(e*ve()),i.isLineSegments?g.setMode(z.LINES):i.isLineLoop?g.setMode(z.LINE_LOOP):g.setMode(z.LINE_STRIP)}else i.isPoints?g.setMode(z.POINTS):i.isSprite&&g.setMode(z.TRIANGLES);if(i.isBatchedMesh){if(be.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?we.get(c).bytesPerElement:1,o=V.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(z,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function We(e,t,n){e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,tt(e,t,n),e.side=0,e.needsUpdate=!0,tt(e,t,n),e.side=2):tt(e,t,n)}this.compile=function(e,t,n=null){n===null&&(n=e),x=Oe.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights();let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let t=e.material;if(t){if(Array.isArray(t))for(let i=0;i<t.length;i++){let a=t[i];We(a,n,e),r.add(a)}else We(t,n,e),r.add(t)}}),x=C.pop(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){if(r.forEach(function(e){V.get(e).currentProgram.isReady()&&r.delete(e)}),r.size===0){t(e);return}setTimeout(n,10)}be.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Ge=null;function Ke(e){Ge&&Ge(e)}function qe(){Ye.stop()}function Je(){Ye.start()}let Ye=new eu;Ye.setAnimationLoop(Ke),typeof self<`u`&&Ye.setContext(self),this.setAnimationLoop=function(e){Ge=e,Le.setAnimationLoop(e),e===null?Ye.stop():Ye.start()},Le.addEventListener(`sessionstart`,qe),Le.addEventListener(`sessionend`,Je),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){J(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=Le.enabled===!0&&Le.isPresenting===!0,r=w!==null&&(N===null||n)&&w.begin(T,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Le.enabled===!0&&Le.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(Le.cameraAutoUpdate===!0&&Le.updateCamera(t),t=Le.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,N),x=Oe.get(e,C.length),x.init(t),x.state.textureUnits=H.getTextureUnits(),C.push(x),pe.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),ue.setFromProjectionMatrix(pe,na,t.reversedDepth),fe=this.localClippingEnabled,de=ke.init(this.clippingPlanes,fe),b=De.get(e,S.length),b.init(),S.push(b),Le.enabled===!0&&Le.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&Xe(e,t,-1/0,T.sortObjects)}Xe(e,t,0,T.sortObjects),b.finish(),T.sortObjects===!0&&b.sort(ae,oe,t.reversedDepth),_e=Le.enabled===!1||Le.isPresenting===!1||Le.hasDepthSensing()===!1,_e&&je.addToRenderList(b,e),this.info.render.frame++,this.info.autoReset===!0&&this.info.reset(),de===!0&&ke.beginShadows();let i=x.state.shadowsArray;if(Ae.render(i,e,t),de===!0&&ke.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];Qe(n,r,e,a)}_e&&je.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];Ze(b,e,n,n.viewport)}}else r.length>0&&Qe(n,r,e,t),_e&&je.render(e),Ze(b,e,t)}N!==null&&M===0&&(H.updateMultisampleRenderTarget(N),H.updateRenderTargetMipmap(N)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),Ie.resetDefaultState(),P=-1,F=null,C.pop(),C.length>0?(x=C[C.length-1],H.setTextureUnits(x.state.textureUnits),de===!0&&ke.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function Xe(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLightProbeGrid)x.pushLightProbeGrid(e);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){if(!e.frustumCulled||ue.intersectsSprite(e)){r&&he.setFromMatrixPosition(e.matrixWorld).applyMatrix4(pe);let t=U.update(e),i=e.material;i.visible&&b.push(e,t,i,n,he.z,null)}}else if((e.isMesh||e.isLine||e.isPoints)&&(!e.frustumCulled||ue.intersectsObject(e))){let t=U.update(e),i=e.material;if(r&&(e.boundingSphere===void 0?(t.boundingSphere===null&&t.computeBoundingSphere(),he.copy(t.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),he.copy(e.boundingSphere.center)),he.applyMatrix4(e.matrixWorld).applyMatrix4(pe)),Array.isArray(i)){let r=t.groups;for(let a=0,o=r.length;a<o;a++){let o=r[a],s=i[o.materialIndex];s&&s.visible&&b.push(e,t,s,n,he.z,o)}}else i.visible&&b.push(e,t,i,n,he.z,null)}}let i=e.children;for(let e=0,a=i.length;e<a;e++)Xe(i[e],t,n,r)}function Ze(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),de===!0&&ke.setGlobalState(T.clippingPlanes,n),r&&B.viewport(I.copy(r)),i.length>0&&$e(i,t,n),a.length>0&&$e(a,t,n),o.length>0&&$e(o,t,n),B.buffers.depth.setTest(!0),B.buffers.depth.setMask(!0),B.buffers.color.setMask(!0),B.setPolygonOffset(!1)}function Qe(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=be.has(`EXT_color_buffer_half_float`)||be.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new so(1,1,{generateMipmaps:!0,type:e?Wr:Lr,minFilter:Ir,samples:Math.max(4,xe.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Ja.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||I;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(te),ne=T.getClearAlpha(),ne<1&&T.setClearColor(16777215,.5),T.clear(),_e&&je.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),de===!0&&ke.setGlobalState(T.clippingPlanes,r),$e(e,n,r),H.updateMultisampleRenderTarget(a),H.updateRenderTargetMipmap(a),be.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,et(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(H.updateMultisampleRenderTarget(a),H.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(te,ne),d!==void 0&&(r.viewport=d),T.toneMapping=u}function $e(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&et(o,t,n,s,l,c)}}function et(e,t,n,r,i,a){e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function tt(e,t,n){t.isScene!==!0&&(t=ge);let r=V.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=W.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=W.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Ce.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,Ve),l=new Map,r.programs=l);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return rt(e,s),d}else s.uniforms=W.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=W.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=ke.uniform),rt(e,s),r.needsLights=st(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.lightProbeGrid=x.state.lightProbeGridArray.length>0,r.currentProgram=d,r.uniformsList=null,d}function nt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=Jd.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function rt(e,t){let n=V.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function it(e,t){if(e.length===0)return null;if(e.length===1)return e[0].texture===null?null:e[0];y.setFromMatrixPosition(t.matrixWorld);for(let t=0,n=e.length;t<n;t++){let n=e[t];if(n.texture!==null&&n.boundingBox.containsPoint(y))return n}return null}function at(e,t,n,r,i){t.isScene!==!0&&(t=ge),H.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?T.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:Ja.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Ce.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=V.get(r),y=x.state.lights;if(de===!0&&(fe===!0||e!==F)){let t=e===F&&r.id===P;ke.setState(r,e,t)}let b=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version?b=!0:v.outputColorSpace===s?i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i.colorTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i.colorTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==ke.numPlanes||v.numIntersection!==ke.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.toneMapping===h&&v.morphTargetsCount===_?!!v.lightProbeGrid!=x.state.lightProbeGridArray.length>0&&(b=!0):b=!0:b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;b===!0&&(S=tt(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,S,v));let C=!1,w=!1,E=!1,O=S.getUniforms(),k=v.uniforms;if(B.useProgram(S.program)&&(C=!0,w=!0,E=!0),r.id!==P&&(P=r.id,w=!0),v.needsLights){let e=it(x.state.lightProbeGridArray,i);v.lightProbeGrid!==e&&(v.lightProbeGrid=e,w=!0)}if(C||F!==e){B.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),O.setValue(z,`projectionMatrix`,e.projectionMatrix),O.setValue(z,`viewMatrix`,e.matrixWorldInverse);let t=O.map.cameraPosition;t!==void 0&&t.setValue(z,me.setFromMatrixPosition(e.matrixWorld)),xe.logarithmicDepthBuffer&&O.setValue(z,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&O.setValue(z,`isOrthographic`,e.isOrthographicCamera===!0),F!==e&&(F=e,w=!0,E=!0)}if(v.needsLights&&(y.state.directionalShadowMap.length>0&&O.setValue(z,`directionalShadowMap`,y.state.directionalShadowMap,H),y.state.spotShadowMap.length>0&&O.setValue(z,`spotShadowMap`,y.state.spotShadowMap,H),y.state.pointShadowMap.length>0&&O.setValue(z,`pointShadowMap`,y.state.pointShadowMap,H)),i.isSkinnedMesh){O.setOptional(z,i,`bindMatrix`),O.setOptional(z,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),O.setValue(z,`boneTexture`,e.boneTexture,H))}i.isBatchedMesh&&(O.setOptional(z,i,`batchingTexture`),O.setValue(z,`batchingTexture`,i._matricesTexture,H),O.setOptional(z,i,`batchingIdTexture`),O.setValue(z,`batchingIdTexture`,i._indirectTexture,H),O.setOptional(z,i,`batchingColorTexture`),i._colorsTexture!==null&&O.setValue(z,`batchingColorTexture`,i._colorsTexture,H));let A=n.morphAttributes;if((A.position!==void 0||A.normal!==void 0||A.color!==void 0)&&Me.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,O.setValue(z,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(k.envMapIntensity.value=t.environmentIntensity),k.dfgLUT!==void 0&&(k.dfgLUT.value=gp()),w){if(O.setValue(z,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&ot(k,E),a&&r.fog===!0&&Ee.refreshFogUniforms(k,a),Ee.refreshMaterialUniforms(k,r,ie,re,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.lightProbeGrid){let e=v.lightProbeGrid;k.probesSH.value=e.texture,k.probesMin.value.copy(e.boundingBox.min),k.probesMax.value.copy(e.boundingBox.max),k.probesResolution.value.copy(e.resolution)}Jd.upload(z,nt(v),k,H)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(Jd.upload(z,nt(v),k,H),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&O.setValue(z,`center`,i.center),O.setValue(z,`modelViewMatrix`,i.modelViewMatrix),O.setValue(z,`normalMatrix`,i.normalMatrix),O.setValue(z,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];G.update(n,S),G.bind(n,S)}}return S}function ot(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function st(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return M},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=V.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),V.get(e.texture).__webglTexture=t,V.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=V.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){N=e,j=t,M=n;let r=null,i=!1,a=!1;if(e){let o=V.get(e);if(o.__useDefaultFramebuffer!==void 0){B.bindFramebuffer(z.FRAMEBUFFER,o.__webglFramebuffer),I.copy(e.viewport),L.copy(e.scissor),ee=e.scissorTest,B.viewport(I),B.scissor(L),B.setScissorTest(ee),P=-1;return}if(o.__webglFramebuffer===void 0)H.setupRenderTarget(e);else if(o.__hasExternalTextures)H.rebindTextures(e,V.get(e.texture).__webglTexture,V.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&V.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);H.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=V.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&H.useMultisampledRTT(e)===!1?V.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,I.copy(e.viewport),L.copy(e.scissor),ee=e.scissorTest}else I.copy(se).multiplyScalar(ie).floor(),L.copy(ce).multiplyScalar(ie).floor(),ee=le;if(n!==0&&(r=O),B.bindFramebuffer(z.FRAMEBUFFER,r)&&B.drawBuffers(e,r),B.viewport(I),B.scissor(L),B.setScissorTest(ee),i){let r=V.get(e.texture);z.framebufferTexture2D(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=V.get(e.textures[t]);z.framebufferTextureLayer(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=V.get(e.texture);z.framebufferTexture2D(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_2D,t.__webglTexture,n)}P=-1},this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){J(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=V.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){B.bindFramebuffer(z.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;if(e.textures.length>1&&z.readBuffer(z.COLOR_ATTACHMENT0+s),!xe.textureFormatReadable(c)){J(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(!xe.textureTypeReadable(l)){J(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&z.readPixels(t,n,r,i,Fe.convert(c),Fe.convert(l),a)}finally{let e=N===null?null:V.get(N).__webglFramebuffer;B.bindFramebuffer(z.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=V.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){B.bindFramebuffer(z.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;if(e.textures.length>1&&z.readBuffer(z.COLOR_ATTACHMENT0+s),!xe.textureFormatReadable(l))throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(!xe.textureTypeReadable(u))throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let d=z.createBuffer();z.bindBuffer(z.PIXEL_PACK_BUFFER,d),z.bufferData(z.PIXEL_PACK_BUFFER,a.byteLength,z.STREAM_READ),z.readPixels(t,n,r,i,Fe.convert(l),Fe.convert(u),0);let f=N===null?null:V.get(N).__webglFramebuffer;B.bindFramebuffer(z.FRAMEBUFFER,f);let p=z.fenceSync(z.SYNC_GPU_COMMANDS_COMPLETE,0);return z.flush(),await da(z,p,4),z.bindBuffer(z.PIXEL_PACK_BUFFER,d),z.getBufferSubData(z.PIXEL_PACK_BUFFER,0,a),z.deleteBuffer(d),z.deleteSync(p),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;H.setTexture2D(e,0),z.copyTexSubImage2D(z.TEXTURE_2D,n,0,0,o,s,i,a),B.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=Fe.convert(t.format),_=Fe.convert(t.type),v;t.isData3DTexture?(H.setTexture3D(t,0),v=z.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(H.setTexture2DArray(t,0),v=z.TEXTURE_2D_ARRAY):(H.setTexture2D(t,0),v=z.TEXTURE_2D),B.activeTexture(z.TEXTURE0),B.pixelStorei(z.UNPACK_FLIP_Y_WEBGL,t.flipY),B.pixelStorei(z.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),B.pixelStorei(z.UNPACK_ALIGNMENT,t.unpackAlignment);let y=B.getParameter(z.UNPACK_ROW_LENGTH),b=B.getParameter(z.UNPACK_IMAGE_HEIGHT),x=B.getParameter(z.UNPACK_SKIP_PIXELS),S=B.getParameter(z.UNPACK_SKIP_ROWS),C=B.getParameter(z.UNPACK_SKIP_IMAGES);B.pixelStorei(z.UNPACK_ROW_LENGTH,h.width),B.pixelStorei(z.UNPACK_IMAGE_HEIGHT,h.height),B.pixelStorei(z.UNPACK_SKIP_PIXELS,l),B.pixelStorei(z.UNPACK_SKIP_ROWS,u),B.pixelStorei(z.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=V.get(e),r=V.get(t),h=V.get(n.__renderTarget),g=V.get(r.__renderTarget);B.bindFramebuffer(z.READ_FRAMEBUFFER,h.__webglFramebuffer),B.bindFramebuffer(z.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(z.framebufferTextureLayer(z.READ_FRAMEBUFFER,z.COLOR_ATTACHMENT0,V.get(e).__webglTexture,i,d+n),z.framebufferTextureLayer(z.DRAW_FRAMEBUFFER,z.COLOR_ATTACHMENT0,V.get(t).__webglTexture,a,m+n)),z.blitFramebuffer(l,u,o,s,f,p,o,s,z.DEPTH_BUFFER_BIT,z.NEAREST);B.bindFramebuffer(z.READ_FRAMEBUFFER,null),B.bindFramebuffer(z.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||V.has(e)){let n=V.get(e),r=V.get(t);B.bindFramebuffer(z.READ_FRAMEBUFFER,k),B.bindFramebuffer(z.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?z.framebufferTextureLayer(z.READ_FRAMEBUFFER,z.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):z.framebufferTexture2D(z.READ_FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_2D,n.__webglTexture,i),T?z.framebufferTextureLayer(z.DRAW_FRAMEBUFFER,z.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):z.framebufferTexture2D(z.DRAW_FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_2D,r.__webglTexture,a),i===0?T?z.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):z.copyTexSubImage2D(v,a,f,p,l,u,o,s):z.blitFramebuffer(l,u,o,s,f,p,o,s,z.COLOR_BUFFER_BIT,z.NEAREST);B.bindFramebuffer(z.READ_FRAMEBUFFER,null),B.bindFramebuffer(z.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?z.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?z.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):z.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?z.texSubImage2D(z.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?z.compressedTexSubImage2D(z.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):z.texSubImage2D(z.TEXTURE_2D,a,f,p,o,s,g,_,h);B.pixelStorei(z.UNPACK_ROW_LENGTH,y),B.pixelStorei(z.UNPACK_IMAGE_HEIGHT,b),B.pixelStorei(z.UNPACK_SKIP_PIXELS,x),B.pixelStorei(z.UNPACK_SKIP_ROWS,S),B.pixelStorei(z.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps&&z.generateMipmap(v),B.unbindTexture()},this.initRenderTarget=function(e){V.get(e).__webglFramebuffer===void 0&&H.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?H.setTextureCube(e,0):e.isData3DTexture?H.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?H.setTexture2DArray(e,0):H.setTexture2D(e,0),B.unbindTexture()},this.resetState=function(){j=0,M=0,N=null,B.reset(),Ie.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return na}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Ja._getDrawingBufferColorSpace(e),t.unpackColorSpace=Ja._getUnpackColorSpace()}},vp={type:`change`},yp={type:`start`},bp={type:`end`},xp=new Zs,Sp=new _c,Cp=Math.cos(70*Ba.DEG2RAD),wp=new X,Tp=2*Math.PI,Ep={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Dp=1e-6,Op=class extends Zl{constructor(e,t=null){super(e,t),this.state=Ep.NONE,this.target=new X,this.cursor=new X,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:`ArrowLeft`,UP:`ArrowUp`,RIGHT:`ArrowRight`,BOTTOM:`ArrowDown`},this.mouseButtons={LEFT:Er.ROTATE,MIDDLE:Er.DOLLY,RIGHT:Er.PAN},this.touches={ONE:Dr.ROTATE,TWO:Dr.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle=`auto`,this._domElementKeyEvents=null,this._lastPosition=new X,this._lastQuaternion=new Va,this._lastTargetPosition=new X,this._quat=new Va().setFromUnitVectors(e.up,new X(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new Yl,this._sphericalDelta=new Yl,this._scale=1,this._panOffset=new X,this._rotateStart=new Y,this._rotateEnd=new Y,this._rotateDelta=new Y,this._panStart=new Y,this._panEnd=new Y,this._panDelta=new Y,this._dollyStart=new Y,this._dollyEnd=new Y,this._dollyDelta=new Y,this._dollyDirection=new X,this._mouse=new Y,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=Ap.bind(this),this._onPointerDown=kp.bind(this),this._onPointerUp=jp.bind(this),this._onContextMenu=Rp.bind(this),this._onMouseWheel=Pp.bind(this),this._onKeyDown=Fp.bind(this),this._onTouchStart=Ip.bind(this),this._onTouchMove=Lp.bind(this),this._onMouseDown=Mp.bind(this),this._onMouseMove=Np.bind(this),this._interceptControlDown=zp.bind(this),this._interceptControlUp=Bp.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(e){this._cursorStyle=e,e===`grab`?this.domElement.style.cursor=`grab`:this.domElement.style.cursor=`auto`}get cursorStyle(){return this._cursorStyle}connect(e){super.connect(e),this.domElement.addEventListener(`pointerdown`,this._onPointerDown),this.domElement.addEventListener(`pointercancel`,this._onPointerUp),this.domElement.addEventListener(`contextmenu`,this._onContextMenu),this.domElement.addEventListener(`wheel`,this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener(`keydown`,this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction=`none`}disconnect(){this.domElement.removeEventListener(`pointerdown`,this._onPointerDown),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.domElement.removeEventListener(`pointercancel`,this._onPointerUp),this.domElement.removeEventListener(`wheel`,this._onMouseWheel),this.domElement.removeEventListener(`contextmenu`,this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener(`keydown`,this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction=``}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(vp),this.update(),this.state=Ep.NONE}pan(e,t){this._pan(e,t),this.update()}dollyIn(e){this._dollyIn(e),this.update()}dollyOut(e){this._dollyOut(e),this.update()}rotateLeft(e){this._rotateLeft(e),this.update()}rotateUp(e){this._rotateUp(e),this.update()}update(e=null){let t=this.object.position;wp.copy(t).sub(this.target),wp.applyQuaternion(this._quat),this._spherical.setFromVector3(wp),this.autoRotate&&this.state===Ep.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,r=this.maxAzimuthAngle;isFinite(n)&&isFinite(r)&&(n<-Math.PI?n+=Tp:n>Math.PI&&(n-=Tp),r<-Math.PI?r+=Tp:r>Math.PI&&(r-=Tp),n<=r?this._spherical.theta=Math.max(n,Math.min(r,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+r)/2?Math.max(n,this._spherical.theta):Math.min(r,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let i=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let e=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),i=e!=this._spherical.radius}if(wp.setFromSpherical(this._spherical),wp.applyQuaternion(this._quatInverse),t.copy(this.target).add(wp),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let e=null;if(this.object.isPerspectiveCamera){let t=wp.length();e=this._clampDistance(t*this._scale);let n=t-e;this.object.position.addScaledVector(this._dollyDirection,n),this.object.updateMatrixWorld(),i=!!n}else if(this.object.isOrthographicCamera){let t=new X(this._mouse.x,this._mouse.y,0);t.unproject(this.object);let n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),i=n!==this.object.zoom;let r=new X(this._mouse.x,this._mouse.y,0);r.unproject(this.object),this.object.position.sub(r).add(t),this.object.updateMatrixWorld(),e=wp.length()}else console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled.`),this.zoomToCursor=!1;e!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(e).add(this.object.position):(xp.origin.copy(this.object.position),xp.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(xp.direction))<Cp?this.object.lookAt(this.target):(Sp.setFromNormalAndCoplanarPoint(this.object.up,this.target),xp.intersectPlane(Sp,this.target))))}else if(this.object.isOrthographicCamera){let e=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),e!==this.object.zoom&&(this.object.updateProjectionMatrix(),i=!0)}return this._scale=1,this._performCursorZoom=!1,i||this._lastPosition.distanceToSquared(this.object.position)>Dp||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Dp||this._lastTargetPosition.distanceToSquared(this.target)>Dp?(this.dispatchEvent(vp),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e===null?Tp/60/60*this.autoRotateSpeed:Tp/60*this.autoRotateSpeed*e}_getZoomScale(e){let t=Math.abs(e*.01);return .95**(this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){wp.setFromMatrixColumn(t,0),wp.multiplyScalar(-e),this._panOffset.add(wp)}_panUp(e,t){this.screenSpacePanning===!0?wp.setFromMatrixColumn(t,1):(wp.setFromMatrixColumn(t,0),wp.crossVectors(this.object.up,wp)),wp.multiplyScalar(e),this._panOffset.add(wp)}_pan(e,t){let n=this.domElement;if(this.object.isPerspectiveCamera){let r=this.object.position;wp.copy(r).sub(this.target);let i=wp.length();i*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*i/n.clientHeight,this.object.matrix),this._panUp(2*t*i/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.`),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),r=e-n.left,i=t-n.top,a=n.width,o=n.height;this._mouse.x=r/a*2-1,this._mouse.y=-(i/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientX),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Tp*this._rotateDelta.x/t.clientHeight),this._rotateUp(Tp*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(Tp*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-Tp*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(Tp*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-Tp*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateStart.set(n,r)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panStart.set(n,r)}}_handleTouchStartDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyStart.set(0,i)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateEnd.set(n,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Tp*this._rotateDelta.x/t.clientHeight),this._rotateUp(Tp*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panEnd.set(n,r)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyEnd.set(0,i),this._dollyDelta.set(0,(this._dollyEnd.y/this._dollyStart.y)**+this.zoomSpeed),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(e.pageX+t.x)*.5,o=(e.pageY+t.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new Y,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){let t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){let t=e.deltaMode,n={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100}return e.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function kp(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.ownerDocument.addEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.addEventListener(`pointerup`,this._onPointerUp)),!this._isTrackingPointer(e)&&(this._addPointer(e),e.pointerType===`touch`?this._onTouchStart(e):this._onMouseDown(e),this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grabbing`)))}function Ap(e){this.enabled!==!1&&(e.pointerType===`touch`?this._onTouchMove(e):this._onMouseMove(e))}function jp(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.dispatchEvent(bp),this.state=Ep.NONE,this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grab`);break;case 1:let t=this._pointers[0],n=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:n.x,pageY:n.y})}}function Mp(e){let t;switch(e.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case Er.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=Ep.DOLLY;break;case Er.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Ep.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Ep.ROTATE}break;case Er.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Ep.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Ep.PAN}break;default:this.state=Ep.NONE}this.state!==Ep.NONE&&this.dispatchEvent(yp)}function Np(e){switch(this.state){case Ep.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case Ep.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case Ep.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e)}}function Pp(e){this.enabled!==!1&&this.enableZoom!==!1&&this.state===Ep.NONE&&(e.preventDefault(),this.dispatchEvent(yp),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(bp))}function Fp(e){this.enabled!==!1&&this._handleKeyDown(e)}function Ip(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case Dr.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(e),this.state=Ep.TOUCH_ROTATE;break;case Dr.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(e),this.state=Ep.TOUCH_PAN;break;default:this.state=Ep.NONE}break;case 2:switch(this.touches.TWO){case Dr.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=Ep.TOUCH_DOLLY_PAN;break;case Dr.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=Ep.TOUCH_DOLLY_ROTATE;break;default:this.state=Ep.NONE}break;default:this.state=Ep.NONE}this.state!==Ep.NONE&&this.dispatchEvent(yp)}function Lp(e){switch(this._trackPointer(e),this.state){case Ep.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case Ep.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case Ep.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case Ep.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=Ep.NONE}}function Rp(e){this.enabled!==!1&&e.preventDefault()}function zp(e){e.key===`Control`&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}function Bp(e){e.key===`Control`&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}var Vp={wood:{label:`木地板`,base:`#c9a978`,line:`#8a6a44`,mode:`plank`},tile:{label:`瓷砖`,base:`#d8d6d0`,line:`#a9a69f`,mode:`grid`},stone:{label:`水磨石`,base:`#cfcbc2`,line:`#9a948a`,mode:`speckle`},carpet:{label:`地毯`,base:`#b9a99b`,line:`#a1907f`,mode:`weave`}};function Hp(e){let t=Vp[e];if(!t)return null;let n=document.createElement(`canvas`);n.width=256,n.height=256;let r=n.getContext(`2d`);if(r.fillStyle=t.base,r.fillRect(0,0,256,256),r.strokeStyle=t.line,t.mode===`plank`)for(let e=0;e<256;e+=32){r.globalAlpha=.45,r.beginPath(),r.moveTo(0,e),r.lineTo(256,e),r.stroke();for(let t=e/32%2?32:0;t<256;t+=64)r.globalAlpha=.25,r.beginPath(),r.moveTo(t,e),r.lineTo(t,e+32),r.stroke()}else if(t.mode===`grid`){r.globalAlpha=.5;for(let e=0;e<=256;e+=64)r.beginPath(),r.moveTo(e,0),r.lineTo(e,256),r.stroke(),r.beginPath(),r.moveTo(0,e),r.lineTo(256,e),r.stroke()}else for(let e=0;e<900;e+=1)r.globalAlpha=.12+e%7*.02,r.fillStyle=t.line,r.fillRect(e*37%256,e*71%256,2,2);r.globalAlpha=1;let i=new Ic(n);return i.wrapS=i.wrapT=Or,i.repeat.set(3,3),i.anisotropy=4,i}var Up=44,Wp=.1,Gp=[`#e8e2d8`,`#ded6c8`,`#dbe3e0`,`#e6dfe9`,`#e9e2cf`],Kp=[{kind:`sofa`,label:`沙发`,w:2.2,d:.9,h:.8,color:`#8a6b52`},{kind:`bed`,label:`床`,w:1.8,d:2,h:.6,color:`#b9b2a6`},{kind:`table`,label:`桌子`,w:1.4,d:.8,h:.75,color:`#9a7b4f`},{kind:`chair`,label:`椅子`,w:.5,d:.5,h:.9,color:`#7d6a55`},{kind:`cabinet`,label:`柜子`,w:1.2,d:.45,h:2,color:`#8e8577`},{kind:`rug`,label:`地毯`,w:2.4,d:1.6,h:.02,color:`#a89484`},{kind:`plant`,label:`绿植`,w:.5,d:.5,h:1.1,color:`#4c6b4a`},{kind:`door`,label:`门`,w:.9,d:.1,h:2,color:`#6f5a45`},{kind:`window`,label:`窗`,w:1.4,d:.1,h:1.2,color:`#9fc6d8`}],qp=()=>Math.random().toString(36).slice(2,8),Jp=(e,t=Wp)=>Math.round(e/t)*t,Yp=e=>Math.round(e*100)/100;function Xp(){var e,t,n,r,i,a,o,s,c,l;let[u,d]=(0,U.useState)({name:`我的空间`,rooms:[],items:[]}),[f,p]=(0,U.useState)(null),[h,g]=(0,U.useState)(`room`),[v,y]=(0,U.useState)(`sofa`),[b,x]=(0,U.useState)(`3000`),[S,C]=(0,U.useState)(``),[w,T]=(0,U.useState)(!1),E=(0,U.useRef)([]),D=(0,U.useRef)([]),O=(0,U.useRef)(null),A=(0,U.useRef)(null),j=_(`scene3d-list`,()=>m(`/api/scene3d/list`)),M=(0,U.useCallback)(e=>{d(t=>(E.current.push(t),E.current.length>50&&E.current.shift(),D.current=[],e))},[]),N=()=>{let e=E.current.pop();e&&(d(t=>(D.current.push(t),e)),p(null))},P=()=>{let e=D.current.pop();e&&d(t=>(E.current.push(t),e))};(0,U.useEffect)(()=>{let e=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()===`z`){e.preventDefault(),e.shiftKey?P():N();return}if(e.key===`Delete`||e.key===`Backspace`){if(!f)return;e.preventDefault(),M({...u,rooms:u.rooms.filter(e=>f.type!==`room`||e.id!==f.id),items:u.items.filter(e=>f.type!==`item`||e.id!==f.id)}),p(null)}e.key.toLowerCase()===`r`&&(f==null?void 0:f.type)===`item`&&M({...u,items:u.items.map(e=>e.id===f.id?{...e,rot:(e.rot+90)%360}:e)});let t=e.shiftKey?.5:.1,n=(t,n)=>{f&&(e.preventDefault(),f.type===`room`?M({...u,rooms:u.rooms.map(e=>e.id===f.id?{...e,x:Yp(e.x+t),z:Yp(e.z+n)}:e)}):M({...u,items:u.items.map(e=>e.id===f.id?{...e,x:Yp(e.x+t),z:Yp(e.z+n)}:e)}))};e.key===`ArrowLeft`&&n(-t,0),e.key===`ArrowRight`&&n(t,0),e.key===`ArrowUp`&&n(0,-t),e.key===`ArrowDown`&&n(0,t)};return window.addEventListener(`keydown`,e),()=>window.removeEventListener(`keydown`,e)},[u,f,M]);let F=(0,U.useMemo)(()=>{let e=u.rooms.reduce((e,t)=>e+t.w*t.d,0),t=Number(b)||0;return{area:Yp(e),cost:Math.round(e*t)}},[u.rooms,b]);(0,U.useEffect)(()=>{let e=O.current;if(!e)return;let t=e.getContext(`2d`);if(!t)return;let n=Math.min(2,window.devicePixelRatio||1),r=e.clientWidth,i=e.clientHeight;e.width=r*n,e.height=i*n,t.setTransform(n,0,0,n,0,0),t.clearRect(0,0,r,i);let a=(e,t)=>({X:e*Up,Y:t*Up});t.strokeStyle=`rgba(140,150,165,0.12)`;for(let e=0;e*Up<r;e+=1)t.beginPath(),t.moveTo(e*Up,0),t.lineTo(e*Up,i),t.stroke();for(let e=0;e*Up<i;e+=1)t.beginPath(),t.moveTo(0,e*Up),t.lineTo(r,e*Up),t.stroke();for(let e of u.walls||[]){let n=a(e.x1,e.z1),r=a(e.x2,e.z2),i=(f==null?void 0:f.type)===`room`&&f.id===e.id;t.strokeStyle=i?`#2f81f7`:e.loadBearing?`#6a6155`:`#8a94a6`,t.lineWidth=i?4:Math.max(2,e.thick*Up),t.beginPath(),t.moveTo(n.X,n.Y),t.lineTo(r.X,r.Y),t.stroke()}for(let e of u.rooms){let n=a(e.x,e.z),r=(f==null?void 0:f.type)===`room`&&f.id===e.id;t.fillStyle=e.color,t.globalAlpha=r?.75:.5,t.fillRect(n.X,n.Y,e.w*Up,e.d*Up),t.globalAlpha=1,t.strokeStyle=r?`#2f81f7`:`rgba(90,100,120,0.9)`,t.lineWidth=r?2.5:1.5,t.strokeRect(n.X,n.Y,e.w*Up,e.d*Up),t.fillStyle=`rgba(40,45,55,0.85)`,t.font=`11px system-ui`,t.fillText(`${e.name} ${(e.w*e.d).toFixed(1)}㎡`,n.X+6,n.Y+15),r&&(t.fillStyle=`#2f81f7`,t.fillRect(n.X+e.w*Up-7,n.Y+e.d*Up-7,10,10))}for(let e of u.items){var o;let n=a(e.x,e.z),r=(e.rot%180==0?e.w:e.d)*Up,i=(e.rot%180==0?e.d:e.w)*Up,s=(f==null?void 0:f.type)===`item`&&f.id===e.id;t.fillStyle=e.color,t.globalAlpha=e.kind===`rug`?.5:.9,t.fillRect(n.X,n.Y,r,i),t.globalAlpha=1,t.strokeStyle=s?`#2f81f7`:`rgba(40,45,55,0.7)`,t.lineWidth=s?2.5:1,t.strokeRect(n.X,n.Y,r,i),t.fillStyle=`rgba(255,255,255,0.9)`,t.font=`9px system-ui`;let c=((o=Kp.find(t=>t.kind===e.kind))==null?void 0:o.label)||e.kind;r>26&&i>16&&t.fillText(c,n.X+3,n.Y+11)}},[u,f]);let I=e=>{let t=e.currentTarget.getBoundingClientRect();return{x:(e.clientX-t.left)/Up,z:(e.clientY-t.top)/Up}},L=(e,t)=>{for(let n=u.items.length-1;n>=0;--n){let r=u.items[n],i=r.rot%180==0?r.w:r.d,a=r.rot%180==0?r.d:r.w;if(e>=r.x&&e<=r.x+i&&t>=r.z&&t<=r.z+a)return{type:`item`,id:r.id}}for(let n=u.rooms.length-1;n>=0;--n){let r=u.rooms[n];if(e>=r.x&&e<=r.x+r.w&&t>=r.z&&t<=r.z+r.d)return{type:`room`,id:r.id}}return null},ee=e=>{let t=I(e);if(h===`place`){let e=Kp.find(e=>e.kind===v);M({...u,items:[...u.items,{id:qp(),kind:v,x:Jp(t.x),z:Jp(t.z),w:e.w,d:e.d,h:e.h,rot:0,color:e.color}]});return}let n=L(t.x,t.z);if(p(n),!n){A.current={kind:h===`wall`?`newwall`:`new`,x0:t.x,z0:t.z};return}if(n.type===`room`){let e=u.rooms.find(e=>e.id===n.id),r=t.x>e.x+e.w-.35&&t.z>e.z+e.d-.35;A.current={kind:r?`resize`:`move`,type:`room`,id:n.id,x0:t.x,z0:t.z,orig:{...e}}}else{let e=u.items.find(e=>e.id===n.id);A.current={kind:`move`,type:`item`,id:n.id,x0:t.x,z0:t.z,orig:{...e}}}},ne=e=>{let t=A.current;if(!t)return;let n=I(e);if(t.kind===`new`||t.kind===`newwall`)return;let r=Jp(n.x-t.x0),i=Jp(n.z-t.z0);t.type===`room`?d(e=>({...e,rooms:e.rooms.map(e=>{if(e.id!==t.id)return e;if(t.kind===`resize`)return{...e,w:Math.max(.5,Jp(t.orig.w+r)),d:Math.max(.5,Jp(t.orig.d+i))};let n=Math.max(0,Jp(t.orig.x+r)),a=Math.max(0,Jp(t.orig.z+i));return{...e,x:n,z:a}})})):d(e=>({...e,items:e.items.map(e=>e.id===t.id?{...e,x:Math.max(0,Jp(t.orig.x+r)),z:Math.max(0,Jp(t.orig.z+i))}:e)}))},R=e=>{let t=A.current;if(A.current=null,t){if(t.kind===`newwall`){let n=I(e);if(Math.hypot(Jp(n.x)-t.x0,Jp(n.z)-t.z0)<.3)return;M({...u,walls:[...u.walls||[],{id:qp(),x1:Yp(t.x0),z1:Yp(t.z0),x2:Yp(Jp(n.x)),z2:Yp(Jp(n.z)),thick:.12,h:2.8,loadBearing:!1}]});return}if(t.kind===`new`){let n=I(e),r=Math.min(Jp(t.x0),Jp(n.x)),i=Math.min(Jp(t.z0),Jp(n.z)),a=Math.max(.5,Jp(Math.abs(n.x-t.x0))),o=Math.max(.5,Jp(Math.abs(n.z-t.z0)));if(a<.6||o<.6)return;M({...u,rooms:[...u.rooms,{id:qp(),name:`房间${u.rooms.length+1}`,x:r,z:i,w:a,d:o,h:2.8,color:Gp[u.rooms.length%Gp.length]}]});return}M(u)}},re=e=>{f&&M({...u,rooms:f.type===`room`?u.rooms.map(t=>t.id===f.id?{...t,...e}:t):u.rooms,items:f.type===`item`?u.items.map(t=>t.id===f.id?{...t,...e}:t):u.items})},ie=()=>{if((f==null?void 0:f.type)!==`room`){C(`先选中一个房间`);return}let e=u.rooms.find(e=>e.id===f.id);if(!e)return;let t=.15,n=u.rooms.find(n=>n.id!==e.id&&(Math.abs(e.x+e.w-n.x)<=t||Math.abs(n.x+n.w-e.x)<=t||Math.abs(e.z+e.d-n.z)<=t||Math.abs(n.z+n.d-e.z)<=t));if(!n){C(`没有相邻的房间可合并`);return}let r=Math.min(e.x,n.x),i=Math.min(e.z,n.z),a=Math.max(e.x+e.w,n.x+n.w)-r,o=Math.max(e.z+e.d,n.z+n.d)-i;M({...u,rooms:[...u.rooms.filter(e=>e.id!==n.id).map(t=>t.id===e.id?{...t,x:r,z:i,w:Yp(a),d:Yp(o)}:t)]}),C(`已合并：${e.name} + ${n.name}`)},ae=()=>{if((f==null?void 0:f.type)!==`room`){C(`先选中一个房间`);return}let e=u.rooms.find(e=>e.id===f.id);if(!e)return;let t=e.w>=e.d;if((t?e.w:e.d)/2<.5){C(`太窄了，拆不开`);return}let n=Yp((t?e.w:e.d)/2),r=t?{...e,id:qp(),name:`${e.name}B`,x:Yp(e.x+n),w:Yp(e.w-n)}:{...e,id:qp(),name:`${e.name}B`,z:Yp(e.z+n),d:Yp(e.d-n)},i=t?{...e,w:n,name:`${e.name}A`}:{...e,d:n,name:`${e.name}A`};M({...u,rooms:u.rooms.map(t=>t.id===e.id?i:t).concat([r])}),C(`已拆分`)},oe=async()=>{let e=await m(`/api/scene3d/save`,{method:`POST`,body:{plan:u}}).catch(e=>({ok:!1,error:e==null?void 0:e.message}));C(e!=null&&e.ok?`已保存：${e.name}`:`保存失败：${(e==null?void 0:e.error)||`未知`}`),e!=null&&e.ok&&j.mutate()},se=async()=>{let e=await m(`/api/scene3d/export`,{method:`POST`,body:{plan:u,pricePerSqm:Number(b)||0}}).catch(e=>({ok:!1,error:e==null?void 0:e.message}));C(e!=null&&e.ok?`已导出：${e.file}（${(e.bytes/1024).toFixed(0)} KB）`:`导出失败：${(e==null?void 0:e.error)||`未知`}`)},ce=()=>{let e=O.current;if(!e)return;let t=document.createElement(`a`);t.href=e.toDataURL(`image/png`),t.download=`${u.name||`户型`}-平面图.png`,t.click()},le=async e=>{let t=await m(`/api/scene3d/plan?name=${encodeURIComponent(e)}`).catch(()=>null);t!=null&&t.plan&&(M(t.plan),C(`已载入：${e}`))};return(0,W.jsxs)(`div`,{className:`grid gap-4 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]`,children:[(0,W.jsxs)(`section`,{className:`panel p-3 space-y-3`,children:[(0,W.jsxs)(`div`,{className:`flex flex-wrap items-center gap-1.5`,children:[(0,W.jsx)(`input`,{value:u.name,onChange:e=>d(t=>({...t,name:e.target.value})),className:`min-w-0 flex-1 rounded-pi-md border border-pi-border-soft bg-pi-bg2 px-2 py-1.5 text-[13px]`,placeholder:`空间名`}),(0,W.jsx)(`button`,{type:`button`,onClick:()=>g(`room`),className:`min-h-8 px-2 rounded-pi-md text-[12px] ${h===`room`?`bg-pi-accent text-pi-on-accent`:`text-pi-dim`}`,children:`画房间`}),(0,W.jsx)(`button`,{type:`button`,onClick:()=>g(`place`),className:`min-h-8 px-2 rounded-pi-md text-[12px] ${h===`place`?`bg-pi-accent text-pi-on-accent`:`text-pi-dim`}`,children:`摆家具`}),(0,W.jsx)(`button`,{type:`button`,onClick:()=>g(`wall`),className:`min-h-8 px-2 rounded-pi-md text-[12px] ${h===`wall`?`bg-pi-accent text-pi-on-accent`:`text-pi-dim`}`,children:`画墙`})]}),h===`place`&&(0,W.jsx)(`div`,{className:`flex flex-wrap gap-1`,children:Kp.map(e=>(0,W.jsx)(`button`,{type:`button`,onClick:()=>y(e.kind),className:`text-[11px] min-h-7 px-2 rounded ${v===e.kind?`bg-pi-accent text-pi-on-accent`:`bg-pi-bg3 text-pi-dim`}`,children:e.label},e.kind))}),(0,W.jsx)(`canvas`,{ref:O,onPointerDown:ee,onPointerMove:ne,onPointerUp:R,className:`w-full rounded-pi-md border border-pi-border-soft bg-pi-bg2 touch-none`,style:{height:380}}),(0,W.jsx)(`p`,{className:`text-[11px] text-pi-dim2`,children:`拖动移动 · 右下角小方块改尺寸 · R 旋转 · Delete 删除 · 方向键微调 · Ctrl+Z 撤销`}),(0,W.jsxs)(`div`,{className:`flex flex-wrap items-center gap-2 text-[12px] text-pi-dim2`,children:[(0,W.jsxs)(`span`,{children:[`面积 `,F.area,` ㎡`]}),(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`单价¥`,(0,W.jsx)(`input`,{value:b,onChange:e=>x(e.target.value),className:`w-16 rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`})]}),(0,W.jsxs)(`span`,{children:[`估算 ¥`,F.cost.toLocaleString()]})]}),(0,W.jsxs)(`div`,{className:`flex flex-wrap gap-1.5`,children:[(0,W.jsxs)(`button`,{type:`button`,onClick:N,title:`撤销`,className:`inline-flex items-center gap-1 min-h-8 px-2 rounded-pi-md bg-pi-bg3 text-[12px]`,children:[(0,W.jsx)(Te,{className:`w-3.5 h-3.5`}),`撤销`]}),(0,W.jsxs)(`button`,{type:`button`,onClick:P,title:`重做`,className:`inline-flex items-center gap-1 min-h-8 px-2 rounded-pi-md bg-pi-bg3 text-[12px]`,children:[(0,W.jsx)(Ce,{className:`w-3.5 h-3.5`}),`重做`]}),(0,W.jsxs)(`button`,{type:`button`,onClick:()=>void oe(),className:`inline-flex items-center gap-1 min-h-8 px-2 rounded-pi-md bg-pi-bg3 text-[12px]`,children:[(0,W.jsx)(k,{className:`w-3.5 h-3.5`}),`保存`]}),(0,W.jsxs)(`button`,{type:`button`,onClick:()=>void se(),className:`inline-flex items-center gap-1 min-h-8 px-2 rounded-pi-md bg-pi-bg3 text-[12px]`,children:[(0,W.jsx)(_e,{className:`w-3.5 h-3.5`}),`导出 HTML`]}),(0,W.jsxs)(`button`,{type:`button`,onClick:ce,className:`inline-flex items-center gap-1 min-h-8 px-2 rounded-pi-md bg-pi-bg3 text-[12px]`,children:[(0,W.jsx)(ue,{className:`w-3.5 h-3.5`}),`平面图 PNG`]}),(0,W.jsx)(`button`,{type:`button`,onClick:ie,className:`inline-flex items-center gap-1 min-h-8 px-2 rounded-pi-md bg-pi-bg3 text-[12px]`,children:`合并选中`}),(0,W.jsx)(`button`,{type:`button`,onClick:ae,className:`inline-flex items-center gap-1 min-h-8 px-2 rounded-pi-md bg-pi-bg3 text-[12px]`,children:`拆分选中`}),(0,W.jsxs)(`button`,{type:`button`,onClick:()=>T(e=>!e),className:`inline-flex items-center gap-1 min-h-8 px-2 rounded-pi-md text-[12px] ${w?`bg-pi-accent text-pi-on-accent`:`bg-pi-bg3`}`,children:[(0,W.jsx)(xe,{className:`w-3.5 h-3.5`}),w?`退出漫游`:`第一人称`]})]}),f&&(0,W.jsxs)(`div`,{className:`rounded-pi-md border border-pi-border-soft p-2 space-y-1.5`,children:[(0,W.jsxs)(`div`,{className:`flex items-center justify-between text-[12px]`,children:[(0,W.jsx)(`span`,{className:`text-pi-text`,children:f.type===`room`?`房间`:`家具`}),(0,W.jsxs)(`button`,{type:`button`,onClick:()=>{d(e=>({...e,rooms:e.rooms.filter(e=>f.type!==`room`||e.id!==f.id),items:e.items.filter(e=>f.type!==`item`||e.id!==f.id)})),p(null)},className:`text-pi-red inline-flex items-center gap-1 text-[11px]`,children:[(0,W.jsx)(te,{className:`w-3 h-3`}),`删除`]})]}),f.type===`room`?(0,W.jsxs)(`div`,{className:`grid grid-cols-2 gap-1.5 text-[11px]`,children:[(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`名`,(0,W.jsx)(`input`,{value:((e=u.rooms.find(e=>e.id===f.id))==null?void 0:e.name)||``,onChange:e=>re({name:e.target.value}),className:`w-full rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`})]}),(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`层高`,(0,W.jsx)(`input`,{type:`number`,step:`0.1`,value:((t=u.rooms.find(e=>e.id===f.id))==null?void 0:t.h)??2.8,onChange:e=>re({h:Number(e.target.value)}),className:`w-full rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`})]}),(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`宽`,(0,W.jsx)(`input`,{type:`number`,step:`0.1`,value:((n=u.rooms.find(e=>e.id===f.id))==null?void 0:n.w)??4,onChange:e=>re({w:Math.max(.5,Number(e.target.value))}),className:`w-full rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`})]}),(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`深`,(0,W.jsx)(`input`,{type:`number`,step:`0.1`,value:((r=u.rooms.find(e=>e.id===f.id))==null?void 0:r.d)??3,onChange:e=>re({d:Math.max(.5,Number(e.target.value))}),className:`w-full rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`})]}),(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`地面材质`,(0,W.jsx)(`select`,{value:((i=u.rooms.find(e=>e.id===f.id))==null?void 0:i.floor)||`wood`,onChange:e=>re({floor:e.target.value}),className:`w-full rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`,children:Object.entries(Vp).map(([e,t])=>(0,W.jsx)(`option`,{value:e,children:t.label},e))})]})]}):(0,W.jsxs)(`div`,{className:`grid grid-cols-2 gap-1.5 text-[11px]`,children:[(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`宽`,(0,W.jsx)(`input`,{type:`number`,step:`0.1`,value:((a=u.items.find(e=>e.id===f.id))==null?void 0:a.w)??1,onChange:e=>re({w:Math.max(.2,Number(e.target.value))}),className:`w-full rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`})]}),(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`深`,(0,W.jsx)(`input`,{type:`number`,step:`0.1`,value:((o=u.items.find(e=>e.id===f.id))==null?void 0:o.d)??1,onChange:e=>re({d:Math.max(.2,Number(e.target.value))}),className:`w-full rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`})]}),(0,W.jsxs)(`label`,{className:`flex items-center gap-1`,children:[`高`,(0,W.jsx)(`input`,{type:`number`,step:`0.1`,value:((s=u.items.find(e=>e.id===f.id))==null?void 0:s.h)??1,onChange:e=>re({h:Math.max(.05,Number(e.target.value))}),className:`w-full rounded border border-pi-border-soft bg-pi-bg2 px-1 py-0.5`})]}),(0,W.jsxs)(`button`,{type:`button`,onClick:()=>{var e;return re({rot:((((e=u.items.find(e=>e.id===f.id))==null?void 0:e.rot)||0)+90)%360})},className:`inline-flex items-center justify-center gap-1 rounded bg-pi-bg3 text-[11px]`,children:[(0,W.jsx)(we,{className:`w-3 h-3`}),`旋转 90°`]})]})]}),S&&(0,W.jsx)(`p`,{className:`text-[12px] text-pi-text break-all`,children:S}),(((c=j.data)==null?void 0:c.items)||[]).length>0&&(0,W.jsx)(`div`,{className:`border-t border-pi-border-soft pt-2 flex flex-wrap gap-1`,children:(((l=j.data)==null?void 0:l.items)||[]).slice(0,8).map(e=>(0,W.jsx)(`button`,{type:`button`,onClick:()=>void le(e.name),className:`text-[11px] px-2 py-1 rounded bg-pi-bg3 text-pi-dim hover:text-pi-text`,children:e.name},e.name))})]}),(0,W.jsx)(`section`,{className:`panel p-0 overflow-hidden`,style:{minHeight:520},children:(0,W.jsx)(Zp,{plan:u,selected:f,firstPerson:w,onExitFirstPerson:()=>T(!1)})})]})}function Zp({plan:e,selected:t,firstPerson:n,onExitFirstPerson:r}){let i=(0,U.useRef)(null),a=(0,U.useRef)({keys:{}});return(0,U.useEffect)(()=>{let r=i.current;if(!r)return;let o=new qo;o.background=new Q(`#12161f`);let s=new Ol(60,r.clientWidth/Math.max(1,r.clientHeight),.05,500),c=new _p({antialias:!0});c.setPixelRatio(Math.min(2,window.devicePixelRatio||1)),c.setSize(r.clientWidth,r.clientHeight),c.shadowMap.enabled=!0,r.appendChild(c.domElement);let l=e.rooms.length?e.rooms:[{id:`p`,name:`样板`,x:0,z:0,w:6,d:4,h:2.8,color:`#e8e2d8`}],u=Math.min(...l.map(e=>e.x)),d=Math.max(...l.map(e=>e.x+e.w)),f=Math.min(...l.map(e=>e.z)),p=Math.max(...l.map(e=>e.z+e.d)),m=(u+d)/2,h=(f+p)/2,g=new zo;o.add(g);for(let n of l){let r=(t==null?void 0:t.type)===`room`&&t.id===n.id,i=new uc(new Bc(n.w,.06,n.d),new Qc({color:new Q(`#ffffff`),map:Hp(n.floor||`wood`)||void 0,roughness:.95,emissive:r?new Q(`#1b3a5c`):new Q(`#000000`)}));i.position.set(n.x+n.w/2-m,-.03,n.z+n.d/2-h),i.receiveShadow=!0,g.add(i);let a=n.h,o=new Qc({color:new Q(`#cfc7b8`),roughness:.9,transparent:!0,opacity:r?.35:.5}),s=Qp(n,e.items),c=[{side:`N`,len:n.w,place:(e,t,r,i)=>l((e+t)/2+n.x-m,r+i/2,n.z-h,t-e,i,.06)},{side:`S`,len:n.w,place:(e,t,r,i)=>l((e+t)/2+n.x-m,r+i/2,n.z+n.d-h,t-e,i,.06)},{side:`W`,len:n.d,place:(e,t,r,i)=>l(n.x-m,r+i/2,(e+t)/2+n.z-h,.06,i,t-e)},{side:`E`,len:n.d,place:(e,t,r,i)=>l(n.x+n.w-m,r+i/2,(e+t)/2+n.z-h,.06,i,t-e)}];function l(e,t,n,r,i,a){let s=new uc(new Bc(r,i,a),o);s.position.set(e,t,n),s.castShadow=!0,s.receiveShadow=!0,g.add(s)}for(let e of c){let t=s.filter(t=>t.side===e.side);for(let n of $p(e.len,a,t))e.place(n.from,n.to,n.y,n.h)}}for(let t of e.walls||[]){let e=Math.hypot(t.x2-t.x1,t.z2-t.z1);if(e<.05)continue;let n=new uc(new Bc(e,t.h,Math.max(.06,t.thick)),new Qc({color:new Q(t.loadBearing?`#b9b2a4`:`#cfc7b8`),roughness:.85}));n.position.set((t.x1+t.x2)/2-m,t.h/2,(t.z1+t.z2)/2-h),n.rotation.y=-Math.atan2(t.z2-t.z1,t.x2-t.x1),n.castShadow=!0,n.receiveShadow=!0,g.add(n)}for(let n of e.items){let e=em[n.kind]||null,r=(t==null?void 0:t.type)===`item`&&t.id===n.id,i=new zo;i.position.set(n.x-m,0,n.z-h),i.rotation.y=-(n.rot*Math.PI)/180;let a=new Q(n.color);if(e)for(let t of e){let e=t.c===`seat`?a:t.c===`back`?a.clone().multiplyScalar(.85):t.c===`leg`?a.clone().multiplyScalar(.6):t.c===`top`?a.clone().multiplyScalar(1.1):t.c===`soft`?a.clone().offsetHSL(0,-.1,.12):a,r=t.c===`top`?.25:n.kind===`cabinet`?.35:.75,o=new uc(new Bc(t.w,t.h,t.d),new Qc({color:e,roughness:r,metalness:t.c===`top`?.15:.05}));if(o.position.set(t.x+t.w/2,t.y+t.h/2,t.z+t.d/2),o.castShadow=!0,i.add(o),n.kind===`cabinet`&&t.c===`seat`)for(let e=.6;e<t.w-.1;e+=.6){let n=new uc(new Bc(.012,t.h*.92,.01),new Qs({color:`#3a3229`}));n.position.set(t.x+e,t.y+t.h/2,t.z+t.d+.006),i.add(n)}}else{let e=new uc(new Bc(n.w,n.h,n.d),new Qc({color:a,roughness:.7}));e.position.set(n.w/2,n.h/2,n.d/2),e.castShadow=!0,i.add(e)}if(r){let e=new uc(new Bc(n.w+.06,n.h+.06,n.d+.06),new Qs({color:new Q(`#2f81f7`),wireframe:!0}));e.position.set(n.w/2,n.h/2,n.d/2),i.add(e)}g.add(i)}try{let e=new Cu(c),t=new qo;t.background=new Q(`#3a4152`);let n=new uc(new Bc(12,6,12),new Qs({color:`#dfe6f2`,side:1}));t.add(n);let r=new uc(new Vc(6,2),new Qs({color:`#ffffff`}));r.position.set(0,2.9,-5.9),t.add(r),o.environment=e.fromScene(t,.04).texture,e.dispose()}catch{}o.add(new gl(16777215,2238003,.9));let _=new jl(16777215,1.1);_.position.set(8,14,6),_.castShadow=!0,_.shadow.mapSize.set(1024,1024),_.shadow.camera.left=-20,_.shadow.camera.right=20,_.shadow.camera.top=20,_.shadow.camera.bottom=-20,o.add(_);let v=new Xl(40,40,2764864,1909296);v.position.set(0,.001,0),o.add(v);let y=new Op(s,c.domElement);y.enableDamping=!0,y.dampingFactor=.08,y.maxPolarAngle=Math.PI/2.05;let b=Math.max(6,Math.max(d-u,p-f));s.position.set(b*.9,b*.85,b*1.1),y.target.set(0,1.1,0),y.update();let x=a.current;x.camera=s,x.controls=y;let S=e=>{x.keys[e.key.toLowerCase()]=e.type===`keydown`,n&&[`w`,`a`,`s`,`d`].includes(e.key.toLowerCase())&&e.preventDefault()};window.addEventListener(`keydown`,S),window.addEventListener(`keyup`,S);let C=Math.PI,w=0,T=e=>{!n||!x.dragging||(C-=e.movementX*.0025,w=Math.max(-1.2,Math.min(1.2,w-e.movementY*.0025)))},E=()=>{x.dragging=!0},D=()=>{x.dragging=!1};c.domElement.addEventListener(`pointerdown`,E),window.addEventListener(`pointerup`,D),window.addEventListener(`pointermove`,T);let O=0,k=new Jl,A=()=>{let e=k.getDelta();if(n){s.rotation.order=`YXZ`,s.rotation.y=C,s.rotation.x=w;let t=(x.keys.shift?6:3)*e,n=new X(-Math.sin(C),0,-Math.cos(C)),r=new X(Math.cos(C),0,-Math.sin(C));x.keys.w&&s.position.addScaledVector(n,t),x.keys.s&&s.position.addScaledVector(n,-t),x.keys.a&&s.position.addScaledVector(r,-t),x.keys.d&&s.position.addScaledVector(r,t),s.position.y=1.6}else y.update();c.render(o,s),O=requestAnimationFrame(A)};A();let j=()=>{let e=r.clientWidth,t=r.clientHeight;!e||!t||(s.aspect=e/t,s.updateProjectionMatrix(),c.setSize(e,t))};return window.addEventListener(`resize`,j),()=>{cancelAnimationFrame(O),window.removeEventListener(`resize`,j),window.removeEventListener(`keydown`,S),window.removeEventListener(`keyup`,S),window.removeEventListener(`pointerup`,D),window.removeEventListener(`pointermove`,T),c.domElement.removeEventListener(`pointerdown`,E),y.dispose(),c.dispose(),r.innerHTML=``}},[e,t,n]),(0,W.jsxs)(`div`,{className:`relative w-full`,style:{height:520},children:[(0,W.jsx)(`div`,{ref:i,className:`w-full h-full`}),n&&(0,W.jsxs)(`div`,{className:`absolute left-2 bottom-2 flex items-center gap-2 rounded bg-black/50 px-2 py-1 text-[11px] text-white/80`,children:[`WASD 移动（Shift 加速）· 拖动转头`,(0,W.jsx)(`button`,{type:`button`,className:`underline`,onClick:r,children:`退出`})]})]})}function Qp(e,t){let n=.3,r=[];for(let i of t){if(i.kind!==`door`&&i.kind!==`window`)continue;let t=i.rot%180==0?i.w:i.d,a=i.rot%180==0?i.d:i.w,o=i.x+t/2,s=i.kind===`window`?.9:0,c=i.kind===`window`?1.2:2;Math.abs(i.z-e.z)<=n?r.push({side:`N`,at:o-e.x,len:Math.min(t,e.w),kind:i.kind,sill:s,height:c}):Math.abs(i.z+a-(e.z+e.d))<=n?r.push({side:`S`,at:o-e.x,len:Math.min(t,e.w),kind:i.kind,sill:s,height:c}):Math.abs(i.x-e.x)<=n?r.push({side:`W`,at:i.z+a/2-e.z,len:Math.min(a,e.d),kind:i.kind,sill:s,height:c}):Math.abs(i.x+t-(e.x+e.w))<=n&&r.push({side:`E`,at:i.z+a/2-e.z,len:Math.min(a,e.d),kind:i.kind,sill:s,height:c})}return r}function $p(e,t,n){let r=n.map(t=>({from:Math.max(0,t.at-t.len/2),to:Math.min(e,t.at+t.len/2),...t})).sort((e,t)=>e.from-t.from),i=[],a=0;for(let e of r){e.from>a&&i.push({from:a,to:e.from,y:0,h:t}),e.sill>0&&i.push({from:e.from,to:e.to,y:0,h:Math.min(e.sill,t)});let n=e.sill+e.height;n<t&&i.push({from:e.from,to:e.to,y:n,h:t-n}),a=Math.max(a,e.to)}return a<e&&i.push({from:a,to:e,y:0,h:t}),i.filter(e=>e.to-e.from>.01&&e.h>.01)}var em={sofa:[{x:0,y:0,z:0,w:2.2,h:.45,d:.9,c:`seat`},{x:0,y:.45,z:.72,w:2.2,h:.35,d:.18,c:`back`},{x:0,y:0,z:0,w:.18,h:.6,d:.9,c:`back`},{x:2.02,y:0,z:0,w:.18,h:.6,d:.9,c:`back`}],bed:[{x:0,y:0,z:0,w:1.8,h:.35,d:2,c:`seat`},{x:0,y:.35,z:0,w:1.8,h:.22,d:1.5,c:`soft`},{x:0,y:0,z:1.9,w:1.8,h:.9,d:.1,c:`back`}],table:[{x:0,y:.68,z:0,w:1.4,h:.07,d:.8,c:`top`},{x:.05,y:0,z:.05,w:.08,h:.68,d:.08,c:`leg`},{x:1.27,y:0,z:.05,w:.08,h:.68,d:.08,c:`leg`},{x:.05,y:0,z:.67,w:.08,h:.68,d:.08,c:`leg`},{x:1.27,y:0,z:.67,w:.08,h:.68,d:.08,c:`leg`}],chair:[{x:0,y:.42,z:0,w:.5,h:.06,d:.5,c:`top`},{x:0,y:.48,z:.44,w:.5,h:.42,d:.06,c:`back`}],cabinet:[{x:0,y:0,z:0,w:1.2,h:2,d:.45,c:`seat`}],rug:[{x:0,y:0,z:0,w:2.4,h:.02,d:1.6,c:`soft`}],plant:[{x:.18,y:0,z:.18,w:.14,h:.35,d:.14,c:`leg`},{x:0,y:.35,z:0,w:.5,h:.75,d:.5,c:`soft`}],door:[{x:0,y:0,z:0,w:.9,h:2,d:.1,c:`seat`}],window:[{x:0,y:.9,z:0,w:1.4,h:1.2,d:.1,c:`soft`}]},tm={video:`视频`,deck:`演示稿`,image:`图片`,code:`代码`},nm={video:`交付/宣传片-v3.mp4`,deck:`workshop-out/ppthtml-xxx`,image:`生成物/图片/xx.png`,code:`scripts/xx.mjs`},rm=e=>{if(!e)return``;let t=new Date(e);return Number.isNaN(t.getTime())?``:`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,`0`)}-${String(t.getDate()).padStart(2,`0`)} ${String(t.getHours()).padStart(2,`0`)}:${String(t.getMinutes()).padStart(2,`0`)}`},im={passed:`修正后通过`,max_rounds:`两轮已用完，仍有问题`,budget:`超出预算，已立即停止`,no_change:`没有可自动修正的改动`,fixer_error:`自动修正器出错`,check_error:`修正后复检出错`,stopped:`已停止`,no_auto_fixer:`该类型没有内置自动修正器`},am=e=>im[e||``]||e||`已停止`;function om(e){let t=[];return e.timeStart==null?e.timepoint&&t.push(`时间点 ${e.timepoint}`):t.push(`时间点 ${e.timepoint||``}${e.timeEnd==null?``:`–${Number(e.timeEnd).toFixed(1)}s`}`),e.page&&t.push(`第 ${e.page} 页`),e.file&&t.push(`文件 ${e.file}`),e.line&&t.push(`第 ${e.line} 行`),[...new Set(t)].join(` · `)}function sm({issues:e}){return e.length?(0,W.jsx)(`ul`,{className:`space-y-1.5`,children:e.map((e,t)=>(0,W.jsxs)(`li`,{className:`rounded-pi-md border border-pi-border-soft p-2.5 text-sm`,children:[(0,W.jsxs)(`div`,{className:`flex flex-wrap items-center gap-2`,children:[(0,W.jsx)(`span`,{className:`text-[11px] px-1.5 py-0.5 rounded-pi-pill border ${e.severity===`error`?`border-pi-danger/40 text-pi-danger`:`border-pi-warning/50 text-pi-text`}`,children:e.severity===`error`?`错误`:`提醒`}),(0,W.jsx)(`code`,{className:`text-[11px] text-pi-dim2`,children:e.code}),e.title&&(0,W.jsx)(`span`,{className:`text-xs text-pi-dim2`,children:e.title}),om(e)&&(0,W.jsx)(`span`,{className:`text-[11px] text-pi-dim2 ml-auto text-right break-all`,children:om(e)})]}),(0,W.jsx)(`p`,{className:`text-pi-text mt-1 break-words`,children:e.message})]},`${e.code}:${e.page||e.line||e.timeStart||``}:${t}`))}):(0,W.jsx)(`p`,{className:`text-sm text-pi-dim2`,children:`没有发现问题。`})}function cm(e){let t=e.summary||{};return e.kind===`video`?`时长 ${t.durationSec==null?`?`:Number(t.durationSec).toFixed(1)+`s`} · ${t.width||`?`}×${t.height||`?`} · 黑帧 ${t.blackCount??0} · 重复 ${t.repeatCount??0} · 冻结 ${t.freezeCount??0} · 静音 ${t.silenceCount??0} · 字幕 ${t.subtitleCount||t.sidecarSubtitle||`无`}`:e.kind===`deck`?`共 ${e.pages??t.pages??`?`} 页 · 溢出 ${t.overflowCount??0} 处 · 检测方式 ${t.detection===`browser`?`Chromium 实测 1280×720`:`静态估算（浏览器不可用）`}`:e.kind===`image`?`${t.width||`?`}×${t.height||`?`}${t.sizeBytes?` · ${Math.round(Number(t.sizeBytes)/1024)} KB`:``}`:`文件类型 ${t.extension||`?`}`}function lm(){var e,t,n,r,i,a,o,s;let[c,l]=(0,U.useState)(`video`),[d,f]=(0,U.useState)(``),[p,m]=(0,U.useState)(``),[h,g]=(0,U.useState)(null),[v,y]=(0,U.useState)(null),{data:S,mutate:C}=_(`creative-quality-reports`,u.reports,{revalidateOnFocus:!1}),w=((S==null?void 0:S.reports)||[]).filter(e=>Array.isArray(e.issues)).slice(0,10);async function T(){let e=d.trim();if(!e){x(`先填要检查的文件或演示稿目录（如 交付/宣传片-v3.mp4）`,`error`);return}if(!p){m(`check`),y(null);try{let t=await u.check(c,e);g(t.report),await C(),x(t.report.ok?`检查通过`:`发现 ${t.report.issues.length} 个问题`,t.report.ok?`ok`:`error`)}catch(e){x((e==null?void 0:e.message)||`检查失败`,`error`)}finally{m(``)}}}async function E(){if(!(!h||p)){m(`fix`);try{let e=await u.autofix(`deck`,h.target,{maxRounds:2,budgetMs:12e4});y(e.report),await C(),x(e.report.ok?`自动修正后通过`:am(e.report.stoppedReason),e.report.ok?`ok`:`error`)}catch(e){x((e==null?void 0:e.message)||`自动修正失败`,`error`)}finally{m(``)}}}let D=(h==null?void 0:h.kind)===`deck`&&h.issues.some(e=>e.code===`deck_overflow`);return(0,W.jsxs)(`div`,{className:`space-y-4`,children:[(0,W.jsxs)(`section`,{className:`panel p-4 space-y-3`,children:[(0,W.jsxs)(`div`,{children:[(0,W.jsxs)(`h2`,{className:`text-base font-semibold text-pi-text inline-flex items-center gap-2`,children:[(0,W.jsx)(ee,{size:18,"aria-hidden":`true`}),`创作质检`]}),(0,W.jsxs)(`p`,{className:`text-xs text-pi-dim leading-relaxed mt-1`,children:[`先查视频黑帧、画面冻结/重复、字幕与声音；也可查演示稿溢出、图片空镜/分辨率、代码语法。缺陷会定位到`,(0,W.jsx)(`strong`,{className:`text-pi-text`,children:`时间点、页码或文件`}),`；演示稿溢出可自动修正，`,(0,W.jsx)(`strong`,{className:`text-pi-text`,children:`最多 2 轮，超预算立即停，原版与对比都会保留`}),`。`]})]}),(0,W.jsx)(`div`,{className:`flex flex-wrap gap-2`,role:`group`,"aria-label":`检查类型`,children:Object.keys(tm).map(e=>(0,W.jsx)(`button`,{type:`button`,"aria-pressed":c===e,onClick:()=>l(e),className:`min-h-10 px-3 rounded-pi-md border text-sm ${c===e?`bg-pi-accent text-pi-on-accent border-pi-accent`:`btn-ghost border-pi-border-soft text-pi-dim`}`,children:tm[e]},e))}),(0,W.jsxs)(`div`,{className:`flex flex-wrap gap-2`,children:[(0,W.jsx)(`input`,{className:`input-pi min-h-11 text-sm flex-1 min-w-[240px]`,"aria-label":`要检查的目标`,placeholder:`目标路径（如 ${nm[c]}）`,value:d,onChange:e=>f(e.target.value),maxLength:500}),(0,W.jsx)(`button`,{type:`button`,className:`btn-primary min-h-11 px-4 text-sm inline-flex items-center gap-1.5`,disabled:!!p,onClick:()=>void T(),children:p===`check`?`检查中…`:`开始检查`})]}),(0,W.jsxs)(`p`,{className:`text-[11px] text-pi-dim2`,children:[`演示稿写 `,(0,W.jsx)(`code`,{children:`workshop-out/ppthtml-xxx`}),`（也可只写 ppthtml-xxx）。视频质检会完整解码，长片请留时间。`]})]}),h&&(0,W.jsxs)(`section`,{className:`panel p-4 space-y-3`,"aria-label":`检查结果`,children:[(0,W.jsxs)(`div`,{className:`flex flex-wrap items-start justify-between gap-2`,children:[(0,W.jsxs)(`div`,{className:`min-w-0`,children:[(0,W.jsxs)(`h3`,{className:`text-sm font-semibold text-pi-text inline-flex items-center gap-1.5`,children:[h.ok?(0,W.jsx)(b,{size:16,"aria-hidden":`true`}):(0,W.jsx)(ge,{size:16,"aria-hidden":`true`}),h.ok?`检查通过`:`发现 ${h.issues.length} 个问题`]}),(0,W.jsxs)(`p`,{className:`text-xs text-pi-dim2 mt-1 break-all`,children:[tm[h.kind],` · `,h.target,h.at?` · ${rm(h.at)}`:``]})]}),(0,W.jsx)(`span`,{className:`text-xs text-pi-dim2`,children:cm(h)})]}),(0,W.jsx)(sm,{issues:h.issues}),h.kind===`deck`&&(0,W.jsxs)(`div`,{className:`space-y-1.5`,children:[(0,W.jsxs)(`button`,{type:`button`,className:`btn-primary min-h-11 px-3 text-sm inline-flex items-center gap-1.5`,disabled:!!p||!D,onClick:()=>void E(),children:[(0,W.jsx)(me,{size:15,"aria-hidden":`true`}),p===`fix`?`正在修正…`:`自动修正溢出（最多 2 轮）`]}),!D&&(0,W.jsxs)(`p`,{className:`text-[11px] text-pi-dim2`,children:[`只有出现「演示稿溢出」时可自动修正；其它版式提示不会自动改。`,(h.issues.length,``)]}),(0,W.jsx)(`p`,{className:`text-[11px] text-pi-dim2`,children:`自动修正只对溢出页做保守缩放（每轮 ×0.88），不会改文案；任何修正前先把原版完整备份。`})]})]}),v&&(0,W.jsxs)(`section`,{className:`panel p-4 space-y-3`,"aria-label":`自动修正结果`,children:[(0,W.jsxs)(`div`,{children:[(0,W.jsxs)(`h3`,{className:`text-sm font-semibold text-pi-text inline-flex items-center gap-1.5`,children:[(0,W.jsx)(me,{size:16,"aria-hidden":`true`}),`自动修正：`,am(v.stoppedReason)]}),(0,W.jsxs)(`p`,{className:`text-xs text-pi-dim2 mt-1`,children:[`用了 `,v.rounds.length,`/`,v.maxRounds,` 轮 · 预算 `,Math.round(v.budgetMs/1e3),` 秒 · 实际用时 `,v.elapsedMs??0,` ms`]}),(0,W.jsxs)(`p`,{className:`text-[11px] text-pi-dim2 mt-1 break-all`,children:[`原版保留：`,(0,W.jsx)(`code`,{children:v.originalPath}),` · 当前版本：`,(0,W.jsx)(`code`,{children:v.finalPath})]})]}),v.rounds.length>0&&(0,W.jsx)(`ol`,{className:`space-y-1 text-xs text-pi-dim`,children:v.rounds.map(e=>(0,W.jsxs)(`li`,{className:`break-words`,children:[`第 `,e.round,` 轮：`,e.beforeIssues,` → `,e.afterIssues??`?`,` 个问题`,e.fixSummary?` · ${e.fixSummary}`:``,e.error?` · 出错：${e.error}`:``]},e.round))}),(0,W.jsxs)(`div`,{className:`grid md:grid-cols-2 gap-3`,children:[(0,W.jsxs)(`div`,{children:[(0,W.jsxs)(`h4`,{className:`text-xs font-medium text-pi-text mb-1.5`,children:[`修正前（`,((e=v.comparison)==null?void 0:e.beforeCount)??((t=v.before)==null?void 0:t.issues.length)??0,`）`]}),(0,W.jsx)(sm,{issues:((n=v.comparison)==null?void 0:n.beforeIssues)||((r=v.before)==null?void 0:r.issues)||[]})]}),(0,W.jsxs)(`div`,{children:[(0,W.jsxs)(`h4`,{className:`text-xs font-medium text-pi-text mb-1.5`,children:[`修正后（`,((i=v.comparison)==null?void 0:i.afterCount)??((a=v.after)==null?void 0:a.issues.length)??0,`）`]}),(0,W.jsx)(sm,{issues:((o=v.comparison)==null?void 0:o.afterIssues)||((s=v.after)==null?void 0:s.issues)||[]})]})]})]}),(0,W.jsxs)(`section`,{className:`panel p-4 space-y-2`,children:[(0,W.jsxs)(`h3`,{className:`text-sm font-medium text-pi-text inline-flex items-center gap-1.5`,children:[(0,W.jsx)(M,{size:15,"aria-hidden":`true`}),`最近检查报告`]}),w.length===0&&(0,W.jsxs)(`p`,{className:`text-xs text-pi-dim2`,children:[`还没有报告。检查结果会留在工作区 `,(0,W.jsx)(`code`,{children:`记忆/运行时/创作质检/`}),`。`]}),(0,W.jsx)(`ul`,{className:`space-y-1`,children:w.map(e=>(0,W.jsx)(`li`,{children:(0,W.jsxs)(`button`,{type:`button`,className:`w-full text-left rounded-pi-md px-2 py-2 min-h-10 text-sm hover:bg-pi-bg2/50`,onClick:()=>{l(e.kind),f(e.target),g(e),y(null)},children:[(0,W.jsx)(`span`,{className:e.ok?`text-pi-success`:`text-pi-danger`,children:e.ok?`通过`:`${e.issues.length} 个问题`}),(0,W.jsx)(`span`,{className:`text-pi-text ml-2`,children:tm[e.kind]||e.kind}),(0,W.jsx)(`span`,{className:`text-pi-dim2 text-xs ml-2 break-all`,children:e.target}),(0,W.jsx)(`span`,{className:`text-pi-dim2 text-[11px] ml-2`,children:rm(e.at)})]})},e.id||`${e.kind}:${e.target}:${e.at}`))})]})]})}var um=e({default:()=>fm}),dm=[[`image`,ce,`AI 绘画`],[`video`,ie,`视频工坊`],[`ppt`,j,`PPT 生成`],[`novel`,B,`小说工坊`],[`story`,V,`连续创作`],[`ui`,T,`界面工坊`],[`canvas`,ve,`对比台`],[`scene3d`,Se,`3D 空间`],[`quality`,ee,`质检`]];function fm({initialTab:e}={}){let[t,n]=(0,U.useState)(``),[r,i]=(0,U.useState)(``),[a,o]=(0,U.useState)(`10`),[s,c]=(0,U.useState)(`16:9`),[l,u]=(0,U.useState)(()=>{if(e)return e;try{let e=localStorage.getItem(`pi_workshop_tab`);return e===`wanxiang`||e===`canvas`?`image`:dm.some(([t])=>t===e)?e:`image`}catch{return`image`}}),d=e=>{u(e);try{localStorage.setItem(`pi_workshop_tab`,e)}catch{}},f=(0,U.useRef)(null);return(0,U.useLayoutEffect)(()=>{var e;(e=f.current)==null||(e=e.querySelector(`[data-active="true"]`))==null||e.scrollIntoView({block:`nearest`,inline:`nearest`})},[l]),(0,W.jsx)(`div`,{className:`flex-1 min-w-0 min-h-0 overflow-y-auto page-enter`,children:(0,W.jsxs)(`div`,{className:`max-w-[1600px] mx-auto px-3 sm:px-6 py-4 sm:py-6`,children:[(0,W.jsx)(z,{title:`创作`,description:l===`ppt`?`生成 PPT 通常需要几分钟。`:void 0}),(0,W.jsx)(`div`,{ref:f,"data-slot":`workshop-tabs`,role:`group`,"aria-label":`创作类型`,className:`flex overflow-x-auto gap-4 sm:gap-6 mb-5 border-b border-pi-border-soft`,children:dm.map(([e,t,n])=>(0,W.jsxs)(`button`,{"data-active":l===e,"aria-pressed":l===e,onClick:()=>d(e),className:`flex shrink-0 items-center gap-1.5 min-h-11 px-1 text-sm text-pi-dim hover:text-pi-text focus-visible:-outline-offset-2`,children:[(0,W.jsx)(t,{className:`w-4 h-4`,strokeWidth:1.8}),n]},e))}),l===`canvas`&&(0,W.jsx)(`div`,{className:`flex flex-col h-[max(480px,calc(100dvh-200px))]`,children:(0,W.jsx)(be,{bare:!0})}),l===`scene3d`&&(0,W.jsx)(Xp,{}),l===`image`&&(0,W.jsxs)(`div`,{className:`workshop-media`,children:[(0,W.jsx)(Ne,{onGenerated:()=>{},prompt:t,onPromptChange:n}),(0,W.jsxs)(`details`,{className:`border-t border-pi-border-soft`,children:[(0,W.jsx)(`summary`,{className:`py-3 text-sm text-pi-text cursor-pointer`,children:`万像人物与构图`}),(0,W.jsx)(on,{onUsePrompt:n})]})]}),l===`video`&&(0,W.jsxs)(`div`,{className:`workshop-media`,children:[(0,W.jsx)(G,{onGenerated:()=>{},prompt:r,onPromptChange:i,seconds:a,onSecondsChange:o,frame:s,onFrameChange:c}),(0,W.jsxs)(`details`,{className:`border-t border-pi-border-soft`,children:[(0,W.jsx)(`summary`,{className:`py-3 text-sm text-pi-text cursor-pointer`,children:`镜头提示词`}),(0,W.jsx)(gt,{onUsePrompt:i,onSpecChange:({seconds:e,frame:t})=>{o(e),c(t)}})]})]}),l===`ppt`&&(0,W.jsx)(yt,{kind:`ppt`},`ppt`),l===`novel`&&(0,W.jsx)(It,{}),l===`story`&&(0,W.jsx)(gr,{}),l===`ui`&&(0,W.jsx)(cn,{}),l===`quality`&&(0,W.jsx)(lm,{})]})})}export{Ce as a,fm as default,Te as i,De as n,Ee as r,um as t};