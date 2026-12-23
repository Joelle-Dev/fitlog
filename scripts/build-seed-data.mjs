// 12 月三节课的课程数据（原笔记 + 整理后的精解）。
// 每一节课、每一个动作的要点都集中在这里，build-seed.mjs 与 build-notes.mjs 共用。
// 来源约定：coach = 教练原话；补充 = 整理时补的通用讲解（格式「类别：内容」）。

import { CHEST } from './dict-chest.mjs';
import { BACK } from './dict-back.mjs';
import { GLUTES, LEGS } from './dict-legs.mjs';
import { ARMS, SHOULDER } from './dict-arms.mjs';
import { CARDIO, CORE, FULLBODY } from './dict-core.mjs';
import { EXTRA } from './dict-extra.mjs';

export const COACH = '教练原话';

const BASE_EQUIPMENT_RAW = [
  { id: 'eq-dumbbell', name: '哑铃', kind: '自由重量', note: '初始训练以轻重量为主，先把动作模式做对' },
  { id: 'eq-stick', name: '体操棍', kind: '其他', note: '肩部活动度 / 热身，也用于举棍、过顶保持' },
  { id: 'eq-lat-pulldown', name: '坐姿下拉器', kind: '固定器械' },
  { id: 'eq-assisted-pullup', name: '助力引体架', kind: '固定器械' },
  { id: 'eq-cable', name: '绳索', kind: '绳索', note: '俯身绳索用的低位绳索；具体动作待教练确认' },
  { id: 'eq-battle-rope', name: '战绳', kind: '其他', note: '按秒计时，测心肺与核心抗旋转' },
  { id: 'eq-hip-abduction', name: '坐姿髋外展机', kind: '固定器械' },
  { id: 'eq-leg-extension', name: '坐姿腿屈伸机', kind: '固定器械' },
  { id: 'eq-decline-bench', name: '下斜腹肌板', kind: '固定器械' },
  { id: 'eq-bench-handle', name: '仰卧训练凳（带把手）', kind: '固定器械', note: '直腿举腿时手扶头侧把手固定上身' }
];

export const GROUPS = {
  bodyweight: '徒手 / 功能动作',
  machine: '器械动作',
  activation: '热身 / 肩袖激活',
  back: '背部主项',
  core: '核心 / 心肺',
  test: '体能测试'
};

export const CUE_KINDS = ['姿势', '发力', '呼吸', '感觉', '易错点', '原理', '退阶', '进阶', '注意'];

const SUPPLEMENT_KINDS = ['姿势', '发力', '呼吸', '感觉', '易错点', '原理'];

const supplement = (text) => ({ text, source: '补充' });
const pose = (text) => supplement(`姿势：${text}`);
const force = (text) => supplement(`发力：${text}`);
const breath = (text) => supplement(`呼吸：${text}`);
const feel = (text) => supplement(`感觉：${text}`);
const avoid = (text) => supplement(`易错点：${text}`);
const why = (text) => supplement(`原理：${text}`);
const coach = (text) => ({ text, source: COACH });

// 站姿通用基础：肩外旋 / 双手举棍 共用，保证两节课的站姿标准一致
export const BASE_STANCE = [
  pose('双脚与肩同宽，脚掌三点（足跟、大脚趾根、小脚趾根）踩实地面'),
  pose('膝盖微屈不锁死，骨盆中立，不塌腰也不刻意夹臀'),
  pose('核心收紧：腹部微收、肋骨收拢不外翻，腰椎保持中立'),
  pose('胸部打开：肩胛骨先下沉再微微后缩，脖子放长，不耸肩不含胸'),
  breath('发力时呼气，还原时吸气；宁慢勿快，出现耸肩、挺腰、憋气就降幅度或次数')
];

