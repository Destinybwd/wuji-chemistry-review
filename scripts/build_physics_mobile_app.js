const fs = require("node:fs");
const path = require("node:path");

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
    choiceQuestionCount: slides.filter((slide) => slide.type === "单选题").length,
    subjectiveQuestionCount: slides.filter((slide) => slide.type === "主观题").length,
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
  14: {
    stem: "14.下列示意图描述了原电池和电解池中电极的极化规律，其中表示原电池阳极的是：",
    options: {
      A: "曲线1",
      B: "曲线2",
      C: "曲线3",
      D: "曲线4"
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
  31: `用稳态近似：d[B]/dt≈0，d[C]/dt≈0。
[C]=k₂[A][B]/k₃，[B]=k₁[A]/(k₋₁+k₂[A])。
所以 v(P)=d[P]/dt=k₁k₂[A]²/(k₋₁+k₂[A])。
当 k₋₁≫k₂[A] 时，v≈(k₁k₂/k₋₁)[A]²，表现为二级反应。`,
  32: `该反应为二级反应，r=k[OH⁻][CH₃COOC₂H₅]。两者初浓度相等时：
k=x/[t·a(a-x)]。
（1）k(298K)=0.107，k(308K)=0.204 dm³·mol⁻¹·s⁻¹。
（2）活化能 Ea=49.4 kJ·mol⁻¹；k(288K)=5.33×10⁻²，10 min 分解分数为 24.2%。
（3）k(293K)=7.58×10⁻²，半衰期 t½=1/(ka)=1.32×10³ s，约 22.0 min。`,
  33: `（1）左极：Cu→Cu²⁺+2e⁻；右极：2AgAc(s)+2e⁻→2Ag(s)+2Ac⁻。
电池反应：Cu(s)+2AgAc(s)→2Ag(s)+Cu²⁺+2Ac⁻。
（2）dE/dT=(0.374-0.372)/10=2.00×10⁻⁴ V·K⁻¹。
ΔG=-nFE=-71.8 kJ·mol⁻¹；
ΔS=nF(dE/dT)=38.6 J·mol⁻¹·K⁻¹；
ΔH=ΔG+TΔS=-60.3 kJ·mol⁻¹。
（3）[Cu²⁺]=0.1、[Ac⁻]=0.2 mol·kg⁻¹。
由 E=0.372 V 可求得 AgAc 的 Ksp≈1.9×10⁻³。`,
  34: `按 Nernst 方程计算金属开始析出的阴极电势：
Ag⁺/Ag：0.722 V；Ni²⁺/Ni：-0.280 V；
Cd²⁺/Cd：-0.492 V；Fe²⁺/Fe：-0.499 V。
a(H⁺)=0.001，故 H₂ 平衡电势为 -0.178 V。
在 Ni 表面计入 0.24 V 氢超电势后，H₂ 约在 -0.418 V 析出。
因此析出顺序为：Ag → Ni → H₂ → Cd → Fe。
若只比较金属沉积，则顺序为 Ag → Ni → Cd → Fe。`,
  35: `（1）负极：Pb+SO₄²⁻→PbSO₄+2e⁻；
正极：S₂O₈²⁻+2e⁻→2SO₄²⁻。
电池反应：Pb+S₂O₈²⁻→PbSO₄+SO₄²⁻。
（2）a(SO₄²⁻)=0.131，
E=2.401-(0.05916/2)lg(0.131)=2.427 V。
（3）ΔS°=-46.9 J·K⁻¹·mol⁻¹；
ΔS=ΔS°-R ln(0.131)=-30.0 J·K⁻¹·mol⁻¹；
可逆热效应 Qrev=TΔS≈-8.94 kJ·mol⁻¹。
（4）(∂E/∂T)p=ΔS/(2F)=-1.55×10⁻⁴ V·K⁻¹。`,
  36: `半衰期与初始压力成反比，故为二级反应。
（1）级数：2。
（2）k(970K)=1/[39.2×1529]=1.67×10⁻⁵ kPa⁻¹·s⁻¹；
k(1030K)=1/[48.0×212]=9.83×10⁻⁵ kPa⁻¹·s⁻¹。
（3）由 Arrhenius 方程得 Ea≈2.45×10² kJ·mol⁻¹。
（4）总压 64.0 kPa 时，N₂O 分压为 31.9 kPa。
t=(1/31.9-1/53.3)/k(1030K)≈128 s。`,
  37: `（1）Cd²⁺开始析出电势：
E(Cd)=-0.403+(0.05916/2)lg0.1=-0.433 V；
Zn²⁺开始析出电势：E(Zn)=-0.793 V。
所以先析出 Cd。
（2）Zn 开始析出时，Cd²⁺残留浓度约 6.8×10⁻¹⁴ mol·kg⁻¹。
（3）a(H⁺)=10⁻⁷，H₂ 平衡电势为 -0.414 V；
计超电势后在 Cd、Zn 上析氢分别约需 -0.894 V、-1.114 V，
均比两种金属沉积更负，因此 H₂ 不影响分离。`,
  38: `（1）Pt(s)|H₂(g)|OH⁻(aq)||H⁺(aq)|H₂(g)|Pt(s)。
负极：H₂+2OH⁻→2H₂O+2e⁻；
正极：2H⁺+2e⁻→H₂；
总反应：H⁺+OH⁻→H₂O。
（2）Pb(s)|PbO(s)|OH⁻(aq)|HgO(s)|Hg(l)。
负极：Pb+2OH⁻→PbO+H₂O+2e⁻；
正极：HgO+H₂O+2e⁻→Hg+2OH⁻；
总反应：Pb+HgO→PbO+Hg。`,
  39: `利用 ΔG°=-nFE°：
Cu²⁺+e⁻→Cu⁺ 的 n=1；
2E°(Cu²⁺/Cu)=E°(Cu²⁺/Cu⁺)+E°(Cu⁺/Cu)。
E°(Cu²⁺/Cu⁺)=2×0.337-0.521=0.153 V。`,
  40: `d[A]/dt=-(k₁+k₄)[A]
d[B]/dt=k₁[A]-k₂[B]+k₃[C]²
d[C]/dt=2k₂[B]-2k₃[C]²
d[D]/dt=k₄[A]`,
  41: `I=½Σmᵢzᵢ²
=½[0.1×1²+0.2×2²+(0.1+2×0.2)×1²]
=0.70 mol·kg⁻¹。`,
  42: `Al₂(SO₄)₃→2Al³⁺+3SO₄²⁻。
a(Al₂(SO₄)₃)=a(Al³⁺)²a(SO₄²⁻)³
=(2mγ±)²(3mγ±)³
=108m⁵γ±⁵。
a±=[a(Al₂(SO₄)₃)]^(1/5)=108^(1/5)mγ±。`
};

const sectionDefinitions = [
  {
    quizId: "PHYS-A2-CHOICE-1",
    title: "单选练习（一）",
    questions: extracted.questions.filter(
      (question) => question.section === "单选练习（一）"
    )
  },
  {
    quizId: "PHYS-A2-CHOICE-2",
    title: "单选练习（二）",
    questions: extracted.questions.filter(
      (question) => question.section === "单选练习（二）"
    )
  },
  {
    quizId: "PHYS-A2-SUBJECTIVE",
    title: "主观题",
    questions: extracted.questions.filter(
      (question) => question.section === "主观题"
    )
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

const choiceCount = extracted.summary.choiceQuestionCount;
const subjectiveCount = extracted.summary.subjectiveQuestionCount;
const bank = {
  source,
  generatedAt: new Date().toISOString(),
  summary: {
    examCount: exams.length,
    questionCount: extracted.summary.questionCount,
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
    duplicateRemovedCount: 0,
    uniqueQuestionCount: extracted.summary.questionCount,
    practiceQuestionCount: choiceCount,
    retainedVariantPairCount: 0,
    manualReviewCount: 0,
    imageCount: extracted.summary.pageCount,
    choiceQuestionCount: choiceCount,
    subjectiveQuestionCount: subjectiveCount
  },
  deduplication: {
    mode: "extracted_from_source",
    removedQuestions: [],
    groups: [],
    retainedVariants: []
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
