/**
 * Segment computation: pure functions folding session/projection data into
 * display views. Each segment returns null when its data is absent, so the
 * bar only ever shows live facts (and the manager UI can preview segments
 * that are currently hidden for lack of data).
 */

import type { SessionSummary } from '@deepseek-ai/dsh-api-session-controller/client'
import type { ChatNode, ChatSnapshot } from '@deepseek-ai/dsh-client-ui-chat/client'
import type { JobView } from '@deepseek-ai/dsh-jobs/view'
import type { SessionStatsProjection } from '@deepseek-ai/dsh-session-stats/client'
import type { TokenUsageProjection } from '@deepseek-ai/dsh-token-meter/client'
import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots'
import { modelConfigFor, type CostPrices, type StatusBarConfig, type SegmentId } from './config.ts'
import { formatCost, formatDuration, formatTokens, formatTokensPerSecond } from './format.ts'
import type { NS } from './locales.ts'
import type { HolidayCalendar, HolidayOverride } from './pricing-types.ts'
import { currentCalendars } from './holidays.ts'
import {
  holidayIndex,
  resolveBilling,
  type BillingReason,
  type DayFacts,
  type HolidayIndex,
} from './timezone.ts'
import {
  costBreakdown,
  stepCost,
  stepModel,
  type PricingContext,
  type SessionUsageClientState,
} from './session-usage-cost.ts'

export type StatusState = 'running' | 'idle' | 'error'

export interface SegmentView {
  id: SegmentId
  /** Status segment only: drives the leading state dot. */
  state?: StatusState
  text: string
}

/** Last model identity (projection first, node provider metadata as fallback). */
export interface ModelIdentity {
  provider: string
  model: string
}

export interface SegmentSource {
  /** Chat target snapshot: visible rows and the loaded Turn timeline. */
  chat: ChatSnapshot
  /** Session lifecycle facts the bar reads (both from the Session snapshot). */
  session: { running: boolean; lastAgentError: string | null }
  /** Messages still waiting for their own turn (composer inbox). */
  queueLength: number
  /** Whole-log projection; activity segments hide when the unit is absent. */
  stats: SessionStatsProjection | null
  usage: TokenUsageProjection | undefined
  /** Live generation rate from this plugin's client-side stream fold (absent while idle). */
  liveRate: number | undefined
  /** Last model identity from the host-side sessionModel projection. */
  sessionModel: ModelIdentity | undefined
  /** Per-model usage + per-step model map from the host sessionUsage projection. */
  sessionUsage: SessionUsageClientState | undefined
  jobs: readonly JobView[] | undefined
  summary: SessionSummary | undefined
  /** Wall-clock now (ticked by the bar while it renders sessionTime). */
  now: number
}

type T = TranslateNS<typeof NS>

/**
 * Materialized visible Chat rows, in render order. DSH 0.4 exposes per-key
 * readers instead of the removed `LegacyConversationSlice.nodes` array.
 */
function visibleChatNodes(chat: ChatSnapshot): ChatNode[] {
  const nodes: ChatNode[] = []
  for (const key of chat.order) {
    const node = chat.nodes.get(key) as ChatNode | undefined
    if (node !== undefined) nodes.push(node)
  }
  return nodes
}

/**
 * Every materialized assistant-step, including hidden content-free responses
 * (for example a step that only emitted tool calls). DSH 0.4 keeps those
 * steps out of `snapshot.order`, but they still carry provider usage and
 * provenance; iterate `nodes.values()` and restore seq order for history.
 */
function assistantSteps(chat: ChatSnapshot): Array<Extract<ChatNode, { kind: 'assistant-step' }>> {
  const steps: Array<Extract<ChatNode, { kind: 'assistant-step' }>> = []
  for (const node of chat.nodes.values()) {
    if (node.kind === 'assistant-step') steps.push(node as Extract<ChatNode, { kind: 'assistant-step' }>)
  }
  return steps.sort((left, right) =>
    (left.data.finalNode?.seq ?? left.anchorSeq) - (right.data.finalNode?.seq ?? right.anchorSeq))
}

/** Billed prompt-side tokens (the three disjoint buckets). */
export function billedInputTokens(usage: TokenUsageProjection): number {
  return usage.uncachedInputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
}

/**
 * Last model identity: the host `sessionModel` projection when served,
 * falling back to the last materialized assistant step's provider metadata
 * (including hidden tool-only steps).
 */
