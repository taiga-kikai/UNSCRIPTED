# レジェンド武器の原画

組み込み画像生成の編集機能を使用。既存の剣・ダガー・杖・弓を参照し、形・向き・透明背景を保って装飾を追加。正確な生成指示はprompts.json。

原画は各系統-source.png。tools/prepare-legend-weapons.ps1で64×64へ整形し、職業ごとの握る位置へ合わせる。握る位置は目視確認した原画内比率を使用。元のキャラ画像と位置JSONは上書きしない。完成素材はpublic/assets/weapons。
