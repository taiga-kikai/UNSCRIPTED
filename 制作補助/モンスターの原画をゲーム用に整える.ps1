# 画像生成の原画をゲーム用の64×64へ整えます。原画は変更しません。
param([Parameter(Mandatory=$true)][string]$Name,[Parameter(Mandatory=$true)][string]$Source,[int]$BodyHeight=56)
# 自動生成する画像も、ゲームと同じ対応表から日本語ファイル名を取得します。
$unscriptedImageNames=Get-Content -LiteralPath (Join-Path (Split-Path $PSScriptRoot -Parent) 'public/調整設定/画像ファイル名の対応.json') -Raw -Encoding utf8 | ConvertFrom-Json
function Convert-ImagePath([string]$ImagePath){
  # 保管原画は当時の名前を維持し、現役画像の入出力先だけを変換します。
  if($ImagePath.Contains('過去に使ってたデータ')){return $ImagePath}
  return [regex]::Replace($ImagePath,'[a-zA-Z0-9][a-zA-Z0-9-]*\.(?:png|svg)',{param($match) $entry=$unscriptedImageNames.PSObject.Properties[$match.Value]; if($null -ne $entry){$entry.Value}else{$match.Value}})
}

Add-Type -AssemblyName System.Drawing
# 原画をプロジェクト内にも残し、将来同じ素材から整形できるようにします。
$projectRoot=Split-Path $PSScriptRoot -Parent
$sourceDir=Convert-ImagePath (Join-Path $projectRoot '過去に使ってたデータ/イラスト/制作原本/monster-art')
New-Item -ItemType Directory -Force -Path $sourceDir | Out-Null
Copy-Item -LiteralPath $Source -Destination (Convert-ImagePath (Join-Path $sourceDir ($Name+'-source.png'))) -Force
$image=[System.Drawing.Bitmap]::new($Source)
try {
 # 透明な余白を調べ、キャラ本体を縦横比を維持して収めます。
 $left=$image.Width; $top=$image.Height; $right=0; $bottom=0
 for($y=0;$y -lt $image.Height;$y++){for($x=0;$x -lt $image.Width;$x++){if($image.GetPixel($x,$y).A -gt 24){$left=[Math]::Min($left,$x);$top=[Math]::Min($top,$y);$right=[Math]::Max($right,$x);$bottom=[Math]::Max($bottom,$y)}}}
 if($left -gt $right){throw '透明画像にキャラクターがありません'}
 $width=$right-$left+1; $height=$bottom-$top+1; $scale=[Math]::Min(60.0/$width,$BodyHeight/[double]$height)
 $drawWidth=[Math]::Max(1,[int][Math]::Round($width*$scale));$drawHeight=[Math]::Max(1,[int][Math]::Round($height*$scale))
 $canvas=[System.Drawing.Bitmap]::new(64,64,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
 try{
  # 最近傍補間で四角いピクセルを保ち、足元を下端から2pxへそろえます。
  $g=[System.Drawing.Graphics]::FromImage($canvas)
  try{$g.Clear([System.Drawing.Color]::Transparent);$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half;$g.CompositingMode=[System.Drawing.Drawing2D.CompositingMode]::SourceCopy;$g.DrawImage($image,[System.Drawing.Rectangle]::new([int]((64-$drawWidth)/2),62-$drawHeight,$drawWidth,$drawHeight),$left,$top,$width,$height,[System.Drawing.GraphicsUnit]::Pixel)}finally{$g.Dispose()}
  $target=Convert-ImagePath (Join-Path $projectRoot ('public/素材/地形とモンスター/'+$Name+'.png'));$canvas.Save($target,[System.Drawing.Imaging.ImageFormat]::Png);Write-Output ($Name+': 64x64 PNG')
 }finally{$canvas.Dispose()}
}finally{$image.Dispose()}