const BASE_EXERCISES = [
  // ── 12.21 徒手 / 功能动作 ───────────────────────────────────────────
  {
    id: 'ex-kickstand-rdl',
    name: '点地单腿硬拉（Kickstand RDL）',
    muscle: '臀',
    group: GROUPS.bodyweight,
    equipmentIds: [],
    note: '徒手 / 功能动作。单腿硬拉的退阶版：第二只脚只负责平衡，练的是支撑腿一侧的臀与腘绳肌',
    originalName: '点地单腿硬拉（Kickstand 罗马尼亚硬拉）',
    targetMuscles: '臀大肌、腘绳肌（支撑腿侧），臀中肌与核心负责稳定',
    coachCues: [
      coach('支撑腿屈髋、臀部后推'),
      coach('另一脚脚尖点地辅助平衡，负荷在支撑腿')
    ],
    cues: [
      pose('两脚间距与髋同宽，支撑腿膝盖微屈 15–20°，后脚退后半步、不承重'),
      force('俯身时膝盖位置不变、躯干与小腿角度固定，站直时靠夹臀把髋推回'),
      force('幅度以臀和大腿后侧的牵拉感为准，不用手摸地'),
      feel('支撑腿侧的臀部和大腿后侧被拉长再收紧，站直时夹紧 1 秒'),
      avoid('前腿膝盖跟着向前顶变成下蹲；背部圆起来；骨盆向一侧塌；点地的脚偷偷发力'),
      breath('下放吸气，起身呼气'),
      why('减少平衡要求后，可以把注意力集中在髋铰链和臀部发力上，是学单腿硬拉的第一步')
    ],
    regression: '手扶墙或轻握体操棍辅助平衡，下降幅度减小',
    progression: '改成悬空单腿（后腿离地），再进阶为单手持哑铃的对侧负重',
    dosage: '每侧 8–12 次 × 2–3 组',
    selfCheck: '手放在髋上，俯身时髋向后移动而不是向前顶；起身后臀酸于腰',
    restSec: 60
  },
  {
    id: 'ex-wall-hip-abduction',
    name: '扶墙站姿髋外展',
    muscle: '臀',
    group: GROUPS.bodyweight,
    equipmentIds: [],
    note: '徒手 / 功能动作。臀中肌的激活动作，走路 / 深蹲时防止膝盖内扣就靠它；和坐姿髋外展机不算重复——这个先徒手激活，器械再负重',
    originalName: '扶墙站姿髋外展',
    targetMuscles: '臀中肌、臀小肌（徒手激活），支撑腿侧臀中肌等长稳定',
    coachCues: [
      coach('手扶墙稳定'),
      coach('工作腿向侧方打开'),
      coach('练臀中肌 / 臀小肌')
    ],
    cues: [
      pose('侧对墙站立，身体直立，支撑脚踩实'),
      force('打开到 30–45°、脚尖朝前（或略微内旋），顶端停 1 秒，用 2–3 秒慢放'),
      feel('支撑腿一侧的臀部外侧先有酸胀感，工作腿一侧也有发力感'),
      avoid('身体向另一侧侧倾借力；脚尖朝外带动大腿前侧发力；靠惯性甩腿'),
      breath('外展时呼气，放回时吸气'),
      why('臀中肌弱时膝盖容易内扣、骨盆走路时左右晃，先激活再进入正式组')
    ],
    regression: '减小打开幅度，或扶墙改为双手扶墙更稳',
    progression: '脚踝套弹力带，或不用扶墙单腿站立完成',
    dosage: '每侧 12–15 次 × 2–3 组',
    selfCheck: '全程骨盆不左右移动，手能摸到臀部外侧在收紧',
    restSec: 45
  },
  // ── 12.21 器械动作 ─────────────────────────────────────────────────
  {
    id: 'ex-hip-abduction-machine',
    name: '坐姿髋外展机',
    muscle: '臀',
    group: GROUPS.machine,
    equipmentIds: ['eq-hip-abduction'],
    note: '臀中肌的孤立动作，固定轨迹、容易找到发力感；排在扶墙髋外展之后当负重正式组',
    originalName: '坐姿髋外展机',
    targetMuscles: '臀中肌、臀小肌（坐姿负重）',
    coachCues: [
      coach('大腿外侧贴挡板'),
      coach('双腿向外打开，控制回位，别用惯性')
    ],
    cues: [
      pose('背部贴靠背、骨盆摆正，挡板对准大腿下段、靠近膝盖'),
      force('顶端停 1–2 秒，回位用 2–3 秒匀速放回'),
      feel('臀部外侧发热发酸，大腿内侧没有明显牵拉'),
      avoid('身体前后晃或挺腰借力；让配重片砸到底；阻力重到打不开'),
      breath('打开时呼气，回位时吸气')
    ],
    regression: '减轻阻力，减小打开幅度',
    progression: '顶端停顿延长到 3 秒，或回位放慢到 4 秒',
    dosage: '12–15 次 × 2–3 组，组间休 60 秒',
    selfCheck: '回位过程比打开慢，配重片始终没有砸到底',
    restSec: 60
  },
  {
    id: 'ex-leg-extension',
    name: '坐姿腿屈伸机',
    muscle: '腿',
    group: GROUPS.machine,
    equipmentIds: ['eq-leg-extension'],
    note: '股四头肌孤立动作。膝盖在屈伸位有压迫感就减轻重量或减小幅度',
    originalName: '坐姿腿屈伸机',
    targetMuscles: '股四头肌（大腿前侧）',
    coachCues: [
      coach('脚踝勾滚垫'),
      coach('腿向上踢直，顶端停 1 秒，慢放')
    ],
    cues: [
      pose('靠背让膝盖对准器械转轴，滚垫贴在小腿前侧、不是脚背'),
      force('回位用 2–3 秒，最后 20° 也别完全放松'),
      feel('大腿前侧靠上方的部分在顶端明显收紧'),
      avoid('起步和终点甩腿借惯性；臀部离座；膝内扣或膝外八；膝盖弹直锁死过猛'),
      breath('踢直时呼气，放下时吸气')
    ],
    regression: '从较轻重量开始，只做中间 2/3 的幅度',
    progression: '顶端停顿延长、慢放 4 秒，或逐步加重量',
    dosage: '12–15 次 × 2–3 组，组间休 60 秒',
    selfCheck: '顶端停得住，回程不靠配重片带动',
    restSec: 60
  },
  {
    id: 'ex-decline-crunch',
    name: '下斜腹肌板卷腹',
    muscle: '核心',
    group: GROUPS.machine,
    equipmentIds: ['eq-decline-bench'],
    note: '下斜角度让腹肌从更长的位置发力，比平板卷腹难一档',
    originalName: '下斜腹肌板卷腹',
    targetMuscles: '腹直肌为主，腹内外斜肌协助',
    coachCues: [
      coach('肩胛骨贴靠垫'),
      coach('腹部发力抬上身，别甩脖子')
    ],
    cues: [
      pose('勾住脚背，臀部坐实，下背轻贴板面，双手轻放胸前或耳侧'),
      force('骨盆微后倾，卷起约 10–15° 就够，顶端停 1 秒再慢放'),
      feel('腹部上段有卷曲的挤压感，脖子放松'),
      avoid('双手抱头拉脖子；整块背挺直起来变成仰卧起坐；下放时完全躺平借反弹起身'),
      breath('卷起时呼气把气吐净，下放时吸气')
    ],
    regression: '改用平板垫上卷腹，或减小下斜角度',
    progression: '顶端停顿 2–3 秒，或双手伸向大腿方向增加力臂',
    dosage: '10–15 次 × 2–3 组',
    selfCheck: '下巴与胸口之间能保持一拳距离，卷起后可以暂停',
    restSec: 45
  },
  {
    id: 'ex-lying-leg-raise',
    name: '仰卧直腿举腿',
    muscle: '核心',
    group: GROUPS.machine,
    equipmentIds: ['eq-bench-handle'],
    note: '练下腹与髋屈肌。腰一旦离凳就屈膝或减小幅度',
    originalName: '仰卧直腿举腿',
    targetMuscles: '腹直肌下段、髂腰肌（髋屈肌）',
    coachCues: [
      coach('躺平手扶后方把手'),
      coach('双腿伸直并拢'),
      coach('腹部发力向上抬，顶端稍停'),
      coach('控制下放，腰贴紧凳面')
    ],
    cues: [
      pose('骨盆微微后倾，先把下背压向凳面再开始'),
      force('抬到与地面接近垂直，下放用 2–3 秒，腿越低越要慢'),
      feel('下腹持续紧张，腿落到越低腹部越吃力'),
      avoid('下背拱起离凳；腿落得过低失控砸下去；靠甩腿起步；憋气'),
      breath('抬腿时呼气，下放时吸气')
    ],
    regression: '屈膝做，或下放时只到约 45°',
    progression: '顶端把臀部微微抬离凳面，或脚踝夹轻哑铃',
    dosage: '8–12 次 × 2–3 组',
    selfCheck: '整组下来下背与凳面之间塞不进一只手',
    restSec: 45
  },
  // ── 12.18 热身 / 肩袖激活 ───────────────────────────────────────────
  {
    id: 'ex-dumbbell',
    name: '站姿哑铃肩外旋（Goal Post Squeeze / W 字后缩）',
    muscle: '肩',
    group: GROUPS.activation,
    equipmentIds: ['eq-dumbbell'],
    note: '原记录第 1 项「哑铃」与第 8 项「90° 站姿肩胛骨后缩」为同一动作，确认做 20 次 × 3 组；开胸 / 改善圆肩的激活动作，用轻重量',
    originalName: '哑铃 / 90° 站姿肩胛骨后缩（Goal Post Squeeze）',
    targetMuscles: '冈下肌、小圆肌等肩袖外旋肌，菱形肌、中下斜方肌（背部挤压发力）',
    coachCues: [
      coach('掌心朝上，与大臂垂直'),
      coach('然后向外推'),
      coach('感受背部挤压发力')
    ],
    cues: [
      pose('双脚与肩同宽站稳，膝盖微屈，核心收紧，不挺腰'),
      pose('手肘位置固定、大臂不动，全程不抬肘、不甩臂'),
      force('推出去 1–2 秒、回 2–3 秒，全程匀速，不靠惯性'),
      breath('向外推时呼气，还原时吸气'),
      avoid('耸肩、挺腰；大臂跟着外摆；用哑铃的惯性甩开；手腕折起'),
      why('肩袖和中背部的激活动作，先把挤压感找准，重量宁轻勿重')
    ],
    regression: '徒手做，或改为侧卧哑铃肩外旋',
    progression: '加一点重量，或接面拉（Face Pull）',
    dosage: '20 次 × 3 组',
    selfCheck: '做完是背中间发酸，不是脖子和肩膀；回程能控制住',
    restSec: 45
  },
  {
    id: 'ex-stick',
    name: '双手举棍（体操棍）',
    muscle: '肩',
    group: GROUPS.activation,
    equipmentIds: ['eq-stick'],
    note: '原记录写「棍子」。肩部活动度与过顶模式的动作，算热身，不追求速度',
    originalName: '棍子 / 双手举棍（体操棍）',
    targetMuscles: '三角肌、斜方肌下束、前锯肌；同时拉伸胸大肌与背阔肌',
    coachCues: [],
    cues: [
      pose('正握体操棍，握距略宽于肩（肩紧可以握更宽），手臂伸直'),
      ...BASE_STANCE,
      force('从大腿前侧缓慢上举过头顶，到最高点短暂停留 1–2 秒，再缓慢放回'),
      force('上举过程中肩胛骨先上回旋、再上提，保持肩膀远离耳朵'),
      feel('肩胛骨贴着胸廓滑动，胸和背有温和的拉伸感，肩关节不卡不痛'),
      avoid('挺腰、肋骨外翻来「够」高度；手肘弯曲；憋气；肩膀耸到耳朵'),
      why('把过顶举手的肩胛节律练顺，是之后推举、下拉、引体向上的基础')
    ],
    regression: '握距加宽、只举到能保持腰部中立的高度',
    progression: '握距逐步收窄，或改成举过头顶后向后画圆（过顶绕肩）',
    dosage: '10–15 次 × 2 组，或每次上课前 1–2 组',
    selfCheck: '从侧面看腰的弧度全程不变',
    restSec: 45
  },
  // ── 12.18 背部主项 ─────────────────────────────────────────────────
  {
    id: 'ex-lat-pulldown',
    name: '坐姿下拉',
    muscle: '背',
    group: GROUPS.back,
    equipmentIds: ['eq-lat-pulldown'],
    note: '背阔肌的入门拉类动作，建立「先沉肩、再用背拉」的模式',
    originalName: '坐姿下拉',
    targetMuscles: '背阔肌为主，大圆肌、肱二头肌、中下斜方肌协助',
    coachCues: [],
    cues: [
      pose('大腿压垫压紧，坐稳；正握横杆，握距略宽于肩，胸口挺起，身体微微后仰约 10°'),
      force('第一步先做肩胛骨下沉，再屈肘把横杆拉到锁骨上方 / 上胸位置，肘部指向地面'),
      force('顶端挺胸稍停 1 秒，再用 2–3 秒控制回位，让手臂慢慢伸直、肩胛骨随之上回旋'),
      feel('腋下后方到腰侧的背阔肌被拉长再收紧，而不是小臂发酸'),
      avoid('身体大幅后仰借体重拉；拉到颈后；含胸圆背；回位时耸肩、让配重片砸下去；手腕向后折'),
      breath('下拉时呼气，回位时吸气')
    ],
    regression: '换对握窄距把手，或减轻重量先做「半程 + 充分沉肩」',
    progression: '逐步加重；能标准完成 8–10 次后，过渡到助力引体向上',
    dosage: '10–15 次 × 2–3 组，组间休 60–90 秒',
    selfCheck: '拉到最低点时肘在身体两侧、胸挺着，回程比拉下慢',
    restSec: 90
  },
  {
    id: 'ex-assisted-pullup',
    name: '助力引体向上',
    muscle: '背',
    group: GROUPS.back,
    equipmentIds: ['eq-assisted-pullup'],
    note: '用配重抵消一部分体重，练的是引体向上的完整发力路径',
    originalName: '助力引体向上',
    targetMuscles: '背阔肌、大圆肌、肱二头肌，核心保持身体稳定',
    coachCues: [],
    cues: [
      pose('双手略宽于肩握杠，膝盖或脚踩助力垫，身体自然悬垂并成一条直线'),
      force('先沉肩、肩胛骨下沉后缩，再把胸口拉向横杠，肘部向下向后收'),
      force('下巴过杠或胸口接近杠后稍停，再用 2–3 秒控制下放，手臂接近伸直'),
      feel('腋下与背部主导发力，肱二头肌是配角'),
      avoid('只靠手臂「掰」上去；蹬腿、摆身借力；下放自由落体；肩膀耸到耳朵夹脖子'),
      breath('上拉时呼气，下放时吸气'),
      why('助力越多越容易，逐步减少助力重量就是最清晰的进步曲线')
    ],
    regression: '增加助力重量，或改做离心引体（跳上去、慢慢放 5 秒）',
    progression: '每次减少一点助力重量，直到自重完成',
    dosage: '6–12 次 × 2–3 组，组间休 90 秒',
    selfCheck: '下放最后 1 秒仍有控制，肩膀没有被拉到耳朵',
    restSec: 90
  },
  {
    id: 'ex-bent-cable',
    name: '俯身绳索',
    muscle: '背',
    group: GROUPS.back,
    equipmentIds: ['eq-cable'],
    note: '待补充具体动作（俯身划船 / 直臂下压等）。以下要点按「屈髋俯身绳索划船」整理，教练确认后可改名',
    originalName: '俯身绳索',
    targetMuscles: '中背部：菱形肌、中下斜方肌、背阔肌，后三角肌协助',
    coachCues: [],
    cues: [
      pose('面对低位绳索，双手握把手，向后退一步让绳索有张力；屈髋俯身约 45°，膝盖微屈，背部挺直、核心收紧'),
      force('先做肩胛骨后缩，再带动手肘贴着身体向后拉，把手拉到下腹 / 肋骨下缘'),
      force('顶端停 1 秒夹紧背部，缓慢还原，还原时肩胛骨自然前伸'),
      feel('两肩胛骨之间被挤紧，背部有厚度感'),
      avoid('圆背或过度挺腰；用腰的起伏带动重量；耸肩；手臂拉得太直让肘超伸'),
      breath('后拉时呼气，还原时吸气')
    ],
    regression: '改坐位绳索划船（有靠背支撑下背）',
    progression: '换单臂拉，顶端停顿 2 秒',
    dosage: '10–15 次 × 2–3 组',
    selfCheck: '躯干角度整组不变，手肘贴近身体向后走',
    restSec: 60
  },
  // ── 12.18 核心 / 心肺 ──────────────────────────────────────────────
  {
    id: 'ex-plank-knee-tuck',
    name: '俯撑提膝',
    muscle: '核心',
    group: GROUPS.core,
    equipmentIds: [],
    note: '平板支撑姿势下的动态核心动作，也可以当作短心肺间歇',
    originalName: '俯撑提膝',
    targetMuscles: '腹直肌、腹斜肌、髋屈肌，肩带与三头肌等长支撑',
    coachCues: [],
    cues: [
      pose('双手在肩膀正下方，五指张开压地；从头到脚跟成一条直线，肩胛骨撑开不塌'),
      force('腹部发力把一侧膝盖收向胸口，稍停后还原，左右交替'),
      feel('腹部收紧、肩膀稳定，身体像一块板一样不晃动'),
      avoid('塌腰或撅臀；肩膀跑到手腕后面；膝盖落地偷休息；追求速度导致身体左右扭'),
      breath('每次收膝时呼气，还原时吸气')
    ],
    regression: '改为高位斜面（手撑凳子）的登山者，或放慢速度单次交替',
    progression: '加快节奏做 20 秒高强度，或加滑盘 / 悬吊带收膝',
    dosage: '左右合计 15–30 次 × 2–3 组',
    selfCheck: '侧面看臀部高度始终不变',
    restSec: 45
  },
  {
    id: 'ex-battle-rope',
    name: '战绳波浪',
    muscle: '全身',
    group: GROUPS.core,
    equipmentIds: ['eq-battle-rope'],
    note: '原记录写「绳子」。按秒计时的心肺动作，不能算容量，fitlog 中记为「秒」',
    originalName: '绳子 / 战绳波浪',
    targetMuscles: '三角肌、肩带、前臂；核心抗旋转；股四头肌等长支撑',
    coachCues: [],
    cues: [
      pose('面对绳头，双脚与肩同宽，屈膝屈髋成浅蹲，重心略低，背部挺直'),
      force('双手交替上下抖动，把波浪一直送到绳尾；幅度不用大，节奏要连续'),
      feel('肩膀和前臂发酸，核心一直绷住抵抗身体的旋转'),
      avoid('站得太直只用手臂「拍」绳子；憋气；驼背塌肩；波浪在手边就断掉'),
      breath('短促有节奏地呼吸，不要憋气，30 秒内保持节奏一致'),
      why('是力量课结尾常用的心肺收口，30 秒一组既能练到心肺也不干扰恢复')
    ],
    regression: '双手同步的双波浪，或 20 秒一组',
    progression: '30 秒工作 / 30 秒休息做 4–6 轮，或交替波浪加深蹲跳',
    dosage: '30 秒 × 2–4 组，组间休 30–60 秒',
    selfCheck: '绳尾的波浪始终能到达、不断裂',
    restSec: 60
  },
  // ── 12.15 体能测试 ─────────────────────────────────────────────────
  {
    id: 'ex-step-touch',
    name: '交替踏步',
    muscle: '有氧',
    group: GROUPS.test,
    equipmentIds: [],
    note: '体能测试 · 有氧耐力。原记录未写具体测试方案与成绩',
    originalName: '交替踏步',
    targetMuscles: '心肺系统为主，股四头肌、小腿参与',
    coachCues: [],
    cues: [
      pose('站姿直立，面前放一步高（约 20–30 cm）的台阶'),
      force('左右脚交替上下台阶，保持固定节奏，膝盖与脚尖方向一致'),
      avoid('身体过度前倾；全脚掌踩不到台阶；节奏忽快忽慢'),
      why('固定时间的踏步次数 / 结束时心率，可作为有氧耐力的基准，方便之后复测对比')
    ],
    testCriteria: '记录规定时间内的完成次数与结束时心率（或恢复心率）',
    selfCheck: '完成后 1 分钟内心率明显下降',
    restSec: 0
  },
  {
    id: 'ex-pushup',
    name: '俯卧撑 / 跪姿俯卧撑',
    muscle: '胸',
    group: GROUPS.test,
    equipmentIds: [],
    note: '体能测试 · 上肢推力量与肌耐力。标准俯卧撑做不动时用跪姿，两个版本分开记数',
    originalName: '俯卧撑 / 跪姿俯卧撑',
    targetMuscles: '胸大肌、肱三头肌、三角肌前束，核心等长稳定',
    coachCues: [],
    cues: [
      pose('手略宽于肩，手掌在胸两侧；从头到脚跟成一条直线'),
      force('屈肘下降让胸口接近地面，肘与身体约 45°，再推起至手臂接近伸直'),
      avoid('塌腰或撅臀；手肘外展成 90°；下巴先着地；只做半程'),
      breath('下降吸气，推起呼气')
    ],
    regression: '跪姿俯卧撑，或手撑在台阶 / 凳子上（上斜）',
    progression: '标准俯卧撑 → 下斜俯卧撑 → 加负重',
    testCriteria: '记录一次能标准完成的最大次数（标准 / 跪姿分开记）',
    selfCheck: '整个过程身体是一条线，胸口能降到一拳高度',
    restSec: 0
  },
  {
    id: 'ex-situp',
    name: '仰卧起坐',
    muscle: '核心',
    group: GROUPS.test,
    equipmentIds: [],
    note: '体能测试 · 核心肌耐力。测试按固定时间计次',
    originalName: '仰卧起坐',
    targetMuscles: '腹直肌、髋屈肌',
    coachCues: [],
    cues: [
      pose('仰卧屈膝，双脚踩地固定，双手交叉放胸前'),
      force('腹部发力把上身卷起，肘接近或触到大腿后缓慢躺下'),
      avoid('抱头拉脖子；双脚抬起；靠甩手臂借力'),
      breath('起身呼气，躺下吸气')
    ],
    regression: '改为卷腹（肩胛离地即可）',
    progression: '改为 45 秒 / 1 分钟计时，追求节奏稳定',
    testCriteria: '记录 1 分钟内标准完成的次数',
    selfCheck: '每次起身都是腹肌先动，脖子不酸',
    restSec: 0
  },
  {
    id: 'ex-leg-raise-circle',
    name: '仰卧举腿画圈',
    muscle: '核心',
    group: GROUPS.test,
    equipmentIds: [],
    note: '体能测试 · 下腹与核心控制',
    originalName: '仰卧举腿画圈',
    targetMuscles: '腹直肌下段、腹斜肌、髋屈肌',
    coachCues: [],
    cues: [
      pose('仰卧，双手放在身体两侧或臀下，双腿抬起伸直并拢'),
      force('用下腹控制，双腿在空中画圈，圈要小而慢，顺时针与逆时针都要做'),
      avoid('下背离地拱起；靠惯性甩腿；圈画得过大导致腰部晃'),
      breath('画圈时保持均匀呼吸，不要憋气')
    ],
    regression: '屈膝画圈，或单腿画圈',
    progression: '腿放得更低、圈更大，但不以腰部离地为代价',
    testCriteria: '记录能连续完成且不借力的圈数（两个方向）',
    selfCheck: '下背始终贴地，圈的轨迹是圆的',
    restSec: 0
  },
  {
    id: 'ex-squat',
    name: '深蹲',
    muscle: '腿',
    group: GROUPS.test,
    equipmentIds: [],
    note: '体能测试 · 下肢力量与活动度。测试时关注深度与膝盖轨迹',
    originalName: '深蹲',
    targetMuscles: '股四头肌、臀大肌，核心维持躯干稳定',
    coachCues: [],
    cues: [
      pose('双脚与肩同宽或略宽，脚尖略微外展，脚掌踩实，胸口挺起'),
      force('髋与膝同时弯曲，像向后坐椅子一样蹲到大腿约与地面平行，膝盖朝脚尖方向，再站起'),
      avoid('膝盖内扣；脚后跟离地；圆背或过度前倾；起身时先抬臀'),
      breath('下蹲吸气，站起呼气')
    ],
    regression: '扶墙或扶桌深蹲，坐凳深蹲（箱蹲）',
    progression: '高脚杯深蹲（持一只哑铃）→ 杠铃深蹲',
    testCriteria: '记录标准深蹲的最大次数，同时观察深度、膝盖轨迹、脚跟是否离地',
    selfCheck: '蹲到底时脚跟不离地，膝盖对准脚尖，背部保持平直',
    restSec: 0
  },
  {
    id: 'ex-closed-eye-step',
    name: '闭眼踏步试验',
    muscle: '全身',
    group: GROUPS.test,
    equipmentIds: [],
    note: '体能测试 · 平衡 / 本体感觉。闭眼后靠前庭和本体感觉维持位置',
    originalName: '闭眼踏步试验',
    targetMuscles: '前庭与本体感觉系统，小腿、踝周稳定肌',
    coachCues: [],
    cues: [
      pose('在地面贴两条交叉的线，双脚站在交点，身体直立，闭眼'),
      force('以固定节奏原地踏步规定时间，结束后睁眼看身体偏移的方向与距离'),
      avoid('踏得忽快忽慢；膝盖抬得过低；测试时憋气紧张'),
      why('闭眼后视觉补偿被去掉，偏移量反映平衡与本体感觉，也可看左右两侧差异')
    ],
    regression: '先睁眼做同样的节奏，再闭眼',
    progression: '延长踏步时间，或站在软垫上进行',
    testCriteria: '记录规定时间（常见 50 步 / 60 秒）后偏移的距离（cm）与偏转角度，向左或向右',
    selfCheck: '睁眼后仍基本停在原位附近，没有明显旋转',
    restSec: 0
  }
];

