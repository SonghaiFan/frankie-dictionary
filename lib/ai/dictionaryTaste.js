import { data as builtInData } from "@/public/data/data";

/**
 * Distilled editorial taste of 蓝色词典 (Frankie Dictionary),
 * analyzed directly from all 149 built-in entries in public/data/data.js.
 */
export const DICTIONARY_TASTE_SUMMARY = {
  essence:
    "给日常的词，另一种解释——不是规范工具辞典的客观释义，而是一场温柔、锐利、带一点克莱因蓝忧郁与冷幽默的文字游戏，把注意力从字面含义移向说出或经历它时的微妙感受。",
  voice: [
    "极简克制：中文释义通常 2–18 字，一句定音，留白充足，绝不解释笑点或赘述。",
    "情绪克莱因蓝：轻盈、清醒、微凉而有温度；既能一针见血地自嘲，也能不动声色地温柔。",
    "拒绝说教与鸡汤：不写百科定义、不用网络烂梗、不煽情堆砌形容词、不滥用感叹号或表情符号。",
  ],
  devices: [
    {
      id: "digital_metaphor",
      name: "数字/游戏/科技隐喻转译情感与日常",
      examples: ["晚安 → 每天聊天的存档点", "早安 → 读档", "暧昧 → 《游客登录》", "失眠 → 梦的接触不良", "敏感 → 摇一摇跳转广告", "床 → 磁吸无线充电宝"],
    },
    {
      id: "conceptual_wit",
      name: "金融/法律/医学/物理概念的冷幽默降维",
      examples: ["偏爱 → 你拥有一个人百分之五十一的股权", "失望 → 没及时抛售的希望", "绝望 → 希望产生的利息", "痛苦 → 善良的增值税", "成熟 → 慢性的不治之症", "夏天 → 受热后膨胀的时间"],
    },
    {
      id: "poetic_blue",
      name: "诗意微距与感官具象",
      examples: ["回忆 → 只有一个观众的电影", "陨石 → 被放弃的愿望", "海浪 → 海褪去的壳", "心疼 → 两滴泪变成一滴泪", "遗憾 → 记忆的锚点", "永远 → 开始于结束的瞬间"],
    },
    {
      id: "everyday_irony",
      name: "日常荒诞与冷面人间观察",
      examples: ["口罩 → 眼镜加湿器", "充电线 → 人类给自己发明的链子", "星期一 → 可重复利用的刑期", "星期天 → 过了晚上八点就属于星期一", "早饭 → 传说", "早起 → 极限运动"],
    },
    {
      id: "relational_tenderness",
      name: "亲密关系的锋利与柔软",
      examples: ["欣赏 → 一种清澈的爱", "撒娇 → 柔软只对柔软有用", "礼物 → 不停的在某一刻庆祝我们相遇", "亲吻 → 交换秘密", "拥抱 → 一种人类容易缺乏的维生素", "委婉 → 刺向他人时，决定在刀刃上撒上止痛药"],
    },
  ],
};

/**
 * Curated high-signal few-shot examples distilled from public/data/data.js,
 * spanning all five core rhetorical devices with polished English paraphrases.
 */
export const CURATED_FEW_SHOT_EXAMPLES = [
  {
    style: "digital_metaphor",
    term: "晚安",
    term_en: "Good night",
    definition: "每天聊天的存档点",
    definition_en: "Save point for the day's conversation",
  },
  {
    style: "digital_metaphor",
    term: "失眠",
    term_en: "Insomnia",
    definition: "梦的接触不良",
    definition_en: "A loose connection to dreams",
  },
  {
    style: "digital_metaphor",
    term: "暧昧",
    term_en: "Ambiguity",
    definition: "《游客登录》",
    definition_en: "Guest Login",
  },
  {
    style: "digital_metaphor",
    term: "床",
    term_en: "Bed",
    definition: "磁吸无线充电宝",
    definition_en: "A magnetic wireless power bank",
  },
  {
    style: "conceptual_wit",
    term: "偏爱",
    term_en: "Partiality",
    definition: "你拥有一个人百分之五十一的股权",
    definition_en: "Holding a 51% stake in someone",
  },
  {
    style: "conceptual_wit",
    term: "失望",
    term_en: "Disappointment",
    definition: "没及时抛售的希望",
    definition_en: "Hope you didn't sell off in time",
  },
  {
    style: "conceptual_wit",
    term: "成熟",
    term_en: "Maturity",
    definition: "慢性的不治之症",
    definition_en: "A chronic, incurable condition",
  },
  {
    style: "conceptual_wit",
    term: "夏天",
    term_en: "Summer",
    definition: "受热后膨胀的时间",
    definition_en: "Time that expands when heated",
  },
  {
    style: "poetic_blue",
    term: "回忆",
    term_en: "Memory",
    definition: "只有一个观众的电影",
    definition_en: "A film playing for an audience of one",
  },
  {
    style: "poetic_blue",
    term: "陨石",
    term_en: "Meteorite",
    definition: "被放弃的愿望",
    definition_en: "An abandoned wish",
  },
  {
    style: "poetic_blue",
    term: "海浪",
    term_en: "Sea wave",
    definition: "海褪去的壳",
    definition_en: "The shell shed by the sea",
  },
  {
    style: "poetic_blue",
    term: "遗憾",
    term_en: "Regret",
    definition: "记忆的锚点",
    definition_en: "The anchor point of memory",
  },
  {
    style: "poetic_blue",
    term: "永远",
    term_en: "Forever",
    definition: "开始于结束的瞬间",
    definition_en: "Begins at the moment it ends",
  },
  {
    style: "everyday_irony",
    term: "口罩",
    term_en: "Facemask",
    definition: "眼镜加湿器",
    definition_en: "A humidifier for glasses",
  },
  {
    style: "everyday_irony",
    term: "星期一",
    term_en: "Monday",
    definition: "可重复利用的刑期",
    definition_en: "A reusable prison sentence",
  },
  {
    style: "everyday_irony",
    term: "窗帘",
    term_en: "Curtain",
    definition: "人造夜晚",
    definition_en: "Artificial night",
  },
  {
    style: "relational_tenderness",
    term: "撒娇",
    term_en: "Coquetry",
    definition: "柔软只对柔软有用",
    definition_en: "Softness only works on softness",
  },
  {
    style: "relational_tenderness",
    term: "拥抱",
    term_en: "Embrace",
    definition: "一种人类容易缺乏的维生素",
    definition_en: "A vitamin humans easily run low on",
  },
  {
    style: "relational_tenderness",
    term: "委婉",
    term_en: "Euphemism",
    definition: "刺向他人时，决定在刀刃上撒上止痛药",
    definition_en: "Sprinkling painkillers on the blade before striking",
  },
  {
    style: "poetic_blue",
    term: "梦",
    term_en: "Dream",
    definition: "阅后即焚",
    definition_en: "Burn after reading",
  },
];

