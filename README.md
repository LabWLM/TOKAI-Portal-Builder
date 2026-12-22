# TOKAI Portal Builder 1.1.0

[日本語マニュアル](README-ja.md)

An independent, unofficial BF6 Portal TypeScript project template. It combines ordered TypeScript fragments into one script.ts and emits a separate strings.json. It works offline with Node.js 24 LTS, the bundled TypeScript 5.9.3 and a separately installed EA Portal SDK (tested with 2.1.3.0). No Git, npm install, or AI subscription is required.

Select **Use this template → Create a new repository** on GitHub to start a project in your own repository.

## Generated documentation

Run **Docs.bat** or `node tools/build.cjs docs` to refresh all profiles without running game tests or updating dist. Check and Build regenerate the selected profile. Verify refreshes every profile. Open the Markdown files on GitHub for clickable source lines and Mermaid diagrams.

| Report | Contents |
|---|---|
| [Variable register](docs/default/variables.md) | Declaration, scope, type, initializer, read and write sites |
| [Parameter reference](docs/default/parameters.md) | Functions and methods, ordered arguments, types, optional/default/rest parameters, return type and call sites |
| [Dependency graph](docs/default/dependencies.md) | Consumer to definition, referenced symbols, writes and example cycles |

Reports live in docs/PROFILE. They describe successfully type-checked source before contract validation and tests. A failed type check leaves the previous reports in place. Commit updated reports alongside source. Review initializers and default values before sharing. Static analysis cannot resolve every runtime callback, dynamic alias or mutation inside a method. Run `node tools/reports.test.cjs` for the documentation integration test.

## Start here

1. Extract to a writable folder. Set PORTAL_SDK to the folder containing tsconfig.json and code/types/mod/index.d.ts. Without this variable the builder checks ./sdk and then PortalSDK folders on the user's Desktop.
2. Run Setup.bat, then Verify.bat. The included two-team example awards one point per enemy kill. The default profile ends at ten kills. The short profile adds Short.ts and ends at three.
3. For your own game run NewProject.bat. Open the new sibling PortalGame folder, run Setup.bat, edit src/Main.ts and tests/start.cjs, then run Build.bat. New projects contain the tools, compiler and one event with a smoke test. The SDK stays separate.
4. Only after a successful build, import dist/default/script.ts and dist/default/strings.json in the matching Portal fields. Back up any previous content first. Configure maps, spawning and match settings separately. The builder does not connect to Portal.

## CLI

Run from the project root. Windows batch launchers also accept --no-pause.

```
node tools/build.cjs new MyGame
node tools/build.cjs setup
node tools/build.cjs order
node tools/build.cjs check default
node tools/build.cjs lock default
node tools/build.cjs build default
node tools/build.cjs verify
node tools/build.cjs line 12 default
```

- order (UpdateOrder.bat) appends unregistered TypeScript files to default in sorted order. Review initialization order manually. Register renames, deletions and optional profiles directly in order.json. Each profile lists paths under src. Use UTF-8, forward slashes and no whitespace or # in source paths. Keep each file syntactically complete. All fragments share a scope. Only modlib imports and exported SDK event functions are supported. All profiles share src/strings.json.
- check validates strict types, event compatibility and dependencies without updating dist. New projects start with an empty dependency contract. For example, adding a call from Main.ts to a helper in Rules.ts produces a NEW entry. Inspect logs/default/dependencies.txt and dependency-errors.txt before using lock to replace contracts/default.txt. Exclamation marks indicate writes. UNUSED denotes stale permissions. Repeat for each profile. A missing contract blocks a build.
- build also runs tests/*.cjs, then writes dist/PROFILE. verify runs all profiles. A failed command can leave old output on disk. Test modules export an optionally async function taking {load, profile, script, strings}. Use load(mockMod, mockModlib) to obtain event handlers. No tests produces a warning. Run only trusted code.
- line maps a generated line to its original file using logs/PROFILE/built-lines.json. Each file ends with a separator line. Other reports include public-api.txt, graph.dot for Graphviz, and cycles.txt. Cycles are warnings. Static analysis cannot resolve every dynamic mutation. Offline tests do not establish live server behavior or Portal acceptance.

[Third-party notices](THIRD-PARTY.md)

## License

[MIT License](LICENSE) © 2026 LabWLM. [TypeScript](THIRD-PARTY.md) · Apache-2.0.
