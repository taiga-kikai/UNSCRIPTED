# 画像の各マスを取り出し、透明部分を除いて体高62pxへ揃えます。
# 最近傍という拡大縮小を使い、ぼかさず足元78pxへ配置します。
# 元画像は保存し、ゲーム用の歩行シートだけを書き出します。
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Drawing.Drawing2D; public class JobSheet { public static void Make(string source,string output){using(var src=new Bitmap(source))using(var dst=new Bitmap(384,384))using(var g=Graphics.FromImage(dst)){g.InterpolationMode=InterpolationMode.NearestNeighbor;g.PixelOffsetMode=PixelOffsetMode.Half;int cw=src.Width/4,ch=src.Height/4;for(int r=0;r<4;r++)for(int c=0;c<4;c++){int x0=cw,y0=ch,x1=0,y1=0;for(int y=0;y<ch;y++)for(int x=0;x<cw;x++)if(src.GetPixel(c*cw+x,r*ch+y).A>80){x0=Math.Min(x0,x);y0=Math.Min(y0,y);x1=Math.Max(x1,x);y1=Math.Max(y1,y);}int h=62,w=(x1-x0+1)*h/(y1-y0+1);g.DrawImage(src,new Rectangle(c*96+(96-w)/2,r*96+78-h,w,h),new Rectangle(c*cw+x0,r*ch+y0,x1-x0+1,y1-y0+1),GraphicsUnit.Pixel);}dst.Save(output);}}}
"@
foreach($job in @('dancer','gambler')){[JobSheet]::Make((Join-Path $PWD "tools/assets/new-jobs/$job-original.png"),(Join-Path $PWD "public/assets/characters/$job/walk-v1/body-walk.png"))}
