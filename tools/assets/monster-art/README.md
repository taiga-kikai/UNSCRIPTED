# 生成したモンスター原画

2026-12-08、組み込み画像生成ツールで作成。外部API用のキーは使っていません。ゲーム本体に生成AIを導入するものではありません。

このフォルダーの `*-source.png` は生成原画、ゲーム用の透過64×64は [world](../../../public/assets/world/) にあります。旧素材は残し、新しい版へ切り替えています。

## 使用プロンプトの内容

共通指定：top-down 2D fantasy action RPG UNSCRIPTED、one full-body pixel-art enemy、three-quarter lower-right view、logical 64×64 square pixels enlarged nearest-neighbor、dark outlines、limited shaded palette、genuinely transparent background、no text、no scenery、one creature not sprite sheet。

| 保存名の先頭 | 個別の生成指定 |
| --- | --- |
| goblin | Green pointed-ear goblin, mischievous eyes, brown leather tunic, rusty short sword and bow on back |
| lizardman | Tall teal reptilian humanoid, crocodile muzzle, yellow eye, bronze shoulder armor, spear and bow, stronger silhouette than goblin |
| orc | Broad olive-green muscular brute, lower tusks, brown and iron armor, heavy axe, sturdy short legs |
| wolf | Silver-gray quadruped, darker back, pointed ears, bushy tail, fangs, agile low stance |
| demon | Dark red-purple horned demon, charcoal bat wings, amber eyes, dark armor, purple magic flame and ready claw |
| slime-v3 | Turquoise translucent round jelly body. Final edit: preserve body, two small round dark dot eyes with tiny white highlights, tiny U-shaped smile, no eyebrows or fangs |
| skeleton-v3 | Ivory skeleton archer, angular skull, deep sockets and small amber eyes, leather belt, quiver and naturally held wooden bow |
| dragon-v2 | Low green quadruped dragon, thick neck, long tail, folded wings, ivory horns and dorsal spikes, gold belly, blue eyes, fangs |
| golem-v2 | Broad gray stone humanoid, enormous forearms, irregular rock plates, cyan eyes and turquoise fissures, no weapon |

## 整形・再生成

`tools/prepare-monster-art.ps1` で原画を64×64へ整形し、足元を統一。`tools/build-monster-variants.ps1` は新しいスライム・スケルトンの属性色と、既存読込形式の4コマ画像を作ります。4コマは同じ静止画で、専用の歩行アニメではありません。

`tools/create-enemy-textures.cjs` は旧版のコード描画素材を作る処理です。今回の原画を再生成するものではありません。


スライムの最新整形はBodyHeight=32（以前42）。原画と顔は変更せず、余白を増やして体だけ小さくしています。


## 追加4体の生成指定

組み込み画像生成を使用。共通指定は上記と同じ64×64の透過・全身・右下向きのドット絵。

- minotaur：muscular bull-headed humanoid, ivory horns, shaggy brown fur, bronze/leather armor, massive iron axe, cloven hooves。
- kraken：blue-purple cephalopod, rounded mantle, small amber eyes, eight curled tentacles with pale suckers, hovering。
- lava-lizard：charcoal rock scales, red-orange fissures, amber eyes, volcanic spikes, four legs, low stance。
- voidwalker：original tall slender midnight-indigo humanoid, long arms, faceless crescent-like head, violet crystalline fissures, floating crystals, digitigrade feet, tattered mantle; no cubic head or rectangular purple eyes。

整形後の素材名は各名前.png。原画は各名前-source.png。


## 特性付き14種の素材

14種の原画と64×64透過PNGを作成。今回も組み込み画像生成を使用しました。各プロンプトと保存名は [batch14-prompts.json](batch14-prompts.json)、完成素材はpublic/assets/world、一覧はpublic/monster-draft-gallery.htmlです。


メタル最新：metal-slime-flee-source.png（組み込み画像編集）。指示は体と金属の陰影を保ち、心配した小さな目と眉・O字の口・汗へ顔だけ変更。ゲーム用はmetal-slime-flee.png。元のmetal-slimeは保持。


## ガーゴイル3状態

組み込み画像生成・編集を使用。既存に合わせた透過ドット絵、右下向き全身。
- gargoyle：灰色の石肌・角・翼・爪を持つ独自のガーゴイル。活動中の構え。
- gargoyle-statue：同じ個体が翼を閉じて台座で静止。発光なし。
- gargoyle-statue-glow：石像の形を保ち、目だけ琥珀色に発光。

原画は各名前-source.png。64×64へ整形、体の高さ58pxと足元を統一。一覧はpublic/assets/world/gargoyle-states-preview.png。
