import path from 'node:path';
import { clientContract } from './client-contract.mjs';
import { canonicalArtifactPath } from './task-evidence-artifacts.mjs';
import { reviewStoragePath } from './review-file-safety.mjs';

export const STAGE_PLAN = 'task_stage_plan';
export const STAGE_ACCEPT = 'task_stage_accept';
export const MAX_STAGE_OUTPUTS = 20;
export const STAGE_RECEIPT_TOOLS = ['read', 'web_search'];
const extensions = new Map(Object.entries({
  text: ['.txt', '.md', '.markdown', '.csv', '.tsv', '.html', '.css', '.xml', '.svg', '.yaml', '.yml', '.log'],
  json: ['.json'],
  image: ['.png', '.jpg', '.jpeg', '.webp'],
  'node-syntax': ['.js', '.mjs', '.cjs'],
}));

const pathKey = value => process.platform === 'win32' ? value.toLowerCase() : value;
export const sameStagePath = (left, right) => pathKey(left) === pathKey(right);

// Require an execution request, rather than filenames in a question or an
// instruction to produce only a plan.
export function taskStageRequirements(message, wsRoot = process.cwd()) {
  const contract = clientContract(message);
  if (contract) return contract;
  const prompt = String(message ?? '').trim();
  if (!prompt || /^(?:请问|怎么|怎样|如何|什么是|为什么|how\b|what\b|why\b)/i.test(prompt)
      || /(?:只|仅)(?:给我|帮我)?(?:出|写|讨论|谈谈|介绍|解释|看|做)?(?:个|一份|一下)?(?:方案|计划|建议|思路)|不要(?:实际)?(?:动手|执行|写入|改文件)/.test(prompt)) return null;
  const imperative = /(?:帮我|给我|请|务必|需要|先|再|最后|^|[，。；\n]\s*)(?:把|为我|在[^，。；\n]{1,30})?\s*(?:生成|制作|创建|编写|写|新建|整理|收集|修改|修复|实现|完成|交付|导出|检查|验证|发布|审查|输出|保存|create\b|write\b|build\b|fix\b|generate\b|save\b|prepare\b)|(?:并|然后)(?:交付|保存|生成|修复|验证|发布)/i;
  if (!imperative.test(prompt) || prompt.startsWith('/')
      || /(?:推送|提交|发布|部署)(?:到|至|仓库|上线)|(?:发|发送|转发|分享)(?:给|到)(?:群|微信|钉钉|飞书|邮箱)|(?:运行|执行)(?:测试|命令)|\b(?:git push|npm test|deploy|publish)\b/i.test(prompt)) return null;
  const candidates = prompt.match(/(?:(?:[a-z]:)?[\\/][^\s'"“”‘’，。；：！？、,;<>|]*(?:[\\/]))?(?:生成物|工程|workshop-out|作品|输出)[\\/][^\s'"“”‘’，。；：！？、,;<>|]*?\.[a-z0-9]{1,12}(?=$|[\s'"“”‘’，。；：！？、,;<>|和与及并后再!?)]|[.](?![a-z0-9]))/gi) || [];
  const paths = new Map();
  const unresolved = [];
  for (const candidate of candidates) {
    try {
      const relative = canonicalArtifactPath(wsRoot, candidate);
      paths.set(pathKey(relative), relative);
    } catch { unresolved.push(candidate.slice(0, 300)); }
  }
  const counted = [...prompt.matchAll(/(两|二|三|四|五|六|七|八|九|十|\d{1,3})(?:份|个|件|套)(?:独立的|不同的|可下载的)?(?:文件|报告|文档|表格|清单|产物|交付物|脚本|页面|图片)|\b(\d{1,3})\s+(?:separate\s+)?(?:files|documents|deliverables|reports|scripts)\b/gi)]
    .map(match => Number(({ 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 })[match[1]] ?? (match[1] || match[2])));
  const multiStep = /(?:再|然后|接着|最后|依次|逐(?:步|项|个)|分(?:两|三|四|多)步|and then|followed by)/i.test(prompt);
  const minOutputs = Math.max(paths.size + unresolved.length, ...counted);
  if (minOutputs < 2 && !(multiStep && (minOutputs || /(?:落盘|保存为|写入|导出|交付物|产物文件)/.test(prompt)))) return null;
  return { requiredPaths: [...paths.values()], unresolved, minOutputs, minStages: 2 };
}

