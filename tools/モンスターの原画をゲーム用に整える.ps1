# 画像生成の原画をゲーム用の64×64へ整えます。原画は変更しません。
param([Parameter(Mandatory=$true)][string]$Name,[Parameter(Mandatory=$true)][string]$Source,[int]$BodyHeight=56)
Add-Type -AssemblyName System.Drawing
# 原画をプロジェクト内にも残し、将来同じ素材から整形できるようにします。
$projectRoot=Split-Path $PSScriptRoot -Parent
$sourceDir=Join-Path $projectRoot '過去に使ってたデータ/イラスト/制作原本/monster-art'
New-Item -ItemType Directory -Force -Path $sourceDir | Out-Null
Copy-Item -LiteralPath $Source -Destination (Join-Path $sourceDir ($Name+'-source.png')) -Force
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
  $target=Join-Path $projectRoot ('public/assets/world/'+$Name+'.png');$canvas.Save($target,[System.Drawing.Imaging.ImageFormat]::Png);Write-Output ($Name+': 64x64 PNG')
 }finally{$canvas.Dispose()}
}finally{$image.Dispose()}
