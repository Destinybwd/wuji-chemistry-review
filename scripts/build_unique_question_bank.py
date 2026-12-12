from __future__ import annotations

import csv
import json
from datetime import datetime
from pathlib import Path


PREVIOUSLY_REMOVED_PAIRS = [
    ("3180026-15", "4000424-09", "exact_full_duplicate"),
    ("3180026-16", "4000424-10", "exact_full_duplicate"),
    ("3180026-17", "4000424-11", "exact_full_duplicate"),
    ("3180026-18", "4000424-12", "exact_full_duplicate"),
    ("3180025-10", "4000418-05", "exact_full_duplicate"),
    ("3180025-19", "4000418-08", "exact_full_duplicate"),
    ("3180024-14", "4000417-03", "exact_full_duplicate"),
    ("3180024-15", "4000417-04", "exact_full_duplicate"),
    ("3180023-01", "4000415-01", "exact_full_duplicate"),
    ("3180023-02", "4000415-02", "exact_full_duplicate"),
    ("3180024-17", "4000417-05", "near_full_duplicate"),
    ("3180026-20", "4000424-13", "near_full_duplicate"),
    ("3180024-18", "4000417-06", "near_full_duplicate"),
    ("3180026-22", "4000424-15", "near_full_duplicate"),
    ("3180025-25", "4000418-12", "near_full_duplicate"),
    ("3180023-08", "4000415-08", "near_full_duplicate"),
]

SECOND_AUDIT_REMOVED_PAIRS = [
    ("3180026-04", "4000424-01", "same_stem_options_and_answer"),
    ("3180026-05", "4000424-02", "same_stem_options_and_answer"),
    ("3180026-06", "4000424-03", "same_stem_options_and_answer"),
    ("3180026-07", "4000424-04", "same_stem_options_and_answer"),
    ("3180026-08", "4000424-05", "same_stem_options_and_answer"),
    ("3180026-09", "4000424-06", "same_stem_options_and_answer"),
    ("3180026-12", "4000424-07", "same_stem_options_and_answer"),
    ("3180026-14", "4000424-08", "same_stem_options_and_answer"),
    ("3180026-21", "4000424-14", "same_stem_options_and_answer"),
    ("3180025-02", "4000418-01", "same_stem_options_and_answer"),
    ("3180025-03", "4000418-02", "same_stem_options_and_answer"),
    ("3180025-05", "4000418-03", "same_stem_options_and_answer"),
    ("3180025-08", "4000418-04", "same_stem_options_and_answer"),
    ("3180025-16", "4000418-07", "same_stem_options_and_answer"),
    ("3180024-12", "4000417-01", "same_stem_options_and_answer"),
    ("3180024-13", "4000417-02", "same_stem_options_and_answer"),
    ("3180023-03", "4000415-03", "same_stem_options_and_answer"),
    ("3180023-04", "4000415-04", "same_stem_options_and_answer"),
    ("3180023-05", "4000415-05", "same_stem_options_and_answer"),
    ("3180023-06", "4000415-06", "same_stem_options_and_answer"),
    ("3180023-07", "4000415-07", "same_stem_options_and_answer"),
    ("3180027-06", "4000425-02", "same_question_with_ocr_variation"),
    ("3180027-14", "4000425-08", "same_question_with_ocr_variation"),
    ("3180027-08", "4000425-04", "same_question_with_ocr_variation"),
    ("3180027-09", "4000425-05", "same_question_with_ocr_variation"),
    ("3180027-10", "4000425-06", "same_question_with_ocr_variation"),
    ("3180025-22", "4000418-09", "same_question_with_answer_detail_variation"),
    ("3180025-23", "4000418-10", "same_question_with_answer_detail_variation"),
]

ANSWER_FALLBACKS = {
    "4000418-10": "3180025-23",
}

RETAINED_VARIANTS = [
    {
        "leftId": "4000425-02",
        "rightId": "4000425-08",
        "reason": "same_stem_different_options_and_answers",
    },
    {
        "leftId": "4000418-06",
        "rightId": "3180025-15",
        "reason": "different_silver_precipitate_option",
    },
]


def main() -> None:
    root = Path(r"C:\Users\YBW03\Documents\ChatGPT\kao_shi\exports\yuketang")
    bank_path = root / "question_bank.json"
    output_json = root / "unique_question_bank.json"
    output_csv = root / "unique_question_bank.csv"

    bank = json.loads(bank_path.read_text(encoding="utf-8-sig"))
    questions_by_id = {
        question["id"]: question
        for exam in bank["exams"]
        for question in exam["questions"]
    }
    remove_reasons: dict[str, dict] = {}
    retained_groups: list[dict] = []

    for dropped_id, kept_id, reason in (
        PREVIOUSLY_REMOVED_PAIRS + SECOND_AUDIT_REMOVED_PAIRS
    ):
        if dropped_id not in questions_by_id or kept_id not in questions_by_id:
            raise RuntimeError(f"Unknown duplicate pair: {kept_id} / {dropped_id}")
        if dropped_id in remove_reasons:
            raise RuntimeError(f"Duplicate listed more than once: {dropped_id}")
        remove_reasons[dropped_id] = {
            "keptId": kept_id,
            "reason": reason,
        }
        retained_groups.append(
            {
                "reason": reason,
                "keptId": kept_id,
                "droppedIds": [dropped_id],
                "title": questions_by_id[kept_id].get("stem")
                or questions_by_id[kept_id].get("stemOcr")
                or "",
            }
        )

    if len(remove_reasons) != 44:
        raise RuntimeError(
            f"Expected 44 duplicate copies to remove, got {len(remove_reasons)}"
        )

    unique_exams = []
    flat_questions = []
    global_number = 0

    for exam in bank["exams"]:
        kept_questions = []
        for question in exam["questions"]:
            if question["id"] in remove_reasons:
                continue
            fallback_id = ANSWER_FALLBACKS.get(question["id"])
            fallback = questions_by_id.get(fallback_id) if fallback_id else None
            answer = question.get("answer") or ""
            if (
                fallback
                and answer.strip() in {"", "见答案图片", "平台未提供答案"}
                and fallback.get("answer")
            ):
                answer = fallback["answer"]
            answer_images = list(
                dict.fromkeys(
                    [
                        *(question.get("answerImages") or []),
                        *((fallback or {}).get("answerImages") or []),
                    ]
                )
            )
            global_number += 1
            enriched = {
                **question,
                "answer": answer,
                "answerImages": answer_images,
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
            "practiceQuestionCount": sum(
                question["type"] in {"单选题", "多选题", "填空题"}
                for question in flat_questions
            ),
            "retainedVariantPairCount": len(RETAINED_VARIANTS),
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
            "retainedVariants": RETAINED_VARIANTS,
            "audit": {
                "previousRemovedCount": len(PREVIOUSLY_REMOVED_PAIRS),
                "secondAuditRemovedCount": len(SECOND_AUDIT_REMOVED_PAIRS),
            },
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
