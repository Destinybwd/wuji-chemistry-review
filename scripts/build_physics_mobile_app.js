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
      answer: question.answer || "平台未提供文字答案，请查看原题图。",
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
