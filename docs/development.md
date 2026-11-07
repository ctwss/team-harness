---
kind: tutorial
status: implemented
---
# 本地开发与验证

本教程构建双端静态演示。产品范围见 [demo.md](demo.md)，后续生产契约不属于当前运行服务。

## 前置条件

需要 Python 3.9+、Node 26.12.1 / npm 12.2.1，可选 Make。后台构建使用 pnpm 12.15.0、React 18.3.1、Vite 6.4.3、TypeScript 6.0.3，实际依赖与锁文件由 [后台模块](../apps/desktop/README.md)拥有。

DSH 参考检出为 /data/code/references/upstream/deepseek-ai/deepseek-harness，版本 0.2.1-rc.3，固定 revision 22ddee3792402c3e70ec5f86a63c3e3e895a2f60。构建检查 HEAD 和 tracked 工作树，版本变化或脏文件直接失败；不切换或修改参考仓库。

升级 DSH 时先核对参考工作树与远端版本，再更新 `apps/desktop/scripts/reference.mjs` 的 revision，通过当前项目的源码解析映射检查实际使用的框架接口；不在上游安装依赖或启动 Host。`scripts/collect_licenses.py` 从实际检出 HEAD 生成许可版本，构建产物中的 `reference.json` 与双端许可声明应对应同一 revision。升级后按影响执行严格类型、双端构建、启动与卸载、Markdown/控件及视觉回归，并将结果写入[验证记录](verification.md)。

桌面端单独消费 DSH 控件而未启动完整 `ui-theme` 插件，因此由启动入口调用上游 `installIconSprite`，让控件的 SVG `use` 引用可解析；图集随 Cordis 上下文卸载。该入口仅声明安装器实际消费的主题图标事件子集，不实现独立的主题服务；升级上游时同时核对此依赖及生命周期。

本机后台 `node_modules` 指向本维护检出专属的资源盘依赖目录 `/srv/k3s/dev-cache/deps/team-harness/desktop-6a7bbf7696d8823f/node_modules`，已退出失效的 Forma 演示依赖链接。该目录由 `apps/desktop/package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml` 的字节摘要共同标识，安装来源与指纹保存在其父目录的 `INSTALLATION.json`。其他工作树不共享此可写树，消费方继续只读使用；`verifyDepsBeforeRun: false` 保持脚本不隐式重装。

恢复依赖时，维护方先在资源盘新的空目录复制上述三个文件，核对宿主 pnpm 与项目声明一致，再在该空目录执行 `pnpm install --frozen-lockfile --ignore-scripts --ignore-pnpmfile --prefer-offline`，使用现有 pnpm store 和 copy 导入模式。安装成功后核对三个输入未变、所有直接依赖版本及 esbuild 原生执行，再切换已确认归属的链接；不在正在使用的链接目标上安装。本轮已验证这一独立安装与完整双端构建；忽略生命周期脚本后，esbuild 0.25.12 的打包二进制 transform 检查通过。输入变化时重新验证并建立新目录，不原地改写旧树或自动删除仍有消费者的依赖。新机器可直接在没有缓存链接的 `apps/desktop` 安装同一锁文件，资源位置遵循所在机器规范。

根目录 package.json/package-lock.json 锁定移动 GFM 解析及桌面 DSH Markdown 所需依赖。在根目录执行 `npm ci --ignore-scripts --no-audit --no-fund` 恢复独立依赖树；本轮已执行安装并完成双端构建。它与只读后台缓存分开，不向缓存链接或上游参考安装依赖。

移动 Web 构建使用 /opt/HBuilderX 中已有的 uniapp-cli-vite 编译器资源，JavaScript 入口统一由宿主 Node 26.12.1 执行。默认编译器版本 5.26，Web 输出 VDOM；工程开启 Vapor，原生编译后续验证。原生或完整 HBuilderX CLI 如需其捆绑运行时，应使用固定 SDK 的 Docker 镜像，不在宿主另装旧 Node。移动模块说明和入口见 [apps/mobile](../apps/mobile/README.md)。

浏览器回归需要 PATH 中可运行的 agent-browser 和 Chrome。本机已具备，验证脚本不自动下载浏览器或安装工具。

视觉对照还需要只读 Manus 参考预览 http://10.0.0.100:4173 可访问。其源码哈希由 packages/demo/visual/reference.json 固定，检查不会启动或修改参考服务。完整截图基线与比较范围见 [验证策略](testing.md#manus-视觉回归)。

## 构建和访问

进入 /data/code/personal/agents/team-harness，运行：

```sh
make build-demo
make serve-demo
```