// ── 动作词典（开源动作库本地化）────────────────────────────────
// 常用动作速查，词条 = 使用说明 + 姿势 / 发力 / 易错点，进种子后填满动作库
export const DICT = [
  ...CHEST,
  ...BACK,
  ...LEGS,
  ...GLUTES,
  ...SHOULDER,
  ...ARMS,
  ...CORE,
  ...CARDIO,
  ...FULLBODY,
  ...EXTRA
];

const EQUIP_KIND = {
  杠铃: '自由重量', 曲杆: '自由重量', 哑铃: '自由重量', 壶铃: '自由重量', 药球: '自由重量',
  弹力带: '其他', 跳绳: '其他', 轮胎: '其他',
  卧推凳: '其他', 上斜凳: '其他', 下斜凳: '其他', 臀推凳: '其他', 牧师凳: '其他', 罗马椅: '其他',
  双杠架: '其他', 引体杠: '其他', 跳箱: '其他', 雪橇: '其他', 瑞士球: '其他', 健腹轮: '其他',
  史密斯机: '固定器械', 推胸机: '固定器械', 蝴蝶机: '固定器械', 坐姿划船机: '固定器械',
  T杠划船架: '固定器械', 哈克深蹲机: '固定器械', 腿举机: '固定器械', 腿弯举机: '固定器械',
  腿内收机: '固定器械', 提踵机: '固定器械', 推肩机: '固定器械', 侧平举机: '固定器械', 卷腹机: '固定器械',
  跑步机: '有氧', 椭圆机: '有氧', 划船机: '有氧', 动感单车: '有氧', 风阻单车: '有氧',
  登山机: '有氧', 台阶机: '有氧', 滑雪机: '有氧'
};

