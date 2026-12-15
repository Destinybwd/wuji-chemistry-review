const fs = require("node:fs");
const path = require("node:path");
const workedAnswers = require("./physics_worked_answers");

const root = path.resolve(__dirname, "..", "exports", "wulihuaxue");
const slides = JSON.parse(
  fs.readFileSync(path.join(root, "slides_extracted.json"), "utf8")
);

function sectionInfo(page) {
  if (page >= 2 && page <= 16) {
    return { section: "单选练习（一）", number: page - 1 };
  }
  if (page >= 17 && page <= 31) {
    return { section: "单选练习（二）", number: page - 16 };
  }
  return { section: "主观题", number: page - 31 };
}

function cleanSubjectiveText(value) {
  return String(value || "")
    .replace(/\s*(?:作答|查看解析)\s*$/u, "")
    .trim();
}

const extracted = {
  source: {
    platform: "雨课堂",
    course: "高等物理化学 2601",
    teacher: "王姣亮",
    publishedAt: "2026-11-18 08:26",
    classroomId: 33569356,
    url: "https://www.yuketang.cn/v2/web/studentCards/33569356/7309551/59504519/ppt?cid=5464128"
  },
  summary: {
    pageCount: slides.length,
    questionCount: slides.filter((slide) => slide.type !== "标题页").length
  },
  questions: slides
    .filter((slide) => slide.type !== "标题页")
    .map((slide, index) => {
      const info = sectionInfo(slide.page);
      const isChoice = slide.type === "单选题" || slide.type === "多选题";
      return {
        id: `physical-${String(index + 1).padStart(3, "0")}`,
        globalNumber: index + 1,
        pageNumber: slide.page,
        section: info.section,
        number: info.number,
        type: slide.type,
        stem: isChoice
          ? slide.stemText ||
            slide.rawText.replace(/\s*(?:正确|错误)\s*$/u, "")
          : cleanSubjectiveText(slide.rawText),
        options: slide.options || {},
        answer: isChoice ? slide.correctAnswer || "" : "",
        rawText: slide.rawText || ""
      };
    })
};

const QUESTION_OVERRIDES = {
  8: {
    stem: "8.某电池电动势 E 与温度 T 的关系为 E=1.9174+4×10⁻⁵(T-298)（伏），在 298K 工作时，则：",
    options: {
      A: "ΔS = 0",
      B: "ΔS < 0",
      C: "ΔS > 0",
      D: "不能确定"
    }
  },
  21: {
    stem: "6.298K 时，若要使电池 Pb()(a1)|Pb(NO₃)₂()|Pb()(a2) 的电池电动势 E 为正值，则 Pb 在汞齐中的活度必定是：",
    options: {
      A: "a1 > a2",
      B: "a1 = a2",
      C: "a1 < a2",
      D: "a1 和 a2 可取任何值"
    }
  },
  25: {
    stem: "10.下列示意图描述了原电池和电解池中电极的极化规律，其中表示原电池阳极的是：",
    options: {
      A: "曲线1",
      B: "曲线2",
      C: "曲线3",
      D: "曲线4"
    }
  }
};

