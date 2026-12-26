# TOKAI Portal Builder 1.2.1

BF6 Portalのゲームルールを機能ごとに分けて開発し、Portalに取り込む `script.ts` と `strings.json` をペアで生成する、Windows向けの非公式ツールです。

**[最新版のダウンロード](https://github.com/LabWLM/TOKAI-Portal-Builder/releases/latest)** · [操作ガイド](00_使い方.md) · [English guide](#english-guide)

## 初めて使う方へ

リリースのZIPを展開してから操作してください。**BuilderはPCに1つあれば、複数のゲームで共用できます。** 編集するファイルと生成物はゲームごとに分かれます。Git、npm install、Codexは不要です。

1. Node.js 24 LTS と EA Portal SDK を用意して **00_開発環境を確認.bat** を開きます。保存先候補はBuilderの隣の「Portalゲーム」です。Enterで決定するか、既存のゲームが入っている親フォルダーを指定します。既存ファイルは移動しません。
2. **06_新規プロジェクトを作成.bat** でゲーム名を入力します。日本語や空白が使えます。既存ゲームを使う場合はこの手順を飛ばします。
3. **01_Portal用script.tsファイルを生成.bat** を開き、対象の番号を選びます。付属サンプルは 0、一覧にないゲームはそのフォルダーのフルパスを入力します。成功したら、選択したゲームの `01_Portalアップロード用/標準版` にある **script.ts と strings.json の両方** をPortalに取り込みます。

**起動するbatはすべて共通Builder側にあります。** ゲームごとにツールをコピーする必要はありません。テストや専用ビルダーはPC上でコードを実行するので、信頼できるプロジェクトだけを選んでください。Portalへの自動送信は行いません。

> [!IMPORTANT]
> **結合するtsファイル一覧.json の上から順に結合します。** 05は新しいファイルを標準版の末尾に追加します。自動で並べ替えません。登録後は順番を確認してください。

**次回からは** ゲーム側の `02_ソースコード/Main.ts` などを編集し、共通Builderの **01** で同じゲームを選びます。生成に失敗すると前回のファイルが残るため、成功を確認してから取り込んでください。

## 入力を間違えたとき

- **00** で使えない場所を指定した場合、**01～05** で番号やゲームの場所を間違えた場合、**06** で重複した名前や使用できない名前を指定した場合は、その場で入力し直せます。01～06の対話入力は空欄で中止できます。
- 新しく作るゲームの名前は **60文字以内** です。以前に作った長い名前のゲームはそのまま開けます。
- 記録済みの保存先が見つからない場合は、接続やドライブ名を確認し、必要なら **00** でフルパスを指定し直してください。元の場所は自動で作り直しません。環境変数 `TPB_PROJECTS` を使用している場合はそちらを修正してください。
- コマンドに名前やパスを直接渡した場合は、入力ミスがあっても再入力を待たずエラーで終了します。

## 旧版から移行する方へ

1. 新しいBuilderを旧版とは別のフォルダーに展開します。旧版に書いたゲームを上書きしないでください。
2. **00** で既存ゲームを入れた親フォルダーを指定します。たとえば `D:\Portalゲーム\防衛戦` を開くなら `D:\Portalゲーム` を指定します。
3. **02** でゲームを選び、検査が通ったら **01** で生成します。旧版の結合一覧や出力先はそのまま使えます。専用ツールが必要なゲームについては下の「既存ゲーム」を参照してください。

## 操作一覧

| 番号 | 用途 |
| --- | --- |
| 00 | ゲーム保存先の設定と、付属サンプルでのSDK・型・依存関係の検査 |
| 01 | Portalサイトへインポートする標準版のscript.tsとstrings.jsonを生成 |
| 02 | 標準版を検査。アップロード用ファイルは更新しません |
| 03 | 変数台帳、引数仕様書、依存関係図、表示文字列の使用箇所を全構成で更新 |
| 04 | 選んだゲームに登録した版をすべて生成・模擬試験。サンプルなら10キル版と3キル版、新規作成直後なら標準版のみ |
| 05 | 追加した.tsを標準版に登録。削除・改名・ほかの版への追加は一覧を編集 |
| 06 | 新しいゲームのフォルダーと最小構成を作成。同名がある場合は停止 |

## 新規ゲームの構成

```text
ゲーム名/
  01_Portalアップロード用/標準版/   生成に成功するとペアで更新
  02_ソースコード/
    Main.ts                         ここから編集
    strings.json                    全構成で共用
    開発設定/
      結合するtsファイル一覧.json
      05_許可する依存関係/
      91_自動テスト/
  03_開発資料/                      自動生成
  04_検査結果/                      自動生成
```

## 既存ゲーム

| 種類 | 結合一覧 | 元の出力先を維持 |
| --- | --- | --- |
| 旧日本語版と付属サンプル | 直下の 結合するtsファイル一覧.json | 01_Portalアップロード用/標準版 |
| 旧英語版 | 直下の order.json | dist/default |
| 軽量化版 | src/_build/order.json | dist/default |
| Conquest Dev38 | 専用の配列形式 | 01_Portalアップロード用/標準BOT_通常用 など |

日本語版の資料とログは 03_開発資料 と 04_検査結果、英語版は docs と logs に出力します。出力先の各版の中には2ファイルだけを置いてください。設定候補が複数あるときは上書きせず停止します。既存の専用ツールを削除する必要はありません。

Conquest Dev38はBOT切替と独自回帰試験があるため、選択したゲーム内の専用ツールとライブラリをそのまま呼び出します。01・02は標準BOT、03・04は両方が対象です。04は専用の `verify all` により固定ハッシュも確認するため、編集後の生成には専用の build を使用してください。05、lock、line は専用形式に対して無効です。

[詳しい操作と依存関係の更新](00_使い方.md) ・ [検証結果](検証結果.md) ・ [MIT ライセンス](LICENSE) © LabWLM ・ [同梱物](THIRD-PARTY.md)

## English guide

Extract the release ZIP on Windows. Install Node.js 24 LTS and point `PORTAL_SDK` to the EA Portal SDK folder containing `tsconfig.json`. Run **00** to choose the parent folder for your games. Run **06** once per new game. Edit the game's `02_ソースコード/Main.ts`, then run **01** in the shared Builder and select the game. Import both files from the same output folder only after a successful build.

For an existing project, keep the original folder intact, select it with **02** to check it, then use **01**. Enter 0 for the sample. **03** generates documentation, **04** builds and tests all profiles, and **05** appends new TypeScript files to the default profile. Review the list after registration. Files are concatenated in list order. Only run trusted projects. Offline tests do not establish live server behavior.
