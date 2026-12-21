export const MODIFIER_FAMILY_CSS = `/** @utility layout - Layout.
 * @selector .--display-flex
 * @global
 * @modifier --display-* - Display variants.
 * @modifier --display-flex - Flex layout.
 */ .--display-flex {} .--display-block {} .--position-fixed {}`;

export const PART_PSEUDO_CSS = `/** @component card
 * @part .card__body {@as body} - Body.
 * @pseudo body::before {@as decoration} - Public decoration.
 * @pseudo body::after {@private} - Secret decoration.
 */ .card {}
.card__body::before, .card__body::after {}`;

export const PART_STATE_CSS = `/** @component card
 * @part .card__body {@as body} - Body.
 * @cssstate body:disabled - Body disabled.
 * @cssstate .card__footer:disabled {@private} - Secret state.
 */ .card:disabled {}
.card__body:disabled, .card__footer:disabled {}`;

export const PART_MODIFIER_CSS = `/** @component card
 * @part .card__body {@as body} - Body.
 * @modifier .card__body--compact {@as condensed} {@interaction} - Compact body.
 * @modifier .card__body--secret {@private} - Secret modifier.
 */ .card {}
.card__body {}
.card__body--compact {}
.card__body--secret {}`;

export const PRIVATE_EXAMPLE_CSS = `/** @component button
 * @example docs - Visible example.
 * @example docs {@private} - Private example.
 */
.button {}`;

export const PRIVATE_CHILD_EXAMPLE_CSS = `/** @component child
 * @example docs - Visible example.
 * @example docs {@private} - Secret example.
 */ .child {}`;

export const INTERNAL_RECORD_CSS = `
/** @component public-card */
.public-card {}

/** @component author-note {@private} */
.author-note {}
`;

export const INHERITED_PRIVATE_EXAMPLE_CSS = `/** @component base {@private} - Secret summary.
 * @example - Secret example.
 */ .base {}
/** @component child
 * @extends base
 */ .child {}`;

export const PRIVATE_LINK_LABEL_CSS = `/** @component visible - Read {@link component:card | <tag>{{secret}}}.
 */ .visible {}
/** @component card {@private} */ .card {}`;

export const DEPRECATION_LINKS_CSS = `/** @component card
 * @deprecated - Use {@link component:other | Other}; ask {@link component:secret | Hidden}.
 */ .card {}
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`;

export const MEMBER_LINKS_CSS = `/** @component card
 * @modifier .card--busy - See {@link component:other | Other}.
 * @part .card__icon - Use {@link component:other | Icon guide}.
 * @part .card__badge - See {@link component:other | Other}.
 */ .card {}
.card--busy {}
.card__icon {}
.card__badge {}
/** @component other */ .other {}`;

export const TOKEN_GUIDANCE_CSS = `/** @component card
 * @token --card-radius - See {@link component:other | Guide}.
 * @token --card-secret - See {@link component:secret | Hidden}.
 * @token - General <img src="https://example.test/x"> guidance.
 */
.card { border-radius: var(--card-radius); padding: var(--card-owned); color: var(--card-secret); }
@property --card-owned { syntax: "<length>"; inherits: false; initial-value: 0px; }
/** @component other */ .other {}
/** @component secret {@private} */ .secret {}`;

export const TARGETED_REMARK_LINKS_CSS = `/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - See {@link url("https://example.com/guide") | Guide}.
 * @remarks deprecation {@for .card--old} {@private} - {@link url("https://example.com/private") | Private}.
 */
.card {}
.card--old {}`;

export const PRIVATE_TARGETED_REMARK_CSS = `/** @component card
 * @modifier card--old {@deprecated}
 * @remarks deprecation {@for .card--old} - Replace old variant.
 * @remarks deprecation {@for .card--old} {@private} - Private migration detail.
 */
.card {}
.card--old {}`;

export const MEMBER_NAMES_CSS = `/** @component button - Button.
 * @modifier .button--busy {@as loading} - Busy.
 * @part .button__icon {@as glyph} - Icon.
 * @wrapper .frame {@as shell} - Frame.
 * @structure
 * .button { .frame {} }
 */
.button {}
.button--busy {}
.button__icon {}
.frame {}`;
