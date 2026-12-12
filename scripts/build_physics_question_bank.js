const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..", "exports", "wulihuaxue");
const slides = JSON.parse(
  fs.readFileSync(path.join(root, "slides_extracted.json"), "utf8")
);

const source = {
  platform: "雨课堂",
  course: "高等物理化学 2601",
  teacher: "王姣亮",
  title: "A2复习题(1)",
  publishedAt: "2026-11-18 08:26",
  classroomId: 33569356,
  url: "https://www.yuketang.cn/v2/web/studentCards/33569356/7309551/59504519/ppt?cid=5464128"
};

function cleanSubjectiveText(value) {
  return String(value || "")
    .replace(/\s*(?:作答|查看解析)\s*$/u, "")
    .trim();
}

function sectionInfo(page) {
  if (page >= 2 && page <= 16) {
    return {
      section: "单选练习（一）",
      number: page - 1
    };
  }
  if (page >= 17 && page <= 31) {
    return {
      section: "单选练习（二）",
      number: page - 16
    };
  }
  return {
    section: "主观题",
    number: page - 31
  };
}

const questions = slides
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
        ? slide.stemText || slide.rawText.replace(/\s*(?:正确|错误)\s*$/u, "")
        : cleanSubjectiveText(slide.rawText),
      stemImage: slide.image,
      options: slide.options || {},
      answer: isChoice ? slide.correctAnswer || "" : "",
      answerImages: [],
      explanation: "",
      selectedAnswer: slide.selectedAnswer || "",
      attemptStatus:
        slide.status ||
        (/\s正确$/u.test(slide.rawText || "")
          ? "正确"
          : /\s错误$/u.test(slide.rawText || "")
            ? "错误"
            : ""),
      sourceImageUrls: slide.imageUrls || [],
      rawText: slide.rawText || ""
    };
  });

const bank = {
  source,
  generatedAt: new Date().toISOString(),
  summary: {
    pageCount: slides.length,
    titlePageCount: 1,
    questionCount: questions.length,
    choiceQuestionCount: questions.filter(
      (question) =>
        question.type === "单选题" || question.type === "多选题"
    ).length,
    subjectiveQuestionCount: questions.filter(
      (question) => question.type === "主观题"
    ).length,
    choiceAnswerCount: questions.filter((question) => question.answer).length
  },
  questions
};

fs.writeFileSync(
  path.join(root, "question_bank.json"),
  JSON.stringify(bank, null, 2),
  "utf8"
);

const answerColumns = ["A", "B", "C", "D", "E", "F"];
const csvEscape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
const csvRows = [
  [
    "global_number",
    "page_number",
    "section",
    "question_number",
    "type",
    "stem",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "option_e",
    "option_f",
    "answer",
    "selected_answer",
    "attempt_status",
    "image",
    "raw_text"
  ]
];
for (const question of questions) {
  csvRows.push([
    question.globalNumber,
    question.pageNumber,
    question.section,
    question.number,
    question.type,
    question.stem,
    ...answerColumns.map((label) => question.options[label]?.text || ""),
    question.answer,
    question.selectedAnswer,
    question.attemptStatus,
    question.stemImage,
    question.rawText
  ]);
}
fs.writeFileSync(
  path.join(root, "question_bank.csv"),
  `\uFEFF${csvRows
    .map((row) => row.map((value) => csvEscape(value)).join(","))
    .join("\r\n")}`,
  "utf8"
);

