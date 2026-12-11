# 再生成した6職だけをゲーム用の同じ枠へ揃え、元の画像も残します。
# 顔は全8職の正面・静止コマから同じ範囲を切り出します。
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -Path (Join-Path $PSScriptRoot 'RestyledSheet.cs')
foreach($job in @('warrior','knight','offensive-mage','support-mage','thief','archer')){
 $target=Join-Path $PWD "public/assets/characters/$job/walk-v1/body-walk.png"
 $previous=Join-Path $PWD "tools/assets/character-restyle-v2/$job-before.png"
 if(!(Test-Path -LiteralPath $previous)){Copy-Item -LiteralPath $target -Destination $previous}
 [RestyledSheet]::Prepare((Join-Path $PWD "tools/assets/character-restyle-v2/$job-source.png"),$target)
}
foreach($job in @('warrior','knight','offensive-mage','support-mage','thief','archer','dancer','gambler')){[RestyledSheet]::Face((Join-Path $PWD "public/assets/characters/$job/walk-v1/body-walk.png"),(Join-Path $PWD "public/assets/characters/$job/walk-v1/face-icon.png"))}
