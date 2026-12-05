import type { CssState } from "./model.ts";

/**
 * Format a documented state's CSS selector.
 *
 * @param state - The state to format.
 * @returns Its authored selector or a selector derived from its kind and name.
 */
export function stateSelector(state: CssState): string {
  if (state.selector !== undefined) return state.selector;
  if (state.kind === "custom") return `:state(${state.name})`;
  if (state.kind === "pseudo-class") return `:${state.name}`;
  if (state.kind === "attribute") return `[${state.name}]`;
  return `.${state.name}`;
}
