---
kind: tutorial
status: implemented
---
# 本地开发与验证

本教程构建双端静态演示。产品范围见 [demo.md](demo.md)，后续生产契约不属于当前运行服务。

## 前置条件

需要 Python 3.9+、Node 24+，可选 Make。后台构建使用 pnpm 11.28.5、React 18.3.1、Vite 6.4.3、TypeScript 6.0.3，实际依赖与锁文件由 [后台模块](../apps/desktop/README.md)拥有。

DSH 参考检出为 /data/code/personal/forma/deepseek-harness，固定 revision d743267388641bc76f17c45ce8b4c231aed1d32c。构建检查 HEAD 和 tracked 工作树，版本变化或脏文件直接失败；不切换或修改参考仓库。

本机后台 node_modules 是指向既有演示依赖缓存的符号链接，仅用于读取。不要在该链接上运行实际安装。需要独立安装时，在没有此缓存链接的新副本中进入 apps/desktop，执行 pnpm install --frozen-lockfile；锁文件已生成并检查，独立依赖安装尚未在本轮验证。

根目录 package.json/package-lock.json 锁定移动 GFM 解析及桌面 DSH Markdown 所需依赖。在根目录执行 `npm ci --ignore-scripts --no-audit --no-fund` 恢复独立依赖树；本轮已执行安装并完成双端构建。它与只读后台缓存分开，不向缓存链接或上游参考安装依赖。

移动构建使用 /opt/HBuilderX 中已有的 uniapp-cli-vite 与内置 Node。默认编译器版本 5.26，Web 输出 VDOM；工程开启 Vapor，原生编译后续验证。移动模块说明和入口见 [apps/mobile](../apps/mobile/README.md)。

浏览器回归需要 PATH 中可运行的 agent-browser 和 Chrome。本机已具备，验证脚本不自动下载浏览器或安装工具。

视觉对照还需要只读 Manus 参考预览 http://10.0.0.100:4173 可访问。其源码哈希由 packages/demo/visual/reference.json 固定，检查不会启动或修改参考服务。完整截图基线与比较范围见 [验证策略](testing.md#manus-视觉回归)。

## 构建和访问

进入 /data/code/personal/team-harness，运行：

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
make docs-check
make test-demo
make verify-smoke
make verify-demo
```

docs-check 检查 Markdown 元数据、标题、围栏、JSON 示例、本地链接与锚点、索引可达性、参考快照及需求映射。支持 docs-only、design 和 implemented 状态；该元数据不代替行为证据。

test-demo 用可控时钟验证业务状态、重复处理、停止、失败重试、分享快照、能力限制、刷新恢复、重置和插件图错误。

verify-smoke 与 verify-demo 都先执行 build-demo、docs-check 与 test-demo。verify-smoke 运行双端基础产品流、网络/控制台门禁、框架卸载与启动失败检查，跳过专项矩阵、故障恢复和冻结截图比较，报告写入 reports/browser-smoke.json；verify-demo 再对刚生成的 dist 运行完整专项、96 组页面/主题/视口与 24 张基线，报告写入 reports/browser.json。两者都通过独立 agent-browser 会话验证双端真实入口、操作、主题、尺寸、分享、下载、资源与销毁。等待具体状态，失败非零退出；报告写入 reports/browser.json，截图写入 reports。脚本结束释放自己的浏览器和临时服务，不停止预览服务。它不验证真实 Agent、原生设备或生产授权。

同一入口包含 96 个视觉组合与 24 张完整产品截图基线，详细报告写入 reports/manus-ui。旧首页卡片和动画样本不再属于当前验收；基线检查只读，不提供失败后自动覆盖操作，调整视觉规格需要先审阅差异，再明确更新对应基线及清单。

本项目严格类型检查与只读参考的 TS 诊断分开记录；参考代码的诊断不表示本项目通过了上游全量检查。已知限制和实际证据见 [验证记录](verification.md)。

## 文档维护与失败处理

按 [文档索引](README.md)选择事实 owner，修改所属文档，再更新入链与需求验收。真实接口和页面变化在同一改动中更新模块 README 与检查；不要创建占位文件满足链接检查。

参考版本错误先核实预期组合，不自动 checkout。端口占用使用其他明确端口或停止自己拥有的旧服务，不接管现有演示。依赖缺失恢复本项目工具链，不安装进参考仓库。本地演示数据与真实账户无关，设置中的重置只影响当前浏览器数据。

