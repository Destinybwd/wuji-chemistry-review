param(
    [Parameter(Mandatory = $true)]
    [string]$BankRoot,

    [Parameter(Mandatory = $true)]
    [string]$RegistryFile
)

$ErrorActionPreference = "Stop"

function Normalize-Text {
    param([AllowNull()][string]$Text)

    if ([string]::IsNullOrWhiteSpace($Text)) {
        return ""
    }

    $value = $Text -replace "\r?\n", " "
    $value = $value -replace "\s+", " "
    $value = $value.Trim()

    $cjk = "\p{IsCJKUnifiedIdeographs}"
    $value = [regex]::Replace($value, "(?<=$cjk)\s+(?=$cjk)", "")
    $value = $value -replace "\s+([，。；：、！？）])", '$1'
    $value = $value -replace "([（])\s+", '$1'

    return $value.Trim()
}

$registry = Get-Content -LiteralPath $RegistryFile -Raw -Encoding UTF8 | ConvertFrom-Json
$allExams = @()
$allRows = @()

foreach ($exam in $registry.exams) {
    $examDirectory = Join-Path $BankRoot $exam.quizId
    $rawPath = Join-Path $examDirectory "raw_structure.json"
    $ocrPath = Join-Path $examDirectory "ocr_results.json"
    $manifestPath = Join-Path $examDirectory "image_manifest.json"
    $manualPath = Join-Path $examDirectory "questions.json"

    if (-not (Test-Path -LiteralPath $rawPath)) {
        throw "Missing raw structure: $rawPath"
    }
    if (-not (Test-Path -LiteralPath $ocrPath)) {
        throw "Missing OCR results: $ocrPath"
    }
    if (-not (Test-Path -LiteralPath $manifestPath)) {
        throw "Missing image manifest: $manifestPath"
    }

    $rawQuestions = @(Get-Content -LiteralPath $rawPath -Raw -Encoding UTF8 | ConvertFrom-Json)
    if ($rawQuestions.Count -ne $exam.questionCount) {
        throw "Question count mismatch for $($exam.quizId): $($rawQuestions.Count) != $($exam.questionCount)"
    }

    $ocrResults = @(Get-Content -LiteralPath $ocrPath -Raw -Encoding UTF8 | ConvertFrom-Json)
    $ocrMap = @{}
    foreach ($entry in $ocrResults) {
        $ocrMap[$entry.file] = Normalize-Text $entry.text
    }

    $manifest = @(Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json)
    $manualMap = @{}
    if (Test-Path -LiteralPath $manualPath) {
        $manual = Get-Content -LiteralPath $manualPath -Raw -Encoding UTF8 | ConvertFrom-Json
        foreach ($item in $manual.questions) {
            $manualMap[[int]$item.number] = $item
        }
    }

    $questions = @()
    foreach ($raw in $rawQuestions) {
        $number = [int]$raw.index
        $padded = $number.ToString("00")
        $typeMatch = [regex]::Match(
            $raw.typeText,
            "^(?<type>\S+)\s+第(?<number>\d+)题\s+(?<score>[\d.]+)分$"
        )

        $questionType = if ($typeMatch.Success) { $typeMatch.Groups["type"].Value } else { "未识别" }
        $score = if ($typeMatch.Success) { [double]$typeMatch.Groups["score"].Value } else { 0 }
        $stemFile = "q${padded}_stem.png"
        $stemOcr = Normalize-Text $ocrMap[$stemFile]

        $options = [ordered]@{}
        $optionImages = [ordered]@{}
        $optionOcr = [ordered]@{}
        for ($i = 0; $i -lt @($raw.optionLabels).Count; $i++) {
            $label = [string]$raw.optionLabels[$i]
            $optionFile = "q${padded}_option_${label}.png"
            $options[$label] = Normalize-Text $ocrMap[$optionFile]
            $optionOcr[$label] = $options[$label]
            $optionImages[$label] = "$($exam.quizId)/images/$optionFile"
        }

        $answer = ""
        $explanation = ""
        $answerText = Normalize-Text $raw.answerText

        if ($questionType -eq "主观题") {
            $answer = $answerText
            $answer = $answer -replace "^\s*[，,]*\s*答案解析\s*展开\s*", ""
            $answer = $answer -replace "\s*本题未批阅\s*$", ""
            $answer = Normalize-Text $answer
        }
        else {
            $answerMatch = [regex]::Match(
                $answerText,
                "(?s)正确答案[:：]\s*(.*?)(?=\s*(?:本题得分|答案解析|本题未批阅|$))"
            )
            if ($answerMatch.Success) {
                $answer = Normalize-Text $answerMatch.Groups[1].Value
            }

            $explanationMatch = [regex]::Match(
                $answerText,
                "(?s)答案解析[:：]?\s*(.*?)(?:\s*本题未批阅\s*)?$"
            )
            if ($explanationMatch.Success) {
                $explanation = Normalize-Text $explanationMatch.Groups[1].Value
            }
        }

        $answerImages = @(
            $manifest |
                Where-Object { [int]$_.q -eq $number -and $_.role -eq "answer" } |
                ForEach-Object { "$($exam.quizId)/$($_.path)" }
        )

        $stem = $stemOcr
        if ($manualMap.ContainsKey($number)) {
            $curated = $manualMap[$number]
            $stem = [string]$curated.stem
            $options = [ordered]@{}
            foreach ($property in $curated.options.PSObject.Properties) {
                $options[$property.Name] = [string]$property.Value
            }
            $answer = [string]$curated.answer
            $explanation = [string]$curated.explanation
        }

        $question = [PSCustomObject]@{
            id = "$($exam.quizId)-$padded"
            quizId = $exam.quizId
            examTitle = $exam.title
            number = $number
            type = $questionType
            score = $score
            stem = $stem
            stemOcr = $stemOcr
            textQuality = if ($manualMap.ContainsKey($number)) { "manual_review" } else { "ocr_unreviewed" }
            options = [PSCustomObject]$options
            optionOcr = [PSCustomObject]$optionOcr
            answer = $answer
            explanation = $explanation
            stemImage = "$($exam.quizId)/images/$stemFile"
            optionImages = [PSCustomObject]$optionImages
            answerImages = $answerImages
        }

        $questions += $question
        $allRows += [PSCustomObject]@{
            quiz_id = $exam.quizId
            exam_title = $exam.title
            number = $number
            type = $questionType
            score = $score
            stem = $stem
            stem_ocr = $stemOcr
            option_a = $options["A"]
            option_b = $options["B"]
            option_c = $options["C"]
            option_d = $options["D"]
            option_e = $options["E"]
            option_f = $options["F"]
            answer = $answer
            explanation = $explanation
            stem_image = "$($exam.quizId)/images/$stemFile"
            text_quality = if ($manualMap.ContainsKey($number)) { "manual_review" } else { "ocr_unreviewed" }
        }
    }

    $allExams += [PSCustomObject]@{
        quizId = $exam.quizId
        title = $exam.title
        questionCount = $exam.questionCount
        score = $exam.score
        publishedAt = $exam.publishedAt
        summaryUrl = "https://www.yuketang.cn/v2/web/quizSummary/10042405/$($exam.quizId)"
        questions = $questions
    }
}

