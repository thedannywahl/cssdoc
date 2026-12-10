import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { n as t, t as n } from "./decode-named-character-reference-BpDHbg2W.js";
import { n as r, r as i } from "./micromark-util-chunked-nWECEbl4.js";
import { n as a } from "./micromark-util-normalize-identifier-BHAfD46s.js";
import { a as o, c as s, d as c, i as l, l as u, n as d, o as f, r as p, s as m, t as h, u as g } from "./micromark-util-character-DdvjG1Fw.js";
import { n as _, r as v, t as y } from "./micromark-factory-space-DyS5xBLu.js";
import { n as b, t as x } from "./micromark-util-edit-map-DoIHoKbV.js";
import { n as S, t as C } from "./micromark-util-classify-character-RPoGLYvs.js";
import { n as w } from "./micromark-util-resolve-all-Clst0-ge.js";
import { n as T, t as E } from "./micromark-util-subtokenize-BXiQ4Vjm.js";
import { n as D, t as O } from "./micromark-factory-destination-DpJ_IijV.js";
import { n as k, t as A } from "./micromark-factory-label-B_qGsoWJ.js";
import { n as j, t as M } from "./micromark-factory-title-D8E0m_WQ.js";
import { n as N, t as P } from "./micromark-factory-whitespace-CTnLAjZz.js";
import { n as F, r as I, t as ee } from "./micromark-util-html-tag-name-DM1w1SN-.js";
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/attention.js
function L(e, t) {
	let n = -1, a;
	for (; ++n < e.length;) if (e[n][0] === "enter" && e[n][1].type === "attentionSequence" && e[n][1]._close) {
		let o = n;
		for (; o--;) if (e[o][0] === "exit" && e[o][1].type === "attentionSequence" && e[o][1]._open && t.sliceSerialize(e[o][1]).charCodeAt(0) === t.sliceSerialize(e[n][1]).charCodeAt(0)) {
			if ((e[o][1]._close || e[n][1]._open) && (e[n][1].end.offset - e[n][1].start.offset) % 3 && !((e[o][1].end.offset - e[o][1].start.offset + e[n][1].end.offset - e[n][1].start.offset) % 3)) continue;
			let s = e[o][1].end.offset - e[o][1].start.offset > 1 && e[n][1].end.offset - e[n][1].start.offset > 1 ? 2 : 1, c = { ...e[o][1].end }, l = { ...e[n][1].start };
			z(c, -s), z(l, s);
			let u = {
				type: s > 1 ? "strongSequence" : "emphasisSequence",
				start: c,
				end: { ...e[o][1].end }
			}, d = {
				type: s > 1 ? "strongSequence" : "emphasisSequence",
				start: { ...e[n][1].start },
				end: l
			}, f = {
				type: s > 1 ? "strongText" : "emphasisText",
				start: { ...e[o][1].end },
				end: { ...e[n][1].start }
			}, p = {
				type: s > 1 ? "strong" : "emphasis",
				start: { ...u.start },
				end: { ...d.end }
			};
			e[o][1].end = { ...u.start }, e[n][1].start = { ...d.end }, a = [], e[o][1].end.offset - e[o][1].start.offset && (a = r(a, [[
				"enter",
				e[o][1],
				t
			], [
				"exit",
				e[o][1],
				t
			]])), a = r(a, [
				[
					"enter",
					p,
					t
				],
				[
					"enter",
					u,
					t
				],
				[
					"exit",
					u,
					t
				],
				[
					"enter",
					f,
					t
				]
			]), a = r(a, w(t.parser.constructs.insideSpan.null, e.slice(o + 1, n), t)), a = r(a, [
				[
					"exit",
					f,
					t
				],
				[
					"enter",
					d,
					t
				],
				[
					"exit",
					d,
					t
				],
				[
					"exit",
					p,
					t
				]
			]);
			let m = 0;
			e[n][1].end.offset - e[n][1].start.offset && (m = 2, a = r(a, [[
				"enter",
				e[n][1],
				t
			], [
				"exit",
				e[n][1],
				t
			]])), i(e, o - 1, n - o + 3, a), n = o + a.length - m - 2;
			break;
		}
	}
	for (n = -1; ++n < e.length;) e[n][1].type === "attentionSequence" && (e[n][1].type = "data");
	return e;
}
function R(e, t) {
	let n = this.parser.constructs.attentionMarkers.null, r = this.previous, i = C(r), a;
	return o;
	function o(t) {
		return a = t, e.enter("attentionSequence"), s(t);
	}
	function s(o) {
		if (o === a) return e.consume(o), s;
		let c = e.exit("attentionSequence"), l = C(o), u = !l || l === 2 && i || n.includes(o) && o !== 42 && o !== 95, d = !i || i === 2 && l || n.includes(r) && r !== 42 && r !== 95;
		return c._open = !!(a === 42 ? u : u && (i || !d)), c._close = !!(a === 42 ? d : d && (l || !u)), t(o);
	}
}
function z(e, t) {
	e.column += t, e.offset += t, e._bufferIndex += t;
}
var B;
function V() {
	return (V = e((() => {
		S(), B = {
			name: "attention",
			resolveAll: L,
			tokenize: R
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/autolink.js
function H(e, t, n) {
	let r = 0;
	return i;
	function i(t) {
		return e.enter("autolink"), e.enter("autolinkMarker"), e.consume(t), e.exit("autolinkMarker"), e.enter("autolinkProtocol"), a;
	}
	function a(t) {
		return h(t) ? (e.consume(t), o) : t === 64 ? n(t) : u(t);
	}
	function o(e) {
		return e === 43 || e === 45 || e === 46 || d(e) ? (r = 1, s(e)) : u(e);
	}
	function s(t) {
		return t === 58 ? (e.consume(t), r = 0, c) : (t === 43 || t === 45 || t === 46 || d(t)) && r++ < 32 ? (e.consume(t), s) : (r = 0, u(t));
	}
	function c(r) {
		return r === 62 ? (e.exit("autolinkProtocol"), e.enter("autolinkMarker"), e.consume(r), e.exit("autolinkMarker"), e.exit("autolink"), t) : r === null || r === 32 || r === 60 || l(r) ? n(r) : (e.consume(r), c);
	}
	function u(t) {
		return t === 64 ? (e.consume(t), f) : p(t) ? (e.consume(t), u) : n(t);
	}
	function f(e) {
		return d(e) ? m(e) : n(e);
	}
	function m(n) {
		return n === 46 ? (e.consume(n), r = 0, f) : n === 62 ? (e.exit("autolinkProtocol").type = "autolinkEmail", e.enter("autolinkMarker"), e.consume(n), e.exit("autolinkMarker"), e.exit("autolink"), t) : g(n);
	}
	function g(t) {
		if ((t === 45 || d(t)) && r++ < 63) {
			let n = t === 45 ? g : m;
			return e.consume(t), n;
		}
		return n(t);
	}
}
var U;
function W() {
	return (W = e((() => {
		s(), U = {
			name: "autolink",
			tokenize: H
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/blank-line.js
function te(e, t, n) {
	return r;
	function r(t) {
		return c(t) ? y(e, i, "linePrefix")(t) : i(t);
	}
	function i(e) {
		return e === null || u(e) ? t(e) : n(e);
	}
}
var G;
function K() {
	return (K = e((() => {
		v(), s(), G = {
			partial: !0,
			tokenize: te
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/block-quote.js
function ne(e, t, n) {
	let r = this;
	return i;
	function i(t) {
		if (t === 62) {
			let n = r.containerState;
			return n.open ||= (e.enter("blockQuote", { _container: !0 }), !0), e.enter("blockQuotePrefix"), e.enter("blockQuoteMarker"), e.consume(t), e.exit("blockQuoteMarker"), a;
		}
		return n(t);
	}
	function a(n) {
		return c(n) ? (e.enter("blockQuotePrefixWhitespace"), e.consume(n), e.exit("blockQuotePrefixWhitespace"), e.exit("blockQuotePrefix"), t) : (e.exit("blockQuotePrefix"), t(n));
	}
}
function re(e, t, n) {
	let r = this;
	return i;
	function i(t) {
		return c(t) ? y(e, a, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(t) : a(t);
	}
	function a(r) {
		return e.attempt(q, t, n)(r);
	}
}
function ie(e) {
	e.exit("blockQuote");
}
var q;
function ae() {
	return (ae = e((() => {
		v(), s(), q = {
			continuation: { tokenize: re },
			exit: ie,
			name: "blockQuote",
			tokenize: ne
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/character-escape.js
function oe(e, t, n) {
	return r;
	function r(t) {
		return e.enter("characterEscape"), e.enter("escapeMarker"), e.consume(t), e.exit("escapeMarker"), i;
	}
	function i(r) {
		return m(r) ? (e.enter("characterEscapeValue"), e.consume(r), e.exit("characterEscapeValue"), e.exit("characterEscape"), t) : n(r);
	}
}
var se;
function ce() {
	return (ce = e((() => {
		s(), se = {
			name: "characterEscape",
			tokenize: oe
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/character-reference.js
function le(e, t, r) {
	let i = this, a = 0, s, c;
	return l;
	function l(t) {
		return e.enter("characterReference"), e.enter("characterReferenceMarker"), e.consume(t), e.exit("characterReferenceMarker"), u;
	}
	function u(t) {
		return t === 35 ? (e.enter("characterReferenceMarkerNumeric"), e.consume(t), e.exit("characterReferenceMarkerNumeric"), p) : (e.enter("characterReferenceValue"), s = 31, c = d, m(t));
	}
	function p(t) {
		return t === 88 || t === 120 ? (e.enter("characterReferenceMarkerHexadecimal"), e.consume(t), e.exit("characterReferenceMarkerHexadecimal"), e.enter("characterReferenceValue"), s = 6, c = f, m) : (e.enter("characterReferenceValue"), s = 7, c = o, m(t));
	}
	function m(o) {
		if (o === 59 && a) {
			let a = e.exit("characterReferenceValue");
			return c === d && !n(i.sliceSerialize(a)) ? r(o) : (e.enter("characterReferenceMarker"), e.consume(o), e.exit("characterReferenceMarker"), e.exit("characterReference"), t);
		}
		return c(o) && a++ < s ? (e.consume(o), m) : r(o);
	}
}
var ue;
function de() {
	return (de = e((() => {
		t(), s(), ue = {
			name: "characterReference",
			tokenize: le
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/partial-non-lazy-continuation.js
function fe(e, t, n) {
	let r = this;
	return i;
	function i(t) {
		return t === null ? n(t) : (e.enter("lineEnding"), e.consume(t), e.exit("lineEnding"), a);
	}
	function a(e) {
		return r.parser.lazy[r.now().line] ? n(e) : t(e);
	}
}
var J;
function Y() {
	return (Y = e((() => {
		J = {
			partial: !0,
			tokenize: fe
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/code-fenced.js
function pe(e, t, n) {
	let r = this, i = {
		partial: !0,
		tokenize: w
	}, a = 0, o = 0, s;
	return l;
	function l(e) {
		return d(e);
	}
	function d(t) {
		let n = r.events[r.events.length - 1];
		return a = n && n[1].type === "linePrefix" ? n[2].sliceSerialize(n[1], !0).length : 0, s = t, e.enter("codeFenced"), e.enter("codeFencedFence"), e.enter("codeFencedFenceSequence"), f(t);
	}
	function f(t) {
		return t === s ? (o++, e.consume(t), f) : o < 3 ? n(t) : (e.exit("codeFencedFenceSequence"), c(t) ? y(e, p, "whitespace")(t) : p(t));
	}
	function p(n) {
		return n === null || u(n) ? (e.exit("codeFencedFence"), r.interrupt ? t(n) : e.check(J, _, C)(n)) : (e.enter("codeFencedFenceInfo"), e.enter("chunkString", { contentType: "string" }), m(n));
	}
	function m(t) {
		return t === null || u(t) ? (e.exit("chunkString"), e.exit("codeFencedFenceInfo"), p(t)) : c(t) ? (e.exit("chunkString"), e.exit("codeFencedFenceInfo"), y(e, h, "whitespace")(t)) : t === 96 && t === s ? n(t) : (e.consume(t), m);
	}
	function h(t) {
		return t === null || u(t) ? p(t) : (e.enter("codeFencedFenceMeta"), e.enter("chunkString", { contentType: "string" }), g(t));
	}
	function g(t) {
		return t === null || u(t) ? (e.exit("chunkString"), e.exit("codeFencedFenceMeta"), p(t)) : t === 96 && t === s ? n(t) : (e.consume(t), g);
	}
	function _(t) {
		return e.attempt(i, C, v)(t);
	}
	function v(t) {
		return e.enter("lineEnding"), e.consume(t), e.exit("lineEnding"), b;
	}
	function b(t) {
		return a > 0 && c(t) ? y(e, x, "linePrefix", a + 1)(t) : x(t);
	}
	function x(t) {
		return t === null || u(t) ? e.check(J, _, C)(t) : (e.enter("codeFlowValue"), S(t));
	}
	function S(t) {
		return t === null || u(t) ? (e.exit("codeFlowValue"), x(t)) : (e.consume(t), S);
	}
	function C(n) {
		return e.exit("codeFenced"), t(n);
	}
	function w(e, t, n) {
		let i = 0;
		return a;
		function a(t) {
			return e.enter("lineEnding"), e.consume(t), e.exit("lineEnding"), l;
		}
		function l(t) {
			return e.enter("codeFencedFence"), c(t) ? y(e, d, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(t) : d(t);
		}
		function d(t) {
			return t === s ? (e.enter("codeFencedFenceSequence"), f(t)) : n(t);
		}
		function f(t) {
			return t === s ? (i++, e.consume(t), f) : i >= o ? (e.exit("codeFencedFenceSequence"), c(t) ? y(e, p, "whitespace")(t) : p(t)) : n(t);
		}
		function p(r) {
			return r === null || u(r) ? (e.exit("codeFencedFence"), t(r)) : n(r);
		}
	}
}
var me;
function he() {
	return (he = e((() => {
		v(), s(), Y(), me = {
			concrete: !0,
			name: "codeFenced",
			tokenize: pe
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/code-indented.js
function ge(e, t, n) {
	return r;
	function r(t) {
		return e.enter("codeIndented"), _(e, i, n, "linePrefix", 4, 4)(t);
	}
	function i(t) {
		return t === null ? o(t) : u(t) ? e.attempt(ye, i, o)(t) : (e.enter("codeFlowValue"), a(t));
	}
	function a(t) {
		return t === null || u(t) ? (e.exit("codeFlowValue"), i(t)) : (e.consume(t), a);
	}
	function o(n) {
		return e.exit("codeIndented"), t(n);
	}
}
function _e(e, t, n) {
	let r = this;
	return i;
	function i(o) {
		return r.parser.lazy[r.now().line] ? n(o) : u(o) ? (e.enter("lineEnding"), e.consume(o), e.exit("lineEnding"), i) : _(e, t, a, "linePrefix", 4, 4)(o);
	}
	function a(e) {
		return u(e) ? i(e) : n(e);
	}
}
var ve, ye;
function be() {
	return (be = e((() => {
		v(), s(), ve = {
			name: "codeIndented",
			tokenize: ge
		}, ye = {
			partial: !0,
			tokenize: _e
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/code-text.js
function xe(e) {
	let t = e.length - 4, n = 3, r, i;
	if ((e[n][1].type === "lineEnding" || e[n][1].type === "space") && (e[t][1].type === "lineEnding" || e[t][1].type === "space")) {
		for (r = n; ++r < t;) if (e[r][1].type === "codeTextData") {
			e[n][1].type = "codeTextPadding", e[t][1].type = "codeTextPadding", n += 2, t -= 2;
			break;
		}
	}
	for (r = n - 1, t++; ++r <= t;) i === void 0 ? r !== t && e[r][1].type !== "lineEnding" && (i = r) : (r === t || e[r][1].type === "lineEnding") && (e[i][1].type = "codeTextData", r !== i + 2 && (e[i][1].end = e[r - 1][1].end, e.splice(i + 2, r - i - 2), t -= r - i - 2, r = i + 2), i = void 0);
	return e;
}
function Se(e) {
	return e !== 96 || this.events[this.events.length - 1][1].type === "characterEscape";
}
function Ce(e, t, n) {
	let r = 0, i, a;
	return o;
	function o(t) {
		return e.enter("codeText"), e.enter("codeTextSequence"), s(t);
	}
	function s(t) {
		return t === 96 ? (e.consume(t), r++, s) : (e.exit("codeTextSequence"), c(t));
	}
	function c(t) {
		return t === null ? n(t) : t === 32 ? (e.enter("space"), e.consume(t), e.exit("space"), c) : t === 96 ? (a = e.enter("codeTextSequence"), i = 0, d(t)) : u(t) ? (e.enter("lineEnding"), e.consume(t), e.exit("lineEnding"), c) : (e.enter("codeTextData"), l(t));
	}
	function l(t) {
		return t === null || t === 32 || t === 96 || u(t) ? (e.exit("codeTextData"), c(t)) : (e.consume(t), l);
	}
	function d(n) {
		return n === 96 ? (e.consume(n), i++, d) : i === r ? (e.exit("codeTextSequence"), e.exit("codeText"), t(n)) : (a.type = "codeTextData", l(n));
	}
}
var we;
function Te() {
	return (Te = e((() => {
		s(), we = {
			name: "codeText",
			previous: Se,
			resolve: xe,
			tokenize: Ce
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/content.js
function Ee(e) {
	return T(e), e;
}
function De(e, t) {
	let n;
	return r;
	function r(t) {
		return e.enter("content"), n = e.enter("chunkContent", { contentType: "content" }), i(t);
	}
	function i(t) {
		return t === null ? a(t) : u(t) ? e.check(Ae, o, a)(t) : (e.consume(t), i);
	}
	function a(n) {
		return e.exit("chunkContent"), e.exit("content"), t(n);
	}
	function o(t) {
		return e.consume(t), e.exit("chunkContent"), n.next = e.enter("chunkContent", {
			contentType: "content",
			previous: n
		}), n = n.next, i;
	}
}
function Oe(e, t, n) {
	let r = this;
	return i;
	function i(t) {
		return e.exit("chunkContent"), e.enter("lineEnding"), e.consume(t), e.exit("lineEnding"), y(e, a, "linePrefix");
	}
	function a(i) {
		if (i === null || u(i)) return n(i);
		let a = r.events[r.events.length - 1];
		return !r.parser.constructs.disable.null.includes("codeIndented") && a && a[1].type === "linePrefix" && a[2].sliceSerialize(a[1], !0).length >= 4 ? t(i) : e.interrupt(r.parser.constructs.flow, n, t)(i);
	}
}
var ke, Ae;
function je() {
	return (je = e((() => {
		v(), s(), E(), ke = {
			resolve: Ee,
			tokenize: De
		}, Ae = {
			partial: !0,
			tokenize: Oe
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/definition.js
function Me(e, t, n) {
	let r = this, i;
	return o;
	function o(t) {
		return e.enter("definition"), s(t);
	}
	function s(t) {
		return A.call(r, e, l, n, "definitionLabel", "definitionLabelMarker", "definitionLabelString")(t);
	}
	function l(t) {
		return i = a(r.sliceSerialize(r.events[r.events.length - 1][1]).slice(1, -1)), t === 58 ? (e.enter("definitionMarker"), e.consume(t), e.exit("definitionMarker"), d) : n(t);
	}
	function d(t) {
		return g(t) ? P(e, f)(t) : f(t);
	}
	function f(t) {
		return O(e, p, n, "definitionDestination", "definitionDestinationLiteral", "definitionDestinationLiteralMarker", "definitionDestinationRaw", "definitionDestinationString")(t);
	}
	function p(t) {
		return e.attempt(Fe, m, m)(t);
	}
	function m(t) {
		return c(t) ? y(e, h, "whitespace")(t) : h(t);
	}
	function h(a) {
		return a === null || u(a) ? (e.exit("definition"), r.parser.defined.push(i), t(a)) : n(a);
	}
}
function Ne(e, t, n) {
	return r;
	function r(t) {
		return g(t) ? P(e, i)(t) : n(t);
	}
	function i(t) {
		return M(e, a, n, "definitionTitle", "definitionTitleMarker", "definitionTitleString")(t);
	}
	function a(t) {
		return c(t) ? y(e, o, "whitespace")(t) : o(t);
	}
	function o(e) {
		return e === null || u(e) ? t(e) : n(e);
	}
}
var Pe, Fe;
function Ie() {
	return (Ie = e((() => {
		D(), k(), v(), j(), N(), s(), Pe = {
			name: "definition",
			tokenize: Me
		}, Fe = {
			partial: !0,
			tokenize: Ne
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/hard-break-escape.js
function Le(e, t, n) {
	return r;
	function r(t) {
		return e.enter("hardBreakEscape"), e.consume(t), i;
	}
	function i(r) {
		return u(r) ? (e.exit("hardBreakEscape"), t(r)) : n(r);
	}
}
var Re;
function ze() {
	return (ze = e((() => {
		s(), Re = {
			name: "hardBreakEscape",
			tokenize: Le
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/heading-atx.js
function Be(e, t) {
	let n = e.length - 2, r = 3;
	if (e[r][1].type === "whitespace" && (r += 2), n - 2 > r && e[n][1].type === "whitespace" && (n -= 2), e[n][1].type === "atxHeadingSequence" && (r === n - 1 || n - 4 > r && e[n - 2][1].type === "whitespace") && (n -= r + 1 === n ? 2 : 4), n > r) {
		let a = {
			type: "atxHeadingText",
			start: e[r][1].start,
			end: e[n][1].end
		}, o = {
			type: "chunkText",
			start: e[r][1].start,
			end: e[n][1].end,
			contentType: "text"
		};
		i(e, r, n - r + 1, [
			[
				"enter",
				a,
				t
			],
			[
				"enter",
				o,
				t
			],
			[
				"exit",
				o,
				t
			],
			[
				"exit",
				a,
				t
			]
		]);
	}
	return e;
}
function Ve(e, t, n) {
	let r = 0;
	return i;
	function i(t) {
		return e.enter("atxHeading"), a(t);
	}
	function a(t) {
		return e.enter("atxHeadingSequence"), o(t);
	}
	function o(t) {
		return t === 35 && r++ < 6 ? (e.consume(t), o) : t === null || g(t) ? (e.exit("atxHeadingSequence"), s(t)) : n(t);
	}
	function s(n) {
		return n === 35 ? (e.enter("atxHeadingSequence"), l(n)) : n === null || u(n) ? (e.exit("atxHeading"), t(n)) : c(n) ? y(e, s, "whitespace")(n) : (e.enter("atxHeadingText"), d(n));
	}
	function l(t) {
		return t === 35 ? (e.consume(t), l) : (e.exit("atxHeadingSequence"), s(t));
	}
	function d(t) {
		return t === null || t === 35 || g(t) ? (e.exit("atxHeadingText"), s(t)) : (e.consume(t), d);
	}
}
var He;
function Ue() {
	return (Ue = e((() => {
		v(), s(), He = {
			name: "headingAtx",
			resolve: Be,
			tokenize: Ve
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/html-flow.js
function We(e) {
	let t = e.length;
	for (; t-- && (e[t][0] !== "enter" || e[t][1].type !== "htmlFlow"););
	return t > 1 && e[t - 2][1].type === "linePrefix" && (e[t][1].start = e[t - 2][1].start, e[t + 1][1].start = e[t - 2][1].start, e.splice(t - 2, 2)), e;
}
function Ge(e, t, n) {
	let r = this, i, a, o, s, l;
	return f;
	function f(e) {
		return p(e);
	}
	function p(t) {
		return e.enter("htmlFlow"), e.enter("htmlFlowData"), e.consume(t), m;
	}
	function m(s) {
		return s === 33 ? (e.consume(s), _) : s === 47 ? (e.consume(s), a = !0, b) : s === 63 ? (e.consume(s), i = 3, r.interrupt ? t : H) : h(s) ? (e.consume(s), o = String.fromCharCode(s), x) : n(s);
	}
	function _(a) {
		return a === 45 ? (e.consume(a), i = 2, v) : a === 91 ? (e.consume(a), i = 5, s = 0, y) : h(a) ? (e.consume(a), i = 4, r.interrupt ? t : H) : n(a);
	}
	function v(i) {
		return i === 45 ? (e.consume(i), r.interrupt ? t : H) : n(i);
	}
	function y(i) {
		return i === "CDATA[".charCodeAt(s++) ? (e.consume(i), s === 6 ? r.interrupt ? t : N : y) : n(i);
	}
	function b(t) {
		return h(t) ? (e.consume(t), o = String.fromCharCode(t), x) : n(t);
	}
	function x(s) {
		if (s === null || s === 47 || s === 62 || g(s)) {
			let c = s === 47, l = o.toLowerCase();
			return !c && !a && F.includes(l) ? (i = 1, r.interrupt ? t(s) : N(s)) : ee.includes(o.toLowerCase()) ? (i = 6, c ? (e.consume(s), S) : r.interrupt ? t(s) : N(s)) : (i = 7, r.interrupt && !r.parser.lazy[r.now().line] ? n(s) : a ? C(s) : w(s));
		}
		return s === 45 || d(s) ? (e.consume(s), o += String.fromCharCode(s), x) : n(s);
	}
	function S(i) {
		return i === 62 ? (e.consume(i), r.interrupt ? t : N) : n(i);
	}
	function C(t) {
		return c(t) ? (e.consume(t), C) : j(t);
	}
	function w(t) {
		return t === 47 ? (e.consume(t), j) : t === 58 || t === 95 || h(t) ? (e.consume(t), T) : c(t) ? (e.consume(t), w) : j(t);
	}
	function T(t) {
		return t === 45 || t === 46 || t === 58 || t === 95 || d(t) ? (e.consume(t), T) : E(t);
	}
	function E(t) {
		return t === 61 ? (e.consume(t), D) : c(t) ? (e.consume(t), E) : w(t);
	}
	function D(t) {
		return t === null || t === 60 || t === 61 || t === 62 || t === 96 ? n(t) : t === 34 || t === 39 ? (e.consume(t), l = t, O) : c(t) ? (e.consume(t), D) : k(t);
	}
	function O(t) {
		return t === l ? (e.consume(t), l = null, A) : t === null || u(t) ? n(t) : (e.consume(t), O);
	}
	function k(t) {
		return t === null || t === 34 || t === 39 || t === 47 || t === 60 || t === 61 || t === 62 || t === 96 || g(t) ? E(t) : (e.consume(t), k);
	}
	function A(e) {
		return e === 47 || e === 62 || c(e) ? w(e) : n(e);
	}
	function j(t) {
		return t === 62 ? (e.consume(t), M) : n(t);
	}
	function M(t) {
		return t === null || u(t) ? N(t) : c(t) ? (e.consume(t), M) : n(t);
	}
	function N(t) {
		return t === 45 && i === 2 ? (e.consume(t), R) : t === 60 && i === 1 ? (e.consume(t), z) : t === 62 && i === 4 ? (e.consume(t), U) : t === 63 && i === 3 ? (e.consume(t), H) : t === 93 && i === 5 ? (e.consume(t), V) : u(t) && (i === 6 || i === 7) ? (e.exit("htmlFlowData"), e.check(Je, W, P)(t)) : t === null || u(t) ? (e.exit("htmlFlowData"), P(t)) : (e.consume(t), N);
	}
	function P(t) {
		return e.check(J, I, W)(t);
	}
	function I(t) {
		return e.enter("lineEnding"), e.consume(t), e.exit("lineEnding"), L;
	}
	function L(t) {
		return t === null || u(t) ? P(t) : (e.enter("htmlFlowData"), N(t));
	}
	function R(t) {
		return t === 45 ? (e.consume(t), H) : N(t);
	}
	function z(t) {
		return t === 47 ? (e.consume(t), o = "", B) : N(t);
	}
	function B(t) {
		if (t === 62) {
			let n = o.toLowerCase();
			return F.includes(n) ? (e.consume(t), U) : N(t);
		}
		return h(t) && o.length < 8 ? (e.consume(t), o += String.fromCharCode(t), B) : N(t);
	}
	function V(t) {
		return t === 93 ? (e.consume(t), H) : N(t);
	}
	function H(t) {
		return t === 62 ? (e.consume(t), U) : t === 45 && i === 2 ? (e.consume(t), H) : N(t);
	}
	function U(t) {
		return t === null || u(t) ? (e.exit("htmlFlowData"), W(t)) : (e.consume(t), U);
	}
	function W(n) {
		return e.exit("htmlFlow"), t(n);
	}
}
function Ke(e, t, n) {
	return r;
	function r(r) {
		return e.enter("lineEnding"), e.consume(r), e.exit("lineEnding"), e.attempt(G, t, n);
	}
}
var qe, Je;
function Ye() {
	return (Ye = e((() => {
		s(), I(), K(), Y(), qe = {
			concrete: !0,
			name: "htmlFlow",
			resolveTo: We,
			tokenize: Ge
		}, Je = {
			partial: !0,
			tokenize: Ke
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/html-text.js
function Xe(e, t, n) {
	let r = this, i, a, o;
	return s;
	function s(t) {
		return e.enter("htmlText"), e.enter("htmlTextData"), e.consume(t), l;
	}
	function l(t) {
		return t === 33 ? (e.consume(t), f) : t === 47 ? (e.consume(t), D) : t === 63 ? (e.consume(t), T) : h(t) ? (e.consume(t), A) : n(t);
	}
	function f(t) {
		return t === 45 ? (e.consume(t), p) : t === 91 ? (e.consume(t), a = 0, b) : h(t) ? (e.consume(t), w) : n(t);
	}
	function p(t) {
		return t === 45 ? (e.consume(t), v) : n(t);
	}
	function m(t) {
		return t === null ? n(t) : t === 45 ? (e.consume(t), _) : u(t) ? (o = m, R(t)) : (e.consume(t), m);
	}
	function _(t) {
		return t === 45 ? (e.consume(t), v) : m(t);
	}
	function v(e) {
		return e === 62 ? L(e) : e === 45 ? _(e) : m(e);
	}
	function b(t) {
		return t === "CDATA[".charCodeAt(a++) ? (e.consume(t), a === 6 ? x : b) : n(t);
	}
	function x(t) {
		return t === null ? n(t) : t === 93 ? (e.consume(t), S) : u(t) ? (o = x, R(t)) : (e.consume(t), x);
	}
	function S(t) {
		return t === 93 ? (e.consume(t), C) : x(t);
	}
	function C(t) {
		return t === 62 ? L(t) : t === 93 ? (e.consume(t), C) : x(t);
	}
	function w(t) {
		return t === null || t === 62 ? L(t) : u(t) ? (o = w, R(t)) : (e.consume(t), w);
	}
	function T(t) {
		return t === null ? n(t) : t === 63 ? (e.consume(t), E) : u(t) ? (o = T, R(t)) : (e.consume(t), T);
	}
	function E(e) {
		return e === 62 ? L(e) : T(e);
	}
	function D(t) {
		return h(t) ? (e.consume(t), O) : n(t);
	}
	function O(t) {
		return t === 45 || d(t) ? (e.consume(t), O) : k(t);
	}
	function k(t) {
		return u(t) ? (o = k, R(t)) : c(t) ? (e.consume(t), k) : L(t);
	}
	function A(t) {
		return t === 45 || d(t) ? (e.consume(t), A) : t === 47 || t === 62 || g(t) ? j(t) : n(t);
	}
	function j(t) {
		return t === 47 ? (e.consume(t), L) : t === 58 || t === 95 || h(t) ? (e.consume(t), M) : u(t) ? (o = j, R(t)) : c(t) ? (e.consume(t), j) : L(t);
	}
	function M(t) {
		return t === 45 || t === 46 || t === 58 || t === 95 || d(t) ? (e.consume(t), M) : N(t);
	}
	function N(t) {
		return t === 61 ? (e.consume(t), P) : u(t) ? (o = N, R(t)) : c(t) ? (e.consume(t), N) : j(t);
	}
	function P(t) {
		return t === null || t === 60 || t === 61 || t === 62 || t === 96 ? n(t) : t === 34 || t === 39 ? (e.consume(t), i = t, F) : u(t) ? (o = P, R(t)) : c(t) ? (e.consume(t), P) : (e.consume(t), I);
	}
	function F(t) {
		return t === i ? (e.consume(t), i = void 0, ee) : t === null ? n(t) : u(t) ? (o = F, R(t)) : (e.consume(t), F);
	}
	function I(t) {
		return t === null || t === 34 || t === 39 || t === 60 || t === 61 || t === 96 ? n(t) : t === 47 || t === 62 || g(t) ? j(t) : (e.consume(t), I);
	}
	function ee(e) {
		return e === 47 || e === 62 || g(e) ? j(e) : n(e);
	}
	function L(r) {
		return r === 62 ? (e.consume(r), e.exit("htmlTextData"), e.exit("htmlText"), t) : n(r);
	}
	function R(t) {
		return e.exit("htmlTextData"), e.enter("lineEnding"), e.consume(t), e.exit("lineEnding"), z;
	}
	function z(t) {
		return c(t) ? y(e, B, "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(t) : B(t);
	}
	function B(t) {
		return e.enter("htmlTextData"), o(t);
	}
}
var Ze;
function Qe() {
	return (Qe = e((() => {
		v(), s(), Ze = {
			name: "htmlText",
			tokenize: Xe
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/label-end.js
function $e(e) {
	let t = -1, n = [];
	for (; ++t < e.length;) {
		let r = e[t][1];
		if (n.push(e[t]), r.type === "labelImage" || r.type === "labelLink" || r.type === "labelEnd") {
			let e = r.type === "labelImage" ? 4 : 2;
			r.type = "data", t += e;
		}
	}
	return e.length !== n.length && i(e, 0, e.length, n), e;
}
function et(e, t) {
	let n = e.length, a = 0, o, s, c;
	for (; n--;) {
		let t = e[n][1];
		if (o) {
			if (t.type === "link" || t.type === "labelLink" && t._inactive) break;
			e[n][0] === "enter" && t.type === "labelLink" && (t._inactive = !0);
		} else if (s) {
			if (e[n][0] === "enter" && (t.type === "labelImage" || t.type === "labelLink") && !t._balanced && (o = n, t.type !== "labelLink")) {
				a = 2;
				break;
			}
		} else t.type === "labelEnd" && (s = n);
	}
	let l = {
		type: e[o][1].type === "labelLink" ? "link" : "image",
		start: { ...e[o][1].start },
		end: { ...e[e.length - 1][1].end }
	}, u = {
		type: "label",
		start: { ...e[o][1].start },
		end: { ...e[s][1].end }
	}, d = {
		type: "labelText",
		start: { ...e[o + a + 2][1].end },
		end: { ...e[s - 2][1].start }
	};
	return c = [[
		"enter",
		l,
		t
	], [
		"enter",
		u,
		t
	]], c = r(c, e.slice(o + 1, o + a + 3)), c = r(c, [[
		"enter",
		d,
		t
	]]), c = r(c, w(t.parser.constructs.insideSpan.null, e.slice(o + a + 4, s - 3), t)), c = r(c, [
		[
			"exit",
			d,
			t
		],
		e[s - 2],
		e[s - 1],
		[
			"exit",
			u,
			t
		]
	]), c = r(c, e.slice(s + 1)), c = r(c, [[
		"exit",
		l,
		t
	]]), i(e, o, e.length, c), e;
}
function tt(e, t, n) {
	let r = this, i = r._labelStarts, o, s;
	if (i) {
		for (; i.length > 0 && i[i.length - 1]._balanced;) i.pop();
		o = i[i.length - 1];
	}
	return c;
	function c(t) {
		return o ? o._inactive ? f(t) : (s = r.parser.defined.includes(a(r.sliceSerialize({
			start: o.end,
			end: r.now()
		}))), e.enter("labelEnd"), e.enter("labelMarker"), e.consume(t), e.exit("labelMarker"), e.exit("labelEnd"), l) : n(t);
	}
	function l(t) {
		return t === 40 ? e.attempt(at, d, s ? d : f)(t) : t === 91 ? e.attempt(ot, d, s ? u : f)(t) : s ? d(t) : f(t);
	}
	function u(t) {
		return e.attempt(st, d, f)(t);
	}
	function d(e) {
		return i.pop(), t(e);
	}
	function f(e) {
		return o._balanced = !0, n(e);
	}
}
function nt(e, t, n) {
	return r;
	function r(t) {
		return e.enter("resource"), e.enter("resourceMarker"), e.consume(t), e.exit("resourceMarker"), i;
	}
	function i(t) {
		return g(t) ? P(e, a)(t) : a(t);
	}
	function a(t) {
		return t === 41 ? u(t) : O(e, o, s, "resourceDestination", "resourceDestinationLiteral", "resourceDestinationLiteralMarker", "resourceDestinationRaw", "resourceDestinationString", 32)(t);
	}
	function o(t) {
		return g(t) ? P(e, c)(t) : u(t);
	}
	function s(e) {
		return n(e);
	}
	function c(t) {
		return t === 34 || t === 39 || t === 40 ? M(e, l, n, "resourceTitle", "resourceTitleMarker", "resourceTitleString")(t) : u(t);
	}
	function l(t) {
		return g(t) ? P(e, u)(t) : u(t);
	}
	function u(r) {
		return r === 41 ? (e.enter("resourceMarker"), e.consume(r), e.exit("resourceMarker"), e.exit("resource"), t) : n(r);
	}
}
function rt(e, t, n) {
	let r = this;
	return i;
	function i(t) {
		return A.call(r, e, o, s, "reference", "referenceMarker", "referenceString")(t);
	}
	function o(e) {
		return r.parser.defined.includes(a(r.sliceSerialize(r.events[r.events.length - 1][1]).slice(1, -1))) ? t(e) : n(e);
	}
	function s(e) {
		return n(e);
	}
}
function it(e, t, n) {
	return r;
	function r(t) {
		return e.enter("reference"), e.enter("referenceMarker"), e.consume(t), e.exit("referenceMarker"), i;
	}
	function i(r) {
		return r === 93 ? (e.enter("referenceMarker"), e.consume(r), e.exit("referenceMarker"), e.exit("reference"), t) : n(r);
	}
}
var X, at, ot, st;
function Z() {
	return (Z = e((() => {
		D(), k(), j(), N(), s(), X = {
			name: "labelEnd",
			resolveAll: $e,
			resolveTo: et,
			tokenize: tt
		}, at = { tokenize: nt }, ot = { tokenize: rt }, st = { tokenize: it };
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/label-start-image.js
function ct(e, t, n) {
	let r = this, i;
	return a;
	function a(t) {
		return e.enter("labelImage"), e.enter("labelImageMarker"), e.consume(t), e.exit("labelImageMarker"), o;
	}
	function o(t) {
		return t === 91 ? (e.enter("labelMarker"), e.consume(t), e.exit("labelMarker"), i = e.exit("labelImage"), s) : n(t);
	}
	function s(e) {
		return e === 94 && "_hiddenFootnoteSupport" in r.parser.constructs ? n(e) : (r._labelStarts = r._labelStarts || [], r._labelStarts.push(i), t(e));
	}
}
var lt;
function ut() {
	return (ut = e((() => {
		Z(), lt = {
			name: "labelStartImage",
			resolveAll: X.resolveAll,
			tokenize: ct
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/label-start-link.js
function dt(e, t, n) {
	let r = this, i;
	return a;
	function a(t) {
		return e.enter("labelLink"), e.enter("labelMarker"), e.consume(t), e.exit("labelMarker"), i = e.exit("labelLink"), o;
	}
	function o(e) {
		return e === 94 && "_hiddenFootnoteSupport" in r.parser.constructs ? n(e) : (r._labelStarts = r._labelStarts || [], r._labelStarts.push(i), t(e));
	}
}
var ft;
function pt() {
	return (pt = e((() => {
		Z(), ft = {
			name: "labelStartLink",
			resolveAll: X.resolveAll,
			tokenize: dt
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/line-ending.js
function mt(e, t) {
	return n;
	function n(n) {
		return e.enter("lineEnding"), e.consume(n), e.exit("lineEnding"), y(e, t, "linePrefix");
	}
}
var ht;
function gt() {
	return (gt = e((() => {
		v(), ht = {
			name: "lineEnding",
			tokenize: mt
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/thematic-break.js
function _t(e, t, n) {
	let r = 0, i;
	return a;
	function a(t) {
		return e.enter("thematicBreak"), o(t);
	}
	function o(e) {
		return i = e, s(e);
	}
	function s(a) {
		return a === i ? (e.enter("thematicBreakSequence"), l(a)) : r >= 3 && (a === null || u(a)) ? (e.exit("thematicBreak"), t(a)) : n(a);
	}
	function l(t) {
		return t === i ? (e.consume(t), r++, l) : (e.exit("thematicBreakSequence"), c(t) ? y(e, s, "whitespace")(t) : s(t));
	}
}
var Q;
function $() {
	return ($ = e((() => {
		v(), s(), Q = {
			name: "thematicBreak",
			tokenize: _t
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/list.js
function vt(e, t, n) {
	let r = this, i = r.events[r.events.length - 1], a = i && i[1].type === "linePrefix" ? i[2].sliceSerialize(i[1], !0).length : 0, s = 0;
	return l;
	function l(t) {
		let i = r.containerState.type || (t === 42 || t === 43 || t === 45 ? "listUnordered" : "listOrdered");
		if (i === "listUnordered" ? !r.containerState.marker || t === r.containerState.marker : o(t)) {
			if (r.containerState.type || (r.containerState.type = i, e.enter(i, { _container: !0 })), i === "listUnordered") return e.enter("listItemPrefix"), t === 42 || t === 45 ? e.check(Q, n, d)(t) : d(t);
			if (!r.interrupt || t === 49) return e.enter("listItemPrefix"), e.enter("listItemValue"), u(t);
		}
		return n(t);
	}
	function u(t) {
		return o(t) && ++s < 10 ? (e.consume(t), u) : (!r.interrupt || s < 2) && (r.containerState.marker ? t === r.containerState.marker : t === 41 || t === 46) ? (e.exit("listItemValue"), d(t)) : n(t);
	}
	function d(t) {
		return e.enter("listItemMarker"), e.consume(t), e.exit("listItemMarker"), r.containerState.marker = r.containerState.marker || t, e.check(G, r.interrupt ? n : f, e.attempt(wt, m, p));
	}
	function f(e) {
		return r.containerState.initialBlankLine = !0, a++, m(e);
	}
	function p(t) {
		return c(t) ? (e.enter("listItemPrefixWhitespace"), e.consume(t), e.exit("listItemPrefixWhitespace"), m) : n(t);
	}
	function m(n) {
		return r.containerState.size = a + r.sliceSerialize(e.exit("listItemPrefix"), !0).length, t(n);
	}
}
function yt(e, t, n) {
	let r = this;
	return r.containerState._closeFlow = void 0, e.check(G, i, a);
	function i(n) {
		return r.containerState.furtherBlankLines = r.containerState.furtherBlankLines || r.containerState.initialBlankLine, y(e, t, "listItemIndent", r.containerState.size + 1)(n);
	}
	function a(n) {
		return r.containerState.furtherBlankLines || !c(n) ? (r.containerState.furtherBlankLines = void 0, r.containerState.initialBlankLine = void 0, o(n)) : (r.containerState.furtherBlankLines = void 0, r.containerState.initialBlankLine = void 0, e.attempt(Tt, t, o)(n));
	}
	function o(i) {
		return r.containerState._closeFlow = !0, r.interrupt = void 0, y(e, e.attempt(Ct, t, n), "linePrefix", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4)(i);
	}
}
function bt(e, t, n) {
	let r = this;
	return y(e, i, "listItemIndent", r.containerState.size + 1);
	function i(e) {
		let i = r.events[r.events.length - 1];
		return i && i[1].type === "listItemIndent" && i[2].sliceSerialize(i[1], !0).length === r.containerState.size ? t(e) : n(e);
	}
}
function xt(e) {
	e.exit(this.containerState.type);
}
function St(e, t, n) {
	let r = this;
	return y(e, i, "listItemPrefixWhitespace", r.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 5);
	function i(e) {
		let i = r.events[r.events.length - 1];
		return !c(e) && i && i[1].type === "listItemPrefixWhitespace" ? t(e) : n(e);
	}
}
var Ct, wt, Tt;
function Et() {
	return (Et = e((() => {
		v(), s(), K(), $(), Ct = {
			continuation: { tokenize: yt },
			exit: xt,
			name: "list",
			tokenize: vt
		}, wt = {
			partial: !0,
			tokenize: St
		}, Tt = {
			partial: !0,
			tokenize: bt
		};
	})))();
}
// node_modules/.pnpm/micromark-core-commonmark@2.0.4/node_modules/micromark-core-commonmark/lib/setext-underline.js
function Dt(e, t) {
	let n = new x(), r = e.length, i, a, o;
	for (; r--;) if (e[r][0] === "enter") {
		if (e[r][1].type === "content") {
			i = r;
			break;
		}
		e[r][1].type === "paragraph" && (a = r);
	} else e[r][1].type === "content" && n.add(r, 1, []), !o && e[r][1].type === "definition" && (o = r);
	let s = {
		type: "setextHeading",
		start: { ...e[i][1].start },
		end: { ...e[e.length - 1][1].end }
	};
	return e[a][1].type = "setextHeadingText", o ? (n.add(a, 0, [[
		"enter",
		s,
		t
	]]), n.add(o + 1, 0, [[
		"exit",
		e[i][1],
		t
	]]), e[i][1].end = { ...e[o][1].end }) : e[i][1] = s, n.add(e.length, 0, [[
		"exit",
		s,
		t
	]]), n.consume(e), e;
}
function Ot(e, t, n) {
	let r = this, i;
	return a;
	function a(t) {
		let a = r.events.length, s;
		for (; a--;) if (r.events[a][1].type !== "lineEnding" && r.events[a][1].type !== "linePrefix" && r.events[a][1].type !== "content") {
			s = r.events[a][1].type === "paragraph";
			break;
		}
		return !r.parser.lazy[r.now().line] && (r.interrupt || s) ? (e.enter("setextHeadingLine"), i = t, o(t)) : n(t);
	}
	function o(t) {
		return e.enter("setextHeadingLineSequence"), s(t);
	}
	function s(t) {
		return t === i ? (e.consume(t), s) : (e.exit("setextHeadingLineSequence"), c(t) ? y(e, l, "lineSuffix")(t) : l(t));
	}
	function l(r) {
		return r === null || u(r) ? (e.exit("setextHeadingLine"), t(r)) : n(r);
	}
}
var kt;
function At() {
	return (At = e((() => {
		v(), s(), b(), kt = {
			name: "setextUnderline",
			resolveTo: Dt,
			tokenize: Ot
		};
	})))();
}
export { be as A, K as B, Pe as C, we as D, je as E, se as F, W as H, ce as I, q as L, he as M, ue as N, Te as O, de as P, ae as R, ze as S, ke as T, B as U, U as V, V as W, qe as _, $ as a, Ue as b, ht as c, ut as d, lt as f, Qe as g, Ze as h, Ct as i, me as j, ve as k, pt as l, X as m, kt as n, Q as o, Z as p, Et as r, gt as s, At as t, ft as u, Ye as v, Ie as w, Re as x, He as y, G as z };
