param(
    [Parameter(Mandatory = $true)]
    [string]$InputDirectory,

    [Parameter(Mandatory = $true)]
    [string]$OutputFile,

    [double]$Scale = 3
)

$ErrorActionPreference = "Stop"
$OutputFile = [System.IO.Path]::GetFullPath($OutputFile)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing

$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Storage.FileAccessMode, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapTransform, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]

$asTaskMethod = [System.WindowsRuntimeSystemExtensions].GetMethods() |
    Where-Object {
        $_.Name -eq "AsTask" -and
        $_.GetParameters().Count -eq 1 -and
        $_.GetParameters()[0].ParameterType.Name -eq "IAsyncOperation``1"
    } |
    Select-Object -First 1

if ($null -eq $asTaskMethod) {
    throw "Unable to locate the Windows Runtime AsTask bridge."
}

function Wait-WinRtOperation {
    param(
        [Parameter(Mandatory = $true)]
        $Operation,

        [Parameter(Mandatory = $true)]
        [Type]$ResultType
    )

    $task = $asTaskMethod.MakeGenericMethod($ResultType).Invoke($null, @($Operation))
    $task.Wait()
    return $task.Result
}

$language = [Windows.Globalization.Language]::new("zh-Hans-CN")
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($language)

if ($null -eq $engine) {
    throw "Simplified Chinese OCR is not available on this computer."
}

$results = foreach ($file in Get-ChildItem -LiteralPath $InputDirectory -File -Filter "*.png" | Sort-Object Name) {
    $preparedPath = $null
    $sourceImage = $null
    $scaledImage = $null
    $graphics = $null
    $step = "start"
    try {
        $preparedDirectory = Join-Path (Split-Path -Parent $OutputFile) "_ocr_tmp"
        New-Item -ItemType Directory -Force -Path $preparedDirectory | Out-Null
        $preparedPath = Join-Path $preparedDirectory $file.Name

        $sourceImage = [System.Drawing.Image]::FromFile($file.FullName)
        $padding = 36
        $scaledImage = [System.Drawing.Bitmap]::new(
            [int][Math]::Ceiling($sourceImage.Width * $Scale) + ($padding * 2),
            [int][Math]::Ceiling($sourceImage.Height * $Scale) + ($padding * 2),
            [System.Drawing.Imaging.PixelFormat]::Format24bppRgb
        )
        $graphics = [System.Drawing.Graphics]::FromImage($scaledImage)
        $graphics.Clear([System.Drawing.Color]::White)
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.DrawImage(
            $sourceImage,
            $padding,
            $padding,
            [int][Math]::Ceiling($sourceImage.Width * $Scale),
            [int][Math]::Ceiling($sourceImage.Height * $Scale)
        )
        $graphics.Dispose()
        $graphics = $null
        $scaledImage.Save($preparedPath, [System.Drawing.Imaging.ImageFormat]::Png)
        $scaledImage.Dispose()
        $scaledImage = $null
        $sourceImage.Dispose()
        $sourceImage = $null

        $step = "open prepared image"
        $storageFile = Wait-WinRtOperation `
            ([Windows.Storage.StorageFile]::GetFileFromPathAsync($preparedPath)) `
            ([Windows.Storage.StorageFile])

        $stream = Wait-WinRtOperation `
            ($storageFile.OpenAsync([Windows.Storage.FileAccessMode]::Read)) `
            ([Windows.Storage.Streams.IRandomAccessStream])

        $decoder = Wait-WinRtOperation `
            ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) `
            ([Windows.Graphics.Imaging.BitmapDecoder])

        $transform = [Windows.Graphics.Imaging.BitmapTransform]::new()
        $transform.ScaledWidth = $decoder.PixelWidth
        $transform.ScaledHeight = $decoder.PixelHeight

        $step = "decode bitmap"
        $bitmap = Wait-WinRtOperation `
            ($decoder.GetSoftwareBitmapAsync(
                [Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8,
                [Windows.Graphics.Imaging.BitmapAlphaMode]::Premultiplied,
                $transform,
                [Windows.Graphics.Imaging.ExifOrientationMode]::IgnoreExifOrientation,
                [Windows.Graphics.Imaging.ColorManagementMode]::DoNotColorManage
            )) `
            ([Windows.Graphics.Imaging.SoftwareBitmap])

        $step = "recognize"
        $ocr = Wait-WinRtOperation `
            ($engine.RecognizeAsync($bitmap)) `
            ([Windows.Media.Ocr.OcrResult])

        [PSCustomObject]@{
            file = $file.Name
            width = $decoder.PixelWidth
            height = $decoder.PixelHeight
            text = (($ocr.Lines | ForEach-Object { $_.Text }) -join "`n").Trim()
            lines = @($ocr.Lines | ForEach-Object { $_.Text })
            error = $null
        }

        $bitmap.Dispose()
        $stream.Dispose()
    }
    catch {
        [PSCustomObject]@{
            file = $file.Name
            width = $null
            height = $null
            text = ""
            lines = @()
            error = $_.Exception.Message
            errorDetails = $_.Exception.ToString()
            step = $step
        }
    }
    finally {
        if ($graphics) {
            $graphics.Dispose()
        }
        if ($scaledImage) {
            $scaledImage.Dispose()
        }
        if ($sourceImage) {
            $sourceImage.Dispose()
        }
        if ($preparedPath -and (Test-Path -LiteralPath $preparedPath)) {
            Remove-Item -LiteralPath $preparedPath -Force
        }
    }
}

$parent = Split-Path -Parent $OutputFile
if ($parent) {
    New-Item -ItemType Directory -Force -Path $parent | Out-Null
}

$results | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $OutputFile -Encoding UTF8

$preparedDirectory = Join-Path (Split-Path -Parent $OutputFile) "_ocr_tmp"
if (Test-Path -LiteralPath $preparedDirectory) {
    Remove-Item -LiteralPath $preparedDirectory -Recurse -Force
}

[PSCustomObject]@{
    Files = @($results).Count
    Failures = @($results | Where-Object { $_.error }).Count
    Output = $OutputFile
} | Format-List