/**
 * Fresh everyday concepts (intentionally not already in built-in data.js)
 * used when the user asks for "随机灵感 / Surprise me".
 */
export const SURPRISE_CONCEPTS = [
  "草稿箱",
  "已读",
  "耳机",
  "黄昏",
  "雨伞",
  "电梯",
  "行李箱",
  "备忘录",
  "红绿灯",
  "回声",
  "打哈欠",
  "午睡",
  "天气预报",
  "电量1%",
  "购物车",
  "夜班车",
  "旧外套",
  "橱窗",
  "借口",
  "暗号",
  "纪念品",
  "路灯",
  "静音",
  "撤回",
  "候机厅",
  "便利店",
  "秋风",
  "微醺",
  "书签",
  "凌晨三点",
];

function sampleDynamicExamples(promptText, excludeTerm, count = 4) {
  const curatedTerms = new Set(CURATED_FEW_SHOT_EXAMPLES.map((item) => item.term));
  const pool = builtInData.filter(
    (item) =>
      item.中文 &&
      item.释义 &&
      item.中文 !== "蓝色词典" &&
      item.中文 !== excludeTerm &&
      !curatedTerms.has(item.中文)
  );

  // Prefer entries with crisp, compact definitions for strong stylistic signal.
  const crispPool = pool.filter((item) => item.释义.length >= 2 && item.释义.length <= 24);
  const candidates = crispPool.length >= count ? crispPool : pool;

  // Deterministic-feeling yet varied selection salted by prompt and time.
  const picked = [];
  const usedIndices = new Set();
  const seed = (promptText || "").split("").reduce((acc, ch) => acc + ch.charCodeAt(0), Date.now() % 997);

  for (let i = 0; i < candidates.length && picked.length < count; i += 1) {
    const idx = (seed + i * 17) % candidates.length;
    if (usedIndices.has(idx)) continue;
    usedIndices.add(idx);
    const entry = candidates[idx];
    picked.push({
      term: entry.中文,
      term_en: entry.英文 || "",
      definition: entry.释义,
      definition_en: entry.英文释义 || "",
    });
  }

  return picked;
}

export function pickSurpriseConcept(excludeTerms = []) {
  const existing = new Set([
    ...builtInData.map((item) => item.中文),
    ...excludeTerms.filter(Boolean),
  ]);
  const fresh = SURPRISE_CONCEPTS.filter((concept) => !existing.has(concept));
  const list = fresh.length > 0 ? fresh : SURPRISE_CONCEPTS;
  return list[Math.floor(Math.random() * list.length)];
}

export function getExistingDefinitionsForTerm(term) {
  const normalized = (term || "").trim();
  if (!normalized) return [];
  return builtInData
    .filter((item) => item.中文 === normalized)
    .map((item) => item.释义);
}

