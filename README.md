# High & Low Casino 🃏

Meta Ray-Ban Display 用の **ハイ&ロー** カードゲーム WebApp。チップを賭けて、次のカードが今のカードより **HIGH（大きい）** か **LOW（小さい）** かを当てる。当たったらダブルアップで倍々を狙うか、回収して確定するかの駆け引きが醍醐味。

- ライブURL: https://high-low-casino.vercel.app

![ホーム画面](thumbnails/thumb-home.png)
![ベット画面](thumbnails/thumb-bet.png)
![ハイ&ロー画面](thumbnails/thumb-game.png)

## あそびかた

1. ベット額のチップ（25 / 50 / 100 / ALL IN）を選んでタップ
2. 場のカードを見て **▲ HIGH** か **▼ LOW** を選ぶ
   - A が最小、K が最大。同じ数字は引き分け（チップは減らない）
3. 当たるとポットが2倍に！
   - **ダブルアップ ×2** … めくったカードを基準にもう1回勝負（連勝でポットが倍々に）
   - **かいしゅうする** … ポットを残高に加えて確定
4. 外れるとポット没収。チップが尽きたら +500 補充できる

残高・最高連勝・勝利数は端末に自動保存される。

| そうさ | はたらき |
|---|---|
| スライド（↑↓←→） | ボタンのせんたく |
| タップ（Enter） | けってい |

すべての画面はタップ＋スライドだけで往復できる（「もどる」「ホームへ」ボタンを画面内に配置）。

## グラスへの登録

リポジトリ内の `qr-publish.png` をグラス（Meta AIアプリ）で読み取ると登録できます。
QRの中身は以下のディープリンク:

```
fb-viewapp://web_app_deep_link?appName=high-low-casino&appUrl=https%3A%2F%2Fhigh-low-casino.vercel.app
```

## PCでの動作確認

矢印キー + Enter で操作できます。Esc はPC確認用の補助（もどる）。

```bash
node server.js   # http://localhost:3000
```

## 技術メモ

- 依存ライブラリなしの静的サイト（Vanilla JS + DOM/CSS）
- カードめくりは CSS 3D transform（`rotateY` + `backface-visibility`）。アニメーションはすべて CSS transition で GPU 任せ・常時ループなし
- 背景は `#000000`（加算式ディスプレイでは透明）。テーブル面はフェルトグリーン `#081b13`〜`#17402f` の暗色グラデ、フォーカスリングはゴールドの発光
- ゲーム状態はフェーズ管理（bet → guess → win/draw/lose → …）で、各フェーズの操作ボタンだけを表示・フォーカス
- 残高・戦績は `localStorage` に保存。通信・ID収集は一切なし
