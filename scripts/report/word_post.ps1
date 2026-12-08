param(
  [string]$Docx = (Join-Path $PSScriptRoot "..\..\docs\bao-cao-do-an-tot-nghiep.docx"),
  [string]$Pdf = (Join-Path $PSScriptRoot "..\..\docs\bao-cao-do-an-tot-nghiep.pdf")
)
# Cập nhật mục lục / danh mục hình, bảng bằng Word rồi xuất PDF. Word phải đóng file trước khi chạy.
$Docx = (Resolve-Path $Docx).Path
$Pdf = [System.IO.Path]::GetFullPath($Pdf)
$ErrorActionPreference = "Stop"
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open($Docx, $false, $false)
  $doc.Repaginate()
  foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
  $doc.Repaginate()
  foreach ($toc in $doc.TablesOfContents) { $toc.UpdatePageNumbers() }
  foreach ($toc in $doc.TablesOfContents) { $toc.Range.Font.Name = "Times New Roman" }
  # Mẫu PL03_B: dòng TÓM TẮT trong mục lục không ghi số trang (chưa chạy thử trên Word)
  $tomtat = "T" + [char]0x00D3 + "M T" + [char]0x1EAE + "T"
  if ($doc.TablesOfContents.Count -gt 0) {
    foreach ($p in $doc.TablesOfContents.Item(1).Range.Paragraphs) {
      $t = $p.Range.Text
      if ($t.StartsWith($tomtat)) {
        $i = $t.LastIndexOf([char]9)
        if ($i -ge 0) { $r = $p.Range.Duplicate; $r.SetRange($p.Range.Start + $i, $p.Range.End - 1); $r.Delete() | Out-Null }
      }
    }
  }
  $doc.Fields.Update() | Out-Null
  $doc.Save()
  $doc.ExportAsFixedFormat($Pdf, 17)
  "pages: " + $doc.ComputeStatistics(2)
  "tables: " + $doc.Tables.Count + ", tocs: " + $doc.TablesOfContents.Count + ", images: " + $doc.InlineShapes.Count
  $doc.Close()
} finally {
  $word.Quit()
  [System.Runtime.Interopservices.Marshal]::ReleaseComObject($word) | Out-Null
}
