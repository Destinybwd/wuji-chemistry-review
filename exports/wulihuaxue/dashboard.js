const statConfig = [
  ["examCount", "个板块"],
  ["questionCount", "道题目"],
  ["choiceQuestionCount", "道选择题"],
  ["subjectiveQuestionCount", "道主观题"]
];

const WRONG_STATS_STORAGE_KEY = "physical-chemistry-wrong-statistics-v1";

const state = {
  bank: null,
  uniqueBank: null,
  view: "overview",
  selectedExamIndex: 0,
  selectedQuestionIndex: 0,
  search: "",
  listSearch: "",
  listType: "all",
  allQuestionsById: new Map(),
  allQuestionSelected: new Map(),
  allQuestionResults: new Map(),
  allQuestionFillValues: new Map(),
  allQuestionTimers: new Map(),
  wrongStats: new Map(),
  practiceMode: "all",
  practiceAllQuestions: [],
  practiceQuestions: [],
  practiceOriginalQuestions: [],
  practiceShuffled: false,
  practiceIndex: 0,
  practiceSelected: new Set(),
  practiceSubmitted: false,
  practiceAnswered: new Set(),
  practiceCorrect: new Set(),
  practiceWrong: new Set(),
  practiceAutoSubmitTimer: null,
  practiceSwipeStart: null,
  suppressPracticeClickUntil: 0
};

