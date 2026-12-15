# AP 化学知识图谱 · 多 Agent 协作试点

2026-12-15 · 已确认实施 · 仅适用于 [ap-chem-unit8-graph](https://github.com/MSA-Pioneers-Alliance/ap-chem-unit8-graph)

## 1. 目标与起点

Blue 交付一个目标，主 Agent 拆分任务、组织并行执行、复核证据并汇报。队友可以通过 GitHub 接手任务。首轮用协作规则和自动测试本身做一次真实演练，网站内容、题目答案、学习记录格式和现有发布地址保持不变。

基线为 [v1.0.0 的提交 26dd6eb](https://github.com/MSA-Pioneers-Alliance/ap-chem-unit8-graph/commit/26dd6eba002ff4039ba69b68fe8ed4af38c2a8a0)。本地与远端一致。4 位管理员，main 未保护，Pages 从 main 根目录发布。检查时无开放 Issue，只有 Pages 部署流程。干净副本运行 npm run verify，11 项逻辑测试和 12 组浏览器检查通过。两个只读 Agent 已分别审查文件分工和构建流程，主 Agent 已复核。

## 2. 方案选择

| 路径 | 收益 | 代价与决定 |
|---|---|---|
| 仅在单次对话中并行 | 准备快 | 队友难以接手，限于临时分析 |
| GitHub 记录任务，主 Agent 在会话中调度 | 任务可交接，范围和验收可追溯 | 需要维护 Issue 和 PR，采用此方案 |
| 常驻调度服务自动领取任务 | 可在无人在线时持续执行 | 需要独立运行环境、凭据管理、费用上限和失败恢复，留到试点后评估 |

只试点本仓库。暂不扩展到其他项目，不安装常驻程序，不改变成员权限，不新增学生功能。

## 3. 协作白板

```mermaid
flowchart TD
    Owner["Blue 与队友 · 确定目标和验收标准"] --> Lead["主 Agent · 拆分任务与依赖"]
    Lead --> Issue["GitHub Issues · 负责人、范围、状态和证据"]
    Issue --> A["Agent A · 规范和模板"]
    Issue --> B["Agent B · 自动测试"]
    A --> Merge["主 Agent · 合并差异、统一构建、提交草稿 PR"]
    B --> Merge
    Merge --> Test["Actions · 干净构建与测试"]
    Merge --> Audit["只读 Agent · 复核差异与验收证据"]
    Test --> Gate{"检查通过且独立复核通过？"}
    Audit --> Gate
    Gate -->|否| Lead
    Gate -->|是| Human["另一名有写权限的队友批准 PR"]
    Human --> Main["合入 main · Pages 部署"]
    Main --> Check{"线上内容符合预期？"}
    Check -->|是| Done["回填证据，关闭 Issue"]
    Check -->|否| Fix["重开任务，修复或回退"]
    Fix --> Lead
```

主 Agent 是 Blue 的唯一调度入口。AI 审查意见写入 PR，不代替 GitHub 中另一名队友的批准。同一账号启动的多个 Agent 仍共用同一身份。无人可审时保留待审 PR，明确报告等待事项。

## 4. 任务、文件与交接约定

**唯一任务记录**使用 GitHub Issue。一个任务一位负责人，一名验收人。Issue 记录目标、优先级、基线提交、依赖、可写路径、禁止改动、验收步骤、结果证据及下一步。Agent 用角色和任务号标识，负责人使用真实的 GitHub 协作者账号。

| 状态 | 进入条件 |
|---|---|
| 需求池 | 目标已提出 |
| 待开发 | 范围、依赖、验收和负责人已明确 |
| 开发中 | 主 Agent 已登记工作区、分支和基线 |
| 待验收 | 已回传差异和测试证据，含等待部署的任务 |
| 已上线 | 线上地址、部署结果和提交均已核实 |

阻塞单独加标记并注明原因与解锁条件。初期使用状态标签。若有 Projects 写权限，先查同名看板，复用或创建组织私有看板 MSA Pioneers · Development，仅关联试点 Issue，以看板状态替代状态标签，不重复维护。设计时 CLI 缺少 [Projects 所需权限](https://cli.github.com/manual/gh_project)，未确认是否已有看板。已申请 Projects 授权，授权前继续使用 Issues。

**派工与交接**：每个写入任务使用独立 worktree 和 codex/任务号-短名 分支，基于同一已确认提交。只读任务共享快照，结果分开保存。一个文件同一时刻只交一名写入者。执行者返回差异、验证命令、结果和未解决项。主 Agent 按路径核对后串行整合。换人前停止旧任务，核对基线、分支及未提交变更，将下一步写回 Issue。超范围需求先更新设计并确认。

**交付边界**：子 Agent 不推送、不合并、不改线上设置。主 Agent 在获准范围内统一提交，PR 写明关联 Issue、验证证据、影响和回退方式。用 Refs #编号 关联，线上核对后再关单。公开仓库只用虚拟学生，禁止上传真实学生数据、备份、凭据和本机路径。

## 5. 首轮实施与验收

| 步骤 | 谁负责、做什么 | 完成所需证据 |
|---|---|---|
| 1. 建立任务 | 主 Agent 记录当前设置，创建一张试点总单和 A、B 两张子任务，按第 4 节选用 Issues 或看板 | 返回三个链接，子任务有互斥的文件范围和可重复的验收步骤 |
| 2A. 明确规则 | A 负责 AGENTS.md、引用它的 CLAUDE.md、Issue 表单、PR 模板和协作指南 | 逐项检查模板可填写、所有链接可打开、规则只有一份，文件无越界 |
| 2B. 自动检查 | B 仅负责 .github/workflows/verify.yml，在面向 main 的 PR 运行只读检查 | Python 3.12、Pillow、Node 24、npm ci、Chrome 就绪。清除 AP_GRAPH_HTML 覆盖，先检查 git ls-files --error-unmatch index.html，再运行 npm run verify。无需发布密钥 |
| 3. 集成与独立审查 | 主 Agent 负责 README、集成分支和草稿 PR。独立 Agent 对照验收清单复查 | 两个分支无冲突，提交未改变 src/ 和 index.html。PR 中测试通过，故意漏构建和漏跟踪的隔离负例均被拒绝，记录检查名称和运行链接 |
| 4. 人工批准与保护 | 先取得另一名有写权限队友的批准，确保能完成首轮合并。确认有效的检查名后再配置 main 保护，要求 PR、1 人批准、检查通过、解决讨论、管理员同样适用，禁止强推和删除 | 读取保护配置核实各项，保留批准与成功检查链接。无独立审阅者或检查未产生时暂停该步骤，避免锁住发布 |
| 5. 线上验收 | 由授权集成人合并，主 Agent 核查 Pages，回填 Issue 并汇报 | 线上 HTTP 200，下载网页与 main 的 index.html 一致，首页、练习和题图可用。三张任务单附证据后关闭 |

2A 与 2B 同步进行。正式变更归入一个集成 PR，主 Agent 管理生成文件。验证失败退回原负责人，不削弱断言。首轮保留 Pages 当前发布源，后续可单独评估只部署构建产物。

## 6. 风险、回退与实施边界

- 生成文件冲突时先合并源码，由集成人重建 index.html，禁止手工拼接。多单元都写入 curriculum.mjs 时，由一名集成人统一写入，其他人提交独立材料。
- 自动检查漏报风险已在临时副本复现。只改 CSS 后重建会触发网页差异。移除网页跟踪后，单独运行 git diff 可能误通过，跟踪检查可拦截。
- PR 提交者和独立审阅者必须分开。参见 [GitHub 合并保护](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)及[审查规则](https://docs.github.com/en/pull-requests/reference/pull-request-reviews)。若 CI 或审核无法满足，保持任务待验收并明确报告。
- 发布回归时通过修复 PR 撤销问题提交，再核对部署结果。设置异常时对照实施前快照，只恢复本次调整的设置，保留问题记录及历史标签。
- 已确认按第 5 节分步实施。首次启用分支保护前必须有另一位队友批准并验证检查可用。若实际情况需要改变范围，先更新方案。