const SUBJECTIVE_ANSWERS = {
  31: `（A）对 B、C 作稳态近似，令 d[B]/dt≈0、d[C]/dt≈0。
k₁[A]≈(k₋₁+k₂[A])[B]，k₂[A][B]≈k₃[C]。
代入 d[P]/dt=k₃[C]，得
d[P]/dt≈k₁k₂[A]²/(k₋₁+k₂[A])。
（B）当 k₋₁≫k₂[A] 时，
d[P]/dt≈(k₁k₂/k₋₁)[A]²，表现为二级反应。`,
  32: `r=k[OH⁻][CH₃COOC₂H₅]。两反应物初浓度均为 c₀=0.010 mol·dm⁻³，10 min=600 s。
设转化分数为 α，积分得 k=α/[tc₀(1−α)]。
（1）分别代入 α=0.39 和 0.55，得 k₂₉₈=0.107、k₃₀₈=0.204 dm³·mol⁻¹·s⁻¹。
（2）ln(k₂/k₁)=(Eₐ/R)(1/T₁−1/T₂)，得 Eₐ=49.4 kJ·mol⁻¹。
外推得 k₂₈₈=0.0533 dm³·mol⁻¹·s⁻¹。
α=kc₀t/(1+kc₀t)=24.2%。
（3）外推得 k₂₉₃=0.0758 dm³·mol⁻¹·s⁻¹。
t½=1/(kc₀)=1.32×10³ s，约 22.0 min。`,
  33: `（1）负极：Cu(s) → Cu²⁺+2e⁻。
正极：2AgAc(s)+2e⁻ → 2Ag(s)+2Ac⁻。
总反应：Cu(s)+2AgAc(s) → Cu²⁺+2Ag(s)+2Ac⁻。
（2）ΔᵣGₘ=−2FE=−71.8 kJ·mol⁻¹。
ΔᵣSₘ=2F(0.374−0.372)/10=38.6 J·mol⁻¹·K⁻¹。
ΔᵣHₘ=ΔᵣGₘ+298ΔᵣSₘ=−60.3 kJ·mol⁻¹。
（3）E负=0.337+(RT/2F)ln(0.10)=0.3074 V。
E正=0.372+E负=0.6794 V。
由 E正=0.799+(RT/F)ln a(Ag⁺)，得 a(Ag⁺)=9.50×10⁻³。
Ksp=a(Ag⁺)a(Ac⁻)=9.50×10⁻³×0.20=1.90×10⁻³。`,
  34: `由 E=E°+(RT/zF)ln a，计算起始析出电势：
Ag：0.722 V，Ni：−0.280 V。
Cd：−0.492 V，Fe：−0.499 V。
H₂ 的平衡电势为 (RT/F)ln(10⁻³)=−0.1774 V。
在 Ag 表面，析氢电势为 −0.1774−0.20=−0.3774 V，故 Ni 先沉积。
在 Ni 表面，析氢电势为 −0.1774−0.24=−0.4174 V，故 H₂ 先于 Cd 析出。
析出顺序：Ag → Ni → H₂ → Cd → Fe。`,
  35: `（1）Pb(s)+S₂O₈²⁻ → PbSO₄(s)+SO₄²⁻，n=2。
（2）Q=a(SO₄²⁻)/a(S₂O₈²⁻)=0.131。
E=2.401−(RT/2F)ln(0.131)=2.427 V。
（3）ΔᵣSₘ°=147.28+17.15−64.89−146.44=−46.90 J·mol⁻¹·K⁻¹。
视 Q 在 25 ℃ 附近为常数，ΔᵣSₘ=ΔᵣSₘ°−R ln Q=−30.00 J·mol⁻¹·K⁻¹。
qᵣₑᵥ=TΔᵣSₘ=−8.94 kJ·mol⁻¹。
（4）温度系数 (∂E/∂T)ₚ=ΔᵣSₘ/(2F)=−1.55×10⁻⁴ V·K⁻¹。`,
  36: `（1）t½∝1/p₀，故为二级反应。
（2）恒温恒容，以 −½dp/dt=kₚp² 定义反应速率，积分得 kₚ=1/(2p₀t½)。
kₚ(970 K)=8.34×10⁻⁶，kₚ(1030 K)=4.91×10⁻⁵ kPa⁻¹·s⁻¹。
若按 N₂O 消耗速率 −dp/dt 定义常数，则分别为 1.67×10⁻⁵、9.83×10⁻⁵ kPa⁻¹·s⁻¹。
（3）Eₐ=R ln[kₚ(1030 K)/kₚ(970 K)]/(1/970−1/1030)=245.5 kJ·mol⁻¹。
（4）由 2N₂O→2N₂+O₂，总压达到 64.0 kPa 时，N₂O 分压 p=53.3−2(64.0−53.3)=31.9 kPa。
t=(1/p−1/p₀)/(2kₚ)=128 s。`,
  37: `（1）E(Cd)=−0.403+(RT/2F)ln(0.10)=−0.433 V。
E(Zn)=−0.763+(RT/2F)ln(0.10)=−0.793 V，故 Cd 先析出。
（2）Zn 开始析出时令 E(Cd)=E(Zn)，得
m(Cd²⁺)=[0.10 exp(2F(−0.763+0.403)/(RT))] mol·kg⁻¹
=6.7×10⁻¹⁴ mol·kg⁻¹。
（3）pH=7 时，H₂ 平衡电势为 −0.414 V。
扣除超电势后，Cd 表面在 −0.894 V 析氢，Zn 表面在 −1.114 V 析氢。两者均比 Zn 的起始析出电势更负，故析氢不影响分离。`,
  38: `（1）Pt(s)|H₂(g)|NaOH(aq)||HCl(aq)|H₂(g)|Pt(s)。
负极：H₂+2OH⁻ → 2H₂O+2e⁻。
正极：2H⁺+2e⁻ → H₂。
相加后除以 2，得 H⁺+OH⁻ → H₂O。
（2）Pb(s)|PbO(s)|KOH(aq)|HgO(s)|Hg(l)。
负极：Pb+2OH⁻ → PbO+H₂O+2e⁻。
正极：HgO+H₂O+2e⁻ → Hg+2OH⁻。
总反应：Pb+HgO → PbO+Hg。`,
  39: `由 ΔG°=−nFE°，将两步单电子还原的 ΔG° 相加。
2E°(Cu²⁺/Cu)=E°(Cu²⁺/Cu⁺)+E°(Cu⁺/Cu)。
E°(Cu²⁺/Cu⁺)=2(0.337)−0.521=0.153 V。`,
  40: `按 A→B、B→2C、2C→B、A→D 的质量作用速率：
d[A]/dt=−(k₁+k₄)[A]
d[B]/dt=k₁[A]−k₂[B]+k₃[C]²
d[C]/dt=2k₂[B]−2k₃[C]²
d[D]/dt=k₄[A]`,
  41: `m(Na⁺)=0.10，m(Mg²⁺)=0.20，m(Cl⁻)=0.10+2(0.20)=0.50 mol·kg⁻¹。
I=½Σmᵢzᵢ²=½[0.10+4(0.20)+0.50]=0.70 mol·kg⁻¹。`,
  42: `Al₂(SO₄)₃ → 2Al³⁺+3SO₄²⁻。设 m°=1 mol·kg⁻¹。
m±=[(2m)²(3m)³]^(1/5)=108^(1/5)m。
a±=γ±m±/m°=108^(1/5)γ±(m/m°)。
a{Al₂(SO₄)₃}=a(Al³⁺)²a(SO₄²⁻)³=a±⁵=108[γ±(m/m°)]⁵。`
};

