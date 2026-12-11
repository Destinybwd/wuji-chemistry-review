from __future__ import annotations

import json
import re
from pathlib import Path


MARKER_LINES = {
    "答案解析",
    "展开",
    "收起",
    "本题未批阅",
    "！",
    "，",
    ",",
}


def clean_answer_text(text: str) -> str:
    lines = []
    for raw_line in (text or "").replace("\r\n", "\n").split("\n"):
        line = raw_line.strip()
        if not line or line in MARKER_LINES:
            continue
        if re.fullmatch(r"[，,！!。\s]*", line):
            continue
        lines.append(line)
    return "\n".join(lines).strip()


def main() -> None:
    root = Path(r"C:\Users\YBW03\Documents\ChatGPT\kao_shi\exports\yuketang")
    bank_path = root / "question_bank.json"
    unique_path = root / "unique_question_bank.json"
    answer_dir = root / "expanded_answers"

    bank = json.loads(bank_path.read_text(encoding="utf-8-sig"))
    unique = json.loads(unique_path.read_text(encoding="utf-8-sig"))
    duplicate_report = json.loads(
        (root / "duplicate_report.json").read_text(encoding="utf-8-sig")
    )

    bank_questions = {
        question["id"]: question
        for exam in bank["exams"]
        for question in exam["questions"]
    }
    unique_questions = {
        question["id"]: question
        for exam in unique["exams"]
        for question in exam["questions"]
    }

    updated = []
    for path in sorted(answer_dir.glob("*.json")):
        quiz_id = path.stem
        answers = json.loads(path.read_text(encoding="utf-8-sig"))
        for answer in answers:
            identifier = f"{quiz_id}-{int(answer['number']):02d}"
            clean_text = clean_answer_text(answer.get("text", ""))
            image_paths = [
                f"{quiz_id}/{relative_path}"
                for relative_path in answer.get("localImages", [])
            ]

            for question in (
                bank_questions.get(identifier),
                unique_questions.get(identifier),
            ):
                if question is None:
                    continue
                question["answer"] = clean_text or "见答案图片"
                question["answerImages"] = image_paths
                question["answerSource"] = "platform_expanded_answer"
                question["answerTextRaw"] = answer.get("text", "")

            updated.append(
                {
                    "id": identifier,
                    "answerLength": len(clean_text),
                    "answerImages": image_paths,
                }
            )

    for pair in duplicate_report.get("nearDuplicatePairs", []):
        if pair.get("classification") != "near_full_duplicate":
            continue
        source_id = pair["left"]["id"]
        target_id = pair["right"]["id"]
        source = bank_questions.get(source_id)
        target = bank_questions.get(target_id)
        if source is None or target is None:
            continue
        target["answer"] = source["answer"]
        target["answerImages"] = source.get("answerImages", [])
        target["answerSource"] = "copied_from_duplicate_kept_version"
        target["answerTextRaw"] = source.get("answerTextRaw", "")

    bank["summary"]["expandedAnswerCount"] = len(updated)
    unique["summary"]["expandedAnswerCount"] = sum(
        1 for item in updated if item["id"] in unique_questions
    )
    image_count = sum(
        1
        for path in root.glob("*/images/*.png")
        if path.is_file()
    )
    bank["summary"]["imageCount"] = image_count
    unique["summary"]["imageCount"] = image_count

    bank_path.write_text(
        json.dumps(bank, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    unique_path.write_text(
        json.dumps(unique, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(
        json.dumps(
            {
                "updated": len(updated),
                "withImages": sum(bool(item["answerImages"]) for item in updated),
                "textAnswers": sum(item["answerLength"] > 0 for item in updated),
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