const embeddedBank = JSON.stringify(bank).replaceAll("</script", "<\\/script");
const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>高等物理化学 A2 复习题</title>
  <style>
    :root { --ink:#17241d; --muted:#68746d; --paper:#f4f1e9; --card:#fffdf8; --line:#ddd8ca; --green:#2c6b4d; --red:#a94f44; }
    * { box-sizing:border-box; }
    body { margin:0; background:var(--paper); color:var(--ink); font-family:"Microsoft YaHei UI","PingFang SC",sans-serif; }
    main { width:min(1040px,calc(100% - 28px)); margin:0 auto; padding:30px 0 60px; }
    h1 { margin:8px 0; font-size:clamp(26px,5vw,42px); }
    .sub { color:var(--muted); line-height:1.7; }
    .stats { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:22px 0; }
    .stat, .question { border:1px solid var(--line); border-radius:18px; background:var(--card); box-shadow:0 14px 35px rgba(30,45,35,.07); }
    .stat { padding:16px; }
    .stat strong { display:block; font-size:26px; }
    .stat span { color:var(--muted); font-size:12px; }
    .filters { display:flex; flex-wrap:wrap; gap:8px; margin:20px 0; }
    button { padding:9px 14px; border:1px solid var(--line); border-radius:10px; background:white; color:var(--ink); }
    button.active { border-color:var(--green); background:var(--green); color:white; }
    .list { display:grid; gap:16px; }
    .question { overflow:hidden; }
    .head { display:flex; align-items:center; gap:10px; padding:14px 16px; border-bottom:1px solid #ece8de; }
    .number { min-width:38px; height:38px; display:grid; place-items:center; border-radius:10px; background:var(--ink); color:white; font-weight:700; }
    .badge { padding:4px 8px; border-radius:999px; background:#eaf4e5; color:var(--green); font-size:11px; font-weight:700; }
    .answer { margin-left:auto; color:var(--green); font-weight:700; }
    .body { padding:16px; }
    .stem { margin:0 0 12px; white-space:pre-line; line-height:1.7; }
    img { display:block; width:100%; height:auto; border:1px solid #e7e2d7; border-radius:12px; background:white; }
    .options { display:grid; gap:7px; margin-top:12px; }
    .option { display:grid; grid-template-columns:28px 1fr; gap:9px; padding:9px 11px; border:1px solid #e7e2d7; border-radius:10px; background:white; }
    .label { font-weight:700; color:var(--green); }
    .empty { padding:50px; text-align:center; color:var(--muted); }
    @media (max-width:600px) {
      main { width:calc(100% - 20px); padding-top:18px; }
      .stats { grid-template-columns:1fr; }
      .head { flex-wrap:wrap; }
      .answer { margin-left:0; width:100%; }
      .body { padding:12px; }
    }
  </style>
</head>
<body>
  <main>
    <p class="sub">雨课堂导出 · 高等物理化学 2601 · 王姣亮</p>
    <h1>A2 复习题</h1>
    <p class="sub">共 43 页，提取 30 道选择题和 12 道主观题。图片用于确保物理公式与符号准确。</p>
    <section class="stats" id="stats"></section>
    <nav class="filters" id="filters">
      <button class="active" data-type="all">全部</button>
      <button data-type="单选题">单选</button>
      <button data-type="主观题">主观</button>
    </nav>
    <section class="list" id="list"></section>
  </main>
  <script>window.__PHYSICS_BANK__=${embeddedBank};</script>
  <script>
    const bank = window.__PHYSICS_BANK__;
    const list = document.querySelector("#list");
    const stats = document.querySelector("#stats");
    const filters = document.querySelector("#filters");
    let activeType = "all";
    stats.innerHTML = [
      [bank.summary.questionCount, "道题目"],
      [bank.summary.choiceQuestionCount, "道选择题"],
      [bank.summary.subjectiveQuestionCount, "道主观题"]
    ].map(([value,label]) => '<article class="stat"><strong>'+value+'</strong><span>'+label+'</span></article>').join("");
    function esc(value) {
      return String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
    }
    function render() {
      const questions = bank.questions.filter((question) => activeType === "all" || question.type === activeType);
      list.innerHTML = questions.length ? questions.map((question) => {
        const options = Object.entries(question.options || {}).map(([label,option]) =>
          '<div class="option"><span class="label">'+esc(label)+'</span><span>'+esc(option.text || "（图片选项，见原题）")+'</span></div>'
        ).join("");
        return '<article class="question">'+
          '<header class="head"><span class="number">'+question.globalNumber+'</span><span class="badge">'+esc(question.type)+'</span><span>'+esc(question.section)+' · 第 '+question.number+' 题</span>'+
          (question.answer ? '<span class="answer">正确答案：'+esc(question.answer)+'</span>' : '')+'</header>'+
          '<div class="body"><p class="stem">'+esc(question.stem)+'</p><img loading="lazy" src="'+esc(question.stemImage)+'" alt="第 '+question.globalNumber+' 题原图">'+
          (options ? '<div class="options">'+options+'</div>' : '')+'</div></article>';
      }).join("") : '<div class="empty">没有题目</div>';
    }
    filters.addEventListener("click", (event) => {
      const button = event.target.closest("[data-type]");
      if (!button) return;
      activeType = button.dataset.type;
      for (const item of filters.querySelectorAll("button")) item.classList.toggle("active", item === button);
      render();
    });
    render();
  </script>
</body>
</html>`;
fs.writeFileSync(path.join(root, "index.html"), html, "utf8");

const imageAssets = {};
for (const question of questions) {
  const filePath = path.join(root, question.stemImage);
  imageAssets[question.stemImage] =
    `data:image/png;base64,${fs.readFileSync(filePath).toString("base64")}`;
}
const standaloneHtml = html
  .replace(
    `window.__PHYSICS_BANK__=${embeddedBank};`,
    `window.__PHYSICS_IMAGES__=${JSON.stringify(imageAssets)};\n  window.__PHYSICS_BANK__=${embeddedBank};`
  )
  .replace(
    "src=\"'+esc(question.stemImage)+'\"",
    "src=\"'+esc(window.__PHYSICS_IMAGES__[question.stemImage] || question.stemImage)+'\""
  );
fs.writeFileSync(
  path.resolve(root, "..", "物理化学期末复习_手机版.html"),
  standaloneHtml,
  "utf8"
);

fs.writeFileSync(
  path.join(root, "README.md"),
  `# 高等物理化学 A2 复习题

- 来源：雨课堂“A2复习题(1)”
- 原始页数：43 页
- 题目：42 道
- 选择题：30 道，正确答案已全部取得
- 主观题：12 道
- 图片：images/page-001.png 至 images/page-043.png
- 结构数据：question_bank.json
- 表格数据：question_bank.csv

部分公式、电路图和示意图在平台中以图片形式存在，因此题目原图是准确内容来源。
`,
  "utf8"
);

console.log(
  JSON.stringify(
    {
      output: root,
      ...bank.summary
    },
    null,
    2
  )
);