build-demo 先保留本地运行依赖许可，再严格检查本项目源码、构建真实 DSH 插件 bundle、编译移动 Web，最后生成 dist/desktop 与 dist/mobile。dist 是本脚本拥有的可重建目录，每次构建更新其中的两个客户端；手工文件应放在源码中。

serve-demo 运行 Python 标准库静态服务，默认 0.0.0.0:3004。浏览器访问 /desktop/ 与 /mobile/。停止当前终端服务使用 Ctrl+C；不关闭其他项目服务。当前保留的预览进程及日志分别记录在 reports/preview-server.pid 与 reports/preview-server.log；后者仅记录本地静态访问。退出会话后仍需预览时，可由调用方将输出重定向到该日志并以独立进程启动，源码脚本不会注册系统服务。自定义端口可执行：

```sh
python3 scripts/serve_demo.py --host 0.0.0.0 --port 3004
```

局域网访问还需要主机防火墙允许入站 TCP 3004。本机已为 `10.0.0.0/24 → 10.0.0.100:3004` 添加 UFW 规则，标记为 `Team Harness LAN preview`，没有放行公网或关闭防火墙。更换主机时先检查其规则，启动脚本不会修改防火墙。停用此预览并回收网络访问时，删除这一条规则即可：

```sh
sudo ufw delete allow from 10.0.0.0/24 to 10.0.0.100 port 3004 proto tcp
```

排查访问失败时，分别检查监听地址、入站规则和来自其他设备的请求；服务器本机访问自己的局域网 IP 仍走本地网络路径，不能证明局域网入站已放行。

整个 dist 可复制到普通静态服务器。hash 路由不要求服务端 history fallback；两个客户端需保持 desktop、mobile 子目录名。运行不引用参考检出或源码目录。

## 验证

```sh
make check-fast
make typecheck
make verify-changed
make verify-changed-full
make verify-targeted SUITES="chat polish" VISUAL_SCOPE=conversation
make verify-smoke
make verify-demo
```

`make check-fast` 通常约十秒（受机器负载与类型检查影响），并行执行文档检查、确定性模型测试、UI 事件/选择器契约测试、增量验证映射/语法自测和桌面严格类型检查，是保存或提交前的内循环。

桌面类型检查只对交付源（`apps/desktop/src`、`packages/demo` 及平台面）提出严格错误；参考检出 `/data/code/references/upstream/deepseek-ai/deepseek-harness` 是只读、不带 `node_modules` 也不带 `lib/` 构建产物的上游源码，它的 `package.json` 里 `types` 指向不存在的文件，TypeScript 只能回退到非严格的 `src/*.ts`。解决办法是**联网取回已发布版本的声明文件**：`node scripts/fetch_reference_types.mjs` 按 `reference-types.lock.json` 从 npm 下载 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`mime` 的 tarball，校验 `sha512` 完整性后只解压 `*.d.ts` 到 `.reference-types/`（不入库，`--check` 在离线环境只核对版本与锁文件）。`typecheck.mjs` 优先使用这些声明，于是参考诊断从 **54 条降到 0 条**，而交付源仍是严格模式。诊断集合由 `apps/desktop/reference-diagnostics.json`（指纹 + 逐条 `path:line:code`）锁定，集合变化时 `make typecheck` 列出新增/消失条目并失败；明细写入 `apps/desktop/reports/reference-diagnostics.json`，原始文本在 `apps/desktop/reports/reference-types.log`。

本地模拟边界的登记与回归由 `python3 scripts/boundary_ledger.py --check`（`make check-fast` 的 `mock-boundaries` 门禁）负责：它解析[对话组件实施清单](conversation-ui-design.md)里声明“未接入/仍缺/待接入”的行，要求同一行也写清本地侧，按 `remote-service`／`sdk`／`commerce`／`platform`／`auth`／`scheduler`／`model`／`other` 分类，生成 `reports/summary/mock-boundaries.json`，并与 `scripts/fixtures/mock-boundaries.json`（行标签与指纹）比对；新增或消失边界必须复核后更新夹具，否则失败。这保证“哪些是模拟”这件事本身可回归，而不是散落在散文里。

参考对齐工具（开发侧，不入交付、不引用 `recovered/` 到运行时）：

```sh
python3 scripts/import_reference_tokens.py --check     # 参考 token 副本是否漂移（500 个变量）
python3 scripts/token_parity.py                        # 交付调色板 vs 参考 token 的值比对
python3 scripts/reference_oracle.py --state task       # 起参考演示、截图、导出节点规范
python3 scripts/delivery_snapshot.py --state task      # 用同一提取器抓交付状态
python3 scripts/spec_diff.py --reference reports/reference-oracle/task --delivery reports/delivery-snapshot/task
```