export function lastModel(
  chat: ChatSnapshot,
  sessionModel: ModelIdentity | undefined,
): ModelIdentity | null {
  if (sessionModel !== undefined && sessionModel.model !== null) return sessionModel
  const nodes = assistantSteps(chat)
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    const node = nodes[i]
    if (node === undefined) continue
    const providerMetadata = node.data.finalNode?.providerMetadata
    if (providerMetadata !== undefined) return providerMetadata
  }
  return null
}

/** Failed/retried attempts visible in the window (durable notices + turn errors). */
export function errorCount(chat: ChatSnapshot): number {
  let count = 0
  for (const node of visibleChatNodes(chat)) {
    if (node.kind === 'model-retry') count += node.data.attempts.length
    else if (node.kind === 'turn-error' || node.kind === 'turn-max-tokens') count += 1
  }
  return count
}

/** Live background jobs (running/stopping) for the session, if the mirror serves them. */
export function liveJobCount(jobs: readonly JobView[] | undefined): number {
  if (jobs === undefined) return 0
  let count = 0
  for (const job of jobs) {
    if (job.status === 'running' || job.status === 'stopping') count += 1
  }
  return count
}

/**
 * Total time the agent spent running this conversation: the summed span of
 * every turn (`turn/start` → `turn/end`), with an open turn measured up to
 * `now`.
 *
 * This is deliberately NOT "wall time since the first turn": turns are
 * sequential but not back-to-back, and a session left open between turns
 * (reading a reply, coming back an hour later) would otherwise inflate the
 * figure. Summing each turn's own span keeps idle time out while still
 * ticking every second during the running turn.
 */
export function agentRunMs(chat: ChatSnapshot, now: number): number | null {
  let total = 0
  let seen = false
  for (const turn of chat.timeline.turns.values()) {
    const start = turn.start
    if (start === undefined) continue
    seen = true
    total += Math.max(0, (turn.end?.time ?? now) - start.time)
  }
  return seen ? total : null
}

/**
 * Whether the loaded Chat snapshot still has live output or a running tool
 * call. DSH 0.4 no longer exposes `partial` / `runningCalls`; the same facts
 * now live on the visible `assistant-step` and `tool-call` rows.
 */
export function chatIsRunning(chat: ChatSnapshot): boolean {
  for (const node of visibleChatNodes(chat)) {
    if (node.kind === 'assistant-step' && node.data.status === 'running') return true
    if (node.kind === 'tool-call' && !('kind' in node.data.root)) return true
  }
  return false
}

/**
 * Fold every enabled segment into display views, in the user's configured
 * order. Segments whose data is absent drop out entirely.
 */
export function buildSegments(source: SegmentSource, config: StatusBarConfig, t: T): SegmentView[] {
  const views: SegmentView[] = []
  for (const id of config.segments) {
    const view = segmentView(id, source, config, t)
    if (view !== null) views.push(view)
  }
  return views
}

/**
 * Effective input/output/cache prices per 1M tokens for the current model,
 * straight from the user-maintained price book (each model has its own
 * prices and peak schedule). Returns null when the model has no entry —
 * the cost segment then hides instead of guessing.
 *
 * When the model's peak/off-peak billing is on, the peak/off-peak input,
 * cache-hit, and output prices replace the flat rates. Which tier applies is
 * decided by {@link resolveBilling}: a working day inside one of the model's
 * windows is peak, everything else — nights, weekends, holidays and 调休 rest
 * days — is off-peak. `reason` says which of those it was, for the badges.
 */
export function effectivePrices(
  model: ModelIdentity | null,
  cost: CostPrices,
  now: number,
  dayRules = true,
  calendars: readonly HolidayCalendar[] = [],
  overrides: readonly HolidayOverride[] = [],
  index?: HolidayIndex,
): {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  source: 'flat' | 'peak' | 'offpeak'
  reason: BillingReason | null
  day: DayFacts
} | null {
  const config = modelConfigFor(cost, model?.model)
  if (config === undefined) return null
  const lookup = index ?? holidayIndex(calendars, overrides)
  const billing = resolveBilling(config, lookup, now, dayRules)
  if (billing.tier === 'flat') {
    return {
      input: config.input,
      output: config.output,
      cacheRead: config.cacheRead,
      cacheWrite: config.cacheWrite,
      source: 'flat',
      reason: null,
      day: billing.day,
    }
  }
  const peak = billing.tier === 'peak'
  return {
    input: peak ? config.peakInput : config.offpeakInput,
    output: peak ? config.peakOutput : config.offpeakOutput,
    cacheRead: peak ? config.peakCacheRead : config.offpeakCacheRead,
    cacheWrite: config.cacheWrite,
    source: peak ? 'peak' : 'offpeak',
    reason: billing.reason,
    day: billing.day,
  }
}

