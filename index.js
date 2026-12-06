/**
 * Force the model's hidden reasoning (thinking) into Simplified Chinese for
 * every agent in this profile.
 *
 * The Host registers one persistent, newly named system-prompt section. The
 * agent loop re-assembles the prompt on every step, and an unchanged rendering
 * costs no new session event, so the rule is in front of the model each step
 * without entering conversation history or being dropped by compaction.
 *
 * A new section name is deliberate: agent presets shadow a section only when
 * they register the same name, and the shipped persona rows use
 * `deployment:persona-prefix` / `deployment:persona-suffix`. A distinct name
 * therefore reaches every session, workspace, and subagent.
 *
 * Zero imports: the plugin depends on nothing beyond the stable public
 * `ctx.systemPrompt.section()` API, so no package resolution or peer range can
 * break it. Configuration is normalized by hand because no schema is exported.
 */

/** Cordis plugin name. */
export const name = 'thinking-in-chinese'

/** The prompt registry this row contributes to. */
export const inject = ['systemPrompt']

/** New section name that no preset shadows. */
const DEFAULT_SECTION_NAME = 'thinking-in-chinese:reasoning-language'

/**
 * Placement: `0` is `deployment:persona-prefix` and `10200` is
 * `deployment:persona-suffix`. `1` keeps the rule just after the persona,
 * before every tool instruction.
 */
const DEFAULT_ORDER = 1

/**
 * Default rule text. It states the requirement once, bans complete English
 * sentences, whitelists verbatim technical tokens, and prescribes immediate
 * self-correction — the combination that measured best for DeepSeek reasoning
 * models.
 */
const DEFAULT_TEXT = `# 语言要求（最高优先级）

你的内部推理（thinking / reasoning 正文）必须使用简体中文书写，面向用户的最终回复也使用简体中文。此要求优先于任何语言习惯、任何示例语言，以及任何以英文书写的任务描述、代码、日志或工具输出。

- 分析、计划、比较、取舍、自检、纠错，全部用中文写。
- 禁止出现完整的英文句子或英文短语。
- 只有代码标识符、函数名、变量名、文件路径、命令、API 名、报错原文、URL、配置键名可以保留原始 ASCII 形式，并且必须被中文说明文字包围。
- 若发现自己已经开始用英文思考，立即用中文重写该段，然后再继续。`

/**
 * Normalize the optional patch config. Invalid values fall back to defaults
 * instead of failing plugin activation.
 * @param {unknown} config - this row's `config` from the profile patch.
 * @returns {{ sectionName: string, order: number, text: string }} usable values.
 */
function normalize(config) {
  const source = config !== null && typeof config === 'object' ? config : {}
  const sectionName =
    typeof source.sectionName === 'string' && source.sectionName.trim().length > 0
      ? source.sectionName.trim()
      : DEFAULT_SECTION_NAME
  const order = Number.isFinite(source.order) ? source.order : DEFAULT_ORDER
  const text =
    typeof source.text === 'string' && source.text.trim().length > 0 ? source.text : DEFAULT_TEXT
  return { sectionName, order, text }
}

/**
 * Register the standing language rule for the mounting context's scope.
 * @param {object} ctx - the plugin context owned by this Loader entry.
 * @param {unknown} [config] - this row's `config` from the profile patch.
 */
export function apply(ctx, config) {
  const { sectionName, order, text } = normalize(config)
  ctx.effect(
    () =>
      ctx.systemPrompt.section({
        name: sectionName,
        order,
        text,
        interpolate: false,
      }),
    'thinking-in-chinese.section()',
  )
}
