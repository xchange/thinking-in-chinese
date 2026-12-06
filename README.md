# Thinking in Chinese / 思考过程强制中文

[简体中文](#简体中文) | [English](#english)

---

## 简体中文

让 DeepSeek Harness 中的模型在隐藏的内部推理（thinking / reasoning）中强制使用简体中文。

### 功能

本插件插入一个 Host 插件行，向系统提示注册一条常驻 section。section 使用新的名字，`order` 为 `1`（紧跟部署人格设定，早于所有工具说明）：

- agent loop 每一步都会重新组装系统提示，因此规则每一步都在模型眼前；
- 它属于系统提示，不是对话消息：不进入会话历史，也不会被上下文压缩丢弃；
- 新 section 名不会被任何 agent preset 遮蔽，因此对该配置下的所有会话、工作区与子代理生效；
- 停用插件后，规则立即移除。

默认正文同时要求“思考使用简体中文、最终回复也使用简体中文”。这是实测后的取舍：只要措辞允许非中文回复（例如“最终回复跟随用户语言”），模型就会连思考一起退回英文，即使任务是英文的也一样。如果你需要其他回复语言，可以覆盖 `text`，但强制效果会下降。

### 安装

把本目录作为本地 bundle 安装到当前 profile，然后在「插件」页面启用。仓库本身没有构建步骤。

### 配置

插件不导出 schema，自行容错解析配置。在 `cordis.patch.yml` 中覆盖插入行：

```yaml
- id: thinking-in-chinese
  name: '@local/thinking-in-chinese'
  config:
    sectionName: thinking-in-chinese:reasoning-language  # 同一层必须唯一
    order: 1                                             # 0 = 人格前缀，10200 = 人格后缀
    text: |-
      你的语言要求正文。
```

非法值会回落到默认值，不会导致激活失败。同一层里重复的 `sectionName` 会在激活时报错，因为注册表拒绝重名 section。该 section 的 `interpolate` 已关闭，因此自定义 `text` 里的 `{{` 会按字面发送，不会被当成未解析的提示变量。

### 实测结果

在 DeepSeek Harness desktop 配置、`deepseek-flash`、reasoning effort 为 `high` 下验证。数字来自各子代理会话日志中已提交的 `reasoning` 块：

| 场景 | 思考内容 | 最终回复 |
| --- | --- | --- |
| 普通英文任务，默认正文，`order: 1` | 424 个中文字符，0 个英文词（100% 中文） | 中文 |
| 普通英文任务，默认正文，`order: 1`（第二次） | 292 个中文字符，1 个英文词（99.7% 中文） | 中文 |
| 明确要求“一句简短英文”的英文任务 | 0–4.5% 中文（英文） | 英文 |
| 较弱正文，`order: 20` | 英文 | 英文 |
| 规则允许回复跟随用户语言 | 英文 | 英文 |

section 会出现在会话日志的 `system/message` 事件里，因此无需读取模型隐藏状态就能确认规则已进入请求。停用再启用该行时，section 会立即移除并恢复。

### 成本与限制

- 规则约 300 token，随每次模型请求发送；未变化的步骤命中提示词缓存。
- 语言生成是概率性的：规则让中文思考成为默认、抑制完整英文句子，但不是硬约束，技术 token 仍保留 ASCII。
- **显式的作答语言要求会覆盖规则。** 当任务明确要求用英文（或其他语言）回复时，模型倾向于连思考一起切换到该语言，即使系统提示里有规则。本次测试没有找到提示词层面的解耦办法，模型 API 也没有“思考语言”参数。需要英文或翻译回复时，请保留任务的作答语言要求，并接受该场景下思考语言可能不固定。
- 启用前已经生成的推理内容不会改变。
- 同一层只应有一个插件注册同一个 `sectionName`。

---

## English

Force DeepSeek Harness models to write their hidden reasoning (thinking) in Simplified Chinese.

### What it does

The bundle inserts one Host plugin row, which registers a persistent system-prompt section. The section uses a new name and `order: 1` — right after the deployment persona and before every tool instruction:

- The agent loop re-assembles the system prompt on every step, so the rule is in front of the model on every step.
- The section is part of the system prompt, not a conversation message: it does not enter the session history and cannot be dropped by compaction.
- A new section name is not shadowed by any agent preset, so the rule reaches every session, workspace, and subagent of the profile.
- Disabling the plugin removes the section immediately.

The default text asks for **Chinese reasoning and Chinese replies**. This is a deliberate trade-off: every tested wording that authorized a non-Chinese reply (for example “the final answer follows the user's language”) made the model fall back to English reasoning even for plain English tasks. If you need replies in another language, override `text`, but expect the reasoning rule to weaken.

### Installation

Install this directory as a local bundle in the current profile, then enable it in **Plugins**. The repository has no build step.

### Configuration

The plugin exports no schema and normalizes its own config. Override the inserted row in `cordis.patch.yml`:

```yaml
- id: thinking-in-chinese
  name: '@local/thinking-in-chinese'
  config:
    sectionName: thinking-in-chinese:reasoning-language  # must be unique per layer
    order: 1                                             # 0 = persona prefix, 10200 = persona suffix
    text: |-
      Your language rule text.
```

Invalid values fall back to the defaults instead of failing activation. A duplicate `sectionName` in one layer fails at activation, because the registry rejects duplicate section names. `interpolate` is disabled for this section, so `{{` in custom text is sent literally instead of failing as an unresolved prompt variable.

### Verified behavior

Verification was run against the DeepSeek Harness desktop profile with `deepseek-flash` (reasoning effort `high`). The numbers come from the committed `reasoning` blocks in each subagent's session log:

| Scenario | Reasoning block | Final reply |
| --- | --- | --- |
| Plain English task, default text at `order: 1` | 424 CJK chars, 0 English words (100% Chinese) | Chinese |
| Plain English task, default text at `order: 1` (second run) | 292 CJK chars, 1 English word (99.7% Chinese) | Chinese |
| English task that explicitly asks for “one short English sentence” | 0–4.5% Chinese (English) | English |
| Weaker text at `order: 20` | English | English |
| Rule that allows replies in the user's language | English | English |

The section is visible in the session log's `system/message` event, so you can confirm it reached a request without reading the model's hidden state. Disabling and re-enabling the row removed and restored the section immediately in testing.

### Cost and limits

- The rule is about 300 tokens and is part of every model request; unchanged steps hit the prompt cache.
- Language generation is probabilistic: the rule makes Chinese thinking the default and suppresses complete English sentences, but it is not a hard constraint and technical tokens stay in ASCII.
- **Explicit answer-language demands override the rule.** When the task explicitly demands an English (or other-language) reply, the model tends to reason in that language despite the system rule. No prompt-level decoupling tested here fixed that, and the model API exposes no thinking-language parameter. If an English or translated answer truly matters, keep the task's answer-language demand and accept that the thinking language may vary.
- Reasoning already generated before enabling the plugin is unchanged.
- Only one plugin should register a given `sectionName` in one layer.