/** Cost of one token-usage record at the given per-1M-token prices. */
export function costOfUsage(
  usage: { uncachedInputTokens: number; cacheReadTokens: number; cacheWriteTokens: number; outputTokens: number },
  prices: { input: number; cacheRead: number; cacheWrite: number; output: number },
): number {
  return (
    usage.uncachedInputTokens * prices.input
    + usage.cacheReadTokens * prices.cacheRead
    + usage.cacheWriteTokens * prices.cacheWrite
    + usage.outputTokens * prices.output
  ) / 1_000_000
}

/** One row of the usage-history table (provider-reported per-step usage). */
export interface UsageHistoryRow {
  seq: number
  time: number
  model: string | null
  input: number
  /** Cache-hit tokens of this step (priced at the model's cacheRead rate). */
  cacheRead: number
  /** Cache-write tokens of this step (priced at the model's cacheWrite rate). */
  cacheWrite: number
  output: number
  cost: number | null
}

/**
 * Recent per-step usage rows from settled assistant steps (including hidden
 * tool-only steps): the last nodes that carried provider-reported usage,
 * newest first. Each step's cost is priced with the model that ACTUALLY
 * produced that step (from the host `sessionUsage` fold, node provider
 * metadata as fallback), applying that model's own price-book entry (with
 * peak/off-peak) at the step's wall-clock time.
 */
export function usageHistory(
  chat: ChatSnapshot,
  state: SessionUsageClientState | undefined,
  cost: CostPrices,
  limit = 200,
  context?: PricingContext,
): UsageHistoryRow[] {
  const rows: UsageHistoryRow[] = []
  const nodes = assistantSteps(chat)
  for (let i = nodes.length - 1; i >= 0 && rows.length < limit; i -= 1) {
    const node = nodes[i]
    if (node === undefined) continue
    const finalNode = node.data.finalNode
    if (finalNode === undefined) continue
    const usage = (node.data.usage ?? finalNode.usage) as {
      inputTokens?: number
      cacheReadTokens?: number
      cacheWriteTokens?: number
      outputTokens?: number
    } | null | undefined
    if (usage === null || typeof usage !== 'object') continue
    const input = (usage.inputTokens ?? 0) + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0)
    const cacheRead = usage.cacheReadTokens ?? 0
    const cacheWrite = usage.cacheWriteTokens ?? 0
    const output = usage.outputTokens ?? 0
    if (input <= 0 && output <= 0) continue
    const model = stepModel(state, finalNode.seq, finalNode.providerMetadata)
    const costRow = stepCost(state, finalNode.seq, finalNode.providerMetadata, {
      inputTokens: usage.inputTokens ?? 0,
      cacheReadTokens: cacheRead,
      cacheWriteTokens: cacheWrite,
      outputTokens: output,
    }, cost, context)
    rows.push({
      seq: finalNode.seq,
      time: finalNode.time,
      model: model?.model ?? null,
      input,
      cacheRead,
      cacheWrite,
      output,
      cost: costRow,
    })
  }
  return rows
}

