from __future__ import annotations

import json
from pathlib import Path


def write_javascript_object(source: Path, target: Path, variable: str) -> None:
    data = json.loads(source.read_text(encoding="utf-8-sig"))
    serialized = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    target.write_text(
        f"window.{variable}={serialized};\n",
        encoding="utf-8",
    )


def main() -> None:
    root = Path(r"C:\Users\YBW03\Documents\ChatGPT\kao_shi\exports\yuketang")
    write_javascript_object(
        root / "question_bank.json",
        root / "question_bank.js",
        "__QUESTION_BANK__",
    )
    write_javascript_object(
        root / "unique_question_bank.json",
        root / "unique_question_bank.js",
        "__UNIQUE_QUESTION_BANK__",
    )
    print(root / "question_bank.js")
    print(root / "unique_question_bank.js")


if __name__ == "__main__":
    main()