const removedQuestions = [
  { id: "physical-009", keptId: "physical-028", reason: "same_question" },
  { id: "physical-014", keptId: "physical-025", reason: "same_question" }
];
const retainedVariants = [
  {
    leftId: "physical-013",
    rightId: "physical-024",
    reason: "reaction_scheme_added_and_options_reordered"
  }
];
const removedIds = new Set(removedQuestions.map((question) => question.id));
const activeQuestions = extracted.questions.filter(
  (question) => !removedIds.has(question.id)
);

const subjectiveQuestionOrder = new Map(
  [
    31, 40,         // 反应机理与质量作用定律
    32, 36,         // 二级反应与 Arrhenius 方程
    33, 35, 38, 39, // 电池反应、热力学与电极电势
    34, 37,         // 电解析出与超电势
    41, 42          // 离子强度与活度
  ].map((number, index) => [number, index])
);
const subjectiveQuestions = activeQuestions
  .filter((question) => question.section === "主观题")
  .sort((left, right) =>
    (subjectiveQuestionOrder.get(left.globalNumber) ?? subjectiveQuestionOrder.size) -
    (subjectiveQuestionOrder.get(right.globalNumber) ?? subjectiveQuestionOrder.size)
  );

const sectionDefinitions = [
  {
    quizId: "PHYS-A2-CHOICE-1",
    title: "单选练习（一）",
    questions: activeQuestions.filter(
      (question) => question.section === "单选练习（一）"
    )
  },
  {
    quizId: "PHYS-A2-CHOICE-2",
    title: "单选练习（二）",
    questions: activeQuestions.filter(
      (question) => question.section === "单选练习（二）"
    )
  },
  {
    quizId: "PHYS-A2-SUBJECTIVE",
    title: "主观题",
    questions: subjectiveQuestions
  }
];

