# TOKAI Portal Builder 1.1.0

BF6 Portal 用の TypeScript を複数ファイルで管理し、Portal に渡す script.ts と strings.json を生成する非公式の開発ツールです。Node.js 上で動き、Codex、Git、npm install は不要です。Conquest のコードや EA の SDK は含みません。

GitHub で **Use this template → Create a new repository** を選ぶと、自分のリポジトリで開発を始められます。

## 自動生成ドキュメント

**Docs.bat** を実行すると、全構成の資料を docs/構成名/ に出力します。ゲームのビルドと模擬試験は行いません。Check.bat と Build.bat では標準構成、Verify.bat では全構成の資料も更新されます。コマンドは `node tools/build.cjs docs` です。

| 資料 | 確認できること |
|---|---|
| [変数台帳](docs/default/variables.md) | 定義行、スコープ、変数名、型、初期式、参照・書き込み行 |
| [引数仕様書](docs/default/parameters.md) | 関数・メソッドごとの引数の順序、型、必須・任意・既定値・可変長、戻り値、呼び出し元 |
| [依存関係図](docs/default/dependencies.md) | ファイル間の参照方向、利用する名前、書き込み、循環の例 |

GitHub では図を Mermaid で表示し、行番号のリンクから分割前の各ソースを開けます。サンプルでは short 構成の変数台帳にだけ Short.ts による targetKills の書き込みが記録されます。

資料は型検査後、依存関係の承認やテストより先に更新します。確認中の変更も載るため、ビルドの合否はコマンドの終了結果で確認してください。型エラー時は前の資料が残ります。GitHub 上で更新するには変更したソースと生成済み資料を一緒にコミットします。初期式や既定値も出力するため、公開前に内容を確認してください。

解析は静的です。宣言を伴う変数とクラスフィールドを対象とし、引数は仕様書に分けています。呼び出し先の動的な切り替え、メソッド内部の副作用、ゲーム側のイベント呼び出しをすべて追跡することはできません。資料機能の回帰試験は `node tools/reports.test.cjs` で実行できます。

## 初めて使う方へ

1. ZIP 全体を、書き込み可能な場所に展開します。Node.js 24 LTS と公式 Portal SDK を別途用意します。検証環境は Windows、Node.js 24.15.0、SDK 2.1.3.0、同梱 TypeScript 5.9.3 です。
2. SDK の tsconfig.json と code フォルダーがある場所を環境変数 PORTAL_SDK に指定します。未設定ならプロジェクト直下の sdk、次にユーザーの Desktop にある PortalSDK で始まり空白・ハイフン・下線が続くフォルダーを検索します。複数ある場合は明示指定を推奨します。
3. Setup.bat で環境と標準構成を確認します。インストールやシステム設定変更は行いません。
4. サンプルを試す場合は Build.bat を実行します。自分のゲームを始める場合は NewProject.bat をダブルクリックし、隣にできた PortalGame フォルダーで Setup.bat → Build.bat を実行します。既存フォルダーがあれば末尾に番号が付きます。新規プロジェクトには開幕ログを出す Main.ts と最小テストだけが入ります。SDK のコピーは行いません。
5. 最後に PASS build が出た場合だけ、dist/default/script.ts を Portal のカスタムスクリプト欄に、dist/default/strings.json をテキスト文字列欄に取り込みます。既存のスクリプトや文字列は先に退避してください。Portal への通信・保存・公開は自動化していません。

配布テンプレートのサンプルは2チーム用です。Config.ts で勝利に必要な敵キル数を定め、Score.ts が加点と試合終了を処理し、Events.ts がイベントを受け取ります。標準は10キル、short は Short.ts を追加して3キルです。Verify.bat で両方を生成できます。実機のマップ、出撃、制限時間等は Portal で設定してください。

## ファイルを追加する

例として新規プロジェクトに src/Rules.ts を作り、次を保存します。

```ts
function announceStart(): void {
  console.log("Game started");
}
```