// 词典里的器材名 → 器材库条目；同名复用已有器材
const BASE_EQUIPMENT = BASE_EQUIPMENT_RAW.map((item) => ({ ...item, origin: 'course' }));
const equipmentByName = new Map(BASE_EQUIPMENT.map((item) => [item.name, item]));
const dictGearNames = [...new Set(DICT.flatMap((item) => item.equipmentNames || []))]
  .filter((name) => !equipmentByName.has(name))
  .sort((a, b) => a.localeCompare(b, 'zh-CN'));
const dictEquipment = dictGearNames.map((name, index) => {
  const entry = { id: `eq-d-${String(index + 1).padStart(2, '0')}`, name, kind: EQUIP_KIND[name] || '其他', origin: 'dict', note: '' };
  equipmentByName.set(name, entry);
  return entry;
});

export const EQUIPMENT = [...BASE_EQUIPMENT, ...dictEquipment];

const gearIds = (names) =>
  [...new Set((names || []).map((name) => equipmentByName.get(name)?.id).filter(Boolean))];

export const EXERCISES = [
  ...BASE_EXERCISES.map((item) => ({ ...item, origin: 'course' })),
  ...DICT.map((item) => ({ ...item, origin: 'dict', equipmentIds: gearIds(item.equipmentNames) }))
];
