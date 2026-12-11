from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import unicodedata
from collections import defaultdict
from difflib import SequenceMatcher
from pathlib import Path


NEAR_THRESHOLD = 0.90
MIN_NEAR_TEXT_LENGTH = 20


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def normalize_text(text: str) -> str:
    text = unicodedata.normalize("NFKC", text or "").lower()
    return "".join(character for character in text if character.isalnum())


def text_similarity(left: str, right: str) -> float:
    sequence_score = SequenceMatcher(None, left, right, autojunk=False).ratio()
    left_pairs = {left[index : index + 2] for index in range(max(0, len(left) - 1))}
    right_pairs = {right[index : index + 2] for index in range(max(0, len(right) - 1))}
    union = left_pairs | right_pairs
    jaccard_score = len(left_pairs & right_pairs) / len(union) if union else 0.0
    return max(sequence_score, jaccard_score)


def union_groups(items: list[dict], key: str) -> list[list[dict]]:
    grouped: dict[str, list[dict]] = defaultdict(list)
    for item in items:
        if item[key]:
            grouped[item[key]].append(item)
    return [group for group in grouped.values() if len(group) > 1]


def group_summary(group: list[dict], reason: str) -> dict:
    return {
        "reason": reason,
        "count": len(group),
        "title": group[0].get("stemOcr") or group[0].get("stem") or "",
        "questions": [
            {
                "id": question["id"],
                "quizId": question["quizId"],
                "examTitle": question["examTitle"],
                "number": question["number"],
                "type": question["type"],
                "answer": question["answer"],
                "stemImage": question["stemImage"],
            }
            for question in group
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("bank_root", type=Path)
    parser.add_argument(
        "--output-json",
        type=Path,
        default=None,
    )
    parser.add_argument(
        "--output-csv",
        type=Path,
        default=None,
    )
    args = parser.parse_args()

    bank_root = args.bank_root.resolve()
    bank_path = bank_root / "question_bank.json"
    bank = json.loads(bank_path.read_text(encoding="utf-8-sig"))
    questions = [
        question
        for exam in bank["exams"]
        for question in exam["questions"]
    ]

    for question in questions:
        stem_path = bank_root / question["stemImage"]
        question["_stemHash"] = file_sha256(stem_path)
        question["_normalizedStem"] = normalize_text(
            question.get("stemOcr") or question.get("stem") or ""
        )

        option_hashes = []
        for option_path in (question.get("optionImages") or {}).values():
            full_path = bank_root / option_path
            if full_path.exists():
                option_hashes.append(file_sha256(full_path))
        question["_optionSignature"] = "|".join(sorted(option_hashes))
        question["_normalizedOptions"] = "|".join(
            f"{label}:{normalize_text(str(value))}"
            for label, value in sorted(
                (question.get("options") or {}).items()
            )
        )
        question["_fullSignature"] = "|".join(
            [
                question["_stemHash"],
                question["_optionSignature"],
                normalize_text(str(question.get("answer") or "")),
            ]
        )

    stem_hash_groups = union_groups(questions, "_stemHash")
    full_groups = union_groups(questions, "_fullSignature")
    exact_text_groups = union_groups(questions, "_normalizedStem")

    exact_pair_ids = set()
    for group in stem_hash_groups:
        identifiers = [question["id"] for question in group]
        for index, left_id in enumerate(identifiers):
            for right_id in identifiers[index + 1 :]:
                exact_pair_ids.add(tuple(sorted((left_id, right_id))))

    near_pairs = []
    for left_index, left in enumerate(questions):
        left_text = left["_normalizedStem"]
        if len(left_text) < MIN_NEAR_TEXT_LENGTH:
            continue
        for right in questions[left_index + 1 :]:
            right_text = right["_normalizedStem"]
            if len(right_text) < MIN_NEAR_TEXT_LENGTH:
                continue

            pair_id = tuple(sorted((left["id"], right["id"])))
            if pair_id in exact_pair_ids:
                continue
            if left_text == right_text:
                continue

            score = text_similarity(left_text, right_text)
            if score >= NEAR_THRESHOLD:
                near_pairs.append(
                    {
                        "left": left,
                        "right": right,
                        "similarity": round(score, 4),
                        "optionSimilarity": round(
                            text_similarity(
                                left["_normalizedOptions"],
                                right["_normalizedOptions"],
                            ),
                            4,
                        ),
                        "sameAnswer": (
                            normalize_text(str(left.get("answer") or ""))
                            == normalize_text(str(right.get("answer") or ""))
                        ),
                    }
                )

    near_pairs.sort(key=lambda pair: pair["similarity"], reverse=True)

    near_full_pairs = [
        pair
        for pair in near_pairs
        if pair["sameAnswer"] and pair["optionSimilarity"] >= 0.99
    ]
    near_review_pairs = [
        pair for pair in near_pairs if pair not in near_full_pairs
    ]

    full_pair_ids = set()
    for group in full_groups:
        identifiers = [question["id"] for question in group]
        for index, left_id in enumerate(identifiers):
            for right_id in identifiers[index + 1 :]:
                full_pair_ids.add(tuple(sorted((left_id, right_id))))

    same_stem_variant_pairs = []
    for group in stem_hash_groups:
        for index, left in enumerate(group):
            for right in group[index + 1 :]:
                pair_id = tuple(sorted((left["id"], right["id"])))
                if pair_id not in full_pair_ids:
                    same_stem_variant_pairs.append(
                        {
                            "left": left,
                            "right": right,
                            "answerLeft": left.get("answer") or "",
                            "answerRight": right.get("answer") or "",
                        }
                    )

    exact_full_duplicate_count = sum(
        len(group) - 1 for group in full_groups
    )
    duplicate_group_count = sum(len(group) - 1 for group in stem_hash_groups)
    likely_duplicate_pairs = list(full_pair_ids) + [
        tuple(sorted((pair["left"]["id"], pair["right"]["id"])))
        for pair in near_full_pairs
    ]
    likely_duplicate_pairs = sorted(set(likely_duplicate_pairs))

    parent = {question["id"]: question["id"] for question in questions}

    def find(identifier: str) -> str:
        while parent[identifier] != identifier:
            parent[identifier] = parent[parent[identifier]]
            identifier = parent[identifier]
        return identifier

    def union(left_id: str, right_id: str) -> None:
        left_root = find(left_id)
        right_root = find(right_id)
        if left_root != right_root:
            parent[right_root] = left_root

    for left_id, right_id in likely_duplicate_pairs:
        union(left_id, right_id)

    likely_duplicate_roots = {
        find(left_id)
        for left_id, _right_id in likely_duplicate_pairs
    }

    report = {
        "summary": {
            "questionCount": len(questions),
            "uniqueStemImageCount": len({question["_stemHash"] for question in questions}),
            "exactStemDuplicateGroups": len(stem_hash_groups),
            "redundantStemCopies": duplicate_group_count,
            "exactFullDuplicateGroups": len(full_groups),
            "redundantFullQuestionCopies": exact_full_duplicate_count,
            "exactTextDuplicateGroups": len(exact_text_groups),
            "nearDuplicatePairs": len(near_pairs),
            "confirmedNearFullDuplicatePairs": len(near_full_pairs),
            "likelyFullDuplicatePairs": len(likely_duplicate_pairs),
            "redundantLikelyFullDuplicateCopies": len(likely_duplicate_pairs),
            "estimatedUniqueQuestions": (
                len(questions) - len(likely_duplicate_pairs)
            ),
            "sameStemDifferentContentPairs": len(same_stem_variant_pairs),
            "nearTextPairsNeedingReview": len(near_review_pairs),
            "nearDuplicateThreshold": NEAR_THRESHOLD,
        },
        "exactStemGroups": [
            group_summary(group, "stem_image_sha256")
            for group in stem_hash_groups
        ],
        "exactFullGroups": [
            group_summary(group, "stem_options_and_answer")
            for group in full_groups
        ],
        "exactTextGroups": [
            group_summary(group, "normalized_ocr_text")
            for group in exact_text_groups
        ],
        "nearDuplicatePairs": [
            {
                "similarity": pair["similarity"],
                "optionSimilarity": pair["optionSimilarity"],
                "sameAnswer": pair["sameAnswer"],
                "classification": (
                    "near_full_duplicate"
                    if pair in near_full_pairs
                    else "near_text_needs_review"
                ),
                "left": group_summary([pair["left"]], "near_pair")["questions"][0],
                "leftText": pair["left"].get("stemOcr") or pair["left"].get("stem"),
                "right": group_summary([pair["right"]], "near_pair")["questions"][0],
                "rightText": pair["right"].get("stemOcr") or pair["right"].get("stem"),
            }
            for pair in near_pairs
        ],
        "sameStemDifferentContentPairs": [
            {
                "left": group_summary([pair["left"]], "variant")["questions"][0],
                "leftText": pair["left"].get("stemOcr") or pair["left"].get("stem"),
                "right": group_summary([pair["right"]], "variant")["questions"][0],
                "rightText": pair["right"].get("stemOcr") or pair["right"].get("stem"),
                "leftAnswer": pair["answerLeft"],
                "rightAnswer": pair["answerRight"],
            }
            for pair in same_stem_variant_pairs
        ],
        "deduplicationRecommendation": {
            "likelyFullDuplicatePairs": len(likely_duplicate_pairs),
            "estimatedUniqueQuestions": (
                len(questions) - len(likely_duplicate_pairs)
            ),
            "keepStrategy": "每组保留一份，优先保留2025年作业或图片更完整的版本。",
        },
    }

    output_json = args.output_json or bank_root / "duplicate_report.json"
    output_csv = args.output_csv or bank_root / "duplicate_report.csv"
    output_json.write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    with output_csv.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(
            handle,
            fieldnames=[
                "category",
                "left_id",
                "left_exam",
                "left_number",
                "left_text",
                "right_id",
                "right_exam",
                "right_number",
                "right_text",
                "similarity",
            ],
        )
        writer.writeheader()

        for group in stem_hash_groups:
            for index, left in enumerate(group):
                for right in group[index + 1 :]:
                    pair_id = tuple(sorted((left["id"], right["id"])))
                    writer.writerow(
                        {
                            "category": (
                                "exact_full_duplicate"
                                if pair_id in full_pair_ids
                                else "same_stem_different_content"
                            ),
                            "left_id": left["id"],
                            "left_exam": left["examTitle"],
                            "left_number": left["number"],
                            "left_text": left.get("stemOcr") or left.get("stem"),
                            "right_id": right["id"],
                            "right_exam": right["examTitle"],
                            "right_number": right["number"],
                            "right_text": right.get("stemOcr") or right.get("stem"),
                            "similarity": "1",
                        }
                    )

        for pair in near_full_pairs + near_review_pairs:
            writer.writerow(
                {
                    "category": (
                        "near_full_duplicate"
                        if pair in near_full_pairs
                        else "near_text_needs_review"
                    ),
                    "left_id": pair["left"]["id"],
                    "left_exam": pair["left"]["examTitle"],
                    "left_number": pair["left"]["number"],
                    "left_text": pair["left"].get("stemOcr") or pair["left"].get("stem"),
                    "right_id": pair["right"]["id"],
                    "right_exam": pair["right"]["examTitle"],
                    "right_number": pair["right"]["number"],
                    "right_text": pair["right"].get("stemOcr") or pair["right"].get("stem"),
                    "similarity": pair["similarity"],
                }
            )

    print(json.dumps(report["summary"], ensure_ascii=False, indent=2))
    print(f"JSON: {output_json}")
    print(f"CSV: {output_csv}")


if __name__ == "__main__":
    main()
