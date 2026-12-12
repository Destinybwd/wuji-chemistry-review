param(
  [string]$Root = "C:\Users\YBW03\Documents\ChatGPT\kao_shi\exports\wulihuaxue"
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$markers = Get-Content -Raw (Join-Path $Root "markers.json") |
  ConvertFrom-Json
$sourceDir = Join-Path $Root "images"
$targetDir = Join-Path $Root "images_clean"
New-Item -ItemType Directory -Path $targetDir -Force | Out-Null

function Get-StyleValue {
  param(
    [string]$Style,
    [string]$Name
  )

  $match = [regex]::Match(
    $Style,
    [regex]::Escape($Name) + ":\s*([0-9.]+)%"
  )
  if (-not $match.Success) {
    throw "Missing $Name in style: $Style"
  }
  [double]$match.Groups[1].Value / 100
}

$font = New-Object System.Drawing.Font(
  "Microsoft YaHei",
  19,
  [System.Drawing.FontStyle]::Regular,
  [System.Drawing.GraphicsUnit]::Pixel
)
$labelBrush = New-Object System.Drawing.SolidBrush(
  [System.Drawing.Color]::FromArgb(48, 48, 48)
)
$ringPen = New-Object System.Drawing.Pen(
  [System.Drawing.Color]::FromArgb(145, 145, 145),
  1.5
)
$whiteBrush = [System.Drawing.Brushes]::White
$format = New-Object System.Drawing.StringFormat
$format.Alignment = [System.Drawing.StringAlignment]::Center
$format.LineAlignment = [System.Drawing.StringAlignment]::Center

foreach ($page in $markers) {
  $name = "page-{0:D3}.png" -f [int]$page.page
  $sourcePath = Join-Path $sourceDir $name
  $targetPath = Join-Path $targetDir ($name -replace "\.png$", ".jpg")
  $source = [System.Drawing.Image]::FromFile($sourcePath)
  try {
    $bitmap = New-Object System.Drawing.Bitmap(
      $source.Width,
      $source.Height
    )
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    try {
      $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
      $graphics.DrawImage($source, 0, 0, $source.Width, $source.Height)

      foreach ($bullet in $page.bullets) {
        $x = (Get-StyleValue $bullet.style "left") * $page.coursewareWidth
        $y = (Get-StyleValue $bullet.style "top") * $page.coursewareHeight
        $w = (Get-StyleValue $bullet.style "width") * $page.coursewareWidth
        $h = (Get-StyleValue $bullet.style "height") * $page.coursewareHeight

        $graphics.FillRectangle(
          $whiteBrush,
          [single]($x - 11),
          [single]($y - 11),
          [single]($w + 22),
          [single]($h + 22)
        )
        $graphics.DrawEllipse(
          $ringPen,
          [single]($x + 1),
          [single]($y + 1),
          [single]($w - 2),
          [single]($h - 2)
        )
        $graphics.DrawString(
          [string]$bullet.label,
          $font,
          $labelBrush,
          [System.Drawing.RectangleF]::new(
            [single]$x,
            [single]$y,
            [single]$w,
            [single]$h
          ),
          $format
        )
      }

      if ($page.submitStyle) {
        $sx = (Get-StyleValue $page.submitStyle "left") *
          $page.coursewareWidth
        $sy = (Get-StyleValue $page.submitStyle "top") *
          $page.coursewareHeight
        $sw = (Get-StyleValue $page.submitStyle "width") *
          $page.coursewareWidth
        $sh = (Get-StyleValue $page.submitStyle "height") *
          $page.coursewareHeight
        $graphics.FillRectangle(
          $whiteBrush,
          [single]($sx - 20),
          [single]($sy - 20),
          [single]($sw + 40),
          [single]($sh + 40)
        )
      }

      $jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
        Where-Object MimeType -eq "image/jpeg" |
        Select-Object -First 1
      $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
      $encoderParams.Param[0] =
        New-Object System.Drawing.Imaging.EncoderParameter(
          [System.Drawing.Imaging.Encoder]::Quality,
          [long]92
        )
      $bitmap.Save($targetPath, $jpegCodec, $encoderParams)
      $encoderParams.Dispose()
    }
    finally {
      $graphics.Dispose()
      $bitmap.Dispose()
    }
  }
  finally {
    $source.Dispose()
  }
}

$font.Dispose()
$labelBrush.Dispose()
$ringPen.Dispose()
$format.Dispose()

Write-Output ([pscustomobject]@{
  PageCount = (Get-ChildItem $targetDir -Filter "page-*.jpg").Count
  Output = $targetDir
})
