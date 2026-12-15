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
      `data:image/jpeg;base64,${source.toString("base64")}`;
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

const encodedApp = Buffer.from(html, "utf8").toString("base64");
const portraitWrapper = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#172820">
  <title>高等物理化学手机题库</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    html, body { width: 100%; height: 100%; margin: 0; }
    body {
      display: grid;
      place-items: center;
      overflow: hidden;
      background:
        radial-gradient(circle at 50% 20%, rgba(184, 223, 134, .13), transparent 24rem),
        #101c17;
      font-family: "Microsoft YaHei UI", "PingFang SC", sans-serif;
    }
    .phone-stage {
      width: min(406px, calc(100vw - 24px));
      height: min(844px, calc(100dvh - 24px));
      padding: 8px;
      border: 1px solid rgba(255, 255, 255, .16);
      border-radius: 31px;
      background: #1a2a22;
      box-shadow: 0 35px 100px rgba(0, 0, 0, .48);
    }
    .phone-frame {
      display: block;
      width: 100%;
      height: 100%;
      border: 0;
      border-radius: 22px;
      background: #f4f1e9;
    }
    .rotate-note { display: none; }
    @media (max-width: 500px) and (orientation: portrait) {
      body { background: #f4f1e9; }
      .phone-stage {
        width: 100vw;
        height: 100dvh;
        padding: 0;
        border: 0;
        border-radius: 0;
        box-shadow: none;
        background: #f4f1e9;
      }
      .phone-frame { border-radius: 0; }
    }
    @media (orientation: landscape) and (max-height: 520px) {
      .phone-stage { display: none; }
      .rotate-note {
        display: grid;
        place-content: center;
        justify-items: center;
        padding: 28px;
        color: white;
        text-align: center;
      }
      .rotate-icon {
        width: 34px;
        height: 54px;
        margin-bottom: 17px;
        border: 2px solid #b8df86;
        border-radius: 9px;
        transform: rotate(90deg);
      }
      .rotate-note strong { font-size: 19px; }
      .rotate-note p { margin: 8px 0 0; color: #b8c4bb; font-size: 12px; }
    }
  </style>
</head>
<body>
  <div class="phone-stage">
    <iframe class="phone-frame" id="portrait-app" title="高等物理化学手机题库"></iframe>
  </div>
  <section class="rotate-note">
    <div class="rotate-icon" aria-hidden="true"></div>
    <strong>请将手机旋转到竖屏</strong>
    <p>高等物理化学题库仅提供手机竖屏版本。</p>
  </section>
  <script id="app-source" type="application/octet-stream">${encodedApp}</script>
  <script>
    const encoded = document.getElementById("app-source").textContent.trim();
    const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    document.getElementById("portrait-app").srcdoc =
      new TextDecoder("utf-8").decode(bytes);
  </script>
</body>
</html>`;
fs.writeFileSync(outputPath, portraitWrapper, "utf8");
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
