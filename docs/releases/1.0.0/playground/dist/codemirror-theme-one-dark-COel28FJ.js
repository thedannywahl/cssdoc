import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { a as t, n } from "./lezer-highlight-DXDKkzbi.js";
import { r, y as i } from "./codemirror-view-BTPHo2ee.js";
import { S as a, T as o, t as s } from "./codemirror-language-B_IFfHJq.js";
// node_modules/.pnpm/@codemirror+theme-one-dark@6.1.3/node_modules/@codemirror/theme-one-dark/dist/index.js
var c, l, u, d, f, p, m, h, g, _, v, y, b, x, S, C, w, T, E;
function D() {
	return (D = e((() => {
		i(), a(), n(), c = "#e5c07b", l = "#e06c75", u = "#56b6c2", d = "#ffffff", f = "#abb2bf", p = "#7d8799", m = "#61afef", h = "#98c379", g = "#d19a66", _ = "#c678dd", v = "#21252b", y = "#2c313a", b = "#282c34", x = "#353a42", S = "#3E4451", C = "#528bff", w = /*@__PURE__*/ r.theme({
			"&": {
				color: f,
				backgroundColor: b
			},
			".cm-content": { caretColor: C },
			".cm-cursor, .cm-dropCursor": { borderLeftColor: C },
			"&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection": { backgroundColor: S },
			".cm-panels": {
				backgroundColor: v,
				color: f
			},
			".cm-panels.cm-panels-top": { borderBottom: "2px solid black" },
			".cm-panels.cm-panels-bottom": { borderTop: "2px solid black" },
			".cm-searchMatch": {
				backgroundColor: "#72a1ff59",
				outline: "1px solid #457dff"
			},
			".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "#6199ff2f" },
			".cm-activeLine": { backgroundColor: "#6699ff0b" },
			".cm-selectionMatch": { backgroundColor: "#aafe661a" },
			"&.cm-focused .cm-matchingBracket, &.cm-focused .cm-nonmatchingBracket": { backgroundColor: "#bad0f847" },
			".cm-gutters": {
				backgroundColor: b,
				color: p,
				border: "none"
			},
			".cm-activeLineGutter": { backgroundColor: y },
			".cm-foldPlaceholder": {
				backgroundColor: "transparent",
				border: "none",
				color: "#ddd"
			},
			".cm-tooltip": {
				border: "none",
				backgroundColor: x
			},
			".cm-tooltip .cm-tooltip-arrow:before": {
				borderTopColor: "transparent",
				borderBottomColor: "transparent"
			},
			".cm-tooltip .cm-tooltip-arrow:after": {
				borderTopColor: x,
				borderBottomColor: x
			},
			".cm-tooltip-autocomplete": { "& > ul > li[aria-selected]": {
				backgroundColor: y,
				color: f
			} }
		}, { dark: !0 }), T = /*@__PURE__*/ s.define([
			{
				tag: t.keyword,
				color: _
			},
			{
				tag: [
					t.name,
					t.deleted,
					t.character,
					t.propertyName,
					t.macroName
				],
				color: l
			},
			{
				tag: [/*@__PURE__*/ t.function(t.variableName), t.labelName],
				color: m
			},
			{
				tag: [
					t.color,
					/*@__PURE__*/ t.constant(t.name),
					/*@__PURE__*/ t.standard(t.name)
				],
				color: g
			},
			{
				tag: [/*@__PURE__*/ t.definition(t.name), t.separator],
				color: f
			},
			{
				tag: [
					t.typeName,
					t.className,
					t.number,
					t.changed,
					t.annotation,
					t.modifier,
					t.self,
					t.namespace
				],
				color: c
			},
			{
				tag: [
					t.operator,
					t.operatorKeyword,
					t.url,
					t.escape,
					t.regexp,
					t.link,
					/*@__PURE__*/ t.special(t.string)
				],
				color: u
			},
			{
				tag: [t.meta, t.comment],
				color: p
			},
			{
				tag: t.strong,
				fontWeight: "bold"
			},
			{
				tag: t.emphasis,
				fontStyle: "italic"
			},
			{
				tag: t.strikethrough,
				textDecoration: "line-through"
			},
			{
				tag: t.link,
				color: p,
				textDecoration: "underline"
			},
			{
				tag: t.heading,
				fontWeight: "bold",
				color: l
			},
			{
				tag: [
					t.atom,
					t.bool,
					/*@__PURE__*/ t.special(t.variableName)
				],
				color: g
			},
			{
				tag: [
					t.processingInstruction,
					t.string,
					t.inserted
				],
				color: h
			},
			{
				tag: t.invalid,
				color: d
			}
		]), E = [w, /*@__PURE__*/ o(T)];
	})))();
}
D();
export { E as oneDark };