$bank = [PSCustomObject]@{
    source = $registry.source
    generatedAt = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK")
    summary = [PSCustomObject]@{
        examCount = $allExams.Count
        questionCount = $allRows.Count
        imageCount = @(
            Get-ChildItem -LiteralPath $BankRoot -Directory |
                Where-Object { Test-Path (Join-Path $_.FullName "images") } |
                ForEach-Object { Get-ChildItem -LiteralPath (Join-Path $_.FullName "images") -File -Filter "*.png" }
        ).Count
        manualReviewCount = @($allRows | Where-Object { $_.text_quality -eq "manual_review" }).Count
        ocrUnreviewedCount = @($allRows | Where-Object { $_.text_quality -eq "ocr_unreviewed" }).Count
    }
    exams = $allExams
}

$jsonPath = Join-Path $BankRoot "question_bank.json"
$csvPath = Join-Path $BankRoot "question_bank.csv"

$bank | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $jsonPath -Encoding UTF8
$allRows | Export-Csv -LiteralPath $csvPath -NoTypeInformation -Encoding UTF8

[PSCustomObject]@{
    Exams = $bank.summary.examCount
    Questions = $bank.summary.questionCount
    Images = $bank.summary.imageCount
    ManualReview = $bank.summary.manualReviewCount
    OcrUnreviewed = $bank.summary.ocrUnreviewedCount
    Json = [System.IO.Path]::GetFullPath($jsonPath)
    Csv = [System.IO.Path]::GetFullPath($csvPath)
} | Format-List