function segmentView(
  id: SegmentId,
  source: SegmentSource,
  config: StatusBarConfig,
  t: T,
): SegmentView | null {
  const { chat, session, queueLength, stats, usage, liveRate, jobs, summary, now } = source
  switch (id) {
    case 'status': {
      const running = session.running || chatIsRunning(chat)
      const failed = !running && session.lastAgentError !== null
      const state: StatusState = running ? 'running' : failed ? 'error' : 'idle'
      const text = running
        ? t('bar.status.running')
        : failed
          ? t('bar.status.error')
          : t('bar.status.idle')
      return { id, state, text }
    }
    case 'model': {
      const identity = lastModel(chat, source.sessionModel)
      return identity === null ? null : { id, text: identity.model }
    }
    case 'title': {
      const title = summary?.displayTitle
      if (!title) return null
      return { id, text: title.length > 24 ? `${title.slice(0, 24)}…` : title }
    }
    case 'workspace': {
      const cwd = summary?.cwd
      if (!cwd) return null
      const base = cwd.replace(/[\\/]+$/, '').split(/[\\/]/).pop()
      return { id, text: base ?? cwd }
    }
    case 'counts': {
      if (stats === null || stats.steps <= 0) return null
      return { id, text: t('bar.counts', { turns: stats.turns, steps: stats.steps }) }
    }
    case 'durations': {
      if (stats === null) return null
      const parts: string[] = []
      if (stats.llmMs > 0) parts.push(t('bar.llm', { duration: formatDuration(stats.llmMs) }))
      if (stats.toolMs > 0) parts.push(t('bar.toolCall', { duration: formatDuration(stats.toolMs) }))
      return parts.length === 0 ? null : { id, text: parts.join(' · ') }
    }
    case 'speeds': {
      if (stats === null) return null
      const parts: string[] = []
      if (stats.ttftSteps > 0) {
        parts.push(t('bar.ttftAverage', { duration: formatDuration(stats.ttftMs / stats.ttftSteps) }))
      }
      if (stats.decodeMs > 0) {
        parts.push(t('bar.decodeSpeed', {
          throughput: formatTokensPerSecond(stats.decodeTokens / (stats.decodeMs / 1_000)),
        }))
      }
      return parts.length === 0 ? null : { id, text: parts.join(' · ') }
    }
    case 'cacheHit': {
      if (usage === undefined) return null
      const denominator = billedInputTokens(usage)
      if (denominator <= 0) return null
      // Two decimals, capped at 99.99 — a 100% cache share still shows a
      // believable figure instead of implying no prompt tokens were billed.
      const percent = Math.min(99.99, usage.cacheReadTokens / denominator * 100).toFixed(2)
      return { id, text: t('bar.cacheHit', { percent }) }
    }
    case 'tokens': {
      if (usage === undefined) return null
      const input = billedInputTokens(usage)
      const output = usage.outputTokens
      if (input <= 0 && output <= 0) return null
      return { id, text: t('bar.tokens', { input: formatTokens(input), output: formatTokens(output) }) }
    }
    case 'tps': {
      const live = liveRate
      const decode = stats !== null && stats.decodeMs > 0
        ? stats.decodeTokens / (stats.decodeMs / 1_000)
        : undefined
      const rate = live ?? decode
      if (rate === undefined) return null
      return { id, text: t('bar.tps', { throughput: formatTokensPerSecond(rate) }) }
    }
    case 'sessionTime': {
      const elapsed = agentRunMs(chat, now)
      return elapsed === null ? null : { id, text: t('bar.sessionTime', { duration: formatDuration(elapsed) }) }
    }
    case 'cost': {
      if (source.sessionUsage !== undefined) {
        const breakdown = costBreakdown(source.sessionUsage, config.cost, now)
        if (breakdown !== null && breakdown.total > 0) {
          return { id, text: t('bar.cost', { cost: formatCost(breakdown.total, config.cost.currency) }) }
        }
        return null
      }
      // 以下为回退路径：客户端独立装配（无 host 投影）时保持原行为
      if (usage === undefined) return null
      const model = lastModel(chat, source.sessionModel)
      const prices = effectivePrices(model, config.cost, now, config.calendar.dayRules,
        currentCalendars(), config.calendar.overrides)
      if (prices === null) return null
      if (prices.input <= 0 && prices.cacheRead <= 0 && prices.cacheWrite <= 0 && prices.output <= 0) return null
      const total = costOfUsage(usage, prices)
      if (total <= 0) return null
      return { id, text: t('bar.cost', { cost: formatCost(total, config.cost.currency) }) }
    }
    case 'jobs': {
      const count = liveJobCount(jobs)
      return count <= 0 ? null : { id, text: t('bar.jobs', { count }) }
    }
    case 'queue': {
      const count = queueLength
      return count <= 0 ? null : { id, text: t('bar.queue', { count }) }
    }
    case 'errors': {
      const count = errorCount(chat)
      return count <= 0 ? null : { id, text: t('bar.errors', { count }) }
    }
    /* v8 ignore next -- closed SegmentId union */
    default: return null
  }
}