export function buildTermGenerationMessages({
  prompt = "",
  mode = "prompt",
  previousDefinitions = [],
} = {}) {
  const cleanPrompt = String(prompt || "").trim().slice(0, 200);
  const isRandom = mode === "random" || !cleanPrompt;
  const surpriseConcept = isRandom ? pickSurpriseConcept() : null;

  const curatedSample = CURATED_FEW_SHOT_EXAMPLES.map(({ term, term_en, definition, definition_en }) => ({
    term,
    term_en,
    definition,
    definition_en,
  }));

  const dynamicSample = sampleDynamicExamples(cleanPrompt || surpriseConcept, cleanPrompt, 4);
  const fewShotExamples = [...curatedSample.slice(0, 14), ...dynamicSample];

  const existingDefs = cleanPrompt ? getExistingDefinitionsForTerm(cleanPrompt) : [];
  const avoidList = [...new Set([...existingDefs, ...previousDefinitions.filter(Boolean)])].slice(0, 8);

  const system = `你是「蓝色词典（Frankie Dictionary）」的首席词条编辑。
蓝色词典是一场文字游戏，不是规范工具辞典——它为日常的词、物件、情绪与瞬间，给出另一种令人会心一笑或微微一怔的解释。

【编辑审美与风格准则】
1. 解构视角：不要解释词的字面意思，而要捕捉人们说出或经历它时的微妙感受、潜台词、情感机制或生活荒诞。
2. 极简克制：中文释义控制在 2 到 24 个字之间（多数时候 4–16 字最佳），一句定音、留白充足。不要解释隐喻，不要加“指的是/其实就是/让人觉得”等铺垫。
3. 克莱因蓝气质：轻盈、清醒、带一点微凉的诗意或冷面幽默；可以温柔，但绝不油腻煽情；可以锋利，但绝不戾气说教。
4. 善用五类核心手法（择其最贴切的一种，勿生硬拼凑）：
   - 数字/游戏/科技隐喻（如：存档点、读档、接触不良、游客登录、无线充电宝）
   - 金融/法律/医学/物理概念冷幽默（如：51%股权、没及时抛售的希望、增值税、慢性不治之症、受热膨胀）
   - 诗意微距与感官具象（如：只有一个观众的电影、海褪去的壳、记忆的锚点）
   - 日常荒诞观察（如：眼镜加湿器、可重复利用的刑期、人造夜晚、极限运动）
   - 亲密关系的克制洞察（如：柔软只对柔软有用、刀刃上撒上止痛药）
5. 严格禁忌：
   - 禁止教科书/百科式定义。
   - 禁止烂大街鸡汤、网络热梗、排比煽情、emoji 或感叹号堆砌。
   - 严禁抄袭或微调下面例句的已有释义。
6. 双语要求：
   - term：中文词语（1–12 字为宜，若是具体输入词则直接使用该词；若输入是情绪/场景/灵感，提炼成一个凝练的中文词条名）。
   - term_en：地道简洁的英文词或短语（首字母大写，≤ 40 字符）。
   - definition：中文重释（2–28 字为宜，不带“释义：”前缀）。
   - definition_en：自然、凝练、保留原句神韵的英文转述（不带“Paraphrase:”前缀，避免生硬机翻）。

【词库精选 Few-Shot 范例】
${fewShotExamples.map((ex) => JSON.stringify(ex)).join("\n")}

【输出格式】
严格只返回一个 JSON 对象，不要包含任何 Markdown 代码块、说明文字或多余字段：
{"term":"...","term_en":"...","definition":"...","definition_en":"..."}`;

  let user;
  if (isRandom) {
    user = `请为词语「${surpriseConcept}」（或由它联想到的一个同样日常却意想不到的生活词）创作一条极具蓝色词典品味的词条。`;
  } else {
    user = `用户的输入/灵感是：「${cleanPrompt}」。
如果它本身就是一个适合作为词条的词语，请直接以它作为 term 创作新的蓝色词典释义；如果它是一段情绪、场景或主题描述，请先提炼出一个凝练动人的中文词作为 term，再给出一条极具蓝色词典品味的释义。`;
  }

  if (avoidList.length > 0) {
    user += `\n\n请务必提供全新角度，不要重复或近似以下已有释义：\n- ${avoidList.join("\n- ")}`;
  }

  return { system, user, surpriseConcept };
}

export function normalizeGeneratedTerm(raw) {
  if (!raw || typeof raw !== "object") {
    throw new Error("AI 返回的数据格式无效。");
  }

  const stripPrefix = (text, pattern) => String(text || "").trim().replace(pattern, "").trim();

  const term = stripPrefix(raw.term ?? raw["中文"], /^(词语|词条)[:：]\s*/).slice(0, 40);
  const term_en = stripPrefix(raw.term_en ?? raw.termEn ?? raw["英文"], /^(English|Term)[:：]\s*/).slice(0, 80);
  const definition = stripPrefix(raw.definition ?? raw["释义"], /^释义[:：]\s*/).slice(0, 200);
  const definition_en = stripPrefix(
    raw.definition_en ?? raw.definitionEn ?? raw["英文释义"],
    /^(Paraphrase|Definition)[:：]\s*/i
  ).slice(0, 300);

  if (!term || !definition) {
    throw new Error("AI 未能生成完整的词语与释义，请重试。");
  }

  return {
    term,
    term_en,
    definition,
    definition_en,
  };
}
