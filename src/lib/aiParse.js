// 贴一段话自动记课：优先用配置的 AI 服务解析，没配 Key 时退回本地规则。
// 接口按 OpenAI 兼容格式（SiliconFlow 免费模型、DeepSeek、局域网 Ollama 都行）。
// 透明起见：解析时只把这段笔记文本发给所选服务，其他数据留在本机。
import { getSetting, setSetting } from './storage.js';
import { mapAiPayload, parseNoteRules } from '../utils/noteParser.js';

export const AI_SETTING_KEY = 'ai';
// 注意：要选支持浏览器跨域的服务（预检放行）。实测 SiliconFlow / DeepSeek 可以，
// 智谱标准 API 和 Groq 会被预检挡住，App 里直连会失败。
export const AI_ENDPOINT_DEFAULT = 'https://api.siliconflow.cn/v1/chat/completions';
export const AI_MODEL_DEFAULT = 'Qwen/Qwen2.5-7B-Instruct';

export function getAiConfig() {
  const saved = getSetting(AI_SETTING_KEY, {}) || {};
  return {
    endpoint: String(saved.endpoint || '').trim() || AI_ENDPOINT_DEFAULT,
    apiKey: String(saved.apiKey || '').trim(),
    model: String(saved.model || '').trim() || AI_MODEL_DEFAULT
  };
}

export function saveAiConfig(patch = {}) {
  const next = { ...getAiConfig(), ...patch };
  setSetting(AI_SETTING_KEY, {
    endpoint: String(next.endpoint || '').trim(),
    apiKey: String(next.apiKey || '').trim(),
    model: String(next.model || '').trim()
  });
  return next;
}

const SYSTEM_PROMPT = (today) => [
  `你是训练记录整理助手。把用户贴的训练笔记整理成 JSON，只输出 JSON，不要解释。今天是 ${today}。`,
  'JSON：{"date":"YYYY-MM-DD","time":"HH:mm","kind":"pt|solo|test","coach":"","muscles":[],"rpe":null,"durationMin":null,"notes":"","blocks":[]}',
  'blocks 每项：{"name":"动作名","muscle":"胸|背|腿|臀|肩|臂|核心|有氧|全身","equipment":"","cueTexts":[],"tips":[],"sets":[]}',
  '规则：',
  '1. date 没写年份就用今年；kind：私教课=pt、自主训练=solo、体能测试=test',
  '2. 教练说的口令原样进 cueTexts，不改写；组备注才写 sets 的 note，口令绝不放 note',
  '3. 组次必须按组数全部展开：「12个4组60公斤」= sets 里 4 个一样的条目 {"reps":12,"weightKg":60,"unit":"reps","restSec":60,"note":""}；「30秒2组」= 2 个 {"reps":30,"weightKg":0,"unit":"sec","restSec":30,"note":""}；只写时长没写组数（如「平板支撑1分钟」「平板支撑一分钟」）按 1 组展开，1 分钟 = 60 秒 {"reps":60,"weightKg":0,"unit":"sec","restSec":30,"note":""}',
  '4. tips 是你为这个动作写的讲解，2~5 条，每条 ≤30 字，以「姿势：/发力：/呼吸：/感觉：/易错点：/原理：」之一开头',
  '5. 识别不了的碎片文字放 notes，不要硬塞进 blocks',
  '示例——输入：练手臂，哑铃弯举 10个2组20公斤，教练说大臂夹紧',
  '输出：{"date":"' + today + '","time":null,"kind":"pt","coach":null,"muscles":["臂"],"rpe":null,"durationMin":null,"notes":null,"blocks":[{"name":"哑铃弯举","muscle":"臂","equipment":"哑铃","cueTexts":["大臂夹紧"],"tips":["姿势：大臂贴身体两侧不动","发力：只有前臂绕肘弯起，顶端停 1 秒","易错点：甩身体借力、手腕折起"],"sets":[{"reps":10,"weightKg":20,"unit":"reps","restSec":60,"note":""},{"reps":10,"weightKg":20,"unit":"reps","restSec":60,"note":""}]}]}'
].join('\n');

function stripFences(content) {
  const text = String(content || '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return (fenced ? fenced[1] : text).trim();
}

export function parseAiContent(content, { now = new Date() } = {}) {
  let payload;
  try {
    payload = JSON.parse(stripFences(content));
  } catch (err) {
    throw new Error('AI 返回的内容不是 JSON，再试一次');
  }
  return mapAiPayload(payload, { now });
}

// 解析一段笔记：{ source: 'ai' | 'rules', result, warning? }
// 配了 Key 就优先走 AI；接口连不上或返回异常时自动降级到本地规则，保证随时能记课。
export async function parseNote(text, { fetchImpl = fetch, now = new Date() } = {}) {
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new Error('先贴一段训练笔记');

  const config = getAiConfig();
  if (!config.apiKey) {
    return { source: 'rules', result: parseNoteRules(trimmed, { now }) };
  }

  try {
    const response = await fetchImpl(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT(now.toISOString().slice(0, 10)) },
          { role: 'user', content: trimmed }
        ]
      })
    });
    if (!response.ok) throw new Error(`AI 服务返回 ${response.status}`);
    const body = await response.json();
    const content = body?.choices?.[0]?.message?.content;
    if (!content) throw new Error('AI 没有返回内容');
    return { source: 'ai', result: parseAiContent(content, { now }) };
  } catch (err) {
    return {
      source: 'rules',
      result: parseNoteRules(trimmed, { now }),
      warning: `AI 没连上（${err.message || '网络异常'}），已用本地规则解析`
    };
  }
}
