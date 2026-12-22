# TOKAI Portal Builder 1.1.0

BF6 Portal のゲームルールを機能ごとに編集し、Portal 用の `script.ts` と `strings.json` にまとめる非公式テンプレートです。Windows でオフライン利用できます。

**[日本語の使い方](00_使い方.md)** · [English guide](#english-guide)

## 最初の操作

1. GitHub の **Use this template → Create a new repository** で自分のリポジトリを作成するか、ZIP を展開します。
2. Node.js 24 LTS と EA Portal SDK 2.1.3.0 を用意し、環境変数 `PORTAL_SDK` に SDK の tsconfig.json があるフォルダーを指定します。
3. `00_環境を確認.bat` → `01_標準版を作成.bat` の順で実行します。最後に `PASS build` が出たら `01_Portal投入用/標準版` の2ファイルを使用できます。
4. 空のプロジェクトから始めたい場合は `06_新規プロジェクトを作成.bat` を実行し、隣にできる PortalGame フォルダーで作業します。

| 目的 | 場所・操作 |
|---|---|
| ゲームの編集 | [02_編集用ソース](02_編集用ソース/) と [結合順序.json](結合順序.json) |
| 型・依存関係の検査 | 02_標準版を検査.bat |
| 変数台帳・引数仕様書・依存関係図の生成 | 03_全構成の資料を更新.bat → 03_開発資料 |
| 全構成のテストと出力 | 04_全構成を作成・回帰試験.bat |
| 追加したソースを登録 | 05_結合順序に追加.bat |
| 検査結果・許可一覧 | 04_検査ログ と 05_依存許可一覧 |

コマンドの構成名は `default`（標準版）と `short`（短期戦版）です。追加した構成は指定した英数字の名前で出力されます。短期戦版はサンプルに含まれます。旧版から移行する場合は新しいフォルダーに展開し、ソース、結合順序、依存許可一覧、テストを対応する場所に移してください。

マップやサーバー設定は各ゲームで別途用意してください。Builder は Portal へ自動送信しません。

## English guide

An independent, unofficial BF6 Portal TypeScript project template. It combines ordered TypeScript fragments into one script.ts and emits a separate strings.json. It works offline with Node.js 24 LTS, the bundled TypeScript 5.9.3 and a separately installed EA Portal SDK (tested with 2.1.3.0). No Git, npm install, or AI subscription is required.

Select **Use this template → Create a new repository** on GitHub to start a project in your own repository.

## Generated documentation

Run **03_全構成の資料を更新.bat** or `node 92_BuildTools/build.cjs docs` to refresh all profiles without running game tests or updating 01_Portal投入用. Check and Build regenerate the selected profile. Verify refreshes every profile. Open the Markdown files on GitHub for clickable source lines and Mermaid diagrams.

| Report | Contents |
|---|---|
| [Variable register](03_開発資料/標準版/01_変数台帳.md) | Declaration, scope, type, initializer, read and write sites |
| [Parameter reference](03_開発資料/標準版/02_引数仕様書.md) | Functions and methods, ordered arguments, types, optional/標準版/rest parameters, return type and call sites |
| [Dependency graph](03_開発資料/標準版/03_依存関係図.md) | Consumer to definition, referenced symbols, writes and example cycles |

Reports live in 03_開発資料/PROFILE. They describe successfully type-checked source before contract validation and tests. A failed type check leaves the previous reports in place. Commit updated reports alongside source. Review initializers and default values before sharing. Static analysis cannot resolve every runtime callback, dynamic alias or mutation inside a method. Run `node 92_BuildTools/reports.test.cjs` for the documentation integration test.

## Start here

1. Extract to a writable folder. Set PORTAL_SDK to the folder containing tsconfig.json and code/types/mod/index.d.ts. Without this variable the builder checks ./sdk and then PortalSDK folders on the user's Desktop.
2. Run 00_環境を確認.bat, then 04_全構成を作成・回帰試験.bat. The included two-team example awards one point per enemy kill. The default profile ends at ten kills. The short profile adds Short.ts and ends at three.
3. For your own game run 06_新規プロジェクトを作成.bat. Open the new sibling PortalGame folder, run 00_環境を確認.bat, edit 02_編集用ソース/Main.ts and 91_回帰テスト/start.cjs, then run 01_標準版を作成.bat. New projects contain the tools, compiler and one event with a smoke test. The SDK stays separate.
4. Only after a successful build, import 01_Portal投入用/標準版/script.ts and 01_Portal投入用/標準版/strings.json in the matching Portal fields. Back up any previous content first. Configure maps, spawning and match settings separately. The builder does not connect to Portal.

## CLI

Run from the project root. Windows batch launchers also accept --no-pause.

```
node 92_BuildTools/build.cjs new MyGame
node 92_BuildTools/build.cjs setup
node 92_BuildTools/build.cjs order
node 92_BuildTools/build.cjs check default
node 92_BuildTools/build.cjs lock default
node 92_BuildTools/build.cjs build default
node 92_BuildTools/build.cjs verify
node 92_BuildTools/build.cjs line 12 default
```

- order (05_結合順序に追加.bat) appends unregistered TypeScript files to default in sorted order. Review initialization order manually. Register renames, deletions and optional profiles directly in 結合順序.json. Each profile lists paths under 02_編集用ソース. Use UTF-8, forward slashes and no whitespace or # in source paths. Keep each file syntactically complete. All fragments share a scope. Only modlib imports and exported SDK event functions are supported. All profiles share 02_編集用ソース/strings.json.
- check validates strict types, event compatibility and dependencies without updating 01_Portal投入用. New projects start with an empty dependency contract. For example, adding a call from Main.ts to a helper in Rules.ts produces a NEW entry. Inspect 04_検査ログ/標準版/dependencies.txt and dependency-errors.txt before using lock to replace 05_依存許可一覧/標準版.txt. Exclamation marks indicate writes. UNUSED denotes stale permissions. Repeat for each profile. A missing contract blocks a build.
- build also runs 91_回帰テスト/*.cjs, then writes 01_Portal投入用/PROFILE. verify runs all profiles. A failed command can leave old output on disk. Test modules export an optionally async function taking {load, profile, script, strings}. Use load(mockMod, mockModlib) to obtain event handlers. No tests produces a warning. Run only trusted code.
- line maps a generated line to its original file using 04_検査ログ/PROFILE/built-lines.json. Each file ends with a separator line. Other reports include public-api.txt, graph.dot for Graphviz, and cycles.txt. Cycles are warnings. Static analysis cannot resolve every dynamic mutation. Offline tests do not establish live server behavior or Portal acceptance.

[Third-party notices](THIRD-PARTY.md)

## License

[MIT License](LICENSE) © 2026 LabWLM. [TypeScript](THIRD-PARTY.md) · Apache-2.0.
