
# 自動生成する画像も、ゲームと同じ対応表から日本語ファイル名を取得します。
$unscriptedImageNames=Get-Content -LiteralPath (Join-Path (Split-Path $PSScriptRoot -Parent) 'public/調整設定/画像ファイル名の対応.json') -Raw -Encoding utf8 | ConvertFrom-Json
function Convert-ImagePath([string]$ImagePath){
  # 保管原画は当時の名前を維持し、現役画像の入出力先だけを変換します。
  if($ImagePath.Contains('過去に使ってたデータ')){return $ImagePath}
  return [regex]::Replace($ImagePath,'[a-zA-Z0-9][a-zA-Z0-9-]*\.(?:png|svg)',{param($match) $entry=$unscriptedImageNames.PSObject.Properties[$match.Value]; if($null -ne $entry){$entry.Value}else{$match.Value}})
}
# 生成原画を既存武器の大きさ・柄位置へ整え、調整済みの歩行へそのまま接続します。
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=Split-Path $PSScriptRoot -Parent
# 原画内の握る位置を目視で確認し、透明部分を除いた比率で保持します。
$anchors=@{sword=@(.52,.86);dagger=@(.40,.84);staff=@(.475,.737);bow=@(.24,.50)}
$out=Convert-ImagePath (Join-Path $root 'public/素材/武器画像');$raw=Convert-ImagePath (Join-Path $root '過去に使ってたデータ/イラスト/制作原本/legend-weapons')
New-Item -ItemType Directory -Force -Path $out,$raw | Out-Null
function Bounds($bitmap){$l=$bitmap.Width;$t=$bitmap.Height;$r=0;$b=0;for($y=0;$y -lt $bitmap.Height;$y++){for($x=0;$x -lt $bitmap.Width;$x++){if($bitmap.GetPixel($x,$y).A -gt 24){$l=[Math]::Min($l,$x);$t=[Math]::Min($t,$y);$r=[Math]::Max($r,$x);$b=[Math]::Max($b,$y)}}};return [System.Drawing.Rectangle]::new($l,$t,$r-$l+1,$b-$t+1)}
function DrawAsset($image,$bounds,$path,$x,$y,$w,$h){$canvas=[System.Drawing.Bitmap]::new(64,64);$g=[System.Drawing.Graphics]::FromImage($canvas);try{$g.Clear([System.Drawing.Color]::Transparent);$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half;$g.DrawImage($image,[System.Drawing.Rectangle]::new($x,$y,$w,$h),$bounds,[System.Drawing.GraphicsUnit]::Pixel);$canvas.Save($path,[System.Drawing.Imaging.ImageFormat]::Png)}finally{$g.Dispose();$canvas.Dispose()}}
foreach($family in @('sword','dagger','staff','bow')){$image=[System.Drawing.Bitmap]::new((Convert-ImagePath (Join-Path $raw ($family+'-source.png'))));try{$bounds=Bounds $image;$scale=[Math]::Min(48.0/$bounds.Width,48.0/$bounds.Height);$w=[int]($bounds.Width*$scale);$h=[int]($bounds.Height*$scale);DrawAsset $image $bounds (Convert-ImagePath (Join-Path $out ('legend-'+$family+'-icon.png'))) ([int]((64-$w)/2)) ([int]((64-$h)/2)) $w $h}finally{$image.Dispose()}}
foreach($job in @('warrior','knight','thief','offensive-mage','support-mage','archer','thief-secondary')){
 $baseJob=if($job -eq 'thief-secondary'){'thief'}else{$job};$family=switch($baseJob){'warrior'{'sword'}'knight'{'sword'}'thief'{'dagger'}'archer'{'bow'}default{'staff'}}
 $folder=Convert-ImagePath (Join-Path $root ('public/素材/キャラクター/'+$baseJob+'/walk-v1'));$metadata=Get-Content -Raw -LiteralPath (Convert-ImagePath (Join-Path $folder 'frame-metadata.json')) | ConvertFrom-Json
 $originalName=if($baseJob -eq 'warrior'){'剣の重ね画像.png'}elseif($job -eq 'thief-secondary'){'副装備の重ね画像.png'}else{'手持ち装備の重ね画像.png'}
 $grip=if($baseJob -eq 'warrior'){$metadata.swordGrip}elseif($job -eq 'thief-secondary'){$metadata.secondary.gearGrip}else{$metadata.gearGrip}
 $original=[System.Drawing.Bitmap]::new((Convert-ImagePath (Join-Path $folder $originalName)));$image=[System.Drawing.Bitmap]::new((Convert-ImagePath (Join-Path $raw ($family+'-source.png'))))
 try{$target=Bounds $original;$bounds=Bounds $image;$anchor=$anchors[$family];$x=[int][Math]::Round($grip[0]-$target.Width*$anchor[0]);$y=[int][Math]::Round($grip[1]-$target.Height*$anchor[1]);DrawAsset $image $bounds (Convert-ImagePath (Join-Path $out ('legend-'+$job+'.png'))) $x $y $target.Width $target.Height}finally{$image.Dispose();$original.Dispose()}
}
