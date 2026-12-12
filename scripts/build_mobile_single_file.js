const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const appDir = path.join(projectRoot, "exports", "yuketang");
const outputPath = path.join(
  projectRoot,
  "exports",
  "无机化学期末复习_手机版.html"
);

function readAppFile(name) {
  return fs.readFileSync(path.join(appDir, name), "utf8");
}

function parseBank(scriptSource, variableName) {
  const prefix = `window.${variableName}=`;
  const start = scriptSource.indexOf(prefix);
  if (start < 0) {
    throw new Error(`Cannot find ${variableName} in bank script`);
  }
  return JSON.parse(
    scriptSource.slice(start + prefix.length).trim().replace(/;$/, "")
  );
}

function collectImageReferences(value, references) {
  if (typeof value === "string") {
    const filePath = path.join(appDir, value);
    if (
      /\.(?:png|jpe?g|gif|webp|svg)$/i.test(value) &&
      fs.existsSync(filePath)
    ) {
      references.add(value);
    }
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectImageReferences(item, references);
    }
    return;
  }

  if (value && typeof value === "object") {
    for (const item of Object.values(value)) {
      collectImageReferences(item, references);
    }
  }
}

function imageMime(filePath) {
  switch (path.extname(filePath).toLowerCase()) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".gif":
      return "image/gif";
    case ".webp":
      return "image/webp";
    case ".svg":
      return "image/svg+xml";
    default:
      return "image/png";
  }
}

function inlineScript(source) {
  return `<script>\n${source.replaceAll("</script", "<\\/script")}\n</script>`;
}

let html = readAppFile("index.html");
let css = readAppFile("dashboard.css");
let questionBank = readAppFile("question_bank.js");
let uniqueBank = readAppFile("unique_question_bank.js");
let dashboard = readAppFile("dashboard.js");

const references = new Set();
collectImageReferences(
  parseBank(questionBank, "__QUESTION_BANK__"),
  references
);
collectImageReferences(
  parseBank(uniqueBank, "__UNIQUE_QUESTION_BANK__"),
  references
);

const imageAssets = {};
for (const relativePath of [...references].sort()) {
  const filePath = path.join(appDir, relativePath);
  const mime = imageMime(filePath);
  const base64 = fs.readFileSync(filePath).toString("base64");
  imageAssets[relativePath] = `data:${mime};base64,${base64}`;
}

const imageMapSource =
  `window.__IMAGE_ASSETS__=${JSON.stringify(imageAssets)};\n`;
const originalImagePath = 'return relativePath ? `./${relativePath}` : "";';
const embeddedImagePath =
  'return relativePath ? (window.__IMAGE_ASSETS__?.[relativePath] || ' +
  '`./${relativePath}`) : "";';
if (!dashboard.includes(originalImagePath)) {
  throw new Error("Cannot update imagePath() for standalone output");
}
dashboard =
  imageMapSource +
  dashboard.replace(originalImagePath, embeddedImagePath);

html = html
  .replace(
    /<link rel="stylesheet" href="dashboard\.css(?:\?[^"]*)?">/,
    `<style>\n${css}\n</style>`
  )
  .replace(
    /<script src="question_bank\.js(?:\?[^"]*)?"><\/script>/,
    inlineScript(questionBank)
  )
  .replace(
    /<script src="unique_question_bank\.js(?:\?[^"]*)?"><\/script>/,
    inlineScript(uniqueBank)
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
      embeddedImages: references.size,
      bytes: fs.statSync(outputPath).size
    },
    null,
    2
  )
);
