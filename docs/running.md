# 构建、测试与运行

仓配错发分析与简报复核原型。所有站点、制度和样本均为模拟。建议先用当前版本的 Chrome 或 Edge 打开 ZhiCang.html。离线演示不需要安装依赖或配置密钥。

## 重新生成演示文件

使用 Python 3.10 或以上版本及 Node.js 18 或以上版本。所有命令均在仓库根目录运行。Windows 可将 python3 替换为 py -3。

```sh
python3 build.py
python3 tests/browser_test.py
node tests/evaluate.js
node tests/replay.js
python3 tests/test_service.py
python3 tests/check_annotations.py
node lab/score.js
python3 lab/guide.py
python3 lab/build_trial.py
```

- 浏览器复测使用 tests/自动复测.html。它在独立 iframe 中操作打包页面，替换本地存储和下载，页面最上方显示所测 HTML 的 SHA-256 前缀。请使用“保存本次结果 JSON”另存记录。tests/复测结果_v1.2.json 是本次实测结果。
- 测试结果分列。固定问答的对照策略采用件数排序，仍保留原始权限和输入检查。tests/replay.js 用相同随机种子复现 120 组变化台账。开发问答、服务测试和界面测试不能合计推算线上准确率。
- lab/guide.html 展示工具调用记录和成本测算，并可跳转至仓库根目录的工作台。
- 修改规则或数据后，重新运行构建和复测。当前的题单、原始日志和答案以附带模拟台账为准，修改前先另存副本。

## 本机服务

```sh
python3 start.py --role hq
python3 start.py --role site:甲站
python3 start.py --role summary
```

每次任选一个身份运行，退出按 Ctrl+C。服务只监听本机地址，默认端口为 8765。站点和周报视角只返回对应范围的记录。该示例未实现企业账号登录、服务器审计或多租户隔离。

## 模型联调与可复核证据

lab/prompts.json 记录十道开发问题及验收目标。lab/relay.json 为本次对话通过终端中继选取工具参数产生的调用日志，含问题、公开参数、工具返回和最终计划。题单对设计者可见。九题由会话逐轮选择，M08 在调用模型前停止。lab/agent_relay.py 保留当时的工具代码，lab/core_v11.js 保留修订前离线规则。lab/score.js 向计算层传入工具计划，生成 lab/comparison.json，不包含浏览器额外判定和降级。人工重现中继可运行下列命令，按编号逐轮提交 JSON 对象，结构为“编号对应工具名和参数构成的二元数组”。暂不调用外部服务。

```sh
python3 lab/probe.py --out new_relay.json
node lab/score.js new_relay.json new_scores.json
```

可选独立端点只应使用允许外发的模拟数据。使用环境变量 ZC_URL 配置兼容 Chat Completions 工具调用的完整 URL，ZC_MODEL 指定模型，必要时在本机设置 ZC_KEY。不得把凭据写入本目录。仅支持 HTTPS 或本机回环 HTTP。服务模式需要运行 python3 start.py --model 并在页面勾选授权。独立测试命令如下，明确启用后会向配置的端点发送问题、权限范围及相关模拟数据，可能发生费用。

```sh
python3 lab/probe.py --api --out api_run.json
node lab/score.js api_run.json api_scores.json
```

独立模式使用当前 agent.py，不以本地规则填补失败。在 api_run.json 逐题核对 error 和 events。无调用的前置拦截应与模型调用表现分开。当前版本没有独立厂商 API 实测。

## 独立试用

只给参与者发送 lab/trial.html 的独立副本。主持人判定要点见 tests/acceptance/真人试用/主持记录.md。任务页只在内存中记录，下载后由参与者决定是否分享。取得同意后将记录放在单独的 records 目录。运行 python3 lab/collect.py records received.csv，核对跳过提示和自由文本。请勿将参与者的原始反馈提交到此仓库。完成判定和交接还原由主持人填写。禁止把界面自检当作独立试用。

## 对应文件

- src/layout.html 与 src/app.js 负责页面和复核流程。src/core.js 负责计算、检索和范围检查。src/sheet.js 读取受限模板。
- data 目录包含模拟台账、知识规则和开发标注。tests/acceptance/样例数据 提供四份边界样例。
- 复核记录使用浏览器本地存储。演示结束后可按角色清理。禁止载入真实人员或客户敏感信息。
