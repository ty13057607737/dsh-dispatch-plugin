/**
 * Host half of the dispatch board bundle.
 *
 * The board reads the live Workspace, Session, and Session-status stores that
 * the DSH client already owns, so this half intentionally holds no state and
 * registers no Host service.
 */
export function apply() {}
