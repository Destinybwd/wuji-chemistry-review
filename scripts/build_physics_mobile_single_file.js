const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const appDir = path.join(projectRoot, "exports", "wulihuaxue");
const outputPath = path.join(
  projectRoot,
  "exports",
  "物理化学期末复习_手机版.html"
);

function read(name) {
  return fs.readFileSync(path.join(appDir, name), "utf8");
}

function parseBank(scriptSource, variableName) {
  const prefix = `window.${variableName}=`;
  const start = scriptSource.indexOf(prefix);
  return JSON.parse(
    scriptSource.slice(start + prefix.length).trim().replace(/;$/, "")
  );
}

function inlineScript(source) {
  return `<script>\n${source.replaceAll("</script", "<\\/script")}\n</script>`;
}

let html = read("index.html");
const css = read("dashboard.css");
const questionBankSource = read("question_bank.js");
const uniqueBankSource = read("unique_question_bank.js");
let dashboard = read("dashboard.js");
const questionBank = parseBank(questionBankSource, "__QUESTION_BANK__");
const uniqueBank = parseBank(uniqueBankSource, "__UNIQUE_QUESTION_BANK__");

const imageAssets = {};
for (const exam of uniqueBank.exams) {
  for (const question of exam.questions) {
    if (!question.stemImage || imageAssets[question.stemImage]) {
      continue;
    }
    const source = fs.readFileSync(path.join(appDir, question.stemImage));
    imageAssets[question.stemImage] =
      `data:image/png;base64,${source.toString("base64")}`;
  }
}

const originalImagePath = 'return relativePath ? `./${relativePath}` : "";';
const embeddedImagePath =
  'return relativePath ? (window.__PHYSICS_IMAGE_ASSETS__?.[relativePath] || ' +
  '`./${relativePath}`) : "";';
if (!dashboard.includes(originalImagePath)) {
  throw new Error("Cannot inline imagePath()");
}
dashboard =
  `window.__PHYSICS_IMAGE_ASSETS__=${JSON.stringify(imageAssets)};\n` +
  dashboard.replace(originalImagePath, embeddedImagePath);

html = html
  .replace(
    /<link rel="stylesheet" href="dashboard\.css(?:\?[^"]*)?">/,
    `<style>\n${css}\n</style>`
  )
  .replace(
    /<script src="question_bank\.js(?:\?[^"]*)?"><\/script>/,
    inlineScript(questionBankSource)
  )
  .replace(
    /<script src="unique_question_bank\.js(?:\?[^"]*)?"><\/script>/,
    inlineScript(uniqueBankSource)
  )
  .replace(
    /<script src="dashboard\.js(?:\?[^"]*)?"><\/script>/,
    inlineScript(dashboard)
  );

fs.writeFileSync(outputPath, html, "utf8");
console.log(
  JSON.stringify(
    {
      output: outputPath,
      embeddedImages: Object.keys(imageAssets).length,
      bytes: fs.statSync(outputPath).size,
      questions: uniqueBank.summary.uniqueQuestionCount,
      practiceQuestions: uniqueBank.summary.practiceQuestionCount
    },
    null,
    2
  )
);
