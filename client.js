/**
 * Browser half of the dispatch board bundle.
 *
 * The board is a read-only view over the live Client stores the native
 * workspace, session and session-status surfaces already use. It adds no
 * cached copies of workspace/task data: every render derives from those
 * snapshots. The only plugin-owned state is the highlighted workspace and the
 * one-shot "this conversation was opened from the board" navigation token.
 */
window.__ModuleLoader__.load({
  id: 'dsh-dispatch-plugin',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useState } = React

    const NS = 'dispatchBoard'
    const PANEL_ID = 'dispatch-board'
    const RETURN_ID = 'dispatch-return'
    const UNGROUPED_ID = '__dispatch_ungrouped__'
    const CLOCK_TICK_MS = 30000

    const en = {
      'panel.title': 'Dispatch board',
      'header.eyebrow': 'Live workspace operations',
      'header.title': 'Dispatch board',
      'header.subtitle': 'See the live state of every workspace and task at a glance. Select a workspace to see all its tasks and jump straight into a conversation.',
      'header.realtime': 'Live sync',
      'header.realtimeHint': 'Kept in step with native workspaces, sessions, and status streams',
      'overview.aria': 'Global task overview',
      'overview.runningLabel': 'Running now',
      'overview.runningUnit': 'tasks',
      'overview.live': 'Active',
      'overview.calm': 'All quiet',
      'overview.waitingNote': '{n} more tasks waiting for input',
      'overview.noWaitingNote': 'Nothing is waiting for input',
      'overview.workspaces': 'Workspaces',
      'overview.tasks': 'Total tasks',
      'overview.waiting': 'Waiting for input',
      'overview.archived': 'Archived',
      'workspaces.eyebrow': 'Workspace overview',
      'workspaces.title': 'Workspaces',
      'workspaces.count': 'Total: {n}',
      'workspaces.emptyTitle': 'No workspaces yet',
      'workspaces.emptyHint': 'Add or create a workspace in the sidebar; it will appear here immediately.',
      'workspace.ordinal': 'Workspace {n}',
      'workspace.untitled': 'Untitled workspace',
      'workspace.defaultName': 'Default workspace',
      'workspace.runningBadge': '{n} running',
      'workspace.idleBadge': 'Nothing running',
      'workspace.selected': 'Selected',
      'workspace.taskUnit': 'tasks',
      'workspace.statusBreakdown': 'Task status breakdown',
      'workspace.statusBreakdownHint': 'Status tags can overlap, so per-status counts may add up to more than the task total.',
      'workspace.recent': 'Last activity {time}',
      'workspace.noActivity': 'No activity yet',
      'workspace.viewTasks': 'View tasks',
      'workspace.selectAria': 'View workspace "{name}": {total} tasks, {active} running',
      'actions.workspaceMenu': 'Workspace actions: {name}',
      'actions.taskMenu': 'Task actions: {title}',
      'actions.newSession': 'New session',
      'actions.pin': 'Pin session',
      'actions.unpin': 'Unpin session',
      'actions.archive': 'Archive session',
      'actions.unarchive': 'Unarchive session',
      'ungrouped.eyebrow': 'Not in a workspace',
      'ungrouped.kicker': 'Ungrouped',
      'ungrouped.title': 'Ungrouped tasks',
      'ungrouped.description': 'These tasks still appear under Ungrouped in the sidebar and stay in sync with it.',
      'ungrouped.selectAria': 'View ungrouped tasks: {total} tasks, {active} running',
      'tasks.eyebrow': 'Selected workspace',
      'tasks.title': 'Tasks',
      'tasks.context': '{name} · {n} tasks',
      'tasks.sortHint': 'Newest activity first',
      'tasks.clear': 'Clear selection',
      'tasks.emptyNoSelection': 'You have not selected a workspace. Select one above to view its tasks.',
      'tasks.emptyNoSelectionHint': 'Choose any workspace card above to see its tasks and open a conversation.',
      'tasks.emptyNoTasks': 'This workspace has no tasks yet',
      'tasks.emptyNoTasksHint': 'Start a conversation in this workspace from the sidebar and it will appear here automatically.',
      'task.untitled': 'Untitled task',
      'task.sessionId': 'Session ID',
      'task.openAria': 'Open task "{title}". Current status: {status}',
      'task.open': 'Open conversation',
      'task.pinned': 'Pinned',
      'task.subagentsRunning': '{n} running subagent(s)',
      'task.clockTitle': 'Last activity: {time}',
      'status.running.label': 'Running',
      'status.running.short': 'Running',
      'status.approval.label': 'Awaiting approval',
      'status.approval.short': 'Approve',
      'status.question.label': 'Awaiting answer',
      'status.question.short': 'Answer',
      'status.plan-review.label': 'Plan awaiting review',
      'status.plan-review.short': 'Plan',
      'status.interaction.label': 'Awaiting input',
      'status.interaction.short': 'Input',
      'status.failed.label': 'Failed',
      'status.failed.short': 'Failed',
      'status.unread.label': 'Completed · unread',
      'status.unread.short': 'Unread',
      'status.idle.label': 'Completed',
      'status.idle.short': 'Done',
      'status.archived.label': 'Archived',
      'status.archived.short': 'Archive',
      'time.now': 'just now',
      'time.minutes': '{n} min ago',
      'time.hours': '{n} hr ago',
      'time.days': '{n} d ago',
      'time.months': '{n} mo ago',
      'time.years': '{n} yr ago',
      'time.unknown': 'Unknown time',
      'loading.title': 'Syncing live workspace data…',
      'loading.hint': 'Waiting for the workspace and task lists.',
      'loading.errorTitle': 'Live data is temporarily unavailable',
      'loading.errorHint': 'Refresh the page or reopen the dispatch board in a moment.',
      'footer.source': 'Live from DSH workspace, session, and status streams. Tasks include archived and ungrouped items, and exclude blank or subagent sessions.',
      'footer.statusNote': 'Status tags can overlap (for example, Running and Awaiting approval may appear together), so per-status counts may add up to more than the task total.',
      'return.label': 'Return to dispatch board',
    }

    const zh = {
      'panel.title': '调度台',
      'header.eyebrow': '实时工作区调度',
      'header.title': '调度台',
      'header.subtitle': '一眼看清每个工作区与任务的实时状态。选中工作区后，查看其中全部任务，并可直接进入对话。',
      'header.realtime': '实时同步',
      'header.realtimeHint': '与原生工作区、会话及状态流保持一致',
      'overview.aria': '全局任务概览',
      'overview.runningLabel': '当前正在运行',
      'overview.runningUnit': '个任务',
      'overview.live': '运行中',
      'overview.calm': '当前空闲',
      'overview.waitingNote': '另有 {n} 个任务正在等待交互',
      'overview.noWaitingNote': '没有等待交互的任务',
      'overview.workspaces': '工作区',
      'overview.tasks': '任务总数',
      'overview.waiting': '等待交互',
      'overview.archived': '已归档',
      'workspaces.eyebrow': '工作区总览',
      'workspaces.title': '工作区',
      'workspaces.count': '共 {n} 个',
      'workspaces.emptyTitle': '还没有工作区',
      'workspaces.emptyHint': '请先在左侧添加或创建工作区，添加后会立即显示在这里。',
      'workspace.ordinal': '工作区 {n}',
      'workspace.untitled': '未命名工作区',
      'workspace.defaultName': '默认工作区',
      'workspace.runningBadge': '{n} 个运行中',
      'workspace.idleBadge': '暂无运行中',
      'workspace.selected': '已选中',
      'workspace.taskUnit': '个任务',
      'workspace.statusBreakdown': '任务状态分布',
      'workspace.statusBreakdownHint': '同一任务可同时带有多个状态标签，所以各状态数量之和可能大于任务总数。',
      'workspace.recent': '最近活动 {time}',
      'workspace.noActivity': '暂无活动',
      'workspace.viewTasks': '查看任务',
      'workspace.selectAria': '查看工作区“{name}”：共 {total} 个任务，{active} 个运行中',
      'actions.workspaceMenu': '工作区操作：{name}',
      'actions.taskMenu': '任务操作：{title}',
      'actions.newSession': '新会话',
      'actions.pin': '置顶会话',
      'actions.unpin': '取消置顶',
      'actions.archive': '归档会话',
      'actions.unarchive': '取消归档',
      'ungrouped.eyebrow': '不属于任何工作区',
      'ungrouped.kicker': '未分组',
      'ungrouped.title': '未分组任务',
      'ungrouped.description': '这些任务仍在左侧「未分组」中，和原生列表保持同步。',
      'ungrouped.selectAria': '查看未分组任务：共 {total} 个任务，{active} 个运行中',
      'tasks.eyebrow': '所选工作区',
      'tasks.title': '任务',
      'tasks.context': '{name} · 共 {n} 个任务',
      'tasks.sortHint': '按最近活动倒序',
      'tasks.clear': '取消选择',
      'tasks.emptyNoSelection': '您还未选择工作区，请选择对应工作区查看任务',
      'tasks.emptyNoSelectionHint': '点击上方任意工作区卡片，即可查看其中的任务并进入对话。',
      'tasks.emptyNoTasks': '这个工作区还没有任务',
      'tasks.emptyNoTasksHint': '在左侧这个工作区下新建对话后，任务会自动出现在这里。',
      'task.untitled': '未命名任务',
      'task.sessionId': '会话 ID',
      'task.openAria': '打开任务“{title}”，当前状态：{status}',
      'task.open': '进入对话',
      'task.pinned': '已置顶',
      'task.subagentsRunning': '{n} 个子任务运行中',
      'task.clockTitle': '最近活动时间：{time}',
      'status.running.label': '运行中',
      'status.running.short': '运行中',
      'status.approval.label': '等待审批',
      'status.approval.short': '待审批',
      'status.question.label': '等待回答',
      'status.question.short': '待回答',
      'status.plan-review.label': '等待确认计划',
      'status.plan-review.short': '待确认',
      'status.interaction.label': '等待交互',
      'status.interaction.short': '待交互',
      'status.failed.label': '执行失败',
      'status.failed.short': '失败',
      'status.unread.label': '已完成 · 未读',
      'status.unread.short': '未读',
      'status.idle.label': '已完成',
      'status.idle.short': '已完成',
      'status.archived.label': '已归档',
      'status.archived.short': '已归档',
      'time.now': '刚刚',
      'time.minutes': '{n} 分钟前',
      'time.hours': '{n} 小时前',
      'time.days': '{n} 天前',
      'time.months': '{n} 个月前',
      'time.years': '{n} 年前',
      'time.unknown': '时间未知',
      'loading.title': '正在同步工作区实时数据…',
      'loading.hint': '正在等待工作区与任务列表。',
      'loading.errorTitle': '实时数据暂时不可用',
      'loading.errorHint': '请刷新页面，或稍后重新打开调度台。',
      'footer.source': '数据实时来自 DSH 的工作区、会话与状态流。任务包含已归档项和未分组任务，不含空白会话和子会话。',
      'footer.statusNote': '状态标签可以叠加（例如同一任务可同时显示“运行中”和“等待审批”），所以各状态数量之和可能大于任务总数。',
      'return.label': '返回调度台',
    }

    /** Primary status presentation. Active statuses are in-flight tasks. */
    const STATUS = {
      running: { label: 'status.running.label', short: 'status.running.short', tone: 'running', active: true },
      approval: { label: 'status.approval.label', short: 'status.approval.short', tone: 'warning', active: true },
      question: { label: 'status.question.label', short: 'status.question.short', tone: 'warning', active: true },
      'plan-review': { label: 'status.plan-review.label', short: 'status.plan-review.short', tone: 'warning', active: true },
      interaction: { label: 'status.interaction.label', short: 'status.interaction.short', tone: 'warning', active: true },
      failed: { label: 'status.failed.label', short: 'status.failed.short', tone: 'danger', active: false },
      unread: { label: 'status.unread.label', short: 'status.unread.short', tone: 'unread', active: false },
      idle: { label: 'status.idle.label', short: 'status.idle.short', tone: 'success', active: false },
      archived: { label: 'status.archived.label', short: 'status.archived.short', tone: 'idle', active: false },
    }

    const STATUS_KEYS = Object.keys(STATUS)
    const CARD_STATUS_KEYS = ['running', 'approval', 'question', 'plan-review', 'interaction', 'failed', 'unread', 'idle', 'archived']
    const WAITING_KEYS = ['approval', 'question', 'plan-review', 'interaction']

    const THEME_VARS = `
      --sd-brand: var(--dsw-alias-brand-primary, #4d6bfe);
      --sd-accent-ink: var(--dsw-alias-link, var(--dsw-alias-brand-primary, #4d6bfe));
      --sd-bg: var(--dsw-alias-bg-base, transparent);
      --sd-surface: var(--dsw-alias-bg-layer-1, #ffffff);
      --sd-surface-2: var(--dsw-alias-bg-layer-2, #f2f4f8);
      --sd-border: var(--dsw-alias-border-l1, rgba(24, 36, 60, 0.12));
      --sd-border-strong: var(--dsw-alias-border-l2, rgba(24, 36, 60, 0.22));
      --sd-text: var(--dsw-alias-label-primary, #1b2230);
      --sd-text-2: var(--dsw-alias-label-secondary, #5d6678);
      --sd-text-3: var(--dsw-alias-label-tertiary, #8a93a4);
      --sd-success: var(--dsw-alias-state-success-primary, #2b9a45);
      --sd-warning: var(--dsw-alias-state-warn-primary, #c27a00);
      --sd-danger: var(--dsw-alias-state-error-primary, #d2443a);
      --sd-idle: var(--dsw-alias-state-idle-primary, #8992a1);
      --sd-running: #ff2d2d;
      --sd-selected: #4cc9ff;
      --sd-unread: #39e883;
    `

    const CSS = `
      .sd-root {
        ${THEME_VARS}
        box-sizing: border-box;
        height: 100%;
        overflow-y: auto;
        overflow-x: hidden;
        color: var(--sd-text);
        background: var(--sd-bg);
        background-image: radial-gradient(1100px 420px at 88% -6%, color-mix(in srgb, var(--sd-brand) 13%, transparent) 0%, transparent 68%);
        font-family: inherit;
        font-size: 13px;
        line-height: 1.5;
        -webkit-font-smoothing: antialiased;
      }
      .sd-root *, .sd-root *::before, .sd-root *::after { box-sizing: border-box; }
      .sd-root button { font: inherit; }
      .sd-shell { width: 100%; max-width: 1120px; margin: 0 auto; padding: 18px 24px 48px; }
      .sd-hero {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        padding: 16px 18px;
        border: 1px solid var(--sd-border);
        border-radius: 20px;
        background: linear-gradient(135deg, color-mix(in srgb, var(--sd-brand) 6%, var(--sd-surface)) 0%, var(--sd-surface) 42%, color-mix(in srgb, var(--sd-brand) 4%, var(--sd-surface)) 100%);
        box-shadow: 0 12px 30px color-mix(in srgb, var(--sd-text) 7%, transparent);
      }
      .sd-hero::before {
        content: '';
        position: absolute;
        z-index: -1;
        top: -220px;
        right: -110px;
        width: 380px;
        height: 380px;
        border-radius: 50%;
        background: radial-gradient(circle, color-mix(in srgb, var(--sd-brand) 20%, transparent) 0%, transparent 68%);
        pointer-events: none;
      }
      .sd-hero-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
      .sd-hero-copy { flex: 1 1 380px; min-width: 0; }
      .sd-kicker { display: flex; align-items: center; gap: 6px; margin: 0; color: var(--sd-accent-ink); font-size: 10px; font-weight: 700; letter-spacing: 0.13em; line-height: 1.4; text-transform: uppercase; }
      .sd-kicker-dot { width: 6px; height: 6px; flex: none; border-radius: 50%; background: var(--sd-brand); box-shadow: 0 0 0 3px color-mix(in srgb, var(--sd-brand) 16%, transparent); }
      .sd-title { margin: 5px 0 0; color: var(--sd-text); font-size: clamp(24px, 2.2vw, 30px); font-weight: 740; line-height: 1.14; letter-spacing: -0.022em; }
      .sd-lead { max-width: 640px; margin: 5px 0 0; color: var(--sd-text-2); font-size: 12.5px; line-height: 1.6; }
      .sd-sync {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        max-width: 100%;
        padding: 6px 9px;
        border: 1px solid var(--sd-border);
        border-radius: 11px;
        background: var(--sd-surface-2);
      }
      .sd-sync-mark { position: relative; display: grid; width: 21px; height: 21px; flex: none; place-items: center; border-radius: 7px; color: var(--sd-success); background: color-mix(in srgb, var(--sd-success) 13%, transparent); }
      .sd-sync-mark::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; box-shadow: 0 0 0 2px color-mix(in srgb, var(--sd-success) 20%, transparent); animation: sd-breathe 2.4s ease-in-out infinite; }
      .sd-sync-text { display: flex; min-width: 0; flex-direction: column; gap: 1px; }
      .sd-sync-text strong { color: var(--sd-text); font-size: 11.5px; font-weight: 650; line-height: 1.35; white-space: nowrap; }
      .sd-sync-text span { color: var(--sd-text-3); font-size: 10.5px; line-height: 1.35; }
      .sd-overview { display: grid; grid-template-columns: minmax(190px, 0.78fr) minmax(0, 1.5fr); gap: 8px; margin-top: 12px; }
      .sd-running-card {
        position: relative;
        overflow: hidden;
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-areas: "label orb" "number note";
        align-items: center;
        column-gap: 10px;
        row-gap: 1px;
        min-height: 86px;
        padding: 10px 14px;
        border: 1px solid var(--sd-border);
        border-radius: 14px;
        background: color-mix(in srgb, var(--sd-surface-2) 84%, transparent);
      }
      .sd-running-card.is-live {
        background: linear-gradient(135deg, color-mix(in srgb, var(--sd-running) 19%, var(--sd-surface)) 0%, color-mix(in srgb, var(--sd-running) 6%, var(--sd-surface)) 100%);
        box-shadow: 0 6px 22px color-mix(in srgb, var(--sd-running) 20%, transparent);
      }
      .sd-running-card.is-live::after {
        content: '';
        position: absolute;
        z-index: 0;
        top: 0;
        bottom: 0;
        left: 0;
        width: 58%;
        pointer-events: none;
        background: linear-gradient(100deg, transparent 0%, color-mix(in srgb, var(--sd-running) 21%, transparent) 50%, transparent 100%);
        animation: sd-sheen 3.2s ease-in-out infinite;
      }
      .sd-running-top { display: contents; }
      .sd-running-label { position: relative; z-index: 1; grid-area: label; align-self: end; color: var(--sd-text-2); font-size: 11px; font-weight: 650; letter-spacing: 0.02em; line-height: 1.4; }
      .sd-running-card.is-live .sd-running-label { color: var(--sd-running); font-weight: 700; }
      .sd-running-orb { grid-area: orb; justify-self: end; position: relative; z-index: 1; display: grid; width: 24px; height: 24px; flex: none; place-items: center; border: 1px solid var(--sd-border); border-radius: 50%; color: var(--sd-idle); background: var(--sd-surface); }
      .sd-running-orb::before { content: ''; position: absolute; inset: 3px; border: 1px solid currentColor; border-top-color: transparent; border-radius: 50%; opacity: 0.45; }
      .sd-running-orb-core { width: 5.5px; height: 5.5px; border-radius: 50%; background: currentColor; }
      .sd-running-card.is-live .sd-running-orb { color: var(--sd-running); border-color: color-mix(in srgb, var(--sd-running) 52%, var(--sd-border)); background: color-mix(in srgb, var(--sd-running) 15%, var(--sd-surface)); box-shadow: 0 0 0 4px color-mix(in srgb, var(--sd-running) 12%, transparent), 0 0 16px color-mix(in srgb, var(--sd-running) 24%, transparent); }
      .sd-running-card.is-live .sd-running-orb::before { animation: sd-spin 1.6s linear infinite; opacity: 0.9; border-width: 1.2px; }
      .sd-running-card.is-live .sd-running-orb-core { animation: sd-breathe 1.6s ease-in-out infinite; }
      .sd-running-number { position: relative; z-index: 1; grid-area: number; align-self: start; display: flex; align-items: baseline; gap: 6px; margin-top: 0; }
      .sd-running-number strong { color: var(--sd-running); font-size: 34px; font-weight: 750; letter-spacing: -0.04em; line-height: 1; font-variant-numeric: tabular-nums; }
      .sd-running-card.is-live .sd-running-number strong { text-shadow: 0 0 18px color-mix(in srgb, var(--sd-running) 38%, transparent); }
      .sd-running-card:not(.is-live) .sd-running-number strong { color: var(--sd-text-2); }
      .sd-running-unit { color: var(--sd-text-2); font-size: 11px; }
      .sd-running-note { position: relative; z-index: 1; grid-area: note; align-self: end; justify-self: end; max-width: 150px; margin-top: 0; color: var(--sd-text-2); font-size: 10.5px; line-height: 1.45; text-align: right; }
      .sd-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
      .sd-metric { display: flex; min-width: 0; flex-direction: column; justify-content: space-between; gap: 4px; padding: 10px 12px; border: 1px solid var(--sd-border); border-radius: 13px; background: color-mix(in srgb, var(--sd-surface-2) 86%, transparent); }
      .sd-metric-label { color: var(--sd-text-2); font-size: 10.5px; line-height: 1.4; }
      .sd-metric-value { color: var(--sd-text); font-size: 22px; font-weight: 720; line-height: 1.08; font-variant-numeric: tabular-nums; }
      .sd-metric[data-tone="waiting"] .sd-metric-value { color: var(--sd-warning); }
      .sd-metric[data-tone="completed"] .sd-metric-value { color: var(--sd-success); }
      .sd-section { margin-top: 17px; }
      .sd-section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; margin-bottom: 8px; }
      .sd-eyebrow { margin: 0; color: var(--sd-text-3); font-size: 9.5px; font-weight: 700; letter-spacing: 0.12em; line-height: 1.4; text-transform: uppercase; }
      .sd-h2 { margin: 2px 0 0; color: var(--sd-text); font-size: 20px; font-weight: 720; line-height: 1.25; letter-spacing: -0.015em; }
      .sd-section-desc { margin: 4px 0 0; color: var(--sd-text-2); font-size: 11.5px; line-height: 1.5; }
      .sd-section-count { flex: none; padding: 3px 8px; border: 1px solid var(--sd-border); border-radius: 999px; color: var(--sd-text-2); background: color-mix(in srgb, var(--sd-surface-2) 78%, transparent); font-size: 10.5px; line-height: 1.4; white-space: nowrap; }
      .sd-workspace-grid { display: flex; flex-wrap: wrap; align-items: stretch; gap: 10px; }
      .sd-ws-card {
        position: relative;
        overflow: hidden;
        flex: 0 0 260px;
        width: 260px;
        min-width: 0;
        border: 1px solid var(--sd-border);
        border-radius: 15px;
        background: var(--sd-surface);
        box-shadow: 0 5px 16px color-mix(in srgb, var(--sd-text) 4%, transparent);
        transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease, background-color 180ms ease;
      }
      .sd-ws-card:hover { transform: translateY(-1px); border-color: var(--sd-border-strong); box-shadow: 0 9px 22px color-mix(in srgb, var(--sd-text) 8%, transparent); }
      .sd-ws-card.is-running {
        background-color: var(--sd-surface);
        background-image: linear-gradient(150deg, color-mix(in srgb, var(--sd-running) 10%, var(--sd-surface)) 0%, var(--sd-surface) 58%);
        box-shadow: 0 8px 24px color-mix(in srgb, var(--sd-running) 25%, transparent);
      }
      .sd-ws-card.is-running::after {
        content: '';
        position: absolute;
        z-index: 0;
        top: 0;
        bottom: 0;
        left: 0;
        width: 58%;
        pointer-events: none;
        background: linear-gradient(100deg, transparent 0%, color-mix(in srgb, var(--sd-running) 21%, transparent) 50%, transparent 100%);
        animation: sd-sheen 3.2s ease-in-out infinite;
      }
      .sd-ws-card.is-selected {
        background-color: var(--sd-surface);
        background-image: linear-gradient(145deg, color-mix(in srgb, var(--sd-selected) 11%, var(--sd-surface)) 0%, var(--sd-surface) 68%);
        box-shadow: 0 10px 26px color-mix(in srgb, var(--sd-selected) 19%, transparent);
      }
      .sd-ws-card.is-selected.is-running {
        background-color: var(--sd-surface);
        background-image: linear-gradient(145deg, color-mix(in srgb, var(--sd-running) 11%, var(--sd-surface)) 0%, color-mix(in srgb, var(--sd-selected) 9%, var(--sd-surface)) 58%, var(--sd-surface) 100%);
        box-shadow: 0 8px 24px color-mix(in srgb, var(--sd-running) 25%, transparent), 0 10px 26px color-mix(in srgb, var(--sd-selected) 18%, transparent);
      }
      .sd-ws-hit { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; border-radius: inherit; appearance: none; background: transparent; cursor: pointer; }
      .sd-ws-hit::-moz-focus-inner { border: 0; }
      .sd-ws-hit:focus-visible { outline: 2px solid var(--sd-brand); outline-offset: 2px; }
      .sd-ws-content { position: relative; z-index: 2; display: flex; height: 100%; flex-direction: column; padding: 11px 12px 10px; pointer-events: none; }
      .sd-ws-top { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-height: 22px; }
      .sd-ws-mark { display: grid; width: 23px; height: 23px; flex: none; place-items: center; border-radius: 7px; color: var(--sd-accent-ink); background: color-mix(in srgb, var(--sd-brand) 11%, transparent); }
      .sd-ws-ord { min-width: 0; flex: 1 1 auto; color: var(--sd-text-3); font-size: 9.5px; font-weight: 650; letter-spacing: 0.045em; line-height: 1.4; white-space: nowrap; }
      .sd-ws-flags { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 4px; margin-left: auto; }
      .sd-running-badge, .sd-selected-badge, .sd-quiet-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border: 1px solid var(--sd-border); border-radius: 999px; font-size: 10px; font-weight: 650; line-height: 1.4; white-space: nowrap; }
      .sd-running-badge { border-color: var(--sd-running); color: #ffffff; background: var(--sd-running); box-shadow: 0 2px 12px color-mix(in srgb, var(--sd-running) 38%, transparent); font-weight: 700; }
      .sd-spinner { display: inline-block; width: 10px; height: 10px; flex: none; border: 1.5px solid color-mix(in srgb, currentColor 25%, transparent); border-top-color: currentColor; border-radius: 50%; animation: sd-spin 0.9s linear infinite; }
      .sd-selected-badge { border-color: var(--sd-selected); color: var(--sd-selected); background: color-mix(in srgb, var(--sd-selected) 14%, var(--sd-surface)); box-shadow: 0 2px 10px color-mix(in srgb, var(--sd-selected) 24%, transparent); font-weight: 700; }
      .sd-quiet-badge { color: var(--sd-text-3); background: var(--sd-surface-2); }
      .sd-ws-title { margin: 7px 0 0; color: var(--sd-text); font-size: 17px; font-weight: 730; line-height: 1.28; letter-spacing: -0.012em; overflow-wrap: anywhere; word-break: break-word; }
      .sd-ws-path { display: flex; align-items: flex-start; gap: 4px; min-width: 0; margin: 3px 0 0; color: var(--sd-text-3); font-size: 10.5px; line-height: 1.45; }
      .sd-ws-path svg { flex: none; margin-top: 2px; }
      .sd-ws-path span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sd-ws-divider { height: 1px; margin: 7px 0 6px; background: var(--sd-border); }
      .sd-ws-total { display: flex; align-items: baseline; gap: 3px; color: var(--sd-text-2); font-size: 11px; line-height: 1.2; }
      .sd-ws-total strong { color: var(--sd-text); font-size: 20px; font-weight: 740; letter-spacing: -0.025em; line-height: 1; font-variant-numeric: tabular-nums; }
      .sd-ws-total span { color: var(--sd-text-2); }
      .sd-ws-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px 7px; margin-top: 7px; padding: 6px 8px 5px; border: 1px solid var(--sd-border); border-radius: 8px; background: color-mix(in srgb, var(--sd-surface-2) 62%, transparent); }
      .sd-ws-stat { --sd-stat-color: var(--sd-idle); display: flex; align-items: baseline; justify-content: space-between; gap: 2px; min-width: 0; min-height: 15px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--sd-text-2); font-size: 10px; line-height: 1.45; white-space: nowrap; }
      .sd-ws-stat[data-tone="running"] { --sd-stat-color: var(--sd-running); }
      .sd-ws-stat[data-tone="warning"] { --sd-stat-color: var(--sd-warning); }
      .sd-ws-stat[data-tone="success"] { --sd-stat-color: var(--sd-success); }
      .sd-ws-stat[data-tone="unread"] { --sd-stat-color: var(--sd-unread); }
      .sd-ws-stat[data-tone="danger"] { --sd-stat-color: var(--sd-danger); }
      .sd-ws-stat[data-tone="idle"] { --sd-stat-color: var(--sd-idle); }
      .sd-ws-stat[data-zero="true"] { opacity: 0.45; }
      .sd-stat-label { min-width: 0; flex: 0 0 auto; }
      .sd-stat-count { margin-left: auto; color: color-mix(in srgb, var(--sd-stat-color) 78%, var(--sd-text)); font-weight: 740; font-variant-numeric: tabular-nums; }
      .sd-ws-stat[data-zero="true"] .sd-stat-count { color: var(--sd-text-2); font-weight: 600; }
      .sd-ws-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: auto; padding-top: 5px; }
      .sd-ws-recent { display: inline-flex; align-items: center; gap: 3px; min-width: 0; color: var(--sd-text-3); font-size: 10.5px; line-height: 1.4; }
      .sd-ws-recent span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sd-ws-cta { display: inline-flex; align-items: center; gap: 2px; flex: none; color: var(--sd-accent-ink); font-size: 10.5px; font-weight: 650; line-height: 1.4; white-space: nowrap; }
      .sd-ws-card.is-selected .sd-ws-cta { color: var(--sd-selected); }
      .sd-ws-card:hover .sd-ws-cta svg, .sd-ungrouped-card:hover .sd-ws-cta svg { transform: translateX(2px); }
      .sd-ws-cta svg { transition: transform 160ms ease; }
      .sd-card-actions { position: relative; z-index: 4; display: inline-flex; align-items: center; flex: none; gap: 2px; margin-left: auto; pointer-events: none; }
      .sd-card-action { appearance: none; display: inline-grid; width: 24px; height: 24px; flex: none; place-items: center; padding: 0; border: 1px solid transparent; border-radius: 7px; color: var(--sd-text-3); background: transparent; font: inherit; line-height: 1; cursor: pointer; pointer-events: auto; transition: color 140ms ease, background-color 140ms ease, border-color 140ms ease; }
      .sd-card-action:hover { color: var(--sd-text); border-color: var(--sd-border); background: color-mix(in srgb, var(--sd-text) 7%, transparent); }
      .sd-card-action:active { background: color-mix(in srgb, var(--sd-text) 11%, transparent); }
      .sd-card-action:focus-visible { outline: 2px solid var(--sd-brand); outline-offset: 1px; }
      .sd-card-action.is-active { color: var(--sd-accent-ink); background: color-mix(in srgb, var(--sd-brand) 9%, transparent); }
      .sd-card-action.is-danger:hover { color: var(--sd-danger); border-color: color-mix(in srgb, var(--sd-danger) 30%, var(--sd-border)); background: color-mix(in srgb, var(--sd-danger) 8%, transparent); }
      .sd-ungrouped-card .sd-ws-mark { border: 1px solid var(--sd-border); color: var(--sd-text-2); background: var(--sd-surface-2); }
      .sd-ungrouped-card .sd-ws-cta { min-height: 24px; }
      .sd-task-head { align-items: flex-end; }
      .sd-task-tools { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 8px 12px; }
      .sd-sort-note { display: inline-flex; align-items: center; gap: 5px; color: var(--sd-text-3); font-size: 11.5px; line-height: 1.4; }
      .sd-clear-btn { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 9px; border: 1px solid var(--sd-border); border-radius: 8px; background: var(--sd-surface); color: var(--sd-text-2); font-size: 11.5px; line-height: 1; cursor: pointer; }
      .sd-clear-btn:hover { color: var(--sd-text); border-color: var(--sd-border-strong); background: var(--sd-surface-2); }
      .sd-clear-btn:focus-visible { outline: 2px solid var(--sd-brand); outline-offset: 2px; }
      .sd-task-list { display: flex; flex-wrap: wrap; align-items: stretch; gap: 10px; }
      .sd-task-card {
        --sd-status-color: var(--sd-idle);
        position: relative;
        overflow: hidden;
        display: flex;
        flex: 0 0 260px;
        width: 260px;
        min-width: 0;
        border: 1px solid var(--sd-border);
        border-radius: 15px;
        background: var(--sd-surface);
        box-shadow: 0 5px 18px color-mix(in srgb, var(--sd-text) 4%, transparent);
        transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
      }
      .sd-task-card[data-status="running"] { --sd-status-color: var(--sd-running); }
      .sd-task-card[data-status="approval"],
      .sd-task-card[data-status="question"],
      .sd-task-card[data-status="plan-review"],
      .sd-task-card[data-status="interaction"] { --sd-status-color: var(--sd-warning); }
      .sd-task-card[data-status="failed"] { --sd-status-color: var(--sd-danger); }
      .sd-task-card[data-status="unread"] { --sd-status-color: var(--sd-unread); }
      .sd-task-card[data-status="idle"] { --sd-status-color: var(--sd-success); }
      .sd-task-card[data-status="archived"] { --sd-status-color: var(--sd-idle); }
      .sd-task-card::before { content: ''; position: absolute; z-index: 1; top: 12px; bottom: 12px; left: 0; width: 3px; border-radius: 0 3px 3px 0; background: var(--sd-status-color); opacity: 0.9; }
      .sd-task-card[data-status="archived"]::before { opacity: 0.55; }
      .sd-task-card[data-running="true"] {
        background-color: var(--sd-surface);
        background-image: linear-gradient(145deg, color-mix(in srgb, var(--sd-running) 10%, var(--sd-surface)) 0%, var(--sd-surface) 64%);
        box-shadow: 0 6px 20px color-mix(in srgb, var(--sd-running) 18%, transparent);
      }
      .sd-task-card[data-running="true"]::before { width: 4px; background: var(--sd-running); opacity: 1; }
      .sd-task-card[data-running="true"]::after {
        content: '';
        position: absolute;
        z-index: 0;
        top: 0;
        bottom: 0;
        left: 0;
        width: 58%;
        pointer-events: none;
        background: linear-gradient(100deg, transparent 0%, color-mix(in srgb, var(--sd-running) 21%, transparent) 50%, transparent 100%);
        animation: sd-sheen 3.2s ease-in-out infinite;
      }
      .sd-task-card:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--sd-status-color) 34%, var(--sd-border-strong)); box-shadow: 0 12px 26px color-mix(in srgb, var(--sd-text) 8%, transparent); }
      .sd-task-card[data-running="true"]:hover { border-color: var(--sd-border-strong); box-shadow: 0 10px 28px color-mix(in srgb, var(--sd-running) 28%, transparent); }
      .sd-task-hit { position: absolute; z-index: 2; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; border-radius: inherit; appearance: none; background: transparent; cursor: pointer; }
      .sd-task-hit:focus-visible { outline: 2px solid var(--sd-brand); outline-offset: 2px; }
      .sd-task-content { position: relative; z-index: 3; display: flex; flex: 1 1 auto; min-width: 0; flex-direction: column; padding: 11px 12px 10px 15px; pointer-events: none; }
      .sd-task-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px 8px; }
      .sd-task-tags { display: flex; align-items: center; flex: 1 1 auto; flex-wrap: wrap; gap: 5px 6px; min-width: 0; }
      .sd-tag { --sd-tag-color: var(--sd-status-color); display: inline-flex; align-items: center; gap: 3px; padding: 1px 6px; border: 1px solid color-mix(in srgb, var(--sd-tag-color) 34%, var(--sd-border)); border-radius: 999px; color: color-mix(in srgb, var(--sd-tag-color) 78%, var(--sd-text)); background: color-mix(in srgb, var(--sd-tag-color) 11%, var(--sd-surface)); font-size: 9px; font-weight: 400; line-height: 1.45; white-space: nowrap; }
      .sd-tag[data-status="running"] { --sd-tag-color: var(--sd-running); border-color: var(--sd-running); color: #ffffff; background: var(--sd-running); box-shadow: 0 2px 11px color-mix(in srgb, var(--sd-running) 34%, transparent); font-weight: 400; }
      .sd-tag[data-status="approval"], .sd-tag[data-status="question"], .sd-tag[data-status="plan-review"], .sd-tag[data-status="interaction"] { --sd-tag-color: var(--sd-warning); }
      .sd-tag[data-status="failed"] { --sd-tag-color: var(--sd-danger); }
      .sd-tag[data-status="unread"], .sd-tag[data-status="idle"] { --sd-tag-color: var(--sd-success); }
      .sd-tag[data-status="unread"] { --sd-tag-color: var(--sd-unread); border-color: var(--sd-unread); color: #062817; background: var(--sd-unread); box-shadow: 0 2px 12px color-mix(in srgb, var(--sd-unread) 38%, transparent); font-weight: 400; }
      .sd-tag[data-status="archived"] { --sd-tag-color: var(--sd-idle); }
      .sd-tag-dot { width: 4px; height: 4px; flex: none; border-radius: 50%; background: currentColor; }
      .sd-tag-dot.is-active { animation: sd-breathe 1.6s ease-in-out infinite; box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 16%, transparent); }
      .sd-task-flag { display: inline-flex; align-items: center; gap: 3px; padding: 1px 5px; border: 1px solid var(--sd-border); border-radius: 999px; color: var(--sd-text-2); background: var(--sd-surface-2); font-size: 9px; line-height: 1.45; white-space: nowrap; }
      .sd-task-flag.is-live { border-color: color-mix(in srgb, var(--sd-running) 52%, var(--sd-border)); color: var(--sd-running); background: color-mix(in srgb, var(--sd-running) 13%, var(--sd-surface)); font-weight: 400; }
      .sd-task-flag .sd-spinner { width: 9px; height: 9px; border-width: 1.4px; }
      .sd-task-when { display: flex; flex: none; flex-direction: column; align-items: flex-end; justify-content: center; min-height: 17px; gap: 1px; margin-left: auto; text-align: right; }
      .sd-when-main { color: color-mix(in srgb, var(--sd-text-3) 88%, transparent); font-size: 9px; font-weight: 400; line-height: 1.45; white-space: nowrap; font-variant-numeric: tabular-nums; }
      .sd-task-title { max-width: 100%; margin: 5px 0 0; overflow: hidden; color: var(--sd-text); font-size: 12.5px; font-weight: 500; line-height: 1.55; letter-spacing: 0; text-overflow: ellipsis; white-space: nowrap; }
      .sd-task-card[data-status="archived"] .sd-task-title { color: var(--sd-text-2); }
      .sd-task-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: auto; padding-top: 6px; min-height: 24px; }
      .sd-meta-id { display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; color: var(--sd-text-3); font-size: 9px; line-height: 1.4; white-space: nowrap; }
      .sd-meta-id-label { flex: none; color: color-mix(in srgb, var(--sd-text-3) 86%, transparent); font-family: inherit; letter-spacing: 0.01em; }
      .sd-meta-id-value { min-width: 0; overflow: hidden; text-overflow: ellipsis; color: color-mix(in srgb, var(--sd-text-3) 90%, transparent); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9px; }
      .sd-empty { display: flex; min-height: 160px; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 22px 20px; border: 1px dashed var(--sd-border-strong); border-radius: 18px; background: var(--sd-surface); background: color-mix(in srgb, var(--sd-surface) 64%, transparent); text-align: center; }
      .sd-empty-icon { display: grid; width: 46px; height: 46px; place-items: center; border: 1px solid var(--sd-border); border-radius: 14px; color: var(--sd-accent-ink); background: var(--sd-surface-2); }
      .sd-empty-title { max-width: 640px; margin: 2px 0 0; color: var(--sd-text); font-size: 15px; font-weight: 650; line-height: 1.55; overflow-wrap: anywhere; }
      .sd-empty-hint { max-width: 520px; margin: 0; color: var(--sd-text-2); font-size: 12.5px; line-height: 1.7; }
      .sd-loading, .sd-error { display: flex; min-height: 290px; flex-direction: column; align-items: center; justify-content: center; gap: 10px; margin-top: 24px; padding: 32px 22px; border: 1px dashed var(--sd-border-strong); border-radius: 18px; color: var(--sd-text-2); text-align: center; background: var(--sd-surface); background: color-mix(in srgb, var(--sd-surface) 68%, transparent); }
      .sd-loading-title, .sd-error-title { margin: 4px 0 0; color: var(--sd-text); font-size: 15px; font-weight: 650; line-height: 1.5; }
      .sd-loading-hint, .sd-error-hint { margin: 0; color: var(--sd-text-2); font-size: 12.5px; line-height: 1.7; }
      .sd-spinner--lg { width: 24px; height: 24px; border-width: 2.4px; color: var(--sd-brand); }
      .sd-error-mark { display: grid; width: 44px; height: 44px; place-items: center; border: 1px solid color-mix(in srgb, var(--sd-danger) 30%, var(--sd-border)); border-radius: 14px; color: var(--sd-danger); background: color-mix(in srgb, var(--sd-danger) 9%, var(--sd-surface)); font-size: 22px; font-weight: 600; line-height: 1; }
      .sd-footer { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px 20px; flex-wrap: wrap; margin-top: 22px; padding: 0 4px; color: var(--sd-text-3); font-size: 11.5px; line-height: 1.75; }
      .sd-footer-copy { display: flex; flex-direction: column; gap: 2px; max-width: 900px; }
      .sd-footer-note { display: inline-flex; align-items: center; gap: 5px; flex: none; color: var(--sd-text-3); }
      .sd-footer-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--sd-success); }
      @keyframes sd-spin { to { transform: rotate(360deg); } }
      @keyframes sd-breathe { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.72); } }
      @keyframes sd-sheen { 0% { transform: translateX(-150%) skewX(-14deg); } 62%, 100% { transform: translateX(265%) skewX(-14deg); } }
      @media (max-width: 960px) {
        .sd-overview { grid-template-columns: 1fr; }
        .sd-metrics { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      }
      @media (max-width: 620px) {
        .sd-shell { padding: 16px 14px 44px; }
        .sd-hero { padding: 14px; border-radius: 18px; }
        .sd-lead { font-size: 12px; }
        .sd-running-note { max-width: 120px; }
        .sd-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .sd-section-head { align-items: flex-start; flex-direction: column; gap: 9px; }
        .sd-task-tools { width: 100%; justify-content: space-between; }
        .sd-task-card:hover, .sd-ws-card:hover { transform: none; }
      }
      @media (prefers-reduced-motion: reduce) {
        .sd-root *, .sd-root *::before, .sd-root *::after { animation-duration: 0.001ms !important; animation-iteration-count: 1 !important; transition-duration: 0.001ms !important; }
        .sd-ws-card:hover, .sd-task-card:hover { transform: none; }
      }
    `

    const RETURN_CSS = `
      .sd-return-row { ${THEME_VARS} display: flex; align-items: center; justify-content: center; width: 100%; padding: 0 16px; }
      .sd-return-btn { appearance: none; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border: 1px solid color-mix(in srgb, var(--sd-brand) 34%, var(--sd-border)); border-radius: 10px; color: var(--sd-accent-ink); background: var(--sd-surface); background: color-mix(in srgb, var(--sd-brand) 9%, var(--sd-surface)); box-shadow: 0 2px 9px color-mix(in srgb, var(--sd-text) 7%, transparent); font: inherit; font-size: 12.5px; font-weight: 650; line-height: 1; white-space: nowrap; cursor: pointer; transition: transform 150ms ease, background-color 150ms ease, border-color 150ms ease; }
      .sd-return-btn:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--sd-brand) 48%, var(--sd-border)); background: color-mix(in srgb, var(--sd-brand) 14%, var(--sd-surface)); }
      .sd-return-btn:focus-visible { outline: 2px solid var(--sd-brand); outline-offset: 2px; }
      .sd-return-btn:active { transform: translateY(0); }
      @media (prefers-reduced-motion: reduce) {
        .sd-return-btn { transition: none; }
        .sd-return-btn:hover { transform: none; }
      }
    `

    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    function shortTaskId(sessionId) {
      const withoutPrefix = sessionId.startsWith('session-') ? sessionId.slice(8) : sessionId
      return withoutPrefix.slice(0, 8)
    }

    function stopPointerEvent(event) {
      event.stopPropagation()
    }

    function formatAbsolute(timestamp) {
      if (!Number.isFinite(timestamp) || timestamp <= 0) return '—'
      const date = new Date(timestamp)
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + ' ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes())
    }

    function formatRelative(now, timestamp, t) {
      if (!Number.isFinite(timestamp) || timestamp <= 0) return t('time.unknown')
      const diff = Math.max(0, now - timestamp)
      if (diff < 60000) return t('time.now')
      const minutes = Math.floor(diff / 60000)
      if (minutes < 60) return t('time.minutes', { n: minutes })
      const hours = Math.floor(minutes / 60)
      if (hours < 24) return t('time.hours', { n: hours })
      const days = Math.floor(hours / 24)
      if (days < 30) return t('time.days', { n: days })
      const months = Math.floor(days / 30)
      if (months < 12) return t('time.months', { n: months })
      return t('time.years', { n: Math.floor(days / 365) })
    }

    function statusOf(key) {
      return STATUS[key] || STATUS.idle
    }

    /** Match the native Workspace browser's localized label for the automatic default Workspace. */
    function workspaceDisplayTitle(workspace, t) {
      if (workspace.title === 'default-workspace') return t('workspace.defaultName')
      return workspace.title || t('workspace.untitled')
    }

    function emptyCounts() {
      const counts = {}
      for (const key of STATUS_KEYS) counts[key] = 0
      return counts
    }

    function summarizeTasks(tasks) {
      const counts = emptyCounts()
      let latest = 0
      for (const task of tasks) {
        if (task.running) counts.running += 1
        if (task.pendingKey) counts[task.pendingKey] += 1
        if (task.failed) counts.failed += 1
        if (task.unread) counts.unread += 1
        if (task.idle) counts.idle += 1
        if (task.archived) counts.archived += 1
        if (task.updatedAt > latest) latest = task.updatedAt
      }
      const waitingCount = WAITING_KEYS.reduce((total, key) => total + counts[key], 0)
      return {
        counts,
        total: tasks.length,
        waitingCount,
        runningCount: counts.running,
        archivedCount: counts.archived,
        latest,
      }
    }

    function pendingKeyOf(status) {
      const interaction = status && status.pendingInteraction
      const kind = interaction && typeof interaction.kind === 'string' ? interaction.kind : ''
      if (kind === 'approval' || kind === 'question' || kind === 'plan-review') return kind
      return kind === '' ? null : 'interaction'
    }

    function runningChildrenOf(sessions, sessionId, statuses) {
      const projections = sessions.projectionsBySession && sessions.projectionsBySession[sessionId]
      const values = projections && projections.values
      const catalog = values && Array.isArray(values.subagentCatalog) ? values.subagentCatalog : []
      let count = 0
      for (const child of catalog) {
        if (!child || typeof child.id !== 'string') continue
        const childStatus = statuses.get(child.id)
        const childSummary = sessions.byId[child.id]
        const running = childStatus && typeof childStatus.running === 'boolean'
          ? childStatus.running
          : (childSummary ? childSummary.running === true : false)
        if (running) count += 1
      }
      return count
    }

    /**
     * Native status facts are independent. Keep each fact instead of folding
     * them into one status: a task can be running AND awaiting approval, or
     * running/unread while archived. Archived rows suppress completion
     * reminders (like the native row) but never suppress live activity.
     */
    function statusFlagsOf(summary, status, archived, runningChildren) {
      const ownRunning = status && typeof status.running === 'boolean'
        ? status.running
        : summary.running === true
      const running = ownRunning || runningChildren > 0
      const pendingKey = pendingKeyOf(status)
      const failed = !archived && status !== undefined && status.completionFailed === true
      const unread = !archived && !failed && status !== undefined && status.completionUnread === true
      const idle = !archived && !failed && !unread && !running && pendingKey === null
      return { running, pendingKey, failed, unread, idle, archived: archived === true }
    }

    /** One dominant tag for the card accent; every tag is still rendered. */
    function primaryStatusOf(flags) {
      if (flags.pendingKey) return flags.pendingKey
      if (flags.running) return 'running'
      if (flags.failed) return 'failed'
      if (flags.unread) return 'unread'
      if (flags.idle) return 'idle'
      return 'archived'
    }

    /** Every badge a task should show, in reading order. */
    function statusKeysOf(flags) {
      const keys = []
      if (flags.pendingKey) keys.push(flags.pendingKey)
      if (flags.running) keys.push('running')
      if (flags.failed) keys.push('failed')
      else if (flags.unread) keys.push('unread')
      else if (flags.idle) keys.push('idle')
      if (flags.archived) keys.push('archived')
      return keys
    }

    /**
     * Derive the board from the exact snapshots the native sidebar consumes.
     * Workspace order stays native; task order is newest activity first.
     */
    function buildBoardData(workspaceSnapshot, sessionSnapshot, statuses) {
      const archived = new Set(workspaceSnapshot.archivedSessionIds || [])
      const pinned = new Set(workspaceSnapshot.pinnedSessionIds || [])
      const accounted = new Set()
      for (const workspace of workspaceSnapshot.items) {
        for (const sessionId of workspace.sessionIds || []) accounted.add(sessionId)
      }

      const handled = new Set()
      const allTasks = []
      const makeTask = (sessionId) => {
        if (handled.has(sessionId)) return null
        handled.add(sessionId)
        const summary = sessionSnapshot.byId[sessionId]
        if (!summary) return null
        if (summary.blank) return null
        if (summary.origin === 'subagent' || summary.origin === 'side') return null
        const status = statuses.get(sessionId)
        const isArchived = archived.has(sessionId)
        const runningChildren = runningChildrenOf(sessionSnapshot, sessionId, statuses)
        const flags = statusFlagsOf(summary, status, isArchived, runningChildren)
        const rawTitle = typeof summary.title === 'string' ? summary.title.trim() : ''
        const updatedAt = Number.isFinite(summary.updatedAt) ? summary.updatedAt : 0
        const task = {
          id: sessionId,
          title: rawTitle,
          updatedAt,
          running: flags.running,
          pendingKey: flags.pendingKey,
          failed: flags.failed,
          unread: flags.unread,
          idle: flags.idle,
          archived: flags.archived,
          pinned: !isArchived && pinned.has(sessionId),
          runningChildren,
          tags: statusKeysOf(flags),
          primaryKey: primaryStatusOf(flags),
        }
        allTasks.push(task)
        return task
      }

      const byRecent = (left, right) => {
        if (right.updatedAt !== left.updatedAt) return right.updatedAt - left.updatedAt
        return left.id < right.id ? -1 : (left.id > right.id ? 1 : 0)
      }
      const byWorkspace = new Map()
      for (const workspace of workspaceSnapshot.items) {
        const tasks = []
        const seen = new Set()
        for (const sessionId of workspace.sessionIds || []) {
          if (seen.has(sessionId)) continue
          seen.add(sessionId)
          const task = makeTask(sessionId)
          if (task) tasks.push(task)
        }
        tasks.sort(byRecent)
        byWorkspace.set(workspace.workspaceId, tasks)
      }

      // The native "未分组" bucket: host-listed sessions that no Workspace accounts for.
      const ungroupedTasks = []
      for (const sessionId of sessionSnapshot.ids || []) {
        if (accounted.has(sessionId)) continue
        const task = makeTask(sessionId)
        if (task) ungroupedTasks.push(task)
      }
      ungroupedTasks.sort(byRecent)

      const summary = summarizeTasks(allTasks)
      return {
        byWorkspace,
        ungroupedTasks,
        allTasks,
        counts: summary.counts,
        runningCount: summary.runningCount,
        waitingCount: summary.waitingCount,
        archivedCount: summary.archivedCount,
        taskCount: allTasks.length,
        workspaceCount: workspaceSnapshot.items.length,
      }
    }

    function createSelectionStore() {
      let current = null
      const listeners = new Set()
      const emit = () => {
        for (const listener of Array.from(listeners)) {
          try {
            listener()
          } catch (error) {
            console.error('[dispatch-board] workspace selection listener failed', error)
          }
        }
      }
      return {
        get: () => current,
        set: (workspaceId) => {
          if (workspaceId === current) return
          current = workspaceId
          emit()
        },
        toggle: (workspaceId) => {
          const next = current === workspaceId ? null : workspaceId
          if (next === current) return
          current = next
          emit()
        },
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }

    function createOriginStore() {
      let current = null
      const listeners = new Set()
      const emit = () => {
        for (const listener of Array.from(listeners)) {
          try {
            listener()
          } catch (error) {
            console.error('[dispatch-board] return-origin listener failed', error)
          }
        }
      }
      return {
        get: () => current,
        is: (sessionId) => sessionId === current,
        set: (sessionId) => {
          if (sessionId === current) return
          current = sessionId
          emit()
        },
        clear: (sessionId) => {
          if (current === null) return
          if (sessionId !== undefined && sessionId !== current) return
          current = null
          emit()
        },
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }

    function useSelection(store) {
      const [value, setValue] = useState(() => store.get())
      useEffect(() => {
        const sync = () => setValue(store.get())
        sync()
        return store.subscribe(sync)
      }, [store])
      return value
    }

    function useOrigin(store, sessionId) {
      const [value, setValue] = useState(() => store.is(sessionId))
      useEffect(() => {
        const sync = () => setValue(store.is(sessionId))
        sync()
        return store.subscribe(sync)
      }, [store, sessionId])
      return value
    }

    /* ---------------------------------------------------------------- icons */

    function Svg({ size = 16, children, viewBox = '0 0 20 20', strokeWidth = 1.7, ...rest }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        ...rest,
      }, children)
    }

    function IconFolder(props) {
      return h(Svg, props,
        h('path', { d: 'M2.8 6.1c0-1 .8-1.8 1.8-1.8h3.2l1.7 2h5.9c1 0 1.8.8 1.8 1.8v6c0 1-.8 1.8-1.8 1.8H4.6c-1 0-1.8-.8-1.8-1.8V6.1Z' }))
    }

    function IconArrowRight(props) {
      return h(Svg, props, h('path', { d: 'M4 10h12m-4.5-4.5L16 10l-4.5 4.5' }))
    }

    function IconArrowLeft(props) {
      return h(Svg, props, h('path', { d: 'M16 10H4m4.5-4.5L4 10l4.5 4.5' }))
    }

    function IconCheck(props) {
      return h(Svg, props, h('path', { d: 'm4.2 10.4 3.5 3.4 8.1-7.6' }))
    }

    function IconClock(props) {
      return h(Svg, props,
        h('circle', { cx: 10, cy: 10, r: 7 }),
        h('path', { d: 'M10 6v4.3l2.7 1.6' }))
    }

    function IconPin(props) {
      return h(Svg, props,
        h('path', { d: 'M7.2 3.5h5.6l-.8 4.1 2 2.1v1.4H6v-1.4l2-2.1-.8-4.1Z' }),
        h('path', { d: 'M10 11.1v5.2' }))
    }

    function IconPinFill(props) {
      return h(Svg, props,
        h('path', { d: 'M7.2 3.5h5.6l-.8 4.1 2 2.1v1.4H6v-1.4l2-2.1-.8-4.1Z', fill: 'currentColor' }),
        h('path', { d: 'M10 11.1v5.2', strokeWidth: 2 }))
    }

    function IconX(props) {
      return h(Svg, props, h('path', { d: 'm5.5 5.5 9 9m0-9-9 9' }))
    }

    function IconEllipsis(props) {
      return h(Svg, props, [3.5, 10, 16.5].map(cx => h('circle', {
        key: cx, cx, cy: 10, r: 1.35, fill: 'currentColor', stroke: 'none',
      })))
    }

    function IconPlusCircle(props) {
      return h(Svg, props,
        h('circle', { cx: 10, cy: 10, r: 6.6 }),
        h('path', { d: 'M10 6.8v6.4M6.8 10h6.4' }))
    }

    function IconArchive(props) {
      return h(Svg, props,
        h('path', { d: 'M3.3 4.4h13.4v2.5H3.3z' }),
        h('path', { d: 'M4.4 6.9v7.5c0 .8.6 1.4 1.4 1.4h8.4c.8 0 1.4-.6 1.4-1.4V6.9' }),
        h('path', { d: 'M8 10.3h4' }))
    }

    function IconUnarchive(props) {
      return h(Svg, props,
        h('path', { d: 'M3.3 4.4h13.4v2.5H3.3z' }),
        h('path', { d: 'M4.4 6.9v7.5c0 .8.6 1.4 1.4 1.4h8.4c.8 0 1.4-.6 1.4-1.4V6.9' }),
        h('path', { d: 'M10 13.2V9.4m-2 2 2-2 2 2' }))
    }

    function IconBoard(props) {
      const size = props && props.size ? props.size : 28
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      h('rect', { x: 1.6, y: 2.2, width: 3.6, height: 11.6, rx: 1.25, stroke: 'currentColor', strokeWidth: 1.15 }),
      h('rect', { x: 6.2, y: 2.2, width: 3.6, height: 7.9, rx: 1.25, stroke: 'currentColor', strokeWidth: 1.15 }),
      h('rect', { x: 10.8, y: 2.2, width: 3.6, height: 10.2, rx: 1.25, stroke: 'currentColor', strokeWidth: 1.15 }),
      h('circle', { cx: 3.4, cy: 4.6, r: 0.6, fill: 'currentColor' }),
      h('circle', { cx: 8, cy: 4.6, r: 0.6, fill: 'currentColor' }),
      h('circle', { cx: 12.6, cy: 4.6, r: 0.6, fill: 'currentColor' }),
      h('rect', { x: 2.6, y: 7.2, width: 1.6, height: 0.8, rx: 0.4, fill: 'currentColor', fillOpacity: 0.65 }),
      h('rect', { x: 7.2, y: 7.2, width: 1.6, height: 0.8, rx: 0.4, fill: 'currentColor', fillOpacity: 0.65 }),
      h('rect', { x: 11.8, y: 7.2, width: 1.6, height: 0.8, rx: 0.4, fill: 'currentColor', fillOpacity: 0.65 }))
    }

    /* ------------------------------------------------------------- fragments */

    function HeroCopy({ t }) {
      return h('div', { className: 'sd-hero-copy' },
        h('p', { className: 'sd-kicker' },
          h('span', { className: 'sd-kicker-dot', 'aria-hidden': 'true' }),
          t('header.eyebrow')),
        h('h1', { className: 'sd-title' }, t('header.title')),
        h('p', { className: 'sd-lead' }, t('header.subtitle')))
    }

    function RealtimeBadge({ t }) {
      return h('div', { className: 'sd-sync', title: t('header.realtimeHint') },
        h('span', { className: 'sd-sync-mark', 'aria-hidden': 'true' }),
        h('span', { className: 'sd-sync-text' },
          h('strong', null, t('header.realtime')),
          h('span', null, t('header.realtimeHint'))))
    }

    function Metric({ label, value, tone }) {
      return h('div', { className: 'sd-metric', 'data-tone': tone || undefined },
        h('span', { className: 'sd-metric-label' }, label),
        h('strong', { className: 'sd-metric-value' }, String(value)))
    }

    function Overview({ t, summary }) {
      const live = summary.runningCount > 0
      return h('div', { className: 'sd-overview', role: 'region', 'aria-label': t('overview.aria') },
        h('div', { className: 'sd-running-card' + (live ? ' is-live' : '') },
          h('div', { className: 'sd-running-top' },
            h('span', { className: 'sd-running-label' }, t('overview.runningLabel')),
            h('span', { className: 'sd-running-orb', 'aria-hidden': 'true' },
              h('span', { className: 'sd-running-orb-core' }))),
          h('div', { className: 'sd-running-number' },
            h('strong', { 'aria-live': 'polite', 'aria-atomic': 'true' }, String(summary.runningCount)),
            h('span', { className: 'sd-running-unit' }, t('overview.runningUnit'))),
          h('div', { className: 'sd-running-note' },
            summary.waitingCount > 0
              ? t('overview.waitingNote', { n: summary.waitingCount })
              : t('overview.noWaitingNote'))),
        h('div', { className: 'sd-metrics' },
          h(Metric, { label: t('overview.workspaces'), value: summary.workspaceCount }),
          h(Metric, { label: t('overview.tasks'), value: summary.total }),
          h(Metric, { label: t('overview.waiting'), value: summary.waitingCount, tone: 'waiting' }),
          h(Metric, { label: t('overview.archived'), value: summary.archivedCount })))
    }

    function EmptyState({ icon: EmptyIcon, title, hint }) {
      return h('div', { className: 'sd-empty', role: 'status' },
        h('span', { className: 'sd-empty-icon', 'aria-hidden': 'true' }, h(EmptyIcon, { size: 28 })),
        h('p', { className: 'sd-empty-title' }, title),
        hint ? h('p', { className: 'sd-empty-hint' }, hint) : null)
    }

    function StatusChips({ t, counts, hint }) {
      const countKeys = CARD_STATUS_KEYS.filter(key => key !== 'interaction' || counts.interaction > 0)
      return h('div', {
        className: 'sd-ws-stats',
        role: 'list',
        'aria-label': t('workspace.statusBreakdown'),
        title: hint,
      }, countKeys.map(key => {
        const def = statusOf(key)
        const count = counts[key] || 0
        return h('span', {
          key,
          className: 'sd-ws-stat',
          role: 'listitem',
          'data-tone': def.tone,
          'data-zero': count === 0 ? 'true' : undefined,
        },
        h('span', { className: 'sd-stat-label' }, t(def.short)),
        h('strong', { className: 'sd-stat-count' }, String(count)))
      }))
    }

    function ActionButton({ label, icon: ActionIcon, onClick, active = false, pressed, danger = false, hasPopup = false }) {
      const attributes = {
        type: 'button',
        className: 'sd-card-action' + (active ? ' is-active' : '') + (danger ? ' is-danger' : ''),
        'aria-label': label,
        title: label,
        onClick,
      }
      if (pressed !== undefined) attributes['aria-pressed'] = pressed
      if (hasPopup) {
        attributes['aria-haspopup'] = 'menu'
        attributes.onPointerDown = stopPointerEvent
      }
      return h('button', attributes, h(ActionIcon, { size: 14 }))
    }

    function WorkspaceCard({ workspace, tasks, index, selected, now, onSelect, onNewSession, onOpenMenu, useWorkspaceAccess, t }) {
      const summary = summarizeTasks(tasks)
      const counts = summary.counts
      const runningCount = summary.runningCount
      const latest = summary.latest
      const title = workspaceDisplayTitle(workspace, t)
      const running = runningCount > 0
      const ordinal = String(index + 1).padStart(2, '0')
      const canCreateSession = useWorkspaceAccess(workspace.workspaceId, 'session/create')
      const menuTarget = {
        kind: 'workspace',
        value: { workspaceId: workspace.workspaceId, path: workspace.path, displayTitle: title },
      }
      const menuOpener = 'dispatch-board:workspace:' + workspace.workspaceId
      const classNames = ['sd-ws-card']
      if (running) classNames.push('is-running')
      if (selected) classNames.push('is-selected')

      const openMenu = (event) => {
        event.preventDefault()
        event.stopPropagation()
        event.currentTarget.focus({ preventScroll: true })
        onOpenMenu(menuTarget, event.currentTarget, menuOpener)
      }
      const createSession = (event) => {
        event.stopPropagation()
        onNewSession(workspace.workspaceId)
      }

      return h('article', {
        className: classNames.join(' '),
        'data-workspace-id': workspace.workspaceId,
        'data-selected': selected ? 'true' : undefined,
        'data-running': running ? 'true' : undefined,
      },
      h('button', {
        type: 'button',
        className: 'sd-ws-hit',
        'aria-label': t('workspace.selectAria', { name: title, total: tasks.length, active: runningCount }),
        'aria-pressed': selected,
        onClick: onSelect,
      }),
      h('div', { className: 'sd-ws-content' },
        h('div', { className: 'sd-ws-top' },
          h('span', { className: 'sd-ws-mark', 'aria-hidden': 'true' }, h(IconFolder, { size: 17 })),
          h('span', { className: 'sd-ws-ord' }, t('workspace.ordinal', { n: ordinal })),
          h('span', { className: 'sd-ws-flags' },
            running
              ? h('span', { className: 'sd-running-badge' },
                h('span', { className: 'sd-spinner', 'aria-hidden': 'true' }),
                t('workspace.runningBadge', { n: runningCount }))
              : h('span', { className: 'sd-quiet-badge' }, t('workspace.idleBadge')),
            selected
              ? h('span', { className: 'sd-selected-badge' }, h(IconCheck, { size: 12 }), t('workspace.selected'))
              : null)),
        h('h3', { className: 'sd-ws-title' }, title),
        h('p', { className: 'sd-ws-path', title: workspace.path },
          h(IconFolder, { size: 12 }),
          h('span', null, workspace.path)),
        h('div', { className: 'sd-ws-divider', 'aria-hidden': 'true' }),
        h('div', { className: 'sd-ws-total' },
          h('strong', null, String(tasks.length)),
          h('span', null, t('workspace.taskUnit'))),
        h(StatusChips, { t, counts, hint: t('workspace.statusBreakdownHint') }),
        h('div', { className: 'sd-ws-foot' },
          h('span', { className: 'sd-ws-recent' },
            h(IconClock, { size: 12 }),
            h('span', null, latest > 0 ? t('workspace.recent', { time: formatRelative(now, latest, t) }) : t('workspace.noActivity'))),
          h('span', { className: 'sd-card-actions' },
            h(ActionButton, {
              label: t('actions.workspaceMenu', { name: title }),
              icon: IconEllipsis,
              hasPopup: true,
              onClick: openMenu,
            }),
            canCreateSession
              ? h(ActionButton, {
                label: t('actions.newSession'),
                icon: IconPlusCircle,
                onClick: createSession,
              })
              : null))))
    }

    function UngroupedCard({ tasks, selected, now, onSelect, t }) {
      const summary = summarizeTasks(tasks)
      const running = summary.runningCount > 0
      const classNames = ['sd-ws-card', 'sd-ungrouped-card']
      if (running) classNames.push('is-running')
      if (selected) classNames.push('is-selected')
      return h('article', {
        className: classNames.join(' '),
        'data-ungrouped': 'true',
        'data-selected': selected ? 'true' : undefined,
        'data-running': running ? 'true' : undefined,
      },
      h('button', {
        type: 'button',
        className: 'sd-ws-hit',
        'aria-label': t('ungrouped.selectAria', { total: tasks.length, active: summary.runningCount }),
        'aria-pressed': selected,
        onClick: onSelect,
      }),
      h('div', { className: 'sd-ws-content' },
        h('div', { className: 'sd-ws-top' },
          h('span', { className: 'sd-ws-mark', 'aria-hidden': 'true' }, h(IconBoard, { size: 15 })),
          h('span', { className: 'sd-ws-ord' }, t('ungrouped.kicker')),
          h('span', { className: 'sd-ws-flags' },
            running
              ? h('span', { className: 'sd-running-badge' },
                h('span', { className: 'sd-spinner', 'aria-hidden': 'true' }),
                t('workspace.runningBadge', { n: summary.runningCount }))
              : h('span', { className: 'sd-quiet-badge' }, t('workspace.idleBadge')),
            selected
              ? h('span', { className: 'sd-selected-badge' }, h(IconCheck, { size: 12 }), t('workspace.selected'))
              : null)),
        h('h3', { className: 'sd-ws-title' }, t('ungrouped.title')),
        h('p', { className: 'sd-ws-path', title: t('ungrouped.description') },
          h(IconBoard, { size: 12 }),
          h('span', null, t('ungrouped.eyebrow'))),
        h('div', { className: 'sd-ws-divider', 'aria-hidden': 'true' }),
        h('div', { className: 'sd-ws-total' },
          h('strong', null, String(summary.total)),
          h('span', null, t('workspace.taskUnit'))),
        h(StatusChips, { t, counts: summary.counts, hint: t('workspace.statusBreakdownHint') }),
        h('div', { className: 'sd-ws-foot' },
          h('span', { className: 'sd-ws-recent' },
            h(IconClock, { size: 12 }),
            h('span', null, summary.latest > 0
              ? t('workspace.recent', { time: formatRelative(now, summary.latest, t) })
              : t('workspace.noActivity'))),
          h('span', { className: 'sd-ws-cta' }, t('workspace.viewTasks'), h(IconArrowRight, { size: 13 })))))
    }

    function TaskCard({ task, now, onOpen, onRunAction, onOpenMenu, useSessionAccess, t }) {
      const primaryDef = statusOf(task.primaryKey)
      const active = task.tags.some(key => statusOf(key).active)
      const statusLabels = task.tags.map(key => t(statusOf(key).label)).join(' · ')
      const title = task.title || t('task.untitled')
      const absolute = formatAbsolute(task.updatedAt)
      const cardTooltip = title + '\n' + t('task.clockTitle', { time: absolute })
      const canArchive = useSessionAccess(task.id, task.archived ? 'workspace/unarchiveSession' : 'workspace/archiveSession')
      const canPin = useSessionAccess(task.id, task.pinned ? 'workspace/unpinSession' : 'workspace/pinSession')
      const menuTarget = {
        kind: 'session',
        value: { sessionId: task.id, displayTitle: task.title },
      }
      const menuOpener = 'dispatch-board:task:' + task.id
      const openMenu = (event) => {
        event.preventDefault()
        event.stopPropagation()
        event.currentTarget.focus({ preventScroll: true })
        onOpenMenu(menuTarget, event.currentTarget, menuOpener)
      }
      const archive = (event) => {
        event.stopPropagation()
        onRunAction('archive', task.id, task.title)
      }
      const pin = (event) => {
        event.stopPropagation()
        onRunAction('pin', task.id, task.title)
      }
      return h('article', {
        className: 'sd-task-card',
        'data-status': task.primaryKey,
        'data-session-id': task.id,
        'data-active': active ? 'true' : undefined,
        'data-running': task.running ? 'true' : undefined,
      },
      h('button', {
        type: 'button',
        className: 'sd-task-hit',
        'aria-label': t('task.openAria', { title, status: statusLabels }),
        title: cardTooltip,
        onClick: () => onOpen(task.id),
      }),
      h('div', { className: 'sd-task-content' },
        h('div', { className: 'sd-task-top' },
          h('div', { className: 'sd-task-tags' },
            task.tags.map(key => {
              const def = statusOf(key)
              return h('span', { key, className: 'sd-tag', 'data-status': key },
                h('span', { className: 'sd-tag-dot' + (def.active ? ' is-active' : ''), 'aria-hidden': 'true' }),
                t(def.label))
            }),
            task.pinned
              ? h('span', { className: 'sd-task-flag' }, h(IconPin, { size: 11 }), t('task.pinned'))
              : null,
            task.runningChildren > 0
              ? h('span', { className: 'sd-task-flag is-live' },
                h('span', { className: 'sd-spinner', 'aria-hidden': 'true' }),
                t('task.subagentsRunning', { n: task.runningChildren }))
              : null),
          h('div', { className: 'sd-task-when' },
            h('span', { className: 'sd-when-main' }, formatRelative(now, task.updatedAt, t)))),
        h('h3', { className: 'sd-task-title' }, title),
        h('div', { className: 'sd-task-foot' },
          h('span', { className: 'sd-meta-id', title: task.id },
            h('span', { className: 'sd-meta-id-label' }, t('task.sessionId')),
            h('span', { className: 'sd-meta-id-value' }, shortTaskId(task.id))),
          h('span', { className: 'sd-card-actions' },
            h(ActionButton, {
              label: t('actions.taskMenu', { title }),
              icon: IconEllipsis,
              hasPopup: true,
              onClick: openMenu,
            }),
            canArchive
              ? h(ActionButton, {
                label: t(task.archived ? 'actions.unarchive' : 'actions.archive'),
                icon: task.archived ? IconUnarchive : IconArchive,
                active: task.archived,
                onClick: archive,
              })
              : null,
            !task.archived && canPin
              ? h(ActionButton, {
                label: t(task.pinned ? 'actions.unpin' : 'actions.pin'),
                icon: task.pinned ? IconPinFill : IconPin,
                active: task.pinned,
                pressed: task.pinned,
                onClick: pin,
              })
              : null))))
    }

    /* ------------------------------------------------------------- board page */

    function DispatchBoardPage(props) {
      const t = props.t
      const selection = props.selectionStore
      const openTask = props.openTask
      const openContextMenu = props.openContextMenu
      const runTaskAction = props.runTaskAction
      const startSession = props.startSession
      const workspaceSnapshot = props.useWorkspaces(state => state)
      const sessionSnapshot = props.useSessions(state => state)
      const statusSnapshot = props.useSessionStatus(state => state)
      const selectedId = useSelection(selection)
      const [now, setNow] = useState(() => Date.now())

      useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), CLOCK_TICK_MS)
        return () => window.clearInterval(timer)
      }, [])

      const ready = workspaceSnapshot.phase === 'ready' && sessionSnapshot.phase === 'ready'
      const failed = workspaceSnapshot.state === 'error'
      const data = useMemo(
        () => (ready && !failed ? buildBoardData(workspaceSnapshot, sessionSnapshot, statusSnapshot) : null),
        [ready, failed, workspaceSnapshot, sessionSnapshot, statusSnapshot],
      )

      useEffect(() => {
        if (!selectedId || !ready || !data) return
        if (selectedId === UNGROUPED_ID) {
          if (data.ungroupedTasks.length === 0) selection.set(null)
          return
        }
        if (!workspaceSnapshot.items.some(workspace => workspace.workspaceId === selectedId)) selection.set(null)
      }, [selectedId, ready, data, workspaceSnapshot.items, selection])

      const selectedWorkspace = selectedId
        ? workspaceSnapshot.items.find(workspace => workspace.workspaceId === selectedId) || null
        : null

      if (!ready && !failed) {
        return h('div', { className: 'sd-root', 'data-dispatch-board': 'true' },
          h('style', null, CSS),
          h('div', { className: 'sd-shell' },
            h('header', { className: 'sd-hero' },
              h('div', { className: 'sd-hero-top' }, h(HeroCopy, { t }), h(RealtimeBadge, { t }))),
            h('div', { className: 'sd-loading', role: 'status', 'aria-live': 'polite' },
              h('span', { className: 'sd-spinner sd-spinner--lg', 'aria-hidden': 'true' }),
              h('p', { className: 'sd-loading-title' }, t('loading.title')),
              h('p', { className: 'sd-loading-hint' }, t('loading.hint')))))
      }

      if (failed || !data) {
        return h('div', { className: 'sd-root', 'data-dispatch-board': 'true' },
          h('style', null, CSS),
          h('div', { className: 'sd-shell' },
            h('header', { className: 'sd-hero' },
              h('div', { className: 'sd-hero-top' }, h(HeroCopy, { t }), h(RealtimeBadge, { t }))),
            h('div', { className: 'sd-error', role: 'alert' },
              h('span', { className: 'sd-error-mark', 'aria-hidden': 'true' }, '!'),
              h('p', { className: 'sd-error-title' }, t('loading.errorTitle')),
              h('p', { className: 'sd-error-hint' }, t('loading.errorHint')))))
      }

      const workspaces = workspaceSnapshot.items
      const workspaceGroupsExist = workspaces.length > 0 || data.ungroupedTasks.length > 0
      const selectedTasks = selectedWorkspace
        ? (data.byWorkspace.get(selectedWorkspace.workspaceId) || [])
        : (selectedId === UNGROUPED_ID ? data.ungroupedTasks : [])
      const selectedGroup = selectedWorkspace
        ? { title: workspaceDisplayTitle(selectedWorkspace, t), tasks: selectedTasks }
        : (selectedId === UNGROUPED_ID && data.ungroupedTasks.length > 0
          ? { title: t('ungrouped.title'), tasks: data.ungroupedTasks }
          : null)
      const summary = {
        workspaceCount: data.workspaceCount,
        total: data.taskCount,
        runningCount: data.runningCount,
        waitingCount: data.waitingCount,
        archivedCount: data.archivedCount,
      }

      return h('div', { className: 'sd-root', 'data-dispatch-board': 'true' },
        h('style', null, CSS),
        h('div', { className: 'sd-shell' },
          h('header', { className: 'sd-hero' },
            h('div', { className: 'sd-hero-top' }, h(HeroCopy, { t }), h(RealtimeBadge, { t })),
            h(Overview, { t, summary })),
          h('section', { className: 'sd-section', role: 'region', 'aria-label': t('workspaces.title') },
            h('div', { className: 'sd-section-head' },
              h('div', null,
                h('p', { className: 'sd-eyebrow' }, t('workspaces.eyebrow')),
                h('h2', { className: 'sd-h2' }, t('workspaces.title'))),
              h('span', { className: 'sd-section-count' }, t('workspaces.count', { n: workspaces.length }))),
            workspaceGroupsExist
              ? h('div', { className: 'sd-workspace-grid' },
                workspaces.map((workspace, index) => h(WorkspaceCard, {
                  key: workspace.workspaceId,
                  workspace,
                  tasks: data.byWorkspace.get(workspace.workspaceId) || [],
                  index,
                  selected: selectedId === workspace.workspaceId,
                  now,
                  onSelect: () => selection.toggle(workspace.workspaceId),
                  onNewSession: startSession,
                  onOpenMenu: openContextMenu,
                  useWorkspaceAccess: props.useWorkspaceAccess,
                  t,
                })),
                data.ungroupedTasks.length > 0
                  ? h(UngroupedCard, {
                    key: UNGROUPED_ID,
                    tasks: data.ungroupedTasks,
                    selected: selectedId === UNGROUPED_ID,
                    now,
                    onSelect: () => selection.toggle(UNGROUPED_ID),
                    t,
                  })
                  : null)
              : h(EmptyState, {
                icon: IconBoard,
                title: t('workspaces.emptyTitle'),
                hint: t('workspaces.emptyHint'),
              })),
          h('section', { className: 'sd-section sd-task-section', role: 'region', 'aria-label': t('tasks.title') },
            h('div', { className: 'sd-section-head sd-task-head' },
              h('div', null,
                h('p', { className: 'sd-eyebrow' }, t('tasks.eyebrow')),
                h('h2', { className: 'sd-h2' }, t('tasks.title')),
                selectedGroup
                  ? h('p', { className: 'sd-section-desc' },
                    t('tasks.context', {
                      name: selectedGroup.title,
                      n: selectedGroup.tasks.length,
                    }))
                  : null),
              selectedGroup
                ? h('div', { className: 'sd-task-tools' },
                  h('span', { className: 'sd-sort-note' },
                    h(IconClock, { size: 13 }),
                    t('tasks.sortHint')),
                  h('button', {
                    type: 'button',
                    className: 'sd-clear-btn',
                    onClick: () => selection.set(null),
                  }, h(IconX, { size: 12 }), t('tasks.clear')))
                : null),
            selectedGroup === null
              ? h(EmptyState, {
                icon: IconBoard,
                title: t('tasks.emptyNoSelection'),
                hint: t('tasks.emptyNoSelectionHint'),
              })
              : selectedGroup.tasks.length === 0
                ? h(EmptyState, {
                  icon: IconFolder,
                  title: t('tasks.emptyNoTasks'),
                  hint: t('tasks.emptyNoTasksHint'),
                })
                : h('div', { className: 'sd-task-list' },
                  selectedGroup.tasks.map(task => h(TaskCard, {
                    key: task.id,
                    task,
                    now,
                    onOpen: openTask,
                    onRunAction: runTaskAction,
                    onOpenMenu: openContextMenu,
                    useSessionAccess: props.useSessionAccess,
                    t,
                  })))),
          h('footer', { className: 'sd-footer' },
            h('div', { className: 'sd-footer-copy' },
              h('span', null, t('footer.source')),
              h('span', null, t('footer.statusNote'))),
            h('span', { className: 'sd-footer-note' },
              h('span', { className: 'sd-footer-dot', 'aria-hidden': 'true' }),
              t('header.realtime')))))
    }

    /* ----------------------------------------------- in-conversation return */

    function ReturnToDispatch(props) {
      const t = props.t
      const sessionId = props.sessionId
      const origin = props.originStore
      const active = useOrigin(origin, sessionId)
      const activePanelId = props.usePanelInfo(info => info.activePanelId)

      if (!active || activePanelId !== null) return null

      return h('div', { className: 'sd-return-row', 'data-dispatch-return': 'true' },
        h('style', null, RETURN_CSS),
        h('button', {
          type: 'button',
          className: 'sd-return-btn',
          onClick: () => props.returnToBoard(sessionId),
        },
        h(IconArrowLeft, { size: 15 }),
        h('span', null, t('return.label'))))
    }

    /* ------------------------------------------------------------------ icon */

    function SidebarIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 16
      return h(IconBoard, { size })
    }

    return {
      inject: ['slots', 'locale', 'layout', 'uiWorkspace', 'sessions', 'contextMenus', 'uiSession', 'uiSession.sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'dispatch-board: dictionaries')
        const t = ctx.locale.bind(NS)

        const selection = createSelectionStore()
        const origin = createOriginStore()

        const openTask = (sessionId) => {
          origin.set(sessionId)
          try {
            ctx.uiWorkspace.openSession(sessionId)
          } catch (error) {
            origin.clear(sessionId)
            console.error('[dispatch-board] could not open task', error)
          }
        }

        const returnToBoard = (sessionId) => {
          origin.clear(sessionId)
          ctx.layout.selectPanel(PANEL_ID)
        }

        const openContextMenu = (target, button, opener) => {
          if (!button || typeof button.getBoundingClientRect !== 'function') return
          if (opener !== undefined && ctx.contextMenus.opener.getSnapshot() === opener) {
            ctx.contextMenus.close()
            return
          }
          const rect = button.getBoundingClientRect()
          ctx.contextMenus.open(target, { x: rect.left, y: rect.bottom }, opener === undefined ? undefined : { opener })
        }

        const runTaskAction = (kind, sessionId, displayTitle) => {
          const target = { kind: 'session', value: { sessionId, displayTitle } }
          const iconKeys = kind === 'pin'
            ? ['workspace.pin', 'workspace.unpin']
            : ['workspace.archive', 'workspace.unarchive']
          let resolution
          try {
            resolution = ctx.contextMenus.resolve(target)
          } catch (error) {
            console.error('[dispatch-board] could not resolve native task action', error)
            return
          }
          let finished = false
          const finish = () => {
            if (finished) return
            finished = true
            try {
              resolution.dispose()
            } catch (error) {
              console.error('[dispatch-board] could not dispose native task action', error)
            }
          }
          resolution.ready.then(() => {
            const action = resolution.source.getSnapshot().find(view =>
              view.icon !== undefined && iconKeys.includes(view.icon.key))
            if (action !== undefined && action.disabled !== true) resolution.select(action.id)
            finish()
          }, finish)
        }

        const startSession = (workspaceId) => {
          ctx.uiWorkspace.startSession(workspaceId)
        }

        ctx.effect(() => {
          const clearFromNativeNavigation = (event) => {
            if (origin.get() === null) return
            const target = event.target
            if (!target || typeof target.closest !== 'function') return
            const row = target.closest('[role="treeitem"][aria-selected]')
            if (row === null) return
            // Row menus, pin/archive controls and other nested buttons are not
            // navigation. Only an unmodified activation of the row itself is.
            const nestedControl = target.closest('button, a[href], input, select, textarea, label, [role="button"], [role="menuitem"]')
            if (nestedControl !== null && row.contains(nestedControl)) return
            origin.clear()
          }
          const clearFromNativeKeyboard = (event) => {
            if (origin.get() === null) return
            if (event.key !== 'Enter' && event.key !== ' ') return
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
            const target = event.target
            if (!target || typeof target.closest !== 'function') return
            const row = target.closest('[role="treeitem"][aria-selected]')
            if (row === target) origin.clear()
          }
          window.addEventListener('click', clearFromNativeNavigation)
          window.addEventListener('keydown', clearFromNativeKeyboard)
          return () => {
            window.removeEventListener('click', clearFromNativeNavigation)
            window.removeEventListener('keydown', clearFromNativeKeyboard)
          }
        }, 'dispatch-board: native session navigation watcher')

        ctx.effect(() => ctx.sessions.list.subscribe(() => {
          const marked = origin.get()
          if (marked === null) return
          const list = ctx.sessions.list.getSnapshot()
          if (list.phase !== 'ready') return
          let stillViewed = false
          let anotherViewed = false
          for (const row of Object.values(list.byId)) {
            if (!row || !row.retainedBy || (row.retainedBy.mainView ?? 0) <= 0) continue
            if (row.id === marked) stillViewed = true
            else anotherViewed = true
          }
          if (!stillViewed && anotherViewed) origin.clear(marked)
        }), 'dispatch-board: clear return origin after switching task')

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ selectionStore: selection, openTask, openContextMenu, runTaskAction, startSession }),
        }, DispatchBoardPage))

        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: RETURN_ID,
          order: -10,
          label: () => t('return.label'),
          locale: NS,
          inject: () => ({ originStore: origin, returnToBoard }),
        }, ReturnToDispatch))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 15,
          label: () => t('panel.title'),
          locale: NS,
        }, SidebarIcon))
      },
    }
  },
})
