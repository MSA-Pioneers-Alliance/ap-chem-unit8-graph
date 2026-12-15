# 团队协作示例

[统一规则](../AGENTS.md) · [构建环境与回退](../README.md) · [任务表单](../.github/ISSUE_TEMPLATE/task.yml) · [PR 模板](../.github/pull_request_template.md)

## 从目标拆成两项工作

以「建立协作流程，同时保持现有网站内容不变」为例。进入 Issues，选择「协作任务」，在总单中记录验收目标，再把 A 和 B 建为子任务。通过 Assignees 指定实际负责人。

| 工作 | 分支和工作区代号 | 交付 | 验收证据 |
| --- | --- | --- | --- |
| A · 协作规范 | `codex/2-collaboration` · A | 规则、指南、Issue 与 PR 模板 | 表单能解析，链接目标存在，差异仅含约定文件 |
| B · 自动检查 | `codex/3-verify` · B | `.github/workflows/verify.yml` | 只读检查运行链接，漏构建和漏跟踪负例结果 |
| 集成 | `codex/1-agent-pilot` · 集成区 | README、设计与两组变更 | 关联 `Refs #1`、`Refs #2`、`Refs #3`，附下述检查结果 |

## 验收集成提交

按 README 安装依赖后，在已提交的集成分支执行。以下基线仅用于本次协作试点。

```sh
git diff --name-status 26dd6eb HEAD
git diff --exit-code 26dd6eb HEAD -- src/ index.html
git ls-files --error-unmatch index.html
unset AP_GRAPH_HTML
npm run verify
```

第一条列出实际变更。第二条应无差异，第三条应输出 `index.html`。最后一条应通过构建、11 项逻辑测试和 12 组浏览器检查，生成网页与提交一致。

独立复核人检查文件范围和测试日志。在临时副本单独验证两种失败情形。修改样式却漏交重建网页时，构建结果比对应失败。移除网页的 Git 跟踪后，文件跟踪检查应失败。

## 交接与上线

交接时可以在原 Issue 这样写。

> 基线 26dd6eb，工作区 B，分支 `codex/3-verify`。原执行者已停止，工作树干净。自动检查通过，等待独立 Agent 复核。集成人核对最新提交、复核结论、讨论和授权范围。草稿保持待验收，获准后再合并。

部署后在合并提交上运行以下命令，网页下载失败或比对不一致时应停止关单。

```sh
(
  set -e
  page=$(mktemp)
  trap 'rm -f "$page"' EXIT
  status=$(curl -fsSL -o "$page" -w '%{http_code}' https://msa-pioneers-alliance.github.io/ap-chem-unit8-graph/)
  echo "HTTP $status"
  test "$status" = 200
  cmp "$page" index.html
)
```

打开首页，进入「复习与再练」，放大并关闭题图。把部署链接、提交号、HTTP 状态、比对及操作结果写回总单和相关子任务。
