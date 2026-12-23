// 三节课的记录与原笔记来源。动作本身（要点 / 器材 / 部位）见 build-seed-data.mjs。

export const SESSIONS = [
  {
    id: 's-20261215',
    date: [2026, 11, 15],
    time: '19:00',
    durationMin: 60,
    kind: 'test',
    muscles: ['全身'],
    focus: '体测基准',
    title: '体能测试',
    source: '原笔记「12.15 体能测试」：6 个测试项目，未记组次与成绩。',
    notes:
      '目的：建立起点数据，为 12.18 / 12.21 的训练提供基准，之后每 4–6 周复测一次对比。\n' +
      '测试项目：交替踏步、俯卧撑 / 跪姿俯卧撑、仰卧起坐、仰卧举腿画圈、深蹲、闭眼踏步试验。\n' +
      '未记组次与成绩；下次复测时把成绩填进每组的「备注」，或用 RPE 和课后小结记感受。',
    plainNotes: '体能测试：6 个项目，未记组次与成绩，作为训练起点基准。',
    observation: '6 个项目覆盖有氧耐力、上肢推、核心耐力、下肢力量与平衡，选得比较全面。',
    next: '把每个项目的次数 / 距离 / 角度补记下来，形成可对比的基准表；4–6 周后复测。',
    groups: [{ name: '', items: [['ex-step-touch'], ['ex-pushup'], ['ex-situp'], ['ex-leg-raise-circle'], ['ex-squat'], ['ex-closed-eye-step']] }]
  },
  {
    id: 's-20261218',
    date: [2026, 11, 18],
    time: '19:00',
    durationMin: 60,
    kind: 'pt',
    muscles: ['背', '核心', '肩'],
    focus: '背 / 核心循环',
    title: '私教课 · 背 / 核心',
    source: '原笔记「12.18 私教课」：8 个项目，其中第 1 项「哑铃」与第 8 项「90° 站姿肩胛骨后缩」确认为同一动作，合并为一项。',
    notes:
      '结构：肩袖激活 → 背部主项 → 核心 → 心肺，共 15 组。\n' +
      '哑铃肩外旋 20 次 × 3 组，其余多为 15 次 × 2 组，战绳 30 秒 × 2 组。\n' +
      '哑铃肩外旋、双手举棍是激活动作，用轻重量、动作质量优先。',
    plainNotes: '循环训练：肩袖激活 → 背部主项 → 核心 → 心肺，共 15 组。',
    observation: '背的三个动作（下拉、引体、俯身绳索）都是 15 次 × 2 组，对新手偏高次数、低组数，重点在动作模式。',
    next: '下次可以把下拉 / 引体加到 3 组并记重量；俯身绳索向教练确认具体动作后改名。',
    groups: [
      { name: '热身 / 肩袖激活', items: [['ex-dumbbell', 3, 20, '热身激活，轻重量，动作质量优先'], ['ex-stick', 2, 20, '活动肩，不求速度']] },
      {
        name: '背部主项',
        items: [
          ['ex-lat-pulldown', 2, 15, '记重量，下次可比'],
          ['ex-assisted-pullup', 2, 15, '记助力重量，越少越强'],
          ['ex-bent-cable', 2, 15, '具体动作待教练确认']
        ]
      },
      { name: '核心 / 心肺', items: [['ex-plank-knee-tuck', 2, 15, '左右合计 15 次'], ['ex-battle-rope', 2, 30, '按秒计时，波浪送到绳尾', 'sec']] }
    ]
  },
  {
    id: 's-20261221',
    date: [2026, 11, 21],
    time: '19:00',
    durationMin: 60,
    kind: 'pt',
    muscles: ['臀', '腿', '核心'],
    focus: '臀 / 腿 / 核心',
    title: '私教课 · 臀 / 腿 / 核心',
    source: '原笔记「12.21 私教课」：徒手 / 功能动作 2 个 + 器械动作 4 个，以教练要领为主，未记组次与重量。',
    notes:
      '结构：徒手 / 功能动作激活臀部 → 器械孤立动作 → 核心，共 6 个动作。\n' +
      '本节课重点在「学会发力」：臀部找感觉、核心全程压住腰，未记组次。\n' +
      '动作顺序提示：先做徒手的髋铰链与髋外展，再上器械，臀的感觉会更容易找到。',
    plainNotes: '徒手 / 功能动作 + 器械动作，重点在发力要领，未记组次。',
    observation: '6 个动作里 3 个练臀：点地单腿硬拉练髋铰链，扶墙髋外展徒手激活臀中肌，坐姿髋外展机上负重，两者配合不是重复。',
    next: '下节课按建议的 2–3 组补记组次与重量，让「要点课」变成可对比的训练记录。',
    groups: [
      { name: '徒手 / 功能动作', items: [['ex-kickstand-rdl'], ['ex-wall-hip-abduction']] },
      { name: '器械动作', items: [['ex-hip-abduction-machine'], ['ex-leg-extension'], ['ex-decline-crunch'], ['ex-lying-leg-raise']] }
    ]
  }
];

export const TEMPLATES = [
  {
    id: 'plan-back-core',
    name: '背 / 核心循环（照 12.18）',
    split: '拉',
    sourceSessionId: 's-20261218',
    note: '来自 12.18 私教课。重量先填 0，第一次照练后把实际重量补上；战绳按秒计时，模板里以「次数」填入 30，开练时切换成「秒」。',
    blocks: [
      ['ex-dumbbell', 3, 20, '热身激活，轻重量或徒手'],
      ['ex-stick', 2, 20, '活动肩，不求速度'],
      ['ex-lat-pulldown', 3, 12, '比 12.18 多 1 组，能完成再加重'],
      ['ex-assisted-pullup', 3, 10, '记助力重量，逐步减少助力'],
      ['ex-bent-cable', 3, 12, '动作确认后改名'],
      ['ex-plank-knee-tuck', 3, 20, '左右合计 20 次'],
      ['ex-battle-rope', 3, 30, '单位切换成「秒」']
    ]
  },
  {
    id: 'plan-glute-leg-core',
    name: '臀 / 腿 / 核心（照 12.21）',
    split: '腿',
    sourceSessionId: 's-20261221',
    note: '来自 12.21 私教课。原课未记组次，这里按动作性质给出建议组次，照练后按实际完成量修改。',
    blocks: [
      ['ex-wall-hip-abduction', 2, 15, '热身，每侧 15 次'],
      ['ex-kickstand-rdl', 3, 10, '每侧 10 次'],
      ['ex-hip-abduction-machine', 3, 15, '轻重量，顶端停 1 秒'],
      ['ex-leg-extension', 3, 15, '慢放 2–3 秒'],
      ['ex-decline-crunch', 3, 12, '上背卷起即可'],
      ['ex-lying-leg-raise', 3, 10, '腰始终贴凳']
    ]
  },
  {
    id: 'plan-fitness-test',
    name: '体能测试（每 4–6 周复测）',
    split: '全身',
    sourceSessionId: 's-20261215',
    note: '来自 12.15 体能测试。复测时把成绩填在每组的备注里，方便和上一次对比。',
    blocks: [
      ['ex-step-touch', 1, 1, '记规定时间内的次数与结束心率'],
      ['ex-pushup', 1, 1, '记标准俯卧撑最大次数'],
      ['ex-situp', 1, 1, '记 1 分钟次数'],
      ['ex-leg-raise-circle', 1, 1, '记连续圈数'],
      ['ex-squat', 1, 1, '记最大次数并观察深度'],
      ['ex-closed-eye-step', 1, 1, '记偏移距离与方向']
    ]
  }
];