const elements = {
  navOverview: document.querySelector("#nav-overview"),
  navQuestions: document.querySelector("#nav-questions"),
  navPractice: document.querySelector("#nav-practice"),
  navMistakes: document.querySelector("#nav-mistakes"),
  navQuestionCount: document.querySelector("#nav-question-count"),
  navPracticeCount: document.querySelector("#nav-practice-count"),
  navMistakeCount: document.querySelector("#nav-mistake-count"),
  overviewView: document.querySelector("#overview-view"),
  questionsView: document.querySelector("#questions-view"),
  practiceView: document.querySelector("#practice-view"),
  mistakesView: document.querySelector("#mistakes-view"),
  stats: document.querySelector("#stats"),
  uniqueStats: document.querySelector("#unique-stats"),
  examGrid: document.querySelector("#exam-grid"),
  search: document.querySelector("#search-input"),
  questionSearch: document.querySelector("#question-search"),
  typeFilters: document.querySelector("#type-filters"),
  listTitle: document.querySelector("#list-title"),
  listResultCount: document.querySelector("#list-result-count"),
  allQuestionList: document.querySelector("#all-question-list"),
  practiceStats: document.querySelector("#practice-stats"),
  practiceStatusDot: document.querySelector("#practice-status-dot"),
  practiceProgressLabel: document.querySelector("#practice-progress-label"),
  progressRing: document.querySelector("#progress-ring"),
  practiceCompleted: document.querySelector("#practice-completed"),
  practiceCorrectCount: document.querySelector("#practice-correct"),
  practiceWrongCount: document.querySelector("#practice-wrong"),
  practiceRate: document.querySelector("#practice-rate"),
  restartPractice: document.querySelector("#restart-practice"),
  exitMistakePractice: document.querySelector("#exit-mistake-practice"),
  shufflePractice: document.querySelector("#shuffle-practice"),
  restorePracticeOrder: document.querySelector("#restore-practice-order"),
  practiceCard: document.querySelector("#practice-card"),
  practiceModeBadge: document.querySelector("#practice-mode-badge"),
  practiceType: document.querySelector("#practice-type"),
  practiceNumber: document.querySelector("#practice-number"),
  practiceSource: document.querySelector("#practice-source"),
  practiceStem: document.querySelector("#practice-stem"),
  practiceStemImage: document.querySelector("#practice-stem-image"),
  practiceOptions: document.querySelector("#practice-options"),
  fillAnswer: document.querySelector("#fill-answer"),
  practiceFeedback: document.querySelector("#practice-feedback"),
  feedbackTitle: document.querySelector("#feedback-title"),
  feedbackAnswer: document.querySelector("#feedback-answer"),
  feedbackExplanation: document.querySelector("#feedback-explanation"),
  practiceAnswerImages: document.querySelector("#practice-answer-images"),
  previousPracticeQuestion: document.querySelector("#previous-practice-question"),
  nextPracticeQuestion: document.querySelector("#next-practice-question"),
  openQuestionPicker: document.querySelector("#open-question-picker"),
  closeQuestionPicker: document.querySelector("#close-question-picker"),
  questionPicker: document.querySelector("#question-picker"),
  browseQuestionsLabel: document.querySelector("#browse-questions-label"),
  pickerCount: document.querySelector("#picker-count"),
  pickerSummary: document.querySelector("#picker-summary"),
  pickerGrid: document.querySelector("#picker-grid"),
  mistakeStats: document.querySelector("#mistake-stats"),
  mistakeList: document.querySelector("#mistake-list"),
  startMistakePractice: document.querySelector("#start-mistake-practice"),
  mistakePracticeCount: document.querySelector("#mistake-practice-count"),
  resetMistakes: document.querySelector("#reset-mistakes"),
  resetMistakesDialog: document.querySelector("#reset-mistakes-dialog"),
  cancelResetMistakes: document.querySelector("#cancel-reset-mistakes"),
  confirmResetMistakes: document.querySelector("#confirm-reset-mistakes"),
  openPortraitMode: document.querySelector("#open-portrait-mode"),
  closePortraitMode: document.querySelector("#close-portrait-mode"),
  portraitDialog: document.querySelector("#portrait-dialog"),
  portraitFrame: document.querySelector("#portrait-frame"),
  previewExam: document.querySelector("#preview-exam"),
  questionCounter: document.querySelector("#question-counter"),
  questionType: document.querySelector("#question-type"),
  questionScore: document.querySelector("#question-score"),
  questionStem: document.querySelector("#question-stem"),
  stemImage: document.querySelector("#stem-image"),
  options: document.querySelector("#options"),
  answerBox: document.querySelector("#answer-box"),
  answerValue: document.querySelector("#answer-value"),
  answerImages: document.querySelector("#answer-images"),
  explanation: document.querySelector("#explanation"),
  revealButton: document.querySelector("#reveal-button"),
  prevQuestion: document.querySelector("#prev-question"),
  nextQuestion: document.querySelector("#next-question"),
  questionProgress: document.querySelector("#question-progress"),
  qualityNote: document.querySelector("#quality-note")
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function imagePath(relativePath) {
  return relativePath ? `./${relativePath}` : "";
}

function loadWrongStats() {
  state.wrongStats = new Map();
  try {
    const stored = JSON.parse(
      localStorage.getItem(WRONG_STATS_STORAGE_KEY) || "{}"
    );
    const keptIds = new Map(
      (state.uniqueBank.deduplication?.removedQuestions || []).map(
        ({ id, keptId }) => [id, keptId]
      )
    );
    for (const [questionId, value] of Object.entries(stored)) {
      const id = keptIds.get(questionId) || questionId;
      if (
        state.allQuestionsById.has(id) &&
        value &&
        Number.isFinite(Number(value.count))
      ) {
        const previous = state.wrongStats.get(id);
        state.wrongStats.set(id, {
          count: (previous?.count || 0) + Math.max(1, Number(value.count)),
          lastWrongAt: Math.max(
            previous?.lastWrongAt || 0,
            Number(value.lastWrongAt) || 0
          )
        });
      }
    }
  } catch {
    state.wrongStats = new Map();
  }
  elements.navMistakeCount.textContent = String(state.wrongStats.size);
}

function saveWrongStats() {
  try {
    localStorage.setItem(
      WRONG_STATS_STORAGE_KEY,
      JSON.stringify(Object.fromEntries(state.wrongStats))
    );
  } catch {
    // Statistics remain available for the current session if storage is blocked.
  }
}

function recordWrongAnswer(question) {
  const previous = state.wrongStats.get(question.id);
  state.wrongStats.set(question.id, {
    count: (previous?.count || 0) + 1,
    lastWrongAt: Date.now()
  });
  elements.navMistakeCount.textContent = String(state.wrongStats.size);
  saveWrongStats();
}

function sortedWrongStats() {
  return [...state.wrongStats.entries()]
    .map(([questionId, stats]) => ({
      question: state.allQuestionsById.get(questionId),
      stats
    }))
    .filter((item) => item.question)
    .sort(
      (left, right) =>
        right.stats.count - left.stats.count ||
        right.stats.lastWrongAt - left.stats.lastWrongAt ||
        left.question.globalNumber - right.question.globalNumber
    );
}

function renderMistakes() {
  const records = sortedWrongStats();
  const totalWrong = records.reduce((sum, item) => sum + item.stats.count, 0);
  const highest = records[0]?.stats.count || 0;
  const highestCount = records.filter((item) => item.stats.count === highest).length;

  elements.navMistakeCount.textContent = String(records.length);
  elements.resetMistakes.disabled = records.length === 0;
  elements.startMistakePractice.disabled = records.length === 0;
  elements.mistakePracticeCount.textContent = String(records.length);
  elements.mistakeStats.innerHTML = [
    [records.length, "道错题"],
    [totalWrong, "次累计答错"],
    [highest, "单题最多次数"],
    [highestCount, "道最高频题"]
  ]
    .map(([value, label]) => `
      <article class="unique-stat">
        <strong>${value}</strong>
        <span>${label}</span>
      </article>
    `)
    .join("");

  if (!records.length) {
    elements.mistakeList.innerHTML = `
      <div class="mistake-empty">
        还没有错题记录。在“全部题目”或“开始练习”中答错后，会自动统计到这里。
      </div>
    `;
    return;
  }

  elements.mistakeList.innerHTML = records
    .map(({ question, stats }, index) => {
      const lastWrong = stats.lastWrongAt
        ? new Date(stats.lastWrongAt).toLocaleString("zh-CN", {
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
          })
        : "";
      return `
        <article class="mistake-item">
          <div class="mistake-rank">${index + 1}</div>
          <div>
            <div class="mistake-meta">
              ${escapeHtml(question.type)} · ${escapeHtml(question.examTitle)} · 原第 ${question.number} 题
              ${lastWrong ? ` · 最近 ${escapeHtml(lastWrong)}` : ""}
            </div>
            <h3 class="mistake-stem">${escapeHtml(question.stem || "题目图片")}</h3>
          </div>
          <div class="mistake-actions">
            <div class="mistake-count">${stats.count}<span>次错误</span></div>
            <button class="mistake-retry" type="button" data-mistake-question="${escapeHtml(question.id)}">再做一次</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function setView(view) {
  state.view = view;
  elements.overviewView.hidden = view !== "overview";
  elements.questionsView.hidden = view !== "questions";
  elements.practiceView.hidden = view !== "practice";
  elements.mistakesView.hidden = view !== "mistakes";
  elements.navOverview.classList.toggle("active", view === "overview");
  elements.navQuestions.classList.toggle("active", view === "questions");
  elements.navPractice.classList.toggle("active", view === "practice");
  elements.navMistakes.classList.toggle("active", view === "mistakes");
  if (view === "mistakes") {
    renderMistakes();
  }

  const nextHash = view === "overview" ? "" : `#${view}`;
  try {
    history.replaceState(null, "", `${location.pathname}${location.search}${nextHash}`);
  } catch {
    // Direct file:// pages may not permit changing history state.
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderStats() {
  elements.stats.innerHTML = statConfig
    .map(([key, label]) => `
      <article class="stat-card">
        <div class="stat-value">${state.bank.summary[key].toLocaleString("zh-CN")}</div>
        <div class="stat-label">${label}</div>
      </article>
    `)
    .join("");
}

function renderUniqueStats() {
  const summary = state.uniqueBank.summary;
  const stats = [
    [summary.uniqueQuestionCount, "道题目"],
    [summary.choiceQuestionCount, "道选择题"],
    [summary.subjectiveQuestionCount, "道主观题"],
    [summary.examCount, "个板块"]
  ];

  elements.navQuestionCount.textContent = summary.uniqueQuestionCount;
  elements.uniqueStats.innerHTML = stats
    .map(([value, label]) => `
      <article class="unique-stat">
        <strong>${value}</strong>
        <span>${label}</span>
      </article>
    `)
    .join("");
}

function examSubtitle(exam) {
  const types = new Map();
  for (const question of exam.questions) {
    types.set(question.type, (types.get(question.type) || 0) + 1);
  }

  return [...types.entries()]
    .map(([type, count]) => `${type} ${count}`)
    .join(" · ");
}

function renderExams() {
  const query = state.search.trim().toLowerCase();
  const visible = state.bank.exams
    .map((exam, index) => ({ exam, index }))
    .filter(({ exam }) =>
      !query ||
      exam.title.toLowerCase().includes(query) ||
      exam.quizId.includes(query)
    );

  if (!visible.length) {
    elements.examGrid.innerHTML = '<div class="empty-state">没有找到匹配的板块</div>';
    return;
  }

  elements.examGrid.innerHTML = visible
    .map(({ exam, index }) => `
      <button
        class="exam-card ${index === state.selectedExamIndex ? "selected" : ""}"
        type="button"
        data-exam-index="${index}"
      >
        <span class="exam-card-count">${exam.questionCount}</span>
        <div class="exam-card-title">${exam.title}</div>
        <div class="exam-card-meta">
          <span>${exam.score} 分</span>
          <span>${exam.quizId}</span>
        </div>
        <div class="exam-card-meta">${examSubtitle(exam)}</div>
      </button>
    `)
    .join("");

  for (const button of elements.examGrid.querySelectorAll("[data-exam-index]")) {
    button.addEventListener("click", () => {
      state.selectedExamIndex = Number(button.dataset.examIndex);
      state.selectedQuestionIndex = 0;
      renderExams();
      renderQuestion();
    });
  }
}

function optionMarkup(label, question) {
  const optionImage = imagePath(question.optionImages?.[label]);
  const text = question.options?.[label] || "";
  const body = optionImage
    ? `<img src="${optionImage}" alt="选项 ${label}">`
    : `<span>${text || "（图片选项）"}</span>`;

  return `
    <div class="option">
      <span class="option-letter">${label}</span>
      ${body}
    </div>
  `;
}

function fullQuestionOptionMarkup(label, question, selected, result) {
  const source = imagePath(question.optionImages?.[label]);
  const text = question.options?.[label] || "";
  const content = source
    ? `<img src="${escapeHtml(source)}" loading="lazy" alt="选项 ${escapeHtml(label)}">`
    : `<span>${escapeHtml(text || "（图片选项）")}</span>`;
  const correctAnswers = choiceAnswerSet(question.answer);
  const classes = [
    "all-option",
    selected ? "selected" : "",
    result && correctAnswers.has(label) ? "is-correct" : "",
    result && selected && !correctAnswers.has(label) ? "is-wrong" : ""
  ]
    .filter(Boolean)
    .join(" ");

  return `
    <button
      class="${classes}"
      type="button"
      data-all-question="${escapeHtml(question.id)}"
      data-all-option="${escapeHtml(label)}"
      ${result ? "disabled" : ""}
    >
      <span class="option-letter">${escapeHtml(label)}</span>
      ${content}
    </button>
  `;
}

function renderWorkedAnswer(question) {
  if (!question.workedAnswer?.length) {
    return "";
  }

  const blocks = question.workedAnswer.map((block) => (
    block.mathml
      ? `<div class="worked-equation"><span class="${block.result ? "worked-result" : ""}">${block.mathml}</span></div>`
      : `<p>${escapeHtml(block.text)}</p>`
  )).join("");
  return `<div class="worked-answer">${blocks}</div><div class="worked-answer-fallback">${escapeHtml(question.answer)}</div>`;
}

function renderAllQuestionCard(question) {
  const interactive = ["单选题", "多选题", "填空题"].includes(question.type);
  const selected = state.allQuestionSelected.get(question.id) || new Set();
  const result = state.allQuestionResults.get(question.id) || "";
  const labels = Object.keys(question.optionImages || question.options || {});
  const optionsMarkup = labels.length && question.type !== "填空题"
    ? `<div class="all-options">${labels
        .map((label) =>
          fullQuestionOptionMarkup(label, question, selected.has(label), result)
        )
        .join("")}</div>`
    : "";
  const fillValues = state.allQuestionFillValues.get(question.id) || [];
  const fillMarkup = question.type === "填空题"
    ? `<div class="all-fill-fields" data-all-fill-question="${escapeHtml(question.id)}">
        ${Array.from(
          { length: fillBlankCount(question) },
          (_, index) => `
            <label>
              <span>第 ${index + 1} 空</span>
              <input
                type="text"
                data-all-fill-index="${index}"
                value="${escapeHtml(fillValues[index] || "")}"
                autocomplete="off"
                ${result ? "disabled" : ""}
              >
            </label>
          `
        ).join("")}
      </div>`
    : "";
  const answer = renderWorkedAnswer(question) ||
    `<strong>正确答案：${escapeHtml(question.answer || "平台未提供答案")}</strong>`;
  const explanation = question.explanation
    ? `<div>${escapeHtml(question.explanation)}</div>`
    : "";
  const answerImages = (question.answerImages || [])
    .map((path, index) => `
      <img
        class="answer-image"
        src="${escapeHtml(imagePath(path))}"
        loading="lazy"
        alt="第 ${question.globalNumber} 题答案图片 ${index + 1}"
      >
    `)
    .join("");

  return `
    <article class="all-question" id="unique-${question.globalNumber}">
      <header class="all-question-head">
        <span class="global-number">${question.globalNumber}</span>
        <span class="source-label">${escapeHtml(question.examTitle)} · 原第 ${question.number} 题</span>
        <span class="type-badge">${escapeHtml(question.type)}</span>
      </header>
      <div class="all-question-body">
        <h3>${escapeHtml(question.stem || "题目文字待校对，请查看原始图片")}</h3>
        ${question.stemImage
          ? `<img class="all-stem-image" src="${escapeHtml(imagePath(question.stemImage))}" loading="lazy" alt="第 ${question.globalNumber} 题原始图片">`
          : ""}
        ${optionsMarkup}
        ${fillMarkup}
        <details class="all-answer" ${result ? "open" : ""}>
          <summary>查看答案与解析</summary>
          <div class="all-answer-content">
            ${answer}
            ${answerImages ? `<div class="answer-images">${answerImages}</div>` : ""}
            ${explanation}
          </div>
        </details>
      </div>
    </article>
  `;
}

function clearAllQuestionTimer(questionId) {
  const timer = state.allQuestionTimers.get(questionId);
  if (timer) {
    clearTimeout(timer);
    state.allQuestionTimers.delete(questionId);
  }
}

function scheduleAllQuestionSubmit(questionId) {
  clearAllQuestionTimer(questionId);
  const timer = window.setTimeout(() => {
    state.allQuestionTimers.delete(questionId);
    submitAllQuestionAnswer(questionId);
  }, 850);
  state.allQuestionTimers.set(questionId, timer);
}

function submitAllQuestionAnswer(questionId) {
  const question = state.allQuestionsById.get(questionId);
  if (!question || state.allQuestionResults.has(questionId)) {
    return;
  }

  clearAllQuestionTimer(questionId);
  const selected = state.allQuestionSelected.get(questionId) || new Set();
  let correct = false;

  if (question.type === "填空题") {
    const values = state.allQuestionFillValues.get(questionId) || [];
    const groups = fillAnswerGroups(question);
    correct =
      values.length > 0 &&
      values.every((value, index) => {
        const normalized = String(value || "")
          .normalize("NFKC")
          .replace(/\s+/g, "")
          .toUpperCase();
        return (groups[index] || groups[0] || []).includes(normalized);
      });
  } else {
    const correctAnswers = choiceAnswerSet(question.answer);
    correct =
      correctAnswers.size === selected.size &&
      [...correctAnswers].every((label) => selected.has(label));
  }

  state.allQuestionResults.set(questionId, correct ? "correct" : "wrong");
  if (!correct) {
    recordWrongAnswer(question);
  }
  renderQuestionList();
}

function renderQuestionList() {
  const query = state.listSearch.trim().toLowerCase();
  const visible = [];

  for (const exam of state.uniqueBank.exams) {
    for (const question of exam.questions) {
      if (state.listType !== "all" && question.type !== state.listType) {
        continue;
      }

      const searchable = [
        question.stem,
        question.stemOcr,
        question.examTitle,
        question.answer,
        ...Object.values(question.options || {})
      ]
        .join(" ")
        .toLowerCase();

      if (!query || searchable.includes(query)) {
        visible.push({ question, exam });
      }
    }
  }

  elements.listResultCount.textContent = `${visible.length} / ${state.uniqueBank.summary.uniqueQuestionCount}`;
  elements.listTitle.textContent = query || state.listType !== "all"
    ? "筛选结果"
    : "从第 1 题开始";

  if (!visible.length) {
    elements.allQuestionList.innerHTML = '<div class="load-empty">没有找到匹配的题目</div>';
    return;
  }

  let currentExamId = "";
  const parts = [];
  for (const { question, exam } of visible) {
    if (exam.quizId !== currentExamId) {
      currentExamId = exam.quizId;
      parts.push(`
        <div class="exam-divider">
          ${escapeHtml(exam.title)} · ${exam.questionCount} 道
        </div>
      `);
    }
    parts.push(renderAllQuestionCard(question));
  }
  elements.allQuestionList.innerHTML = parts.join("");
}

function renderQuestion() {
  const exam = state.bank.exams[state.selectedExamIndex];
  const question = exam.questions[state.selectedQuestionIndex];
  const current = state.selectedQuestionIndex + 1;
  const total = exam.questions.length;

  elements.previewExam.textContent = exam.title;
  elements.questionCounter.textContent = `${current} / ${total}`;
  elements.questionType.textContent = question.type;
  elements.questionScore.textContent = `${question.score} 分`;
  elements.questionStem.textContent = question.stem || "题目文字待校对，请查看下方原始图片。";
  elements.stemImage.src = imagePath(question.stemImage);
  elements.stemImage.classList.toggle("no-source", !question.stemImage);

  const labels = Object.keys(question.optionImages || question.options || {});
  elements.options.innerHTML = labels.map((label) => optionMarkup(label, question)).join("");

  elements.answerValue.innerHTML = renderWorkedAnswer(question) ||
    escapeHtml(question.answer || "平台未提供答案");
  elements.answerImages.innerHTML = (question.answerImages || [])
    .map((path, index) => `
      <img
        class="answer-image"
        src="${escapeHtml(imagePath(path))}"
        loading="lazy"
        alt="答案图片 ${index + 1}"
      >
    `)
    .join("");
  elements.explanation.textContent = question.explanation || "";
  elements.answerBox.classList.add("hidden");
  elements.revealButton.textContent = "查看答案";

  elements.prevQuestion.disabled = current <= 1;
  elements.nextQuestion.disabled = current >= total;
  elements.questionProgress.style.width = `${(current / total) * 100}%`;

  elements.qualityNote.textContent = question.textQuality === "manual_review"
    ? "这道题的文字已人工校对；题目原始图片也已保留。"
    : "OCR 文字供搜索与预览，公式和符号可能存在识别误差；题目内容以原始图片为准。";
}

function buildPracticeQuestions() {
  const supportedTypes = new Set(["单选题", "多选题", "填空题"]);
  state.practiceAllQuestions = state.uniqueBank.exams.flatMap((exam) =>
    exam.questions
      .filter((question) => supportedTypes.has(question.type))
      .map((question) => ({
        ...question,
        examTitle: question.examTitle || exam.title
      }))
  );
  state.practiceMode = "all";
  state.practiceOriginalQuestions = [...state.practiceAllQuestions];
  state.practiceQuestions = [...state.practiceAllQuestions];
  state.practiceShuffled = false;
  elements.restorePracticeOrder.hidden = true;
  elements.navPracticeCount.textContent = state.practiceQuestions.length;
  updatePracticeModeUI();
}

function updatePracticeModeUI() {
  const mistakeMode = state.practiceMode === "mistakes";
  elements.practiceModeBadge.hidden = !mistakeMode;
  elements.exitMistakePractice.hidden = !mistakeMode;
  elements.browseQuestionsLabel.textContent =
    mistakeMode ? "浏览错题" : "浏览全部题目";
  elements.pickerCount.textContent = String(state.practiceQuestions.length);
  elements.startMistakePractice.disabled = state.wrongStats.size === 0;
  elements.mistakePracticeCount.textContent = String(state.wrongStats.size);
}

function loadPracticeQuestionSet(questions, mode, startIndex = 0) {
  clearPracticeAutoSubmit();
  state.practiceMode = mode;
  state.practiceOriginalQuestions = [...questions];
  state.practiceQuestions = [...questions];
  state.practiceShuffled = false;
  state.practiceIndex = Math.max(
    0,
    Math.min(startIndex, state.practiceQuestions.length)
  );
  state.practiceSelected = new Set();
  state.practiceSubmitted = false;
  state.practiceAnswered = new Set();
  state.practiceCorrect = new Set();
  state.practiceWrong = new Set();
  elements.restorePracticeOrder.hidden = true;
  updatePracticeModeUI();
  renderPractice();
}

function startMistakePractice(questionId = "") {
  const supportedTypes = new Set(["单选题", "多选题", "填空题"]);
  const questions = sortedWrongStats()
    .map(({ question }) => question)
    .filter((question) => supportedTypes.has(question.type))
    .map((question) => ({
      ...question,
      examTitle: question.examTitle || ""
    }));
  if (!questions.length) {
    return;
  }

  const startIndex = questionId
    ? Math.max(0, questions.findIndex((question) => question.id === questionId))
    : 0;
  setView("practice");
  loadPracticeQuestionSet(questions, "mistakes", startIndex);
}

function startAllPractice() {
  if (state.practiceMode !== "all") {
    loadPracticeQuestionSet(state.practiceAllQuestions, "all");
  }
  setView("practice");
}

function renderQuestionPicker() {
  const completed = state.practiceAnswered.size;
  const correct = state.practiceCorrect.size;
  const wrong = state.practiceWrong.size;
  const questionLabel =
    state.practiceMode === "mistakes" ? "道错题" : "道题";
  elements.pickerSummary.textContent =
    `共 ${state.practiceQuestions.length} ${questionLabel} · 已答 ${completed} · 正确 ${correct} · 错误 ${wrong}`;
  elements.pickerGrid.innerHTML = state.practiceQuestions
    .map((question, index) => {
      const isCurrent =
        index === state.practiceIndex &&
        state.practiceIndex < state.practiceQuestions.length;
      const isCorrect = state.practiceCorrect.has(question.id);
      const isWrong = state.practiceWrong.has(question.id);
      const status = isCurrent
        ? "当前题"
        : isCorrect
          ? "已答对"
          : isWrong
            ? "已答错"
            : state.practiceAnswered.has(question.id)
              ? "已作答"
              : "未作答";
      const classes = [
        "picker-item",
        isCurrent ? "current" : "",
        isCorrect ? "correct" : "",
        isWrong ? "wrong" : ""
      ]
        .filter(Boolean)
        .join(" ");

      return `
        <button
          class="${classes}"
          type="button"
          data-practice-index="${index}"
          aria-label="第 ${index + 1} 题，${status}"
        >
          <span class="picker-item-number">${index + 1}</span>
        </button>
      `;
    })
    .join("");
}

function choiceAnswerSet(answer) {
  return new Set(String(answer || "").toUpperCase().match(/[A-Z]/g) || []);
}

function fillBlankCount(question) {
  const placeholders = String(question.stem || "").match(
    /\[\s*填空\s*\d+\s*\]/g
  );
  return Math.max(1, placeholders?.length || 0);
}

function fillAnswerGroups(question) {
  return String(question.answer || "")
    .split(/[;；\n]+/)
    .map((group) =>
      group
        .split("/")
        .map((value) =>
          value.normalize("NFKC").replace(/\s+/g, "").toUpperCase()
        )
        .filter(Boolean)
    )
    .filter((group) => group.length);
}

function formatFillAnswer(question) {
  return fillAnswerGroups(question)
    .map((group, index) => `第 ${index + 1} 空：${group.join(" 或 ")}`)
    .join("；");
}

function answerImagesMarkup(question, altPrefix) {
  return (question.answerImages || [])
    .map((path, index) => `
      <img
        class="answer-image"
        src="${escapeHtml(imagePath(path))}"
        loading="lazy"
        alt="${escapeHtml(altPrefix)} ${index + 1}"
      >
    `)
    .join("");
}

function updatePracticeStats() {
  const total = state.practiceQuestions.length;
  const completed = state.practiceAnswered.size;
  const correct = state.practiceCorrect.size;
  const wrong = state.practiceWrong.size;
  const rate = completed ? Math.round((correct / completed) * 100) : 0;
  const degrees = total ? Math.round((completed / total) * 360) : 0;

  elements.practiceCompleted.textContent = String(completed);
  elements.practiceCorrectCount.textContent = String(correct);
  elements.practiceWrongCount.textContent = String(wrong);
  elements.practiceRate.textContent = `${rate}%`;
  elements.progressRing.style.background =
    `conic-gradient(var(--green) ${degrees}deg, #e7e4da ${degrees}deg)`;
  elements.practiceProgressLabel.textContent = completed
    ? `${completed} / ${total} · 正确率 ${rate}%`
    : "准备开始";

  const stats = [
    [`${completed} / ${total}`, "本轮进度"],
    [correct, "回答正确"],
    [wrong, "回答错误"],
    [`${rate}%`, "当前正确率"]
  ];
  elements.practiceStats.innerHTML = stats
    .map(([value, label]) => `
      <article class="unique-stat">
        <strong>${value}</strong>
        <span>${label}</span>
      </article>
    `)
    .join("");
}

function clearPracticeAutoSubmit() {
  if (state.practiceAutoSubmitTimer !== null) {
    clearTimeout(state.practiceAutoSubmitTimer);
    state.practiceAutoSubmitTimer = null;
  }
}

function schedulePracticeAutoSubmit(delay = 850) {
  clearPracticeAutoSubmit();
  if (state.practiceSubmitted || !state.practiceQuestions[state.practiceIndex]) {
    return;
  }
  state.practiceAutoSubmitTimer = window.setTimeout(() => {
    state.practiceAutoSubmitTimer = null;
    submitPracticeAnswer();
  }, delay);
}

function renderPractice() {
  updatePracticeStats();

  if (state.practiceIndex >= state.practiceQuestions.length) {
    delete elements.practiceCard.dataset.questionId;
    elements.practiceType.textContent = "本轮完成";
    elements.practiceNumber.textContent = "";
    elements.practiceSource.textContent = "";
    const practiceLabel =
      state.practiceMode === "mistakes" ? "错题" : "可判题";
    elements.practiceStem.textContent =
      `已完成全部 ${state.practiceQuestions.length} 道${practiceLabel}。你可以点击“重新开始”再练习一轮。`;
    elements.practiceStemImage.removeAttribute("src");
    elements.practiceStemImage.style.display = "none";
    elements.practiceOptions.innerHTML = "";
    elements.fillAnswer.innerHTML = "";
    elements.fillAnswer.classList.add("hidden");
    elements.practiceFeedback.classList.add("hidden");
    elements.previousPracticeQuestion.hidden = false;
    elements.previousPracticeQuestion.disabled = false;
    elements.nextPracticeQuestion.hidden = false;
    elements.nextPracticeQuestion.disabled = true;
    elements.nextPracticeQuestion.textContent = "已完成";
    elements.practiceProgressLabel.textContent = "本轮已完成";
    renderQuestionPicker();
    return;
  }

  const question = state.practiceQuestions[state.practiceIndex];
  elements.practiceCard.dataset.questionId = question.id;
  state.practiceSelected = new Set();
  state.practiceSubmitted = false;

  elements.practiceType.textContent = question.type;
  elements.practiceNumber.textContent = state.practiceMode === "mistakes"
    ? `错题 ${state.practiceIndex + 1} / ${state.practiceQuestions.length}`
    : `第 ${state.practiceIndex + 1} / ${state.practiceQuestions.length} 题`;
  elements.practiceSource.textContent =
    `${question.examTitle} · 原第 ${question.number} 题`;
  elements.practiceStem.textContent =
    question.stem || "题目文字待校对，请查看原始图片。";
  elements.practiceStemImage.src = imagePath(question.stemImage);
  elements.practiceStemImage.style.display = question.stemImage ? "" : "none";
  elements.practiceFeedback.className = "practice-feedback hidden";
  elements.previousPracticeQuestion.hidden = false;
  elements.previousPracticeQuestion.disabled = state.practiceIndex === 0;
  elements.nextPracticeQuestion.hidden = false;
  elements.nextPracticeQuestion.disabled = false;
  elements.practiceAnswerImages.innerHTML = "";

  if (question.type === "填空题") {
    elements.practiceOptions.innerHTML = "";
    elements.fillAnswer.classList.remove("hidden");
    elements.fillAnswer.innerHTML = Array.from(
      { length: fillBlankCount(question) },
      (_, index) => `
        <div class="fill-field">
          <label for="fill-${index}">第 ${index + 1} 空</label>
          <input id="fill-${index}" type="text" autocomplete="off" placeholder="填写答案">
        </div>
      `
    ).join("");
  } else {
    elements.fillAnswer.classList.add("hidden");
    elements.fillAnswer.innerHTML = "";
    elements.practiceOptions.classList.remove("hidden");
    const labels = Object.keys(question.optionImages || question.options || {});
    elements.practiceOptions.innerHTML = labels
      .map((label) => {
        const image = imagePath(question.optionImages?.[label]);
        const text = question.options?.[label] || "";
        return `
          <button class="practice-option" type="button" data-option="${escapeHtml(label)}">
            <span class="option-letter">${escapeHtml(label)}</span>
            ${image
              ? `<img src="${escapeHtml(image)}" loading="lazy" alt="选项 ${escapeHtml(label)}">`
              : `<span>${escapeHtml(text || "（图片选项）")}</span>`}
          </button>
        `;
      })
      .join("");
  }

  elements.nextPracticeQuestion.textContent =
    state.practiceIndex === state.practiceQuestions.length - 1
      ? "完成本轮"
      : "下一题";
  renderQuestionPicker();
}

function resetPractice() {
  clearPracticeAutoSubmit();
  state.practiceIndex = 0;
  state.practiceSelected = new Set();
  state.practiceSubmitted = false;
  state.practiceAnswered = new Set();
  state.practiceCorrect = new Set();
  state.practiceWrong = new Set();
  renderPractice();
}

function shufflePracticeQuestions() {
  const shuffled = [...state.practiceQuestions];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  state.practiceQuestions = shuffled;
  state.practiceShuffled = true;
  elements.restorePracticeOrder.hidden = false;
  resetPractice();
}

function restorePracticeOrder() {
  state.practiceQuestions = [...state.practiceOriginalQuestions];
  state.practiceShuffled = false;
  elements.restorePracticeOrder.hidden = true;
  resetPractice();
}

function submitPracticeAnswer() {
  clearPracticeAutoSubmit();
  if (state.practiceSubmitted) {
    return;
  }

  const question = state.practiceQuestions[state.practiceIndex];
  let correct = false;

  if (question.type === "填空题") {
    const inputs = [...elements.fillAnswer.querySelectorAll("input")];
    const groups = fillAnswerGroups(question);
    correct = inputs.every((input, index) => {
      const normalized = input.value
        .normalize("NFKC")
        .replace(/\s+/g, "")
        .toUpperCase();
      return (groups[index] || groups[0] || []).includes(normalized);
    });
    inputs.forEach((input) => {
      input.disabled = true;
    });
  } else {
    const correctAnswers = choiceAnswerSet(question.answer);
    correct =
      correctAnswers.size === state.practiceSelected.size &&
      [...correctAnswers].every((label) => state.practiceSelected.has(label));

    for (const button of elements.practiceOptions.querySelectorAll("[data-option]")) {
      const label = button.dataset.option;
      button.disabled = true;
      button.classList.toggle("is-correct", correctAnswers.has(label));
      button.classList.toggle(
        "is-wrong",
        state.practiceSelected.has(label) && !correctAnswers.has(label)
      );
    }
  }

  state.practiceSubmitted = true;
  state.practiceAnswered.add(question.id);
  state.practiceCorrect.delete(question.id);
  state.practiceWrong.delete(question.id);
  if (correct) {
    state.practiceCorrect.add(question.id);
  } else {
    state.practiceWrong.add(question.id);
    recordWrongAnswer(question);
  }

  const correctText =
    question.type === "填空题" ? formatFillAnswer(question) : question.answer;
  elements.practiceFeedback.className =
    `practice-feedback ${correct ? "correct" : "wrong"}`;
  elements.feedbackTitle.textContent = correct ? "回答正确" : "回答错误";
  elements.feedbackAnswer.textContent = `正确答案：${correctText || "见答案图片"}`;
  elements.feedbackExplanation.textContent =
    question.explanation || "平台未提供额外文字解析。";
  elements.practiceAnswerImages.innerHTML = answerImagesMarkup(
    question,
    "练习答案图片"
  );
  elements.nextPracticeQuestion.hidden = false;
  updatePracticeStats();
  renderQuestionPicker();
}

function nextPracticeQuestion() {
  state.practiceIndex = Math.min(
    state.practiceQuestions.length,
    state.practiceIndex + 1
  );
  renderPractice();
}

function previousPracticeQuestion() {
  state.practiceIndex = Math.max(0, state.practiceIndex - 1);
  renderPractice();
}

function startPracticeSwipe(event) {
  if (event.isPrimary === false || event.button !== 0) {
    return;
  }
  state.practiceSwipeStart = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY
  };
}

function startPracticeTouch(event) {
  if (event.touches.length !== 1) {
    return;
  }
  const touch = event.touches[0];
  state.practiceSwipeStart = {
    pointerId: null,
    x: touch.clientX,
    y: touch.clientY
  };
}

function movePracticeSwipe(event) {
  const start = state.practiceSwipeStart;
  if (
    !start ||
    (event.pointerId != null && start.pointerId !== event.pointerId)
  ) {
    return;
  }

  const deltaX = event.clientX - start.x;
  const deltaY = event.clientY - start.y;
  if (
    Math.abs(deltaX) < 56 ||
    Math.abs(deltaX) <= Math.abs(deltaY) * 1.25
  ) {
    return;
  }

  state.practiceSwipeStart = null;
  state.suppressPracticeClickUntil = performance.now() + 350;
  if (deltaX > 0) {
    previousPracticeQuestion();
  } else {
    nextPracticeQuestion();
  }
}

function movePracticeTouch(event) {
  if (event.touches.length !== 1) {
    return;
  }
  const touch = event.touches[0];
  movePracticeSwipe({
    pointerId: null,
    clientX: touch.clientX,
    clientY: touch.clientY
  });
}

function endPracticeSwipe(event) {
  const start = state.practiceSwipeStart;
  state.practiceSwipeStart = null;
  if (
    !start ||
    (event.pointerId != null && start.pointerId !== event.pointerId)
  ) {
    return;
  }

  const deltaX = event.clientX - start.x;
  const deltaY = event.clientY - start.y;
  if (
    Math.abs(deltaX) < 56 ||
    Math.abs(deltaX) <= Math.abs(deltaY) * 1.25
  ) {
    return;
  }

  state.suppressPracticeClickUntil = performance.now() + 350;
  if (deltaX > 0) {
    previousPracticeQuestion();
  } else {
    nextPracticeQuestion();
  }
}

function endPracticeTouch(event) {
  const touch = event.changedTouches[0];
  if (!touch) {
    return;
  }
  endPracticeSwipe({
    pointerId: null,
    clientX: touch.clientX,
    clientY: touch.clientY
  });
}

function preventClickAfterPracticeSwipe(event) {
  if (performance.now() >= state.suppressPracticeClickUntil) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
}

function bindEvents() {
  for (const navButton of [
    elements.navOverview,
    elements.navQuestions,
    elements.navPractice,
    elements.navMistakes
  ]) {
    navButton.addEventListener("click", () => {
      if (navButton === elements.navPractice) {
        startAllPractice();
        return;
      }
      setView(navButton.dataset.view);
    });
  }

  elements.search.addEventListener("input", (event) => {
    state.search = event.target.value;
    renderExams();
  });

  elements.questionSearch.addEventListener("input", (event) => {
    state.listSearch = event.target.value;
    renderQuestionList();
  });

  elements.typeFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-type]");
    if (!button) {
      return;
    }
    state.listType = button.dataset.type;
    for (const filter of elements.typeFilters.querySelectorAll("[data-type]")) {
      filter.classList.toggle("active", filter === button);
    }
    renderQuestionList();
  });

  elements.allQuestionList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-all-option]");
    if (!button || button.disabled) {
      return;
    }
    const questionId = button.dataset.allQuestion;
    const question = state.allQuestionsById.get(questionId);
    if (!question || state.allQuestionResults.has(questionId)) {
      return;
    }

    const label = button.dataset.allOption;
    const selected = new Set(state.allQuestionSelected.get(questionId) || []);
    if (question.type === "多选题") {
      if (selected.has(label)) {
        selected.delete(label);
      } else {
        selected.add(label);
      }
      state.allQuestionSelected.set(questionId, selected);
      for (const option of elements.allQuestionList.querySelectorAll(
        `[data-all-question="${questionId}"]`
      )) {
        option.classList.toggle("selected", selected.has(option.dataset.allOption));
      }
      if (selected.size) {
        scheduleAllQuestionSubmit(questionId);
      } else {
        clearAllQuestionTimer(questionId);
      }
    } else {
      state.allQuestionSelected.set(questionId, new Set([label]));
      submitAllQuestionAnswer(questionId);
    }
  });

  elements.allQuestionList.addEventListener("input", (event) => {
    const input = event.target.closest("[data-all-fill-index]");
    const container = input?.closest("[data-all-fill-question]");
    if (!input || !container) {
      return;
    }
    const questionId = container.dataset.allFillQuestion;
    if (state.allQuestionResults.has(questionId)) {
      return;
    }
    const values = [...container.querySelectorAll("[data-all-fill-index]")].map(
      (field) => field.value
    );
    state.allQuestionFillValues.set(questionId, values);
    if (values.every((value) => value.trim())) {
      scheduleAllQuestionSubmit(questionId);
    } else {
      clearAllQuestionTimer(questionId);
    }
  });

  elements.allQuestionList.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") {
      return;
    }
    const container = event.target.closest("[data-all-fill-question]");
    if (!container) {
      return;
    }
    const questionId = container.dataset.allFillQuestion;
    const values = [...container.querySelectorAll("[data-all-fill-index]")].map(
      (field) => field.value
    );
    if (values.every((value) => value.trim())) {
      state.allQuestionFillValues.set(questionId, values);
      submitAllQuestionAnswer(questionId);
    }
  });

  elements.revealButton.addEventListener("click", () => {
    const hidden = elements.answerBox.classList.toggle("hidden");
    elements.revealButton.textContent = hidden ? "查看答案" : "收起答案";
  });

  elements.prevQuestion.addEventListener("click", () => {
    state.selectedQuestionIndex = Math.max(0, state.selectedQuestionIndex - 1);
    renderQuestion();
  });

  elements.nextQuestion.addEventListener("click", () => {
    const exam = state.bank.exams[state.selectedExamIndex];
    state.selectedQuestionIndex = Math.min(
      exam.questions.length - 1,
      state.selectedQuestionIndex + 1
    );
    renderQuestion();
  });

  elements.practiceOptions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-option]");
    if (!button || state.practiceSubmitted) {
      return;
    }

    const question = state.practiceQuestions[state.practiceIndex];
    const label = button.dataset.option;
    if (question.type === "多选题") {
      if (state.practiceSelected.has(label)) {
        state.practiceSelected.delete(label);
      } else {
        state.practiceSelected.add(label);
      }
    } else {
      state.practiceSelected = new Set([label]);
    }

    for (const option of elements.practiceOptions.querySelectorAll("[data-option]")) {
      option.classList.toggle(
        "selected",
        state.practiceSelected.has(option.dataset.option)
      );
    }
    if (question.type === "多选题") {
      if (state.practiceSelected.size) {
        schedulePracticeAutoSubmit();
      } else {
        clearPracticeAutoSubmit();
      }
    } else {
      submitPracticeAnswer();
    }
  });

  elements.fillAnswer.addEventListener("input", () => {
    const inputs = [...elements.fillAnswer.querySelectorAll("input")];
    if (inputs.length && inputs.every((input) => input.value.trim())) {
      schedulePracticeAutoSubmit();
    } else {
      clearPracticeAutoSubmit();
    }
  });
  elements.fillAnswer.addEventListener("keydown", (event) => {
    const inputs = [...elements.fillAnswer.querySelectorAll("input")];
    if (
      event.key === "Enter" &&
      inputs.length &&
      inputs.every((input) => input.value.trim())
    ) {
      submitPracticeAnswer();
    }
  });
  elements.previousPracticeQuestion.addEventListener(
    "click",
    previousPracticeQuestion
  );
  elements.nextPracticeQuestion.addEventListener("click", nextPracticeQuestion);
  elements.restartPractice.addEventListener("click", resetPractice);
  elements.exitMistakePractice.addEventListener("click", startAllPractice);
  elements.shufflePractice.addEventListener("click", shufflePracticeQuestions);
  elements.restorePracticeOrder.addEventListener("click", restorePracticeOrder);
  elements.practiceCard.addEventListener("pointerdown", startPracticeSwipe);
  elements.practiceCard.addEventListener("touchstart", startPracticeTouch, {
    passive: true
  });
  elements.practiceCard.addEventListener("touchmove", movePracticeTouch, {
    passive: true
  });
  elements.practiceCard.addEventListener("touchend", endPracticeTouch, {
    passive: true
  });
  elements.practiceCard.addEventListener("touchcancel", () => {
    state.practiceSwipeStart = null;
  });
  window.addEventListener("pointermove", movePracticeSwipe);
  window.addEventListener("mousemove", movePracticeSwipe);
  window.addEventListener("pointerup", endPracticeSwipe);
  window.addEventListener("mouseup", endPracticeSwipe);
  window.addEventListener("pointercancel", () => {
    state.practiceSwipeStart = null;
  });
  elements.practiceCard.addEventListener("click", preventClickAfterPracticeSwipe, true);
  elements.openQuestionPicker.addEventListener("click", () => {
    renderQuestionPicker();
    elements.questionPicker.showModal();
  });
  elements.closeQuestionPicker.addEventListener("click", () => {
    elements.questionPicker.close();
  });
  elements.questionPicker.addEventListener("click", (event) => {
    if (event.target === elements.questionPicker) {
      elements.questionPicker.close();
    }
  });
  elements.pickerGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-practice-index]");
    if (!button) {
      return;
    }
    state.practiceIndex = Number(button.dataset.practiceIndex);
    state.practiceSelected = new Set();
    state.practiceSubmitted = false;
    clearPracticeAutoSubmit();
    elements.questionPicker.close();
    renderPractice();
  });
  elements.mistakeList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-mistake-question]");
    if (!button) {
      return;
    }
    const questionId = button.dataset.mistakeQuestion;
    startMistakePractice(questionId);
  });
  elements.startMistakePractice.addEventListener("click", () => {
    startMistakePractice();
  });
  elements.resetMistakes.addEventListener("click", () => {
    if (state.wrongStats.size) {
      elements.resetMistakesDialog.showModal();
    }
  });
  elements.cancelResetMistakes.addEventListener("click", () => {
    elements.resetMistakesDialog.close();
  });
  elements.resetMistakesDialog.addEventListener("click", (event) => {
    if (event.target === elements.resetMistakesDialog) {
      elements.resetMistakesDialog.close();
    }
  });
  elements.openPortraitMode.addEventListener("click", () => {
    elements.portraitFrame.src =
      `${location.pathname}${location.search}${location.hash || "#overview"}`;
    elements.portraitDialog.showModal();
  });
  elements.closePortraitMode.addEventListener("click", () => {
    elements.portraitDialog.close();
  });
  elements.portraitDialog.addEventListener("click", (event) => {
    if (event.target === elements.portraitDialog) {
      elements.portraitDialog.close();
    }
  });
  elements.confirmResetMistakes.addEventListener("click", () => {
    state.wrongStats.clear();
    try {
      localStorage.removeItem(WRONG_STATS_STORAGE_KEY);
    } catch {
      // The in-memory statistics are still reset.
    }
    elements.resetMistakesDialog.close();
    renderMistakes();
  });
}

async function init() {
  if (!window.__QUESTION_BANK__ || !window.__UNIQUE_QUESTION_BANK__) {
    throw new Error("离线题库数据未加载，请确认题库文件夹完整。");
  }

  state.bank = window.__QUESTION_BANK__;
  state.uniqueBank = window.__UNIQUE_QUESTION_BANK__;
  state.allQuestionsById = new Map(
    state.uniqueBank.exams.flatMap((exam) =>
      exam.questions.map((question) => [question.id, question])
    )
  );
  loadWrongStats();
  renderStats();
  renderExams();
  renderQuestion();
  renderUniqueStats();
  renderQuestionList();
  renderMistakes();
  buildPracticeQuestions();
  resetPractice();
  bindEvents();

  if (
    location.hash === "#questions" ||
    location.hash === "#practice" ||
    location.hash === "#mistakes"
  ) {
    setView(location.hash.slice(1));
  }
}

init().catch((error) => {
  const message = `
    <div class="empty-state">
      题库加载失败。请从项目根目录启动本地网页服务器后再打开此页面。<br>
      ${escapeHtml(error.message)}
    </div>
  `;
  elements.examGrid.innerHTML = message;
  elements.allQuestionList.innerHTML = message;
});
