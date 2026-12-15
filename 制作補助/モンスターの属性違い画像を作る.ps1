
# 自動生成する画像も、ゲームと同じ対応表から日本語ファイル名を取得します。
$unscriptedImageNames=Get-Content -LiteralPath (Join-Path (Split-Path $PSScriptRoot -Parent) 'public/調整設定/画像ファイル名の対応.json') -Raw -Encoding utf8 | ConvertFrom-Json
function Convert-ImagePath([string]$ImagePath){
  # 保管原画は当時の名前を維持し、現役画像の入出力先だけを変換します。
  if($ImagePath.Contains('過去に使ってたデータ')){return $ImagePath}
  return [regex]::Replace($ImagePath,'[a-zA-Z0-9][a-zA-Z0-9-]*\.(?:png|svg)',{param($match) $entry=$unscriptedImageNames.PSObject.Properties[$match.Value]; if($null -ne $entry){$entry.Value}else{$match.Value}})
}
# 既存の属性色とコマ構成を、新しい原画へ引き継ぎます。
Add-Type -AssemblyName System.Drawing
$root=Split-Path $PSScriptRoot -Parent
$world=Convert-ImagePath (Join-Path $root 'public/素材/地形とモンスター')
function Save-ColorVariant([string]$Base,[string]$Name,[int[]]$Palette,[bool]$Slime) {
 $src=[System.Drawing.Bitmap]::new((Convert-ImagePath (Join-Path $world ($Base+'.png'))));$dst=[System.Drawing.Bitmap]::new(64,64)
 try{for($y=0;$y -lt 64;$y++){for($x=0;$x -lt 64;$x++){$c=$src.GetPixel($x,$y);if($c.A -eq 0){continue};$light=($c.R+$c.G+$c.B)/3.0;$mask=if($Slime){$c.G -gt $c.R*1.15 -and $c.B -gt $c.R*1.1}else{$light -gt 85 -and $light -lt 246 -and [Math]::Abs([int]$c.R-$c.B) -lt 80};if($mask){$scale=.4+$light/255.0*.9;$rgb=@($Palette | ForEach-Object {[int][Math]::Min(255,[Math]::Round($_*$scale))});$c=[System.Drawing.Color]::FromArgb($c.A,$rgb[0],$rgb[1],$rgb[2])};$dst.SetPixel($x,$y,$c)}};$dst.Save((Convert-ImagePath (Join-Path $world ($Name+'.png'))),[System.Drawing.Imaging.ImageFormat]::Png)}finally{$src.Dispose();$dst.Dispose()}
}
# 色違いは顔・形・透明度を共通にし、属性色だけを揃えます。
Save-ColorVariant 'slime-v3' 'slime-poison-v3' @(137,62,183) $true
Save-ColorVariant 'slime-v3' 'slime-fire-v3' @(160,31,40) $true
Save-ColorVariant 'slime-v3' 'slime-heal-v3' @(224,91,157) $true
Save-ColorVariant 'skeleton-v3' 'skeleton-poison-v3' @(137,62,183) $false
Save-ColorVariant 'skeleton-v3' 'skeleton-fire-v3' @(160,31,40) $false
# 足を動かす歩行コマは未作成。既存4コマの読込形式には同じ静止画を並べて合わせます。
foreach($name in @('slime-v3','slime-poison-v3','slime-fire-v3','slime-heal-v3','dragon-v2','golem-v2')){$src=[System.Drawing.Bitmap]::new((Convert-ImagePath (Join-Path $world ($name+'.png'))));$sheet=[System.Drawing.Bitmap]::new(256,64);$g=[System.Drawing.Graphics]::FromImage($sheet);try{$g.Clear([System.Drawing.Color]::Transparent);for($i=0;$i -lt 4;$i++){$g.DrawImageUnscaled($src,$i*64,0)};$sheet.Save((Convert-ImagePath (Join-Path $world ($name+'-frames.png'))),[System.Drawing.Imaging.ImageFormat]::Png)}finally{$g.Dispose();$sheet.Dispose();$src.Dispose()}}
# 全9種を一覧化し、実際のゲーム用サイズの整数倍で見た目を確認します。
$names=@('goblin','lizardman','orc','wolf','demon','slime-v3','skeleton-v3','dragon-v2','golem-v2');$preview=[System.Drawing.Bitmap]::new(960,460);$g=[System.Drawing.Graphics]::FromImage($preview);$font=[System.Drawing.Font]::new('Yu Gothic',11)
try{$g.Clear([System.Drawing.Color]::FromArgb(39,49,63));$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half;for($i=0;$i -lt $names.Length;$i++){$x=($i%5)*192;$y=[int][Math]::Floor($i/5)*230;$img=[System.Drawing.Bitmap]::new((Convert-ImagePath (Join-Path $world ($names[$i]+'.png'))));$g.DrawImage($img,[System.Drawing.Rectangle]::new($x,$y,192,192));$g.DrawString($names[$i],$font,[System.Drawing.Brushes]::White,[single]($x+16),[single]($y+201));$img.Dispose()};$preview.Save((Convert-ImagePath (Join-Path $world 'monster-art-preview.png')),[System.Drawing.Imaging.ImageFormat]::Png)}finally{$g.Dispose();$font.Dispose();$preview.Dispose()}