const exams = sectionDefinitions.map((section, examIndex) => ({
  quizId: section.quizId,
  title: section.title,
  score: section.questions.reduce(
    (sum, question) => sum + (question.type === "单选题" ? 1 : 10),
    0
  ),
  questionCount: section.questions.length,
  questions: section.questions.map((question) => {
    const extractedOptions = Object.fromEntries(
      Object.entries(question.options || {}).map(([label, option]) => [
        label,
        option.text || ""
      ])
    );
    const options =
      question.type !== "主观题" && !Object.keys(extractedOptions).length
        ? { A: "", B: "", C: "", D: "" }
        : extractedOptions;
    const override = QUESTION_OVERRIDES[question.globalNumber];
    return {
      id: question.id,
      quizId: section.quizId,
      examTitle: section.title,
      number: question.number,
      globalNumber: question.globalNumber,
      originalId: question.id,
      type: question.type,
      score: question.type === "单选题" ? 1 : 10,
      stem:
        override?.stem ||
        question.stem ||
        "题目内容请查看原始图片。",
      stemOcr: question.rawText || question.stem || "",
      stemImage: `images_clean/page-${String(question.pageNumber).padStart(3, "0")}.jpg`,
      options: override?.options || options,
      answer:
        SUBJECTIVE_ANSWERS[question.globalNumber] ||
        question.answer ||
        "平台未提供文字答案，请查看原题图。",
      workedAnswer: workedAnswers[question.globalNumber],
      answerImages: [],
      explanation: "",
      textQuality: "ocr",
      examIndex
    };
  })
}));

const source = {
  platform: extracted.source.platform,
  course: extracted.source.course,
  semester: extracted.source.publishedAt,
  teacher: extracted.source.teacher,
  classroomId: extracted.source.classroomId,
  logUrl: extracted.source.url
};

const choiceCount = activeQuestions.filter(
  (question) => question.type === "单选题" || question.type === "多选题"
).length;
const subjectiveCount = activeQuestions.filter(
  (question) => question.type === "主观题"
).length;
const bank = {
  source,
  generatedAt: new Date().toISOString(),
  summary: {
    examCount: exams.length,
    questionCount: activeQuestions.length,
    choiceQuestionCount: choiceCount,
    subjectiveQuestionCount: subjectiveCount,
    imageCount: extracted.summary.pageCount,
    manualReviewCount: 0
  },
  exams
};

const uniqueBank = {
  source,
  generatedAt: bank.generatedAt,
  summary: {
    examCount: exams.length,
    originalQuestionCount: extracted.summary.questionCount,
    duplicateRemovedCount: removedQuestions.length,
    uniqueQuestionCount: activeQuestions.length,
    practiceQuestionCount: choiceCount,
    retainedVariantPairCount: retainedVariants.length,
    manualReviewCount: 0,
    imageCount: extracted.summary.pageCount,
    choiceQuestionCount: choiceCount,
    subjectiveQuestionCount: subjectiveCount
  },
  deduplication: {
    mode: "manual_review",
    removedQuestions,
    groups: removedQuestions.map(({ id, keptId, reason }) => ({
      reason,
      keptId,
      droppedIds: [id]
    })),
    retainedVariants
  },
  exams
};

function writeJson(fileName, value) {
  fs.writeFileSync(
    path.join(root, fileName),
    JSON.stringify(value, null, 2),
    "utf8"
  );
}

function writeJs(fileName, variable, value) {
  fs.writeFileSync(
    path.join(root, fileName),
    `window.${variable}=${JSON.stringify(value)};\n`,
    "utf8"
  );
}

writeJson("question_bank.json", bank);
writeJson("unique_question_bank.json", uniqueBank);
writeJs("question_bank.js", "__QUESTION_BANK__", bank);
writeJs("unique_question_bank.js", "__UNIQUE_QUESTION_BANK__", uniqueBank);

const csvEscape = (value) =>
  `"${String(value ?? "").replaceAll('"', '""')}"`;
const csvRows = [
  [
    "global_number",
    "section",
    "question_number",
    "type",
    "score",
    "stem",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "answer",
    "image"
  ]
];
for (const exam of exams) {
  for (const question of exam.questions) {
    csvRows.push([
      question.globalNumber,
      question.examTitle,
      question.number,
      question.type,
      question.score,
      question.stem,
      question.options.A || "",
      question.options.B || "",
      question.options.C || "",
      question.options.D || "",
      question.answer,
      question.stemImage
    ]);
  }
}
fs.writeFileSync(
  path.join(root, "question_bank.csv"),
  `\uFEFF${csvRows
    .map((row) => row.map(csvEscape).join(","))
    .join("\r\n")}`,
  "utf8"
);

console.log(
  JSON.stringify(
    {
      sections: exams.map((exam) => ({
        title: exam.title,
        questions: exam.questionCount
      })),
      totalQuestions: bank.summary.questionCount,
      practiceQuestions: uniqueBank.summary.practiceQuestionCount
    },
    null,
    2
  )
);