`reference_oracle.py` 只读 `/data/code/references/legacy/manus-source-recovery/recovered/app/dist`，缺目录或缺 playwright 时打印跳过并返回 0；`delivery_snapshot.py` 从 `dist/` 起临时服务。状态清单分别由 `scripts/fixtures/reference-states.json` 与 `scripts/fixtures/delivery-states.json` 拥有，`pair` 字段声明两侧同一内容状态。`spec_diff.py` 的结论只对**同内容状态**成立；页面级差异仅作诊断，组件级（同一 props、同一子树）才是验收单位。

交付侧规范冻结与回归：

```sh
make freeze-spec            # 审核后写入 tests/spec/<state>.json 与 manifest 的 sha256
make verify-spec            # 重新抓取交付状态并与冻结值逐属性比对，漂移则失败
```

`tests/spec/manifest.json` 记录每个状态的 `sha256`、节点数与视口；`--verify` 用与 `spec_diff.py` 相同的属性规则比较冻结值与实时渲染，输出 offender 与两侧独有节点。组件级对位由 `scripts/component_pairs.py` + `scripts/fixtures/component-pairs.json` 拥有：参考侧取 `recovered/gallery/dist` 里同名组件的预览节点，交付侧按类名与文本选点，只比组件自身拥有的样式面（尺寸、圆角、字号/行高/字重、内边距、前景背景、间距），不比文本与宽度。

`make verify-changed` 根据当前工作树相对 `HEAD` 的改动选择验证范围，默认并发上限为两个独立浏览器进程执行不同专项（`JOBS=3 make verify-changed` 可提高并行度，`JOBS=1` 可串行排查）。提交前检查整个分支可运行 `make verify-changed BASE=origin/main`。`--dry-run` 只输出计划，`--paths` 可模拟一组改动。不要在每个小修复后直接运行完整回归。

目标专项可显式执行，例如：

```sh
make verify-targeted SUITES="chat polish" VISUAL_SCOPE=conversation
```

`verify-targeted` 在独立浏览器会话中运行所列专项并写 reports/browser-targeted.json；指定 `VISUAL_SCOPE=conversation` 会自动加入视觉专项，并行时每个套件写独立的 browser-targeted-<suite>.json；作用域视觉只覆盖对话相关页面、主题和关键视口，完整视觉矩阵仍由 `verify-demo` 显式拥有。

docs-check 检查 Markdown 元数据、标题、围栏、JSON 示例、本地链接与锚点、索引可达性、参考快照及需求映射。支持 docs-only、design 和 implemented 状态；该元数据不代替行为证据。

test-demo 用可控时钟验证业务状态、重复处理、停止、失败重试、分享快照、能力限制、刷新恢复、重置和插件图错误，并运行双端 UI 事件转发、稳定选择器、共享完成态和后续建议草稿契约的快速静态检查。

`build-demo` 对影响构建的源码、根依赖文件、固定参考检出、Node/HBuilderX 关键版本和手工公共资源计算摘要，并校验 dist 输出清单后复用，约 0.3 秒（实测 0.29–0.39 秒）；构建先生成暂存目录，成功后原子替换 dist，失败不会暴露半成品。`TEAM_BUILD_FORCE=1 make build-demo` 可强制完整重建。

运行中的 `serve-demo` 直接读取 `dist`，因此默认构建会更新该共享预览。只需隔离验证时，在 `make check-fast` 成功后使用本轮专属目录并在结束时删除该目录：

```sh
task_build_dir="$(mktemp -d "${TMPDIR:-/tmp}/team-harness-verify.XXXXXX")"
trap 'rm -rf -- "$task_build_dir"' EXIT
TEAM_BUILD_OUTPUT="$task_build_dir/dist" TEAM_BUILD_SKIP_TYPECHECK=1 python3 scripts/build_demo.py
python3 scripts/verify_targeted.py --delivery "$task_build_dir/dist" --suite mobile-project
```

`TEAM_BUILD_OUTPUT` 必须是绝对目录，`--delivery` 只更改专项静态服务的读取目录；报告仍写入 `reports`。它只隔离最终交付目录，并不隔离构建过程：视觉资源、许可文件及 `reports/licenses.json`、桌面 `public` 和 `dist`、移动 `unpackage` 等仍在当前检出中生成或覆盖。因此不得在另一个构建或任务正在使用这些共享文件时并发执行；先核实使用方并协调，或在独立检出及其独立依赖中构建。使用共享预览时才构建默认 `dist`，浏览器和共享服务均不由上述验证关闭。

