from __future__ import annotations

import csv
import json
from datetime import datetime
from pathlib import Path


def main() -> None:
    root = Path(r"C:\Users\YBW03\Documents\ChatGPT\kao_shi\exports\yuketang")
    bank_path = root / "question_bank.json"
    duplicate_path = root / "duplicate_report.json"
    output_json = root / "unique_question_bank.json"
    output_csv = root / "unique_question_bank.csv"

    bank = json.loads(bank_path.read_text(encoding="utf-8-sig"))
    report = json.loads(duplicate_path.read_text(encoding="utf-8-sig"))

    remove_reasons: dict[str, dict] = {}
    retained_groups: list[dict] = []

    for group in report["exactFullGroups"]:
        keep = group["questions"][0]
        dropped = group["questions"][1:]
        retained_groups.append(
            {
                "reason": "exact_full_duplicate",
                "keptId": keep["id"],
                "droppedIds": [question["id"] for question in dropped],
                "title": group["title"],
            }
        )
        for question in dropped:
            remove_reasons[question["id"]] = {
                "keptId": keep["id"],
                "reason": "exact_full_duplicate",
            }

    for pair in report["nearDuplicatePairs"]:
        if pair["classification"] != "near_full_duplicate":
            continue
        keep = pair["left"]
        dropped = pair["right"]
        retained_groups.append(
            {
                "reason": "near_full_duplicate",
                "keptId": keep["id"],
                "droppedIds": [dropped["id"]],
                "title": pair["leftText"],
                "similarity": pair["similarity"],
            }
        )
        remove_reasons[dropped["id"]] = {
            "keptId": keep["id"],
            "reason": "near_full_duplicate",
        }

    if len(remove_reasons) != 16:
        raise RuntimeError(
            f"Expected 16 duplicate copies to remove, got {len(remove_reasons)}"
        )

    unique_exams = []
    flat_questions = []
    global_number = 0

    for exam in bank["exams"]:
        kept_questions = []
        for question in exam["questions"]:
            if question["id"] in remove_reasons:
                continue
            global_number += 1
            enriched = {
                **question,
                "globalNumber": global_number,
                "originalId": question["id"],
            }
            kept_questions.append(enriched)
            flat_questions.append(enriched)

        unique_exams.append(
            {
                **exam,
                "originalQuestionCount": exam["questionCount"],
                "questionCount": len(kept_questions),
                "questions": kept_questions,
            }
        )

    unique_bank = {
        "source": bank["source"],
        "generatedAt": datetime.now().astimezone().isoformat(timespec="seconds"),
        "summary": {
            "examCount": len(unique_exams),
            "originalQuestionCount": bank["summary"]["questionCount"],
            "duplicateRemovedCount": len(remove_reasons),
            "uniqueQuestionCount": len(flat_questions),
            "retainedVariantPairCount": report["summary"][
                "sameStemDifferentContentPairs"
            ],
            "manualReviewCount": bank["summary"]["manualReviewCount"],
            "imageCount": bank["summary"]["imageCount"],
        },
        "deduplication": {
            "mode": "keep_original_and_create_unique_copy",
            "removedQuestions": [
                {
                    "id": identifier,
                    **metadata,
                }
                for identifier, metadata in remove_reasons.items()
            ],
            "groups": retained_groups,
            "retainedVariants": report["sameStemDifferentContentPairs"],
        },
        "exams": unique_exams,
    }

    output_json.write_text(
        json.dumps(unique_bank, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    with output_csv.open("w", encoding="utf-8-sig", newline="") as handle:
        fieldnames = [
            "global_number",
            "id",
            "quiz_id",
            "exam_title",
            "question_number",
            "type",
            "score",
            "stem",
            "stem_ocr",
            "option_a",
            "option_b",
            "option_c",
            "option_d",
            "option_e",
            "option_f",
            "answer",
            "explanation",
            "stem_image",
        ]
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        for question in flat_questions:
            options = question.get("options") or {}
            writer.writerow(
                {
                    "global_number": question["globalNumber"],
                    "id": question["id"],
                    "quiz_id": question["quizId"],
                    "exam_title": question["examTitle"],
                    "question_number": question["number"],
                    "type": question["type"],
                    "score": question["score"],
                    "stem": question["stem"],
                    "stem_ocr": question["stemOcr"],
                    "option_a": options.get("A", ""),
                    "option_b": options.get("B", ""),
                    "option_c": options.get("C", ""),
                    "option_d": options.get("D", ""),
                    "option_e": options.get("E", ""),
                    "option_f": options.get("F", ""),
                    "answer": question["answer"],
                    "explanation": question["explanation"],
                    "stem_image": question["stemImage"],
                }
            )

    print(
        json.dumps(
            {
                "exams": len(unique_exams),
                "originalQuestions": bank["summary"]["questionCount"],
                "removedDuplicates": len(remove_reasons),
                "uniqueQuestions": len(flat_questions),
                "json": str(output_json),
                "csv": str(output_csv),
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
