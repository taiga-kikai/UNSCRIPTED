
# 自動生成する画像も、ゲームと同じ対応表から日本語ファイル名を取得します。
$unscriptedImageNames=Get-Content -LiteralPath (Join-Path (Split-Path $PSScriptRoot -Parent) 'public/調整設定/画像ファイル名の対応.json') -Raw -Encoding utf8 | ConvertFrom-Json
function Convert-ImagePath([string]$ImagePath){
  # 保管原画は当時の名前を維持し、現役画像の入出力先だけを変換します。
  if($ImagePath.Contains('過去に使ってたデータ')){return $ImagePath}
  return [regex]::Replace($ImagePath,'[a-zA-Z0-9][a-zA-Z0-9-]*\.(?:png|svg)',{param($match) $entry=$unscriptedImageNames.PSObject.Properties[$match.Value]; if($null -ne $entry){$entry.Value}else{$match.Value}})
}
# 生成した原本の余白をそろえ、6列×5行・1枠128pxのゲーム用シートへ配置します。
Add-Type -AssemblyName System.Drawing
# このスクリプトの場所からプロジェクトを解決し、起動場所に左右されないようにします。
$projectRoot = Split-Path -Parent $PSScriptRoot
$source = [Drawing.Bitmap]::new((Convert-ImagePath (Join-Path $projectRoot '過去に使ってたデータ/イラスト/ui/stolen-skills-source-v1.png')))
$atlas = [Drawing.Bitmap]::new(768,640)
$drawing = [Drawing.Graphics]::FromImage($atlas)
# ドットの輪郭を保つため、ぼかさず一番近い画素を選びます。
$drawing.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$drawing.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::Half
try {
  # 原本の各行は上下余白があるため、初段70px・以後220pxを基準に切り出します。
  for($row=0;$row -lt 5;$row++) {
    for($column=0;$column -lt 6;$column++) {
      # 元画像の寸法が変わっても、今回の原本と同じ比率で位置を求めます。
      $destination = [Drawing.Rectangle]::new($column*128,$row*128,128,128)
      $sourceX = [int]($column*$source.Width/6)
      $sourceY = [int]((70+$row*220)*$source.Height/1254)
      $sourceWidth = [int]($source.Width/6)
      $sourceHeight = [int](220*$source.Height/1254)
      $drawing.DrawImage($source,$destination,$sourceX,$sourceY,$sourceWidth,$sourceHeight,[Drawing.GraphicsUnit]::Pixel)
    }
  }
  # ゲームが参照する別ファイルへ保存し、生成原本も残します。
  $atlas.Save((Convert-ImagePath (Join-Path $projectRoot 'public/素材/画面とスキルアイコン/奪取スキルのアイコン一覧.png')),[Drawing.Imaging.ImageFormat]::Png)
} finally {
  # 途中で失敗しても画像ファイルを開いたままにしません。
  $drawing.Dispose()
  $atlas.Dispose()
  $source.Dispose()
}
