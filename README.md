# Thinking in Chinese

Force DeepSeek Harness models to write their hidden reasoning (thinking) in Simplified Chinese.

## What it does

The bundle inserts one Host plugin row. The plugin registers **one persistent system-prompt section** under a new section name, at `order: 1` — right after the deployment persona and before every tool instruction:

- The agent loop re-assembles the system prompt on every step, so the rule is in front of the model on every step.
- The section is part of the system prompt, not a conversation message: it does not enter the session history and cannot be dropped by compaction.
- A new section name is not shadowed by any agent preset, so the rule reaches every session, workspace, and subagent of the profile.
- Disabling the plugin removes the section immediately.

The default text asks for **Chinese reasoning and Chinese replies**. The reply-language clause is deliberate: every tested wording that authorized a non-Chinese reply (for example “the final answer follows the user's language”) made the model fall back to English reasoning even for plain English tasks. If you need replies in another language, override `text`, but expect the reasoning rule to weaken.

## Configuration

The plugin exports no schema and normalizes its own config. Override the inserted row in `cordis.patch.yml`:

```yaml
- id: thinking-in-chinese
  name: '@local/thinking-in-chinese'
  config:
    sectionName: thinking-in-chinese:reasoning-language  # must be unique per layer
    order: 1                                             # 0 = persona prefix, 10200 = persona suffix
    text: |-
      你的语言要求正文。
```

Invalid values fall back to the defaults instead of failing activation. A duplicate `sectionName` in one layer fails at activation, because the registry rejects duplicate section names. `interpolate` is disabled for this section, so `{{` in custom text is sent literally instead of failing as an unresolved prompt variable.

## Verified behavior

Verification was run against the DeepSeek Harness desktop profile with `deepseek-flash` (reasoning effort `high`). The numbers come from the committed `reasoning` blocks in each subagent's session log:

| Scenario | Reasoning block | Final reply |
| --- | --- | --- |
| Plain English task, default text at `order: 1` | 424 CJK chars, 0 English words (100% Chinese) | Chinese |
| Plain English task, default text at `order: 1` (second run) | 292 CJK chars, 1 English word (99.7% Chinese) | Chinese |
| English task that explicitly asks for “one short English sentence” | 0–4.5% Chinese (English) | English |
| English task, weaker text at `order: 20` | English | English |
| English task, rule that allows replies in the user's language | English | English |

The section is visible in the session log's `system/message` event, so you can confirm it reached a request without reading the model's hidden state. Disabling and re-enabling the row removed and restored the section immediately in testing.

## Cost and limits

- The rule is about 300 tokens and is part of every model request; unchanged steps hit the prompt cache.
- Language generation is probabilistic: the rule makes Chinese thinking the default and suppresses complete English sentences, but it is not a hard constraint and technical tokens stay in ASCII.
- **Explicit answer-language overrides win.** When the task explicitly demands an English (or other-language) reply, the model tends to reason in that language despite the system rule. No prompt-level decoupling tested in this session fixed that, and the model API exposes no thinking-language parameter. Install the plugin when you want Chinese thinking; keep tasks' answer-language demands for cases where a translated or English answer truly matters.
- Reasoning already generated before enabling the plugin is unchanged.
- Only one plugin should register a given section name in one layer.

## 中文说明

本插件让 DeepSeek Harness 中的模型在每一步推理时都使用简体中文进行内部思考。它注册一条常驻的系统提示 section（`order: 1`，紧跟人格设定），因此每一步都生效、不进入对话历史、也不会被上下文压缩丢弃，并且对该配置下的所有会话、工作区和子代理生效；停用插件后立即移除。

默认约束同时要求最终回复使用简体中文。这是实测后的取舍：只要允许“回复跟随用户语言”，模型就会重新用英文思考，即使任务是英文的也一样。如果你需要其他回复语言，可以覆盖 `text`，但强制效果会下降。

已知边界：当任务**明确要求用英文作答**时，模型会连同思考一起切回英文；模型 API 没有单独的“思考语言”参数，提示词层面无法完全解耦。配置、验证数据与注意事项见上方英文部分。
