export const PROGRESS_VARIANTS_CSS = `/**
 * @component progress - An upload progress control.
 * @structure
 * @variant wrapped {
 *   label { progress {} }
 * }
 * @variant labelled {
 *   label {}
 *   progress {}
 * }
 */
.progress {}`;

export const ACTION_ROW_VARIANTS_CSS = `/**
 * @component action-row - A single action, or a small group of them.
 * @structure
 * .action-row {
 *   @variant single {
 *     .action:optional {}
 *   }
 *   @variant group {
 *     .action-group:optional {}
 *   }
 * }
 */
.action-row {}`;

export const ACTION_ROW_COMPONENT_VARIANTS_CSS = `/**
 * @component action-row - A single action, or a small group of them.
 * @structure
 * .action-row {
 *   slot {}
 *   @variant single {
 *     @component button:optional {}
 *   }
 *   @variant group {
 *     .button-group:optional {
 *       @component button:one-or-more:max-2 {}
 *     }
 *   }
 * }
 */
.action-row {}`;
