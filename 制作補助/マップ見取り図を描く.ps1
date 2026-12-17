$ErrorActionPreference='Stop'
# Tiledの地形データから見取り図を描き、実際の通路とテーマを見比べられるようにします。
Add-Type -AssemblyName System.Drawing
$drawingRefs=@([System.Drawing.Bitmap].Assembly.Location,[System.Drawing.Rectangle].Assembly.Location)+@([AppDomain]::CurrentDomain.GetAssemblies() | Where-Object {$_.GetName().Name -like 'System.Private.Windows*'} | ForEach-Object Location)
Add-Type -ReferencedAssemblies $drawingRefs -TypeDefinition @"
using System;using System.Drawing;using System.Drawing.Drawing2D;using System.Drawing.Imaging;
public static class DungeonOverview{
 // マップは同じ32pxタイルから描き、画面用の小さなサムネイルへ縮小します。
 public static Bitmap Draw(string atlasPath,string stairPath,int width,int height,int[] ground,int[] walls,int[] marks){
 var atlas=new Bitmap(atlasPath);var stairs=new Bitmap(stairPath);var result=new Bitmap(width*8,height*8);using(var g=Graphics.FromImage(result)){g.Clear(Color.FromArgb(8,12,20));g.InterpolationMode=InterpolationMode.NearestNeighbor;g.PixelOffsetMode=PixelOffsetMode.Half;
 foreach(var layer in new[]{ground,walls})for(int i=0;i<layer.Length;i++){int id=layer[i];if(id==0)continue;var dest=new Rectangle(i%width*8,i/width*8,8,8);if(id==89)g.DrawImage(stairs,dest);else g.DrawImage(atlas,dest,new Rectangle((id-1)%4*32,(id-1)/4*32,32,32),GraphicsUnit.Pixel);}
 for(int i=0;i<marks.Length;i+=3){var color=marks[i+2]==0?Color.Cyan:marks[i+2]==1?Color.Gold:marks[i+2]==2?Color.Tomato:Color.Violet;using(var brush=new SolidBrush(color))g.FillEllipse(brush,marks[i]/4-3,marks[i+1]/4-3,6,6);}}
 atlas.Dispose();stairs.Dispose();return result;}
}
"@
$root=(Get-Location).Path
$entries=Get-Content -LiteralPath '制作補助/マップ制作の一覧.json' -Raw -Encoding utf8 | ConvertFrom-Json
$sheet=[Drawing.Bitmap]::new(1560,1760)
$g=[Drawing.Graphics]::FromImage($sheet)
$g.Clear([Drawing.Color]::FromArgb(13,22,32))
$font=[Drawing.Font]::new('Yu Gothic UI',17,[Drawing.FontStyle]::Bold)
$small=[Drawing.Font]::new('Yu Gothic UI',11)
$pen=[Drawing.Pen]::new([Drawing.Color]::FromArgb(70,99,117))
$stairs=[IO.Path]::GetFullPath((Join-Path $root 'public/素材/地形とモンスター/共通の下り階段.png'))
$index=0
foreach($entry in $entries){
 $map=Get-Content -LiteralPath (Join-Path $root ('public/マップ/'+$entry.file)) -Raw -Encoding utf8 | ConvertFrom-Json
 $atlas=[IO.Path]::GetFullPath((Join-Path (Join-Path $root 'public/マップ') $map.tilesets[0].image))
 $marks=[Collections.Generic.List[int]]::new()
 foreach($layer in $map.layers){foreach($o in $layer.objects){$kind=if($o.name -eq 'player'){0}elseif($o.name -eq 'chest'){1}elseif($layer.name -eq 'BossMarkers'){3}elseif($layer.name -eq 'Spawns'){2}else{-1};if($kind -ge 0){$x=$o.x;if($o.gid){$x+=$o.width/2};$marks.Add([int]$x);$marks.Add([int]$o.y);$marks.Add($kind)}}}
 $bitmap=[DungeonOverview]::Draw($atlas,$stairs,$map.width,$map.height,[int[]]($map.layers | Where-Object name -eq 'Ground').data,[int[]]($map.layers | Where-Object name -eq 'Walls').data,$marks.ToArray())
 $x=($index%3)*520+12;$y=[Math]::Floor($index/3)*440+12
 $g.DrawString($entry.file.Replace('.tmj',''),$font,[Drawing.Brushes]::White,$x,$y)
 $g.DrawString(($entry.width.ToString()+' x '+$entry.height+' / 宝箱 '+$entry.chests+' / 初期敵 '+$entry.enemies),$small,[Drawing.Brushes]::LightSteelBlue,$x,$y+31)
 $scale=[Math]::Min(492.0/$bitmap.Width,370.0/$bitmap.Height)
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
 $g.DrawImage($bitmap,[Drawing.Rectangle]::new($x,$y+57,[int]($bitmap.Width*$scale),[int]($bitmap.Height*$scale)))
 $g.DrawRectangle($pen,$x-3,$y-3,502,425)
 $bitmap.Dispose();$index++
}
$sheet.Save((Join-Path $root '制作補助/全マップの見取り図.png'),[Drawing.Imaging.ImageFormat]::Png)
$g.Dispose();$sheet.Dispose();$font.Dispose();$small.Dispose();$pen.Dispose()
Write-Output '制作補助/全マップの見取り図.pngを作成しました。'

