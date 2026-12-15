# AP 化学 · Unit 8 酸与碱

[打开互动知识图谱](https://msa-pioneers-alliance.github.io/ap-chem-unit8-graph/)

第一次使用时，点击「体验示例进度」即可查看一个虚拟学生的错题、复习记录和待练题目。切回「学生 01」或新建学生后，可以登记自己的错题。

## 使用流程

1. 在「登记错题」选择试卷，填写错题号和未作答题号。只有确认其余题已批改正确，才会记录这些题的正确结果。
2. 在「知识图谱」选择需要复习的考点，阅读讲解并标记复习完成。
3. 在「复习与再练」完成新题，独立答对后点亮相应考点。点击题图可放大查看。
4. 在「学习记录」查看或撤销登记。

本单元有 10 个主题、25 个考点和 30 道题。其中 28 道可用于再练，覆盖 22 个考点。另有 2 道题的原始数据不一致，已暂停推送。

## 进度与答案

学习记录只保存在当前浏览器中，教师无法远程查看。更换设备或清除浏览器数据前，请先导出备份。备份包含当前浏览器中的所有学生记录，请妥善保管。

题库、答案和教师入口均可公开查看，适合练习和演示。下载本仓库的 `index.html` 后也可以离线使用。

## 团队协作

从 [任务列表](https://github.com/MSA-Pioneers-Alliance/ap-chem-unit8-graph/issues) 领取工作，按[协作指南](docs/collaboration.md)填写负责人、改动范围和验收步骤。使用 AI 时先阅读 [AGENTS.md](AGENTS.md)。[试点设计](docs/design/2026-12-15-multi-agent-pilot.md)记录分工与上线条件。

并行开发时，各分支提交自己负责的源码。集成人在同一份源码上统一生成网页并提交 PR。公开讨论和截图只使用虚拟数据，请勿附上真实学生信息或学习备份。

## 源码与版本

[发布版本与离线网页](https://github.com/MSA-Pioneers-Alliance/ap-chem-unit8-graph/releases) · [更新记录](CHANGELOG.md)

GitHub Pages 发布 `main` 根目录下的 `index.html`。每个正式版本都有独立的 Git 标签，便于下载、比较和回退。

| 文件 | 用途 |
| --- | --- |
| [curriculum.mjs](src/curriculum.mjs) | 主题、考点、题目映射与讲解 |
| [core.mjs](src/core.mjs) | 掌握判定、错题登记、推荐与记录校验 |
| [app.mjs](src/app.mjs)、[style.css](src/style.css) | 网页交互与布局 |
| [bank-extracted.json](src/bank-extracted.json)、[assets](src/assets) | 题目、答案和题图 |
| [source-manifest.json](src/source-manifest.json) | 原题来源与校验值 |
| [build.py](src/build.py) | 生成可离线打开的单文件网页 |

### 构建与检查

使用 Python 3.12、Node.js 24、npm 和 Google Chrome。在仓库根目录运行以下命令。构建需要的题图已随仓库提供，无需原始 PDF。

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
npm ci
npm run verify
```

`npm run verify` 会重新生成网页，检查脚本语法，运行逻辑测试和浏览器测试，并检查网页与当前提交是否一致。测试截图和模拟备份保存在本地的 `src/qa/`，不会提交。

### 发布与回退

1. 从最新的 `main` 创建工作分支，在 `src/` 修改源码或题目。直接编辑 `index.html` 的内容会在下次构建时被覆盖。
2. 依次运行 `npm run build`、`npm test` 和 `npm run test:browser`。由集成人核对变更，确保 PR 同时包含源码和对应的 `index.html`。正式发布新版本时再更新版本号与 `CHANGELOG.md`。
3. 在已提交的版本上运行 `npm run verify`。待 `verify-site` 通过、讨论解决、独立 Agent 复核完成，由获准的集成人合入 `main`。常规 PR 无需队友批准。核对线上页面后再关闭任务。正式发版时创建带注释的版本标签和 GitHub Release，附上同一版的 `index.html`。
4. 需要回退时，从最新的 `main` 创建修复分支，使用 `git revert` 撤销对应的发布提交并重新验证。保留历史标签，在新的修复版本中记录回退原因。