src/Main.ts を次のように変更します。

```ts
export function OnGameModeStarted(): void {
  announceStart();
}
```

1. UpdateOrder.bat を実行します。未登録ファイルだけを default の末尾に名前順で追加します。order.json を開き、default の一覧を ["Rules.ts", "Main.ts"] に並べます。削除や改名は手動で修正します。
2. Check.bat を実行します。初回は新しい依存関係があるため停止します。logs/default/dependency-errors.txt の NEW と logs/default/dependencies.txt を読み、Main.ts から Rules.ts の announceStart を呼ぶ変更だけか確認します。
3. 意図した変更なら、プロジェクト直下の PowerShell で次を実行します。
```powershell
node tools/build.cjs lock default
```
4. Build.bat で結合・検査・テストします。機能を変更したら tests/start.cjs も合わせて更新します。生成物を直接編集すると次回のビルドで上書きされます。

## コマンド早見表

プロジェクト直下で実行します。バッチには --no-pause を指定できます。

| 操作 | コマンド |
|---|---|
| 環境と標準構成の確認 | Setup.bat |
| 隣に名前を指定して作成 | node tools/build.cjs new MyGame |
| 未登録ファイルを追加 | UpdateOrder.bat |
| 出力を更新せず型・公開イベント・依存を検査 | Check.bat |
| 標準構成のテストと出力 | Build.bat |
| 全構成のテストと出力 | Verify.bat |
| 指定構成を検査、出力 | node tools/build.cjs check short または node tools/build.cjs build short |
| 検査で確認した依存一覧を承認 | node tools/build.cjs lock short |
| 生成した script.ts の12行目を逆引き | node tools/build.cjs line 12 default |

## 結合と検査の仕様

- 各構成は order.json に src 相対パスの配列で記載します。default は必須です。フォルダーは / 区切りで、空白・#・.d.ts・シンボリックリンクは使用できません。UTF-8 で保存します。全 .ts をいずれかの構成に登録してください。
- 各ファイルは構文的に完結させます。全体で同じ名前空間を使います。相対 import、外部パッケージ、再エクスポートは使用できません。SDK の modlib は使用できます。export function は SDK のイベントに限ります。実行時の初期化順は order.json の記載順です。自動追加後に必ず確認してください。
- 構成名は小文字英字で始め、続きは小文字英数字、下線、ハイフンを使用します。新しい構成は check で依存を確認後、lock で一覧を作成します。全構成が同じ src/strings.json を使います。
- contracts/構成名.txt に参照元、定義元、利用名を記録します。! は書き込みです。NEW は追加、UNUSED は不要になった許可です。lock は一覧を丸ごと更新します。意図しない変更を承認しないよう注意してください。
- logs/構成名/ 内の public-api.txt にファイル間で利用される関数、graph.dot に Graphviz 用依存図、cycles.txt に循環の例を出力します。循環は警告です。別名、引数経由の一部の変更も検査しますが、動的参照やメソッド内部の副作用をすべて追跡するものではありません。
- 型エラーには元ファイルと結合行を併記します。lines.json は直近の結合、built-lines.json は最後に出力した版です。行の逆引きには同じビルドのログを使用してください。ファイル境界には独立したセミコロン行を挿入します。
- tests/*.cjs は関数を module.exports に割り当てます。引数は {load, profile, script, strings} です。load(mod, modlib) は模擬 API を受け取りイベント関数を返します。非同期テストも利用できます。テスト0件では警告が出ます。信頼できるコードだけを実行してください。テスト環境はセキュリティ上の隔離環境ではありません。
- エラー時は古い出力が残る場合があります。必ず終了結果を確認してください。模擬試験で実サーバーの挙動・負荷や Portal の受付は保証できません。

[English](README.md) / [同梱物と権利表記](THIRD-PARTY.md)

## ライセンス

[MIT License](LICENSE) © 2026 LabWLM. [TypeScript](THIRD-PARTY.md) · Apache-2.0.
