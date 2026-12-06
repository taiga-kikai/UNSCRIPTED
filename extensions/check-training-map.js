// 共通タイルのうち、従来の床と各テーマの先頭8枚を床と判定します。
function floorTile(id) { return id === 19 || id === 55 || id === 71 || id === 87 || id === 0 || id >= 2 && id <= 11 || id >= 24 && id <= 87 && (id - 24) % 16 < 8; }
// 壁・黒・各テーマの後半8枚を、通れない絵と判定します。
function wallTile(id) { return id === 1 || id >= 12 && id <= 23 || id >= 24 && id <= 87 && (id - 24) % 16 >= 8; }
// Tiledの編集中マップを調べます。床や壁そのものは変更しません。
function checkTrainingMap() {
    // 現在開いているマップを使い、未保存の編集も確認します。
    var map = tiled.activeAsset;
    // タイルセット単体を開いている場合は、マップを開くよう案内します。
    if (!map || !map.isTileMap) { tiled.alert('training-room.tmjを開いてください。'); return; }
    // 問題ごとに、レイヤー・マス・直し方を記録します。
    var issues = [];
    // 床と壁を別々に調べます。
    ['Ground', 'Walls'].forEach(function (name) {
        // 同じ名前のレイヤーが複数ないかも確認します。
        var found = [];
        // マップ直下のレイヤーを順番に探します。
        for (var i = 0; i < map.layerCount; i++) if (map.layerAt(i).name === name) found.push(map.layerAt(i));
        // レイヤー不足・重複は、マスを調べる前に案内します。
        if (found.length !== 1 || !found[0].isTileLayer) { issues.push({ message: name + '：タイルレイヤーを1つ置いてください。' }); return; }
        // 見つかったレイヤーを、以降の検査対象にします。
        var layer = found[0];
        // 非表示・半透明・位置ずれはゲームで使えないため案内します。
        if (!layer.visible || layer.opacity !== 1 || layer.offset.x !== 0 || layer.offset.y !== 0) issues.push({ layer: layer, message: name + '：表示ON、不透明度100%、オフセット0に戻してください。' });
        // 左上から全マスを読み、床と壁の置き間違いを探します。
        for (var y = 0; y < map.height; y++) for (var x = 0; x < map.width; x++) {
            // tileはそのマスの絵です。空欄の場合はnullになります。
            var tile = layer.tileAt(x, y);
            // 1段目は従来の絵、2・3段目は床、4〜6段目は壁と障害物です。
            var valid = name === 'Ground' ? tile && (tile.tileset.name === 'common-stairs' && tile.id === 0 || tile.tileset.name === 'training-tiles' && floorTile(tile.id)) : !tile || tile.tileset.name === 'training-tiles' && wallTile(tile.id);
            // 床が空でも、同じマスに正しい壁が表示されていれば問題にしません。
            if (name === 'Ground' && !tile) {
                // 重複・非表示・位置ずれの壁を、床の代わりに使わないよう確認します。
                var walls = [];
                // 壁レイヤーを名前で探します。
                for (var w = 0; w < map.layerCount; w++) if (map.layerAt(w).name === 'Walls') walls.push(map.layerAt(w));
                // 正しいレイヤーの、反転していない壁だけを認めます。
                if (walls.length === 1 && walls[0].isTileLayer && walls[0].visible && walls[0].opacity === 1 && walls[0].offset.x === 0 && walls[0].offset.y === 0) {
                    // 黒タイルを含む壁の絵が、空欄の床を覆っているか確かめます。
                    var cover = walls[0].tileAt(x, y);
                    // 壁の番号は、Tiled内部では0から数えます。
                    valid = cover && cover.tileset.name === 'training-tiles' && wallTile(cover.id) && walls[0].flagsAt(x, y) === 0;
                }
            }
            // 反転した絵も、ゲーム側の制約に合わせて問題にします。
            var flipped = layer.flagsAt(x, y) !== 0;
            // 直す場所と、そのレイヤーで使える絵を保存します。
            if (!valid || flipped) issues.push({ layer: layer, x: x, y: y, message: name + ' 横' + (x + 1) + '・縦' + (y + 1) + '：' + (flipped ? 'タイルの反転を解除してください。' : name === 'Ground' ? (tile ? '壁などが混ざっています。床（タイルの「置くレイヤー」がGroundの絵）で塗り直してください。' : '床が空欄です。床（タイルの「置くレイヤー」がGroundの絵）で埋めてください。') : '床などが混ざっています。消すか、壁・障害物（タイルの「置くレイヤー」がWallsの絵）にしてください。') });
        }
    });
    // 選択範囲だけを変え、マップの保存内容は変えません。
    map.selectedArea.set(Qt.rect(0, 0, 0, 0));
    // 問題のある全マスを一度に強調します。
    issues.forEach(function (issue) {
        // レイヤー全体の問題にはマス座標がないため、範囲選択を省きます。
        if (issue.x !== undefined) map.selectedArea.add(Qt.rect(issue.x, issue.y, 1, 1));
        // 問題一覧をダブルクリックすると、対象レイヤーと1マスを選びます。
        tiled.warn('[部屋チェック] ' + issue.message, function () {
            // 対象レイヤーへ切り替え、修正する絵を見つけやすくします。
            if (issue.layer) map.currentLayer = issue.layer;
            // 左上を横1・縦1とした座標に対応するマスを強調します。
            if (issue.x !== undefined) map.selectedArea.set(Qt.rect(issue.x, issue.y, 1, 1));
        });
    });
    // 最初の問題のレイヤーを表示し、全体の選択範囲を見せます。
    if (issues.length && issues[0].layer) map.currentLayer = issues[0].layer;
    // 結果と次の操作を短く案内します。過去の警告は一覧に残る場合があります。
    tiled.alert(issues.length ? issues.length + '件の問題があります。選択されたマスを確認してください。問題一覧の「[部屋チェック]」をダブルクリックすると場所を選べます。修正後はもう一度チェックしてください。' : '床・壁はOKです！ Ctrl+Sで保存し、ゲームを更新してください。開始位置などはゲーム起動時にも確認されます。');
    // 自動テストでも、見つかった問題を確認できるように返します。
    return issues;
}
// マップメニューから使える操作を登録します。
var checkRoomAction = tiled.registerAction('CheckTrainingRoom', checkTrainingMap);
// プログラミング用語を避けた名前をメニューに表示します。
checkRoomAction.text = '床・壁の問題をチェック';
// マウス操作を繰り返さず確認できるショートカットです。
checkRoomAction.shortcut = 'Ctrl+Alt+C';
// Tiledの「マップ」メニューにチェック操作を追加します。
tiled.extendMenu('Map', [{ action: 'CheckTrainingRoom' }]);