export function validateTaskStagePlan(wsRoot, requirements, input) {
  if (requirements.unresolved.length) throw new Error('指定产物不在可核验的工作区范围：' + requirements.unresolved.join('、'));
  if (!Array.isArray(input) || input.length < requirements.minStages || input.length > 8) {
    throw new Error('计划须包含 ' + requirements.minStages + ' 至 8 个阶段。');
  }
  const ids = new Set();
  const paths = new Set();
  const stages = input.map(stage => {
    const { id, goal, outputs, dependsOn, receiptTool } = stage || {};
    if (typeof id !== 'string' || !/^[a-z][a-z0-9_-]{0,31}$/.test(id) || ids.has(id)) throw new Error('阶段编号须唯一且格式合法。');
    if (typeof goal !== 'string' || !goal.trim() || goal.length > 200) throw new Error(id + ' 缺少可读的阶段目标。');
    if (!Array.isArray(dependsOn) || new Set(dependsOn).size !== dependsOn.length || dependsOn.some(dep => !ids.has(dep))) {
      throw new Error(id + ' 的依赖必须指向此前列出的阶段。');
    }
    if (!Array.isArray(outputs) || paths.size + outputs.length > MAX_STAGE_OUTPUTS) throw new Error('交付物清单最多 ' + MAX_STAGE_OUTPUTS + ' 项。');
    if (!outputs.length && !STAGE_RECEIPT_TOOLS.includes(receiptTool)) throw new Error(id + ' 必须列出产物或指定只读工具回执。');
    ids.add(id);
    const manifest = outputs.map(output => {
      const relative = canonicalArtifactPath(wsRoot, output?.path);
      reviewStoragePath(wsRoot, relative);
      const key = pathKey(relative);
      if (paths.has(key)) throw new Error('产物只能由一个阶段交付：' + relative);
      paths.add(key);
      const { check, includes, source = 'write' } = output;
      if (!extensions.get(check)?.includes(path.extname(relative).toLowerCase())) throw new Error(relative + ' 缺少支持此格式的验收方法。');
      if (!['write', 'read'].includes(source)) throw new Error(relative + ' 的验收来源必须为 write 或 read。');
      if (includes !== undefined && (check !== 'text' || typeof includes !== 'string' || !includes.trim() || includes.length > 200)) {
        throw new Error(relative + ' 的文字检查条件无效。');
      }
      return { path: relative, check, ...(includes ? { includes } : {}), source };
    });
    return { id, goal: goal.trim(), dependsOn: [...dependsOn], outputs: manifest, receiptTool: manifest.length ? null : receiptTool,
      status: 'pending', attempts: 0, evidence: [], failure: null };
  });
  const missing = requirements.requiredPaths.filter(item => !paths.has(pathKey(item)));
  if (missing.length || paths.size < requirements.minOutputs) {
    throw new Error('计划缺少必需产物：' + (missing.join('、') || '至少需要 ' + requirements.minOutputs + ' 项。'));
  }
  return stages;
}

const str = { type: 'string' };
export const taskStageToolDefs = [
  { name: STAGE_PLAN, description: '提交本次后台长任务的完整阶段计划。首次执行前调用一次。',
    parameters: { type: 'object', required: ['stages'], properties: {
      stages: { type: 'array', items: { type: 'object', required: ['id', 'goal', 'dependsOn', 'outputs'], properties: {
        id: str, goal: str, dependsOn: { type: 'array', items: str },
        outputs: { type: 'array', items: { type: 'object', required: ['path', 'check'], properties: {
          path: str, check: { type: 'string', enum: [...extensions.keys()] }, includes: str, source: { type: 'string', enum: ['write', 'read'] },
        } } }, receiptTool: { type: 'string', enum: STAGE_RECEIPT_TOOLS },
      } } },
    } } },
  { name: STAGE_ACCEPT, description: '请求宿主核验当前阶段。校验通过才开始后续阶段，失败则返回同阶段补救原因。',
    parameters: { type: 'object', required: ['id'], properties: { id: str } } },
].map(fn => ({ type: 'function', function: fn }));