完整分片回归可复用同一隔离构建：`python3 scripts/verify_full_sharded.py --delivery "$task_build_dir/dist" --report-root "$PWD/reports/my-full-cycle" --jobs 3`。报告目录必须是 `reports/` 内尚不存在的新目录；基础流程和每个专项使用各自的子目录，视觉矩阵与下载文件也写入对应子目录。目录已存在、交付缺少构建印章及双端入口，或构建摘要与当前源码不符时直接失败，不清除已有报告；运行期间源码或输出变化也会令回归失败。不带这两个参数时保留原有默认行为。

提交前的 smoke 也可以使用同一隔离交付和独立报告目录，避免提前更新共享预览或覆盖其他检查的截图：`TEAM_BUILD_OUTPUT="$task_build_dir/dist" TEAM_VERIFY_DELIVERY="$task_build_dir/dist" TEAM_VERIFY_REPORT_ROOT="$PWD/reports/my-smoke" make verify-smoke`。报告目录必须位于项目 `reports/` 内；报告会记录实际交付路径和构建印章。

verify-smoke 与 verify-demo 都先执行 check-fast，再以已通过类型检查的状态构建；冷构建不会重复执行严格类型检查。verify-smoke 运行双端基础产品流、网络/控制台门禁、框架卸载与启动失败检查，跳过专项矩阵、故障恢复和冻结截图比较，报告写入 reports/browser-smoke.json；verify-demo 默认由 verify_full_sharded.py 并行运行 foundation、独立专项、故障恢复和完整 96 组视觉矩阵，聚合报告写入 reports/browser.json；需要复现单体串行流程时使用 verify-demo-serial。两者都通过独立 agent-browser 会话验证双端真实入口、操作、主题、尺寸、分享、下载、资源与销毁。等待具体状态，失败非零退出；截图写入 reports，脚本结束释放自己的浏览器和临时服务，不停止预览服务。它不验证真实 Agent、原生设备或生产授权。

完整档 verify-demo 还包含 96 个视觉组合与 24 张完整产品截图基线，详细报告写入 reports/manus-ui。旧首页卡片和动画样本不再属于当前验收；基线检查只读，不提供失败后自动覆盖操作，调整视觉规格需要先审阅差异，再明确更新对应基线及清单。

本项目严格类型检查与只读参考的 TS 诊断分开记录；参考代码的诊断不表示本项目通过了上游全量检查。已知限制和实际证据见 [验证记录](verification.md)。

## UI 迭代

执行 [UI 迭代闭环](testing.md#ui-迭代闭环) 时，先复用已确认的目标和设计规则，记录本轮组件族、状态、参考版本及验收条件，再修改实际 owner。默认代表流程与跨设备状态检查可直接运行：

```sh
make verify-ui
# 明确本轮证据目录时，路径相对于 reports/，不要重复加 reports 前缀。
make verify-ui UI_REPORT=ui-iteration/my-cycle/browser.json
```

该入口先执行 check-fast 和可复用构建，再串行运行 assistant-ui、ui-states、motion。它覆盖对话到成果修订的代表流程、导航面层、手机/平板状态与弹层生命周期；不是全量验收，也不自动调用外部参考。默认按 UTC 时间建立 reports/ui-iteration/<时间>/browser.json，截图归档到同目录 browser/screenshots，重复归档同名报告会拒绝覆盖。根据变化增补所属专项，映射见 [验证策略](testing.md#ui-迭代闭环)。

打开报告列出的截图逐项复核，把视觉判断与其范围写入同目录 report.md；机器报告的 visual_review 保持 pending，不由脚本自封已审阅。记录参考实机/源码证据、前后变化和剩余差异。动效有变化时另外采集关键帧或录屏。冻结基线比较仍使用 `make verify-targeted SUITES=visual VISUAL_SCOPE=conversation`（全局视觉规格用 full）；失败先查看差异，不自动覆盖 tests/visual/baseline。

本机通用技能可显式调用 `$ui-iteration`；技能仅承载方法，项目事实、命令和验证 owner 仍在仓库。只有文档/测试变化且构建输入未变时可复用 dist；直接运行 `scripts/verify_targeted.py` 前先确认构建摘要有效。

## 文档维护与失败处理

按 [文档索引](README.md)选择事实 owner，修改所属文档，再更新入链与需求验收。真实接口和页面变化在同一改动中更新模块 README 与检查；不要创建占位文件满足链接检查。

参考版本错误先核实预期组合，不自动 checkout。端口占用使用其他明确端口或停止自己拥有的旧服务，不接管现有演示。依赖缺失恢复本项目工具链，不安装进参考仓库。本地演示数据与真实账户无关，设置中的重置只影响当前浏览器数据。

