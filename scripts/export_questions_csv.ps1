param(
    [Parameter(Mandatory = $true)]
    [string]$InputFile,

    [Parameter(Mandatory = $true)]
    [string]$OutputFile
)

$ErrorActionPreference = "Stop"

$data = Get-Content -LiteralPath $InputFile -Raw -Encoding UTF8 | ConvertFrom-Json
$sourceTitle = if ($data.source.title) {
    $data.source.title
} elseif ($data.source.course) {
    $data.source.course
} else {
    "无机化学题库"
}
$questions = if ($data.questions) {
    @($data.questions)
} else {
    @($data.exams | ForEach-Object { $_.questions })
}

$rows = foreach ($question in $questions) {
    [PSCustomObject]@{
        id = $question.id
        number = $question.number
        type = $question.type
        score = $question.score
        stem = $question.stem
        option_a = $question.options.A
        option_b = $question.options.B
        option_c = $question.options.C
        option_d = $question.options.D
        answer = $question.answer
        explanation = $question.explanation
        stem_image = $question.stemImage
        source_title = $sourceTitle
    }
}

$rows | Export-Csv -LiteralPath $OutputFile -NoTypeInformation -Encoding UTF8

[PSCustomObject]@{
    Questions = @($rows).Count
    Output = [System.IO.Path]::GetFullPath($OutputFile)
} | Format-List
