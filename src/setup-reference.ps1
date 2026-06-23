# Tạo reference.docx chuẩn theo Điều 8 - QUY ĐỊNH SOẠN THẢO WORD
# Chạy 1 lần: powershell -ExecutionPolicy Bypass -File src\setup-reference.ps1

$outPath = Resolve-Path "." | Join-Path -ChildPath "src\styles\reference.docx"

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0   # tắt mọi dialog
$doc = $word.Documents.Add()

# ── Hàm tiện ích ──────────────────────────────────────────
function Set-ParaFormat($style, $beforePt, $afterPt, $bold=$false, $italic=$false, $sizePt=11, $pageBreak=$false) {
    $style.Font.Name         = "Calibri"
    $style.Font.Size         = $sizePt
    $style.Font.Bold         = if ($bold)   { -1 } else { 0 }
    $style.Font.Italic       = if ($italic) { -1 } else { 0 }
    $style.ParagraphFormat.SpaceBefore       = $beforePt
    $style.ParagraphFormat.SpaceAfter        = $afterPt
    $style.ParagraphFormat.LineSpacingRule   = 0        # wdLineSpaceSingle
    $style.ParagraphFormat.SpaceBeforeAuto   = $false
    $style.ParagraphFormat.SpaceAfterAuto    = $false
    if ($pageBreak) {
        $style.ParagraphFormat.PageBreakBefore = $true
    }
}

# ── Điều 8 – Định dạng tham khảo ─────────────────────────
# STT 6 – Nội dung văn bản (Normal / Body Text): 11pt, Before=6, After=0
Set-ParaFormat $doc.Styles("Normal")     -beforePt 6  -afterPt 0 -sizePt 11

# STT 3 – Chương (Heading 1): 18pt Bold, Before=0, After=0, New Page
Set-ParaFormat $doc.Styles("Heading 1") -beforePt 0  -afterPt 0 -bold $true -sizePt 18 -pageBreak $true

# STT 4 – Khoản (Heading 2): 16pt Bold, Before=12, After=0
Set-ParaFormat $doc.Styles("Heading 2") -beforePt 12 -afterPt 0 -bold $true -sizePt 16

# STT 5 – Điều (Heading 3): 11pt Bold Italic, Before=12, After=0
Set-ParaFormat $doc.Styles("Heading 3") -beforePt 12 -afterPt 0 -bold $true -italic $true -sizePt 11

# STT 2 – Tiêu đề con (Heading 4): 14pt Bold, Before=0, After=0
Set-ParaFormat $doc.Styles("Heading 4") -beforePt 0  -afterPt 0 -bold $true -sizePt 14

# STT 9/10 – Bảng: Before=3, After=3, 11pt
try {
    Set-ParaFormat $doc.Styles("Table Grid")   -beforePt 3 -afterPt 3 -sizePt 11
} catch {}

# ── Lưu ra reference.docx ─────────────────────────────────
if (Test-Path $outPath) { Remove-Item $outPath }
$doc.SaveAs2($outPath, 16)   # 16 = wdFormatDocx
$doc.Close($false)
$word.Quit()

[System.Runtime.Interopservices.Marshal]::ReleaseComObject($word) | Out-Null
Write-Host "Done: $outPath"
