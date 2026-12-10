import { i as e, n as t, t as n } from "./rolldown-runtime-FLdVVtjm.js";
import { a as r, c as i, d as a, f as o, h as s, i as c, l, m as u, n as d, o as f, p, r as m, s as h, t as ee, u as te } from "./css-tree-T7bjOide.js";
import { n as ne, t as re } from "./mdast-util-from-markdown-gfArPdvb.js";
import { n as ie, t as ae } from "./postcss-B3_iKfyU.js";
import { t as oe } from "./postcss-value-parser-BKAJq7uZ.js";
import { n as se, r as ce, t as le } from "./jsonc-parser-BWhlnkFj.js";
import { n as ue, t as de } from "./markdown-exit-DbS4vYX6.js";
import { T as fe, a as pe, s as me } from "./codemirror-state-BxyWgW5z.js";
import { Fragment as g, computed as he, createBlock as ge, createCommentVNode as _, createElementBlock as v, createElementVNode as y, createTextVNode as _e, createVNode as b, defineComponent as x, isRef as ve, normalizeClass as ye, onBeforeUnmount as be, onMounted as xe, openBlock as S, ref as Se, renderList as C, renderSlot as Ce, resolveComponent as we, resolveDynamicComponent as Te, toDisplayString as w, unref as T, watch as Ee, withCtx as De } from "vue";
import { useData as Oe } from "vitepress";
// packages/regex/dist/index.mjs
var ke, Ae, je, Me, Ne, Pe, Fe, Ie, Le, Re, ze, Be, E, Ve, He, Ue, We, Ge, Ke, qe, Je, Ye, Xe, Ze, Qe, $e, et, tt, nt, rt, it, at, ot, st, ct, lt, ut, dt, ft, pt;
function mt() {
	return (mt = t((() => {
		ke = /^(?<kind>component|name|utility|declaration)\s+(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::(?<profile>[\w-]+))?(?:\s+(?<restricted>restricted))?$/u, Ae = /^(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::(?<profile>[\w-]+))?(?:\s+(?<restricted>restricted))?$/u, je = /^slot(?:\[\s*name\s*=\s*["']?(?<name>[\w-]+)["']?\s*\])?$/u, Me = /^(?:component|name|utility|declaration)$/u, Ne = /^(?<name>--[\w-]+)/u, Pe = /(?<![^\s>~+])(?<selector>[^\s>~+]+)\s*$/u, Fe = /^@(?<name>[A-Za-z][\w-]*)/u, Ie = /[\w\-]/, Le = /-/, Re = /--/, ze = /\b/, Be = /[\w\-\u0080-\uFFFF]/, E = /(?:\r\n|\r|\n)/u, Ve = /^\s*\*\s?/, He = /\s+/u, Ue = /\S+/u, We = /^\./u, Ge = /^\[/u, Ke = /\]$/u, qe = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u, Je = /:/, Ye = /\./, Xe = /^(?:inherit|initial|revert-layer|revert|unset)$/iu, Ze = /(?<![\w\-\u0080-\uFFFF])(?:var|env|attr|if|inherit)[ \t]*\(/iu, Qe = /(?<![\w\-\u0080-\uFFFF])-(?:webkit|moz|ms|o|apple|epub)-/iu, $e = /(?<![^A-Z\0\t\n\f\r />])(?!(?:annotation-xml|color-profile|font-face|font-face-src|font-face-uri|font-face-format|font-face-name|missing-glyph)(?![^A-Z\0\t\n\f\r />]))[a-z][^A-Z\0\t\n\f\r />-]*-[^A-Z\0\t\n\f\r />]*/u, et = /(?<quote>["'`])(?<value>(?:(?!\1)[\s\S])*)\1/u, tt = /(?:^|\n)[^\S\n]*`{3}/u, nt = {
			optional: "optional",
			opt: "optional",
			many: "many",
			"one-or-more": "one-or-more",
			more: "one-or-more"
		}, rt = /\.(?<name>[\w\-]+)/u, it = /:state\(\s*(?<name>[\w\-]+)\s*\)/u, at = /\[\s*(?<name>aria-[\w-]+|data-state)\s*=\s*(?<value>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[\w-]+)\s*\]/u, ot = /::part\(\s*(?<name>[\w\-]+)\s*\)/u, st = /::?[\w\-]+(?<arguments>\([^)]*\))?/u, ct = /\.(?<name>[A-Za-z_][\w\-]*)/u, lt = /\[\s*class\s*(?<operator>[~^$*|]?)=\s*(?!\s)(?:"(?<doubleValue>[^"]*)"|'(?<singleValue>[^']*)'|(?<bareValue>[^\]\s]*))\s*\]/u, ut = /\[(?:[^[\]"'\\]|\\[\s\S]|"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*')*\]/, dt = /(?:\[(?:[^[\]"'\\]|\\[\s\S]|"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*')*\]|[^\s[])+/, ft = /(?:--(?:[\w\-\u0080-\u{10FFFF}]|\\(?:[0-9a-fA-F]{1,6}[\t\n\f\r ]?|[^\n\r\f0-9a-fA-F]))+|(?!--)(?:[A-Za-z_\u0080-\u{10FFFF}]|\\(?:[0-9a-fA-F]{1,6}[\t\n\f\r ]?|[^\n\r\f0-9a-fA-F])|-(?:[-A-Za-z_\u0080-\u{10FFFF}]|\\(?:[0-9a-fA-F]{1,6}[\t\n\f\r ]?|[^\n\r\f0-9a-fA-F])))(?:[\w\-\u0080-\u{10FFFF}]|\\(?:[0-9a-fA-F]{1,6}[\t\n\f\r ]?|[^\n\r\f0-9a-fA-F]))*)/u, String.raw`ac\63 me-size`, String.raw`--ac\63 me-size`, pt = /--[A-Za-z][\w\-]*/;
	})))();
}
// packages/spec/dist/index.mjs
var ht, gt, _t, vt, yt, bt, xt, St, Ct;
function wt() {
	return (wt = t((() => {
		ht = /* @__PURE__ */ "a.abbr.acronym.address.animate.animateMotion.animateTransform.annotation.annotation-xml.applet.area.article.aside.audio.b.base.basefont.bdi.bdo.bgsound.big.blink.blockquote.body.br.button.camera.canvas.caption.center.circle.cite.clipPath.code.col.colgroup.data.datalist.dd.defs.del.desc.details.dfn.dialog.dir.div.dl.dt.ellipse.em.embed.feBlend.feColorMatrix.feComponentTransfer.feComposite.feConvolveMatrix.feDiffuseLighting.feDisplacementMap.feDistantLight.feDropShadow.feFlood.feFuncA.feFuncB.feFuncG.feFuncR.feGaussianBlur.feImage.feMerge.feMergeNode.feMorphology.feOffset.fePointLight.feSpecularLighting.feSpotLight.feTile.feTurbulence.fencedframe.fieldset.figcaption.figure.filter.font.footer.foreignObject.form.frame.frameset.g.geolocation.h1.h2.h3.h4.h5.h6.head.header.hgroup.hr.html.i.iframe.image.img.input.ins.install.isindex.kbd.keygen.label.legend.li.line.linearGradient.link.listing.maction.main.map.mark.marker.marquee.mask.math.menu.menuitem.merror.meta.metadata.meter.mfrac.mi.microphone.mmultiscripts.mn.mo.model.mover.mpadded.mpath.mphantom.mprescripts.mroot.mrow.ms.mspace.msqrt.mstyle.msub.msubsup.msup.mtable.mtd.mtext.mtr.multicol.munder.munderover.nav.nextid.nobr.noembed.noframes.noscript.object.ol.optgroup.option.output.p.param.path.pattern.picture.plaintext.polygon.polyline.portal.pre.progress.q.radialGradient.rb.rect.rp.rt.rtc.ruby.s.samp.script.search.section.select.selectedcontent.semantics.set.slot.small.source.spacer.span.stop.strike.strong.style.sub.summary.sup.svg.switch.symbol.table.tbody.td.template.text.textPath.textarea.tfoot.th.thead.time.title.tr.track.tspan.tt.u.ul.use.usermedia.var.video.view.wbr.xmp".split("."), gt = /* @__PURE__ */ "acronym.applet.basefont.bgsound.big.blink.center.dir.font.frame.frameset.isindex.keygen.listing.marquee.menuitem.multicol.nextid.nobr.noembed.noframes.param.plaintext.rb.rtc.spacer.strike.tt.xmp".split("."), _t = [
			{
				name: "component",
				kind: "record",
				recordKind: "component",
				description: "Opens a component record with a canonical name and optional summary."
			},
			{
				name: "name",
				kind: "record",
				recordKind: "component",
				aliasFor: "component",
				description: "Alias for @component."
			},
			{
				name: "utility",
				kind: "record",
				recordKind: "utility",
				description: "Opens a utility record with an optional summary."
			},
			{
				name: "declaration",
				kind: "record",
				recordKind: "declaration",
				description: "Opens a custom-property or custom-function declaration record with an optional summary."
			},
			{
				name: "selector",
				kind: "block",
				description: "Declares the record's base CSS selector when it isn't a plain class."
			},
			{
				name: "stage",
				kind: "block",
				description: "Sets release maturity: alpha, beta, experimental, or stable."
			},
			{
				name: "remarks",
				kind: "block",
				allowMultiple: !0,
				description: "Repeatable extended prose beyond the record summary."
			},
			{
				name: "deprecated",
				kind: "block",
				description: "Marks the record deprecated, with an optional replacement note."
			},
			{
				name: "example",
				kind: "block",
				allowMultiple: !0,
				description: "A usage example."
			},
			{
				name: "since",
				kind: "block",
				description: "The version the record was introduced in."
			},
			{
				name: "group",
				kind: "block",
				description: "Groups the record under a category heading."
			},
			{
				name: "annotation",
				kind: "block",
				allowMultiple: !0,
				description: "Defines a named or numbered annotation."
			},
			{
				name: "ref",
				kind: "block",
				allowMultiple: !0,
				description: "References a named or numbered annotation."
			},
			{
				name: "readonly",
				kind: "block",
				description: "Marks the record's properties as fixed once set."
			},
			{
				name: "global",
				kind: "block",
				description: "Marks a modifier as applying to any record kind."
			},
			{
				name: "preventExtensions",
				kind: "block",
				description: "Disallows adding new properties beyond those already declared."
			},
			{
				name: "sealed",
				kind: "block",
				description: "Disallows resetting declared properties with CSS-wide keywords."
			},
			{
				name: "frozen",
				kind: "block",
				description: "Combines @readonly and @sealed."
			},
			{
				name: "modifier",
				kind: "block",
				allowMultiple: !0,
				argument: "modifier-name",
				description: "Documents a BEM-style modifier class."
			},
			{
				name: "affects",
				kind: "block",
				allowMultiple: !0,
				description: "Documents the effect of a modifier on referenced records or surfaces."
			},
			{
				name: "part",
				kind: "block",
				allowMultiple: !0,
				argument: "part-name",
				description: "Documents a structural part/element of the component."
			},
			{
				name: "csspart",
				kind: "block",
				allowMultiple: !0,
				argument: "part-name",
				description: "Documents a shadow-DOM exposed part (::part())."
			},
			{
				name: "property",
				kind: "block",
				allowMultiple: !0,
				argument: "custom-property",
				description: "Documents a consumed or declared custom property."
			},
			{
				name: "cssstate",
				kind: "block",
				allowMultiple: !0,
				description: "Documents a component state: a :state(), a native pseudo-class, or an ARIA/data-* attribute."
			},
			{
				name: "pseudo",
				kind: "block",
				allowMultiple: !0,
				description: "Documents a native pseudo-element the component styles (::before, ::marker…)."
			},
			{
				name: "wrapper",
				kind: "block",
				allowMultiple: !0,
				argument: "part-name",
				description: "Documents an optional-ancestor wrapper named in @structure."
			},
			{
				name: "slot",
				kind: "block",
				allowMultiple: !0,
				argument: "part-name",
				description: "Documents a <slot> the component exposes."
			},
			{
				name: "token",
				kind: "block",
				allowMultiple: !0,
				argument: "custom-property-list",
				description: "Documents consumed design tokens or provides general token guidance."
			},
			{
				name: "function",
				kind: "block",
				allowMultiple: !0,
				description: "Documents a custom CSS function."
			},
			{
				name: "keyframes",
				kind: "block",
				allowMultiple: !0,
				description: "Documents a @keyframes animation."
			},
			{
				name: "layer",
				kind: "block",
				allowMultiple: !0,
				description: "Documents a @layer the component participates in."
			},
			{
				name: "scope",
				kind: "block",
				allowMultiple: !0,
				argument: "scope-prelude",
				description: "Documents a CSS @scope enclosing the component's rules."
			},
			{
				name: "container",
				kind: "block",
				allowMultiple: !0,
				description: "Documents a @container query the component responds to."
			},
			{
				name: "supports",
				kind: "block",
				allowMultiple: !0,
				description: "Documents an @supports feature query the component relies on."
			},
			{
				name: "media",
				kind: "block",
				allowMultiple: !0,
				description: "Documents an @media query the component responds to."
			},
			{
				name: "structure",
				kind: "block",
				description: "The component's DOM shape, authored as a nested selector tree."
			},
			{
				name: "element",
				kind: "block",
				allowMultiple: !0,
				description: "An HTML element the component may render as."
			},
			{
				name: "related",
				kind: "block",
				allowMultiple: !0,
				description: "A loosely related record (see-also)."
			},
			{
				name: "extends",
				kind: "block",
				description: "Inherits documentation prose from one parent record."
			},
			{
				name: "memberOf",
				kind: "block",
				description: "Declares this record as a member of a parent record, optionally restricted to it."
			},
			{
				name: "member",
				kind: "block",
				allowMultiple: !0,
				description: "Declares one or more member records on a parent, optionally restricted."
			},
			{
				name: "link",
				kind: "inline",
				description: "An inline link to another record or a URL."
			},
			{
				name: "private",
				kind: "inline",
				description: "Marks the containing item as private."
			},
			{
				name: "as",
				kind: "inline",
				headerOnly: !0,
				description: "Overrides the name derived from a CSS selector."
			},
			{
				name: "interaction",
				kind: "inline",
				headerOnly: !0,
				description: "Marks a modifier as a JS-toggled hook with no CSS declarations of its own."
			},
			{
				name: "alias",
				kind: "inline",
				headerOnly: !0,
				description: "Marks a modifier as a pure rename of a canonical one."
			},
			{
				name: "replacement",
				kind: "inline",
				headerOnly: !0,
				description: "Names a deprecated modifier's replacement."
			},
			{
				name: "restricted",
				kind: "inline",
				headerOnly: !0,
				description: "Restricts a member to its declared parent."
			},
			{
				name: "syntax",
				kind: "inline",
				headerOnly: !0,
				description: "Declares a custom property's value syntax."
			},
			{
				name: "initial",
				kind: "inline",
				headerOnly: !0,
				description: "Declares a custom property's initial value."
			},
			{
				name: "inherits",
				kind: "inline",
				headerOnly: !0,
				description: "Declares whether a custom property inherits."
			},
			{
				name: "profile",
				kind: "inline",
				headerOnly: !0,
				description: "Selects an element-constraint profile."
			},
			{
				name: "for",
				kind: "inline",
				headerOnly: !0,
				description: "Targets modifier guidance in a @remarks header."
			}
		], vt = _t.map((e) => e.name), yt = (e) => _t.filter((t) => t.kind === e).map((e) => e.name), bt = (e) => _t.filter((t) => t.argument === e).map((e) => e.name), xt = [
			"angle",
			"color",
			"custom-ident",
			"image",
			"integer",
			"length",
			"length-percentage",
			"number",
			"percentage",
			"resolution",
			"string",
			"time",
			"transform-function",
			"transform-list",
			"url"
		], St = {
			"main-root": ["html"],
			"document-metadata": [
				"base",
				"head",
				"link",
				"meta",
				"style",
				"title"
			],
			"sectioning-root": ["body"],
			"content-sectioning": [
				"address",
				"article",
				"aside",
				"footer",
				"header",
				"h1",
				"h2",
				"h3",
				"h4",
				"h5",
				"h6",
				"hgroup",
				"main",
				"nav",
				"search",
				"section"
			],
			"text-content": [
				"blockquote",
				"dd",
				"div",
				"dl",
				"dt",
				"figcaption",
				"figure",
				"hr",
				"li",
				"menu",
				"ol",
				"p",
				"pre",
				"ul"
			],
			"inline-text-semantics": /* @__PURE__ */ "a.abbr.b.bdi.bdo.br.cite.code.data.dfn.em.i.kbd.mark.q.rp.rt.ruby.s.samp.small.span.strong.sub.sup.time.u.var.wbr".split("."),
			"image-and-multimedia": [
				"area",
				"audio",
				"img",
				"map",
				"track",
				"video"
			],
			"embedded-content": [
				"embed",
				"fencedframe",
				"iframe",
				"object",
				"picture",
				"source"
			],
			"svg-and-mathml": ["svg", "math"],
			scripting: [
				"canvas",
				"noscript",
				"script"
			],
			"demarcating-edits": ["del", "ins"],
			"table-content": [
				"caption",
				"col",
				"colgroup",
				"table",
				"tbody",
				"td",
				"tfoot",
				"th",
				"thead",
				"tr"
			],
			forms: [
				"button",
				"datalist",
				"fieldset",
				"form",
				"input",
				"label",
				"legend",
				"meter",
				"optgroup",
				"option",
				"output",
				"progress",
				"select",
				"selectedcontent",
				"textarea"
			],
			"interactive-elements": [
				"details",
				"dialog",
				"geolocation",
				"summary"
			],
			"web-components": ["slot", "template"],
			"obsolete-and-deprecated-elements": [
				"acronym",
				"big",
				"center",
				"content",
				"dir",
				"font",
				"frame",
				"frameset",
				"image",
				"marquee",
				"menuitem",
				"nobr",
				"noembed",
				"noframes",
				"param",
				"plaintext",
				"rb",
				"rtc",
				"shadow",
				"strike",
				"tt",
				"xmp"
			]
		}, Ct = [...new Set(Object.values(St).flat())].toSorted((e, t) => e.localeCompare(t));
	})))();
}
// packages/core/dist/text-48e7a148.mjs
function Tt(e, t, n) {
	let r = t + n;
	for (; r < e.length;) {
		if (e[r] !== "`") {
			r++;
			continue;
		}
		let t = 1;
		for (; e[r + t] === "`";) t++;
		if (t === n) return r + t;
		r += t;
	}
}
function Et(e, t) {
	let n = 0;
	for (let r = t; r < e.length; r++) if (e[r] === "\\") n++;
	else {
		if (e[r] === "`" && n % 2 == 0) return r;
		n = 0;
	}
	return e.length;
}
function Dt(e) {
	let t = [], n = 0;
	for (; n < e.length && (n = Et(e, n), n !== e.length);) {
		let r = 1;
		for (; e[n + r] === "`";) r++;
		let i = Tt(e, n, r);
		if (i === void 0) break;
		t.push({
			start: n,
			end: i
		}), n = i;
	}
	return t;
}
function Ot(e) {
	for (let t of e) if (t !== " " && t !== "	" && t !== "\r") return !1;
	return !0;
}
function D(e, t, n) {
	let r = t.column;
	for (; t.column - r < n;) {
		if (t.virtual > 0) {
			let e = Math.min(t.virtual, n - (t.column - r));
			t.virtual -= e, t.column += e;
			continue;
		}
		let i = e[t.index];
		if (i !== " " && i !== "	") break;
		let a = i === "	" ? 4 - t.column % 4 : 1;
		t.index++, t.virtual = a;
	}
	return t.column - r;
}
function kt(e, t) {
	let n = { ...t };
	return D(e, t, 3), t.virtual > 0 || e[t.index] !== ">" ? (Object.assign(t, n), !1) : (t.index++, t.column++, D(e, t, 1), !0);
}
function At(e, t, n) {
	let r = { ...t };
	if (D(e, t, 3), t.virtual > 0 || !Nt(e, t)) Object.assign(t, r);
	else return jt(e, t, r, n);
}
function jt(e, t, n, r) {
	if (e[t.index] !== " " && e[t.index] !== "	") {
		if (r && Ot(e.slice(t.index))) return t.column - n.column + 1;
		Object.assign(t, n);
		return;
	}
	let i = { ...t };
	return D(e, t, 4), Ot(e.slice(t.index)) ? Mt(e, t, n, i, r) : ((t.virtual > 0 || e[t.index] === " " || e[t.index] === "	") && (Object.assign(t, i), D(e, t, 1)), t.column - n.column);
}
function Mt(e, t, n, r, i) {
	if (!i) Object.assign(t, n);
	else return Object.assign(t, r), D(e, t, 1), t.column - n.column;
}
function Nt(e, t) {
	let n = t.index, r = e[t.index];
	if (r === "-" || r === "+" || r === "*") t.index++, t.column++;
	else {
		for (; t.index - n < 9 && e[t.index] >= "0" && e[t.index] <= "9";) t.index++, t.column++;
		if (t.index === n || e[t.index] !== "." && e[t.index] !== ")") return !1;
		t.index++, t.column++;
	}
	return !0;
}
function Pt(e, t, n, r) {
	for (;;) {
		if (kt(e, t)) {
			n.push({ kind: "quote" });
			continue;
		}
		let i = { ...t };
		if (D(e, i, 3), i.virtual === 0 && Rt(e.slice(i.index))) break;
		let a = At(e, t, r);
		if (a === void 0) break;
		n.push({
			kind: "list",
			indent: a
		});
	}
}
function Ft(e, t, n, r = !1) {
	let i = {
		index: 0,
		column: 0,
		virtual: 0
	}, a = [];
	for (let n of t) {
		if (!It(e, i, n)) return {
			cursor: i,
			containers: a,
			matched: !1
		};
		a.push(n);
	}
	return n && Pt(e, i, a, r), {
		cursor: i,
		containers: a,
		matched: !0
	};
}
function It(e, t, n) {
	if (n.kind === "quote") return kt(e, t);
	let r = { ...t };
	return D(e, t, n.indent) >= n.indent || Ot(e.slice(t.index)) ? !0 : (Object.assign(t, r), !1);
}
function Lt(e, t) {
	let n = { ...t };
	if (D(e, n, 3), n.virtual > 0) return;
	let r = e[n.index];
	if (r !== "`" && r !== "~") return;
	let i = n.index;
	for (; e[n.index] === r;) n.index++;
	let a = n.index - i;
	if (!(a < 3)) return {
		marker: r,
		length: a,
		rest: e.slice(n.index)
	};
}
function Rt(e) {
	let t = e[0];
	if (t !== "-" && t !== "*" && t !== "_") return !1;
	let n = 0;
	for (let r of e) if (r === t) n++;
	else if (r !== " " && r !== "	" && r !== "\r") return !1;
	return n >= 3;
}
function zt(e) {
	let t = 0;
	for (; e[t] === "#";) t++;
	return t > 0 && t <= 6 && (t === e.length || e[t] === " " || e[t] === "	" || e[t] === "\r") || Rt(e) ? !0 : Bt(e);
}
function Bt(e) {
	let t = e[0];
	return t !== "=" && t !== "-" ? !1 : Vt(e, t);
}
function Vt(e, t) {
	let n = !1;
	for (let r of e) if (r !== t || n) {
		if (r === " " || r === "	" || r === "\r") n = !0;
		else return !1;
	}
	return !0;
}
function Ht(e, t) {
	return t.fence !== void 0 && Ft(e, t.fence.containers, !1).matched;
}
function Ut(e, t, n, r) {
	let i = r.boundary.fence, a = Ht(n.text, r.boundary);
	Yt(n.text, r.boundary);
	let o = {
		start: e + n.offset,
		end: t
	};
	(a || r.boundary.fence) && o.end > o.start && r.ranges.push(o), i !== r.boundary.fence && (r.unclosed = r.boundary.fence ? o : void 0);
}
function Wt(e, t) {
	let n = new RegExp(E, "gu"), r = {
		boundary: {
			containers: [],
			indented: !1,
			paragraph: !1
		},
		ranges: []
	}, i = 0, a = !0;
	for (let o of [...e.matchAll(n), void 0]) {
		let n = o?.index ?? e.length, s = e.slice(i, n), c = t?.(s, a) ?? (t ? void 0 : {
			text: s,
			offset: 0
		});
		c && Ut(i, n, c, r), i = n + (o?.[0].length ?? 0), a = !1;
	}
	return {
		ranges: r.ranges,
		...r.boundary.fence && r.unclosed ? { unclosed: r.unclosed } : {}
	};
}
function Gt(e, t, n) {
	let r = Ft(e, n.containers, !1);
	if (!r.matched) {
		t.fence = void 0, t.paragraph = !1;
		return;
	}
	let i = Lt(e, r.cursor);
	return i && i.marker === n.marker && i.length >= n.length && Ot(i.rest) && (t.fence = void 0, t.paragraph = !1), !0;
}
function Kt(e, t) {
	let n = Ft(e, t.containers, !0, !t.paragraph);
	if (n.matched) return n;
	let r = { ...n.cursor };
	if (!t.paragraph || D(e, r, 4) !== 4 || Ot(e.slice(r.index))) return n = Ft(e, n.containers, !0, !0), t.paragraph = !1, t.indented = !1, n;
}
function qt(e, t, n) {
	if (t.containers.length !== n.containers.length && (n.paragraph = !1), n.containers = t.containers, Ot(e.slice(t.cursor.index))) return n.paragraph = !1, n.indented;
	let r = { ...t.cursor }, i = D(e, r, 4);
	return n.indented && i >= 4 ? !0 : (n.indented = !1, !n.paragraph && i >= 4 ? (n.indented = !0, !0) : Jt(e, r.index, i, t, n));
}
function Jt(e, t, n, r, i) {
	let a = Lt(e, r.cursor);
	return a && (a.marker !== "`" || !a.rest.includes("`")) ? (i.fence = {
		marker: a.marker,
		length: a.length,
		containers: [...i.containers],
		info: a.rest
	}, i.paragraph = !1, !0) : (i.paragraph = n > 3 || !zt(e.slice(t)), !1);
}
function Yt(e, t) {
	if (t.fence) {
		let n = Gt(e, t, t.fence);
		if (n !== void 0) return n;
	}
	let n = Kt(e, t);
	return n !== void 0 && qt(e, n, t);
}
function Xt(e) {
	if (e.type !== "PseudoClassSelector" || h(e.name) !== "where") return !1;
	let t = e.children?.first;
	if (t?.type !== "SelectorList" || t.children.size !== 1) return !1;
	let n = t.children.first;
	if (n?.type !== "Selector" || n.children.size !== 1) return !1;
	let r = n.children.first;
	return r?.type === "TypeSelector" && r.name === "*";
}
function Zt(e) {
	try {
		let t = a(e, { context: "selector" });
		return t.type === "Selector" ? t.children.toArray() : void 0;
	} catch (e) {
		if (e instanceof SyntaxError) return;
		throw e;
	}
}
function Qt(e, t, n) {
	let r = /* @__PURE__ */ new Set(), i = [], a;
	for (; (a = t.exec(e)) !== null;) {
		let { name: e } = a.groups;
		e !== void 0 && n.has(e) && !r.has(e) && (r.add(e), i.push({ name: e }));
	}
	return i;
}
function $t(e) {
	let t;
	if (t = e === void 0 ? Na : typeof e == "string" ? Ma[e] : e, t === void 0) throw Error(`Unknown modifier convention preset: ${JSON.stringify(e)}`);
	return {
		structure: t.structure,
		separator: t.separator,
		...t.elementSeparator === void 0 ? {} : { elementSeparator: t.elementSeparator },
		...t.statePrefixes === void 0 ? {} : { statePrefixes: t.statePrefixes },
		statePseudoClasses: t.statePseudoClasses ?? [...Aa],
		pseudoElements: t.pseudoElements ?? [...ja],
		propValue: t.propValue ?? !1,
		propValueSeparator: t.propValueSeparator ?? Le.source
	};
}
function en(e) {
	return RegExp(`(?:${Ye.source}${e}|${Je.source}scope|&)((?:${Fa.source})+)`, "gu");
}
function tn(e, t) {
	let n = e.metadata;
	if (e.syntaxKind !== "inline") throw Error(`Metadata is only valid for inline tag ${JSON.stringify(t)}.`);
	if (n.parents.length === 0) throw Error(`Metadata for ${JSON.stringify(t)} must list at least one parent.`);
	if (new Set(n.parents).size !== n.parents.length) throw Error(`Metadata for ${JSON.stringify(t)} contains duplicate parents.`);
	if (n.parents.some((e) => !Ba.test(e))) throw Error(`Metadata for ${JSON.stringify(t)} contains an invalid parent.`);
	if (![
		"none",
		"optional",
		"required"
	].includes(n.argument)) throw Error(`Metadata for ${JSON.stringify(t)} has an invalid argument rule.`);
	return {
		parents: [...n.parents],
		argument: n.argument
	};
}
function nn(e) {
	return new Ha(e);
}
function rn(e) {
	let t = Object.entries(e ?? {});
	for (let [e, n] of t) {
		if (!Ra.test(e)) throw Error(`Invalid remark kind: ${JSON.stringify(e)}`);
		n !== null && an(e, n);
	}
	return t;
}
function an(e, t) {
	if (t.enabled !== void 0 && t.enabled !== null && typeof t.enabled != "boolean") throw Error(`Invalid enabled state for remark kind ${JSON.stringify(e)}`);
	if (t.visibility !== void 0 && t.visibility !== null && t.visibility !== "public" && t.visibility !== "private") throw Error(`Invalid visibility for remark kind ${JSON.stringify(e)}`);
}
function on(e, t) {
	let n = { ...e };
	return t.enabled === null ? delete n.enabled : t.enabled !== void 0 && (n.enabled = t.enabled), t.visibility === null ? delete n.visibility : t.visibility !== void 0 && (n.visibility = t.visibility), n;
}
function sn(e) {
	if (e != null && e !== "plain" && e !== "markdown" && e !== "auto") throw Error(`Invalid prose mode: ${JSON.stringify(e)}`);
}
function cn(e, t) {
	for (let [n, r] of t) r === null ? e.delete(n) : e.set(n, r);
}
function ln(e, t) {
	let n = [];
	for (let [r, i] of Object.entries(e ?? {})) {
		sn(i);
		let e = t(r);
		if (!e || e.syntaxKind === "inline") throw Error(`Unknown prose block tag: ${JSON.stringify(r)}`);
		n.push([e.canonicalName, i]);
	}
	return n;
}
function un(e) {
	let t = Object.entries(e ?? {});
	for (let [e, n] of t) if (sn(n), !Ra.test(e)) throw Error(`Invalid remark kind: ${JSON.stringify(e)}`);
	return t;
}
function dn(e, t, n) {
	let r = t;
	for (; r < n && e[r] !== "\r" && e[r] !== "\n";) r++;
	return r < n && e[r] === "\r" && e[r + 1] === "\n" && r++, r;
}
function fn(e, t, n) {
	return t >= n ? "" : e[t] === "\n" ? "\n" : "\r";
}
function pn(e, t) {
	return t === "none" ? 0 : Wa.exec(e)?.[0].length ?? 0;
}
function mn(e, t, n) {
	let r = dn(e, t, n), i = r < n ? r + 1 : n;
	for (; i < n;) {
		let t = dn(e, i, n), r = e.slice(i, t);
		if (r.trim()) return Wa.test(r);
		i = t + 1;
	}
	return !1;
}
function hn(e, t) {
	if (t === 0 || !e.endsWith("*/")) return e.length;
	let n = e.length - 2;
	for (; n > t && e[n - 1] === "*";) n--;
	return n;
}
function gn(e, t) {
	let n = Ga.exec(e)?.[0].length ?? 0, r = hn(e, n), i = n > 0 && mn(e, n, r) ? t : "none", a = [];
	for (let t = n; t <= r;) {
		let n = dn(e, t, r), o = fn(e, n, r), s = pn(e.slice(t, n), i), c = t + s;
		if (a.push({
			text: e.slice(c, n),
			start: c,
			end: n,
			ending: o
		}), n === r) break;
		t = n + 1;
	}
	return a;
}
function _n(e, t, n = !0) {
	let r = Mn(e, {
		stack: [],
		comment: !1,
		escaped: !1
	}, !0, n);
	if (r.dividerAt === void 0 || r.dividerLength === void 0) return;
	let i = r.dividerAt + r.dividerLength, a = t;
	for (; a < e.length && (e[a] === " " || e[a] === "	");) a++;
	return {
		argumentStart: a,
		argumentEnd: r.dividerAt,
		dividerStart: r.dividerAt,
		dividerEnd: i,
		proseStart: e[i] === " " ? i + 1 : i
	};
}
function vn(e, t) {
	return Mn(e, t, !1).opened;
}
function yn(e) {
	return Mn(e, {
		stack: [],
		comment: !1,
		escaped: !1
	}, !0).divider;
}
function bn(e) {
	return _n(e, 0)?.proseStart;
}
function xn(e, t, n, r) {
	if (e === t || r.stack.length > 0 || r.comment || r.quote !== void 0) return !0;
	let i = n.trim();
	return !i || i.startsWith("{");
}
function Sn(e, t) {
	let n = Ka.exec(e.slice(t))?.[0];
	return !(n?.endsWith("}") && !n.includes("{", 1));
}
function Cn(e, t) {
	return t.statementAt !== void 0 && t.statementAt < (t.openAt ?? 1e400) ? !0 : t.openAt === void 0 ? void 0 : Sn(e, t.openAt);
}
function wn(e, t, n) {
	let r = {
		stack: [],
		comment: !1,
		escaped: !1
	};
	for (let i = n; i < t.length; i++) {
		let a = i === n ? e : t[i].text;
		if (!xn(i, n, a, r)) return !1;
		let o = Cn(a, Mn(a, r, !1));
		if (o !== void 0) return o;
	}
	return !1;
}
function Tn(e, t, n, r = !0) {
	let i = e[t];
	return n.comment ? i === "*" && e[t + 1] === "/" ? (n.comment = !1, 2) : 1 : n.escaped ? (n.escaped = !1, 1) : i === "\\" ? (n.escaped = !0, 1) : r && n.quote ? (i === n.quote && (n.quote = void 0), 1) : 0;
}
function En(e, t, n) {
	let r = e[t];
	return r === "'" || r === "\"" ? (n.quote = r, 1) : r === "/" && e[t + 1] === "*" ? (n.comment = !0, 2) : 0;
}
function Dn(e, t) {
	if (e === "{" || e === "[" || e === "(") {
		let n = e === "{" && t.stack.length === 0;
		return t.stack.push(e), n;
	}
	return (e === "}" && t.stack.at(-1) === "{" || e === "]" && t.stack.at(-1) === "[" || e === ")" && t.stack.at(-1) === "(") && t.stack.pop(), !1;
}
function On(e) {
	let t = {
		stack: [],
		comment: !1,
		escaped: !1
	}, n = 0;
	for (let r = 0; r < e.length; r++) {
		let i = Tn(e, r, t);
		if (i) {
			r += i - 1;
			continue;
		}
		let a = En(e, r, t);
		if (a) {
			r += a - 1;
			continue;
		}
		let o = e[r];
		t.stack.length === 0 && (He.test(o) || o === ">" || o === "+" || o === "~" || o === ",") && (n = r + 1), Dn(o, t);
	}
	return e.slice(n).trim();
}
function kn(e, t, n) {
	if (!(n.stack.length > 0 || t === 0) && (e[t - 1] === " " || e[t - 1] === "	")) return qa.exec(e.slice(t))?.[0];
}
function An(e, t, n, r) {
	e === ";" && n.stack.length === 0 && (r.statementAt ??= t);
}
function jn(e, t, n, r, i, a) {
	let o = Tn(e, t, n);
	if (o) return o - 1;
	if (r) {
		let r = kn(e, t, n);
		if (r) return i.divider = !0, i.dividerAt = t, i.dividerLength = r.length, 0;
	}
	let s = a || n.stack.length > 0 || e[t] === "/" ? En(e, t, n) : 0;
	return s ? s - 1 : (An(e[t], t, n, i), Dn(e[t], n) && (i.opened = !0, i.openAt ??= t), 0);
}
function Mn(e, t, n, r = !0) {
	let i = e.endsWith("\r") ? e.slice(0, -1) : e, a = {
		opened: !1,
		divider: !1
	};
	for (let e = 0; e < i.length; e++) {
		let o = jn(i, e, t, n, a, r);
		if (a.divider) break;
		e += o;
	}
	return t.escaped ? t.escaped = !1 : t.quote = void 0, a;
}
function Nn(e, t) {
	let n = t[0]?.start;
	if (n !== void 0) for (let t of gn(e, "framed")) {
		if (t.start >= n) break;
		let e = t.text.slice(0, n - t.start), r = e.length - e.trimStart().length, i = e.trimEnd().length;
		if (r < i) return {
			start: t.start + r,
			end: t.start + i
		};
	}
}
function Pn(e, t, n) {
	if (!Number.isInteger(t) || !Number.isInteger(n) || t < 0 || n < t || n > e.text.length) throw RangeError("Invalid doc-comment block range");
	let r = Fn(e, t, !1);
	return {
		start: r,
		end: t === n ? r : Fn(e, n, !0)
	};
}
function Fn(e, t, n) {
	let r = 0, i = e.segments.length;
	for (; r < i;) {
		let a = Math.floor((r + i) / 2), o = e.segments[a].textStart;
		o < t || !n && o === t ? r = a + 1 : i = a;
	}
	let a = e.segments[Math.max(0, r - 1)];
	if (t >= a.textStart && t <= a.textStart + a.length) return a.sourceStart + t - a.textStart;
	let o = e.segments.at(-1);
	return o.sourceStart + o.length;
}
function In(e, t, n, r, i, a, o) {
	return i ? !1 : a.inStructure ? a.structure.stack.length > 0 && (a.structureHasBody || a.structure.stack.includes("{")) ? !1 : yn(e) ? !0 : wn(e, t, n) || !o ? !1 : r === "structure" || !Ya.test(e) : !0;
}
function Ln(e, t, n, r, i) {
	let a = e.indexOf("@"), o = e.slice(a), s = _n(o, n.length + 1, Xa.has(n));
	if (i.blocks.push({
		text: o,
		start: t + a,
		end: t + e.trimEnd().length,
		segments: [{
			textStart: 0,
			sourceStart: t + a,
			length: o.length
		}],
		header: s
	}), i.inStructure = n === "structure", i.structureHasBody = !1, i.code = {
		containers: [],
		indented: !1,
		paragraph: !1
	}, i.inStructure) {
		i.structure = {
			stack: [],
			comment: !1,
			escaped: !1
		}, vn(e.slice(r), i.structure);
		return;
	}
	let c = s?.proseStart;
	c !== void 0 && Yt(o.slice(c), i.code);
}
function Rn(e, t, n, r) {
	let i = r.blocks.at(-1), { ending: a } = n;
	i.segments.push({
		textStart: i.text.length,
		sourceStart: n.end,
		length: a.length
	}), e.length > 0 && i.segments.push({
		textStart: i.text.length + a.length,
		sourceStart: t,
		length: e.length
	}), i.text += a + e;
	let o = e.trimEnd().length;
	o > 0 && (i.end = t + o), r.inStructure && (!r.structureHasBody && !r.structure.stack.includes("{") && (r.structure = {
		stack: [],
		comment: !1,
		escaped: !1
	}), r.structureHasBody = !0, vn(e, r.structure));
}
function zn(e, t, n, r) {
	let i = n.length, a = r.at(-1);
	if (t && e.endsWith("*/") && r.length > 1 && a.text.trim() === "") {
		let e = r.at(-2);
		i -= a.text.length + e.ending.length, e.ending === "\n" && e.text.endsWith("\r") && i--;
	}
	return i;
}
function Bn(e, t) {
	let n = 0, r = 0;
	for (; n < e.length - 1 && r + e[n].text.length < t;) r += e[n].text.length + e[n].ending.length, n++;
	return {
		lineIndex: n,
		lineStart: r,
		leadingTrim: t - r
	};
}
function Vn(e, t, n, r, i, a, o) {
	let s = e[t], c = s.text.slice(r, Math.min(s.text.length, i - n)), l = s.start + r, u = o.blocks.length > 0 && !o.inStructure && Yt(c, o.code), d = Ja.exec(c);
	if (d !== null) {
		let n = d.groups.name;
		if (n !== void 0 && In(c, e, t, n, u, o, a.tryGetTagDefinition(n) !== void 0)) {
			Ln(c, l, n, d[0].length, o);
			return;
		}
	}
	o.blocks.length > 0 && Rn(c, l, e[t - 1], o);
}
function Hn(e, t, n, r, i) {
	let { lineIndex: a, lineStart: o, leadingTrim: s } = i;
	for (; a < e.length && o < t; a++) {
		let i = e[a];
		Vn(e, a, o, s, t, n, r), o += i.text.length + i.ending.length, s = 0;
	}
	return {
		lineIndex: a,
		lineStart: o
	};
}
function Un(e, t, n, r) {
	let { lineIndex: i, lineStart: a } = n;
	if (r.blocks.length === 0 || a !== t || i === 0) return;
	let o = e[i - 1];
	if (!o.ending) return;
	let s = r.blocks.at(-1);
	s.segments.push({
		textStart: s.text.length,
		sourceStart: o.end,
		length: o.ending.length
	}), s.text += o.ending;
}
function Wn(e, t = new j()) {
	let n = e.startsWith("/*"), r = gn(e, n ? "framed" : "none"), i = r.map((e) => e.text + e.ending).join(""), a = i.length - i.trimStart().length, o = zn(e, n, i, r), s = Bn(r, a), c = {
		blocks: [],
		inStructure: !1,
		structureHasBody: !1,
		structure: {
			stack: [],
			comment: !1,
			escaped: !1
		},
		code: {
			containers: [],
			indented: !1,
			paragraph: !1
		}
	};
	return Un(r, o, Hn(r, o, t, c, s), c), c.blocks;
}
function O(e) {
	if (e === void 0) throw Error("Required doc-grammar capture did not participate");
	return e;
}
function Gn(e) {
	return !e || e !== e.trim() || e.startsWith("/".repeat(2)) || e.includes("\\");
}
function Kn(e) {
	for (let t of e) {
		let e = t.codePointAt(0);
		if (e <= 31 || e >= 127 && e <= 159) return !0;
	}
	return !1;
}
function qn(e, t) {
	return e === "https:" || e === "http:" || !t && e === "mailto:";
}
function Jn(e, t = !1) {
	if (Gn(e) || Kn(e)) return !1;
	try {
		return qn(new URL(e, "https://cssdoc.invalid/").protocol, t);
	} catch (e) {
		if (e instanceof TypeError) return !1;
		throw e;
	}
}
function Yn(e) {
	return Wt(e).ranges;
}
function Xn(e) {
	return Wt(e).unclosed;
}
function Zn(e, t) {
	if (e === "(" || e === "[") t.push(e);
	else if (e === ")" && t.at(-1) === "(") t.pop();
	else if (e === "]" && t.at(-1) === "[") t.pop();
	else if (e === "}" && t.length === 0) return !0;
	return !1;
}
function Qn(e, t, n) {
	let r = Tn(e, t, n.lexical, !n.label);
	if (r) return r - 1;
	let i = e[t];
	if (n.label) return i === "}" ? void 0 : 0;
	let a = En(e, t, n.lexical);
	return a ? a - 1 : n.isLink && i === "|" && n.stack.length === 0 ? (n.label = !0, n.separator = t, 0) : Zn(i, n.stack) ? void 0 : 0;
}
function $n(e, t, n) {
	let r = {
		stack: [],
		lexical: {
			comment: !1,
			escaped: !1
		},
		isLink: n,
		label: !1
	}, i = t;
	for (; i < e.length; i++) {
		let t = Qn(e, i, r);
		if (t === void 0) break;
		i += t;
	}
	return {
		end: i,
		...r.separator === void 0 ? {} : { separator: r.separator }
	};
}
function er(e, t) {
	let n = 0;
	for (let r = t - 1; r >= 0 && e[r] === "\\"; r--) n++;
	return n % 2 != 0;
}
function tr(e, t, n) {
	let r = t.tryGetTagDefinition(e);
	if (!r || !t.isTagSupported(r)) return;
	let i = $a.has(r.canonicalName) || Qa.has(r.canonicalName);
	return r.syntaxKind === "inline" && (n || !i) || n && i ? r : void 0;
}
function nr(e, t) {
	let n = /* @__PURE__ */ new Set(), r = e;
	for (; r.aliasFor && !n.has(r.tagNameWithoutAt);) {
		n.add(r.tagNameWithoutAt);
		let e = t.tryGetTagDefinition(r.aliasFor);
		if (!e) break;
		r = e;
	}
	return r;
}
function rr(e, t, n, r = !1) {
	if (e[t] !== "{" || e[t + 1] !== "@" || er(e, t)) return;
	let i = Za.exec(e.slice(t + 2))?.groups.name;
	if (!i) return;
	let a = tr(i, n, r);
	if (!a) return;
	let o = r ? nr(a, n).metadata : void 0, s = t + 2 + i.length, { end: c, separator: l } = $n(e, s, a.canonicalName === "link"), u = c < e.length;
	return {
		tag: {
			start: t,
			end: u ? c + 1 : c,
			nameEnd: s,
			tag: a.canonicalName,
			closed: u,
			...l === void 0 ? {} : { separator: l },
			...o === void 0 ? {} : { metadata: o }
		},
		end: c
	};
}
function ir(e, t = new j()) {
	return dr(e, t, !1);
}
function ar(e, t = new j()) {
	return dr(e, t, !0);
}
function or(e, t) {
	return ar(e, t).filter((t) => t.tag === "private" && t.closed && e.slice(t.nameEnd, t.end - 1).trim() === "" && (t.start === 0 || e[t.start - 1] === " " || e[t.start - 1] === "	") && (t.end === e.length || e[t.end] === " " || e[t.end] === "	"));
}
function sr(e, t) {
	t === "[" || t === "(" ? e.push(t) : (t === "]" && e.at(-1) === "[" || t === ")" && e.at(-1) === "(") && e.pop();
}
function cr(e, t = new j()) {
	let n = [], r = {
		comment: !1,
		escaped: !1
	}, i = [];
	for (let a = 0; a < e.length; a++) {
		let o = Tn(e, a, r) || En(e, a, r);
		if (o) a += o - 1;
		else {
			if (i.length === 0) {
				let r = lr(e, a, t);
				if (r) {
					n.push(r), a = r.end - 1;
					continue;
				}
			}
			sr(i, e[a]);
		}
	}
	return n;
}
function lr(e, t, n) {
	if (e[t] !== "{" || e[t + 1] !== "@") return;
	let r = Za.exec(e.slice(t + 2))?.groups.name;
	if (!r) return;
	let i = t + 2 + r.length, { end: a } = $n(e, i, n.tryGetTagDefinition(r)?.canonicalName === "link"), o = a < e.length;
	return {
		start: t,
		end: o ? a + 1 : a,
		nameEnd: i,
		name: r,
		closed: o
	};
}
function ur(e, t = new j()) {
	return cr(e, t).flatMap(({ start: n }) => {
		let r = rr(e, n, t, !0);
		return r ? [r.tag] : [];
	});
}
function dr(e, t, n) {
	let r = [];
	for (let i = 0; i + 1 < e.length; i++) {
		let a = rr(e, i, t, n);
		a && (r.push(a.tag), i = a.end);
	}
	return r;
}
function fr(e, t, n = new j()) {
	let r = [];
	return mr(e.length, t, (t, i) => {
		for (let a of ir(e.slice(t, i), n)) r.push({
			...a,
			start: a.start + t,
			end: a.end + t,
			nameEnd: a.nameEnd + t,
			...a.separator === void 0 ? {} : { separator: a.separator + t }
		});
	}), r;
}
function pr(e, t, n = new j()) {
	let r = [];
	return mr(e.length, t, (t, i) => {
		let a = e.slice(t, i);
		for (let e = 0; e + 1 < a.length; e++) {
			if (a[e] !== "{" || a[e + 1] !== "@" || er(a, e)) continue;
			let i = Za.exec(a.slice(e + 2))?.groups.name;
			if (!i) continue;
			let o = e + 2 + i.length, { end: s } = $n(a, o, n.tryGetTagDefinition(i)?.canonicalName === "link"), c = s < a.length;
			r.push({
				start: t + e,
				end: t + (c ? s + 1 : s),
				nameEnd: t + o,
				name: i,
				closed: c
			}), e = s;
		}
	}), r;
}
function mr(e, t, n) {
	let r = 0;
	for (let i of t) {
		if (!Number.isInteger(i.start) || !Number.isInteger(i.end) || i.start < r || i.end < i.start || i.end > e) throw RangeError("Invalid protected code range");
		n(r, i.start), r = i.end;
	}
	n(r, e);
}
function hr(e, t) {
	if (gr(e, t), !t.closed) return {
		ok: !1,
		error: "incomplete"
	};
	let n = t.end - 1, r = e.slice(t.nameEnd, t.separator ?? n).trim();
	if (!r) return {
		ok: !1,
		error: "missing-target"
	};
	let i = t.separator === void 0 ? void 0 : _r(e.slice(t.separator + 1, n).trim());
	if (i === null) return {
		ok: !1,
		error: "invalid-label"
	};
	let a = br(r);
	return a ? {
		ok: !0,
		target: a,
		...i === void 0 ? {} : { label: i }
	} : {
		ok: !1,
		error: "invalid-url"
	};
}
function gr(e, t) {
	if (t.tag !== "link" || t.start < 0 || t.nameEnd < t.start + 2 || t.end < t.nameEnd || t.end > e.length || t.separator !== void 0 && (t.separator < t.nameEnd || t.separator >= t.end)) throw RangeError("Invalid inline link range");
}
function _r(e) {
	let t = "";
	for (let n = 0; n < e.length; n++) {
		if (e[n] !== "\\") {
			t += e[n];
			continue;
		}
		let r = e[++n];
		if (r !== "\\" && r !== "|" && r !== "}") return null;
		t += r;
	}
	return t.trim() ? t : null;
}
function vr(e) {
	try {
		let t = JSON.parse(e.slice(4, -1).trim());
		return typeof t == "string" ? t : void 0;
	} catch (e) {
		if (e instanceof SyntaxError) return;
		throw e;
	}
}
function yr(e) {
	if (!Jn(e)) return !1;
	try {
		let t = new URL(e);
		return (t.protocol === "http:" || t.protocol === "https:" || t.protocol === "mailto:") && (t.protocol !== "mailto:" || !!t.pathname);
	} catch (e) {
		if (e instanceof TypeError) return !1;
		throw e;
	}
}
function br(e) {
	if (!e.startsWith("url(")) return {
		kind: "reference",
		value: e
	};
	if (!e.endsWith(")")) return;
	let t = vr(e);
	if (t !== void 0 && yr(t)) return {
		kind: "url",
		value: t
	};
}
function xr(e) {
	return eo.test(e);
}
function Sr(e, t) {
	(e.exampleLabels ??= {})[e.examples.length] = [...new Set(t.split(",").map((e) => e.trim()))];
}
function Cr(e, t, n, r, i, a) {
	let o = t.text.length;
	t.text.endsWith("\r") && n[Pn(t, o - 1, o).end] === "\n" && o--;
	let s = r;
	if (s === i && a >= 0 && s < o) {
		let e = E.exec(t.text.slice(s));
		e?.index === 0 && (s += Math.min(e[0].length, o - s));
	}
	(e.exampleSpans ??= {})[e.examples.length] = Pn(t, s, o), e.examples.push(t.text.slice(s, o));
}
function wr(e, t) {
	let n = e;
	for (let r of ar(e, t).toReversed()) r.metadata?.parents.includes("example") && r.closed && (n = `${n.slice(0, r.start)} ${n.slice(r.end)}`);
	return eo.exec(n)?.groups?.labels;
}
function Tr(e, t, n) {
	let r = e.text.search(E), i = e.text.slice(0, r < 0 ? void 0 : r);
	r >= 0 && i.endsWith("\r") && (i = i.slice(0, -1));
	let a = e.header?.proseStart, o = i.slice(t.length + 1, e.header?.dividerStart), s = wr(o, n);
	return {
		firstLine: i,
		firstLineEnd: r,
		proseStart: a,
		header: o,
		...s ? { labels: s } : {}
	};
}
function Er(e, t, n, r, i) {
	let a = Tr(t, n, i);
	a.proseStart !== void 0 && (or(a.header, i).length > 0 && (e.privateExamples ??= []).push(e.examples.length), a.labels && Sr(e, a.labels), Cr(e, t, r, a.proseStart, a.firstLine.length, a.firstLineEnd));
}
function Dr(e) {
	let t = !1, n = 0;
	return s(e, (r, i, a) => {
		n++, t = r === 1 && i === 0 && a === e.length;
	}), n === 1 && t;
}
function Or(e) {
	if (e.startsWith(".") || e.startsWith("#")) return e.slice(1);
	if (e.startsWith(":host")) return "host";
}
function kr(e) {
	let t = Or(e);
	return t === void 0 ? to.exec(e)?.groups.name || e.replace(no, "") || e : t;
}
function Ar(e) {
	return e.flatMap((e) => [
		...e.selector ? [{
			name: e.name ?? kr(e.selector),
			selector: e.selector
		}] : [],
		...Ar(e.children),
		...(e.variants ?? []).flatMap((e) => Ar(e.nodes))
	]);
}
function jr(e) {
	let t = Or(e);
	return t === void 0 ? e.startsWith("[") && e.endsWith("]") ? e.slice(1, -1) : e : t;
}
function k(e, t = !0) {
	let n = e.search(E), r = _n(e.slice(0, n < 0 ? void 0 : n), 0, t);
	return r ? {
		query: e.slice(0, r.dividerStart).trim(),
		description: e.slice(r.proseStart).trim()
	} : { query: e.trim() };
}
function Mr(e) {
	return e.replace(We, "").replace(Ge, "").replace(Ke, "");
}
function Nr(e, t) {
	return e.closed && [
		"interaction",
		"global",
		"deprecated",
		"replacement",
		"alias"
	].includes(e.tag) && (e.start === 0 || io.test(t[e.start - 1])) && (e.end === t.length || io.test(t[e.end]));
}
function Pr(e) {
	let t = e.get("deprecated") === "", n = e.get("replacement"), r = e.get("alias");
	return {
		...e.get("interaction") === "" ? { interaction: !0 } : {},
		...e.get("global") === "" ? { global: !0 } : {},
		...t ? { deprecatedFlag: !0 } : {},
		...t && n ? {
			deprecatedCanonical: Mr(n),
			deprecatedTarget: n
		} : {},
		...r ? {
			aliasCanonical: Mr(r),
			aliasTarget: r
		} : {}
	};
}
function Fr(e) {
	let t = e.search(E), n = e.slice(0, t < 0 ? void 0 : t), r = _n(n, 0)?.dividerStart ?? n.length;
	return n.slice(0, r);
}
function Ir(e, t) {
	let n = e;
	for (let e of t.toReversed()) n = `${n.slice(0, e.start)}${n.slice(e.end)}`;
	return n;
}
function Lr(e, t) {
	return e.closed && e.start > 0 && io.test(t[e.start - 1]) && (e.end === t.length || io.test(t[e.end]));
}
function Rr(e, t) {
	let n = ao.exec(e)?.[0];
	if (!n) return {
		text: e,
		metadata: {},
		hasMetadata: !1
	};
	let r = Fr(e), i = ur(r, t).filter((e) => e.start >= n.length && Nr(e, r)), a = /* @__PURE__ */ new Map();
	for (let e of i) a.has(e.tag) || a.set(e.tag, r.slice(e.nameEnd, e.end - 1).trim());
	return {
		text: Ir(e, i),
		metadata: Pr(a),
		hasMetadata: i.length > 0
	};
}
function zr(e, t) {
	let n = Fr(e), r = ur(n, t).filter((e) => e.tag === "as" && Lr(e, n)), i = r[0], a = i === void 0 || !i.closed ? "" : n.slice(i.nameEnd, i.end - 1).trim(), o = Dr(a) ? a : void 0;
	return {
		text: Ir(e, r),
		name: o
	};
}
function Br(e, t) {
	let n = zr(e, t), { query: r, description: i } = k(n.text), a = i || void 0, o = On(r) || r;
	return {
		selector: r,
		name: n.name ?? kr(o),
		description: a,
		...n.name === void 0 ? {} : { explicitName: n.name }
	};
}
function Vr(e, t) {
	let n = zr(Rr(e, t).text, t), { query: r, description: i } = k(n.text);
	return {
		selector: r,
		name: n.name ?? jr(r),
		description: i
	};
}
function Hr(e) {
	return e === 0 || e > 1114111 || e >= 55296 && e <= 57343 ? "�" : String.fromCodePoint(e);
}
function Ur(e, t) {
	let n = t;
	for (; n < e.length && n - t < 6 && so.test(e[n]);) n++;
	let r = Number.parseInt(e.slice(t, n), 16);
	return oo.test(e[n] ?? "") && (n += e[n] === "\r" && e[n + 1] === "\n" ? 2 : 1), {
		value: Hr(r),
		nextIndex: n
	};
}
function Wr(e, t) {
	let n = e.codePointAt(t);
	if (n === void 0) return;
	let r = String.fromCodePoint(n);
	return {
		value: r,
		nextIndex: t + r.length
	};
}
function Gr(e, t) {
	if (!(t >= e.length)) return so.test(e[t]) ? Ur(e, t) : Wr(e, t);
}
function Kr(e) {
	let t = "";
	for (let n = 0; n < e.length;) {
		if (e[n] !== "\\") {
			let r = Wr(e, n);
			if (!r) return;
			t += r.value, n = r.nextIndex;
			continue;
		}
		let r = Gr(e, n + 1);
		if (!r) return;
		t += r.value, n = r.nextIndex;
	}
	return t;
}
function qr(e) {
	let t = ft.exec(e);
	if (!t || t.index !== 0) return;
	let n = t[0], r = e[n.length];
	if (r !== void 0 && !oo.test(r)) return;
	let i = n.startsWith("--"), a = Kr(i ? n.slice(2) : n);
	if (a !== void 0) return {
		authoredName: n,
		canonicalName: `--${a}`,
		prefixed: i
	};
}
function Jr(e, t) {
	if (e.tag !== "syntax" && e.tag !== "inherits" && e.tag !== "initial") return;
	let n = e.end - +!!e.closed;
	return {
		tag: e.tag,
		value: t.slice(e.nameEnd, n).trim(),
		start: e.start,
		end: e.end
	};
}
function Yr(e, t) {
	if (e.tag === "syntax" && e.value) {
		t.syntax = co.exec(e.value)?.groups?.value ?? e.value;
		return;
	}
	if (e.tag === "initial" && e.value) {
		t.initialValue = e.value;
		return;
	}
	if (e.tag !== "inherits") return;
	let n = e.value.toLowerCase();
	!n || n === "true" ? t.inherits = !0 : n === "false" && (t.inherits = !1);
}
function Xr(e, t) {
	let n = e.search(E), r = e.slice(0, n < 0 ? void 0 : n), i = {}, a = [];
	for (let e of ar(r, t)) {
		let t = Jr(e, r);
		t && (a.push({
			start: t.start,
			end: t.end
		}), Yr(t, i));
	}
	let o = r;
	for (let { start: e, end: t } of a.toReversed()) o = `${o.slice(0, e)} ${o.slice(t)}`;
	let s = n < 0 ? e.length : n;
	return {
		header: `${o}${e.slice(s)}`,
		...i
	};
}
function Zr(e, t, n) {
	let r = qr(t);
	if (!r) return;
	let i = Xr(t, n), a = i.header.slice(r.authoredName.length).trim(), o = ro.test(a) ? a.replace(ro, "").trim() : "";
	e.cssProperties.push({
		name: r.canonicalName,
		syntax: i.syntax,
		...i.inherits === void 0 ? {} : { inherits: i.inherits },
		...i.initialValue === void 0 ? {} : { initialValue: i.initialValue },
		description: o ? o.trim() : void 0
	});
}
function Qr(e, t) {
	let n = lo.exec(e.text);
	if (!n) return;
	let { tag: r, text: i } = n.groups;
	if (r === void 0 || i === void 0) throw Error("Doc block header is missing its tag or text capture");
	let a = t.tryGetTagDefinition(r);
	if (a && t.isTagSupported(a)) return {
		tagName: r,
		text: i,
		rest: i.trim(),
		definition: a
	};
}
function $r(e, t) {
	let { query: n } = k(e, !1);
	return Ir(n, or(n, t)).trim().split(uo)[0] ?? "";
}
function ei(e, t) {
	let n = t ?? new j();
	return ti(Wn(e, n), n);
}
function ti(e, t) {
	for (let n of e) {
		let e = Qr(n, t);
		if (e?.definition.syntaxKind === "record") {
			let n = $r(e.rest, t);
			if (n) return n;
		}
	}
}
function ni(e) {
	return mo.test(e) || ho.test(e);
}
function ri(e) {
	let t = e.oomMax ? `one-or-more-max-${e.oomMax}` : e.max ? `max-${e.max}` : void 0;
	if (t !== void 0) return ni(t) ? t : void 0;
	if (e.kw && Object.hasOwn(nt, e.kw)) return nt[e.kw];
}
function ii(e) {
	let t = e.trim(), n = po.exec(t);
	if (!n?.groups || !n.groups.base) return { params: t };
	let r = ri(n.groups);
	if (!r) return { params: t };
	let i = n.groups.restricted ? " restricted" : "";
	return {
		params: `${n.groups.base.trim()}${i}`.trim(),
		cardinality: r
	};
}
function ai(e) {
	switch (e) {
		case "optional": return "0..1";
		case "many": return "0..n";
		case "one-or-more": return "1..n";
		default: {
			let t = mo.exec(e);
			if (t?.groups.max !== void 0) return `0..${t.groups.max}`;
			let n = ho.exec(e);
			return n?.groups.max === void 0 ? e : `1..${n.groups.max}`;
		}
	}
}
function oi(e) {
	return e === "optional";
}
function si(e) {
	return e.split(go);
}
function ci(e) {
	let t = si(e), n = t.findIndex((e) => e.includes("{"));
	if (n <= 0) return { css: e };
	let r = t.slice(0, n);
	if (_o.test(r[0])) return { css: e };
	let i = r.join("\n").trim();
	return i ? {
		description: i,
		css: t.slice(n).join("\n")
	} : { css: e };
}
function li(e, t) {
	return {
		selector: e,
		cardinality: t
	};
}
function ui(e, t) {
	let n = So.exec(t);
	if (n) return `@${e} ${O(n.groups.identifier)} (${O(n.groups.profile)})`;
	let r = bo.exec(t);
	if (r) return `@${e} ${O(r.groups.identifier)}${r.groups.profile ? `:${r.groups.profile}` : ""}`;
}
function di(e, t, n) {
	if (t.trim()) return;
	let [r, i] = e.split(":", 2);
	if (vo.test(r) && i && vo.test(i)) return li(`@${r}:${i}`, n);
}
function fi(e, t, n) {
	if (!vo.test(e)) return;
	if (Do.has(e)) {
		let r = ui(e, t);
		return r === void 0 ? void 0 : li(r, n);
	}
	if (!t) return li(`@${e}`, n);
	let r = xo.exec(t);
	if (r) return li(`@${e} (${O(r.groups.profile)})`, n);
	let i = yo.exec(t);
	if (i) return li(`@${e}:${O(i.groups.profile)}`, n);
}
function pi(e, t) {
	if (e === "member") return;
	let n = ii(t);
	return e.includes(":") ? di(e, n.params, n.cardinality) : fi(e, n.params, n.cardinality);
}
function mi(e, t) {
	if (!t) return;
	let n = ii(e), r = Co.exec(n.params.trim());
	if (!r) return;
	let i = O(r.groups.name), { profile: a } = r.groups, o = !!r.groups.restricted;
	return {
		selector: `@component ${t}.${i}${a ? `:${a}` : ""}${o ? " restricted" : ""}`,
		cardinality: n.cardinality
	};
}
function hi(e) {
	if (!e.startsWith("@")) return;
	let t = e.slice(1).trim(), n = wo.exec(t);
	if (n) return O(n.groups.identifier);
	let r = To.exec(t);
	if (r && !Do.has(O(r.groups.identifier))) return O(r.groups.identifier);
}
function gi(e, t) {
	let n = [];
	for (let r = 0; r < e.length;) {
		let i = _i(e, r, t);
		i.node && n.push(i.node), r = i.nextIndex;
	}
	return n;
}
function _i(e, t, n) {
	let r = e[t];
	if (r.type === "atrule" && r.name === "variant") {
		let r = vi(e, t, n);
		return {
			node: r.node,
			nextIndex: r.nextIndex
		};
	}
	return r.type === "atrule" ? {
		node: yi(r, n),
		nextIndex: t + 1
	} : r.type === "rule" ? {
		node: bi(r, n),
		nextIndex: t + 1
	} : {
		node: void 0,
		nextIndex: t + 1
	};
}
function vi(e, t, n) {
	let r = [], i = t;
	for (; i < e.length; i++) {
		let t = e[i];
		if (t.type !== "atrule" || t.name !== "variant") break;
		r.push({
			name: t.params.trim() || void 0,
			nodes: gi(t.nodes ?? [], n)
		});
	}
	return {
		node: {
			selector: "",
			variants: r,
			children: []
		},
		nextIndex: i
	};
}
function yi(e, t) {
	if (e.name === "scope") return {
		selector: "",
		scope: e.params.trim(),
		children: gi(e.nodes ?? [], t)
	};
	let n = e.name === "member" ? mi(e.params, t) : pi(e.name, e.params);
	if (!n) return;
	let r = hi(n.selector) ?? t;
	return {
		selector: n.selector,
		cardinality: n.cardinality,
		children: gi(e.nodes ?? [], r)
	};
}
function bi(e, t) {
	let n = e.selector.trim(), r = Eo.exec(n), i = r ? n.replace(Eo, "").trim() : n, a = fo.exec(i), o = {
		selector: a ? i.slice(0, a.index).trim() : i,
		children: gi(e.nodes ?? [], t)
	};
	return a?.groups && (o.cardinality = ri(a.groups)), r && (o.colocated = O(r.groups.selector).trim()), o;
}
function xi(e, t, n) {
	if (!t) return [];
	try {
		return gi(t(e).nodes, n);
	} catch {
		return [];
	}
}
function Si(e, t, n) {
	if (!t) return;
	let r;
	try {
		r = t(e).nodes;
	} catch {
		return;
	}
	if (!r.some((e) => e.type === "atrule" && e.name === "variant")) return;
	let i = [], a = [], o = () => {
		a.length > 0 && i.push({ nodes: gi(a, n) }), a = [];
	};
	for (let e of r) e.type === "atrule" && e.name === "variant" ? (o(), i.push({
		name: e.params.trim() || void 0,
		nodes: gi(e.nodes ?? [], n)
	})) : a.push(e);
	return o(), i;
}
function Ci(e) {
	let t = e.children.toArray(), n = t.findLastIndex((e) => e.type === "Combinator");
	return t.slice(n + 1).flatMap((e) => e.type === "ClassSelector" ? [h(e.name)] : []);
}
function wi(e) {
	try {
		let t = a(e, {
			context: "selector",
			onParseError(e) {
				throw e;
			}
		});
		return t.type === "Selector" ? Ci(t) : [];
	} catch (e) {
		if (e instanceof SyntaxError) return [];
		throw e;
	}
}
function Ti(e, t) {
	return [...new Set(wi(e))].filter((e) => t.has(e));
}
function Ei(e) {
	try {
		let t = a(e, {
			context: "selector",
			onParseError(e) {
				throw e;
			}
		});
		if (t.type !== "Selector" || t.children.size !== 1) return !1;
		let n = t.children.first;
		return n?.type === "PseudoClassSelector" && h(n.name).toLowerCase() === "is";
	} catch (e) {
		if (e instanceof SyntaxError) return !1;
		throw e;
	}
}
function Di(e) {
	let t = kr(On(e) || e);
	return wi(e)[0] ?? t;
}
function Oi(e, t) {
	let { selector: n, explicitName: r, description: i } = Br(e, t);
	return {
		selector: n,
		name: r ?? Di(n),
		description: i
	};
}
function ki(e) {
	e.parts.clear(), e.partSelectors.clear();
	for (let t of e.surfaceDeclarations) t.kind === "part" && (t.name = t.explicitName ?? Di(t.selector), e.parts.set(t.name, t.description), t.selector === `.${t.name}` ? e.partSelectors.delete(t.name) : e.partSelectors.set(t.name, t.selector));
}
function Ai(e, t, n, r, i, a) {
	let o = n === "structure" ? r.length : t.text.length;
	t.text[o - 1] === "\r" && e[Pn(t, o - 1, o).end] === "\n" && o--;
	let s = a;
	if (s === r.length && i >= 0 && s < o) {
		let e = ko.exec(t.text.slice(s));
		e?.index === 0 && (s += Math.min(e[0].length, o - s));
	}
	return {
		start: s,
		end: o
	};
}
function ji(e, t, n, r) {
	let i = (t) => {
		let n = t;
		for (; e[n] === " " || e[n] === "	";) n++;
		return n;
	}, a = i(n), o = Ao.exec(e.slice(a))?.groups.word, s = o && r.isRemarkKindKnown(o) ? o : void 0;
	a = i(a + (s?.length ?? 0));
	let c = or(e.slice(a), r)[0];
	return c?.start === 0 && (a = i(a + c.end)), {
		firstLine: e,
		lineEnd: t,
		proseStart: a,
		header: e.slice(0, a),
		...s ? { remarkKind: s } : {}
	};
}
function Mi(e, t, n, r) {
	let i = e.text.search(ko), a = e.text.slice(0, i < 0 ? void 0 : i);
	i >= 0 && a.endsWith("\r") && (a = a.slice(0, -1));
	let o = e.header ?? _n(a, n);
	if (!o) return t === "remarks" ? ji(a, i, n, r) : void 0;
	let { proseStart: s } = o, c = a.slice(0, o.dividerStart), l = t === "remarks" ? Ao.exec(c.slice(n))?.groups.word : void 0;
	return {
		firstLine: a,
		lineEnd: i,
		proseStart: s,
		header: c,
		...l ? { remarkKind: l } : {}
	};
}
function Ni(e, t, n, r, i, a) {
	let o = Mi(t, n, r, a);
	if (!o) return;
	let { firstLine: s, lineEnd: c, proseStart: l, header: u, remarkKind: d } = o, { start: f, end: p } = Ai(e, t, n, s, c, l);
	return {
		tag: n,
		header: u,
		text: t.text.slice(f, p),
		mode: "plain",
		...d ? {
			remarkKind: d,
			enabled: a.isRemarkKindEnabled(d)
		} : {},
		...or(u, a).length > 0 || n === "todo" || d !== void 0 && a.remarkVisibilityFor(d) === "private" ? { private: !0 } : {},
		...i === void 0 ? {} : { exampleIndex: i },
		span: Pn(t, f, p)
	};
}
function Pi(e, t, n) {
	let r = [], i = 0;
	for (let a of t) {
		let t = Oo.exec(a.text);
		if (!t) continue;
		let o = n.tryGetTagDefinition(t[1]);
		if (!o || !n.isTagSupported(o) || o.syntaxKind === "inline") continue;
		let s = o.canonicalName === "example" ? i++ : void 0, c = Ni(e, a, o.canonicalName, t[0].length, s, n);
		c && r.push(c);
	}
	return r;
}
function Fi(e) {
	let t = e.split(".")[0].toLowerCase();
	return No.has(t) || Mo.test(t);
}
function Ii(e) {
	if (e.length > Io) return A(e);
	let t = Po.get(e);
	if (t === void 0) {
		if (t = A(e), Po.size >= Fo) {
			let e = Po.keys().next().value;
			e !== void 0 && Po.delete(e);
		}
		Po.set(e, t);
	}
	return t;
}
function Li(e) {
	return e.split("/").every((e) => jo.test(e) && !Fi(e));
}
function Ri(e, t, n = {}) {
	for (let [r, i] of Object.entries(t ?? {})) {
		let t = Ii(r);
		if (t.ok && t.reference.member === void 0 && t.reference.name === e.name && (t.reference.kind === void 0 || t.reference.kind === e.kind) && zi(t.reference.scope, e.source?.file, n.providerId)) return i;
	}
	return e.name;
}
function zi(e, t, n) {
	return e.kind === "workspace" ? n === void 0 : e.kind === "source" ? n === void 0 && e.sourceKey === t : e.providerId === n && (e.sourceKey === void 0 || e.sourceKey === t);
}
function Bi(e) {
	let t;
	try {
		t = JSON.parse(e);
	} catch (e) {
		if (e instanceof SyntaxError) return;
		throw e;
	}
	return Vi(t) ? t : void 0;
}
function Vi(e) {
	return typeof e != "string" || !e || e.startsWith("/") || e.includes("\\") || zo.exec(e) !== null || e.split("/").some((e) => !e || e === "." || e === "..") ? !1 : !Kn(e);
}
function Hi(e, t) {
	let n = !1, r = !1;
	for (let i = t; i < e.length; i++) {
		let t = e[i];
		if (r) r = !1;
		else if (t === "\\" && n) r = !0;
		else if (t === "\"") n = !n;
		else if (!n && t === ")") return i;
	}
}
function Ui(e) {
	if (e === ")") return "(";
	if (e === "]") return "[";
	if (e === "}") return "{";
}
function Wi(e, t) {
	if (e === "(" || e === "[" || e === "{") {
		t.push(e);
		return;
	}
	let n = Ui(e);
	if (n) return t.pop() === n ? t.length === 0 ? "closed" : void 0 : "mismatch";
}
function Gi(e) {
	let t = e.indexOf("(");
	if (t < 1) return;
	let n = Bo.find((n) => n === e.slice(0, t));
	if (!n) return;
	let r = Ki(e, t);
	if (r === void 0 || r !== e.length - 1) return;
	let i = e.slice(t + 1, r);
	if (i.trim() || n === "slot" || n === "scope") return {
		kind: n,
		subject: i
	};
}
function Ki(e, t) {
	let n = ["("], r = {
		comment: !1,
		escaped: !1
	};
	for (let i = t + 1; i < e.length; i++) {
		let t = e[i], a = Tn(e, i, r) || En(e, i, r);
		if (a) {
			i += a - 1;
			continue;
		}
		let o = Wi(t, n);
		if (o === "mismatch") return;
		if (o === "closed") return i;
	}
}
function qi(e, t) {
	let n = Bi(e);
	return n === void 0 ? {
		ok: !1,
		error: "invalid-source-key"
	} : {
		ok: !0,
		scope: {
			kind: "source",
			sourceKey: n
		},
		text: t
	};
}
function Ji(e, t) {
	let n = e.indexOf(","), r = (n === -1 ? e : e.slice(0, n)).trim();
	if (!Ro.test(r)) return {
		ok: !1,
		error: "invalid-provider-id"
	};
	if (n === -1) return {
		ok: !0,
		scope: {
			kind: "provider",
			providerId: r
		},
		text: t
	};
	let i = Bi(e.slice(n + 1).trim());
	return i === void 0 ? {
		ok: !1,
		error: "invalid-source-key"
	} : {
		ok: !0,
		scope: {
			kind: "provider",
			providerId: r,
			sourceKey: i
		},
		text: t
	};
}
function Yi(e) {
	let t = "source(", n = "provider(";
	if (!e.startsWith(t) && !e.startsWith(n)) return {
		ok: !0,
		scope: { kind: "workspace" },
		text: e
	};
	let r = e.startsWith(n), i = r ? n : t, a = Hi(e, i.length);
	if (a === void 0 || e.slice(a + 1, a + 3) !== ":".repeat(2)) return {
		ok: !1,
		error: "invalid-reference"
	};
	let o = e.slice(i.length, a).trim(), s = e.slice(a + 3);
	return r ? Ji(o, s) : qi(o, s);
}
function Xi(e, t) {
	let n = e.indexOf(":"), r = n === -1 ? e : e.slice(n + 1), i = n === -1 ? void 0 : e.slice(0, n);
	if (!(!Lo.test(r) || i !== void 0 && i !== "component" && i !== "utility" && i !== "declaration" || t.kind !== "workspace" && i === void 0)) return {
		...i === void 0 ? {} : { kind: i },
		name: r
	};
}
function A(e) {
	let t = Yi(e.trim());
	if (!t.ok) return t;
	let { text: n, scope: r } = t, i = n.indexOf("#"), a = Xi(i === -1 ? n : n.slice(0, i), r);
	if (!a) return {
		ok: !1,
		error: "invalid-reference"
	};
	let o = i === -1 ? void 0 : Gi(n.slice(i + 1));
	return i !== -1 && !o ? {
		ok: !1,
		error: "invalid-reference"
	} : {
		ok: !0,
		reference: {
			scope: r,
			...a,
			...o ? { member: o } : {}
		}
	};
}
function Zi(e) {
	let t = [], n = [], r = {
		comment: !1,
		escaped: !1
	}, i = 0;
	for (let a = 0; a < e.length; a++) {
		let o = Tn(e, a, r) || En(e, a, r);
		if (o) {
			a += o - 1;
			continue;
		}
		let s = e[a];
		if (s === "," && n.length === 0) t.push(e.slice(i, a).trim()), i = a + 1;
		else if (Wi(s, n) === "mismatch") return;
	}
	if (t.push(e.slice(i).trim()), !(n.length > 0 || r.comment || r.quote || r.escaped || t.some((e) => !e))) return t;
}
function Qi(e) {
	let t = Zi(e);
	if (t) return t.every((e) => {
		let t = A(e);
		return t.ok && t.reference.member === void 0;
	}) ? t : void 0;
}
function $i(e) {
	let t = e.trim();
	if (!t.startsWith("modifier(")) return;
	let n = Ki(t, 8);
	if (n === void 0) return;
	let r = t.slice(9, n).trim(), i = t.slice(n + 1).trimStart();
	if (!r || !i.startsWith("->")) return;
	let a = Zi(i.slice(2).trim());
	return a ? {
		source: r,
		targets: a
	} : void 0;
}
function ea(e) {
	let t = e.fullSelector;
	if (t) try {
		let n = a(t, {
			context: "selector",
			positions: !0,
			onParseError(e) {
				throw e;
			}
		});
		if (n.type !== "Selector") return;
		let r = n.children.toArray(), i = r.findIndex((e) => e.type === "Combinator"), o = r[(i === -1 ? r.length : i) - 1];
		if (!o?.loc) return;
		e.className = t.slice(0, o.loc.end.offset).trim(), e.selectorHasCombinator = i !== -1;
	} catch (e) {
		if (!(e instanceof SyntaxError)) throw e;
	}
}
function ta(e) {
	return gn(e, "framed").map((e) => e.text + e.ending).join("").trim();
}
function na(e, t = new j(), n) {
	return ra(e, Wn(e, t), t, n);
}
function ra(e, t, n, r) {
	let i = sa(e, t, n), a = {}, o = {
		raw: e,
		doc: i,
		ownership: a,
		configuration: n,
		parse: r
	}, s = !1, c = { index: 0 };
	for (let [r, a] of t.entries()) {
		let l = Qr(a, n);
		if (!l) continue;
		let u = t[r + 1]?.start ?? e.length;
		s = oa(o, a, l, ia(i.prose, a.start, u, c)) || s;
	}
	return a.summary && (a.summary.field = "summary"), a.remarks && (a.remarks.field = "remarks"), s && (i.visibility = "internal"), aa(i), ki(i), ea(i), i;
}
function ia(e, t, n, r) {
	for (; r.index < e.length && e[r.index].span.start < t;) r.index++;
	let i = e[r.index];
	return i !== void 0 && i.span.start < n ? i : void 0;
}
function aa(e) {
	new Set(e.memberOfDeclarations.map(({ component: e }) => e)).size === 1 && (e.memberOf = {
		component: e.memberOfDeclarations[0].component,
		private: e.memberOfDeclarations.some((e) => e.private)
	});
}
function oa(e, t, n, r) {
	let { doc: i, raw: a, ownership: o, configuration: s, parse: c } = e, { definition: l, rest: u } = n;
	return l.syntaxKind === "record" ? (i.component = $r(u, s), i.kind = l.recordKind, r && (i.summary = r.text, o.summary = r), ca(t, s)) : l.syntaxKind === "inline" ? !1 : l.canonicalName === "example" ? (Er(i, t, n.tagName, a, s), !1) : (ua(i, t, n, r, o, c, s), !1);
}
function sa(e, t, n) {
	return {
		blocks: t,
		prose: Pi(e, t, n),
		modifiers: /* @__PURE__ */ new Map(),
		modifierSelectors: /* @__PURE__ */ new Map(),
		surfaceDeclarations: [],
		affects: [],
		parts: /* @__PURE__ */ new Map(),
		partSelectors: /* @__PURE__ */ new Map(),
		tokens: /* @__PURE__ */ new Map(),
		tokenProse: [],
		cssParts: /* @__PURE__ */ new Map(),
		pseudoElements: /* @__PURE__ */ new Map(),
		wrappers: /* @__PURE__ */ new Map(),
		wrapperSelectors: /* @__PURE__ */ new Map(),
		todos: [],
		cssProperties: [],
		cssStates: /* @__PURE__ */ new Map(),
		slots: /* @__PURE__ */ new Map(),
		elements: /* @__PURE__ */ new Map(),
		elementDeclarations: [],
		functions: /* @__PURE__ */ new Map(),
		animations: /* @__PURE__ */ new Map(),
		layers: /* @__PURE__ */ new Map(),
		conditions: [],
		scopes: [],
		examples: [],
		annotations: /* @__PURE__ */ new Map(),
		refs: [],
		namedAnnotations: /* @__PURE__ */ new Map(),
		namedRefs: [],
		privateAnnotationIds: /* @__PURE__ */ new Set(),
		decorators: {
			preventExtensions: !1,
			sealed: !1,
			frozen: !1,
			isReadonly: !1
		},
		related: [],
		extends: void 0,
		memberOfDeclarations: [],
		hasMemberOfTag: !1,
		memberOfInvalid: !1,
		memberEntries: [],
		customBlocks: /* @__PURE__ */ new Map()
	};
}
function ca(e, t) {
	let n = e.text.search(Ho), r = e.text.slice(0, n < 0 ? void 0 : n), i = e.header?.proseStart ?? bn(r);
	return or(r.slice(0, i), t).length > 0;
}
function la(e, t, n, r, i, a, o) {
	let { canonicalName: s, tagNameWithoutAt: c } = n.definition;
	if (s === "remarks") return;
	let l = r.header.slice(n.tagName.length + 1), u = Ir(l, or(l, o)).trim();
	if (s === "annotation" || s === "ref") {
		let e = r.header.slice(n.tagName.length + 1).trim();
		u = r.text ? `${e} - ${r.text}` : e;
	}
	if (s === "structure") {
		let e = t.text.search(Ho);
		e >= 0 && (u += t.text.slice(e));
	}
	Sa(e, s, c, u, a, o);
}
function ua(e, t, n, r, i, a, o) {
	let { canonicalName: s, tagNameWithoutAt: c } = n.definition;
	(s !== "remarks" || r?.remarkKind === void 0 || o.isRemarkKindEnabled(r.remarkKind)) && (r?.private ? la(e, t, n, r, i, a, o) : s === "remarks" && r ? r.remarkKind === void 0 && (i.remarks = r, e.remarks = e.remarks ? `${e.remarks}\n\n${r.text}` : r.text) : Sa(e, s, c, n.rest, a, o));
}
function da(e, t) {
	return ar(e, t).find((t) => t.tag === "restricted" && t.closed && e.slice(t.nameEnd, t.end - 1).trim() === "" && t.start > 0 && e[t.start - 1].trim() === "" && e.slice(t.end).trim() === "");
}
function fa(e, t, n, r) {
	if (r) pa(e, t, n);
	else for (let r of t) e.memberEntries.push({
		name: r,
		private: n
	});
}
function pa(e, t, n) {
	let [r] = t;
	t.length === 1 && r !== void 0 && e.memberOfDeclarations.push({
		component: r,
		private: n
	});
}
function ma(e, t, n, r) {
	if (typeof t == "number") {
		e.annotations.has(t) || e.annotations.set(t, n);
		return;
	}
	let i = e.namedAnnotations.get(t);
	e.namedAnnotations.set(t, {
		text: n,
		...r || i?.private ? { private: !0 } : {}
	});
}
function ha(e, t, n) {
	let r = Jo.exec(t);
	if (!r) return;
	let i = O(r.groups.name), a = Zo.test(i) ? Number(i) : i, o = O(r.groups.description).replace(Xo, "").trim() || void 0;
	e.namedRefs.push({
		ref: a,
		...o ? { text: o } : {},
		...n ? { private: !0 } : {},
		attachment: "record"
	}), n && e.privateAnnotationIds.add(a), o && ma(e, a, o, n);
}
function ga(e, t, n) {
	let r = qo.exec(t);
	if (!r) return !1;
	let i = Number(O(r.groups.number)), a = O(r.groups.description).replace(Yo, "").trim();
	return n && e.privateAnnotationIds.add(i), n ? e.namedRefs.push({
		ref: i,
		private: !0,
		attachment: "record",
		...a ? { text: a } : {}
	}) : e.refs.push(i), a && !e.annotations.has(i) && e.annotations.set(i, a), !0;
}
function _a(e, t) {
	let { query: n } = k(e, !1), r = n.search(Ho), i = n.slice(0, r < 0 ? void 0 : r), a = or(i, t).find((e) => {
		let t = i.slice(0, e.start).trim();
		return Ko.exec(t)?.groups.description === "";
	});
	return {
		privateMarker: a !== void 0,
		cleaned: Ir(e, a ? [a] : [])
	};
}
function va(e, t, n, r, i, a) {
	let { name: o, selector: s, description: c, explicitName: l } = Br(i, a);
	e.surfaceDeclarations.push({
		kind: t,
		name: o,
		selector: s,
		description: c ?? "",
		...l === void 0 ? {} : { explicitName: l }
	}), n.set(o, c ?? ""), s !== `.${o}` && r.set(o, s);
}
function ya(e, t, n) {
	let { query: r, description: i } = k(t);
	e.set(r.replace(n, ""), i ?? "");
}
function ba(e, t) {
	if (!t) return;
	if (!t.closed) return null;
	let n = e.slice(t.nameEnd, t.end - 1).trim();
	return Dr(n) ? n : null;
}
function xa(e, t) {
	let { query: n, description: r } = k(` ${e}`), i = ar(n, t).filter((e) => e.tag === "profile"), a = ba(n, i.at(0)), o = n;
	for (let e of i.toReversed()) o = `${o.slice(0, e.start)}${o.slice(e.end)}`;
	return {
		profile: a ?? "",
		body: o.trim(),
		...r ? { description: r } : {}
	};
}
function Sa(e, t, n, r, i, a) {
	if (t === "scope") {
		let { query: t, description: n } = k(` ${r}`);
		e.scopes.push({
			prelude: t,
			description: n
		});
		return;
	}
	if (t === "container" || t === "supports" || t === "media") {
		let { query: n, description: i } = k(r);
		e.conditions.push({
			type: t,
			query: n,
			description: i
		});
		return;
	}
	if (Object.hasOwn($o, t)) {
		$o[t](e, r, i, t, a);
		return;
	}
	let o = e.customBlocks.get(n) ?? [];
	o.push(r), e.customBlocks.set(n, o);
}
function Ca(e) {
	let t = "";
	for (let n of e) {
		let e = n.codePointAt(0);
		t += e >= 33 && e <= 47 || e >= 58 && e <= 64 || e >= 91 && e <= 96 || e >= 123 && e <= 126 ? `&#${e};` : n;
	}
	return t;
}
var wa, Ta, Ea, Da, Oa, ka, Aa, ja, Ma, Na, Pa, Fa, Ia, La, Ra, za, Ba, Va, Ha, Ua, j, Wa, Ga, Ka, qa, Ja, Ya, Xa, Za, Qa, $a, eo, to, no, ro, io, ao, oo, so, co, lo, uo, fo, po, mo, ho, go, _o, vo, yo, bo, xo, So, Co, wo, To, Eo, Do, Oo, ko, Ao, jo, Mo, No, Po, Fo, Io, Lo, Ro, zo, Bo, Vo, Ho, Uo, Wo, Go, Ko, qo, Jo, Yo, Xo, Zo, Qo, $o;
function es() {
	return (es = t((() => {
		mt(), wt(), te(), l(), u(), wa = /^(?<quote>["'])(?<value>[\s\S]*)\1$/u, Ta = /(?<!-)-+$/u, Ea = Ge, Da = Ke, Oa = We, ka = /[~|^$*]$/u, Aa = [
			"checked",
			"disabled",
			"enabled",
			"indeterminate",
			"default",
			"open",
			"placeholder-shown",
			"read-only",
			"read-write",
			"required",
			"optional",
			"valid",
			"invalid",
			"in-range",
			"out-of-range"
		], ja = [
			"before",
			"after",
			"marker",
			"placeholder",
			"selection",
			"backdrop",
			"first-line",
			"first-letter",
			"file-selector-button",
			"details-content"
		], Ma = {
			bem: {
				structure: "suffix",
				separator: Re.source,
				elementSeparator: "__",
				propValue: !1
			},
			rscss: {
				structure: "chained",
				separator: Le.source,
				propValue: !0,
				propValueSeparator: Le.source
			},
			bare: {
				structure: "chained",
				separator: "",
				propValue: !1
			}
		}, Na = Ma.bem, Pa = (e) => e.trim().replace(wa, "$2"), Fa = new RegExp(ut, "gu"), Ia = (e) => (Array.isArray(e) ? e : [e]).toSorted((e, t) => t.length - e.length), La = class {
			convention;
			separators;
			sepAlt;
			elementSeparators;
			elementSepAlt;
			statePrefixes;
			statePseudoClasses;
			pseudoElements;
			constructor(e) {
				this.convention = e, this.separators = Ia(e.separator), this.sepAlt = `(?:${this.separators.map((e) => RegExp.escape(e)).join("|")})`, this.elementSeparators = e.elementSeparator === void 0 ? [] : Ia(e.elementSeparator).filter((e) => e !== ""), this.elementSepAlt = this.elementSeparators.length > 0 ? `(?:${this.elementSeparators.map((e) => RegExp.escape(e)).join("|")})` : "", this.statePrefixes = (e.statePrefixes ?? []).toSorted((e, t) => t.length - e.length), this.statePseudoClasses = new Set(e.statePseudoClasses), this.pseudoElements = new Set(e.pseudoElements);
			}
			isStateClass(e) {
				return this.statePrefixes.some((t) => e.startsWith(t));
			}
			suffixModifiers(e, t, n) {
				let r = RegExp(`${Ye.source}(${t}${this.sepAlt}${Ie.source}+)`, "gu");
				for (let t of e.matchAll(r)) n(t[1]);
				for (let r of this.classAttrFamilies(e, t)) n(r);
			}
			chainedModifiers(e, t, n) {
				let r = RegExp(`${Ye.source}(${this.sepAlt}${Ie.source}+)`, "gu"), i = RegExp(`(?:${Ye.source}${t}|${Je.source}scope|&)((?:${r.source})+)`, "gu");
				for (let t of e.matchAll(i)) for (let e of t[1].matchAll(r)) this.isStateClass(e[1]) || n(e[1]);
				for (let r of this.classAttrFamilies(e, t)) n(r);
			}
			stripPrefix(e) {
				for (let t of this.separators) if (e.startsWith(t)) return e.slice(t.length);
				return e;
			}
			stripToBody(e) {
				for (let t of this.separators) {
					if (t === "") continue;
					let n = e.indexOf(t);
					if (n !== -1) return e.slice(n + t.length);
				}
				return e;
			}
			modifiersIn(e, t) {
				let n = RegExp.escape(t), r = [], i = /* @__PURE__ */ new Set(), a = (e) => {
					i.has(e) || (i.add(e), r.push({
						name: e,
						...this.analyze(e),
						...e.includes("*") ? { pattern: !0 } : {}
					}));
				};
				return this.convention.structure === "suffix" ? this.suffixModifiers(e, n, a) : this.convention.structure === "attribute" ? this.attributeModifiers(e, n, a) : this.chainedModifiers(e, n, a), r;
			}
			standaloneModifiersIn(e) {
				if (this.convention.structure !== "chained" || this.separators.includes("")) return [];
				let t = Zt(e);
				if (!t) return [];
				let n = /* @__PURE__ */ new Set();
				for (let e of t) {
					if (Xt(e)) continue;
					let t = this.standaloneModifierName(e);
					if (!t) return [];
					n.add(t);
				}
				return [...n].map((e) => ({
					name: e,
					...this.analyze(e)
				}));
			}
			standaloneModifierName(e) {
				if (e.type !== "ClassSelector") return;
				let t = h(e.name);
				return !this.isStateClass(t) && this.separators.some((e) => t.startsWith(e) && t.length > e.length) ? t : void 0;
			}
			attributeModifiers(e, t, n) {
				let r = en(t);
				for (let t of e.matchAll(r)) for (let e of t[1].matchAll(Fa)) {
					let t = this.normalizeAttribute(e[0].slice(1, -1));
					t && this.attributeMatches(t) && n(t);
				}
			}
			classAttrFamilies(e, t) {
				let n = [], r = en(t), i = new RegExp(lt, "gu");
				for (let t of e.matchAll(r)) for (let e of t[1].matchAll(i)) {
					let t = (e[2] ?? e[3] ?? e[4] ?? "").trim(), r = this.classAttrFamily(e[1], t);
					r && n.push(r);
				}
				return n;
			}
			classAttrFamily(e, t) {
				let n = this.separators.find((e) => e !== "" && t.startsWith(e));
				if (!(n === void 0 && this.separators.every((e) => e !== "")) && !(t.length <= (n?.length ?? 0)) && e !== "^") return e === "$" ? `*${t}` : e === "" || e === "~" ? t : `${t}*`;
			}
			elementsIn(e, t) {
				if (this.convention.structure !== "suffix" || this.elementSepAlt === "") return [];
				let n = RegExp.escape(t), r = RegExp(`${Ye.source}(${n}${this.elementSepAlt}${Ie.source}+)`, "gu"), i = /* @__PURE__ */ new Map();
				for (let n of e.matchAll(r)) {
					let { element: e, modifier: r } = this.splitElementModifier(n[1], t), a = i.get(e) ?? [];
					r && !a.some((e) => e.name === r.name) && a.push(r), i.set(e, a);
				}
				return [...i].map(([e, t]) => ({
					name: e,
					modifiers: t
				}));
			}
			splitElementModifier(e, t) {
				let n = this.elementSeparators.find((n) => e.startsWith(t + n));
				if (!n) return { element: e };
				let r = t.length + n.length, i = -1;
				for (let t of this.separators) {
					if (t === "") continue;
					let n = e.indexOf(t, r);
					n !== -1 && (i === -1 || n < i) && (i = n);
				}
				return i === -1 ? { element: e } : {
					element: e.slice(0, i),
					modifier: {
						name: e,
						...this.analyze(e)
					}
				};
			}
			statesIn(e, t) {
				if (this.statePrefixes.length === 0) return [];
				let n = RegExp.escape(t), r = `(?:${this.statePrefixes.map((e) => RegExp.escape(e)).join("|")})`, i = RegExp(`(?:${Ye.source}${n}|${Je.source}scope|&)((?:${Ye.source}${Ie.source}+)+)`, "gu"), a = RegExp(`${Ye.source}(${r}${Ie.source}+)`, "gu"), o = /* @__PURE__ */ new Set(), s = [];
				for (let t of e.matchAll(i)) for (let e of t[1].matchAll(a)) o.has(e[1]) || (o.add(e[1]), s.push({ name: e[1] }));
				return s;
			}
			pseudoStatesIn(e) {
				return this.statePseudoClasses.size === 0 ? [] : Qt(e, /(?<!:):(?<name>[\w-]+)/gu, this.statePseudoClasses);
			}
			pseudoElementsIn(e) {
				return this.pseudoElements.size === 0 ? [] : Qt(e, /::(?<name>[\w-]+)/gu, this.pseudoElements);
			}
			modifierBody(e) {
				return this.convention.structure === "suffix" ? this.stripToBody(e) : this.stripPrefix(e);
			}
			analyzeWildcard(e) {
				let t = /\*/gu, n = this.modifierBody(e);
				return { prop: n.replaceAll(t, "").replace(Ta, "") || n };
			}
			analyzeAttribute(e) {
				let t = this.normalizeAttribute(e), n = t.indexOf("="), r = n === -1 ? t : t.slice(0, n);
				return {
					prop: this.stripPrefix(r),
					value: n === -1 ? void 0 : Pa(t.slice(n + 1))
				};
			}
			analyzePropValue(e) {
				let t = this.modifierBody(e);
				if (!this.convention.propValue) return { prop: t };
				let n = this.convention.propValueSeparator ?? Le.source, r = t.indexOf(n);
				return r === -1 ? { prop: t } : {
					prop: t.slice(0, r),
					value: t.slice(r + n.length)
				};
			}
			analyze(e) {
				return e.includes("*") ? this.analyzeWildcard(e) : this.convention.structure === "attribute" ? this.analyzeAttribute(e) : this.analyzePropValue(e);
			}
			selectorFor(e) {
				return this.convention.structure === "attribute" ? `[${e}]` : `.${e}`;
			}
			matchesModifier(e, t) {
				return e === t ? !0 : e.includes("*") ? RegExp(`^${e.split("*").map((e) => RegExp.escape(e)).join(`${Ie.source}*`)}$`, "u").test(t) : !1;
			}
			normalizeMember(e) {
				if (this.convention.structure === "attribute") {
					let t = e.replace(Ea, "").replace(Da, "");
					return this.normalizeAttribute(t);
				}
				return e.replace(Oa, "");
			}
			looksLikeUsage(e, t) {
				if (this.convention.structure === "attribute") return this.attributeMatches(this.normalizeMember(e));
				let n = this.normalizeMember(e);
				return this.isStateClass(n) ? !1 : this.convention.structure === "suffix" ? t ? this.separators.some((e) => n.startsWith(`${t}${e}`)) : this.separators.some((e) => e !== "" && n.includes(e)) : t && n === t ? !1 : this.separators.some((e) => n.startsWith(e));
			}
			usageKind(e, t) {
				if (this.convention.structure === "attribute") return this.looksLikeUsage(e, t) ? "modifier" : void 0;
				let n = this.normalizeMember(e);
				return this.isStateClass(n) ? "state" : t && this.convention.structure === "suffix" && this.elementSeparators.some((e) => n.startsWith(`${t}${e}`)) ? "element" : this.looksLikeUsage(e, t) ? "modifier" : void 0;
			}
			normalizeAttribute(e) {
				let t = e.trim(), n = t.indexOf("=");
				return n === -1 ? t : `${t.slice(0, n).trimEnd()}="${Pa(t.slice(n + 1))}"`;
			}
			attributeMatches(e) {
				let t = e.indexOf("="), n = (t === -1 ? e : e.slice(0, t)).replace(ka, "");
				return n.length > 0 && this.separators.some((e) => n.startsWith(e));
			}
		}, Ra = qe, za = [
			"alpha",
			"beta",
			"experimental",
			"stable"
		], Ba = /^@?[A-Za-z][0-9A-Za-z-]*$/u, Va = /^@/u, Ha = class {
			tagName;
			tagNameWithoutAt;
			syntaxKind;
			allowMultiple;
			recordKind;
			aliasFor;
			description;
			metadata;
			constructor(e) {
				let t = e.tagName.trim();
				if (!Ba.test(t)) throw Error(`Invalid CSS-doc tag name: ${JSON.stringify(e.tagName)}`);
				this.tagNameWithoutAt = t.replace(Va, ""), this.tagName = `@${this.tagNameWithoutAt}`, this.syntaxKind = e.syntaxKind, this.allowMultiple = e.allowMultiple ?? !1, this.recordKind = e.recordKind, this.aliasFor = e.aliasFor, this.description = e.description, e.metadata !== void 0 && (this.metadata = tn(e, this.tagName));
			}
			get canonicalName() {
				return this.aliasFor ?? this.tagNameWithoutAt;
			}
		}, Ua = /* @__PURE__ */ new Set([
			"usage",
			"compat",
			"a11y",
			"see",
			"todo",
			"deprecation",
			"alias"
		]), j = class e {
			registeredTags = [];
			tagsByName = /* @__PURE__ */ new Map();
			defaultSupportedTags = /* @__PURE__ */ new Set();
			supportedTags = /* @__PURE__ */ new Set();
			releaseStages = new Set(za);
			configuredModifierConvention = Na;
			configuredInlineComments = "append";
			configuredGlobalPrecedence = "base";
			configuredProseMode;
			proseTagModes = /* @__PURE__ */ new Map();
			proseRemarkModes = /* @__PURE__ */ new Map();
			remarkKindSettings = /* @__PURE__ */ new Map();
			inheritanceFields = /* @__PURE__ */ new Map();
			inheritanceRemarkKinds = /* @__PURE__ */ new Map();
			constructor() {
				this.addTagDefinitions(e.standardTags(), !0);
			}
			get modifierConvention() {
				return this.configuredModifierConvention;
			}
			setModifierConvention(e) {
				this.configuredModifierConvention = $t(e);
			}
			get inlineComments() {
				return this.configuredInlineComments;
			}
			setInlineComments(e) {
				this.configuredInlineComments = e;
			}
			addReleaseStages(e) {
				this.updateReleaseStages(e, !0);
			}
			removeReleaseStages(e) {
				this.updateReleaseStages(e, !1);
			}
			updateReleaseStages(e, t) {
				for (let n of e) {
					if (!qe.test(n)) throw Error(`Invalid release stage: ${JSON.stringify(n)}`);
					t ? this.releaseStages.add(n) : this.releaseStages.delete(n);
				}
			}
			get releaseStageNames() {
				return [...this.releaseStages];
			}
			isReleaseStage(e) {
				return this.releaseStages.has(e);
			}
			get globalPrecedence() {
				return this.configuredGlobalPrecedence;
			}
			setGlobalPrecedence(e) {
				this.configuredGlobalPrecedence = e;
			}
			setProseSettings(e) {
				sn(e.mode);
				let t = ln(e.tags, (e) => this.tryGetTagDefinition(e)), n = un(e.remarkKinds);
				e.mode !== void 0 && (this.configuredProseMode = e.mode ?? void 0), e.tags === null && this.proseTagModes.clear(), cn(this.proseTagModes, t), e.remarkKinds === null && this.proseRemarkModes.clear(), cn(this.proseRemarkModes, n);
			}
			setRemarksSettings(e) {
				let t = rn(e.kinds);
				e.kinds === null && this.remarkKindSettings.clear();
				for (let [e, n] of t) {
					if (n === null) {
						this.remarkKindSettings.delete(e);
						continue;
					}
					let t = on(this.remarkKindSettings.get(e) ?? {}, n);
					Object.keys(t).length === 0 ? this.remarkKindSettings.delete(e) : this.remarkKindSettings.set(e, t);
				}
			}
			setInheritanceSettings(e) {
				for (let [t, n] of Object.entries(e.fields ?? {})) n === null ? this.inheritanceFields.delete(t) : this.inheritanceFields.set(t, n);
				for (let [t, n] of Object.entries(e.remarkKinds ?? {})) n === null ? this.inheritanceRemarkKinds.delete(t) : this.inheritanceRemarkKinds.set(t, n);
			}
			inheritancePolicy(e, t, n) {
				return n ? this.inheritanceRemarkKinds.get(n) ?? (t ? "append" : "fill") : this.inheritanceFields.get(e) ?? (t ? "append" : "fill");
			}
			isRemarkKindKnown(e) {
				return Ua.has(e) || this.remarkKindSettings.get(e)?.enabled !== void 0;
			}
			isRemarkKindEnabled(e) {
				return this.isRemarkKindKnown(e) ? this.remarkKindSettings.get(e)?.enabled ?? Ua.has(e) : !1;
			}
			remarkVisibilityFor(e) {
				return this.remarkKindSettings.get(e)?.visibility ?? (e === "todo" ? "private" : "public");
			}
			proseModeFor(e, t) {
				let n = this.tryGetTagDefinition(e) ?? this.registeredTags.find((t) => t.canonicalName === e);
				if (!n || n.syntaxKind === "inline") throw Error(`Unknown prose block tag: ${JSON.stringify(e)}`);
				return (n.canonicalName === "remarks" && t ? this.proseRemarkModes.get(t) : void 0) ?? this.proseTagModes.get(n.canonicalName) ?? this.configuredProseMode ?? "markdown";
			}
			get tagDefinitions() {
				return this.registeredTags;
			}
			get supportedTagDefinitions() {
				return this.registeredTags.filter((e) => this.supportedTags.has(e));
			}
			addTagDefinition(e, t = !0) {
				let n = this.tagsByName.get(e.tagNameWithoutAt);
				n && (this.registeredTags.splice(this.registeredTags.indexOf(n), 1), this.supportedTags.delete(n), this.defaultSupportedTags.delete(n)), this.registeredTags.push(e), this.tagsByName.set(e.tagNameWithoutAt, e), t && (this.supportedTags.add(e), this.defaultSupportedTags.add(e));
			}
			addTagDefinitions(e, t = !0) {
				for (let n of e) this.addTagDefinition(n, t);
			}
			tryGetTagDefinition(e) {
				return this.tagsByName.get(e.replace(Va, ""));
			}
			isTagSupported(e) {
				return this.supportedTags.has(e);
			}
			setSupportForTag(e, t) {
				t ? this.supportedTags.add(e) : this.supportedTags.delete(e);
			}
			resetSupportForTag(e) {
				this.setSupportForTag(e, this.defaultSupportedTags.has(e));
			}
			setSupportForTags(e, t) {
				for (let n of e) this.setSupportForTag(n, t);
			}
			resetSupportForTags() {
				for (let e of this.registeredTags) this.resetSupportForTag(e);
			}
			setNoStandardTags(t = !0) {
				for (let n of e.standardTagNames) {
					let e = this.tagsByName.get(n);
					this.setSupportForTag(e, !t), t ? this.defaultSupportedTags.delete(e) : this.defaultSupportedTags.add(e);
				}
			}
			static standardTagNames = vt;
			static standardTags() {
				return _t.map((e) => nn({
					tagName: e.name,
					syntaxKind: e.kind,
					...e.recordKind ? { recordKind: e.recordKind } : {},
					...e.aliasFor ? { aliasFor: e.aliasFor } : {},
					...e.allowMultiple ? { allowMultiple: !0 } : {},
					...e.description ? { description: e.description } : {}
				}));
			}
		}, Wa = /^[ \t]*\* ?/u, Ga = /^\/\*\*?/u, Ka = /^\{@\w+\b[^}]*\}?/u, qa = /^(?:—|-)(?=\s|$)/u, Ja = /^\s*@(?<name>[A-Za-z][\w-]*)/u, Ya = /^\s+@/u, Xa = /* @__PURE__ */ new Set([
			"selector",
			"modifier",
			"part",
			"wrapper",
			"cssstate",
			"scope",
			"media",
			"supports",
			"container",
			"structure"
		]), Za = /^(?<name>[A-Za-z][\w-]*)(?=\s|\}|$)/u, Qa = /* @__PURE__ */ new Set(["deprecated", "global"]), $a = new Set(_t.filter(({ headerOnly: e }) => e).map(({ name: e }) => e)), eo = /^[ \t]*(?:(?:(?<labels>[a-z0-9]+(?:-[a-z0-9]+)*(?:[ \t]*,[ \t]*[a-z0-9]+(?:-[a-z0-9]+)*)*)(?:[ \t]+\{@private\})?|\{@private\})[ \t]*)?$/u, to = /^\[(?<name>[^=\s~^$*|[\]]+)/u, no = /^\W+/u, ro = /^(?:—|-)(?=\s|$)\s*/u, io = /\s/u, ao = RegExp(`^(?:${dt.source})`, "u"), oo = /^[\t\n\f\r ]$/u, so = /^[0-9a-f]$/iu, co = /^(['"])(?<value>[\s\S]*)\1$/u, lo = /^@(?<tag>[A-Za-z][\w-]*)(?![\w-])(?<text>[\s\S]*)$/u, uo = /\s/u, fo = /:(?<card>(?<oomKw>one-or-more|more):max-(?<oomMax>\d+)|max-(?<max>\d+)|(?<kw>optional|opt|many|one-or-more|more))\s*$/u, po = /^(?<base>[\s\S]*?):(?:(?:one-or-more|more):max-(?<oomMax>\d+)|max-(?<max>\d+)|(?<kw>optional|opt|many|one-or-more|more))(?:\s+(?<restricted>restricted))?\s*$/u, mo = /^max-(?<max>\d+)$/u, ho = /^one-or-more-max-(?<max>\d+)$/u, go = /\r(?!\n)|\n/u, _o = /^\s*[.#:[*&>+~]/u, vo = /^[A-Za-z][\w\-]*(?:\.[\w-]+)*$/u, yo = /^:\s*(?<profile>[\w-]+)$/u, bo = /^(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::(?<profile>[\w-]+))?$/u, xo = /^\(\s*(?<profile>--[\w-]+)\s*\)$/u, So = /^(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)$/u, Co = /^(?<name>[\w-]+)(?::(?<profile>[\w-]+))?(?:\s+(?<restricted>restricted))?$/u, wo = /^(?:component|name|utility|declaration)\s+(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::[\w-]+)?(?:\s+restricted)?$/u, To = /^(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::[\w-]+)?(?:\s+restricted)?$/u, Eo = /:is\((?<selector>[^,)]+)\)/u, Do = /* @__PURE__ */ new Set([
			"component",
			"name",
			"utility",
			"rule",
			"declaration"
		]), Oo = Fe, ko = E, Ao = /^[ \t]*(?<word>[^\s{]+)/u, jo = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u, Mo = /^(?:com|lpt)[1-9]$/u, No = /* @__PURE__ */ new Set([
			"con",
			"nul",
			"prn",
			"aux"
		]), Po = /* @__PURE__ */ new Map(), Fo = 512, Io = 2048, Lo = /^[\w-]+(?:\.[\w-]+)*$/u, Ro = qe, zo = /^[A-Za-z]:\//u, Bo = [
			"modifier",
			"part",
			"wrapper",
			"state",
			"pseudo-element",
			"csspart",
			"slot",
			"property",
			"token",
			"function",
			"keyframes",
			"layer",
			"media",
			"supports",
			"container",
			"scope"
		], Vo = We, Ho = E, Uo = /^[.#[:/]/u, Wo = /^:{2}/u, Go = Ne, Ko = /^(?<name>[\w.-]+)(?![\w.-])(?:\s*[-—])?(?<description>[\s\S]*)$/u, qo = /^(?<number>\d+)(?:\.|\s|$)(?<description>[\s\S]*)$/u, Jo = /^(?<name>[A-Za-z][\w.-]*)(?![\w.-])(?:\s*[-—])?(?<description>[\s\S]*)$/u, Yo = /^[.\s\-—]+/u, Xo = /^[\s\-—]+/u, Zo = /^\d+$/u, Qo = (e, t, n, r, i) => {
			let a = r === "memberOf";
			a && (e.hasMemberOfTag = !0);
			let { query: o } = k(t, !1), s = da(o, i), c = Qi(s ? o.slice(0, s.start).trim() : o);
			!c || a && c.length !== 1 ? a && (e.memberOfInvalid = !0) : fa(e, c, !!s, a);
		}, $o = {
			selector: (e, t) => {
				let { query: n } = k(t);
				e.className = ao.exec(n)?.[0] ?? "", e.fullSelector = n;
			},
			stage: (e, t) => {
				e.releaseStage = k(t, !1).query;
			},
			remarks: (e, t) => {
				e.remarks = t.trim();
			},
			since: (e, t) => {
				e.since = k(t, !1).query;
			},
			group: (e, t) => {
				e.group = k(t, !1).query;
			},
			structure: (e, t, n) => {
				let { description: r, css: i } = ci(t), a = Si(i, n, e.component);
				e.structure = a ? a[0]?.nodes ?? [] : xi(i, n, e.component), a && (e.structureVariants = a), r && (e.structureDescription = r);
			},
			modifier: (e, t, n, r, i) => {
				let a = Rr(t, i), { name: o, selector: s, description: c } = Vr(a.text, i), l = {
					description: c ?? "",
					...a.hasMetadata ? { headerMetadata: !0 } : {},
					...a.metadata
				};
				e.surfaceDeclarations.push({
					kind: "modifier",
					name: o,
					selector: s,
					documentation: l
				}), e.modifiers.set(o, l), s !== `.${o}` && Uo.test(s) && e.modifierSelectors.set(o, s);
			},
			affects: (e, t) => {
				let { query: n, description: r } = k(t), i = $i(n);
				i && e.affects.push({
					...i,
					description: r
				});
			},
			part: (e, t, n, r, i) => {
				va(e, "part", e.parts, e.partSelectors, t, i);
			},
			token: (e, t) => {
				let { query: n, description: r } = k(` ${t}`);
				if (!n.trim()) r?.trim() && e.tokenProse.push(r);
				else for (let t of n.split(",").map((e) => e.trim())) {
					let n = e.tokens.get(t);
					n !== void 0 && n.trim() || e.tokens.set(t, r ?? "");
				}
			},
			csspart: (e, t) => {
				ya(e.cssParts, t, Vo);
			},
			pseudo: (e, t) => {
				ya(e.pseudoElements, t, Wo);
			},
			wrapper: (e, t, n, r, i) => {
				va(e, "wrapper", e.wrappers, e.wrapperSelectors, t, i);
			},
			property: (e, t, n, r, i) => {
				Zr(e, t, i);
			},
			cssstate: (e, t) => {
				let { query: n, description: r } = k(t);
				e.cssStates.set(n, r ?? "");
			},
			slot: (e, t) => {
				let { query: n, description: r } = k(` ${t}`);
				e.slots.set(n.replace(Vo, ""), r ?? "");
			},
			element: (e, t, n, r, i) => {
				let a = xa(t, i);
				if (!a.body) return;
				let { profile: o, body: s, description: c } = a, l = e.elements.get(o) ?? [];
				l.push(s), e.elements.set(o, l), e.elementDeclarations.push({
					selection: s,
					...o ? { profile: o } : {},
					...c ? { description: c } : {}
				});
			},
			function: (e, t) => {
				let { query: n, description: r } = k(t), i = Go.exec(n);
				i && e.functions.set(O(i.groups.name), r ?? "");
			},
			keyframes: (e, t) => {
				let { query: n, description: r } = k(t);
				e.animations.set(n, r ?? "");
			},
			layer: (e, t) => {
				let { query: n, description: r } = k(t);
				for (let t of n.split(",").map((e) => e.trim())) t && e.layers.set(t, r ?? "");
			},
			deprecated: (e, t) => {
				let { query: n, description: r } = k(` ${t}`, !1);
				e.deprecated = r ?? n, e.deprecatedReplacement = n || void 0;
			},
			annotation: (e, t, n, r, i) => {
				let { privateMarker: a, cleaned: o } = _a(t, i), { query: s, description: c } = k(o, !1);
				if (c === void 0) return;
				let l = Ko.exec(s);
				if (!l || l.groups.description !== "") return;
				let u = O(l.groups.name), d = c.trim(), f = Zo.test(u) ? Number(u) : u;
				typeof f == "number" ? e.annotations.set(f, d) : e.namedAnnotations.set(f, {
					text: d,
					...a ? { private: !0 } : {}
				}), a && e.privateAnnotationIds.add(f);
			},
			ref: (e, t, n, r, i) => {
				let { privateMarker: a, cleaned: o } = _a(t, i);
				ga(e, o, a) || ha(e, o, a);
			},
			readonly: (e) => {
				e.decorators.isReadonly = !0;
			},
			global: (e) => {
				e.global = !0;
			},
			preventExtensions: (e) => {
				e.decorators.preventExtensions = !0;
			},
			sealed: (e) => {
				e.decorators.sealed = !0;
			},
			frozen: (e) => {
				e.decorators.frozen = !0;
			},
			related: (e, t) => {
				let { query: n, description: r } = k(t, !1);
				e.related.push({
					name: n.replace(Vo, ""),
					description: r
				});
			},
			extends: (e, t) => {
				let n = k(t, !1).query;
				n && (e.extends = n);
			},
			memberOf: Qo,
			member: Qo
		};
	})))();
}
// packages/rules/dist/index.mjs
function ts(e) {
	return Object.hasOwn(ns, e);
}
var ns, rs, is;
function as() {
	return (as = t((() => {
		ns = {
			"missing-summary": {
				category: "doc-comments",
				severity: "off",
				applicability: "authoring"
			},
			"unknown-release-stage": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring"
			},
			"component-name-case": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "authoring"
			},
			"part-name-case": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "authoring"
			},
			"unknown-element": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "authoring",
				tags: ["element"]
			},
			"obsolete-element": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "authoring",
				tags: ["element"]
			},
			"invalid-property-syntax": {
				category: "properties-and-values",
				severity: "error",
				applicability: "authoring",
				tags: ["property"]
			},
			"deprecated-requires-canonical": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring"
			},
			"duplicate-record-id": {
				category: "structure-and-record-relationships",
				severity: "error",
				applicability: "authoring"
			},
			"duplicate-record-id-cross-kind": {
				category: "structure-and-record-relationships",
				severity: "warn",
				applicability: "authoring"
			},
			"structure-unknown-selector": {
				category: "structure-and-record-relationships",
				severity: "warn",
				applicability: "authoring",
				tags: ["structure"]
			},
			"unknown-annotation-ref": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring"
			},
			"readonly-redefinition": {
				category: "properties-and-values",
				severity: "warn",
				applicability: "authoring"
			},
			"sealed-reset-value": {
				category: "properties-and-values",
				severity: "warn",
				applicability: "authoring"
			},
			"conflicting-global-modifier": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "authoring"
			},
			"invalid-default-value": {
				category: "properties-and-values",
				severity: "warn",
				applicability: "authoring"
			},
			"invalid-property-value": {
				category: "properties-and-values",
				severity: "warn",
				applicability: "both"
			},
			"invalid-fallback-value": {
				category: "properties-and-values",
				severity: "warn",
				applicability: "both"
			},
			"cssdoc-directive": {
				category: "directives",
				severity: "warn",
				applicability: "authoring"
			},
			"malformed-tag-header": {
				category: "doc-comments",
				severity: "error",
				applicability: "authoring",
				tags: "*"
			},
			"missing-prose-divider": {
				category: "doc-comments",
				severity: "error",
				applicability: "authoring",
				tags: "*"
			},
			"duplicate-singleton-tag": {
				category: "doc-comments",
				severity: "error",
				applicability: "authoring",
				tags: "*"
			},
			"duplicate-singleton-metadata": {
				category: "doc-comments",
				severity: "error",
				applicability: "authoring",
				tags: "*"
			},
			"invalid-surface-subject": {
				category: "selectors-and-class-usage",
				severity: "error",
				applicability: "authoring",
				tags: [
					"modifier",
					"part",
					"csspart",
					"pseudo",
					"cssstate",
					"property",
					"element",
					"token",
					"function",
					"keyframes",
					"layer",
					"media",
					"container",
					"supports",
					"scope",
					"remarks",
					"affects"
				]
			},
			"inheritance-cycle": {
				category: "structure-and-record-relationships",
				severity: "error",
				applicability: "authoring",
				tags: ["extends"]
			},
			"conflicting-annotation-definition": {
				category: "structure-and-record-relationships",
				severity: "error",
				applicability: "authoring",
				tags: ["annotation"]
			},
			"unknown-block-tag": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring"
			},
			"disabled-block-tag": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: "*"
			},
			"unknown-remark-kind": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: ["remarks"]
			},
			"disabled-remark-kind": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: ["remarks"]
			},
			"invalid-inline-tag": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: "*"
			},
			"unknown-inline-tag": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: "*"
			},
			"empty-prose": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: "*"
			},
			"unattached-prose": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring"
			},
			"surface-not-found": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "authoring",
				tags: [
					"modifier",
					"part",
					"csspart",
					"pseudo",
					"cssstate",
					"function",
					"keyframes",
					"layer",
					"media",
					"container",
					"supports",
					"scope",
					"remarks",
					"token",
					"affects"
				]
			},
			"ambiguous-surface": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "authoring",
				tags: [
					"modifier",
					"part",
					"wrapper",
					"csspart",
					"pseudo",
					"cssstate",
					"function",
					"keyframes",
					"layer",
					"media",
					"container",
					"supports",
					"scope",
					"remarks",
					"affects"
				]
			},
			"undocumented-surface": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: [
					"modifier",
					"part",
					"csspart",
					"pseudo",
					"cssstate",
					"property",
					"function",
					"keyframes",
					"layer"
				]
			},
			"conflicting-token-description": {
				category: "properties-and-values",
				severity: "warn",
				applicability: "authoring",
				tags: ["token"]
			},
			"property-descriptor-conflict": {
				category: "properties-and-values",
				severity: "warn",
				applicability: "authoring",
				tags: ["property"]
			},
			"reference-not-found": {
				category: "structure-and-record-relationships",
				severity: "warn",
				applicability: "authoring",
				tags: [
					"memberOf",
					"member",
					"affects",
					"structure",
					"extends"
				]
			},
			"ambiguous-reference": {
				category: "structure-and-record-relationships",
				severity: "warn",
				applicability: "authoring",
				tags: [
					"memberOf",
					"member",
					"affects",
					"structure",
					"extends",
					"media",
					"container",
					"supports",
					"scope",
					"csspart",
					"pseudo",
					"cssstate",
					"function",
					"keyframes",
					"layer"
				]
			},
			"relationship-conflict": {
				category: "structure-and-record-relationships",
				severity: "warn",
				applicability: "authoring",
				tags: ["member", "modifier"]
			},
			"restriction-mismatch": {
				category: "structure-and-record-relationships",
				severity: "warn",
				applicability: "authoring",
				tags: ["member"]
			},
			"modifier-guidance-mismatch": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "authoring",
				tags: ["remarks"]
			},
			"public-ref-to-private-annotation": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: ["ref"]
			},
			"unsafe-prose-link": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: "*"
			},
			"since-format": {
				category: "doc-comments",
				severity: "warn",
				applicability: "authoring",
				tags: ["since"]
			},
			"tag-order": {
				category: "doc-comments",
				severity: "off",
				applicability: "authoring",
				tags: "*"
			},
			"missing-membership-reciprocity": {
				category: "structure-and-record-relationships",
				severity: "off",
				applicability: "authoring",
				tags: ["member", "memberOf"]
			},
			"record-deprecation-requires-replacement": {
				category: "doc-comments",
				severity: "off",
				applicability: "authoring",
				tags: ["deprecated"]
			},
			"markdown-unclosed-fence": {
				category: "doc-comments",
				severity: "off",
				applicability: "authoring",
				tags: "*"
			},
			"markdown-in-plain-prose": {
				category: "doc-comments",
				severity: "off",
				applicability: "authoring",
				tags: "*"
			},
			"restricted-member-outside-structure": {
				category: "structure-and-record-relationships",
				severity: "warn",
				applicability: "authoring",
				tags: ["member", "memberOf"]
			},
			"unknown-modifier": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "usage"
			},
			"deprecated-modifier": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "usage"
			},
			"disallowed-element": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "usage"
			},
			"unknown-state": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "usage"
			},
			"unknown-part": {
				category: "selectors-and-class-usage",
				severity: "warn",
				applicability: "usage"
			},
			"unknown-custom-property": {
				category: "properties-and-values",
				severity: "off",
				applicability: "authoring"
			}
		}, rs = /* @__PURE__ */ Object.keys(ns).filter((e) => ts(e) && ns[e].applicability !== "usage"), is = /* @__PURE__ */ Object.fromEntries(Object.entries(ns).map(([e, t]) => [e, t.severity]));
	})))();
}
// packages/core/dist/lite-797a9720.mjs
function os(e) {
	return !!(e.private || e.prose?.private);
}
function ss(e, t, n = !1) {
	let r = new Set(t?.labels);
	return e.examples.flatMap((e, i) => {
		if (!n && os(e)) return [];
		if (!t) return [i];
		let { labels: a } = e;
		return (a?.length ? a.some((e) => r.has(e)) : t.includeUnlabeled ?? !0) ? [i] : [];
	});
}
function cs(e) {
	if (!e.examples.some(os) && !e.prose?.some((e) => e.private)) return e;
	let t = e.examples.filter((e) => !os(e)), n = e.prose?.filter((e) => !e.private), { prose: r, ...i } = e;
	return {
		...i,
		examples: t,
		...n?.length ? { prose: n } : {}
	};
}
function ls(e) {
	let t = us(cs(e)), n = /* @__PURE__ */ new Set([...e.privateFields ?? [], ...e.prose?.flatMap((e) => e.private && e.field ? [e.field] : []) ?? []]);
	if (t.todos.length === 0 && n.size === 0 && !t.annotations.some((e) => e.private) && !t.refs.some((e) => typeof e == "object" && e.private) && ![t.tokenProse, t.related].some((e) => e.some((e) => e.private))) return t;
	let { privateFields: r, ...i } = t, a = {
		...i,
		inheritedFields: fs(t, n),
		todos: [],
		annotations: t.annotations.filter((e) => !e.private),
		refs: t.refs.map((e) => typeof e == "object" && e.private ? {
			ref: e.ref,
			...e.attachment ? { attachment: e.attachment } : {}
		} : e),
		tokenProse: t.tokenProse.filter((e) => !e.private),
		related: t.related.filter((e) => !e.private)
	};
	for (let e of n) delete a[e];
	return n.has("deprecated") && delete a.deprecatedReplacement, a;
}
function M(e) {
	if (!e.inheritedDescription?.private) return e;
	let t = { ...e };
	return delete t.description, delete t.inheritedDescription, t;
}
function us(e) {
	if (![
		...e.modifiers,
		...e.parts,
		...e.parts.flatMap((e) => e.modifiers ?? []),
		...e.shadowParts,
		...e.shadowParts.flatMap((e) => e.modifiers ?? []),
		...e.pseudoElements,
		...e.states,
		...e.slots,
		...e.cssPropertiesConsumed,
		...e.cssPropertiesDeclared,
		...e.functions,
		...e.animations,
		...e.layers,
		...e.conditions,
		...e.scopes
	].some((e) => e.inheritedDescription?.private)) return e;
	let t = (e) => ({
		...M(e),
		...e.modifiers ? { modifiers: e.modifiers.map(M) } : {}
	});
	return {
		...e,
		modifiers: e.modifiers.map(M),
		parts: e.parts.map(t),
		shadowParts: e.shadowParts.map(t),
		pseudoElements: e.pseudoElements.map(M),
		states: e.states.map(M),
		slots: e.slots.map(M),
		cssPropertiesConsumed: e.cssPropertiesConsumed.map(M),
		cssPropertiesDeclared: e.cssPropertiesDeclared.map(M),
		functions: e.functions.map(M),
		animations: e.animations.map(M),
		layers: e.layers.map(M),
		conditions: e.conditions.map(M),
		scopes: e.scopes.map(M)
	};
}
function ds(e, t) {
	let n = (e) => {
		if (!e.inheritedDescription || t(e.inheritedDescription)) return e;
		let n = { ...e };
		return delete n.inheritedDescription, n;
	}, r = (e) => ({
		...n(e),
		...e.modifiers ? { modifiers: e.modifiers.map(n) } : {}
	}), i = e.prose?.map((e) => {
		if (!e.inheritedFrom || t(e.inheritedFrom)) return e;
		let n = { ...e };
		return delete n.inheritedFrom, n;
	});
	return {
		...e,
		...i ? { prose: i } : {},
		modifiers: e.modifiers.map(n),
		parts: e.parts.map(r),
		shadowParts: e.shadowParts.map(r),
		pseudoElements: e.pseudoElements.map(n),
		states: e.states.map(n),
		slots: e.slots.map(n),
		cssPropertiesConsumed: e.cssPropertiesConsumed.map(n),
		cssPropertiesDeclared: e.cssPropertiesDeclared.map(n),
		functions: e.functions.map(n),
		animations: e.animations.map(n),
		layers: e.layers.map(n),
		conditions: e.conditions.map(n),
		scopes: e.scopes.map(n)
	};
}
function fs(e, t) {
	let n = Object.fromEntries(Object.entries(e.inheritedFields ?? {}).filter(([e]) => !t.has(e)));
	return Object.keys(n).length > 0 ? n : void 0;
}
function ps(e) {
	return e.startsWith("﻿") ? ` ${e.slice(1)}` : e;
}
function ms(e) {
	let t, n = !1;
	return s(e, (r, i, a) => {
		if (r === 13 || r === 25) return;
		if (r !== 5 || t !== void 0) {
			n = !0;
			return;
		}
		let s = e.slice(i, a), c = s[0], l = 0;
		for (let e = s.length - 2; e > 0 && s[e] === "\\"; e--) l++;
		s.length < 2 || s.at(-1) !== c || l % 2 != 0 ? n = !0 : t = o(s);
	}), n ? void 0 : t;
}
function hs(e) {
	let t = e.trim().toLowerCase();
	if (!t) return;
	if (t === "*" || t === "any") return { kind: "any" };
	let n = Object.hasOwn(St, t) ? St[t] : void 0;
	if (n !== void 0) return {
		kind: "group",
		alias: t,
		members: n
	};
	let r = Ps.exec(t);
	return r?.groups.name ? {
		kind: "tag",
		name: r.groups.name
	} : void 0;
}
function gs(e) {
	return e.selector === void 0 ? e.kind === "custom" ? `:state(${e.name})` : e.kind === "pseudo-class" ? `:${e.name}` : e.kind === "attribute" ? `[${e.name}]` : `.${e.name}` : e.selector;
}
function _s(e) {
	return e ? oi(e) ? "-.->|0..1|" : `-->|${ai(e)}|` : "-->";
}
function vs(e, t) {
	let n = Vs(e.selector).filter((e) => e !== t.self).map((e) => t.resolveComponent?.(e)).filter((e) => !!e);
	if (n.length !== 0) return {
		klass: "cssdoc-component",
		label: n.map((e) => e.name).join(" | "),
		href: n.length === 1 ? n[0].href : void 0
	};
}
function ys(e, t) {
	let n = e.cardinality ? ` (${ai(e.cardinality)})` : "", r = e.colocated ? ` + ${t.resolveComponent?.(Us(e.colocated))?.name ?? e.colocated}` : "";
	return {
		klass: "cssdoc-root",
		label: `${e.selector}${r}${n}`
	};
}
function bs(e) {
	let t = Rs.exec(e.selector);
	if (!t) return;
	let { name: n } = t.groups;
	return {
		klass: "cssdoc-slot",
		label: n ? `‹content: ${n}›` : "‹content›"
	};
}
function xs(e, t) {
	let n = Hs(e.selector);
	if (!n || n.kind && n.kind !== "component") return;
	let r = t.resolveComponent?.(n.name), i = r?.name ?? n.name;
	return {
		klass: "cssdoc-component",
		label: n.profile ? `${i}:${n.profile}` : i,
		href: r?.href
	};
}
function Ss(e, t) {
	if (e.colocated) {
		let n = t.resolveComponent?.(Us(e.colocated));
		return {
			klass: "cssdoc-component",
			label: `${e.selector} + ${n?.name ?? e.colocated}`,
			href: n?.href
		};
	}
}
function Cs(e, t) {
	return xs(e, t) ?? Ss(e, t) ?? vs(e, t) ?? {
		klass: "cssdoc-part",
		label: e.selector
	};
}
function ws(e, t, n) {
	let r = bs(e);
	if (r) return r;
	let i = t ? ys(e, n) : Cs(e, n);
	return e.name ? {
		...i,
		label: `${e.name} (${i.label})`
	} : i;
}
function Ts(e, t = {}) {
	return e.length === 0 ? "" : Es(Ns([{ roots: e }], t), t);
}
function Es({ nodes: e, edges: t, links: n }, r) {
	return [
		`flowchart ${r.direction ?? "TD"}`,
		...e,
		...t,
		...n,
		...Bs.map((e) => `  ${e}`)
	].join("\n");
}
function Ds(e, t) {
	return `${t === "node" ? "n" : "sg"}${e.counter++}`;
}
function Os(e, t, n, r) {
	let i = Ds(n, "subgraph");
	n.nodes.push(`  subgraph ${i} ["@scope ${Ws(t)}"]`);
	for (let t of e.children) js(t, !1, n, r);
	return n.nodes.push("  end"), i;
}
function ks(e, t, n) {
	let r = Ds(t, "subgraph");
	t.nodes.push(`  subgraph ${r}`);
	for (let [r, i] of e.entries()) {
		let e = Ds(t, "subgraph");
		t.nodes.push(`  subgraph ${e} ["${Ws(i.name ?? `Variant ${r + 1}`)}"]`);
		for (let e of i.nodes) js(e, !0, t, n);
		t.nodes.push("  end");
	}
	return t.nodes.push("  end"), r;
}
function As(e, t, n, r) {
	let i = Ds(n, "node"), { klass: a, label: o, href: s } = ws(e, t, r), c = e.description ? `${o} — ${e.description}` : o;
	n.nodes.push(`  ${zs[a](i, Ws(c))}:::${a}`), s && n.links.push(`  click ${i} "${s}"`);
	for (let t of e.children) {
		let e = js(t, !1, n, r);
		n.edges.push(`  ${i} ${_s(t.cardinality)} ${e}`);
	}
	return i;
}
function js(e, t, n, r) {
	return e.scope === void 0 ? e.variants === void 0 ? As(e, t, n, r) : ks(e.variants, n, r) : Os(e, e.scope, n, r);
}
function Ms(e, t, n) {
	if (e.label === void 0) {
		for (let r of e.roots) js(r, !0, t, n);
		return;
	}
	let r = Ds(t, "subgraph");
	t.nodes.push(`  subgraph ${r} ["${Ws(e.label)}"]`);
	for (let r of e.roots) js(r, !0, t, n);
	t.nodes.push("  end");
}
function Ns(e, t) {
	let n = {
		nodes: [],
		edges: [],
		links: [],
		counter: 0
	};
	for (let r of e) Ms(r, n, t);
	return {
		nodes: n.nodes,
		edges: n.edges,
		links: n.links
	};
}
var Ps, Fs, Is, Ls, Rs, zs, Bs, Vs, Hs, Us, Ws;
function Gs() {
	return (Gs = t((() => {
		es(), u(), p(), mt(), wt(), as(), Ps = /^<?\s*(?<name>[a-z][a-z0-9-]*)\s*>?$/u, Fs = ke, Is = Ae, Ls = Me, Rs = je, zs = {
			"cssdoc-root": (e, t) => `${e}["${t}"]`,
			"cssdoc-part": (e, t) => `${e}("${t}")`,
			"cssdoc-slot": (e, t) => `${e}[/"${t}"/]`,
			"cssdoc-component": (e, t) => `${e}(["${t}"])`
		}, Bs = [
			"classDef cssdoc-root fill:#eef2ff,stroke:#6366f1,color:#1e1b4b;",
			"classDef cssdoc-part fill:#f8fafc,stroke:#94a3b8,color:#0f172a;",
			"classDef cssdoc-slot fill:#f0fdf4,stroke:#4ade80,color:#14532d;",
			"classDef cssdoc-component fill:#fff7ed,stroke:#fb923c,color:#7c2d12;"
		], Vs = (e) => {
			let t = new RegExp(rt, "gu");
			return [...e.matchAll(t)].map((e) => e[1]);
		}, Hs = (e) => {
			if (!e.startsWith("@")) return;
			let t = e.slice(1).trim();
			if (!t) return;
			let n = Fs.exec(t);
			if (n?.groups.kind && n.groups.identifier) return {
				kind: n.groups.kind === "name" ? "component" : n.groups.kind,
				name: n.groups.identifier,
				profile: n.groups.profile,
				private: !!n.groups.restricted
			};
			let r = Is.exec(t);
			if (r?.groups.identifier && !Ls.test(r.groups.identifier)) return {
				name: r.groups.identifier,
				profile: r.groups.profile,
				private: !!r.groups.restricted
			};
		}, Us = (e) => e.startsWith(".") || e.startsWith("#") ? e.slice(1) : e, Ws = (e) => e.replaceAll(/"/gu, "&quot;");
	})))();
}
// packages/core/dist/full-grammar-863d77d1.mjs
function Ks(e, t = new j()) {
	let n = [], r = (e) => {
		if (e.type === "code" || e.type === "inlineCode") {
			let t = e.position?.start.offset, r = e.position?.end.offset;
			if (t === void 0 || r === void 0) throw Error("Markdown code has no offsets");
			n.push({
				start: t,
				end: r,
				block: e.type === "code"
			});
		} else for (let t of e.children ?? []) r(t);
	};
	r(re(e));
	let i = ir(e, t).filter((e) => e.closed);
	return n.filter((e) => e.block || !i.some((t) => t.start < e.start && t.end >= e.end && !n.some((e) => e.start <= t.start && e.end > t.start))).map(({ start: e, end: t }) => ({
		start: e,
		end: t
	}));
}
function qs(e, t = new j()) {
	let n = Xs(e, fr(e, Ks(e, t), t)), r = /* @__PURE__ */ new Set([
		"emphasis",
		"strong",
		"link",
		"image",
		"heading",
		"list",
		"blockquote",
		"thematicBreak"
	]), i = [], a = (e, t) => {
		let n = [...r].find((t) => t === e.type);
		if (n) {
			let r = e.position?.start.offset, a = e.position?.end.offset;
			if (r === void 0 || a === void 0) throw Error("Markdown node has no offsets");
			i.push({
				start: r,
				end: a,
				kind: n,
				depth: t
			});
		}
		for (let n of e.children ?? []) a(n, t + 1);
	};
	return a(re(n), 0), i;
}
function Js(e, t, n = new j()) {
	let r = t === "markdown" ? Ks(e, n) : Yn(e), i = [];
	for (let t = 0; t < e.length; t++) {
		if (e[t] !== "\\") continue;
		let n = t;
		for (; e[t] === "\\";) t++;
		(t - n) % 2 == 1 && e[t] === "{" && e[t + 1] === "@" && !r.some((e) => n >= e.start && n < e.end) && i.push({
			start: n,
			end: t
		});
	}
	return i;
}
function Ys(e, t, n) {
	let r = 0, i = "";
	for (let a of Js(e, t, n)) i += e.slice(r, a.start), i += (t === "markdown" ? "&#92;" : "\\").repeat(a.end - a.start - 1), t === "markdown" && (i += "&#123;"), r = a.end + +(t === "markdown");
	return i + e.slice(r);
}
function Xs(e, t) {
	let n = e.split("");
	for (let r of t) if (r.closed) for (let t = r.start; t < r.end; t++) e[t] !== "\r" && e[t] !== "\n" && (n[t] = "x");
	return n.join("");
}
function Zs(e) {
	if (typeof e != "object" || !e || !("type" in e) || typeof e.type != "string") throw Error("Invalid Markdown AST node");
}
function Qs(e, t) {
	return (e.type === "linkReference" || e.type === "imageReference") && typeof e.identifier == "string" && t.has(e.identifier);
}
function $s(e, t, n) {
	if (t !== "auto") return t;
	let r = /* @__PURE__ */ new Set([
		"emphasis",
		"strong",
		"link",
		"image",
		"inlineCode",
		"code",
		"heading",
		"list",
		"blockquote",
		"thematicBreak",
		"break"
	]), i = Ks(e, n), a = re(Xs(e, fr(e, i, n))), o = /* @__PURE__ */ new Set(), s = (e) => {
		if (typeof e == "object" && e && ("type" in e && e.type === "definition" && "identifier" in e && typeof e.identifier == "string" && o.add(e.identifier), "children" in e && Array.isArray(e.children))) for (let t of e.children) s(t);
	};
	s(a);
	let c = !1, l = 0, u = (e) => {
		if (Zs(e), Qs(e, o) && (c = !0), r.has(e.type) && (c = !0), e.type === "paragraph" && l++, "children" in e) {
			if (!Array.isArray(e.children)) throw TypeError("Invalid Markdown AST children");
			for (let t of e.children) u(t);
		}
	};
	return u(a), c || l > 1 ? "markdown" : "plain";
}
function ec(e, t) {
	return e.map((e) => ({
		...e,
		mode: $s(e.text, t.proseModeFor(e.tag, e.remarkKind), t)
	}));
}
function tc(e, t = new j()) {
	let n = Wn(e, t);
	return {
		blocks: n,
		prose: ec(Pi(e, n, t), t)
	};
}
function nc(e, t = new j(), n) {
	let r = na(e, t, n);
	return {
		...r,
		prose: ec(r.prose, t)
	};
}
function rc(e, t, n, r) {
	let i = ra(e, t, n, r);
	return {
		...i,
		prose: ec(i.prose, n)
	};
}
function ic() {
	return (ic = t((() => {
		mt(), ne(), es();
	})))();
}
// __vite-browser-external
var ac = /* @__PURE__ */ n(((e, t) => {
	t.exports = {};
}));
// packages/core/dist/query-normalization-ceb9f33c.mjs
function oc(e, t, n) {
	if (t.length > 2048) return n();
	if (e.has(t)) return e.get(t);
	let r = n();
	if (e.size >= 512) {
		let t = e.keys().next().value;
		t !== void 0 && e.delete(t);
	}
	return e.set(t, r), r;
}
function sc(e) {
	return e && [
		".",
		"[",
		"#",
		":"
	].some((t) => e.startsWith(t)) ? e : void 0;
}
function cc(e, t, n) {
	return [...e].filter((e) => {
		let r = N(e.selector ?? n(e.name), "modifier");
		return r.status === "valid" && r.key === t;
	});
}
function lc(e, t) {
	let n = [], i = !0, a = !1;
	return r(e, (r, o, s) => {
		r !== 25 && r !== 13 && (i && r === 1 ? (n.push(h(e.slice(o, s))), i = !1) : !i && t && r === 9 && e[o] === "." ? i = !0 : a = !0);
	}), !a && !i ? n : void 0;
}
function uc(e, t) {
	if (t) {
		if (e.type !== "AtrulePrelude" || e.children.size !== 1) return !1;
		let t = e.children.first;
		return t?.type === "LayerList" && t.children.size === 1;
	}
	return e.type === "Value" && e.children.size === 1 && e.children.first?.type === "Identifier";
}
function dc(e, t, n) {
	if (n) {
		let t = !1;
		if (r(e, (e) => {
			e !== 25 && e !== 13 && (t = !0);
		}), !t) return [];
	}
	try {
		return uc(c(e, {
			context: t ? "atrulePrelude" : "value",
			...t ? { atrule: "layer" } : {},
			onParseError(e) {
				throw e;
			}
		}), t) ? lc(e, t) : void 0;
	} catch (e) {
		if (e instanceof SyntaxError) return;
		throw e;
	}
}
function fc(e, t, n) {
	let r = oc(gl, `${Number(t)}${Number(n)}\0${e}`, () => dc(e, t, n));
	return r === void 0 ? void 0 : [...r];
}
function pc(e) {
	if (!e) return {
		status: "valid",
		selectors: null
	};
	if (e.type !== "SelectorList") return { status: "unsupported" };
	let t = [];
	for (let n of e.children) {
		if (n.type !== "Selector") return { status: "unsupported" };
		let e = N(d(n), "wrapper");
		if (e.status !== "valid") return e;
		t.push(e.key);
	}
	return {
		status: "valid",
		selectors: t
	};
}
function mc(e) {
	try {
		let t = c(e, {
			context: "atrulePrelude",
			atrule: "scope",
			onParseError(e) {
				throw e;
			}
		});
		if (t.type !== "AtrulePrelude" || t.children.size !== 1) return { status: "invalid" };
		let n = t.children.first;
		if (n?.type !== "Scope") return { status: "unsupported" };
		let r = [];
		for (let e of [n.root, n.limit]) {
			let t = pc(e);
			if (t.status !== "valid") return { status: t.status };
			r.push(t.selectors);
		}
		return {
			status: "valid",
			key: JSON.stringify(r)
		};
	} catch (e) {
		if (e instanceof SyntaxError) return { status: "invalid" };
		throw e;
	}
}
function hc(e) {
	return { ...oc(_l, e, () => mc(e)) };
}
function gc(e, t) {
	if (e.type !== "PseudoClassSelector" || F(h(e.name)) !== "state") return;
	let n = e.children?.first;
	if (e.children?.size !== 1 || n?.type !== "Raw") {
		t.invalid = !0;
		return;
	}
	let r = fc(n.value, !1, !1);
	r ? (n.value = i(r[0]), t.normalizedRaw.add(n)) : t.invalid = !0;
}
function _c(e, t) {
	switch (gc(e, t), e.type) {
		case "ClassSelector":
		case "IdSelector":
		case "PseudoClassSelector":
		case "PseudoElementSelector":
			vc(e);
			return;
		case "Identifier":
			yc(e, t);
			return;
		case "TypeSelector":
			(e.name.includes("\\") || e.name.includes("|")) && (t.unsupported = !0);
			return;
		case "AttributeSelector":
			bc(e);
			return;
		case "Raw": t.normalizedRaw.has(e) || (t.unsupported = !0);
	}
}
function vc(e) {
	let t = h(e.name);
	e.name = i(e.type === "PseudoClassSelector" || e.type === "PseudoElementSelector" ? F(t) : t);
}
function yc(e, t) {
	e.name.includes("|") ? t.unsupported = !0 : e.name = i(h(e.name));
}
function bc(e) {
	e.value?.type === "Identifier" && (e.value = {
		type: "String",
		value: h(e.value.name)
	}), e.flags &&= F(e.flags), e.flags === "i" && e.value?.type === "String" && (e.value.value = F(e.value.value));
}
function xc(e) {
	return e?.type === "PseudoClassSelector" && F(h(e.name)) === "is" ? !1 : e?.type === "ClassSelector" || e?.type === "AttributeSelector" || e?.type === "IdSelector" || e?.type === "PseudoClassSelector";
}
function Sc(e) {
	return e?.type === "ClassSelector" || e?.type === "AttributeSelector" || e?.type === "PseudoClassSelector";
}
function Cc(e, t) {
	let { first: n } = e.children;
	return t === "modifier" ? e.children.size === 1 && xc(n) : t === "pseudo-element" ? e.children.size === 1 && n?.type === "PseudoElementSelector" && !n.children : t !== "state" || e.children.size === 1 && Sc(n);
}
function wc(e) {
	let t = {
		invalid: !1,
		unsupported: !1,
		normalizedRaw: /* @__PURE__ */ new Set()
	};
	return f(e, (e) => _c(e, t)), t.invalid ? { status: "invalid" } : t.unsupported ? { status: "unsupported" } : {
		status: "valid",
		key: d(e)
	};
}
function Tc(e, t) {
	try {
		let n = c(e, {
			context: "selector",
			onParseError(e) {
				throw e;
			}
		});
		return n.type !== "Selector" || n.children.size === 0 || !Cc(n, t) ? { status: "invalid" } : wc(n);
	} catch (e) {
		if (e instanceof SyntaxError) return { status: "invalid" };
		throw e;
	}
}
function N(e, t) {
	let n = `${t}\0${e}`;
	return { ...oc(yl, n, () => Tc(e, t)) };
}
function Ec(e) {
	let t, n = /* @__PURE__ */ new Map();
	return (r, i) => {
		let a = N(r, i);
		if (a.status !== "valid") return "unavailable";
		let o = c(a.key, { context: "selector" });
		if (o.type !== "Selector") return "unavailable";
		let s = o.children.size, l = `${i}:${s}`, u = n.get(l);
		return u || (t ??= Dc(e), u = kc(t.selectors, i, s, t.unavailable), n.set(l, u)), u.keys.has(a.key) ? "found" : u.unavailable ? "unavailable" : "missing";
	};
}
function Dc(e) {
	let t = [], n = !1;
	for (let r of e) try {
		let e = c(r, {
			context: "selectorList",
			onParseError(e) {
				throw e;
			}
		});
		f(e, (e) => {
			if (e.type === "PseudoClassSelector" && e.name.toLowerCase() === "not") return f.skip;
			e.type === "Selector" && t.push(e);
		});
	} catch (e) {
		if (!(e instanceof SyntaxError)) throw e;
		n = !0;
	}
	return {
		selectors: t,
		unavailable: n
	};
}
function Oc(e, t, n, r) {
	return N(e.slice(t, t + r).map((e) => d(e)).join(""), n);
}
function kc(e, t, n, r) {
	let i = /* @__PURE__ */ new Set(), a = r;
	for (let r of e) {
		let e = r.children.toArray();
		for (let r = 0; r + n <= e.length; r++) {
			let o = Oc(e, r, t, n);
			o.status === "valid" && i.add(o.key), o.status === "unsupported" && (a = !0);
		}
	}
	return {
		keys: i,
		unavailable: a
	};
}
function Ac(e, t, n, r) {
	let i = e.children.toArray(), a = !1;
	for (let e = 0; e + r <= i.length; e++) {
		let o = Oc(i, e, n, r);
		if (o.status === "valid" && o.key === t) return "found";
		o.status === "unsupported" && (a = !0);
	}
	return a ? "unavailable" : "missing";
}
function jc(e, t, n, r) {
	let i = c(e, {
		context: "selectorList",
		onParseError(e) {
			throw e;
		}
	}), a = { result: "missing" };
	return f(i, (e) => {
		if (e.type === "PseudoClassSelector" && e.name.toLowerCase() === "not") return f.skip;
		if (a.result === "found" || e.type !== "Selector") return;
		let i = Ac(e, t, n, r);
		(i === "found" || i === "unavailable" && a.result === "missing") && (a.result = i);
	}), a.result;
}
function Mc(e, t, n, r) {
	try {
		return jc(e, t, n, r);
	} catch (e) {
		if (e instanceof SyntaxError) return "unavailable";
		throw e;
	}
}
function P(e, t, n) {
	let r = N(e, n);
	if (r.status !== "valid") return "unavailable";
	let i = c(r.key, { context: "selector" });
	if (i.type !== "Selector") return "unavailable";
	let a = "missing";
	for (let e of t) {
		let t = Mc(e, r.key, n, i.children.size);
		if (t === "found") return t;
		t === "unavailable" && (a = t);
	}
	return a;
}
function Nc(e) {
	let t = e.startsWith("-"), n = e.startsWith("-") || e.startsWith("+") ? e.slice(1) : e, r = n.toLowerCase().indexOf("e"), i = r === -1 ? n : n.slice(0, r), a = r === -1 ? "0" : n.slice(r + 1);
	if (a.length > 1e3) return;
	let o = i.indexOf("."), s = o === -1 ? 0 : i.length - o - 1, c = o === -1 ? i : i.slice(0, o) + i.slice(o + 1), l = Pc(c);
	if (l === c.length) return "0";
	let u = Fc(c), d = BigInt(a) - BigInt(s) + BigInt(c.length - u);
	return `${t ? "-" : ""}${c.slice(l, u)}e${d}`;
}
function Pc(e) {
	let t = 0;
	for (; t < e.length && e[t] === "0";) t++;
	return t;
}
function Fc(e) {
	let t = e.length;
	for (; e[t - 1] === "0";) t--;
	return t;
}
function Ic(e) {
	return e.includes(".") || e.toLowerCase().includes("e") ? "number" : "integer";
}
function Lc(e) {
	let t = e.children.toArray(), n = (e) => {
		let n = t[e];
		return n?.type === "Identifier" ? F(h(n.name)) : void 0;
	};
	return n(0) === "not" ? t.length === 2 && n(1) === void 0 : t.length === 0 || t.length % 2 == 0 ? !1 : Rc(t, n) && zc(t, n);
}
function Rc(e, t) {
	for (let n = 0; n < e.length; n += 2) if (t(n) !== void 0) return !1;
	return !0;
}
function zc(e, t) {
	let n;
	for (let r = 1; r < e.length; r += 2) {
		let e = t(r);
		if (e !== "and" && e !== "or" || n !== void 0 && n !== e) return !1;
		n = e;
	}
	return !0;
}
function Bc(e, t) {
	for (let n of e.children) n.type === "Condition" && t.add(n);
	return Lc(e) ? "valid" : t.has(e) && e.children.first?.type === "Identifier" ? "unsupported" : "invalid";
}
function Vc(e) {
	let t = 0, n = !1;
	return r(e, (e) => {
		e === 21 || e === 2 ? (t++, t > 1 && (n = !0)) : e === 22 && t--;
	}), n;
}
function Hc(e) {
	let t = !1, n = !1;
	return r(e, (e) => {
		e !== 25 && e !== 13 && ((e === 2 || t && e === 1) && (n = !0), t = e === 21);
	}), n;
}
function Uc(e) {
	if (F(h(e.feature)) !== "selector" || e.value.type !== "Selector") return !1;
	let t = N(d(e.value), "wrapper");
	if (t.status !== "valid") return !1;
	let n = c(t.key, { context: "selector" });
	return n.type === "Selector" && (e.feature = "selector", e.value = n, !0);
}
function Wc(e, t) {
	ll(e, t);
	for (let n of e.children) n.type === "Identifier" && t.operators.add(n);
}
function Gc(e, t) {
	return Hc(d(e)) ? t.unsupported = !0 : t.invalid = !0, f.skip;
}
function Kc(e, t) {
	let n = h(e.property);
	n.startsWith("--") && (t.unsupported = !0), e.property = i(F(n));
}
function qc(e, t) {
	e.name = i(h(e.name)), t.operators.has(e) ? e.name = i(F(h(e.name))) : t.valueIdentifiers.push(e);
}
function Jc(e, t) {
	return Uc(e) || (t.unsupported = !0), f.skip;
}
function Yc(e, t) {
	switch (e.type) {
		case "Condition":
			Wc(e, t);
			break;
		case "FeatureFunction": return Jc(e, t);
		case "GeneralEnclosed": return Gc(e, t);
		case "Declaration":
			Kc(e, t);
			break;
		case "Identifier":
			qc(e, t);
			break;
		case "String":
			t.valueStrings.push(e);
			break;
		case "Dimension":
		case "Number":
		case "Percentage":
			Xc(e, t, (e) => i(F(h(e))));
			break;
		case "AtrulePrelude":
		case "SupportsDeclaration":
		case "Value":
		case "Operator": break;
		default: t.unsupported = !0;
	}
}
function Xc(e, t, n) {
	e.type === "Dimension" && (e.unit = n(e.unit)), e.type === "Number" && t.numberTypes.push(Ic(e.value));
	let r = Nc(e.value);
	r === void 0 ? t.unsupported = !0 : e.value = r;
}
function Zc(e) {
	try {
		let t = c(e, {
			context: "atrulePrelude",
			atrule: "supports"
		});
		return t.type !== "AtrulePrelude" || t.children.size !== 1 ? { status: "invalid" } : t.children.first?.type === "Condition" ? {
			status: "valid",
			ast: t
		} : { status: "unsupported" };
	} catch (t) {
		if (t instanceof SyntaxError) return { status: Vc(e) || Hc(e) ? "unsupported" : "invalid" };
		throw t;
	}
}
function Qc(e, t) {
	if (f(e, (e) => Yc(e, t)), t.invalid) return { status: "invalid" };
	if (t.unsupported) return { status: "unsupported" };
	let n = JSON.stringify([d(e), t.numberTypes]);
	for (let e of t.valueIdentifiers) e.name = i(F(h(e.name)));
	for (let e of t.valueStrings) e.value = F(e.value);
	return {
		status: "valid",
		key: n,
		caseFoldedKey: d(e)
	};
}
function $c(e) {
	let t = Zc(e);
	if (t.status !== "valid") return t;
	let n = {
		invalid: !1,
		unsupported: !1,
		valueIdentifiers: [],
		valueStrings: [],
		numberTypes: [],
		operators: /* @__PURE__ */ new Set(),
		nestedConditions: /* @__PURE__ */ new Set()
	};
	return Qc(t.ast, n);
}
function el(e) {
	return { ...oc(bl, e, () => $c(e)) };
}
function tl(e) {
	if (e.children.size !== 1) return { status: "invalid" };
	let t = e.children.first;
	return t?.type === "MediaQueryList" && t.children.size > 0 ? { status: "valid" } : { status: "invalid" };
}
function nl(e) {
	return xl.has(e);
}
function rl(e) {
	let t = e.children.toArray(), n;
	if (t.length === 2 && t[0].type === "Identifier") {
		if (n = t[0], nl(F(h(t[0].name)))) return { status: "invalid" };
	} else if (t.length !== 1) return { status: "invalid" };
	return t.at(-1)?.type === "Condition" ? {
		status: "valid",
		containerName: n
	} : { status: "unsupported" };
}
function il(e, t) {
	return t === "media" ? tl(e) : rl(e);
}
function al(e, t) {
	let n = h(e);
	return n.startsWith("--") && (t.unsupported = !0), i(F(n));
}
function ol(e, t) {
	if (t.kind !== "container" || F(h(e.feature)) !== "style" || e.value.type !== "Declaration") {
		t.unsupported = !0;
		return;
	}
	e.feature = "style";
	let n = h(e.value.property);
	e.value.property = i(n.startsWith("--") ? n : F(n)), t.opaque = !0;
}
function sl(e, t) {
	e.mediaType && e.condition?.type === "Condition" && e.condition.children.some((e) => e.type === "Identifier" && F(h(e.name)) === "or") && (t.invalid = !0), e.mediaType &&= al(e.mediaType, t), e.modifier &&= F(e.modifier);
}
function cl(e, t) {
	e.name = e === t.containerName ? i(h(e.name)) : al(e.name, t);
}
function ll(e, t) {
	let n = Bc(e, t.nestedConditions);
	n === "invalid" ? t.invalid = !0 : n === "unsupported" && (t.unsupported = !0);
}
function ul(e, t) {
	switch (e.type) {
		case "GeneralEnclosed": return Gc(e, t);
		case "FeatureFunction": return ol(e, t), f.skip;
		case "MediaQuery":
			sl(e, t);
			break;
		case "Feature":
			e.name = al(e.name, t);
			break;
		case "Identifier":
			cl(e, t);
			break;
		case "Dimension":
		case "Number":
			Xc(e, t, (e) => al(e, t));
			break;
		case "Condition":
			ll(e, t);
			break;
		case "AtrulePrelude":
		case "MediaQueryList":
		case "FeatureRange":
		case "Ratio": break;
		default: t.unsupported = !0;
	}
}
function dl(e, t) {
	try {
		let n = c(e, {
			context: "atrulePrelude",
			atrule: t
		});
		if (n.type !== "AtrulePrelude") return { status: "invalid" };
		let r = il(n, t);
		return r.status === "valid" ? {
			status: "valid",
			ast: n,
			containerName: r.containerName
		} : { status: r.status };
	} catch (t) {
		if (t instanceof SyntaxError) return { status: Vc(e) || Hc(e) ? "unsupported" : "invalid" };
		throw t;
	}
}
function fl(e, t, n) {
	let r = {
		kind: t,
		containerName: n,
		unsupported: !1,
		invalid: !1,
		opaque: !1,
		numberTypes: [],
		nestedConditions: /* @__PURE__ */ new Set()
	};
	if (f(e, (e) => ul(e, r)), r.invalid) return { status: "invalid" };
	if (r.unsupported) return { status: "unsupported" };
	let i = d(e);
	return {
		status: "valid",
		key: JSON.stringify([i, r.numberTypes]),
		numericKey: i,
		opaque: r.opaque
	};
}
function pl(e, t) {
	let n = dl(e, t);
	return n.status === "valid" ? fl(n.ast, t, n.containerName) : n;
}
function ml(e, t) {
	return { ...oc(Sl, `${t}\0${e}`, () => pl(e, t)) };
}
function hl(e, t, n) {
	return "caseFoldedKey" in e && "caseFoldedKey" in t ? e.caseFoldedKey === t.caseFoldedKey : "numericKey" in e && "numericKey" in t ? e.numericKey === t.numericKey || n === "container" && (e.opaque || t.opaque) : !1;
}
var gl, _l, vl, F, yl, bl, xl, Sl;
function Cl() {
	return (Cl = t((() => {
		m(), gl = /* @__PURE__ */ new Map(), _l = /* @__PURE__ */ new Map(), vl = /[A-Z]/gu, F = (e) => e.replaceAll(vl, (e) => e.toLowerCase()), yl = /* @__PURE__ */ new Map(), bl = /* @__PURE__ */ new Map(), xl = /* @__PURE__ */ new Set([
			"none",
			"and",
			"or",
			"not",
			"default",
			"initial",
			"inherit",
			"unset",
			"revert",
			"revert-layer"
		]), Sl = /* @__PURE__ */ new Map();
	})))();
}
// packages/core/dist/index.mjs
function wl(e, t) {
	return e.some((e) => {
		if (e.type === "rule") return !0;
		if (e.type === "decl") return t;
		if (e.type !== "atrule" || !e.nodes) return !1;
		let n = e.name.toLowerCase();
		return n !== "keyframes" && !n.endsWith("-keyframes") && wl(e.nodes, t);
	});
}
function Tl(e) {
	let t = e.trim().replace(Qd, "").replace($d, "").trim();
	return ef.exec(t)?.groups.name;
}
function El(e, t) {
	return e !== void 0 && (e === t || t.startsWith(`${e}.`));
}
function Dl(e) {
	try {
		let t = c(e, {
			context: "selector",
			onParseError(e) {
				throw e;
			}
		});
		if (t.type !== "Selector") return !1;
		let n = t.children.toArray(), r = n[0];
		return r?.type !== "NestingSelector" && (r?.type !== "PseudoClassSelector" || r.name !== "scope" || r.children) ? !1 : n.every((e) => e.type !== "Combinator" && e.type !== "Raw");
	} catch (e) {
		if (e instanceof SyntaxError) return !1;
		throw e;
	}
}
function Ol(e, t, n, r = [], i = !1, a) {
	try {
		let o = c(e, { context: "selector" }), s = c(a ?? (i ? t : `.${t}`), { context: "selector" });
		if (o.type !== "Selector" || s.type !== "Selector") return;
		let l = o.children.toArray(), u = l.findLastIndex((e) => e.type === "Combinator"), f = l.slice(u + 1), p = s.children.toArray(), m = p.findLastIndex((e) => e.type === "Combinator");
		return m !== -1 && !kl(l.slice(0, u + 1), p.slice(0, m + 1), t, n) ? void 0 : jl(f, p.slice(m + 1), t, n, r) ? f.filter((e) => Nl(e)).map((e) => d(e)).join("") : void 0;
	} catch (e) {
		if (e instanceof SyntaxError) return;
		throw e;
	}
}
function kl(e, t, n, r) {
	let i = Al(e), a = Al(t);
	return i.length === a.length && a.every((e, t) => jl(i[t].map((e) => r === n && (e.type === "NestingSelector" || e.type === "PseudoClassSelector" && e.name === "scope" && !e.children) ? {
		type: "ClassSelector",
		name: n
	} : e), e, n, void 0, []));
}
function Al(e) {
	let t = [], n = [];
	for (let r of e) r.type === "Combinator" ? (t.push(n, [r]), n = []) : n.push(r);
	return t.push(n), t;
}
function jl(e, t, n, r, i) {
	return e.some((e) => Ml(e, t, n, r, i)) || t.filter((e) => e.type !== "TypeSelector" || e.name !== "*").every((n) => e.some((e) => {
		if (n.type === "ClassSelector" && e.type === "ClassSelector") {
			let r = h(e.name);
			return r === h(n.name) || t.length === 1 && i.includes(r);
		}
		return n.type === "TypeSelector" && e.type === "TypeSelector" ? h(e.name) === h(n.name) : d(n) === d(e);
	}));
}
function Ml(e, t, n, r, i) {
	if (e.type === "NestingSelector") return r === n;
	if (e.type !== "PseudoClassSelector") return !1;
	if (e.name === "scope") return !e.children && r === n;
	if (!["is", "where"].includes(e.name)) return !1;
	let a = e.children?.first;
	if (a?.type !== "SelectorList") return !1;
	let o = a.children.toArray();
	return o.length > 0 && o.every((e) => {
		let a = Pl(e);
		return a ? jl(a, t, n, r, i) : !1;
	});
}
function Nl(e) {
	if (e.type !== "PseudoClassSelector" || !e.children) return !0;
	if (e.name === "has") return !1;
	let t = e.children.first;
	return t?.type !== "SelectorList" || t.children.toArray().every((e) => Pl(e)?.every((e) => Nl(e)) ?? !1);
}
function Pl(e) {
	if (e.type !== "Selector") return;
	let t = e.children.toArray();
	return t.every((e) => e.type !== "Combinator" && e.type !== "Raw") ? t : void 0;
}
function Fl(e) {
	return e.replaceAll(/&/gu, "").replaceAll(/:scope\b/gu, "");
}
function Il(e) {
	return tf.has(e.tag) ? e.tag !== "token" || Ll(e.header) !== "" : !1;
}
function Ll(e) {
	let t = e.search(He);
	if (t < 0) return "";
	let n = e.slice(t).trim();
	return Ir(n, ur(n)).trim();
}
function Rl(e) {
	let t = Ll(e.header);
	switch (e.tag) {
		case "modifier":
		case "part":
		case "cssstate": return N(t, e.tag === "cssstate" ? "state" : e.tag);
		case "scope": return hc(t);
		case "supports": return el(t);
		case "media":
		case "container": return ml(t, e.tag);
		default: return zl(t, e.tag === "layer", e.tag === "slot");
	}
}
function zl(e, t = !1, n = !1) {
	let r = fc(e, t, n);
	return r ? {
		status: "valid",
		key: JSON.stringify(r)
	} : { status: "invalid" };
}
function Bl(e, t, n, r, i) {
	let a = e.map((e) => r(e)), o = t.map((e) => r(e)), s = a[n];
	if (s.status !== "valid") return;
	let c = t.flatMap((e, t) => {
		let n = o[t];
		return n.status === "valid" && n.key === s.key ? [e] : [];
	});
	if (!([...a, ...o].some((e) => e.status !== "valid" || e.key !== s.key && hl(e, s, i)) || a.filter((e) => e.status === "valid" && e.key === s.key).length !== 1 || c.length !== 1)) return c[0];
}
function Vl(e, t, n, r, i) {
	let a = !1, o = (e.prose ?? []).filter((e) => e.tag === t && e.text.trim() === n.trim());
	for (let e of o) {
		let t = Rl(e), n = Hl(t, r);
		n && i.add(e), e.private && (n || t.status !== "valid") && (a = !0);
	}
	return a;
}
function Hl(e, t) {
	return e.status === "valid" && t.status === "valid" && t.key === e.key;
}
function Ul(e, t, n, r, i, a, o, s, c) {
	return e.map((l, u) => {
		if (l.description?.trim()) return l;
		let d = Bl(e, t, u, n, c);
		if (!d?.description?.trim()) return l;
		let f = d.inheritedDescription, p = Vl(r, a, d.description, n(d), o), m = f?.private || p || r.visibility === "internal" && f === void 0;
		return {
			...l,
			description: d.description,
			inheritedDescription: {
				...s(r, f, i),
				...m ? { private: !0 } : {}
			}
		};
	});
}
function Wl(e, t, n, r) {
	let i = /* @__PURE__ */ new Set(), a = (e, a, o, s, c) => Ul(e, a, o, t, n, s, i, r, c);
	return Gl(e, t, a), Kl(e, t, a), ql(e, t, a), i;
}
function Gl(e, t, n) {
	e.modifiers = n(e.modifiers, t.modifiers, (e) => N(e.selector ?? `.${e.name}`, "modifier"), "modifier"), e.parts = n(e.parts, t.parts, (e) => N(e.selector ?? `.${e.name}`, "part"), "part"), e.parts = e.parts.map((e, r, i) => {
		if (!e.modifiers) return e;
		let a = Bl(i, t.parts, r, nf);
		return a?.modifiers ? {
			...e,
			modifiers: n(e.modifiers, a.modifiers, (e) => N(e.selector ?? `.${e.name}`, "modifier"), "modifier")
		} : e;
	}), e.states = n(e.states, t.states, (e) => N(gs(e), "state"), "cssstate");
}
function Kl(e, t, n) {
	e.shadowParts = n(e.shadowParts, t.shadowParts, (e) => zl(e.name), "csspart"), e.pseudoElements = n(e.pseudoElements, t.pseudoElements, (e) => zl(e.name), "pseudo"), e.slots = n(e.slots, t.slots, (e) => zl(e.name, !1, !0), "slot"), e.cssPropertiesConsumed = n(e.cssPropertiesConsumed, t.cssPropertiesConsumed, (e) => zl(e.name), "token"), e.cssPropertiesDeclared = n(e.cssPropertiesDeclared, t.cssPropertiesDeclared, (e) => zl(e.name), "property"), e.functions = n(e.functions, t.functions, (e) => zl(e.name), "function"), e.animations = n(e.animations, t.animations, (e) => zl(e.name), "keyframes"), e.layers = n(e.layers, t.layers, (e) => zl(e.name, !0), "layer");
}
function ql(e, t, n) {
	e.scopes = n(e.scopes, t.scopes, (e) => hc(e.prelude), "scope"), e.conditions = e.conditions.map((r) => {
		let i = e.conditions.filter((e) => e.type === r.type), a = t.conditions.filter((e) => e.type === r.type), o = (e) => {
			let t = e.containerName ? `${e.containerName} ${e.query}` : e.query;
			return e.type === "supports" ? el(t) : ml(t, e.type);
		}, s = i.indexOf(r);
		return n(i, a, o, r.type, r.type)[s];
	});
}
function Jl(e, t, n) {
	if (n !== void 0 && t?.providerId !== void 0) throw Error(`Cannot rebase inherited provider provenance from "${t.providerId}" through "${n}".`);
	return {
		...t ?? {
			name: e.name,
			...e.source?.file ? { file: e.source.file } : {}
		},
		...n === void 0 ? {} : { providerId: n }
	};
}
function Yl(e, t, n) {
	return n === "local-only" ? [...e] : n === "local-if-present" ? e.length > 0 ? [...e] : [...t] : n === "prepend" ? [...e, ...t] : n === "append" ? [...t, ...e] : e.length > 0 ? [...e] : [...t];
}
function Xl(e, t) {
	return e.privateFields?.includes(t) || e.visibility === "internal" && !e.inheritedFields?.[t];
}
function Zl(e, t, n) {
	Xl(t, n) && (e.privateFields = [...e.privateFields ?? [], n]);
}
function Ql(e, t, n, r, i) {
	if (e[n] !== void 0 || r.inheritancePolicy(n, !1) === "local-only" || (e[n] = t[n], e[n] === void 0)) return;
	let a = Jl(t, void 0, i), o = Jl(t, t.inheritedFields?.[n], i);
	e.inheritedFields = {
		...e.inheritedFields,
		[n]: o
	}, Zl(e, t, n), e.inheritedFrom = a;
}
function $l(e, t, n) {
	return {
		...e,
		inheritedFrom: Jl(t, e.inheritedFrom, n),
		...t.visibility === "internal" && !e.inheritedFrom ? { private: !0 } : {}
	};
}
function eu(e, t, n, r) {
	let i = t.examples.map((e) => ({
		...$l(e, t, r),
		...e.prose ? { prose: {
			...e.prose,
			inheritedFrom: Jl(t, e.prose.inheritedFrom, r),
			...t.visibility === "internal" && !e.inheritedFrom ? { private: !0 } : {}
		} } : {}
	}));
	e.examples = Yl(e.examples, i, n.inheritancePolicy("examples", !0));
}
function tu(e) {
	return e.tag === "remarks" && e.remarkKind !== void 0;
}
function nu(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		if (!tu(n)) continue;
		let e = n.remarkKind, r = t.get(e) ?? [];
		r.push(n), t.set(e, r);
	}
	return t;
}
function ru(e, t, n) {
	let r = nu(e), i = nu(t), a = Yl(e.filter((e) => !tu(e)), t.filter((e) => !tu(e)), n.inheritancePolicy("prose", !0)), o = new Set(a), s = /* @__PURE__ */ new Set(), c = [], l = Yl(e, t, n.inheritancePolicy("prose", !0));
	for (let a of [
		...l,
		...e,
		...t
	]) {
		if (!tu(a)) {
			o.delete(a) && c.push(a);
			continue;
		}
		let e = a.remarkKind;
		s.has(e) || (s.add(e), c.push(...Yl(r.get(e) ?? [], i.get(e) ?? [], n.inheritancePolicy("prose", !0, e))));
	}
	return c;
}
function iu(e, t, n) {
	return tu(e) || !e.field || t[e.field] === void 0 && n.inheritancePolicy(e.field, !1) !== "local-only";
}
function au(e, t, n, r) {
	if (t.remarks === void 0 && n.some((e) => e.field === "remarks") && !r.some((e) => e.field === "remarks") && (delete e.remarks, e.inheritedFields)) {
		let { remarks: t, ...n } = e.inheritedFields;
		e.inheritedFields = Object.keys(n).length > 0 ? n : void 0;
	}
}
function ou(e, t, n, r, i, a) {
	if (!t.prose && !n.prose) return;
	let o = t.prose ?? [], s = (n.prose ?? []).filter((e) => (!Il(e) || a.has(e)) && iu(e, t, r)).map((e) => {
		let r = { ...e };
		return n.visibility === "internal" && !e.inheritedFrom && (r.private = !0), r.field === "remarks" && t.remarks !== void 0 && delete r.field, r.inheritedFrom = Jl(n, r.inheritedFrom, i), r;
	}), c = ru(o, s, r);
	au(e, t, s, c), su(c, s, e), e.prose = c;
}
function su(e, t, n) {
	for (let r of t) (Il(r) && !e.includes(r) || cu(r, n) && !e.includes(r)) && e.push(r);
}
function cu(e, t) {
	return !!(e.private && e.field && e.remarkKind === void 0 && t[e.field] !== void 0);
}
function lu(e, t, n, r) {
	let i = { ...e };
	for (let e of [
		"summary",
		"remarks",
		"deprecated",
		"structureDescription"
	]) Ql(i, t, e, n, r);
	return e.deprecated === void 0 && i.deprecated !== void 0 && (i.deprecatedReplacement = t.deprecatedReplacement), i.tokenProse = Yl(i.tokenProse, t.tokenProse.map((e) => $l(e, t, r)), n.inheritancePolicy("tokenProse", !0)), eu(i, t, n, r), i.related = Yl(i.related, t.related.map((e) => $l(e, t, r)), n.inheritancePolicy("related", !0)), ou(i, e, t, n, r, Wl(i, t, r, Jl)), i;
}
function uu(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let t of e) {
		let e = n.get(t.name) ?? [];
		e.push(t), n.set(t.name, e);
	}
	let r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Set(), a = (e) => {
		let o = r.get(e);
		if (o) return o;
		if (i.has(e)) return {
			...e,
			inheritance: { status: "cycle" }
		};
		if (!e.extends?.trim()) return r.set(e, e), e;
		i.add(e);
		let s = du(e, n, a);
		i.delete(e);
		let c = s.status === "resolved" ? {
			...lu(e, s.entry, t),
			inheritance: { status: "resolved" }
		} : {
			...e,
			inheritance: { status: s.status }
		};
		return r.set(e, c), c;
	};
	return e.map((e) => a(e));
}
function du(e, t, n) {
	let r = e.extends?.trim();
	if (!r) return { status: "unavailable" };
	let i = A(r);
	if (!i.ok || i.reference.member || i.reference.scope.kind !== "workspace") return { status: "unavailable" };
	let { reference: a } = i, o = (t.get(a.name) ?? []).filter((e) => !a.kind || e.kind === a.kind);
	if (o.length === 0) return { status: "missing" };
	if (o.length > 1) return { status: "ambiguous" };
	let s = n(o[0]), c = s.inheritance?.status;
	return c && c !== "resolved" ? { status: c } : {
		status: "resolved",
		entry: s
	};
}
function I(e) {
	if (e === void 0) throw Error("A required regex capture did not participate");
	return e;
}
function fu(e) {
	let t = /@ref\s+(?<number>\d+)\.?\s*(?<description>[^\n]*)/gu, n = [], r = /* @__PURE__ */ new Map();
	for (let i = t.exec(e); i; i = t.exec(e)) {
		let e = Number(I(i.groups.number));
		n.push(e);
		let t = I(i.groups.description).trim();
		t && r.set(e, t);
	}
	return {
		refs: n,
		annotations: r
	};
}
function pu(e, t) {
	e.conditionOccurrences.push(t), e.conditions.some((e) => e.type === t.type && e.query === t.query && e.containerName === t.containerName) || e.conditions.push(t);
}
function mu(e, t) {
	let n = /(?<name>--[\w-]+)/gu, r = e.params.trim(), i = rf.exec(r);
	if (!i) return;
	let a = I(i.groups.name), o = af.exec(r), s = [];
	if (o) {
		let e = I(o.groups.parameters);
		for (let t = n.exec(e); t; t = n.exec(e)) s.push(I(t.groups.name));
	}
	let c = of.exec(r)?.groups.result?.trim();
	if (!c) {
		let t = e.nodes?.find((e) => e.type === "decl" && e.prop === "result");
		t && "value" in t && (c = t.value.trim());
	}
	t.functions.set(a, {
		name: a,
		parameters: s,
		result: c
	});
}
function hu(e) {
	let t = e.source?.start, n = e.source?.end ?? t;
	return t && n ? {
		start: {
			line: t.line,
			column: t.column
		},
		end: {
			line: n.line,
			column: n.column
		}
	} : void 0;
}
function gu(e, t, n, r) {
	let { text: i } = e, a = fu(ta(i));
	for (let [e, n] of a.annotations) t.annotations.set(e, n);
	for (let e of a.refs) t.refs.push(e);
	let o = sf.exec(i);
	if (o) r.target = I(o.groups.reference), r.canonical = n.matcher.normalizeMember(r.target), r.targetSpan = hu(e);
	else if (cf.test(i)) {
		let e = ta(i).replace(lf, "").trim();
		e && t.todos.push(e);
	} else if (!uf.test(i) && n.inlineMode !== "ignore") {
		let e = ta(i).replaceAll(mf, " ").trim();
		e && (r.description = e);
	}
}
function _u(e, t) {
	let n = /var\(\s*(?<name>--[A-Za-z][\w\-]*)/gu;
	for (let r = n.exec(e); r; r = n.exec(e)) t.consumed.add(I(r.groups.name));
}
function vu(e) {
	return e === void 0 ? void 0 : ms(e) ?? hf(e);
}
function yu(e, t) {
	let n = bu(e);
	t.declared.set(n.name, n);
}
function bu(e) {
	let t = e.params.trim(), n = qr(t), r = n?.prefixed && n.authoredName === t ? n.canonicalName : t, { inherits: i, initialValue: a, syntax: o } = xu(e);
	return {
		name: r,
		syntax: vu(o),
		...o === void 0 ? {} : { syntaxSource: "css" },
		inherits: i === void 0 ? void 0 : df.test(i.trim()),
		...i === void 0 ? {} : { inheritsSource: "css" },
		initialValue: a === void 0 ? void 0 : a.trim(),
		...a === void 0 ? {} : { initialValueSource: "css" }
	};
}
function xu(e) {
	let t = (t) => {
		let n = e.nodes?.find((e) => e.type === "decl" && e.prop === t);
		return n && "value" in n ? n.value : void 0;
	};
	return {
		syntax: t("syntax"),
		inherits: t("inherits"),
		initialValue: t("initial-value")
	};
}
function Su(e, t) {
	let n, r = e;
	if (e && !e.startsWith("(")) {
		let t = e.indexOf(" ");
		t > 0 && (n = e.slice(0, t), r = e.slice(t + 1).trim());
	}
	pu(t, {
		type: "container",
		query: r,
		containerName: n
	});
}
function Cu(e, t, n) {
	switch (e.name.toLowerCase() === "scope" && e.nodes && wl(e.nodes, n) && t.scopes.push({ prelude: e.params.trim() }), e.name) {
		case "property":
			yu(e, t);
			break;
		case "function":
			mu(e, t);
			break;
		case "keyframes": {
			let n = e.params.trim();
			n && t.animations.set(n, { name: n });
			break;
		}
		case "layer":
			for (let n of e.params.split(",")) {
				let e = n.trim();
				e && t.layers.set(e, { name: e });
			}
			break;
		case "container":
			Su(e.params.trim(), t);
			break;
		case "supports":
		case "media": pu(t, {
			type: e.name,
			query: e.params.trim()
		});
	}
}
function wu(e, t) {
	if (e.name !== "scope") return t;
	let n = t.ownScopeEligible && El(Tl(e.params), t.baseNoDot) ? t.baseNoDot : void 0, r = El(Tl(e.params), t.baseNoDot) ? t.baseNoDot : void 0;
	return {
		...t,
		inScope: !0,
		ampBase: n,
		surfaceAmpBase: r
	};
}
function Tu(e, t, n) {
	ku(e, t.states, n, (e) => ({
		name: e,
		kind: "custom"
	}));
}
function Eu(e, t, n) {
	for (let r of n.pseudoStatesIn(e)) t.states.has(r.name) || t.states.set(r.name, {
		name: r.name,
		kind: "pseudo-class"
	});
}
function Du(e, t, n) {
	for (let r = n.exec(e); r; r = n.exec(e)) {
		let e = I(r.groups.name), n = I(r.groups.value), i = `[${e}=${n}]`, a = `${e}=${hf(n)}`;
		t.states.has(a) || t.states.set(a, {
			name: a,
			kind: "attribute",
			selector: i
		});
	}
}
function Ou(e, t, n) {
	ku(e, t.shadowParts, n, (e) => ({ name: e }));
}
function ku(e, t, n, r) {
	for (let i of e.matchAll(n)) {
		let e = I(i.groups?.name);
		t.has(e) || t.set(e, r(e));
	}
}
function Au(e, t, n) {
	let r = new RegExp(it, "gu"), i = new RegExp(at, "gu"), a = new RegExp(ot, "gu");
	Tu(e, t, r), Eu(e, t, n), Du(e, t, i), Ou(e, t, a);
}
function ju(e, t, n, r) {
	for (let i of n.pseudoElementsIn(e)) t.pseudoElements.has(i.name) || t.pseudoElements.set(i.name, {
		name: i.name,
		description: r
	});
	let i = new RegExp(st, "gu");
	return e.replaceAll(i, "");
}
function Mu(e, t, n, r, i) {
	let a = [...r.matcher.modifiersIn(e, r.baseNoDot), ...r.globalUtility && !r.inStyleRule && !r.inScope ? r.matcher.standaloneModifiersIn(t) : []];
	for (let e of a) {
		let t = n.modifiers.get(e.name) ?? {
			name: e.name,
			prop: e.prop,
			value: e.value,
			...e.pattern ? { pattern: !0 } : {}
		};
		Nu(t, i), n.modifiers.set(e.name, t);
	}
	return new Set(a.map((e) => e.name));
}
function Nu(e, t) {
	t.canonical && (e.deprecated = {
		canonical: t.canonical,
		target: t.target,
		...t.targetSpan ? { targetSpan: t.targetSpan } : {},
		canonicalSource: "css"
	}), t.description && !e.description && (e.description = t.description);
}
function Pu(e, t, n, r) {
	for (let i of n.matcher.elementsIn(e, n.baseNoDot)) {
		let e = t.parts.get(i.name) ?? { name: i.name };
		r && !e.description && (e.description = r);
		for (let t of i.modifiers) e.modifiers ??= [], e.modifiers.some((e) => e.name === t.name) || e.modifiers.push({
			name: t.name,
			prop: t.prop,
			value: t.value
		});
		t.parts.set(i.name, e);
	}
}
function Fu(e) {
	let t = ff.exec(e);
	return t ? I(t.groups.selector) : e;
}
function Iu(e, t, n, r, i) {
	t.has(e) || e === r.baseNoDot || r.prefixNoDot && e.startsWith(r.prefixNoDot) || n.parts.has(e) || n.parts.set(e, {
		name: e,
		description: i
	});
}
function Lu(e, t, n, r, i) {
	let a = Fu(e), o = new RegExp(ct, "gu");
	for (let e = o.exec(a); e; e = o.exec(a)) Iu(I(e.groups.name), t, n, r, i);
}
function Ru(e, t) {
	return Ol(e, t.baseNoDot, t.surfaceAmpBase ?? t.ampBase, t.matcher.convention.structure === "suffix" ? t.matcher.modifiersIn(e, t.baseNoDot).map(({ name: e }) => e) : [], t.typeRoot, t.rootSelector);
}
function zu(e, t, n, r) {
	let i = Ru(e, n);
	i && (t.rootSelectors.push(i), Au(i, t, n.matcher), ju(i, t, n.matcher, r.description));
	let a = e.replaceAll(new RegExp(st, "gu"), ""), o = Mu(n.ampBase === n.baseNoDot ? a : Fl(a), e, t, n, r);
	Pu(a, t, n, r.description);
	for (let e of n.matcher.statesIn((i ?? "").replaceAll(new RegExp(st, "gu"), "").replaceAll(pf, ""), n.baseNoDot)) t.states.has(e.name) || t.states.set(e.name, {
		name: e.name,
		kind: "class"
	});
	n.inScope && Lu(a, o, t, n, r.description);
}
function Bu(e, t, n, r) {
	t.selectors.push(e.selector);
	let { selectors: i } = e;
	for (let e of i) zu(e, t, n, r);
	for (let n of e.nodes ?? []) n.type === "decl" && _u(n.value, t);
	if (e.nodes !== void 0) {
		let r = i.every((e) => n.surfaceAmpBase === n.baseNoDot && Dl(e) || Ru(e, n) !== void 0) ? n.baseNoDot : void 0, a = n.ownScopeEligible ? r : void 0;
		Vu(e.nodes, t, {
			...n,
			ampBase: a,
			surfaceAmpBase: r,
			inStyleRule: !0
		});
	}
}
function Vu(e, t, n) {
	let r = {};
	for (let i of e) switch (i.type) {
		case "comment":
			gu(i, t, n, r);
			break;
		case "decl":
			_u(i.value, t);
			break;
		case "atrule":
			Cu(i, t, n.inStyleRule), i.nodes && Vu(i.nodes, t, wu(i, n));
			break;
		case "rule": Bu(i, t, n, r), r.canonical = void 0, r.target = void 0, r.targetSpan = void 0, r.description = void 0;
	}
}
function Hu(e, t, n) {
	return e === "ignore" ? t : t ? n ? e === "replace" ? n : e === "prepend" ? `${n}\n\n${t}` : `${t}\n\n${n}` : t : n;
}
function Uu(e) {
	return {
		description: e.description,
		deprecated: e.deprecatedFlag ? {} : void 0
	};
}
function Wu(e, t, n) {
	let r = N([
		".",
		"[",
		"#",
		":"
	].some((t) => e.startsWith(t)) ? e : n.selectorFor(e), "modifier");
	if (r.status !== "valid") return;
	let i = cc(t.modifiers.values(), r.key, (e) => n.selectorFor(e));
	return i.length === 1 ? i[0] : void 0;
}
function Gu(e, t, n) {
	for (let [r, i] of e.modifiers) {
		let a = Wu(e.modifierSelectors.get(r) ?? r, t, n);
		a && (Ku(a, i, t, n), qu(a, i, t, n));
	}
}
function Ku(e, t, n, r) {
	t.deprecatedTarget && t.deprecatedCanonical && (e.deprecated?.canonicalSource === "css" ? e.deprecated.authoredTarget = t.deprecatedTarget : Wu(t.deprecatedTarget, n, r) && (e.deprecated = {
		...e.deprecated,
		canonical: t.deprecatedCanonical,
		target: t.deprecatedTarget,
		canonicalSource: "authored"
	}));
}
function qu(e, t, n, r) {
	if (!t.aliasTarget || !t.aliasCanonical) return;
	let i = Wu(t.aliasTarget, n, r);
	i && i !== e && (e.alias = {
		canonical: t.aliasCanonical,
		target: t.aliasTarget,
		canonicalSource: "authored"
	});
}
function Ju(e, t, n, r, i, a) {
	let o = r.modifierSelectors.get(t), s = o ? i.normalizeMember(Vr(o).name) : e, { prop: c, value: l } = i.analyze(s);
	return {
		name: e,
		prop: c,
		value: l,
		...e.includes("*") ? { pattern: !0 } : {},
		...a,
		...o ? { selector: o } : {},
		...n.interaction ? { interaction: !0 } : {},
		...n.global ? { global: !0 } : {}
	};
}
function Yu(e, t, n, r, i) {
	e.description = Hu(r, n.description, e.description), n.deprecated && (e.deprecated = {
		...n.deprecated,
		...e.deprecated
	}), n.alias && (e.alias = {
		...e.alias,
		...n.alias
	}), t.interaction && (e.interaction = !0), t.global && (e.global = !0), i && !e.selector && (e.selector = i);
}
function Xu(e, t, n, r, i) {
	return !t && n ? !0 : r(e, i) === "found" ? !n || P(n, [e], i) === "found" : !1;
}
function Zu(e, t, n, r) {
	t !== n && (e.delete(t), r.name = n, e.set(n, r));
}
function Qu([e, t], n, r, i, a, o) {
	let s = i.normalizeMember(e), c = n.modifierSelectors.get(e), l = c ? i.normalizeMember(Vr(c).name) : s, u = r.modifiers.get(l);
	if (l !== s && r.modifiers.has(s) || !Xu(c ?? i.selectorFor(s), c, u ? u.selector ?? i.selectorFor(u.name) : void 0, o, "modifier")) return;
	let d = Uu(t);
	u ? (Yu(u, t, d, a, c), Zu(r.modifiers, l, s, u)) : r.modifiers.set(s, Ju(s, e, t, n, i, d));
}
function $u(e, t, n, r, i) {
	for (let a of e.modifiers) Qu(a, e, t, n, r, i);
}
function ed(e, t, n) {
	for (let r of e.affects) {
		let e = N(r.source, "modifier");
		if (e.status !== "valid") continue;
		let i = cc(t.modifiers.values(), e.key, (e) => n.selectorFor(e));
		if (i.length !== 1) continue;
		let a = i[0];
		for (let e of r.targets) A(e).ok && (a.affects ??= [], a.affects.push({
			target: e,
			description: r.description
		}));
	}
}
function td(e, t, n, r) {
	e.description = Hu(r, t || void 0, e.description), n && !e.selector && (e.selector = n);
}
function nd(e, t, n) {
	if (!t) return e;
	let r = Ti(t, n.parts);
	return r.length === 1 ? r[0] : n.parts.has(e) ? e : Di(t);
}
function rd(e, t) {
	return !e || !t || P(e.selector ?? `.${e.name}`, [t], "part") === "found" ? e : void 0;
}
function id(e, t, n, r, i, a) {
	let o = nd(e, n, r), s = rd(r.parts.get(o), n);
	o !== e && r.parts.has(e) || Xu(n ?? `.${e}`, n, s ? s.selector ?? `.${s.name}` : void 0, a, "part") && (s ? (td(s, t, n, i), Zu(r.parts, o, e, s)) : r.parts.set(e, {
		name: e,
		description: t,
		...n ? { selector: n } : {}
	}));
}
function ad(e, t, n, r) {
	for (let [i, a] of e.parts) id(i, a, e.partSelectors.get(i), t, n, r);
}
function od(e, t) {
	for (let [n, r] of e) {
		let e = t.get(n);
		e && (e.description = r || e.description);
	}
}
function sd(e, t, n) {
	for (let [r, i] of e.pseudoElements) {
		let e = t.pseudoElements.get(r);
		e && (e.description = Hu(n, i || void 0, e.description));
	}
}
function cd(e) {
	let t = at.exec(e);
	if (e.startsWith(":")) {
		let t = it.exec(e);
		return t?.[0] === e ? {
			name: I(t.groups?.name),
			kind: "custom"
		} : {
			name: e.slice(1),
			kind: "pseudo-class"
		};
	}
	if (e.startsWith(".")) return {
		name: e.slice(1),
		kind: "class"
	};
	if (t?.[0] !== e) return {
		name: e,
		kind: "custom"
	};
	let n = I(t.groups.name), r = I(t.groups.value);
	return {
		name: `${n}=${hf(r)}`,
		kind: "attribute",
		selector: `[${n}=${r}]`
	};
}
function ld(e, t) {
	let n = e.startsWith(":") || e.startsWith(".") || e.startsWith("[") ? e : `:state(${e})`;
	return P(n, t.selectors, "state") === "found" && P(n, t.rootSelectors, "state") !== "found";
}
function ud(e, t) {
	for (let [n, r] of e.cssStates) {
		let e = cd(n);
		if (ld(n, t)) continue;
		let i = t.states.get(e.name);
		i ? i.description = r || i.description : t.states.set(e.name, {
			...e,
			description: r || void 0
		});
	}
}
function dd(e, t, n) {
	let r = t?.[e] ?? n[e];
	if (r === void 0) return {};
	let i = `${e}Source`;
	return Object.assign({}, {
		[e]: r,
		[i]: t?.[e] === void 0 ? "authored" : t[i] ?? "css"
	});
}
function fd(e, t) {
	return {
		name: e.name,
		...dd("syntax", t, e),
		...dd("inherits", t, e),
		...dd("initialValue", t, e),
		description: e.description ?? t?.description
	};
}
function pd(e, t) {
	for (let n of e.cssProperties) {
		let e = t.declared.get(n.name);
		t.declared.set(n.name, fd(n, e));
	}
}
function md(e, t) {
	for (let n of e.conditions) for (let e of gd(n, t.conditionOccurrences)) e.description = n.description || e.description;
}
function hd(e) {
	let t = e.containerName ? `${e.containerName} ${e.query}` : e.query;
	return e.type === "supports" ? el(t) : ml(t, e.type);
}
function gd(e, t) {
	let n = hd(e);
	if (n.status !== "valid") return [];
	let r = [];
	for (let i of t) {
		if (i.type !== e.type) continue;
		let t = hd(i);
		if (t.status !== "valid") return [];
		if (t.key === n.key) r.push(i);
		else if (hl(t, n, e.type)) return [];
	}
	return r;
}
function _d(e, t) {
	for (let n of e.scopes) {
		let e = t.scopes;
		if (n.prelude) {
			let r = hc(n.prelude);
			if (r.status !== "valid") continue;
			e = t.scopes.filter((e) => {
				let t = hc(e.prelude);
				return t.status === "valid" && t.key === r.key;
			});
		}
		e.length === 1 && n.description?.trim() && (e[0].description = n.description);
	}
}
function vd(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let e of t.consumed) n.set(e, { name: e });
	for (let [t, r] of e.tokens) {
		let e = qr(t);
		if (!e?.prefixed || t.slice(e.authoredName.length).trim().length > 0) continue;
		let i = n.get(e.canonicalName);
		i && !i.description?.trim() && r.trim() && (i.description = r);
	}
	return n;
}
function yd(e, t) {
	let n = N(t, "wrapper");
	if (n.status === "valid") for (let [t, r] of e.wrappers) {
		let i = N(e.wrapperSelectors.get(t) ?? `.${t}`, "wrapper");
		if (i.status === "valid" && i.key === n.key) return {
			name: t,
			description: r
		};
	}
}
function bd(e, t) {
	for (let n of t) {
		let t = yd(e, n.selector);
		t?.description && (n.description = t.description), t && t.name !== kr(n.selector) && (n.name = t.name), bd(e, n.children);
		for (let t of n.variants ?? []) bd(e, t.nodes);
	}
}
function xd(e) {
	let { structure: t } = e;
	if (e.wrappers.size !== 0 && t?.length) {
		bd(e, t);
		for (let n of e.structureVariants ?? []) n.nodes !== t && bd(e, n.nodes);
	}
}
function Sd(e, t) {
	let n = /* @__PURE__ */ new WeakMap(), r = /* @__PURE__ */ new WeakSet();
	function i(e) {
		let a = !1;
		for (let o of e) if (o.type === "comment") {
			let e = t(o);
			e && (n.set(o, e), a = !0);
		} else o.type === "atrule" && o.nodes && i(o.nodes) && (r.add(o), a = !0);
		return a;
	}
	i(e.nodes);
	let a = [], o, s = /* @__PURE__ */ new WeakMap();
	function c(e, t) {
		if (!o) return;
		let n;
		for (let e of t) {
			let t = s.get(e);
			t || (t = e.clone({ nodes: [] }), s.set(e, t), n ? n.append(t) : o.nodes.push(t)), n = t;
		}
		n ? n.append(e.clone()) : o.nodes.push(e);
	}
	function l(e, t) {
		for (let i of e) {
			let e = i.type === "comment" ? n.get(i) : void 0;
			e && i.type === "comment" ? (o = {
				comment: i,
				name: e,
				nodes: []
			}, a.push(o), s = /* @__PURE__ */ new WeakMap()) : i.type === "atrule" && i.nodes && r.has(i) ? l(i.nodes, [...t, i]) : c(i, t);
		}
	}
	return l(e.nodes, []), a;
}
function Cd(e, t, n) {
	if (e.kind === "any") {
		t || (n.any = !0);
		return;
	}
	let r = t ? n.exclude : n.include;
	if (e.kind === "group") {
		(t ? n.excludedGroups : n.groups).add(e.alias);
		for (let t of e.members) r.add(t);
	} else r.add(e.name);
}
function wd(e, t) {
	let n = e.trim(), r = n.startsWith("!"), i = hs(r ? n.slice(1) : n);
	i && Cd(i, r, t);
}
function Td(e = []) {
	let t = {
		any: e.length === 0,
		include: /* @__PURE__ */ new Set(),
		exclude: /* @__PURE__ */ new Set(),
		groups: /* @__PURE__ */ new Set(),
		excludedGroups: /* @__PURE__ */ new Set()
	};
	for (let n of e) for (let e of n.split(",")) wd(e, t);
	let n = new Set(e.length === 0 ? [] : t.any ? Ct : t.include);
	for (let e of t.exclude) n.delete(e);
	return {
		any: t.any,
		allowed: yf(n),
		include: yf(t.include),
		exclude: yf(t.exclude),
		groups: yf(t.groups),
		excludedGroups: yf(t.excludedGroups)
	};
}
function Ed(e, t) {
	let n = {};
	for (let [t, r] of e) t && (n[t] = Td(r));
	return {
		default: Td(e.get("")),
		profiles: n,
		...t.length > 0 ? { declarations: t } : {}
	};
}
function Dd(e, t, n, r, i, a, o) {
	let s = Wd(e, t, n), c = Kd(s), l = s.replace(gf, ""), u = s.endsWith(e) ? s.slice(1, s.length - e.length) : "", d = !(t.selectorHasCombinator ?? (t.fullSelector !== void 0 && _f.test(t.fullSelector)));
	Vu(n, c, {
		matcher: r,
		baseNoDot: l,
		typeRoot: !s.startsWith("."),
		rootSelector: t.fullSelector,
		prefixNoDot: u,
		inScope: !1,
		inStyleRule: !1,
		inlineMode: i,
		ownScopeEligible: d,
		globalUtility: t.kind === "utility" && t.global === !0
	});
	let f = [...c.parts.keys()], p = Ec(c.selectors), m = Ad(t, c, r, p);
	$u(m, c, r, i, p), Gu(m, c, r), ed(m, c, r), ad(m, c, i, p), od(m.cssParts, c.shadowParts), sd(m, c, i), ud(m, c);
	for (let e of /* @__PURE__ */ new Set([...c.declared.keys(), ...m.cssProperties.map((e) => e.name)])) {
		let t = a.get(e);
		t && c.declared.set(e, t);
	}
	return pd(m, c), od(m.functions, c.functions), od(m.animations, c.animations), od(m.layers, c.layers), md(m, c), _d(m, c), {
		entry: Ud(e, m, c, o),
		partNames: f
	};
}
function Od(e, t) {
	if (e.kind !== "part") return e;
	if (Ei(e.selector)) return;
	let n = Ti(e.selector, t);
	if (!(n.length > 1)) return n.length === 1 && e.explicitName === void 0 ? {
		...e,
		name: n[0]
	} : e;
}
function kd(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let i of e) {
		let e = Od(i, t);
		if (!e) continue;
		let a = e.kind === "modifier" ? n.normalizeMember(e.name) : e.name, o = `${e.kind}:${a}`, s = r.get(o) ?? [];
		s.push(e), r.set(o, s);
	}
	return r;
}
function Ad(e, t, n, r) {
	let i = kd(e.surfaceDeclarations, t.parts, n), a = {
		...e,
		modifiers: new Map(e.modifiers),
		modifierSelectors: new Map(e.modifierSelectors),
		parts: /* @__PURE__ */ new Map(),
		partSelectors: /* @__PURE__ */ new Map(),
		wrappers: new Map(e.wrappers),
		wrapperSelectors: new Map(e.wrapperSelectors)
	};
	for (let e of i.values()) {
		if (e[0].kind === "part") for (let t of e) Rd(a, t);
		Id(e, a, t, n, r);
	}
	return a;
}
function jd(e, t) {
	return e.kind === "modifier" && ![
		".",
		"[",
		"#",
		":"
	].some((t) => e.selector.startsWith(t)) ? t.selectorFor(e.selector) : e.selector;
}
function Md(e, t, n, r) {
	return Ar([...n.structure ?? [], ...(n.structureVariants ?? []).flatMap((e) => e.nodes)]).some(({ name: n, selector: i }) => {
		if (n !== e.name || r(i, "wrapper") !== "found") return !1;
		let a = N(i, "wrapper");
		return a.status === "valid" && [...t].some((e) => e !== a.key);
	});
}
function Nd(e, t) {
	return [...t].some((t) => P(e, [t], "part") !== "found");
}
function Pd(e, t, n) {
	if (e.kind === "modifier") {
		let r = t.modifiers.get(n.normalizeMember(e.name));
		return r && (r.selector ?? n.selectorFor(r.name));
	}
	if (e.kind === "part") {
		let n = t.parts.get(e.name);
		return n && (n.selector ?? `.${n.name}`);
	}
}
function Fd(e, t, n, r, i, a) {
	if (e.kind === "wrapper") return Md(e, t, n, a);
	let o = Pd(e, r, i), s = o ? N(o, e.kind) : void 0;
	return e.kind === "part" && o ? Nd(o, t) : s?.status === "valid" && [...t].some((e) => e !== s.key);
}
function Id(e, t, n, r, i) {
	let a = e.filter((e) => i(jd(e, r), e.kind) === "found"), o = new Set(a.flatMap((e) => {
		let t = N(jd(e, r), e.kind);
		return t.status === "valid" ? [t.key] : [];
	}));
	if (o.size > 1 || Fd(e[0], o, t, n, r, i)) for (let n of e) Ld(t, n);
	else if (e.length > 1 && a.at(-1)) {
		for (let n of e) Ld(t, n);
		Rd(t, a.at(-1));
	}
}
function Ld(e, t) {
	if (t.kind === "modifier") e.modifiers.delete(t.name), e.modifierSelectors.delete(t.name);
	else {
		let n = t.kind === "part" ? e.parts : e.wrappers, r = t.kind === "part" ? e.partSelectors : e.wrapperSelectors;
		n.delete(t.name), r.delete(t.name);
	}
}
function Rd(e, t) {
	if (t.kind === "modifier") {
		e.modifiers.set(t.name, t.documentation), t.selector !== `.${t.name}` && [
			".",
			"[",
			"#",
			":"
		].some((e) => t.selector.startsWith(e)) && e.modifierSelectors.set(t.name, t.selector);
		return;
	}
	let n = t.kind === "part" ? e.parts : e.wrappers, r = t.kind === "part" ? e.partSelectors : e.wrapperSelectors;
	n.set(t.name, t.description), t.selector === `.${t.name}` ? r.delete(t.name) : r.set(t.name, t.selector);
}
function zd(e) {
	return {
		...e.extends ? { extends: e.extends } : {},
		summary: e.summary,
		remarks: e.remarks,
		releaseStage: e.releaseStage,
		visibility: e.visibility,
		since: e.since,
		group: e.group
	};
}
function Bd(e) {
	let t = /* @__PURE__ */ new Map(), n = [];
	for (let r of e.prose) r.exampleIndex === void 0 ? n.push(r) : t.has(r.exampleIndex) || t.set(r.exampleIndex, r);
	let r = new Set(e.privateExamples);
	return {
		examples: e.examples.map((n, i) => {
			let a = t.get(i), o = e.exampleLabels?.[i], s = r.has(i) || a?.private, c = a && (({ exampleIndex: e, ...t }) => t)(a);
			return {
				text: n,
				...o ? { labels: o } : {},
				...s ? { private: !0 } : {},
				...c ? { prose: c } : {}
			};
		}),
		...n.length > 0 ? { prose: n } : {},
		structure: e.structure,
		structureVariants: e.structureVariants,
		structureDescription: e.structureDescription,
		deprecated: e.deprecated,
		deprecatedReplacement: e.deprecatedReplacement,
		tokenProse: e.tokenProse.map((e) => ({ text: e }))
	};
}
function Vd(e, t) {
	let n = new Map(e.annotations);
	for (let [e, r] of t.annotations) n.has(e) || n.set(e, r);
	return [...[...n].map(([t, n]) => ({
		ref: t,
		text: n,
		...e.privateAnnotationIds?.has(t) ? { private: !0 } : {}
	})), ...[...e.namedAnnotations?.entries() ?? []].map(([t, n]) => ({
		ref: t,
		text: n.text,
		...n.private || e.privateAnnotationIds?.has(t) ? { private: !0 } : {}
	}))];
}
function Hd(e) {
	return [
		...e.decorators.isReadonly ? ["readonly"] : [],
		...e.decorators.preventExtensions ? ["preventExtensions"] : [],
		...e.decorators.sealed ? ["sealed"] : [],
		...e.decorators.frozen ? ["frozen"] : []
	];
}
function Ud(e, t, n, r) {
	let { className: i } = n, a = [...n.modifiers.values()].toSorted((e, t) => e.prop.localeCompare(t.prop) || (e.value ?? "").localeCompare(t.value ?? "")), o = vd(t, n);
	xd(t);
	let s = Ed(t.elements, t.elementDeclarations), c = t.memberEntries.map((e) => ({ ...e })), l = [...new Set(c.map((e) => e.name))];
	return {
		name: e,
		kind: t.kind ?? "component",
		className: i,
		...zd(t),
		modifiers: a,
		parts: [...n.parts.values()].toSorted(L).map((e) => e.modifiers ? {
			...e,
			modifiers: [...e.modifiers].toSorted(L)
		} : e),
		shadowParts: [...n.shadowParts.values()].toSorted(L),
		pseudoElements: [...n.pseudoElements.values()].toSorted(L),
		states: [...n.states.values()].toSorted(L),
		slots: [...t.slots].map(([e, t]) => ({
			name: e,
			description: t || void 0
		})).toSorted(L),
		todos: [...t.todos, ...n.todos],
		cssPropertiesConsumed: [...o.values()].toSorted(L),
		cssPropertiesDeclared: [...n.declared.values()].toSorted(L),
		functions: [...n.functions.values()].toSorted(L),
		animations: [...n.animations.values()].toSorted(L),
		layers: [...n.layers.values()].toSorted(L),
		conditions: n.conditions,
		scopes: n.scopes,
		...Bd(t),
		annotations: Vd(t, n),
		refs: [
			...t.refs,
			...n.refs,
			...t.namedRefs ?? []
		],
		decorators: Hd(t),
		related: t.related,
		...t.memberOf ? { memberOf: t.memberOf } : {},
		...t.memberOfDeclarations.length > 0 ? { memberOfDeclarations: t.memberOfDeclarations } : {},
		...t.memberOfInvalid ? { memberOfInvalid: !0 } : {},
		...l.length > 0 ? { members: l } : {},
		...c.length > 0 ? { memberDeclarations: c } : {},
		elements: s,
		global: t.global,
		...r ? { source: r } : {},
		...t.customBlocks.size > 0 ? { customBlocks: Object.fromEntries(t.customBlocks) } : {}
	};
}
function Wd(e, t, n) {
	let r = t.className ?? "";
	if (!r) {
		let t = Gd(n), i = RegExp.escape(e), a = RegExp(`(?:^|${Le.source})${i}$`, "u"), o = RegExp(`${i}$`, "u");
		r = t.find((e) => a.test(e.slice(1))) ?? t.filter((e) => o.test(e.slice(1))).toSorted((e, t) => e.length - t.length)[0] ?? t[0] ?? "";
	}
	return r ||= `.${e}`;
}
function Gd(e) {
	return e.flatMap((e) => {
		if (e.type === "rule") {
			let t = e.selector.trim();
			return vf.test(t) ? [t] : [];
		}
		return e.type === "atrule" && e.nodes ? Gd(e.nodes) : [];
	});
}
function Kd(e) {
	return {
		className: e,
		selectors: [],
		rootSelectors: [],
		modifiers: /* @__PURE__ */ new Map(),
		parts: /* @__PURE__ */ new Map(),
		shadowParts: /* @__PURE__ */ new Map(),
		pseudoElements: /* @__PURE__ */ new Map(),
		states: /* @__PURE__ */ new Map(),
		consumed: /* @__PURE__ */ new Set(),
		declared: /* @__PURE__ */ new Map(),
		functions: /* @__PURE__ */ new Map(),
		animations: /* @__PURE__ */ new Map(),
		layers: /* @__PURE__ */ new Map(),
		conditions: [],
		conditionOccurrences: [],
		scopes: [],
		todos: [],
		annotations: /* @__PURE__ */ new Map(),
		refs: []
	};
}
function qd(e, t) {
	let n = e.source?.start?.offset;
	return n === void 0 ? e.text.startsWith("*") : t.startsWith("/**", n);
}
function Jd(e, t, n, r, i) {
	if (!qd(e, t)) return;
	let a = i.isRecordBoundary?.(e.text);
	if (i.isRecordBoundary && !a) return;
	let o = e.toString(), s = Wn(o, n), c = i.isRecordBoundary ? a : ti(s, n);
	if (!c) return;
	let l = e.source?.start, u = i.fileName || l ? {
		file: i.fileName,
		line: l?.line,
		column: l?.column
	} : void 0;
	return {
		name: c,
		doc: rc(o, s, n, r),
		nodes: [],
		source: u
	};
}
function Yd(e, t, n, r) {
	let i = r.parse ?? ie, a = /* @__PURE__ */ new WeakMap();
	return Sd(t, (t) => {
		let o = Jd(t, e, n, i, r);
		return o && a.set(t, o), o?.name;
	}).map(({ comment: e, nodes: t }) => ({
		...a.get(e),
		nodes: t
	}));
}
function Xd(e, t = {}) {
	return Zd(e, t).entries;
}
function Zd(e, t = {}) {
	let n = t.configuration ?? new j(), r = new La($t(t.modifierConvention ?? n.modifierConvention)), i = (t.parse ?? ie)(ps(e)), a = /* @__PURE__ */ new Map();
	i.walkAtRules("property", (e) => {
		let t = bu(e);
		a.set(t.name, t);
	});
	let o = Yd(e, i, n, t).map((e) => Dd(e.name, e.doc, e.nodes, r, n.inlineComments, a, e.source)), s = o.map((e) => e.entry);
	return {
		entries: t.deferInheritance ? s : uu(s, n),
		partNames: o.map((e) => e.partNames)
	};
}
var Qd, $d, ef, tf, nf, rf, af, of, sf, cf, lf, uf, df, ff, pf, mf, hf, gf, _f, vf, yf, L;
function bf() {
	return (bf = t((() => {
		Gs(), ic(), es(), mt(), m(), wt(), ae(), Cl(), Qd = /^\(/u, $d = /\)$/u, ef = /^\.(?<name>[\w-]+)$/u, tf = /* @__PURE__ */ new Set([
			"modifier",
			"part",
			"csspart",
			"pseudo",
			"cssstate",
			"slot",
			"token",
			"property",
			"function",
			"keyframes",
			"layer",
			"media",
			"container",
			"supports",
			"scope"
		]), nf = (e) => N(e.selector ?? `.${e.name}`, "part"), rf = Ne, af = /^[^(]*\((?<parameters>[^)]*)\)/u, of = /\breturns\s(?<result>.+)$/iu, sf = /@deprecated.*?use\s+(?<reference>\.[\w-]+|\[[^\]]*\])/u, cf = /(?:^|\s)@todo\b/u, lf = /^@todo\b[:\s]*/u, uf = /^\s*cssdoc-/u, df = /^true$/iu, ff = Pe, pf = new RegExp(ut, "gu"), mf = new RegExp(He, "gu"), hf = (e) => e.trim().replaceAll(/^["']|["']$/gu, ""), gf = We, _f = /[\s>+~]/u, vf = /^\.[A-Za-z_][\w-]*$/u, yf = (e) => [...new Set([...e].map((e) => e.toLowerCase()))].toSorted((e, t) => e.localeCompare(t)), L = (e, t) => e.name.localeCompare(t.name);
	})))();
}
// packages/core/dist/prose.mjs
function xf(e) {
	return e.type === "image" || e.type === "imageReference";
}
function Sf(e) {
	return e.type === "linkReference" || e.type === "imageReference";
}
function Cf(e, t) {
	return Sf(e) ? e.identifier === void 0 ? void 0 : t.get(e.identifier) : e.type === "link" || e.type === "image" ? e.url : void 0;
}
function wf(e, t, n) {
	let r = e.children?.[0]?.position?.start.offset, i = e.children?.at(-1)?.position?.end.offset;
	return n || r === void 0 || i === void 0 ? Ca(e.alt ?? "") : Nf(t.slice(r, i));
}
function Tf(e, t, n, r, i) {
	let a = Cf(e, n), o = xf(e);
	if (!(a === void 0 || Jn(a, o))) return {
		start: r,
		end: i,
		text: wf(e, t, o)
	};
}
function Ef(e, t, n) {
	if (!(e.type !== "definition" || e.url === void 0 || Jn(e.url))) return {
		start: t,
		end: n,
		text: ""
	};
}
function Df(e, t, n, r, i) {
	return Tf(e, t, n, r, i) ?? Ef(e, r, i);
}
function Of(e, t, n, r) {
	let i = e.position?.start.offset, a = e.position?.end.offset;
	if (i !== void 0 && a !== void 0) {
		if (e.type === "code" || e.type === "inlineCode") return;
		let o = Df(e, t, n, i, a);
		if (o) {
			r.push(o);
			return;
		}
	}
	for (let i of e.children ?? []) Of(i, t, n, r);
}
function kf(e, t, n) {
	if (e.type === "code" || e.type === "inlineCode") return;
	let r = Af(e, t);
	if (r) n.push(r);
	else for (let r of e.children ?? []) kf(r, t, n);
}
function Af(e, t) {
	let n = e.position?.start.offset, r = e.position?.end.offset;
	if (n === void 0 || r === void 0) return;
	let i = Cf(e, t);
	if (i !== void 0 && !Jn(i, xf(e)) || e.type === "definition" && e.url !== void 0 && !Jn(e.url)) return {
		start: n,
		end: r
	};
}
function jf(e) {
	let t = /* @__PURE__ */ new Map(), n = (e) => {
		e.type === "definition" && e.identifier !== void 0 && e.url !== void 0 && !t.has(e.identifier) && t.set(e.identifier, e.url);
		for (let t of e.children ?? []) n(t);
	};
	return n(e), t;
}
function Mf(e) {
	let t = re(e), n = jf(t), r = [];
	return kf(t, n, r), r.toSorted((e, t) => e.start - t.start || e.end - t.end);
}
function Nf(e) {
	let t = re(e), n = jf(t), r = [];
	Of(t, e, n, r);
	let i = "", a = 0;
	for (let t of r.toSorted((e, t) => e.start - t.start)) i += e.slice(a, t.start) + t.text, a = t.end;
	return i + e.slice(a);
}
function Pf() {
	return (Pf = t((() => {
		ic(), es(), ne();
	})))();
}
// packages/index/dist/index.mjs
function Ff(e, t, n) {
	e.has(t) || e.set(t, n);
}
function If(e, t, n, r, i) {
	if (e === "modifier") {
		let { name: e } = Vr(t.trimStart());
		Ff(r, e, n);
		return;
	}
	let { name: a } = Oi(t.trimStart());
	Ff(i, a, n);
}
function Lf(e) {
	let t = +!!e.startsWith("@");
	for (; t < e.length;) {
		let n = e.codePointAt(t);
		if (n === void 0) break;
		if (n >= 65 && n <= 90 || n >= 97 && n <= 122 || n >= 48 && n <= 57 || n === 45) t++;
		else break;
	}
	return {
		name: e.slice(1, t),
		tagEnd: t
	};
}
function Rf(e, t, n) {
	let { line: r } = n, { column: i } = n;
	for (let n = 0; n < t; n++) e[n] === "\r" ? (e[n + 1] === "\n" && n + 1 < t && n++, r++, i = 1) : e[n] === "\n" ? (r++, i = 1) : i++;
	return {
		line: r,
		column: i
	};
}
function zf(e) {
	let t = e.length;
	for (let n of ["\r", "\n"]) {
		let r = e.indexOf(n);
		r !== -1 && r < t && (t = r);
	}
	return t;
}
function Bf(e, t) {
	let n = zf(e.text);
	return e.text.slice(t, e.header?.argumentEnd ?? n).trim();
}
function Vf(e) {
	let t = e.header?.dividerStart ?? zf(e.text);
	return e.text.slice(0, t);
}
function Hf(e) {
	let t = zf(e.text);
	if (e.header) return e.text.slice(e.header.proseStart);
	let n = e.text[t] === "\r" && e.text[t + 1] === "\n" ? 2 : +!!e.text[t];
	return e.text.slice(t + n);
}
function Uf(e) {
	let t = [...Dt(e), ...Yn(e)].sort((e, t) => e.start - t.start || e.end - t.end), n = [];
	for (let e of t) {
		let t = n.at(-1);
		t && e.start <= t.end ? t.end = Math.max(t.end, e.end) : n.push({ ...e });
	}
	return n;
}
function Wf(e, t) {
	let n = Bf(e, t), r = n.length;
	for (let e = 0; e < n.length; e++) if (n[e] === " " || n[e] === "	") {
		r = e;
		break;
	}
	let i = n.slice(0, r);
	return i && !i.startsWith("{@") ? i : void 0;
}
function Gf(e, t, n) {
	let r = e !== void 0 && e.syntaxKind !== "inline";
	return {
		known: r,
		enabled: r && t.isTagSupported(e),
		...e === void 0 ? {} : { allowMultiple: e.allowMultiple },
		...n === void 0 ? {} : {
			remarkKindKnown: t.isRemarkKindKnown(n),
			remarkKindEnabled: t.isRemarkKindEnabled(n)
		}
	};
}
function Kf(e, t, n, r, i) {
	if (e !== "example" || !t || !n) return;
	let a = r.exampleLabels?.[i.value];
	return i.value++, a;
}
function qf(e, t, n, r, i) {
	let a = i.prose.find((n) => n.tag === t && n.span.start >= e.start && n.span.start <= e.end);
	if (!a) return;
	let o = t === "example" ? a.text.split(E, 1)[0] ?? "" : a.text, s = r ? Rf(n, a.span.start, r) : void 0, c = r ? Rf(n, a.span.start + o.length, r) : void 0;
	return {
		text: o,
		mode: a.mode,
		...s === void 0 || c === void 0 ? {} : { span: {
			start: s,
			end: c
		} }
	};
}
function Jf(e, t, n) {
	return [
		"modifier",
		"part",
		"wrapper"
	].includes(t ?? "") ? ur(e, n) : ar(e, n);
}
function Yf(e, t, n, r) {
	let i = [
		"modifier",
		"part",
		"wrapper"
	].includes(n ?? ""), a = i ? t.length : 0, o = e.slice(a);
	return [...i ? cr(t, r) : [], ...pr(o, Uf(o), r).map((e) => ({
		...e,
		start: e.start + a,
		end: e.end + a
	}))].map(({ name: e, start: t, end: n }) => ({
		name: e,
		start: t,
		end: n,
		known: r.tryGetTagDefinition(e) !== void 0
	}));
}
function Xf(e, t, n, r, i, a) {
	let { name: o, tagEnd: s } = Lf(e.text), c = r.tryGetTagDefinition(o), l = c?.canonicalName, u = l === "remarks" ? Wf(e, s) : void 0, d = Gf(c, r, u), f = Kf(l, d.enabled, e.header !== void 0, i, a), p = Vf(e), m = n ? Rf(t, e.start, n) : void 0, h = n ? Rf(t, e.end, n) : void 0, ee = qf(e, l, t, n, i);
	return {
		name: o,
		...l === void 0 ? {} : { canonicalName: l },
		text: e.text,
		headerText: p,
		headerMetadata: Jf(p, l, r),
		argument: Bf(e, s),
		proseText: Hf(e),
		...ee === void 0 ? {} : { prose: ee },
		hasDivider: e.header !== void 0,
		inlineTagCandidates: Yf(e.text, p, l, r),
		...d,
		...u === void 0 ? {} : { remarkKind: u },
		...f === void 0 ? {} : { exampleLabels: f },
		...m === void 0 || h === void 0 ? {} : { span: {
			start: m,
			end: h
		} }
	};
}
function Zf(e, t, n, r) {
	let i = { value: 0 };
	return e.blocks.map((a) => Xf(a, t, n, r, e, i));
}
function Qf(e, t) {
	let n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = e.split("\n");
	for (let [e, a] of i.entries()) {
		let i = a.replace(Ve, ""), o = jh.exec(i);
		if (!o) continue;
		let s = t + e, c = {
			start: {
				line: s,
				column: 1
			},
			end: {
				line: s,
				column: a.length + 1
			}
		};
		If(o[1], o[2], c, n, r);
	}
	return {
		modifierLines: n,
		partLines: r
	};
}
function R(e, t = "") {
	return t ? `${e}:${t}` : e;
}
function $f(e, t, n) {
	if (!e.includes("var(")) return e;
	let r = (0, Ah.default)(e);
	return r.walk((e, r, i) => {
		if (e.type !== "function" || e.value !== "var") return;
		let a = e.nodes.find((e) => e.type === "word")?.value;
		if (!a?.startsWith("--")) return !1;
		let o = e.nodes.findIndex((e) => e.type === "div" && e.value === ","), s = o === -1 ? void 0 : Ah.default.stringify(e.nodes.slice(o + 1)).trim(), c = n.has(a) ? void 0 : t.get(a), l = c === void 0 ? s === void 0 ? void 0 : $f(s, t, n) : $f(c, t, /* @__PURE__ */ new Set([...n, a]));
		return l !== void 0 && (i[r] = {
			type: "word",
			value: l,
			sourceIndex: e.sourceIndex,
			sourceEndIndex: e.sourceEndIndex
		}), !1;
	}), Ah.default.stringify(r.nodes);
}
function ep(e) {
	return e.type === "space" || e.type === "comment";
}
function tp(e) {
	return e.type === "div" && (e.value === "," || e.value === "/");
}
function np(e) {
	return e.type === "function" ? `${e.value}(${ip(e.nodes)})` : e.type === "string" ? Ah.default.stringify(e) : e.value;
}
function rp(e, t) {
	return !(!e || e.endsWith("(") || e.endsWith("[") || t === ")" || t === "]");
}
function ip(e) {
	let t = {
		result: "",
		pendingSpace: !1
	};
	for (let n of e) ap(t, n);
	return t.result.trimEnd();
}
function ap(e, t) {
	if (ep(t)) {
		e.pendingSpace = !0;
		return;
	}
	if (tp(t)) {
		e.result = e.result.trimEnd() + t.value, e.pendingSpace = !1;
		return;
	}
	"before" in t && t.before && (e.pendingSpace = !0);
	let n = np(t);
	e.pendingSpace && rp(e.result, n) && (e.result += " "), e.result += n, e.pendingSpace = t.type === "div" && !!t.after;
}
function op(e) {
	return ip((0, Ah.default)(e).nodes).trim();
}
function sp(e, t = {}) {
	let n = [], r = [];
	return (t.parse ?? ie)(ps(e)).walkDecls((e) => {
		let t = Mh(e);
		e.prop.startsWith("--") && n.push({
			name: e.prop,
			value: e.value,
			loc: t
		}), e.value.includes("var(") && (0, Ah.default)(e.value).walk((e) => {
			if (e.type !== "function" || e.value !== "var") return;
			let n = e.nodes.find((e) => e.type === "word")?.value;
			if (!n?.startsWith("--")) return;
			let i = e.nodes.findIndex((e) => e.type === "div" && e.value === ","), a = i === -1 ? void 0 : Ah.default.stringify(e.nodes.slice(i + 1)).trim();
			r.push({
				name: n,
				fallback: a || void 0,
				loc: t
			});
		});
	}), {
		assignments: n,
		usages: r
	};
}
function cp(e, t, n, r) {
	return e.canonical ? n(sc(e.target) ?? t(e.canonical)) : r(e.note);
}
function lp(e) {
	return new Set([...e.values()].flatMap((e) => e.map(({ span: e }) => `${e.start}:${e.end}`)));
}
function up(e, t) {
	let n = ar(e, t).find((e) => e.tag === "for");
	return n ? e.slice(n.nameEnd, n.end - +!!n.closed).trim() : void 0;
}
function dp(e, t) {
	return t === "deprecation" ? e.deprecated !== void 0 : e.alias !== void 0;
}
function fp(e) {
	return N(e.selector ?? `.${e.name}`, "modifier");
}
function pp(e, t, n) {
	let r = N(n, "modifier");
	if (r.status !== "valid") return;
	let i = e.modifiers.filter((e) => {
		if (!dp(e, t)) return !1;
		let n = fp(e);
		return n.status === "valid" && n.key === r.key;
	});
	return i.length === 1 ? i[0] : void 0;
}
function mp(e, t) {
	if (!(e.tag !== "remarks" || e.enabled === !1 || e.private === !0 && !t)) return e.remarkKind === "deprecation" || e.remarkKind === "alias" ? e.remarkKind : void 0;
}
function hp(e, t = {}) {
	let n = t.configuration ?? new j(), r = /* @__PURE__ */ new Map(), i = !1;
	for (let a of e.prose ?? []) gp(e, a, t.includePrivate === !0, n, r) && a.field === "remarks" && e.remarks === a.text && (i = !0);
	return {
		byModifier: r,
		omitRecordRemarks: i
	};
}
function gp(e, t, n, r, i) {
	let a = mp(t, n);
	if (!a) return !1;
	let o = up(t.header, r);
	if (!o) return !1;
	let s = pp(e, a, o);
	if (s === void 0) return !1;
	let c = i.get(s.name) ?? [];
	return c.push({
		kind: a,
		text: t.text,
		mode: t.mode,
		span: t.span,
		...t.links ? { links: t.links } : {}
	}), i.set(s.name, c), !0;
}
function _p(e, t, n) {
	let r = { record: t };
	return e.sourceKey !== void 0 && (r.sourceKey = e.sourceKey), n !== void 0 && (r.providerId = n), e.membersComplete !== void 0 && (r.membersComplete = e.membersComplete), e.namedMemberOccurrences && (r.namedMembersAvailable = e.namedMemberOccurrences.has(t), r.namedMembersAvailable && (r.namedMemberOccurrences = e.namedMemberOccurrences.get(t))), e.selectorMemberOccurrences?.has(t) && (r.selectorMemberOccurrences = e.selectorMemberOccurrences.get(t)), e.selectorMembersComplete !== void 0 && (r.selectorMembersComplete = e.selectorMembersComplete), r;
}
function vp(e, t) {
	return e.index.recordsForName(t.name).filter((e) => t.kind === void 0 || e.entry.kind === t.kind);
}
function yp(e, t, n, r) {
	let i = [], a = !1;
	for (let o of e.sources) if (n === void 0 || o.sourceKey === void 0 || o.sourceKey === n) for (let e of vp(o, t)) n !== void 0 && o.sourceKey === void 0 && (a = !0), i.push(_p(o, e, r));
	return {
		candidates: i,
		unknownSource: a
	};
}
function bp(e, t) {
	return e !== void 0 && t !== void 0 ? {
		status: "unavailable",
		candidates: [],
		reason: "unknown-provider",
		providerId: e
	} : {
		status: "unavailable",
		candidates: []
	};
}
function z(e, t) {
	let n = e.scope.kind === "provider" ? e.scope.providerId : void 0, r = n === void 0 ? t.workspace : t.providers?.get(n);
	if (!r) return bp(n, t.providers);
	let { candidates: i, unknownSource: a } = yp(r, e, e.scope.kind === "workspace" ? void 0 : e.scope.sourceKey, n);
	return !r.complete || a ? {
		status: "unavailable",
		candidates: i
	} : i.length === 0 ? { status: "missing" } : i.length > 1 ? {
		status: "ambiguous",
		candidates: i
	} : {
		status: "resolved",
		candidate: i[0]
	};
}
function xp(e, t) {
	let n = z(e, t);
	return n.status === "ambiguous" ? {
		...n,
		stage: "record"
	} : n;
}
function Sp(e, t, n, r) {
	let i = e.get(t);
	if (i?.input === n) return i.key;
	let a = r(n);
	return e.set(t, {
		input: n,
		key: a
	}), a;
}
function Cp(e) {
	return e.length === 0 ? { status: "missing" } : e.length > 1 ? {
		status: "ambiguous",
		stage: "member",
		candidates: e
	} : {
		status: "resolved",
		candidate: e[0]
	};
}
function wp(e, t, n) {
	if (n.status === "invalid") return { status: "invalid-subject" };
	if (n.status === "unsupported") return {
		status: "unavailable",
		candidates: []
	};
	let r = xp(e, t);
	return r.status === "resolved" ? {
		status: "resolved",
		candidate: r.candidate,
		key: n
	} : r;
}
function Tp(e, t, n, r, i, a, o = () => !1) {
	let s = wp(e, t, i(n));
	if (s.status !== "resolved") return s;
	let { key: c, candidate: l } = s, u = r(l.record);
	if (!u) return {
		status: "unavailable",
		candidates: [l]
	};
	let d = [];
	for (let e of u) {
		let t = Sp(a, e, e.prelude, i);
		if (t.status !== "valid") return {
			status: "unavailable",
			candidates: [l]
		};
		if (t.key === c.key) d.push({
			record: l,
			occurrence: e
		});
		else if (o(t, c)) return {
			status: "unavailable",
			candidates: [l]
		};
	}
	return Cp(d);
}
function Ep(e, t) {
	switch (t) {
		case "csspart": return e.shadowParts;
		case "slot": return e.slots;
		case "property": return e.cssPropertiesDeclared;
		case "token": return e.cssPropertiesConsumed;
		case "function": return e.functions;
		case "keyframes": return e.animations;
		default: return e.layers;
	}
}
function Dp(e, t, n) {
	let r = e.namedMemberOccurrences ? e.namedMemberOccurrences.filter((e) => e.kind === t) : Ep(e.record.entry, t).map((e) => ({ member: e })), i = [];
	for (let a of r) {
		let r = fc(a.member.name, t === "layer", t === "slot");
		if (r === void 0) return {
			status: "unavailable",
			candidates: [e]
		};
		JSON.stringify(r) === JSON.stringify(n) && i.push({
			record: e,
			kind: t,
			member: a.member,
			...a.span ? { span: a.span } : {}
		});
	}
	return Cp(i);
}
function Op(e, t) {
	let { member: n } = e;
	if (!n) return {
		status: "unavailable",
		candidates: []
	};
	let { kind: r, subject: i } = n;
	if (![
		"csspart",
		"slot",
		"property",
		"token",
		"function",
		"keyframes",
		"layer"
	].includes(r)) return {
		status: "unavailable",
		candidates: []
	};
	let a = fc(i, r === "layer", r === "slot");
	if (a === void 0 || (r === "property" || r === "token" || r === "function") && (!a[0].startsWith("--") || a[0].length <= 2)) return { status: "invalid-subject" };
	let o = xp(e, t);
	return o.status === "resolved" ? !o.candidate.membersComplete || o.candidate.namedMembersAvailable === !1 ? {
		status: "unavailable",
		candidates: [o.candidate]
	} : Dp(o.candidate, r, a) : o;
}
function B(e, t) {
	return N(e, t);
}
function kp(e, t) {
	return B(e, t).status;
}
function Ap(e) {
	return e === "modifier" || e === "part" || e === "wrapper" || e === "state" || e === "pseudo-element";
}
function jp(e, t, n) {
	if (!e.selectorMembersComplete || !e.selectorMemberOccurrences) return {
		status: "unavailable",
		candidates: [e]
	};
	let r = [];
	for (let i of e.selectorMemberOccurrences) {
		if (i.kind !== t) continue;
		let a = Sp(Nh[i.kind], i, i.selector, (e) => N(e, i.kind));
		if (a.status !== "valid") return {
			status: "unavailable",
			candidates: [e]
		};
		a.key === n && r.push({
			record: e,
			occurrence: i
		});
	}
	return Cp(r);
}
function Mp(e, t) {
	let { member: n } = e;
	if (!n || !Ap(n.kind)) return {
		status: "unavailable",
		candidates: []
	};
	let r = wp(e, t, N(n.subject, n.kind));
	return r.status === "resolved" ? jp(r.candidate, n.kind, r.key.key) : r;
}
function Np(e, t) {
	return e.member?.kind === "scope" ? Tp(e, t, e.member.subject, (e) => e.scopeOccurrences, hc, Ph) : {
		status: "unavailable",
		candidates: []
	};
}
function Pp(e, t) {
	return e.member?.kind === "media" ? Tp(e, t, e.member.subject, (e) => e.mediaOccurrences, (e) => ml(e, "media"), Fh, (e, t) => hl(e, t, "media")) : {
		status: "unavailable",
		candidates: []
	};
}
function Fp(e, t) {
	return e.member?.kind === "container" ? Tp(e, t, e.member.subject, (e) => e.containerOccurrences, (e) => ml(e, "container"), Ih, (e, t) => hl(e, t, "container")) : {
		status: "unavailable",
		candidates: []
	};
}
function Ip(e, t) {
	return e.member?.kind === "supports" ? Tp(e, t, e.member.subject, (e) => e.supportsOccurrences, el, Lh, (e, t) => hl(e, t, "supports")) : {
		status: "unavailable",
		candidates: []
	};
}
function Lp(e, t = e.workspace.sources.flatMap((e) => e.index.records)) {
	let n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Set(), i = (t) => {
		let a = n.get(t);
		if (a) return a;
		if (r.has(t)) return { status: "cycle" };
		let o = t.entry.extends?.trim();
		if (!o) {
			let e = { status: "resolved" };
			return n.set(t, e), e;
		}
		r.add(t);
		let s = Rp(o, e, i);
		return r.delete(t), n.set(t, s), s;
	};
	for (let e of t) i(e);
	return n;
}
function Rp(e, t, n) {
	let r = A(e);
	if (!r.ok || r.reference.member) return { status: "unavailable" };
	let i = z(r.reference, t);
	if (i.status !== "resolved") return { status: i.status };
	if (i.candidate.providerId === void 0) {
		let e = n(i.candidate.record);
		if (e.status !== "resolved") return e;
	} else {
		let e = i.candidate.record.entry.inheritance?.status;
		if (e !== void 0 && e !== "resolved") return { status: e };
	}
	return {
		status: "resolved",
		base: i.candidate
	};
}
function zp(e, t) {
	switch (e.member?.kind) {
		case "scope": return Np(e, t);
		case "media": return Pp(e, t);
		case "container": return Fp(e, t);
		case "supports": return Ip(e, t);
		case "modifier":
		case "part":
		case "wrapper":
		case "state":
		case "pseudo-element": return Mp(e, t);
		default: return Op(e, t);
	}
}
function Bp(e, t) {
	let { sourceKey: n } = t, r = n === void 0 ? e.scope : e.scope.kind === "provider" ? {
		...e.scope,
		sourceKey: n
	} : {
		kind: "source",
		sourceKey: n
	};
	return {
		...e,
		kind: t.record.entry.kind,
		scope: r
	};
}
function Vp(e, t) {
	if (e.member) {
		let n = zp(e, t);
		return {
			status: n.status,
			target: n.status === "resolved" ? Bp(e, n.candidate.record) : e
		};
	}
	let n = z(e, t);
	return {
		status: n.status,
		target: n.status === "resolved" ? Bp(e, n.candidate) : e
	};
}
function Hp(e, t, n) {
	let r = {
		start: t.start,
		end: t.end
	}, i = hr(e, t);
	if (!i.ok) return { invalid: {
		...r,
		error: i.error
	} };
	if (i.target.kind === "url") return { link: {
		...r,
		label: i.label ?? i.target.value,
		target: { url: i.target.value },
		status: "resolved"
	} };
	let a = A(i.target.value);
	if (!a.ok) return { invalid: {
		...r,
		error: a.error
	} };
	let { reference: o } = a, s = Vp(o, n);
	return s.status === "invalid-subject" ? { invalid: {
		...r,
		error: s.status
	} } : { link: {
		...r,
		label: i.label ?? o.member?.subject.trim() ?? o.name,
		target: s.target,
		status: s.status
	} };
}
function Up(e, t, n, r = new j()) {
	let i = t === "markdown" ? Ks(e, r) : Yn(e), a = [], o = [];
	for (let t of fr(e, i, r)) {
		if (t.tag !== "link") continue;
		let r = Hp(e, t, n);
		"link" in r ? a.push(r.link) : o.push(r.invalid);
	}
	return {
		links: a,
		invalid: o
	};
}
function Wp(e, t, n) {
	let r = [], i = (i, a, o = i.inheritedFrom) => {
		let s = t({
			entry: e,
			path: a,
			inheritedFrom: o?.name,
			inheritedFromFile: o?.file,
			...o?.providerId ? { inheritedFromProvider: o.providerId } : {}
		}), c = Up(i.text, i.mode, s, n);
		r.push(...c.invalid.map((e) => ({
			...e,
			path: a
		})));
		let l = c.links.map((e) => Gp(e, o?.providerId));
		return {
			...i,
			links: l
		};
	};
	return {
		entry: {
			...e,
			...e.prose ? { prose: e.prose.map((e, t) => i(e, `prose[${t}]`)) } : {},
			examples: e.examples.map((e, t) => ({
				...e,
				...e.prose ? { prose: i(e.prose, `examples[${t}].prose`, e.inheritedFrom ?? e.prose.inheritedFrom) } : {}
			}))
		},
		invalid: r
	};
}
function Gp(e, t) {
	if (!t || "url" in e.target || e.target.scope.kind === "provider") return e;
	let n = e.target.scope.kind === "source" ? e.target.scope.sourceKey : void 0;
	return {
		...e,
		target: {
			...e.target,
			scope: {
				kind: "provider",
				providerId: t,
				...n ? { sourceKey: n } : {}
			}
		}
	};
}
function Kp(e, t, n) {
	if (e.status !== "resolved") return;
	if ("url" in e.target) return e.target;
	let r = e.target;
	if (Zp(r, t) === "public") {
		if (!n) return r;
		if (r.scope.kind !== "provider") return {
			...r,
			scope: {
				kind: "provider",
				providerId: n,
				...r.scope.kind === "source" ? { sourceKey: r.scope.sourceKey } : {}
			}
		};
	}
}
function qp(e, t) {
	if (!t) throw Error("Resolved link is missing its authored tag.");
	let n = hr(e, t);
	if (!n.ok) throw Error("Resolved link has invalid authored syntax.");
	return n.label;
}
function Jp(e, t, n) {
	let r = t ?? (e.status === "missing" ? e.label : "reference");
	return n?.(r) ?? r;
}
function Yp(e, t, n, r = {}) {
	let i = r.configuration ?? new j(), { links: a } = Up(e, t, n, i), o = t === "markdown" ? Ks(e, i) : Yn(e), s = new Map(fr(e, o, i).filter((e) => e.tag === "link").map((e) => [e.start, e])), c = [], l = 0, u = "";
	for (let t of a) {
		u += e.slice(l, t.start);
		let i = qp(e, s.get(t.start)), a = Kp(t, n, r.providerId);
		if (a) {
			let n = u.length;
			u += e.slice(t.start, t.end), c.push({
				...t,
				start: n,
				end: u.length,
				target: a
			});
		} else u += Jp(t, i, r.literalText);
		l = t.end;
	}
	return u += e.slice(l), {
		text: u,
		links: c
	};
}
function Xp(e, t) {
	let n = z(e, t);
	return n.status === "resolved" ? n.candidate.record.entry.visibility === "internal" ? "private" : "public" : "unavailable";
}
function Zp(e, t) {
	let { member: n } = e;
	if (!n) return Xp(e, t);
	let r = zp(e, t);
	return r.status === "resolved" ? r.candidate.record.record.entry.visibility === "internal" ? "private" : "public" : "unavailable";
}
function Qp(e, t, n) {
	return e.prose?.filter((e) => {
		if (e.text !== t) return !1;
		if (n === void 0) return !0;
		if (n === null) return !e.inheritedFrom;
		let r = e.inheritedFrom;
		return r?.name === n.name && r.file === n.file && r.providerId === n.providerId;
	}) ?? [];
}
function $p(e, t, n) {
	if (!t) return;
	let r = Qp(e, t, n), i = r[0];
	if (!i?.links?.length) return;
	let a = JSON.stringify(i.links);
	return r.every((e) => e.mode === i.mode && JSON.stringify(e.links) === a) ? i : void 0;
}
function em(e, t) {
	if (!e.kind) return;
	let n = A(`${e.kind}:${e.name}`);
	if (!n.ok || n.reference.name !== e.name) return;
	let { scope: r } = e, i = r.kind === "provider" ? r.providerId : void 0, a = r.kind === "workspace" ? void 0 : r.sourceKey, o = Ri({
		kind: e.kind,
		name: e.name,
		...a ? { source: { file: a } } : {}
	}, t.destinations, { providerId: i });
	if (o === e.name || Li(o)) return o;
}
function tm(e, t) {
	let { scope: n } = e, r = n.kind === "provider" ? t.providers?.get(n.providerId)?.baseHref : t.baseHref;
	if (r === void 0 || !Jn(r)) return;
	let i = em(e, t);
	if (i === void 0) return;
	let a = `${r.endsWith("/") ? r : `${r}/`}${i}${t.extension}`;
	return Jn(a) ? a : void 0;
}
function nm(e, t) {
	if (e.status !== "resolved") return { label: e.label };
	let n = "url" in e.target ? Jn(e.target.url) ? e.target.url : void 0 : tm(e.target, t);
	return n ? {
		label: e.label,
		href: n
	} : { label: e.label };
}
function rm(e, t) {
	let { label: n, href: r } = nm(e, t), i = Ca(n), a = r?.replaceAll("&", "&amp;").replaceAll("(", "%28").replaceAll(")", "%29").replaceAll("<", "%3C").replaceAll(">", "%3E").replaceAll(" ", "%20");
	return a ? `[${i}](${a})` : i;
}
function im(e, t, n, r) {
	let i = "", a = 0;
	for (let o of t) {
		if (!Number.isSafeInteger(o.start) || !Number.isSafeInteger(o.end) || o.start < a || o.end <= o.start || o.end > e.length) throw Error("Invalid structured prose link range.");
		i += n(e.slice(a, o.start)) + r(o), a = o.end;
	}
	return i + n(e.slice(a));
}
function am(e, t, n) {
	if (n.includeInternal) return e;
	let r = /* @__PURE__ */ new Set(), i = e.related.filter((e, i) => {
		let a = bm(e.name, t, `related[${i}]`, n, e.inheritedFrom);
		return a || r.add(e.name), a;
	}), a = {
		...e,
		...gm(e, t, n),
		related: i
	}, o = sm(a, e, t, n);
	a.membership?.status === "resolved" && !om(a.membership.parent, t, n) && delete a.membership;
	let s = e.extends === void 0 || ym(e.extends, t, "extends", n), c = lm(e, t, n), l = fm(e, t, n, s, c, r, o);
	return dm(a, t, n, s), um(a, c), l && (a.prose = l), ds(a, (e) => _m(e, t, n));
}
function om(e, t, n) {
	return vm(e.name, e.kind, e.providerId, e.sourceKey, t, "membership", n);
}
function sm(e, t, n, r) {
	let i = t.members?.filter((e) => bm(e, n, "members", r)), a = t.memberDeclarations?.filter(({ name: e }) => bm(e, n, "memberDeclarations", r)), o = t.memberOfDeclarations?.filter(({ component: e }) => bm(e, n, "memberOfDeclarations", r)), s = !t.memberOf || bm(t.memberOf.component, n, "memberOf", r);
	return i && (e.members = i), a && (e.memberDeclarations = a), o && (e.memberOfDeclarations = o), s || delete e.memberOf, {
		member: cm(t.members, i) || cm(t.memberDeclarations, a),
		memberOf: !s || cm(t.memberOfDeclarations, o)
	};
}
function cm(e, t) {
	return (e?.length ?? 0) !== (t?.length ?? 0);
}
function lm(e, t, n) {
	return !e.deprecatedReplacement || ym(e.deprecatedReplacement, t, "deprecatedReplacement", n);
}
function um(e, t) {
	t || (e.deprecated === e.deprecatedReplacement && (e.deprecated = ""), delete e.deprecatedReplacement);
}
function dm(e, t, n, r) {
	r || delete e.extends, e.inheritedFrom && !_m(e.inheritedFrom, t, n) && delete e.inheritedFrom;
}
function fm(e, t, n, r, i, a, o) {
	return e.prose?.flatMap((e) => e.tag === "deprecated" && !i ? [{
		...e,
		header: "@deprecated"
	}] : e.tag === "extends" && !r || mm(e.tag, o) ? [] : e.tag === "affects" ? hm(e.header, t, n) ? [e] : [] : e.tag === "related" && pm(e.header, a) ? [] : [e]);
}
function pm(e, t) {
	let n = e.slice(8).trim();
	return t.has(n.startsWith(".") ? n.slice(1) : n);
}
function mm(e, t) {
	return e === "member" && t.member || e === "memberOf" && t.memberOf;
}
function hm(e, t, n) {
	let r = $i(e.slice(8));
	return r !== void 0 && r.targets.every((e) => ym(e, t, "prose", n));
}
function gm(e, t, n) {
	let r = (e, r) => ({
		...e,
		...e.affects ? { affects: e.affects.filter((e, i) => ym(e.target, t, `${r}.affects[${i}]`, n)) } : {}
	});
	return {
		modifiers: e.modifiers.map((e, t) => r(e, `modifiers[${t}]`)),
		parts: e.parts.map((e, t) => ({
			...e,
			...e.modifiers ? { modifiers: e.modifiers.map((e, n) => r(e, `parts[${t}].modifiers[${n}]`)) } : {}
		}))
	};
}
function _m(e, t, n) {
	return vm(e.name, void 0, e.providerId, e.file, t, "inheritedFrom", n);
}
function vm(e, t, n, r, i, a, o) {
	let s = z({
		name: e,
		kind: t,
		scope: n ? {
			kind: "provider",
			providerId: n,
			...r ? { sourceKey: r } : {}
		} : r ? {
			kind: "source",
			sourceKey: r
		} : { kind: "workspace" }
	}, o.lookupFor({
		entry: i,
		path: a
	}));
	return s.status === "resolved" && s.candidate.record.entry.visibility !== "internal";
}
function ym(e, t, n, r) {
	let i = A(e);
	if (!i.ok) return !1;
	let a = r.lookupFor({
		entry: t,
		path: n
	}), o = z(i.reference, a);
	return o.status === "resolved" && o.candidate.record.entry.visibility !== "internal";
}
function bm(e, t, n, r, i) {
	let a = r.lookupFor({
		entry: t,
		path: n,
		inheritedFrom: i?.name,
		inheritedFromFile: i?.file,
		...i?.providerId ? { inheritedFromProvider: i.providerId } : {}
	}), o = A(e);
	if (!o.ok || o.reference.member) return !1;
	let s = z(o.reference, a);
	return s.status === "missing" || s.status !== "unavailable" && (s.status === "resolved" ? [s.candidate] : s.candidates).every((e) => e.record.entry.visibility !== "internal");
}
function xm(e, t, n) {
	if (e.some((t) => t !== e[0])) throw Error(`Cannot establish prose mode in ${t.name} at ${n}`);
	return e[0];
}
function Sm(e, t) {
	return (n, r, i, a = r, o) => {
		if (n === void 0) return;
		let s = Qp(e, n, o), c = s.filter((e) => e.field === a), l = c.length > 0 ? c : s, u = i ? [i] : [...new Set(l.map((e) => e.mode))];
		return u.length === 0 && u.push("markdown"), xm(u.map((i) => Cm(n, i, a, r, o ?? void 0, e, t).text), e, r);
	};
}
function Cm(e, t, n, r, i, a, o) {
	let s = (o.proseLookupFor ?? o.lookupFor)({
		entry: a,
		path: n,
		inheritedFrom: i?.name,
		inheritedFromFile: i?.file,
		...i?.providerId ? { inheritedFromProvider: i.providerId } : {}
	}), { literalText: c } = o;
	return Yp(e, t, s, {
		providerId: i?.providerId,
		configuration: o.configuration,
		literalText: c ? (e) => c(e, t, r) : void 0
	});
}
function wm(e) {
	let t = (t, n, r = !1) => ({
		...t,
		description: e(t.description, `${n}.description`, void 0, `${n}.description`, t.inheritedDescription ?? (r ? null : void 0))
	}), n = (n, r) => ({
		...t(n, r, !0),
		...n.deprecated ? { deprecated: {
			...n.deprecated,
			note: e(n.deprecated.note, `${r}.deprecated.note`)
		} } : {},
		...n.alias ? { alias: {
			...n.alias,
			note: e(n.alias.note, `${r}.alias.note`)
		} } : {},
		...n.affects ? { affects: n.affects.map((e, n) => t(e, `${r}.affects[${n}]`)) } : {}
	}), r = (e, r) => ({
		...t(e, r, !0),
		...e.modifiers ? { modifiers: e.modifiers.map((e, t) => n(e, `${r}.modifiers[${t}]`)) } : {}
	});
	function i(e, t) {
		return {
			...e,
			nodes: e.nodes.map((e, n) => a(e, `${t}.nodes[${n}]`))
		};
	}
	function a(e, n) {
		return {
			...t(e, n),
			children: e.children.map((e, t) => a(e, `${n}.children[${t}]`)),
			...e.variants ? { variants: e.variants.map((e, t) => i(e, `${n}.variants[${t}]`)) } : {}
		};
	}
	return {
		described: t,
		modifier: n,
		part: r,
		structure: a,
		variant: i
	};
}
function Tm(e, t, n, r, i) {
	return e.examples.map((e, a) => {
		let o = n[a], s = t.examples[o].prose, c = t.examples[o].inheritedFrom ?? s?.inheritedFrom, l = `examples[${o}]`, u = `examples[${a}]`;
		return {
			...e,
			text: r(e.text, u, s?.mode ?? "markdown", l, c),
			...e.prose ? { prose: {
				...e.prose,
				header: r(e.prose.header, `${u}.prose.header`, "plain", `${l}.prose.header`, c),
				...Dm(e.prose, `${u}.prose.text`, `${l}.prose.text`, c, t, i)
			} } : {}
		};
	});
}
function Em(e, t, n, r, i) {
	return e.prose?.map((e, a) => ({
		...e,
		header: r(e.header, `prose[${a}].header`, "plain", `prose[${n[a]}].header`, e.inheritedFrom),
		...Dm(e, `prose[${a}].text`, `prose[${n[a]}].text`, e.inheritedFrom, t, i)
	}));
}
function Dm(e, t, n, r, i, a) {
	let o = Cm(e.text, e.mode, n, t, r, i, a);
	return {
		text: o.text,
		...e.links !== void 0 || o.links.length > 0 ? { links: o.links } : {}
	};
}
function Om(e, t, n, r) {
	let i = Am(t);
	return e.map((e, t) => ({
		...e,
		text: r(e.text, `${n}[${t}]`, void 0, `${n}[${i[t]}]`, e.inheritedFrom)
	}));
}
function km(e, t, n, r, i, { structure: a, variant: o }, s) {
	return {
		tokenProse: Om(e.tokenProse, t.tokenProse, "tokenProse", i),
		examples: Tm(e, t, n, i, s),
		...e.prose ? { prose: Em(e, t, r, i, s) } : {},
		...e.structure ? { structure: e.structure.map((e, t) => a(e, `structure[${t}]`)) } : {},
		...e.structureVariants ? { structureVariants: e.structureVariants.map((e, t) => o(e, `structureVariants[${t}]`)) } : {},
		...e.customBlocks ? { customBlocks: Object.fromEntries(Object.entries(e.customBlocks).map(([e, t]) => [e, t.map((t, n) => i(t, `customBlocks.${e}[${n}]`))])) } : {}
	};
}
function Am(e) {
	return e.flatMap((e, t) => e.private ? [] : [t]);
}
function jm(e) {
	return {
		annotations: e.annotations.filter((e) => !e.private),
		refs: e.refs.filter((e) => typeof e != "object" || !e.private)
	};
}
function Mm(e, t, n, r) {
	let { described: i, modifier: a, part: o } = n, s = Am(t.related);
	return {
		modifiers: e.modifiers.map((e, t) => a(e, `modifiers[${t}]`)),
		parts: e.parts.map((e, t) => o(e, `parts[${t}]`)),
		shadowParts: e.shadowParts.map((e, t) => o(e, `shadowParts[${t}]`)),
		pseudoElements: e.pseudoElements.map((e, t) => i(e, `pseudoElements[${t}]`, !0)),
		states: e.states.map((e, t) => i(e, `states[${t}]`, !0)),
		slots: e.slots.map((e, t) => i(e, `slots[${t}]`, !0)),
		cssPropertiesConsumed: e.cssPropertiesConsumed.map((e, t) => i(e, `cssPropertiesConsumed[${t}]`, !0)),
		cssPropertiesDeclared: e.cssPropertiesDeclared.map((e, t) => i(e, `cssPropertiesDeclared[${t}]`, !0)),
		functions: e.functions.map((e, t) => i(e, `functions[${t}]`, !0)),
		animations: e.animations.map((e, t) => i(e, `animations[${t}]`, !0)),
		layers: e.layers.map((e, t) => i(e, `layers[${t}]`, !0)),
		conditions: e.conditions.map((e, t) => i(e, `conditions[${t}]`, !0)),
		scopes: e.scopes.map((e, t) => i(e, `scopes[${t}]`, !0)),
		related: e.related.map((e, t) => ({
			...e,
			description: r(e.description, `related[${t}].description`, void 0, `related[${s[t]}].description`, e.inheritedFrom)
		})),
		...e.elements?.declarations ? { elements: {
			...e.elements,
			declarations: e.elements.declarations.map((e, t) => e.description === void 0 ? e : i(e, `elements.declarations[${t}]`))
		} } : {}
	};
}
function Nm(e, t) {
	return e.inheritedFields?.[t] ? e.inheritedFields[t] : e.prose?.find((e) => e.field === t)?.inheritedFrom;
}
function Pm(e, t) {
	let n = ls(e), r = ss(e), i = e.prose?.flatMap((e, t) => e.private ? [] : [t]) ?? [], a = Sm(e, t), o = wm(a);
	return am({
		...n,
		summary: a(n.summary, "summary", void 0, "summary", Nm(e, "summary")),
		remarks: a(n.remarks, "remarks", void 0, "remarks", Nm(e, "remarks")),
		deprecated: a(n.deprecated, "deprecated", void 0, "deprecated", Nm(e, "deprecated")),
		structureDescription: a(n.structureDescription, "structureDescription", void 0, "structureDescription", Nm(e, "structureDescription")),
		...Mm(n, e, o, a),
		...jm(n),
		...km(n, e, r, i, a, o, t)
	}, e, t);
}
function Fm(e, t) {
	return e.filter((e) => t.includeInternal || e.visibility !== "internal").map((e) => Pm(e, t));
}
function Im(e, t, n, r, i) {
	let a = new RegExp(it, "gu"), o = new RegExp(ot, "gu"), s = new RegExp(st, "gu"), c = new RegExp(at, "gu"), l = (n) => Vm(t, n, e), u = V(n);
	t.selectorText += ` ${e.selector}`, t.selectorSources.push(e.selector), `.${V(e.selector.trim())}` === n && (t.ruleSpan ??= Mh(e));
	for (let d of e.selectors) Rm(d, u, r, l, {
		customState: a,
		attributeState: c,
		pseudo: s,
		shadowPart: o
	}, Lm(d, t, n, r, i));
}
function Lm(e, t, n, r, i) {
	let a = V(n);
	return Ol(e, a, i, r.convention.structure === "suffix" ? r.modifiersIn(e, a).map(({ name: e }) => e) : [], !n.startsWith("."), t.rootSelector);
}
function Rm(e, t, n, r, i, a = "") {
	for (let e of a.matchAll(i.customState)) r(R("state", e[1]));
	for (let e of a.matchAll(i.attributeState)) r(R("state", zm(e)));
	for (let e of n.pseudoStatesIn(a)) r(R("state", e.name));
	for (let e of n.statesIn(a.replaceAll(i.pseudo, "").replaceAll(Rh, ""), t)) r(R("state", e.name));
	for (let e of a.matchAll(i.shadowPart)) r(R("shadow-part", e[1]));
	for (let e of n.pseudoElementsIn(a)) r(R("pseudo-element", e.name));
	Bm(e.replaceAll(i.pseudo, ""), t, n, r);
}
function zm(e) {
	let t = e.groups?.name, n = e.groups?.value;
	if (!t || n === void 0) throw Error("Attribute-state selector pattern is missing a capture.");
	return `${t}=${n.replaceAll(/^["']|["']$/gu, "")}`;
}
function Bm(e, t, n, r) {
	let i = /* @__PURE__ */ new Set();
	for (let a of n.modifiersIn(e, t)) i.add(a.name), r(R("modifier", a.name));
	for (let i of n.elementsIn(e, t)) {
		r(R("part", i.name));
		for (let e of i.modifiers) r(R("modifier", e.name));
	}
	for (let t of e.matchAll(zh)) i.has(t[1]) || r(R("part", t[1]));
}
function Vm(e, t, n) {
	let r = Mh(n);
	r && !e.memberSpans.has(t) && e.memberSpans.set(t, r);
}
function Hm(e, t) {
	for (let n of e.nodes ?? []) {
		if (n.type !== "decl") continue;
		let e = n.prop.trim(), r = n.value.trim(), i = t.propertyValues.get(e) ?? /* @__PURE__ */ new Set();
		i.add(r), t.propertyValues.set(e, i), Vh.test(r) && t.resetValueUsages.push({
			property: e,
			value: r,
			span: Mh(n)
		});
	}
}
function Um(e, t, n) {
	let r = e.name.toLowerCase();
	if ([
		"scope",
		"media",
		"container",
		"supports"
	].includes(r) && e.nodes && wl(e.nodes, n)) {
		let n = Mh(e), i = {
			prelude: e.params,
			...n ? { span: n } : {}
		};
		r === "scope" ? t.scopeOccurrences.push(i) : r === "media" ? t.mediaOccurrences.push(i) : r === "container" ? t.containerOccurrences.push(i) : r === "supports" && t.supportsOccurrences.push(i);
	}
	Km(e, t);
}
function Wm(e, t) {
	for (let n of e.params.split(",")) {
		let r = n.trim();
		r && Vm(t, R("layer", r), e);
	}
}
function Gm(e) {
	if (e.name === "property") return R("property", e.params.trim());
	if (e.name === "function") {
		let t = Bh.exec(e.params.trim());
		return t ? R("function", t[1]) : void 0;
	}
	if (e.name === "keyframes") return R("animation", e.params.trim());
	if (e.name === "container" || e.name === "supports" || e.name === "media") return R("condition", `${e.name}:${e.params.trim()}`);
}
function Km(e, t) {
	if (e.name === "property") {
		let n = e.nodes?.find((e) => e.type === "decl" && e.prop === "syntax"), r = n && Mh(n);
		t.cssPropertyRegistrations.set(e.params.trim(), {
			...xu(e),
			...r ? { syntaxSpan: r } : {}
		});
	}
	if (e.name === "layer") {
		Wm(e, t);
		return;
	}
	let n = Gm(e);
	n && Vm(t, n, e);
}
function qm(e, t, n, r, i = !1, a, o = !1) {
	for (let s of e) s.type === "rule" ? Ym(s, t, n, r, i, a, o) : s.type === "atrule" && Xm(s, t, n, r, i, a, o);
}
function Jm(e, t, n) {
	if (t.entry.kind === "utility" && t.entry.global) for (let r of e.selectors) for (let i of n.standaloneModifiersIn(r)) Vm(t, R("modifier", i.name), e);
}
function Ym(e, t, n, r, i, a, o) {
	if (Im(e, t, n, r, a), !i && !o && Jm(e, t, r), Hm(e, t), e.nodes === void 0) return;
	let s = e.selectors.every((e) => a === V(n) && Dl(e) || Lm(e, t, n, r, a) !== void 0) ? V(n) : void 0;
	qm(e.nodes, t, n, r, !0, s, o);
}
function Xm(e, t, n, r, i, a, o) {
	if (Um(e, t, i), !e.nodes) return;
	let s = e.name === "scope", c = s ? El(Tl(e.params), V(n)) ? V(n) : void 0 : a;
	qm(e.nodes, t, n, r, i, c, o || s);
}
function Zm(e, t, n) {
	let r = t.toString(), i = n ?? new j(), a = nc(r, i), { modifierLines: o, partLines: s } = Qf(t.text, Mh(t)?.start.line ?? 1), c = Mh(t), l = c?.start, u = Nn(r, a.blocks);
	return {
		entry: e,
		rootSelector: a.fullSelector,
		ownScopeEligible: !a.selectorHasCombinator,
		span: c,
		docCommentSpan: c,
		...u && l ? { docPreludeSpan: {
			start: Rf(r, u.start, l),
			end: Rf(r, u.end, l)
		} } : {},
		authoredDocTags: Zf(a, r, l, i),
		memberSpans: /* @__PURE__ */ new Map(),
		cssPropertyRegistrations: /* @__PURE__ */ new Map(),
		scopeOccurrences: [],
		mediaOccurrences: [],
		containerOccurrences: [],
		supportsOccurrences: [],
		authoredModifiers: new Set(a.modifiers.keys()),
		authoredParts: new Map([...a.parts.keys()].map((e) => [e, a.partSelectors.get(e) ?? `.${e}`])),
		authoredShadowParts: new Set(a.cssParts.keys()),
		authoredModifierLines: o,
		authoredPartLines: s,
		selectorText: "",
		selectorSources: [],
		propertyValues: /* @__PURE__ */ new Map(),
		resetValueUsages: []
	};
}
function Qm(e, t, n) {
	return {
		entry: e,
		...$m(t),
		...eh(t, n),
		...nh(t),
		...th(t)
	};
}
function $m(e) {
	return {
		span: e?.span,
		docCommentSpan: e?.docCommentSpan,
		docPreludeSpan: e?.docPreludeSpan,
		authoredDocTags: e?.authoredDocTags,
		selectorSources: e?.selectorSources,
		ruleSpan: e?.ruleSpan,
		memberSpans: e?.memberSpans ?? /* @__PURE__ */ new Map()
	};
}
function eh(e, t) {
	return !e || t ? {} : {
		scopeOccurrences: e.scopeOccurrences,
		mediaOccurrences: e.mediaOccurrences,
		containerOccurrences: e.containerOccurrences,
		supportsOccurrences: e.supportsOccurrences
	};
}
function th(e) {
	return {
		selectorText: e?.selectorText ?? "",
		propertyValues: e?.propertyValues ?? /* @__PURE__ */ new Map(),
		resetValueUsages: e?.resetValueUsages ?? [],
		cssPropertyRegistrations: e?.cssPropertyRegistrations ?? /* @__PURE__ */ new Map()
	};
}
function nh(e) {
	return {
		authoredModifiers: e?.authoredModifiers ?? /* @__PURE__ */ new Set(),
		authoredParts: e?.authoredParts ?? /* @__PURE__ */ new Map(),
		authoredShadowParts: e?.authoredShadowParts ?? /* @__PURE__ */ new Set(),
		authoredModifierLines: e?.authoredModifierLines ?? /* @__PURE__ */ new Map(),
		authoredPartLines: e?.authoredPartLines ?? /* @__PURE__ */ new Map()
	};
}
function rh(e) {
	return Map.groupBy(e, (e) => e.name);
}
function ih(e, t, n, r, i) {
	if (e.type !== "comment" || !qd(e, t)) return;
	let a = ei(e.toString(), i);
	if (!a) return;
	let o = n.get(a)?.shift();
	if (!o) return;
	let s = Zm(o, e, i);
	return r.set(o, s), s;
}
function ah(e, t, n, r, i) {
	let a = rh(n), o = /* @__PURE__ */ new Map(), s = Sd(e, (e) => qd(e, t) ? ei(e.toString(), i) : void 0);
	for (let e of s) {
		let n = ih(e.comment, t, a, o, i);
		n && qm(e.nodes, n, n.entry.className, r);
	}
	return o;
}
function oh(e, t = {}) {
	let n = t.configuration?.modifierConvention ?? t.modifierConvention, r = new La($t(n)), { entries: i, partNames: a } = Zd(e, {
		configuration: t.configuration,
		modifierConvention: n,
		parse: t.parse,
		fileName: t.file,
		deferInheritance: t.deferInheritance
	}), o = (t.parse ?? ie)(ps(e)), s = ah(o, e, i, r, t.configuration), c = sh(o), l = i.map((e, n) => ({
		...Qm(e, s.get(e), !!t.parse),
		stylesheetPropertyRegistrations: c,
		cssPartNames: a[n]
	})), u = /* @__PURE__ */ new Map();
	o.walkAtRules("property", (e) => {
		let t = e.params.trim();
		e.walkDecls("initial-value", (e) => {
			u.set(t, e.value);
		});
	}), o.walkDecls((e) => {
		e.prop.startsWith("--") && u.set(e.prop, e.value);
	});
	let d = t.configuration?.globalPrecedence ?? "base", f = new Hh(l, t.file, r, u, d, t.configuration?.releaseStageNames);
	return ch(f), f;
}
function sh(e) {
	let t = /* @__PURE__ */ new Map();
	return e.walkAtRules("property", (e) => {
		let n = e.params.trim(), r = qr(n), i = r?.prefixed && r.authoredName === n ? r.canonicalName : n;
		t.set(i, xu(e));
	}), t;
}
function ch(e) {
	let t = { workspace: {
		complete: !0,
		sources: [{ index: e }]
	} };
	for (let n of e.records) for (let r of n.authoredDocTags ?? []) {
		let i = r.prose?.text.trim();
		if (!i) continue;
		let a = lh(e, n, r, t);
		a.length === 1 && (a[0].description = i);
	}
}
function lh(e, t, n, r) {
	if (dh(n)) {
		let i = fh(e, t, n, r);
		return i ? uh(t.entry.scopes, i.prelude, hc, (e) => e.prelude) : [];
	}
	if (!ph(n)) return [];
	let i = mh(t, n, r);
	if (!i) return [];
	let a = n.canonicalName;
	return uh(t.entry.conditions.filter((e) => e.type === a), i.prelude, (e) => a === "supports" ? el(e) : ml(e, a), (e) => e.containerName ? `${e.containerName} ${e.query}` : e.query, a);
}
function uh(e, t, n, r, i) {
	let a = n(t);
	if (a.status !== "valid") return [];
	let o = [];
	for (let t of e) {
		let e = n(r(t));
		if (e.status !== "valid") return [];
		if (e.key === a.key) o.push(t);
		else if (hl(e, a, i)) return [];
	}
	return o;
}
function dh(e) {
	return e.canonicalName === "scope" && e.known && e.enabled && e.hasDivider;
}
function fh(e, t, n, r) {
	if (!n.argument.trim()) return e.recordsForName(t.entry.name).filter(({ entry: e }) => e.kind === t.entry.kind).length === 1 && t.scopeOccurrences?.length === 1 ? t.scopeOccurrences[0] : void 0;
	let i = Np({
		scope: { kind: "workspace" },
		name: t.entry.name,
		kind: t.entry.kind,
		member: {
			kind: "scope",
			subject: n.argument
		}
	}, r);
	return i.status === "resolved" && i.candidate.record.record === t ? i.candidate.occurrence : void 0;
}
function ph(e) {
	return (e.canonicalName === "container" || e.canonicalName === "media" || e.canonicalName === "supports") && e.known && e.enabled && e.hasDivider;
}
function mh(e, t, n) {
	let r = {
		scope: { kind: "workspace" },
		name: e.entry.name,
		kind: e.entry.kind,
		member: {
			kind: t.canonicalName,
			subject: t.argument
		}
	}, i = t.canonicalName === "container" ? Fp(r, n) : t.canonicalName === "media" ? Pp(r, n) : Ip(r, n);
	return i.status === "resolved" && i.candidate.record.record === e ? i.candidate.occurrence : void 0;
}
function hh(e) {
	let t = e.workspace.sources.flatMap((t) => t.index.records.map((n) => ({
		record: n,
		source: t,
		lookup: e
	})));
	for (let [n, r] of e.providers ?? []) {
		let i = {
			workspace: r,
			providers: e.providers
		};
		for (let e of r.sources) for (let r of e.index.records) t.push({
			record: r,
			source: e,
			providerId: n,
			lookup: i
		});
	}
	return t;
}
function gh(e, t, n) {
	let r = e.authoredDocTags?.filter((e) => e.canonicalName === t && e.known && e.enabled).flatMap((e) => {
		let n = e.headerMetadata.find((t) => t.tag === "restricted" && t.closed && t.start > 0 && e.headerText[t.start - 1].trim() === "" && e.headerText.slice(t.end).trim() === ""), r = Qi(e.headerText.slice(e.name.length + 1, n?.start).trim());
		return !r || t === "memberOf" && r.length !== 1 ? [] : r.map((t) => ({
			name: t,
			span: e.span
		}));
	});
	return !r || r.length !== n.length || r.some((e, t) => e.name !== n[t]) ? [] : r.map((e) => e.span);
}
function _h(e, t) {
	let n = A(e);
	return !n.ok || n.reference.member ? { status: "invalid" } : z(n.reference, t);
}
function vh(e) {
	let { entry: t } = e.record, n = e.record.authoredDocTags?.some((e) => e.canonicalName === "memberOf" && e.known && e.enabled), r = t.memberOfDeclarations ?? (t.memberOf && (n || !e.record.authoredDocTags) ? [t.memberOf] : []), i = t.memberDeclarations ?? t.members?.map((e) => ({
		name: e,
		private: !1
	})) ?? [], a = gh(e.record, "memberOf", r.map((e) => e.component)), o = gh(e.record, "member", i.map((e) => e.name)), s = (t, n, r, i) => ({
		side: t,
		owner: e.record,
		target: n,
		restricted: r,
		...e.source.sourceKey ? { sourceKey: e.source.sourceKey } : {},
		...e.providerId ? { providerId: e.providerId } : {},
		...i ? { span: i } : {},
		resolution: _h(n, e.lookup)
	});
	return [...r.map((e, t) => s("child", e.component, e.private, a[t])), ...i.map((e, t) => s("parent", e.name, e.private, o[t]))];
}
function yh(e, t, n) {
	let r = e.get(t) ?? [];
	r.push(n), e.set(t, r);
}
function bh(e) {
	let { resolution: t } = e;
	return t.status === "resolved" ? /* @__PURE__ */ new Set([t.candidate.record]) : t.status === "ambiguous" || t.status === "unavailable" ? new Set(t.candidates.map((e) => e.record)) : /* @__PURE__ */ new Set();
}
function xh(e) {
	let t = {
		own: /* @__PURE__ */ new Map(),
		inbound: /* @__PURE__ */ new Map()
	};
	for (let n of e) if (n.side === "child") yh(t.own, n.owner, n);
	else for (let e of bh(n)) yh(t.inbound, e, n);
	return t;
}
function Sh(e, t, n) {
	let r = [...e][0], i = [...t][0];
	return t.size > 1 || r !== void 0 && [...t].some((e) => e !== r) ? n.conflicts === "prefer-child" && r !== void 0 ? {
		parent: r,
		conflict: !0
	} : n.conflicts === "prefer-unique-parent" && t.size === 1 ? {
		parent: i,
		conflict: !0
	} : { conflict: !0 } : {
		parent: r ?? i,
		conflict: !1
	};
}
function Ch(e) {
	let { name: t } = e.record.entry, n = t.lastIndexOf(".");
	if (!(n < 1)) return z({
		scope: { kind: "workspace" },
		name: t.slice(0, n)
	}, e.lookup);
}
function wh(e, t, n, r, i, a) {
	if (!r || t.some((e) => e.resolution.status === "unavailable") || e.some((e) => e.resolution.status === "unavailable" && !e.resolution.reason)) return {
		status: "unresolved",
		reason: "incomplete",
		claims: n
	};
	if (t.some((e) => e.resolution.status === "ambiguous")) return {
		status: "unresolved",
		reason: "conflict",
		claims: n
	};
	if (e.some((e) => e.resolution.status !== "resolved") || i && e.length === 0 || a) return {
		status: "unresolved",
		reason: "invalid",
		claims: n
	};
}
function Th(e, t) {
	if (e?.status === "ambiguous") return {
		status: "unresolved",
		reason: "conflict",
		claims: t
	};
	if (e?.status === "unavailable") return {
		status: "unresolved",
		reason: "incomplete",
		claims: t
	};
}
function Eh(e, t, n, r, i, a) {
	let o = [...n, ...r], s = o.length === 0 && !i, c = s ? Ch(e) : void 0, l = Th(c, o);
	if (l) return l;
	let u = t.parent ?? (c?.status === "resolved" ? c.candidate.record : void 0);
	return u ? Oh(u, n, r, o, s, t.conflict, a) : {
		status: "none",
		claims: o
	};
}
function Dh(e, t, n, r) {
	let i = e.record, a = t.own.get(i) ?? [], o = t.inbound.get(i) ?? [], s = [...a, ...o], c = i.authoredDocTags?.some((e) => e.canonicalName === "memberOf" && e.known && e.enabled), l = wh(a, o, s, n, c, i.entry.memberOfInvalid);
	if (l) return l;
	let u = new Set(a.flatMap((e) => e.resolution.status === "resolved" ? [e.resolution.candidate.record] : []));
	if (u.size > 1) return {
		status: "unresolved",
		reason: "conflict",
		claims: s
	};
	let d = Sh(u, new Set(o.map((e) => e.owner)), r);
	return d.conflict && !d.parent ? {
		status: "unresolved",
		reason: "conflict",
		claims: s
	} : Eh(e, d, a, o, c, r);
}
function Oh(e, t, n, r, i, a, o) {
	let s = n.filter((t) => t.owner === e), c = t.filter((t) => t.resolution.status === "resolved" && t.resolution.candidate.record === e), l = c.some((e) => e.restricted), u = s.some((e) => e.restricted), d = c.length > 0 && s.length > 0;
	return {
		status: "resolved",
		parent: e,
		restricted: l || u,
		implied: i,
		reciprocal: d,
		missingReciprocity: !i && !d && o.reciprocity === "require",
		conflict: a,
		restrictionMismatch: d && l !== u,
		claims: r
	};
}
function kh(e, t = {}) {
	let n = hh(e), r = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set();
	for (let { record: e } of n) r.has(e) && i.add(e), r.add(e);
	let a = xh(n.flatMap((e) => vh(e)).map((e) => e.resolution.status !== "resolved" || !i.has(e.resolution.candidate.record) ? e : {
		...e,
		resolution: {
			status: "unavailable",
			candidates: [e.resolution.candidate]
		}
	}));
	return new Map(n.map((e) => {
		let n = Dh(e, a, e.lookup.workspace.complete, t);
		return i.has(e.record) || n.status === "resolved" && i.has(n.parent) ? [e.record, {
			status: "unresolved",
			reason: "incomplete",
			claims: n.claims
		}] : [e.record, n];
	}));
}
var Ah, jh, V, Mh, Nh, Ph, Fh, Ih, Lh, Rh, zh, Bh, Vh, Hh;
function Uh() {
	return (Uh = t((() => {
		bf(), mt(), es(), Gs(), ae(), Ah = /* @__PURE__ */ e(oe(), 1), Cl(), Pf(), jh = /^@(?<kind>modifier|part)\s(?<text>[\s\S]*)$/u, V = (e) => e.startsWith(".") ? e.slice(1) : e, Mh = (e) => {
			let { source: t } = e;
			if (!t?.start) return;
			let n = t.end ?? t.start;
			return {
				start: {
					line: t.start.line,
					column: t.start.column
				},
				end: {
					line: n.line,
					column: n.column
				}
			};
		}, Nh = {
			modifier: /* @__PURE__ */ new WeakMap(),
			part: /* @__PURE__ */ new WeakMap(),
			wrapper: /* @__PURE__ */ new WeakMap(),
			state: /* @__PURE__ */ new WeakMap(),
			"pseudo-element": /* @__PURE__ */ new WeakMap()
		}, Ph = /* @__PURE__ */ new WeakMap(), Fh = /* @__PURE__ */ new WeakMap(), Ih = /* @__PURE__ */ new WeakMap(), Lh = /* @__PURE__ */ new WeakMap(), Rh = new RegExp(ut, "gu"), zh = new RegExp(ct, "gu"), Bh = Ne, Vh = /\b(?:unset|initial|inherit|revert|revert-layer)\b/u, Hh = class {
			file;
			records;
			matcher;
			customPropertyValues;
			globalPrecedence;
			releaseStages;
			byName = /* @__PURE__ */ new Map();
			allByName = /* @__PURE__ */ new Map();
			byClass = /* @__PURE__ */ new Map();
			constructor(e, t, n, r = /* @__PURE__ */ new Map(), i = "base", a = za) {
				this.records = e, this.file = t, this.matcher = n ?? new La(Na), this.customPropertyValues = r, this.globalPrecedence = i, this.releaseStages = new Set(a);
				for (let t of e) {
					this.byName.set(t.entry.name, t);
					let e = this.allByName.get(t.entry.name);
					e ? e.push(t) : this.allByName.set(t.entry.name, [t]), this.byClass.set(V(t.entry.className), t);
				}
			}
			resolveCustomProperty(e) {
				let t = this.customPropertyValues.get(e);
				if (t === void 0) return {};
				let n = $f(t, this.customPropertyValues, /* @__PURE__ */ new Set([e]));
				return {
					declared: t,
					resolved: n === t ? void 0 : n
				};
			}
			get entries() {
				return this.records.map((e) => e.entry);
			}
			componentForClass(e) {
				return this.byClass.get(V(e))?.entry;
			}
			recordInfo(e) {
				return this.byName.get(e);
			}
			recordsForName(e) {
				return [...this.allByName.get(e) ?? []];
			}
			modifiersFor(e) {
				return this.byName.get(e)?.entry.modifiers ?? [];
			}
			partsFor(e) {
				return this.byName.get(e)?.entry.parts ?? [];
			}
			shadowPartsFor(e) {
				return this.byName.get(e)?.entry.shadowParts ?? [];
			}
			customPropertiesFor(e) {
				return this.byName.get(e)?.entry.cssPropertiesDeclared ?? [];
			}
			functionsFor(e) {
				return this.byName.get(e)?.entry.functions ?? [];
			}
			statesFor(e) {
				return this.byName.get(e)?.entry.states ?? [];
			}
			conditionsFor(e) {
				return this.byName.get(e)?.entry.conditions ?? [];
			}
			animationsFor(e) {
				return this.byName.get(e)?.entry.animations ?? [];
			}
			structureFor(e) {
				return this.byName.get(e)?.entry.structure;
			}
			structureVariantsFor(e) {
				return this.byName.get(e)?.entry.structureVariants;
			}
			modifierFor(e, t) {
				let n = this.matcher.normalizeMember(t), r = (e) => {
					let t = e.selector ? Vr(e.selector).name : e.name;
					return this.matcher.matchesModifier(this.matcher.normalizeMember(t), n);
				}, i = this.byClass.get(V(e))?.entry.modifiers.find(r), a;
				for (let e of this.records) if (e.entry.global && (a = e.entry.modifiers.find(r))) break;
				return this.globalPrecedence === "global" ? a ?? i : i ?? a;
			}
			isModifier(e, t) {
				return this.modifierFor(e, this.matcher.normalizeMember(t)) !== void 0;
			}
			deprecationOf(e, t) {
				return this.modifierFor(e, this.matcher.normalizeMember(t))?.deprecated;
			}
			aliasOf(e, t) {
				return this.modifierFor(e, this.matcher.normalizeMember(t))?.alias;
			}
			allCustomProperties() {
				return this.records.flatMap((e) => e.entry.cssPropertiesDeclared.map((t) => ({
					property: t,
					record: e.entry.name
				})));
			}
			allFunctions() {
				return this.records.flatMap((e) => e.entry.functions.map((t) => ({
					fn: t,
					record: e.entry.name
				})));
			}
			location(e, t = "record") {
				let n = this.byName.get(e);
				if (!n) return;
				let r;
				return r = t === "record" ? n.ruleSpan ?? n.span : n.memberSpans.get(t), r ? {
					file: this.file,
					span: r
				} : void 0;
			}
			toManifest() {
				return {
					version: 1,
					file: this.file,
					entries: this.entries
				};
			}
		}, new RegExp(rt, "gu");
	})))();
}
// packages/providers/dist/highlighting-9e0bd7df.mjs
function Wh(e, t) {
	return Ng.get(e)?.has(t) ?? !1;
}
function Gh(e) {
	return {
		conflicts: e?.membership?.conflicts ?? Fg.membership.conflicts,
		reciprocity: e?.membership?.reciprocity ?? Fg.membership.reciprocity
	};
}
function Kh(e) {
	return {
		values: { allowInherit: e?.values?.allowInherit ?? Fg.values.allowInherit },
		sealed: { mode: e?.sealed?.mode ?? Fg.sealed.mode },
		membership: Gh(e),
		...qh(e)
	};
}
function qh(e) {
	return {
		tagOrder: e?.tagOrder ?? Fg.tagOrder,
		propertyNameForm: e?.propertyNameForm ?? Fg.propertyNameForm,
		propertyNamespaces: e?.propertyNamespaces ?? Fg.propertyNamespaces,
		sinceFormat: e?.sinceFormat ?? Fg.sinceFormat
	};
}
function Jh(e, t) {
	for (let n of Object.keys(e)) if (!Object.hasOwn(Pg, n)) throw TypeError(`Unknown rule ${JSON.stringify(n)} in ${t}.`);
}
function Yh(e) {
	let t = { ...Pg }, n = /* @__PURE__ */ new Set();
	if (!e) return Ng.set(t, n), t;
	Jh(e, "rules");
	for (let [r, i] of Object.entries(e)) if (i !== void 0) {
		if (i !== "off" && i !== "warn" && i !== "error") throw TypeError(`Invalid severity for rule ${JSON.stringify(r)}: ${JSON.stringify(i)}.`);
		n.add(r), t[r] = i;
	}
	return Ng.set(t, n), t;
}
function Xh(e) {
	if (e !== void 0 && e !== "") return Object.hasOwn(Lg, e) ? Lg[e] : new RegExp(e, "u");
}
function Zh(e) {
	return {
		component: Xh(e?.component),
		part: Xh(e?.part)
	};
}
function Qh(e) {
	let t = [], n = -1, r = 0;
	for (let i = 0; i < e.length; i++) {
		let a = e[i];
		r === 0 && tg(a) ? (n !== -1 && t.push({
			start: n,
			end: i
		}), n = -1) : (n === -1 && (n = i), r = eg(a, r));
	}
	return n !== -1 && t.push({
		start: n,
		end: e.length
	}), t;
}
function $h(e) {
	let t = Qh(e), n = t.findIndex(({ start: t, end: n }) => e.slice(t, n) === "--");
	return n === -1 ? t : t.slice(0, n + 1);
}
function eg(e, t) {
	return e === "(" ? t + 1 : e === ")" && t > 0 ? t - 1 : t;
}
function tg(e) {
	return e === "," || Bg.test(e);
}
function ng(e) {
	let t = [];
	return s(e, (n, r, i) => {
		if (n !== 25) return;
		let a = [...e.slice(r, i).matchAll(Rg)][0];
		a?.index === 0 && t.push({
			start: r,
			match: a
		});
	}), t;
}
function rg(e, t = !1) {
	let n = [];
	for (let { start: r, match: i } of ng(e)) {
		let e = i.indices?.[1], a = i.indices?.[2];
		if (!e || !a) throw Error("Missing directive source offsets");
		n.push({
			start: r + e[0] - 7,
			end: r + e[1],
			role: "directive"
		});
		let o = i[2].search(zg), s = o < 0 ? i[2] : i[2].slice(0, o);
		for (let e of $h(s)) {
			let i = r + a[0], o = s.slice(e.start, e.end);
			n.push(...ig(o, i + e.start, t));
		}
	}
	return n;
}
function ig(e, t, n) {
	let r = e.indexOf("(");
	return n && r !== -1 ? ag(e, t, r) : [{
		start: t,
		end: t + e.length,
		role: "directiveRule"
	}];
}
function ag(e, t, n) {
	let r = [];
	n > 0 && r.push({
		start: t,
		end: t + n,
		role: "directiveRule"
	});
	let i = e.endsWith(")") ? e.length - 1 : e.length, a = n + 1;
	for (let o of e.slice(n + 1, i).split(",")) {
		let e = o.trim();
		if (e) {
			let n = t + a + o.indexOf(e);
			r.push({
				start: n,
				end: n + e.length,
				role: "directiveTag"
			});
		}
		a += o.length + 1;
	}
	return r;
}
function og(e, t, n) {
	let r = t.text.slice(n), i = {
		text: r,
		dot: void 0,
		bracketStart: void 0,
		brackets: 0,
		consume: (r, i, a) => {
			for (let o of hg(t, n + r, n + i)) e.push({
				...o,
				role: a,
				tag: "structure"
			});
		}
	};
	s(r, (e, t, n) => sg(i, e, t, n)), i.bracketStart !== void 0 && i.consume(i.bracketStart, r.length, "structureSelector");
}
function sg(e, t, n, r) {
	let { text: i } = e;
	e.brackets > 0 ? cg(e, t, r) : lg(e, t, n, r) || (t === 9 && i[n] === "." ? e.dot = n : t === 19 ? (e.bracketStart = n, e.brackets = 1) : t === 4 ? e.consume(n, r, "structureSelector") : t === 3 ? e.consume(n, r, "structureAtRule") : ug(t) && e.consume(n, r, "structurePunctuation"));
}
function cg(e, t, n) {
	t === 19 && e.brackets++, t === 20 && (e.brackets--, e.brackets === 0 && e.bracketStart !== void 0 && (e.consume(e.bracketStart, n, "structureSelector"), e.bracketStart = void 0));
}
function lg(e, t, n, r) {
	let { dot: i } = e;
	return i === void 0 || (e.dot = void 0, t !== 1 || n !== i + 1) ? !1 : (e.consume(i, r, "structureSelector"), !0);
}
function ug(e) {
	return e === 23 || e === 24;
}
function dg(e, t, n, r, i, a) {
	let o = qs(t, i), s = [...n, ...fr(t, n, i)], c = [.../* @__PURE__ */ new Set([...o.flatMap((e) => [e.start, e.end]), ...s.flatMap((e) => [e.start, e.end])])].toSorted((e, t) => e - t);
	for (let t = 0; t + 1 < c.length; t++) {
		let n = c[t], i = c[t + 1];
		if (fg(s, n, i)) continue;
		let l = pg(o, n, i);
		if (l !== void 0) for (let t of r(n, i)) e.push({
			...t,
			role: "markdown",
			tag: a,
			markdownKind: l.kind
		});
	}
}
function fg(e, t, n) {
	return e.some((e) => t < e.end && n > e.start);
}
function pg(e, t, n) {
	return e.filter((e) => t >= e.start && n <= e.end).toSorted((e, t) => t.depth - e.depth)[0];
}
function mg(e, t) {
	let n = e.segments.find((e) => t >= e.sourceStart && t < e.sourceStart + e.length);
	if (!n) throw Error("Prose start is outside its source-mapped block");
	return n.textStart + t - n.sourceStart;
}
function hg(e, t, n) {
	return e.segments.flatMap((r) => {
		let i = Math.max(t, r.textStart), a = Math.min(n, r.textStart + r.length);
		for (; a > i && (e.text[a - 1] === "\r" || e.text[a - 1] === "\n");) a--;
		return i < a ? [Pn(e, i, a)] : [];
	});
}
function gg(e, t, n, r, i, a) {
	for (let o of t(n, r)) e.push({
		...o,
		role: i,
		tag: a
	});
}
function _g(e, t, n, r) {
	gg(e, n, r.start, r.start + 1, "inlinePunctuation", r.tag), gg(e, n, r.start + 1, r.nameEnd, "inlineTag", r.tag);
	let i = r.nameEnd, a = r.closed ? r.end - 1 : r.end;
	for (; i < a && t[i].trim() === "";) i++;
	i < a && gg(e, n, i, a, "inlineContent", r.tag), r.closed && gg(e, n, r.end - 1, r.end, "inlinePunctuation", r.tag);
}
function vg(e, t, n, r, i, a) {
	for (let t of n) gg(e, r, t.start, t.end, "code", a);
	for (let a of fr(t, n, i)) _g(e, t, r, a);
}
function yg(e, t = new j()) {
	let n = tc(e, t), r = n.blocks.length === 0 ? xg(e, t) : [];
	for (let [i, a] of n.blocks.entries()) Cg(r, e, n, i, a, t);
	for (let t of e.matchAll(Ug)) {
		let n = t.index, i = n + t[0].length, a = e[n - 1];
		a && (a === "\\" || Be.test(a)) || r.some((e) => e.start < i && e.end > n) || r.push({
			start: n,
			end: i,
			role: "property",
			tag: ""
		});
	}
	return r.toSorted((e, t) => e.start - t.start);
}
function bg(e, t) {
	let n = [];
	return s(e, (r, i, a) => {
		if (r === 25 && e.startsWith("/**", i)) for (let r of yg(e.slice(i, a), t)) n.push({
			...r,
			start: r.start + i,
			end: r.end + i
		});
	}), n;
}
function xg(e, t) {
	let n = [];
	return vg(n, e, t.proseModeFor("remarks") === "plain" ? Yn(e) : Ks(e, t), (t, n) => Sg(e, t, n), t, ""), n;
}
function Sg(e, t, n) {
	let r = [], i = t;
	for (let a = t; a < n; a++) (e[a] === "\r" || e[a] === "\n") && (i < a && r.push({
		start: i,
		end: a
	}), i = a + 1);
	return i < n && r.push({
		start: i,
		end: n
	}), r;
}
function Cg(e, t, n, r, i, a) {
	let o = Vg.exec(i.text);
	if (!o) return;
	let s = a.tryGetTagDefinition(o[1]);
	if (!s || !a.isTagSupported(s) || s.syntaxKind === "inline") return;
	e.push({
		start: i.start,
		end: i.start + o[0].length,
		role: "blockTag",
		tag: s.canonicalName
	});
	let c = n.blocks[r + 1]?.start ?? t.length, l = n.prose.find((e) => e.span.start >= i.start && e.span.start < c), u = l && l.text ? mg(i, l.span.start) : i.text.length, d = Tg(i, s.canonicalName);
	wg(e, i, o[0].length, l, a, s), jg(e, i, o[0].length, u, d, l, a, s.canonicalName), s.canonicalName === "structure" && og(e, i, d);
}
function wg(e, t, n, r, i, a) {
	let o = a.canonicalName;
	r ? Eg(e, t, n, r, i, o) : (a.syntaxKind === "record" || Wg.has(o)) && Dg(e, t, n, Hg.exec(t.text)?.index ?? t.text.length, i, o);
}
function Tg(e, t) {
	if (t !== "structure") return e.text.length;
	let n = Hg.exec(e.text);
	return n ? n.index + n[0].length : e.text.length;
}
function Eg(e, t, n, r, i, a) {
	let o = r.header.length;
	Dg(e, t, n, o, i, a), Ag(e, t, o, o + 1, "divider", a);
}
function Dg(e, t, n, r, i, a) {
	let o = t.text.slice(n, r), s = ar(o, i), c = fr(o, [], i);
	for (let r of s) c.some((e) => e.start === r.start) || _g(e, o, (e, r) => hg(t, n + e, n + r), r);
	let l = 0;
	for (let r of [...s, {
		start: o.length,
		end: o.length
	}]) {
		let i = Og(o, l, r.start), s = kg(o, i, r.start);
		Ag(e, t, n + i, n + s, "argument", a), l = r.end;
	}
}
function Og(e, t, n) {
	let r = t;
	for (; r < n && e[r].trim() === "";) r++;
	return r;
}
function kg(e, t, n) {
	let r = n;
	for (; r > t && e[r - 1].trim() === "";) r--;
	return r;
}
function Ag(e, t, n, r, i, a) {
	for (let o of hg(t, n, r)) e.push({
		...o,
		role: i,
		tag: a
	});
}
function jg(e, t, n, r, i, a, o, s) {
	let c = a ? [{
		text: t.text.slice(n, r),
		offset: n
	}, {
		text: a.text,
		offset: r,
		mode: a.mode
	}] : [{
		text: t.text.slice(n, i),
		offset: n
	}];
	for (let n of c) Mg(e, t, n, o, s);
}
function Mg(e, t, n, r, i) {
	let a = n.mode === "markdown" ? Ks(n.text, r) : Yn(n.text), o = (e, r) => hg(t, n.offset + e, n.offset + r);
	vg(e, n.text, a, o, r, i), n.mode === "markdown" && dg(e, n.text, a, o, r, i);
}
var Ng, Pg, Fg, Ig, Lg, Rg, zg, Bg, Vg, Hg, Ug, Wg;
function Gg() {
	return (Gg = t((() => {
		as(), es(), Pf(), mt(), u(), Ng = /* @__PURE__ */ new WeakMap(), Pg = is, Fg = {
			values: { allowInherit: !1 },
			sealed: { mode: "strict" },
			tagOrder: [],
			propertyNameForm: "either",
			propertyNamespaces: [],
			sinceFormat: "any",
			membership: {
				conflicts: "unresolved",
				reciprocity: "infer"
			}
		}, Ig = [
			"summary",
			"deprecated",
			"remarks",
			"accessibility",
			"modifiers",
			"parts",
			"shadowParts",
			"pseudoElements",
			"states",
			"customProperties",
			"functions",
			"slots",
			"animations",
			"layers",
			"conditions",
			"see",
			"todos",
			"structure",
			"examples"
		], Lg = {
			pascalCase: /^[A-Z][0-9A-Za-z]*$/u,
			camelCase: /^[a-z][0-9A-Za-z]*$/u,
			lowercase: /^[a-z][a-z0-9-]*$/u
		}, Rg = /\/\*\s*cssdoc-(?<kind>(?:disable-next-line|disable-line|disable|enable|expect-error)\b)(?<rules>(?:[^*]|\*(?!\/))*)\*\//dgu, zg = /\s-\s/u, Bg = /\s/u, new Set(rs), Vg = Fe, Hg = E, Ug = new RegExp(pt, "gu"), Wg = /* @__PURE__ */ new Set([
			"selector",
			"modifier",
			"part",
			"wrapper",
			"csspart",
			"cssstate",
			"property",
			"pseudo",
			"slot",
			"token",
			"member",
			"memberOf",
			"ref"
		]);
	})))();
}
// packages/providers/dist/index.mjs
function Kg(e, t) {
	let n = e.length - t.length;
	if (Math.abs(n) > 1 || e === t) return !1;
	let r = 0;
	for (; r < e.length && r < t.length && e[r] === t[r];) r++;
	return e.slice(r + Number(n >= 0)) === t.slice(r + Number(n <= 0));
}
function qg(e, t) {
	let n = e.slice(1, -1);
	if (!Jy.has(n)) {
		let e = xt.find((e) => Kg(n, e));
		return `Unknown syntax component <${n}>.${e ? ` Did you mean <${e}>?` : ""}`;
	}
	if (n === "transform-list" && t) return "<transform-list> cannot have a multiplier.";
}
function Jg(e) {
	if (e === "*") return "The universal syntax \"*\" must appear alone.";
	let t;
	r(e, (n, r, i) => {
		let a = e.slice(r, i);
		n === 9 && i === e.length && (a === "+" || a === "#") && (t = a);
	});
	let n = t ? e.slice(0, -1) : e;
	if (n.startsWith("<") && n.endsWith(">")) return qg(n, t);
	if (!Dr(n)) return `Invalid syntax component ${JSON.stringify(e)}.`;
	if (Yy.has(h(n).toLowerCase())) return `Reserved keyword ${JSON.stringify(n)} cannot be a syntax component.`;
}
function Yg(e) {
	let t = e.trim();
	if (t === "*") return;
	if (!t) return "The syntax string is empty.";
	let n = [], i = 0;
	r(t, (e, r, a) => {
		e === 9 && t.slice(r, a) === "|" && (n.push(t.slice(i, r).trim()), i = a);
	}), n.push(t.slice(i).trim());
	for (let e of n) {
		let t = Jg(e);
		if (t) return t;
	}
}
function Xg(e) {
	let t = $y.get(e);
	if (t !== void 0) return t;
	let n;
	try {
		n = Qy.fork({ properties: { [Zy]: e } }).lexer;
	} catch {
		n = null;
	}
	return $y.set(e, n), n;
}
function Zg(e) {
	let t;
	try {
		t = c(e, { context: "value" });
	} catch {
		return null;
	}
	let n = [];
	return f(t, (e) => {
		e.type === "Function" && n.push(h(e.name).toLowerCase());
	}), n;
}
function Qg(e, t, n) {
	return Qe.test(t) || n.some((t) => e2.has(t) || !e.getType(`${t}()`));
}
function $g(e, t) {
	if (!e || e === "*" || Yg(e) || !t || Xe.test(t) || Ze.test(t)) return null;
	let n = Zg(t);
	return n?.some((e) => Ze.test(`${e}(`)) ? null : n;
}
function e_(e, t) {
	let n = e.trim(), r = t.trim(), i = $g(n, r), a = i && Xg(n);
	if (!i || !a) return t2;
	try {
		return a.matchProperty(Zy, r).error === null ? {
			ok: !0,
			skipped: !1
		} : Qg(a, r, i) ? t2 : {
			ok: !1,
			skipped: !1
		};
	} catch (e) {
		if (e instanceof Error && e.message.startsWith("Bad syntax reference:")) return t2;
		throw e;
	}
}
function t_(e) {
	return Object.hasOwn(i2, e) ? i2[e] : `https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/${e}`;
}
function n_(e) {
	return Object.hasOwn(n2, e) ? n2[e] : void 0;
}
function r_(e, t) {
	return e.replaceAll(r2, (e, n) => t(n, t_(n)));
}
function H(e) {
	if (!e.includes("<")) return e;
	let t = "", n = 0;
	for (let r of Ks(e)) t += e.slice(n, r.start).replaceAll("<", "&lt;"), t += e.slice(r.start, r.end), n = r.end;
	return t + e.slice(n).replaceAll("<", "&lt;");
}
function i_(e) {
	return e.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function a_(e, t) {
	return {
		...e,
		view: (t && e.viewForEntry?.(t)) ?? e.view
	};
}
function o_(e, t, n) {
	let r = n.viewForEntry?.(e) ?? n.view, i = n.lookupFor ?? (() => ({
		workspace: {
			complete: !0,
			sources: [{ index: t }]
		},
		providers: n.providers
	}));
	return r === "author" ? Wp(e, i).entry : Fm([e], {
		lookupFor: i,
		literalText: (e) => Ca(e)
	}).at(0);
}
function s_(e, t, n, r, i) {
	return {
		presentation: r,
		detail: t,
		sections: n,
		fragments: {},
		icon: (e) => r === "vscode" ? `${u2(e)} ` : "",
		warnHtml: (e) => r === "vscode" ? `<span style="color:var(--vscode-editorWarning-foreground);">${e}</span>` : l2(e),
		styled: (e, t) => r === "vscode" ? `<code style="color:var(--vscode-symbolIcon-${t}Foreground);">${i_(e)}</code>` : X(e),
		selectorFor: (t) => e.matcher.selectorFor(t),
		references: i,
		author: i.view === "author"
	};
}
function c_(e, t, n) {
	let r = e.detail === "custom" ? e.sections?.[t] ?? "auto" : "auto";
	return r === "off" ? "skip" : n ? "content" : r === "on" ? "empty" : "skip";
}
function l_(e, t, n, r) {
	let i = c_(e, t, !!r?.trim());
	i !== "skip" && (e.fragments[t] = ["", `${n}${i === "content" && r !== void 0 ? H(r) : f2}`]);
}
function U(e, t, n, r, i) {
	let a = c_(e, t, i.length > 0);
	if (a === "skip") return;
	let o = e.presentation === "vscode" ? `${u2(n)} ` : "";
	e.fragments[t] = [
		"",
		l2(`${o}${r}`),
		...a === "content" ? i : [f2]
	];
}
function u_(e, t) {
	if (e.deprecated) return `${t.icon("warning")}${t.warnHtml("Deprecated")} — ${H(e.deprecated)}`;
}
function d_(e, t) {
	let n = [`${t.icon("symbol-class")}${t.styled(e.className, "class")}`, e.kind];
	return e.releaseStage && n.push(H(e.releaseStage)), e.since && n.push(`since ${H(e.since)}`), e.visibility === "internal" && t.author && n.push("Internal"), [n.join(" · ")];
}
function f_(e, t) {
	return t > 0 ? `${t} ${e}` : void 0;
}
function p_(e) {
	return [
		f_("modifiers", e.modifiers.length),
		f_("parts", e.parts.length),
		f_("shadow parts", e.shadowParts.length),
		f_("pseudo-elements", e.pseudoElements.length),
		f_("states", e.states.length),
		f_("custom properties", e.cssPropertiesDeclared.length),
		f_("functions", e.functions.length),
		f_("conditions", e.conditions.length)
	].filter((e) => e !== void 0);
}
function m_(e, t) {
	if (!e.summary) return e.summary;
	let n = e.prose?.find((e) => e.field === "summary"), r = n?.links?.length ? g_(n, t) : h_(e.summary, n?.mode);
	return n?.private && t.view === "author" ? S_(r) : r;
}
function h_(e, t) {
	return t === "plain" ? c2(e) : t === "markdown" ? Ys(e, "markdown") : e;
}
function g_(e, t) {
	return im(e.text, e.links ?? [], e.mode === "plain" ? c2 : (e) => Ys(e, "markdown"), (e) => rm(e, t));
}
function __(e, t, n) {
	let r = $p(e, t), i = H(r ? g_(r, n) : t);
	return n.view === "author" && e.prose?.some((e) => e.text === t && e.private) === !0 ? S_(i) : i;
}
function v_(e, t, n, r) {
	let i = m_(e, r);
	i && t.push("", H(i)), n && t.push("", n);
	let a = p_(e);
	return a.length > 0 && t.push("", a.join(" · ")), { contents: Nf(t.join("\n")) };
}
function y_(e, t) {
	let n = hp(e), r = lp(n.byModifier), i = e.prose?.filter((e) => e.tag === "remarks" && e.remarkKind !== "see" && e.remarkKind !== "a11y" && !e.private && e.enabled !== !1 && !r.has(`${e.span.start}:${e.span.end}`)) ?? [];
	return i.length > 0 ? i.map((e) => g_(e, t)).join("\n\n") : n.omitRecordRemarks || e.prose?.some((e) => e.tag === "remarks") ? void 0 : e.remarks;
}
function b_(e, t, n) {
	return (e.prose ?? []).filter((e) => e.tag === "remarks" && e.remarkKind === t && !e.private && e.enabled !== !1).map((e) => g_(e, n));
}
function x_(e, t, n) {
	l_(t, "summary", "", m_(e, t.references));
	let r = c_(t, "deprecated", !!e.deprecated);
	r !== "skip" && (t.fragments.deprecated = ["", r === "content" ? n : `${t.icon("warning")}${t.warnHtml("Deprecated")}`]), l_(t, "remarks", "", y_(e, t.references)), t.author && C_(e, t), l_(t, "accessibility", t.icon("accessibility"), b_(e, "a11y", t.references).join("\n\n"));
}
function S_(e) {
	return `**Private, not published** — ${e}`;
}
function C_(e, t) {
	let n = e.prose?.filter((e) => e.tag === "remarks" && e.private) ?? [], r = e.annotations.filter((e) => e.private);
	if (c_(t, "remarks", n.length > 0 || r.length > 0) === "skip") return;
	let i = t.fragments.remarks ?? [];
	for (let e of n) i.push("", S_(H(g_(e, t.references))));
	for (let e of r) i.push("", S_(`${X(String(e.ref))} — ${H(e.text)}`));
	(n.length > 0 || r.length > 0) && (t.fragments.remarks = i);
}
function w_(e, t, n) {
	let r = n.styled(n.selectorFor(e.name), "field");
	if (!e.deprecated) return `- ${r}${W(t, e.description, n)}`;
	let i = cp(e.deprecated, (e) => n.selectorFor(e), (e) => ` → ${n.styled(e, "field")}`, d2);
	return `- ${r} — ${n.warnHtml("deprecated")}${i}`;
}
function T_(e, t, n) {
	let r = e.kind === "custom" ? `:state(${e.name})` : `:${e.name}`;
	return `- ${n.styled(r, "variable")}${W(t, e.description, n)}`;
}
function E_(e, t, n) {
	let r = e.syntax ? `: ${o2(e.syntax)}` : "", i = e.initialValue === void 0 ? "" : ` (initial ${X(e.initialValue)})`;
	return `- ${n.styled(e.name, "variable")}${r}${i}${W(t, e.description, n)}`;
}
function W(e, t, n) {
	return t ? ` — ${__(e, t, n.references)}` : "";
}
function D_(e, t) {
	U(t, "modifiers", "symbol-property", "Modifiers", e.modifiers.map((n) => w_(n, e, t))), U(t, "parts", "symbol-field", "Parts", e.parts.map((n) => `- ${t.styled(`.${n.name}`, "field")}${W(e, n.description, t)}`)), U(t, "shadowParts", "symbol-namespace", "Shadow parts", e.shadowParts.map((n) => `- ${t.styled(`::part(${n.name})`, "field")}${W(e, n.description, t)}`)), U(t, "pseudoElements", "symbol-misc", "Pseudo-elements", e.pseudoElements.map((n) => `- ${t.styled(`::${n.name}`, "field")}${W(e, n.description, t)}`)), U(t, "states", "symbol-event", "States", e.states.map((n) => T_(n, e, t))), U(t, "customProperties", "symbol-variable", "Custom properties", e.cssPropertiesDeclared.map((n) => E_(n, e, t)));
}
function O_(e, t) {
	U(t, "functions", "symbol-method", "Functions", e.functions.map((n) => `- ${t.styled(`${n.name}()`, "method")}${W(e, n.description, t)}`)), U(t, "slots", "symbol-parameter", "Slots", e.slots.map((n) => `- ${t.styled(n.name, "field")}${W(e, n.description, t)}`)), U(t, "animations", "play", "Animations", e.animations.map((n) => `- ${t.styled(n.name, "method")}${W(e, n.description, t)}`)), U(t, "layers", "layers", "Layers", e.layers.map((n) => `- ${t.styled(n.name, "class")}${W(e, n.description, t)}`)), U(t, "conditions", "filter", "Conditions", e.conditions.map((n) => `- ${X(`@${n.type} ${n.query}`)}${W(e, n.description, t)}`));
}
function k_(e, t) {
	U(t, "see", "references", "See also", b_(e, "see", t.references).map((e) => `- ${H(e)}`)), U(t, "todos", "checklist", "To do", e.todos.map((e) => `- ${S_(H(e))}`));
}
function A_(e, t) {
	let n = c_(t, "structure", !!(e.structure?.length || e.structureVariants?.length));
	if (n === "skip") return [];
	let r = ["", l2(`${t.icon("list-tree")}Structure`)];
	return n === "empty" ? (r.push("", f2), r) : (e.structureDescription && r.push("", __(e, e.structureDescription, t.references)), e.structureVariants?.length ? (r.push("", "```css"), e.structureVariants.forEach((e, t) => {
		t > 0 && r.push(""), r.push(`/* Variant: ${e.name ?? `Variant ${t + 1}`} */`, ...p2(e.nodes));
	}), r.push("```"), H(r.join("\n")).split("\n")) : (r.push("", "```css", ...p2(e.structure ?? []), "```"), H(r.join("\n")).split("\n")));
}
function j_(e, t) {
	if (t === "plain") return c2(e);
	if (t === "markdown") return Ys(e, "markdown");
	let n = e.trim();
	return tt.exec(n) === null ? `\`\`\`${n.includes("<") ? "html" : "css"}\n${n}\n\`\`\`` : n;
}
function M_(e, t, n) {
	let r = ss(e, n, t.author), i = c_(t, "examples", r.length > 0);
	if (i === "skip") return [];
	let a = ["", l2(`${t.icon("book")}Example${r.length > 1 ? "s" : ""}`)];
	if (i === "empty") return a.push("", f2), a;
	for (let n of r) {
		let r = e.examples[n], i = H(r.prose?.links?.length ? g_(r.prose, t.references) : j_(r.text, r.prose?.mode));
		a.push("", r.private || r.prose?.private ? S_(i) : i);
	}
	return a;
}
function N_(e, t, n, r, i, a, o, s) {
	let c = t.componentForClass(e);
	if (!c) return;
	let l = o_(c, t, s);
	if (!l) return;
	let u = a_(s, c), d = s_(t, n, r, o, u), f = d_(l, d), p = u_(l, d);
	if (n === "compact") return v_(l, f, p, u);
	x_(l, d, p), D_(l, d), O_(l, d), k_(l, d);
	let m = A_(l, d);
	m.length > 0 && (d.fragments.structure = m);
	let h = M_(l, d, a);
	h.length > 0 && (d.fragments.examples = h);
	let ee = i?.length ? i : Ig;
	for (let e of ee) {
		let t = d.fragments[e];
		t && f.push(...t);
	}
	return { contents: Nf(f.join("\n")) };
}
function P_(e, t) {
	try {
		let n = c(t, { context: "selector" }), r = (n.type === "Selector" ? n.children.first : void 0)?.type;
		if (n.type !== "Selector" || n.children.size !== 1 || !v2.has(r ?? "")) return !1;
		let i = B(t, "part");
		if (i.status !== "valid") return !1;
		let a = c(e, { context: "selectorList" }), o = !1;
		return f(a, (e) => {
			if (e.type !== r) return;
			let t = B(d(e), "part");
			t.status === "valid" && t.key === i.key && (o = !0);
		}), o;
	} catch (e) {
		if (e instanceof SyntaxError) return !1;
		throw e;
	}
}
function F_(e, t) {
	return RegExp(`${Ye.source}${h2(t)}(?!${Ie.source})`, "u").exec(e) !== null;
}
function I_(e, t) {
	let n = t.includes("*"), r = t.split("*")[0], i = RegExp(`^${h2(t)}$`, "u");
	for (let a of e.matchAll(g2)) if (L_(a, t, r, n, i)) return !0;
	return !1;
}
function L_(e, t, n, r, i) {
	let a = e[1], o = e[2] ?? e[3] ?? e[4] ?? "";
	return !o || a === "^" ? !1 : R_(a, o, t, n, r) ?? i.test(o);
}
function R_(e, t, n, r, i) {
	if (e === "*") return i ? r.includes(t) || t.includes(r) : n.includes(t);
	if (e === "$") return i ? t.endsWith(r) || r.endsWith(t) : n.endsWith(t);
}
function z_(e, t) {
	return [
		".",
		"[",
		"#",
		":"
	].some((e) => t.startsWith(e)) ? t : e.matcher.selectorFor(t);
}
function B_(e, t, n, r) {
	return t.description?.trim() || t.deprecated || t.alias || !t.pattern && e.entry.modifiers.some((e) => e.pattern && e.name !== t.name && (e.description?.trim().length ?? 0) > 0 && r.matcher.matchesModifier(e.name, t.name)) ? [] : [Y({
		aspect: "modifier",
		rule: "undocumented-surface",
		tag: "modifier",
		message: `Modifier "${n}" of "${e.entry.name}" has no @modifier description.`,
		record: e.entry.name,
		span: e.memberSpans.get(R("modifier", t.name)) ?? e.authoredModifierLines.get(t.name) ?? e.span,
		fix: a2(e.span, `@modifier ${t.name} — TODO.`)
	})];
}
function V_(e, t, n) {
	let r = B(n, "modifier");
	if (r.status === "invalid") return { status: "invalid-subject" };
	if (r.status === "unsupported") return { status: "unavailable" };
	let i = t.entry.modifiers.filter((n) => {
		if (!t.memberSpans.has(R("modifier", n.name))) return !1;
		let i = B(n.selector ?? e.matcher.selectorFor(n.name), "modifier");
		return i.status === "valid" && i.key === r.key;
	});
	if (i.length === 0) return { status: "missing" };
	if (i.length > 1) return { status: "ambiguous" };
	let a = i[0];
	return a === void 0 ? { status: "missing" } : {
		status: "resolved",
		modifier: a
	};
}
function H_(e, t, n, r) {
	let i = e.authoredDocTags?.some((n) => {
		if (n.canonicalName !== "remarks" || n.remarkKind !== "deprecation" || !n.known || !n.enabled) return !1;
		let i = n.headerMetadata.find(({ tag: e }) => e === "for");
		if (!i) return !1;
		let a = V_(r, e, n.headerText.slice(i.nameEnd, i.end - +!!i.closed).trim());
		return a.status === "resolved" && a.modifier.name === t.name;
	});
	return !t.deprecated || t.deprecated.canonical || t.deprecated.note?.trim() || i ? [] : [Y({
		aspect: "modifier",
		rule: "deprecated-requires-canonical",
		message: `Deprecated modifier "${n}" of "${e.entry.name}" needs a {@replacement …} target or a note.`,
		record: e.entry.name,
		span: U_(e, t.name)
	})];
}
function U_(e, t) {
	return e.memberSpans.get(R("modifier", t)) ?? e.authoredModifierLines.get(t) ?? e.span;
}
function W_(e, t, n, r) {
	if (e.entry.global) return [];
	let i = r.records.filter((e) => e.entry.global && e.entry.modifiers.some((e) => r.matcher.matchesModifier(e.name, t.name)));
	if (i.length === 0) return [];
	let a = i.map((e) => `"${e.entry.name}"`).join(", ");
	return [{
		aspect: "modifier",
		rule: "conflicting-global-modifier",
		severity: "warning",
		message: `Modifier "${n}" of "${e.entry.name}" conflicts with the same modifier in global record(s): ${a}.`,
		record: e.entry.name,
		span: U_(e, t.name)
	}];
}
function G_(e, t, n) {
	let r = t.selector ?? n.matcher.selectorFor(t.name);
	return [
		...B_(e, t, r, n),
		...H_(e, t, r, n),
		...W_(e, t, r, n)
	];
}
function K_(e, t) {
	let n = e.authoredDocTags?.filter((e) => e.canonicalName === "modifier" && e.known && e.enabled);
	return (n ? n.map((e) => ({
		...Vr(e.argument),
		span: e.span
	})) : [...e.authoredModifiers].map((n) => ({
		name: n,
		selector: t.matcher.selectorFor(n),
		span: e.authoredModifierLines.get(n)
	}))).flatMap((n) => {
		let r = J_(e, t, n);
		return r ? [r] : [];
	});
}
function q_(e, t, n) {
	return e.includes("*") && t.startsWith(".") && t === n.matcher.selectorFor(e) && B(t.replaceAll("*", "x"), "modifier").status === "valid";
}
function J_(e, t, n) {
	let r = t.matcher.normalizeMember(n.name), i = z_(t, n.selector), a = B(i, "modifier"), o = q_(r, i, t);
	if (a.status === "invalid" && !o) return !n.selector.trim() || i.includes("{@") ? void 0 : Y({
		aspect: "modifier",
		rule: "invalid-surface-subject",
		tag: "modifier",
		message: `Documented modifier "${i}" of "${e.entry.name}" is not a supported modifier selector.`,
		record: e.entry.name,
		span: n.span ?? e.span
	});
	if (!(a.status === "unsupported" || Y_(e, r, i, t))) return Y({
		aspect: "modifier",
		rule: "surface-not-found",
		tag: "modifier",
		message: `Documented modifier "${i}" of "${e.entry.name}" is not defined by any selector.`,
		record: e.entry.name,
		span: n.span ?? e.authoredModifierLines.get(n.name) ?? e.span
	});
}
function Y_(e, t, n, r) {
	return q_(t, n, r) && e.entry.modifiers.some((n) => e.memberSpans.has(R("modifier", n.name)) && r.matcher.matchesModifier(t, n.name)) || n === r.matcher.selectorFor(t) && e.memberSpans.has(R("modifier", t)) || _2(e.selectorText, n);
}
function X_(e) {
	if (!e?.length) return;
	let t = e.map((e) => `${X(e.target)}${d2(e.description)}`);
	return `${l2("Affects")} — ${t.join("; ")}`;
}
function Z_(e, t, n, r) {
	let i = cp(n, (e) => r.matcher.selectorFor(e), (e) => `${t} ${X(e)}`, (e) => H(e ?? ""));
	return `${l2(e)} — ${i}`;
}
function Q_(e, t, n) {
	let r = [];
	e.interaction && r.push("", `${l2("Interaction")} — a JS-toggled hook, not styled directly.`);
	let i = X_(e.affects);
	return i && r.push("", i), e.description && r.push("", n(e.description)), e.alias && r.push("", Z_("Alias", "maps to", e.alias, t)), e.deprecated && r.push("", Z_("Deprecated", "use", e.deprecated, t)), r;
}
function $_(e) {
	return e.selector ? Vr(e.selector).name : e.name;
}
function e1(e) {
	let t = e.modifier.description;
	return t ? Nf(__(e.entry, t, e.references)) : void 0;
}
function t1(e, t, n, r) {
	for (let i of t.modifiers) {
		let a = n.matcher.normalizeMember($_(i));
		e.has(a) || e.set(a, {
			entry: t,
			modifier: i,
			references: r
		});
	}
}
function n1(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let i of t.records) {
		if (!i.entry.global || i.entry === e) continue;
		let a = o_(i.entry, t, n);
		a && t1(r, a, t, {
			...n,
			view: n.viewForEntry?.(i.entry) ?? n.view
		});
	}
	return r;
}
function r1(e) {
	return e.entry.structureVariants?.length ? e.entry.structureVariants.map((e) => e.nodes) : [e.entry.structure ?? []];
}
function i1(e) {
	return [...e.matchAll(x2)].map((e) => e[1]);
}
function a1(e, t) {
	return e.some((e) => i1(e.selector).includes(t) || a1(e.children, t) || (e.variants ?? []).some((e) => a1(e.nodes, t)));
}
function o1(e, t) {
	let { entry: n } = e, r = /* @__PURE__ */ new Set([
		Z(n.className),
		...t.siblingClasses,
		...n.parts.flatMap((e) => [
			Z(e.name),
			...e.selector ? i1(e.selector) : [],
			...(e.modifiers ?? []).map((e) => e.name)
		]),
		...[...e.authoredParts.values()].flatMap((e) => i1(e)),
		...n.shadowParts.map((e) => Z(e.name)),
		...n.states.map((e) => e.name),
		...n.modifiers.map((e) => e.name),
		...n.slots.map((e) => e.name)
	]), i = Z(n.className);
	for (let t of r1(e)) for (let e of t) if (a1(e.children, i)) for (let t of i1(e.selector)) r.add(t);
	return r;
}
function s1(e, t, n) {
	let r = Z(e.entry.className), i = e.entry.name && r.endsWith(e.entry.name) ? r.slice(0, r.length - e.entry.name.length) : "";
	return {
		info: e,
		siblingNameKinds: t.siblingNameKinds,
		siblingByClassName: t.siblingByClassName,
		siblingNames: t.siblingNames,
		structureIgnore: t.structureIgnore,
		known: o1(e, t),
		prefix: i,
		seen: /* @__PURE__ */ new Set(),
		seenRefs: /* @__PURE__ */ new Set(),
		out: n
	};
}
function G(e, t, n, r, i) {
	let a = i ? e.authoredDocTags?.find((e) => e.canonicalName === i)?.span : void 0;
	return Y({
		aspect: "record",
		rule: t,
		message: n,
		record: e.entry.name,
		span: a ?? e.span,
		...i === void 0 ? {} : { tag: i },
		...r ? { data: r } : {}
	});
}
function c1(e, t) {
	if (!e.colocated) return;
	let n = `colocated:${e.colocated}`;
	if (t.seenRefs.has(n)) return;
	t.seenRefs.add(n);
	let r = t.siblingByClassName.get(e.colocated) ?? t.siblingNameKinds.get(e.colocated), i = e.colocated.replace(b2, "");
	r?.size ? r.has("component") ? r.size > 1 && t.out.push(G(t.info, "ambiguous-reference", `@structure :is() co-location "${e.colocated}" is ambiguous across kinds (${[...r].toSorted().join(", ")}); use a typed ref like @component ${i}.`, void 0, "structure")) : t.out.push(G(t.info, "reference-not-found", `@structure co-locates "${e.colocated}" via :is(), but "${e.colocated}" isn't documented as a component.`, void 0, "structure")) : t.out.push(G(t.info, "reference-not-found", `@structure co-locates "${e.colocated}" via :is(), but no documented record with selector "${e.colocated}" was found.`, void 0, "structure"));
}
function l1(e, t, n) {
	let r = `${t.kind ?? "*"}:${t.name}:${t.profile ?? ""}`;
	if (n.seenRefs.has(r)) return;
	n.seenRefs.add(r);
	let i = n.siblingNameKinds.get(t.name);
	i?.size ? t.kind && !i.has(t.kind) ? n.out.push(G(n.info, "reference-not-found", `@structure references "${e.selector}", but "${t.name}" isn't documented as kind "${t.kind}".`, void 0, "structure")) : !t.kind && i.size > 1 && n.out.push(G(n.info, "ambiguous-reference", `@structure reference "${e.selector}" is ambiguous across kinds (${[...i].toSorted().join(", ")}); use a typed ref like @component ${t.name}.`, void 0, "structure")) : n.out.push(G(n.info, "reference-not-found", `@structure references "${e.selector}", but no documented record named "${t.name}" was found.`, void 0, "structure"));
}
function u1(e, t) {
	let n = t.prefix !== "" && e.startsWith(t.prefix) && t.siblingNames.has(e.slice(t.prefix.length));
	return t.seen.has(e) || t.known.has(e) || n || t.structureIgnore.some((t) => S2(t, e));
}
function d1(e, t) {
	for (let n of e.selector.matchAll(x2)) {
		let e = n[1];
		u1(e, t) || (t.seen.add(e), t.out.push(G(t.info, "structure-unknown-selector", `@structure references ".${e}", which isn't the component class or a documented member (add it, or list it under ruleOptions.structureIgnore).`, { maskedName: e }, "structure")));
	}
}
function f1(e, t) {
	for (let n of e) {
		c1(n, t);
		let e = m1(n.selector);
		if (e) l1(n, e, t), f1(n.children, t);
		else {
			d1(n, t), f1(n.children, t);
			for (let e of n.variants ?? []) f1(e.nodes, t);
		}
	}
}
function p1(e, t, n) {
	if (!e.entry.structure?.length && !e.entry.structureVariants?.length) return;
	let r = s1(e, t, n);
	for (let t of r1(e)) f1(t, r);
}
function m1(e) {
	let t = Hs(e);
	if (t) return t;
	if (!e.startsWith("@")) return;
	let n = e.slice(1).trim();
	if (!n) return;
	let r = w2.exec(n);
	if (r?.groups.kind && r.groups.identifier) return {
		kind: r.groups.kind === "name" ? "component" : r.groups.kind,
		name: r.groups.identifier,
		profile: r.groups.profile,
		private: !!r.groups.restricted
	};
	let i = T2.exec(n);
	if (i?.groups.identifier) return C2.test(i.groups.identifier) ? void 0 : {
		name: i.groups.identifier,
		profile: i.groups.profile,
		private: !!i.groups.restricted
	};
}
function h1(e, t, n) {
	return e.some((e) => {
		if ([...e.selector.matchAll(x2)].some((e) => e[1] === t) || e.colocated && e.colocated.replace(b2, "") === t) return !0;
		let r = m1(e.selector);
		return r && r.name === n || (e.variants ?? []).some((e) => h1(e.nodes, t, n)) ? !0 : h1(e.children, t, n);
	});
}
function g1(e, t) {
	return h1(e.entry.structureVariants?.length ? e.entry.structureVariants.flatMap((e) => e.nodes) : e.entry.structure ?? [], Z(t.entry.className), t.entry.name);
}
function _1(e, t) {
	return e.selectorText.trim() ? [...(e.authoredDocTags ?? []).flatMap((n) => n.canonicalName !== "modifier" || !n.known || !n.enabled ? [] : n.headerMetadata.flatMap((r) => x1(e, t, n, r))), ...b1(e, t)] : [];
}
function v1(e, t, n) {
	let r = n.canonicalName;
	if (!n.known || !n.enabled || r !== "modifier" && r !== "part" && r !== "wrapper") return;
	let i = r === "modifier" ? Vr(n.argument) : Oi(n.argument), a = r === "modifier" ? z_(t, i.selector) : i.selector, o = B(a, r);
	if (o.status === "valid" && e.selectorSources && P(a, e.selectorSources, r) === "found") return {
		kind: r,
		name: r === "modifier" ? t.matcher.normalizeMember(i.name) : i.name,
		key: o.key,
		tag: n
	};
}
function y1(e, t) {
	let n = (e.authoredDocTags ?? []).flatMap((n) => {
		let r = v1(e, t, n);
		return r ? [r] : [];
	});
	return n.flatMap((r) => {
		let i = n.some((e) => e.kind === r.kind && e.name === r.name && e.key !== r.key), a = (r.kind === "modifier" ? e.entry.modifiers.map((e) => ({
			name: t.matcher.normalizeMember(e.name),
			selector: e.selector ?? t.matcher.selectorFor(e.name)
		})) : r.kind === "part" ? e.entry.parts.map((e) => ({
			name: e.name,
			selector: e.selector ?? `.${e.name}`
		})) : Ar(r1(e).flat())).some((t) => {
			if (t.name !== r.name || r.kind === "wrapper" && (!e.selectorSources || P(t.selector, e.selectorSources, "wrapper") !== "found")) return !1;
			let n = B(t.selector, r.kind);
			return n.status === "valid" && n.key !== r.key;
		});
		return !i && !a ? [] : [Y({
			aspect: r.kind === "wrapper" ? "record" : r.kind,
			rule: "ambiguous-surface",
			tag: r.kind,
			message: `The documentation name "${r.name}" identifies multiple ${r.kind} selectors.`,
			record: e.entry.name,
			span: r.tag.span ?? e.docCommentSpan ?? e.span
		})];
	});
}
function b1(e, t) {
	return e.entry.modifiers.flatMap((n) => {
		let { deprecated: r } = n;
		if (r?.canonicalSource !== "css" || !r.target || !r.targetSpan) return [];
		let i = D1(e, t, r.target);
		return i ? [Y({
			aspect: "modifier",
			rule: i,
			tag: "modifier",
			message: `CSS replacement "${r.target}" cannot be uniquely resolved in this record.`,
			record: e.entry.name,
			span: r.targetSpan
		})] : [];
	});
}
function x1(e, t, n, r) {
	if (!E1(n, r)) return [];
	let i = n.headerText.slice(r.nameEnd, r.end - 1).trim();
	if (!i) return [];
	let a = S1(e, t, n, r.tag, i), o = r.tag === "alias" ? C1(e, t, n, i) : void 0;
	return [
		a,
		r.tag === "replacement" ? w1(e, t, n, i) : void 0,
		o
	].filter((e) => e !== void 0);
}
function S1(e, t, n, r, i) {
	let a = D1(e, t, i);
	if (a) return Y({
		aspect: "modifier",
		rule: a,
		tag: "modifier",
		message: `Modifier {@${r}} target "${i}" is ${{
			"surface-not-found": "not defined in this record",
			"ambiguous-surface": "ambiguous",
			"invalid-surface-subject": "invalid"
		}[a]}.`,
		record: e.entry.name,
		span: n.span ?? e.docCommentSpan ?? e.span
	});
}
function C1(e, t, n, r) {
	let i = B(z_(t, Vr(n.argument).selector), "modifier"), a = B(z_(t, r), "modifier");
	if (i.status === "valid" && a.status === "valid" && i.key === a.key) return Y({
		aspect: "modifier",
		rule: "relationship-conflict",
		tag: "modifier",
		message: `Modifier alias "${r}" must reference a different modifier.`,
		record: e.entry.name,
		span: n.span ?? e.docCommentSpan ?? e.span
	});
}
function w1(e, t, n, r) {
	let i = T1(e, t, n);
	if (!i?.canonical) return;
	let a = B(z_(t, r), "modifier"), o = B(sc(i.target) ?? t.matcher.selectorFor(i.canonical), "modifier");
	if (a.status === "valid" && o.status === "valid" && a.key !== o.key) return Y({
		aspect: "modifier",
		rule: "relationship-conflict",
		tag: "modifier",
		message: `Authored replacement "${r}" conflicts with CSS replacement "${i.target ?? i.canonical}".`,
		record: e.entry.name,
		span: n.span ?? e.docCommentSpan ?? e.span
	});
}
function T1(e, t, n) {
	let r = B(z_(t, Vr(n.argument).selector), "modifier");
	if (r.status !== "valid") return;
	let i = cc(e.entry.modifiers, r.key, (e) => t.matcher.selectorFor(e)), a = i.length === 1 ? i[0].deprecated : void 0;
	return a?.canonicalSource === "css" ? a : void 0;
}
function E1(e, t) {
	return !t.closed || t.tag !== "alias" && t.tag !== "replacement" ? !1 : t.tag !== "replacement" || e.headerMetadata.some((e) => e.tag === "deprecated" && e.closed);
}
function D1(e, t, n) {
	let r = B(z_(t, n), "modifier");
	if (r.status === "unsupported") return;
	if (r.status === "invalid") return "invalid-surface-subject";
	let i = cc(e.entry.modifiers, r.key, (e) => t.matcher.selectorFor(e));
	if (i.length === 0) return "surface-not-found";
	if (i.length > 1) return "ambiguous-surface";
}
function O1(e, t) {
	let n = `.${t}`;
	if (![...e.authoredParts.values()].some((e) => P(n, [e], "part") === "found")) return Y({
		aspect: "part",
		rule: "undocumented-surface",
		tag: "part",
		message: `Part "${n}" of "${e.entry.name}" has no @part description.`,
		record: e.entry.name,
		span: e.memberSpans.get(R("part", t)) ?? e.authoredPartLines.get(t) ?? e.span,
		fix: a2(e.span, `@part ${n} — TODO.`)
	});
}
function k1(e, t, n) {
	if (n?.part && !n.part.test(t)) return Y({
		aspect: "part",
		rule: "part-name-case",
		message: `Part ".${t}" of "${e.entry.name}" doesn't match the configured name case.`,
		record: e.entry.name,
		span: e.memberSpans.get(R("part", t)) ?? e.span
	});
}
function A1(e) {
	let t = e.authoredDocTags?.filter((e) => e.canonicalName === "part" && e.known && e.enabled);
	return t ? t.map((e) => ({
		...Oi(e.argument),
		span: e.span
	})) : [...e.authoredParts].map(([t, n]) => ({
		name: t,
		selector: n,
		span: e.authoredPartLines.get(t)
	}));
}
function j1(e, t) {
	return e.selectorSources !== void 0 && P(t, e.selectorSources, "part") === "found" || _2(e.selectorText, t);
}
function M1(e, t, n) {
	let r = new Set(wi(t));
	if (!((e.cssPartNames ?? e.entry.parts.map((e) => e.name)).filter((e) => r.has(e)).length < 2)) return Y({
		aspect: "part",
		rule: "ambiguous-surface",
		tag: "part",
		message: `Documented part "${t}" matches multiple CSS-derived parts.`,
		record: e.entry.name,
		span: n
	});
}
function N1(e, { name: t, selector: n, span: r }) {
	let i = kp(n, "part");
	if (i === "unsupported") return;
	let a = r ?? e.authoredPartLines.get(t) ?? e.span;
	return i === "invalid" || Ei(n) ? Y({
		aspect: "part",
		rule: "invalid-surface-subject",
		tag: "part",
		message: `Invalid @part subject ${JSON.stringify(n)}.`,
		record: e.entry.name,
		span: a
	}) : j1(e, n) ? M1(e, n, a) : Y({
		aspect: "part",
		rule: "surface-not-found",
		tag: "part",
		message: `Documented part "${n}" of "${e.entry.name}" is not defined by any selector.`,
		record: e.entry.name,
		span: a
	});
}
function P1(e) {
	return A1(e).flatMap((t) => {
		let n = N1(e, t);
		return n ? [n] : [];
	});
}
function F1(e, t) {
	let n = [];
	for (let r of e.entry.parts) {
		if (!r.description?.trim()) {
			let t = O1(e, r.name);
			t && n.push(t);
		}
		let i = k1(e, r.name, t);
		i && n.push(i);
	}
	return n;
}
function I1(e, t) {
	let n = [];
	for (let r of e.records) n.push(...F1(r, t), ...P1(r));
	return n;
}
function L1(e, t, n) {
	let r = e.get(t) ?? /* @__PURE__ */ new Set();
	r.add(n), e.set(t, r);
}
function R1(e) {
	let t = /* @__PURE__ */ new Map();
	for (let [n, r] of e) {
		let e = t.get(n.entry);
		t.set(n.entry, e ? {
			status: "unresolved",
			reason: "incomplete",
			claims: [...e.claims, ...r.claims]
		} : r);
	}
	return t;
}
function z1(e, t, n, r, i, a) {
	let o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
	for (let t of e.records) {
		let e = `${t.entry.kind}:${t.entry.name}`;
		o.set(e, (o.get(e) ?? 0) + 1), L1(s, t.entry.name, t.entry.kind);
	}
	let c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
	for (let e of r.records) c.set(e.entry.name, (c.get(e.entry.name) ?? 0) + 1), L1(l, e.entry.name, e.entry.kind), L1(u, e.entry.className, e.entry.kind);
	let d = Kh(i), f = a ?? { workspace: {
		complete: !0,
		sources: [{ index: r }]
	} }, p = kh(f, d.membership);
	return {
		siblingIndex: r,
		referenceLookup: f,
		inheritance: Lp(f, e.records),
		membershipGraph: p,
		membershipByEntry: R1(p),
		releaseStages: e.releaseStages,
		naming: t,
		structureIgnore: n,
		sameKindCounts: o,
		nameKinds: s,
		siblingNameCounts: c,
		siblingNameKinds: l,
		siblingByClassName: u,
		siblingClasses: new Set(r.records.map((e) => Z(e.entry.className))),
		siblingNames: new Set(r.records.flatMap((e) => e.entry.kind === "component" ? [e.entry.name] : [])),
		disallowedKeyword: (e) => B1(e, d)
	};
}
function B1(e, t) {
	return (t.sealed.mode === "compat" ? ["unset", "initial"] : [
		"unset",
		"initial",
		"revert",
		"revert-layer",
		...t.values.allowInherit ? [] : ["inherit"]
	]).find((t) => RegExp(`${ze.source}${t}${ze.source}`, "u").test(e));
}
function V1(e, t) {
	let n = `--${t}-`;
	return e.startsWith(n) && e.length > n.length;
}
function K(e, t, n, r, i) {
	return {
		aspect: "grammar",
		rule: e,
		message: t,
		record: n,
		tag: i,
		span: r,
		severity: "warning"
	};
}
function H1(e, t, n) {
	let { canonicalName: r } = e;
	if (r !== "member" && r !== "memberOf") return;
	if (U1(n)) return K("malformed-tag-header", `Block tag "@${e.name}" uses "{@restricted}" instead of the positional "private" marker.`, t, e.span, r);
	let i = W1(r, n);
	return i ? K("malformed-tag-header", `Block tag "@${e.name}" requires ${i}.`, t, e.span, r) : void 0;
}
function U1(e) {
	let t = e.lastIndexOf(" private");
	return t > 0 && !e.slice(0, t).trimEnd().endsWith(",");
}
function W1(e, t) {
	if (e !== "member" && e !== "memberOf") return;
	let n = Qi(t);
	if (!n || e === "memberOf" && n.length !== 1) return e === "memberOf" ? "one record reference" : "a comma-separated list of record references";
}
function G1(e, t) {
	if (t.tag !== "private" || ![
		"component",
		"utility",
		"declaration"
	].includes(e.canonicalName ?? "")) return !1;
	let n = e.name.length + 1;
	for (let r of e.headerMetadata) {
		if (r.start >= t.start) break;
		if (e.headerText.slice(n, r.start).trim()) return !1;
		n = r.end;
	}
	return !e.headerText.slice(n, t.start).trim();
}
function q(e, t, n) {
	return K1(e.text, e.span?.start, t, n);
}
function K1(e, t, n, r) {
	if (t) return {
		start: Rf(e, n, t),
		end: Rf(e, r, t)
	};
}
function q1(e, t) {
	let n = e.text.indexOf(t, e.text.indexOf("@") + e.name.length + 1);
	return n === -1 ? e.span : q(e, n, n + t.length);
}
function J1(e, t, n) {
	if (e.canonicalName !== "since" || n === void 0 || n === "any") return;
	let r = e.argument.split(D2, 1)[0];
	if (r && !(n === "semver" ? E2 : RegExp(`^(?:${n.pattern})$`, "u")).test(r)) return K("since-format", `@since value ${JSON.stringify(r)} does not match the configured format.`, t, q1(e, r));
}
function Y1(e, t, n) {
	return K("invalid-surface-subject", `Invalid custom-property subject ${JSON.stringify(n)}.`, t, q1(e, n));
}
function X1(e, t, n, r) {
	if (r === "prefixed" && n.prefixed || r === "bare" && !n.prefixed || r === void 0 || r === "either") return;
	let i = r === "prefixed" ? "include" : "omit";
	return K("invalid-surface-subject", `Custom-property subject ${JSON.stringify(n.authoredName)} must ${i} the leading "--".`, t, q1(e, n.authoredName));
}
function Z1(e, t, n, r) {
	let i = r?.propertyNamespaces ?? [];
	if (!(i.length === 0 || i.some((e) => V1(n.canonicalName, e)))) return K("invalid-surface-subject", `Custom-property subject ${JSON.stringify(n.canonicalName)} must use one of the configured namespaces: ${i.join(", ")}.`, t, q1(e, n.authoredName));
}
function Q1(e, t, n) {
	if (e.canonicalName !== "property") return [];
	let r = qr(e.argument);
	if (!r) return [Y1(e, t, e.argument.split(D2, 1)[0] ?? "")];
	let i = X1(e, t, r, n?.propertyNameForm), a = Z1(e, t, r, n), o = [];
	return i && o.push(i), a && o.push(a), o;
}
function J(e, t = () => !0) {
	let n = e.headerText.indexOf("@") + e.name.length + 1, r = e.headerText.slice(n), i = r.length - r.trimStart().length, a = e.headerMetadata.filter(t).map(({ start: e, end: t }) => ({
		start: e - n - i,
		end: t - n - i
	})).filter(({ start: t, end: n }) => t >= 0 && n <= e.argument.length).sort((e, t) => t.start - e.start), { argument: o } = e;
	for (let { start: e, end: t } of a) o = `${o.slice(0, e)} ${o.slice(t)}`;
	return o.trim();
}
function $1(e, t) {
	let n = e.headerMetadata.find(({ closed: e }) => !e);
	if (n) return K("malformed-tag-header", `Inline metadata in "@${e.name}" must be closed.`, t, q(e, n.start, n.end));
	if (e.canonicalName === "example" && e.hasDivider && !xr(J(e, (e) => e.closed && (e.metadata?.parents.includes("example") ?? !1))) && new Set(e.headerMetadata.map((e) => e.tag)).size === e.headerMetadata.length) return K("malformed-tag-header", "Example labels must be lowercase, hyphen-separated names in a comma-separated list.", t, q1(e, e.argument), e.canonicalName);
	let r = H1(e, t, J(e));
	if (r) return r;
	if (e.canonicalName && j2.has(e.canonicalName) && !J(e)) return K("malformed-tag-header", `Block tag "@${e.name}" requires a subject.`, t, e.span);
}
function e0(e) {
	let t = e.trim();
	return t.length > 0 && !F2.test(t);
}
function t0(e) {
	let t = O2.exec(e.text);
	if (!t) return;
	let n = t.index + t[0].length;
	for (; n < e.text.length && k2.test(e.text[n]);) n++;
	if (n === e.text.length) return;
	let r = n;
	for (; r < e.text.length && !O2.test(e.text[r]);) r++;
	return q(e, n, r);
}
function n0(e, t, n) {
	return K("missing-prose-divider", `Prose on "@${e.name}" must be preceded by "-" or "—".`, t, n, e.canonicalName);
}
function r0(e, t) {
	if (e.canonicalName !== "remarks" || !e.remarkKind) return;
	let n = e.argument.slice(e.remarkKind.length).trim();
	return e0(n) ? n0(e, t, q1(e, n)) : void 0;
}
function i0(e, t) {
	return e.canonicalName && M2.has(e.canonicalName) && e0(e.argument) ? n0(e, t, q1(e, e.argument)) : void 0;
}
function a0(e, t) {
	if (e.canonicalName !== "property") return;
	let n = qr(e.argument);
	if (!n) return;
	let r = e.argument.slice(n.authoredName.length).trim();
	return e0(r) ? n0(e, t, q1(e, r)) : void 0;
}
function o0(e, t) {
	if (!e.canonicalName || ![
		"component",
		"utility",
		"declaration",
		"annotation"
	].includes(e.canonicalName)) return;
	let n = J(e), r = n.search(A2);
	if (r < 0) return;
	let i = n.slice(r).trim();
	return e0(i) ? n0(e, t, q1(e, i)) : void 0;
}
function s0(e, t) {
	if (e.canonicalName === "example" && !e.hasDivider) {
		let n = e.name.length + 1;
		return n0(e, t, q(e, n, n));
	}
	if (e.hasDivider || !e.canonicalName || N2.has(e.canonicalName)) return;
	let n = r0(e, t) ?? i0(e, t) ?? o0(e, t) ?? a0(e, t);
	if (n) return n;
	let r = t0(e);
	return r ? n0(e, t, r) : void 0;
}
function c0(e, t) {
	if (!e.canonicalName || e.canonicalName !== "remarks" && e.canonicalName !== "example" && e.canonicalName !== "annotation" && !e.hasDivider || e0(e.canonicalName === "structure" ? e.proseText.split(O2, 1)[0] ?? "" : e.proseText)) return;
	let n = e.hasDivider ? e.headerText.length : e.text.length;
	return K("empty-prose", `Block tag "@${e.name}" has an empty prose body.`, t, q(e, n, n), e.canonicalName);
}
function l0(e, t) {
	if (e.canonicalName !== "selector") return;
	if (e.hasDivider) return K("malformed-tag-header", `Block tag "@${e.name}" does not accept prose.`, t, e.span, e.canonicalName);
	let n = J(e);
	if (n && kp(n, "wrapper") === "invalid") return K("invalid-surface-subject", `Invalid @selector subject ${JSON.stringify(n)}.`, t, q1(e, n), e.canonicalName);
}
function u0(e, t) {
	return $1(e, t) || l0(e, t) || (s0(e, t) ?? c0(e, t));
}
function d0(e, t) {
	let n = /* @__PURE__ */ new Set(), r = [];
	for (let i of e.headerMetadata) {
		if (!f0(e, i)) {
			r.push(p0(e, i, t));
			continue;
		}
		let a = g0(e, i, t);
		a ? r.push(a) : n.has(i.tag) ? r.push(K("duplicate-singleton-metadata", `Inline metadata "{@${i.tag}}" repeats in "@${e.name}".`, t, q(e, i.start, i.end))) : n.add(i.tag);
	}
	return r;
}
function f0(e, t) {
	if (t.tag === "for" && (e.canonicalName !== "remarks" || e.remarkKind !== "deprecation" && e.remarkKind !== "alias")) return !1;
	let n = e.canonicalName ? P2[e.canonicalName]?.has(t.tag) : !1, r = t.metadata?.parents.includes(e.canonicalName ?? "") ?? !1;
	return n || r;
}
function p0(e, t, n) {
	return K("invalid-inline-tag", `Inline metadata "{@${t.tag}}" isn't valid in "@${e.name}".`, n, q(e, t.start, t.end));
}
function m0(e, t, n) {
	if (t.tag === "for") return h0(e, t, n);
	if (e.canonicalName !== "property" || t.tag !== "syntax" && t.tag !== "initial" && t.tag !== "inherits") return;
	let r = e.headerText.slice(t.nameEnd, t.end - +!!t.closed).trim();
	if (t.tag === "inherits" ? !r || r.toLowerCase() === "true" || r.toLowerCase() === "false" : r) return;
	let i = t.tag === "inherits" ? "must be true or false" : "requires a value";
	return K("invalid-inline-tag", `Inline metadata "{@${t.tag}}" ${i}.`, n, q(e, t.start, t.end));
}
function h0(e, t, n) {
	if (!e.headerText.slice(t.nameEnd, t.end - +!!t.closed).trim()) return K("invalid-inline-tag", "Inline metadata \"{@for}\" requires a selector.", n, q(e, t.start, t.end));
}
function g0(e, t, n) {
	return _0(e, t, n) ?? m0(e, t, n) ?? b0(e, t, n) ?? y0(e, t, n) ?? v0(e, t, n);
}
function _0(e, t, n) {
	if (G1(e, t)) return K("invalid-inline-tag", "Inline metadata \"{@private}\" must follow the record name.", n, q(e, t.start, t.end));
}
function v0(e, t, n) {
	let r = t.metadata?.argument;
	if (r === void 0 || r === "optional") return;
	let i = e.headerText.slice(t.nameEnd, t.end - +!!t.closed).trim();
	if (r === "none" && !i || r === "required" && i) return;
	let a = r === "none" ? "doesn't accept an argument" : "requires an argument";
	return K("invalid-inline-tag", `Inline metadata "{@${t.tag}}" ${a}.`, n, q(e, t.start, t.end));
}
function y0(e, t, n) {
	if (t.tag !== "as" && t.tag !== "profile" || t.tag === "profile" && !t.closed) return;
	let r = e.headerText.slice(t.nameEnd, t.end - +!!t.closed).trim();
	if (!Dr(r)) return K("invalid-inline-tag", `Inline metadata "{@${t.tag}}" requires an identifier; received ${JSON.stringify(r)}.`, n, q(e, t.start, t.end));
}
function b0(e, t, n) {
	if (e.canonicalName !== "modifier") return;
	let r = e.headerText.slice(t.nameEnd, t.end - +!!t.closed).trim(), i = [
		"interaction",
		"global",
		"deprecated"
	].includes(t.tag), a = ["alias", "replacement"].includes(t.tag), o;
	if (i && r ? o = "doesn't accept an argument" : a && !r ? o = "requires a target" : t.tag === "replacement" && !e.headerMetadata.some((e) => e.tag === "deprecated" && e.closed) && (o = "requires {@deprecated}"), o) return K("invalid-inline-tag", `Inline metadata "{@${t.tag}}" ${o}.`, n, q(e, t.start, t.end));
}
function x0(e) {
	return e.known && e.enabled && (e.canonicalName !== "remarks" || e.remarkKind === void 0 || !!e.remarkKindKnown && e.remarkKindEnabled !== !1);
}
function S0(e, t) {
	if (e.canonicalName !== "element") return;
	let n = J(e);
	if (!n && e.headerMetadata.some(({ closed: e }) => !e)) return;
	let r = n.split(",").find((e) => {
		let t = e.trim();
		return !hs(t.startsWith("!") ? t.slice(1) : t);
	});
	if (r !== void 0) return K("invalid-surface-subject", `Invalid @element selection ${JSON.stringify(r.trim())}.`, t, e.span, e.canonicalName);
}
function C0(e, t) {
	if (!x0(e)) {
		let n = e.known && e.enabled ? s0(e, t) : void 0;
		return n ? [n] : [];
	}
	let n = u0(e, t) ?? S0(e, t);
	return [...n ? [n] : [], ...d0(e, t)];
}
function w0(e, t) {
	return e.known ? e.enabled ? e.canonicalName !== "remarks" || e.remarkKind === void 0 || s0(e, t) ? [] : e.remarkKindKnown ? e.remarkKindEnabled === !1 ? [K("disabled-remark-kind", `Remark kind "${e.remarkKind}" is disabled.`, t, e.span)] : [] : [K("unknown-remark-kind", `Unknown remark kind "${e.remarkKind}".`, t, e.span)] : [K("disabled-block-tag", `Block tag "@${e.name}" is disabled.`, t, e.span)] : [K("unknown-block-tag", `Unknown block tag "@${e.name}".`, t, e.span)];
}
function T0(e, t) {
	return t.canonicalName ? e.map((e) => ({
		...e,
		tag: e.tag ?? t.canonicalName
	})) : e;
}
function E0(e, t, n) {
	let r = J(t);
	if (t.canonicalName !== "csspart" || !t.known || !t.enabled || !t.hasDivider || !r) return;
	let i = t.span ?? e.docCommentSpan ?? e.span, a = Op({
		scope: { kind: "workspace" },
		name: e.entry.name,
		member: {
			kind: "csspart",
			subject: r
		}
	}, n);
	switch (a.status) {
		case "resolved":
		case "unavailable": return;
		case "ambiguous": return Y({
			aspect: "css-part",
			rule: a.stage === "member" ? "ambiguous-surface" : "ambiguous-reference",
			tag: "csspart",
			message: a.stage === "member" ? `Documented shadow part "${r}" matches multiple CSS occurrences.` : `Record "${e.entry.name}" is ambiguous in the CSS index.`,
			record: e.entry.name,
			span: i
		});
		case "invalid-subject": return Y({
			aspect: "css-part",
			rule: "invalid-surface-subject",
			tag: "csspart",
			message: `Invalid @csspart subject ${JSON.stringify(r)}.`,
			record: e.entry.name,
			span: i
		});
		case "missing": return Y({
			aspect: "css-part",
			rule: "surface-not-found",
			tag: "csspart",
			message: `Documented shadow part "${r}" of "${e.entry.name}" has no matching CSS ::part() selector.`,
			record: e.entry.name,
			span: i
		});
		default: return;
	}
}
function D0(e, t, n) {
	return (e.authoredDocTags ?? []).flatMap((r) => {
		let i = n(e, r, t);
		return i ? [i] : [];
	});
}
function O0(e) {
	return k0(e, (e) => e.entry.shadowParts.flatMap((t) => {
		let n = e.memberSpans.get(R("shadow-part", t.name));
		return n ? [{
			kind: "csspart",
			member: t,
			span: n
		}] : [];
	}));
}
function k0(e, t) {
	return A0(e, t, (t) => ({
		index: e,
		membersComplete: !0,
		namedMemberOccurrences: t
	}));
}
function A0(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let n of e.records) r.set(n, t(n));
	return { workspace: {
		complete: !0,
		sources: [n(r)]
	} };
}
function j0(e) {
	return M0(e, e.entry.shadowParts, {
		memberKind: "shadow-part",
		aspect: "css-part",
		tag: "csspart",
		hasPrivateDescription: (t) => (e.authoredDocTags ?? []).some((e) => e.canonicalName === "csspart" && e.known && e.enabled && e.hasDivider && !!e.prose?.text.trim() && e.headerMetadata.some((e) => e.tag === "private" && e.closed && e.nameEnd === e.end - 1) && JSON.stringify(fc(J(e), !1, !1)) === JSON.stringify(fc(t, !1, !1))),
		message: (t) => `Shadow part "::part(${t})" of "${e.entry.name}" has no @csspart description.`,
		scaffold: (e) => `@csspart ${e} — TODO.`
	});
}
function M0(e, t, n) {
	return t.flatMap((t) => {
		let r = R(n.memberKind, t.name);
		return !e.memberSpans.has(r) || t.description?.trim() || n.hasPrivateDescription?.(t.name) ? [] : [Y({
			aspect: n.aspect,
			rule: "undocumented-surface",
			tag: n.tag,
			message: n.message(t.name),
			record: e.entry.name,
			span: e.memberSpans.get(r) ?? e.span,
			fix: a2(e.span, n.scaffold(t.name))
		})];
	});
}
function N0(e) {
	return P0(e, (e) => e.entry.pseudoElements.flatMap((t) => {
		let n = e.memberSpans.get(R("pseudo-element", t.name));
		return n ? [{
			kind: "pseudo-element",
			selector: `::${t.name}`,
			span: n
		}] : [];
	}));
}
function P0(e, t) {
	return A0(e, t, (t) => ({
		index: e,
		selectorMembersComplete: !0,
		selectorMemberOccurrences: t
	}));
}
function F0(e, t, n) {
	if (t.canonicalName !== "pseudo" || !t.known || !t.enabled || !t.hasDivider) return;
	let r = t.argument.trim(), i = r.startsWith("::") ? r : `::${r}`, a = t.span ?? e.docCommentSpan ?? e.span, o = Mp({
		scope: { kind: "workspace" },
		name: e.entry.name,
		member: {
			kind: "pseudo-element",
			subject: i
		}
	}, n);
	switch (o.status) {
		case "resolved":
		case "unavailable": return;
		case "ambiguous": {
			let t = o.stage === "member" ? "ambiguous-surface" : "ambiguous-reference", n = o.stage === "member" ? `Documented pseudo-element "${r}" matches multiple CSS selectors.` : `Record "${e.entry.name}" is ambiguous in the CSS index.`;
			return Y({
				aspect: "record",
				rule: t,
				tag: "pseudo",
				message: n,
				record: e.entry.name,
				span: a
			});
		}
		case "invalid-subject": return Y({
			aspect: "record",
			rule: "invalid-surface-subject",
			tag: "pseudo",
			message: `Invalid @pseudo subject ${JSON.stringify(r)}.`,
			record: e.entry.name,
			span: a
		});
		case "missing": return Y({
			aspect: "record",
			rule: "surface-not-found",
			tag: "pseudo",
			message: `Documented pseudo-element "${r}" of "${e.entry.name}" has no matching CSS selector.`,
			record: e.entry.name,
			span: a
		});
		default: return;
	}
}
function I0(e) {
	return M0(e, e.entry.pseudoElements, {
		memberKind: "pseudo-element",
		aspect: "record",
		tag: "pseudo",
		message: (t) => `Pseudo-element "::${t}" of "${e.entry.name}" has no @pseudo description.`,
		scaffold: (e) => `@pseudo ::${e} — TODO.`
	});
}
function L0(e) {
	return e.entry.states.flatMap((t) => {
		let n = t.selector ?? (t.kind === "pseudo-class" ? `:${t.name}` : t.kind === "custom" ? t.name : `.${t.name}`);
		return !e.memberSpans.has(R("state", t.name)) || t.description?.trim() ? [] : [Y({
			aspect: "record",
			rule: "undocumented-surface",
			tag: "cssstate",
			message: `CSS state "${n}" of "${e.entry.name}" has no @cssstate description.`,
			record: e.entry.name,
			span: e.memberSpans.get(R("state", t.name)) ?? e.span,
			fix: a2(e.span, `@cssstate ${n} — TODO.`)
		})];
	});
}
function R0(e) {
	return P0(e, (e) => e.entry.states.flatMap((t) => {
		let n = e.memberSpans.get(R("state", t.name));
		return n ? [{
			kind: "state",
			selector: gs(t),
			span: n
		}] : [];
	}));
}
function z0(e, t, n) {
	if (t.canonicalName !== "cssstate" || !t.known || !t.enabled || !t.hasDivider) return;
	let r = t.argument.trim();
	if (r && e.selectorText.trim()) return V0(e, r, t.span ?? e.docCommentSpan ?? e.span, Mp({
		scope: { kind: "workspace" },
		name: e.entry.name,
		member: {
			kind: "state",
			subject: B0(r)
		}
	}, n));
}
function B0(e) {
	return e.startsWith(":") || e.startsWith("[") || e.startsWith(".") ? e : `:state(${e})`;
}
function V0(e, t, n, r) {
	switch (r.status) {
		case "resolved":
		case "unavailable": return;
		case "ambiguous": {
			let i = r.stage === "member";
			return Y({
				aspect: "record",
				rule: i ? "ambiguous-surface" : "ambiguous-reference",
				tag: "cssstate",
				message: i ? `Documented CSS state "${t}" matches multiple selectors.` : `Record "${e.entry.name}" is ambiguous in the CSS index.`,
				record: e.entry.name,
				span: n
			});
		}
		case "invalid-subject": return Y({
			aspect: "record",
			rule: "invalid-surface-subject",
			tag: "cssstate",
			message: `Invalid @cssstate subject ${JSON.stringify(t)}.`,
			record: e.entry.name,
			span: n
		});
		case "missing": return Y({
			aspect: "record",
			rule: "surface-not-found",
			tag: "cssstate",
			message: `Documented CSS state "${t}" of "${e.entry.name}" has no matching selector.`,
			record: e.entry.name,
			span: n
		});
		default: return;
	}
}
function H0(e, t) {
	return R(e === "keyframes" ? "animation" : e, t);
}
function U0(e) {
	return k0(e, W0);
}
function W0(e) {
	return [
		...e.entry.functions.map((e) => ({
			kind: "function",
			member: e
		})),
		...e.entry.animations.map((e) => ({
			kind: "keyframes",
			member: e
		})),
		...e.entry.layers.map((e) => ({
			kind: "layer",
			member: e
		}))
	].flatMap((t) => {
		let n = e.memberSpans.get(H0(t.kind, t.member.name));
		return n ? [{
			...t,
			span: n
		}] : [];
	});
}
function G0(e, t, n, r, i) {
	return Y({
		aspect: "record",
		rule: n,
		tag: t,
		message: r,
		record: e.entry.name,
		span: i
	});
}
function K0(e, t, n, r, i) {
	switch (e.status) {
		case "resolved":
		case "unavailable": return;
		case "ambiguous": return G0(t, n, e.stage === "member" ? "ambiguous-surface" : "ambiguous-reference", e.stage === "member" ? `Documented @${n} surface "${r}" matches multiple CSS at-rules.` : `Record "${t.entry.name}" is ambiguous in the CSS index.`, i);
		case "invalid-subject": return G0(t, n, "invalid-surface-subject", `Invalid @${n} subject ${JSON.stringify(r)}.`, i);
		case "missing": return G0(t, n, "surface-not-found", `Documented @${n} surface "${r}" has no matching CSS at-rule.`, i);
		default: return;
	}
}
function q0(e) {
	return (e.canonicalName === "function" || e.canonicalName === "keyframes" || e.canonicalName === "layer") && e.known && e.enabled && e.hasDivider;
}
function J0(e, t, n, r) {
	if (!q0(t)) return;
	let { canonicalName: i } = t, a = t.span ?? e.docCommentSpan ?? e.span;
	if (i === "function" && Ne.exec(r)?.[0] !== r) return G0(e, i, "invalid-surface-subject", `Invalid @${i} subject ${JSON.stringify(r)}.`, a);
	let o = i === "keyframes" ? "keyframes" : i;
	return K0(Op({
		scope: { kind: "workspace" },
		name: e.entry.name,
		member: {
			kind: o,
			subject: r
		}
	}, n), e, i, r, a);
}
function Y0(e, t) {
	return (e.authoredDocTags ?? []).flatMap((n) => !q0(n) || !n.argument.trim() ? [] : (n.canonicalName === "layer" ? n.argument.split(",") : [n.argument]).flatMap((r) => {
		let i = J0(e, n, t, r.trim());
		return i ? [i] : [];
	}));
}
function X0(e) {
	return [
		...e.entry.functions.map(({ name: e, description: t }) => ({
			kind: "function",
			name: e,
			description: t
		})),
		...e.entry.animations.map(({ name: e, description: t }) => ({
			kind: "keyframes",
			name: e,
			description: t
		})),
		...e.entry.layers.map(({ name: e, description: t }) => ({
			kind: "layer",
			name: e,
			description: t
		}))
	].flatMap(({ kind: t, name: n, description: r }) => !e.memberSpans.has(H0(t, n)) || r?.trim() ? [] : [Y({
		aspect: "record",
		rule: "undocumented-surface",
		tag: t,
		message: `CSS @${t} surface "${n}" of "${e.entry.name}" has no @${t} description.`,
		record: e.entry.name,
		span: e.memberSpans.get(H0(t, n)) ?? e.span,
		fix: a2(e.span, `@${t} ${n} — TODO.`)
	})]);
}
function Z0(e) {
	return e.entry.cssPropertiesDeclared.flatMap(({ name: t, description: n }) => {
		let r = e.memberSpans.get(R("property", t));
		return !r || n?.trim() ? [] : [Y({
			aspect: "custom-property",
			rule: "undocumented-surface",
			tag: "property",
			message: `Registered custom property "${t}" of "${e.entry.name}" has no @property description.`,
			record: e.entry.name,
			span: r,
			fix: a2(e.span, `@property ${t} — TODO.`)
		})];
	});
}
function Q0(e) {
	let t = O0(e);
	return e.records.flatMap((e) => [...D0(e, t, E0), ...j0(e)]);
}
function $0(e) {
	let t = U0(e), n = N0(e), r = R0(e);
	return (e) => [
		...D0(e, n, F0),
		...I0(e),
		...D0(e, r, z0),
		...L0(e),
		...Y0(e, t),
		...X0(e),
		...Z0(e)
	];
}
function ev(e, t, n) {
	let r = tv(t.component, n), i = nv(e, "memberOf", r);
	return i ? { diagnostics: [i] } : r?.status === "missing" ? { diagnostics: [G(e, "reference-not-found", `@memberOf references "${t.component}", but no documented record with that name was found.`, void 0, "memberOf")] } : r?.status === "ambiguous" ? { diagnostics: [lv(e, t.component, r.candidates.length, "memberOf", "@memberOf")] } : r?.status === "resolved" ? { parent: r.candidate.record } : { diagnostics: [] };
}
function tv(e, t) {
	let n = A(e);
	if (n.ok && !n.reference.member) return z(n.reference, t.referenceLookup);
}
function nv(e, t, n) {
	if (n?.status === "unavailable" && n.reason === "unknown-provider") return G(e, "reference-not-found", `Unknown provider "${n.providerId}".`, void 0, t);
}
function rv(e, t) {
	let n = e.entry.extends?.trim();
	if (!n) return [];
	let r = A(n);
	if (!r.ok || r.reference.member) return [G(e, "malformed-tag-header", `Invalid @extends record reference "${n}".`, void 0, "extends")];
	let i = z(r.reference, t.referenceLookup), a = nv(e, "extends", i);
	return a ? [a] : i.status === "missing" ? [G(e, "reference-not-found", `@extends references "${n}", but no documented record with that name was found.`, void 0, "extends")] : i.status === "ambiguous" ? [lv(e, n, i.candidates.length, "extends", "@extends")] : i.status !== "resolved" || t.inheritance.get(e)?.status !== "cycle" ? [] : [G(e, "inheritance-cycle", `Documentation inheritance for "${e.entry.name}" contains a cycle through "${i.candidate.record.entry.name}".`, void 0, "extends")];
}
function iv(e, t) {
	return t.membershipGraph.get(e) ?? t.membershipByEntry.get(e.entry);
}
function av(e, t) {
	if (!(t?.status !== "unresolved" || t.reason !== "conflict" || t.claims.some((e) => e.side !== "child") || t.claims.length < 2)) return G(e, "relationship-conflict", `Membership declarations for "${e.entry.name}" name conflicting parents.`, void 0, "memberOf");
}
function ov(e, t) {
	let { parent: n } = t, r = t.claims.find((e) => e.side === "child" && e.resolution.status === "resolved" && e.resolution.candidate.record === n);
	if (!r) return [];
	let i = [];
	return t.missingReciprocity && i.push(G(e, "missing-membership-reciprocity", `@memberOf "${n.entry.name}" isn't reflected by the parent's @member declaration.`, void 0, "memberOf")), t.restricted && !g1(n, e) && i.push(Ev(e, e.entry.name, r.target, "memberOf")), i;
}
function sv(e, t) {
	let n = [];
	for (let r of e.entry.memberOfDeclarations ?? (e.entry.memberOf ? [e.entry.memberOf] : [])) {
		let i = ev(e, r, t);
		"diagnostics" in i && n.push(...i.diagnostics);
	}
	let r = iv(e, t), i = av(e, r);
	return i && n.push(i), r?.status === "resolved" && n.push(...ov(e, r)), n;
}
function cv(e, t) {
	let n = [];
	for (let r of e.entry.members ?? []) {
		let i = tv(r, t), a = nv(e, "member", i);
		a ? n.push(a) : i?.status === "missing" ? n.push(G(e, "reference-not-found", `@member references "${r}", but no documented record with that name was found.`, void 0, "member")) : i?.status === "ambiguous" && n.push(lv(e, r, i.candidates.length, "member", "@member"));
	}
	return n;
}
function lv(e, t, n, r, i) {
	return G(e, "ambiguous-reference", `${i} references "${t}", but ${n} documented records with that name make the reference ambiguous.`, void 0, r);
}
function uv(e, t) {
	let n = [];
	for (let r of dv(e)) {
		let i = tv(r.name, t);
		if (i?.status !== "resolved") continue;
		let a = i.candidate.record, o = iv(a, t);
		o && o.status !== "none" && n.push(...pv(e, r, a, o));
	}
	return n;
}
function dv(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.entry.memberDeclarations ?? []) {
		let e = t.get(n.name);
		e ? e.private ||= n.private : t.set(n.name, { ...n });
	}
	return t.values();
}
function fv(e) {
	let t = new Set(e.claims.filter((e) => e.side === "parent").map((e) => e.owner.entry.name));
	for (let n of e.claims) n.side === "child" && n.resolution.status === "resolved" && t.add(n.resolution.candidate.record.entry.name);
	return [...t].toSorted();
}
function pv(e, t, n, r) {
	let i = r.status === "resolved" ? r.conflict : r.reason === "conflict", a = [];
	if (i && r.claims.find((e) => e.side === "parent")?.owner.entry === e.entry) {
		let n = fv(r);
		a.push(G(e, "relationship-conflict", `Membership declarations for "${t.name}" name conflicting parents (${n.join(", ")}).`, void 0, "member"));
	}
	return r.status !== "resolved" || r.parent.entry !== e.entry ? a : r.reciprocal ? (r.restrictionMismatch && a.push(G(e, "restriction-mismatch", `@member "${t.name}" and its @memberOf declaration disagree about whether membership is restricted.`, void 0, "member")), a) : (a.push(...mv(e, t, n, r)), a);
}
function mv(e, t, n, r) {
	let i = [];
	return r.missingReciprocity && i.push(G(e, "missing-membership-reciprocity", `@member "${t.name}" isn't reflected by the child's @memberOf declaration.`, void 0, "member")), r.restricted && !g1(e, n) && i.push(Ev(e, t.name, e.entry.name, "member")), i;
}
function hv(e) {
	let t = e.selectorSources;
	return t ? Ar(r1(e).flat()).flatMap(({ selector: e }) => P(e, t, "wrapper") === "found" ? [{
		kind: "wrapper",
		selector: e
	}] : []) : [];
}
function gv(e) {
	let { index: t } = e, n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
	for (let e of t.records) e.docCommentSpan && e.selectorText.trim() && (n.set(e, [
		...e.entry.modifiers.map((e) => ({
			kind: "modifier",
			selector: e.selector ?? t.matcher.selectorFor(e.name)
		})),
		...e.entry.parts.map((e) => ({
			kind: "part",
			selector: e.selector ?? `.${e.name}`
		})),
		...hv(e),
		...e.entry.states.filter((t) => e.memberSpans.has(R("state", t.name))).map((e) => ({
			kind: "state",
			selector: gs(e)
		})),
		...e.entry.pseudoElements.filter((t) => e.memberSpans.has(R("pseudo-element", t.name))).map((e) => ({
			kind: "pseudo-element",
			selector: `::${e.name}`
		}))
	]), r.set(e, [
		...e.entry.shadowParts.map((e) => ({
			kind: "csspart",
			member: e
		})),
		...e.entry.slots.map((e) => ({
			kind: "slot",
			member: e
		})),
		...e.entry.cssPropertiesDeclared.map((e) => ({
			kind: "property",
			member: e
		})),
		...e.entry.cssPropertiesConsumed.map((e) => ({
			kind: "token",
			member: e
		})),
		...W0(e)
	]));
	return {
		...e,
		membersComplete: e.membersComplete ?? e.namedMemberOccurrences === void 0,
		namedMemberOccurrences: e.namedMemberOccurrences ?? r,
		selectorMembersComplete: e.selectorMembersComplete ?? e.selectorMemberOccurrences === void 0,
		selectorMemberOccurrences: e.selectorMemberOccurrences ?? n
	};
}
function _v(e) {
	return {
		...e,
		sources: e.sources.map(gv)
	};
}
function vv(e) {
	if (e.effectLookup) return e.effectLookup;
	let { workspace: t, providers: n } = e.referenceLookup;
	return e.effectLookup = {
		workspace: _v(t),
		...n ? { providers: new Map([...n].map(([e, t]) => [e, _v(t)])) } : {}
	}, e.effectLookup;
}
function yv(e, t, n) {
	return Ar(e).some(({ selector: e }) => {
		let r = B(e, "wrapper");
		return r.status === "valid" && r.key === n && P(e, t, "wrapper") === "unavailable";
	});
}
function bv(e, t) {
	let n = Mp(e, t);
	if (n.status === "invalid-subject" || n.status === "unavailable") return n;
	let r = z(e, t);
	if (r.status !== "resolved") return n;
	let i = r.candidate.record, a = r1(i).flat();
	if (a.length === 0 || !i.selectorSources || !e.member) return { status: "unavailable" };
	let o = B(e.member.subject, "wrapper");
	return o.status !== "valid" || n.status !== "ambiguous" && yv(a, i.selectorSources, o.key) ? { status: "unavailable" } : n;
}
function xv(e, t) {
	switch (e.member?.kind) {
		case void 0: return z(e, t);
		case "modifier":
		case "part":
		case "state":
		case "pseudo-element": return Mp(e, t);
		case "wrapper": return bv(e, t);
		case "scope": return Np(e, t);
		case "media": return Pp(e, t);
		case "supports": return Ip(e, t);
		case "container": return Fp(e, t);
		default: return Op(e, t);
	}
}
function Sv(e, t, n, r) {
	return Y({
		aspect: "record",
		rule: n,
		tag: "affects",
		message: r,
		record: e.entry.name,
		span: t.span ?? e.docCommentSpan ?? e.span
	});
}
function Cv(e, t, n, r) {
	let i = A(n);
	if (!i.ok) return [Sv(e, t, "malformed-tag-header", `Invalid @affects target "${n}".`)];
	let a = z(i.reference, r);
	if (a.status === "unavailable" && a.reason === "unknown-provider") return [Sv(e, t, "reference-not-found", `Unknown provider "${a.providerId}".`)];
	let o = xv(i.reference, r);
	return o.status === "resolved" || o.status === "unavailable" ? [] : [Sv(e, t, wv(o), `@affects target "${n}" is ${o.status}.`)];
}
function wv(e) {
	return e.status === "missing" ? "reference-not-found" : e.status === "invalid-subject" ? "invalid-surface-subject" : "stage" in e && e.stage === "member" ? "ambiguous-surface" : "ambiguous-reference";
}
function Tv(e, t) {
	let n = (e.authoredDocTags ?? []).filter((e) => e.canonicalName === "affects" && e.known && e.enabled);
	if (n.length === 0) return [];
	let r = vv(t);
	return n.flatMap((n) => {
		let i = $i(n.argument);
		if (!i) return [Sv(e, n, "malformed-tag-header", "Invalid @affects header.")];
		let a = B(i.source, "modifier"), o = a.status === "valid" ? cc(e.entry.modifiers, a.key, (e) => t.siblingIndex.matcher.selectorFor(e)) : [], s = a.status === "invalid" ? Sv(e, n, "invalid-surface-subject", `Invalid modifier "${i.source}".`) : a.status === "valid" && o.length === 0 && e.selectorText.trim() ? Sv(e, n, "surface-not-found", `Modifier "${i.source}" is not defined in this record.`) : o.length > 1 ? Sv(e, n, "ambiguous-surface", `Modifier "${i.source}" is ambiguous in this record.`) : void 0;
		return [...s ? [s] : [], ...i.targets.flatMap((t) => Cv(e, n, t, r))];
	});
}
function Ev(e, t, n, r) {
	return G(e, "restricted-member-outside-structure", `"${t}" is restricted to "${n}", but the parent's @structure doesn't reference it.`, void 0, r);
}
function Dv(e, t) {
	if (!e.base || e.token !== e.base || !e.elementName) return [];
	let n = t.componentForClass(e.base);
	if (!n) return [];
	let r = n.elements?.default;
	if (!r) return [];
	let i = e.elementName.toLowerCase();
	return I2.exec(i) !== null || (r.any ? !r.exclude.includes(i) : r.allowed.includes(i)) ? [] : [Y({
		aspect: "element",
		rule: "disallowed-element",
		message: `"${n.className}" is not documented for <${i}> by @element constraints.`,
		record: n.name,
		span: e.loc
	})];
}
function Ov(e, t) {
	if (!e.base) return [];
	let n = t.componentForClass(e.base);
	if (!n) return [];
	let r = Z(e.token);
	return n.states.some((e) => e.name === r) ? [] : [Y({
		aspect: "state",
		rule: "unknown-state",
		message: `".${r}" is not a documented state of "${n.name}".`,
		record: n.name,
		span: e.loc
	})];
}
function kv(e, t) {
	if (!e.base) return [];
	let n = t.componentForClass(e.base);
	if (!n) return [];
	let r = Z(e.token);
	return n.parts.some((e) => (e.selector ? Oi(e.selector).name : e.name) === r || e.modifiers?.some((e) => e.name === r)) ? [] : [Y({
		aspect: "part",
		rule: "unknown-part",
		message: `".${r}" is not a documented part of "${n.name}".`,
		record: n.name,
		span: e.loc
	})];
}
function Av(e) {
	let t = e.authoredDocTags?.find((e) => [
		"component",
		"utility",
		"declaration"
	].includes(e.canonicalName ?? "") && e.known && e.enabled);
	if (!t?.span || t.hasDivider || t.argument.trim() !== e.entry.name) return;
	let n = {
		line: t.span.start.line,
		column: t.span.start.column + t.headerText.trimEnd().length
	};
	return { edits: [{
		span: {
			start: n,
			end: n
		},
		text: " - TODO."
	}] };
}
function jv(e, t) {
	let n = [], { entry: r } = e;
	(t.sameKindCounts.get(`${r.kind}:${r.name}`) ?? 0) > 1 && n.push(Y({
		aspect: "record",
		rule: "duplicate-record-id",
		message: `Record id "${r.name}" is duplicated for kind "${r.kind}" in this scope.`,
		record: r.name,
		span: e.span
	}));
	let i = t.nameKinds.get(r.name);
	return (i?.size ?? 0) > 1 && n.push(Y({
		aspect: "record",
		rule: "duplicate-record-id-cross-kind",
		message: `Record id "${r.name}" is shared across kinds (${[...i ?? []].toSorted().join(", ")}); use typed structure refs like @component ${r.name}.`,
		record: r.name,
		span: e.span
	})), n;
}
function Mv(e) {
	let t = e.entry.refs ?? [];
	if (t.length === 0) return [];
	let n = new Set((e.entry.annotations ?? []).map((e) => e.ref)), r = [];
	for (let i of t) {
		let t = typeof i == "object" ? i.ref : i;
		n.has(t) || r.push(Y({
			aspect: "record",
			rule: "unknown-annotation-ref",
			message: `@ref ${t} has no matching annotation in "${e.entry.name}".`,
			record: e.entry.name,
			span: e.span
		}));
	}
	return r;
}
function Nv(e) {
	let t = new Set(e.entry.decorators), n = [];
	if (t.has("readonly") || t.has("frozen")) {
		let r = t.has("frozen") ? "frozen" : "readonly";
		for (let [t, i] of e.propertyValues ?? []) i.size <= 1 || n.push(Y({
			aspect: "record",
			rule: "readonly-redefinition",
			message: `@${r} record "${e.entry.name}" redefines "${t}" with multiple values (${[...i].map((e) => X(e)).join(", ")}).`,
			record: e.entry.name,
			span: e.span
		}));
	}
	return n;
}
function Pv(e, t) {
	let n = new Set(e.entry.decorators);
	if (!n.has("sealed") && !n.has("frozen")) return [];
	let r = n.has("frozen") ? "frozen" : "sealed", i = [];
	for (let n of e.resetValueUsages ?? []) {
		let a = t.disallowedKeyword(n.value);
		a && i.push(Y({
			aspect: "record",
			rule: "sealed-reset-value",
			message: `@${r} record "${e.entry.name}" uses disallowed reset-like value keyword "${a}" on "${n.property}".`,
			record: e.entry.name,
			span: n.span ?? e.span
		}));
	}
	return i;
}
function Fv(e, t) {
	let n = [], r = Iv(e);
	r && n.push(r);
	let i = e.entry.releaseStage;
	i !== void 0 && !t.releaseStages.has(i) && n.push(Y({
		aspect: "record",
		rule: "unknown-release-stage",
		message: `Release stage "${i}" isn't configured.`,
		record: e.entry.name,
		span: e.docCommentSpan ?? e.span
	})), e.entry.summary?.trim() || n.push(Y({
		aspect: "record",
		rule: "missing-summary",
		message: `Record "${e.entry.name}" has no description in its header.`,
		record: e.entry.name,
		span: e.span,
		fix: Av(e)
	}));
	let { naming: a } = t;
	return a?.component && e.entry.kind === "component" && e.entry.className.startsWith(".") && !a.component.test(Z(e.entry.className)) && n.push(Y({
		aspect: "record",
		rule: "component-name-case",
		message: `Component class "${e.entry.className}" doesn't match the configured name case.`,
		record: e.entry.name,
		span: e.span
	})), n;
}
function Iv(e) {
	let t = e.authoredDocTags?.find((e) => e.canonicalName === "deprecated");
	if (t?.known && t.enabled && !t.argument.trim()) return Y({
		aspect: "record",
		rule: "record-deprecation-requires-replacement",
		tag: "deprecated",
		message: `Deprecated record "${e.entry.name}" doesn't identify a replacement.`,
		record: e.entry.name,
		span: t.span ?? e.docCommentSpan ?? e.span
	});
}
function Lv(e, t) {
	return Dv(e, t);
}
function Rv(e, t) {
	return Ov(e, t);
}
function zv(e, t) {
	return kv(e, t);
}
function Bv(e, t) {
	for (let n of e.records) {
		let e = n.entry.cssPropertiesDeclared.findIndex((e) => e.name === t);
		if (e !== -1) return {
			record: n,
			index: e
		};
	}
}
function Vv(e, t) {
	let n = t.cssPropertyRegistrations?.get(e.name)?.syntax;
	return n === void 0 ? e.syntax : Xy(n);
}
function Hv(e, t, n) {
	n && e.push("", `${t}: ${X(n)}`);
}
function Uv(e, t, n) {
	Hv(e, "Value", t ?? n);
}
function Wv(e, t, n, r, i, a) {
	let o = [`${X(e)}${r?.syntax ? ` — ${o2(r.syntax)}` : ""}`];
	return Uv(o, t, r?.initialValue), Hv(o, "Resolves to", n), r?.description && i && o.push("", __(i, r.description, a)), { contents: Nf(o.join("\n")) };
}
function Gv(e, t, n, r, i, a) {
	if (!a) return;
	let o = e_(a, r);
	if (!(o.skipped || o.ok)) return Y({
		aspect: "custom-property",
		rule: "invalid-default-value",
		message: `${n} ${X(r)} of ${X(e.name)} doesn't match its syntax ${X(a)}.`,
		record: t,
		span: i
	});
}
function Kv(e, t) {
	if (!e.fallback) return;
	let n = Bv(t, e.name);
	if (!n) return;
	let r = n.record.entry.cssPropertiesDeclared.at(n.index);
	if (!r) return;
	let i = Vv(r, n.record);
	if (!i) return;
	let a = e_(i, e.fallback);
	if (!(a.skipped || a.ok)) return Y({
		aspect: "custom-property",
		rule: "invalid-fallback-value",
		message: `${X(`var(${e.name}, …)`)} fallback ${X(e.fallback)} doesn't match the declared syntax ${X(i)}.`,
		span: e.loc
	});
}
function qv(e) {
	if (H2.has(e)) return "obsolete-element";
	if (!V2.has(e) && $e.exec(e)?.[0] !== e) return "unknown-element";
}
function Jv(e, t, n, r) {
	let i = hs(n.startsWith("!") ? n.slice(1) : n);
	if (i?.kind !== "tag") return;
	let { name: a } = i, o = qv(a);
	if (o) return K(o, o === "obsolete-element" ? `Element "${a}" is obsolete.` : `Element "${a}" isn't a known element or valid custom element name.`, t, r === -1 ? e.span : q(e, r, r + n.length), "element");
}
function Yv(e, t) {
	if (e.canonicalName !== "element" || !x0(e)) return [];
	let n = [], r = e.text.indexOf("@") + e.name.length + 1;
	for (let i of J(e).split(",")) {
		let a = i.trim(), o = e.text.indexOf(a, r);
		o !== -1 && (r = o + a.length);
		let s = Jv(e, t, a, o);
		s && n.push(s);
	}
	return n;
}
function Xv(e) {
	let t = qr(e);
	if (!(!t?.prefixed || e.slice(t.authoredName.length).trim().length > 0)) return t.canonicalName;
}
function Zv(e) {
	return e.trim() ? e.split(",").map((e) => {
		let t = e.trim(), n = Xv(t);
		return {
			subject: t,
			...n ? { name: n } : {}
		};
	}) : [];
}
function Qv(e) {
	let t = /* @__PURE__ */ new Map(), n = new Set(e.entry.cssPropertiesConsumed.map(({ name: e }) => e)), r = [];
	for (let i of e.authoredDocTags ?? []) i.canonicalName === "token" && i.known && i.enabled && e0(i.proseText) && r.push(...$v(e, i, n, t));
	return r;
}
function $v(e, t, n, r) {
	let i = t.proseText.trim().replaceAll(/\r\n?/gu, "\n");
	return Zv(t.argument.trim()).flatMap(({ name: a }) => !a || !n.has(a) || !ey(r, a, i) ? [] : [K("conflicting-token-description", `Consumed token "${a}" has a conflicting description; the first nonempty description is retained.`, e.entry.name, t.span, t.canonicalName)]);
}
function ey(e, t, n) {
	let r = e.get(t);
	return r === void 0 ? (e.set(t, n), !1) : r !== n;
}
function ty(e) {
	let t = new Set(e.entry.cssPropertiesConsumed.map(({ name: e }) => e));
	return (e.authoredDocTags ?? []).flatMap((n) => n.canonicalName !== "token" || !n.known || !n.enabled || !n.hasDivider ? [] : Zv(n.argument.trim()).flatMap(({ subject: r, name: i }) => i ? t.has(i) ? [] : [{
		...K("surface-not-found", `Documented token "${i}" isn't consumed by a var() reference in "${e.entry.name}".`, e.entry.name, n.span),
		tag: "token"
	}] : [{
		...K("invalid-surface-subject", `Invalid consumed-token subject ${JSON.stringify(r)}.`, e.entry.name, n.span),
		tag: "token"
	}]));
}
function ny(e) {
	return W2.has(e);
}
function ry(e, t) {
	let n = t.trim();
	return e === "syntax" ? Xy(n) ?? n : e === "inherits" ? n.toLowerCase() : e === "initial" ? op(n) : n;
}
function iy(e, t, n) {
	let r = e.stylesheetPropertyRegistrations?.get(t) ?? e.cssPropertyRegistrations?.get(t);
	if (r) return n === "syntax" ? r.syntax : n === "inherits" ? r.inherits : r.initialValue;
}
function ay(e, t, n, r, i, a = t.span) {
	let o = iy(e, n, r);
	if (o !== void 0 && ry(r, i) !== ry(r, o)) return K("property-descriptor-conflict", `Authored ${r} "${i.trim()}" for "${n}" conflicts with its @property descriptor "${o}".`, e.entry.name, a, t.canonicalName);
}
function oy(e, t, n) {
	let r = [], i = J(t), a = qr(i);
	t.hasDivider && a && i.slice(a.authoredName.length).trim() && r.push(K("invalid-surface-subject", `Invalid @property subject ${JSON.stringify(i)}; use {@syntax ...} for descriptors.`, e.entry.name, t.span, t.canonicalName));
	for (let i of t.headerMetadata) {
		let a = sy(e, t, n, i);
		a && r.push(a);
	}
	return r;
}
function sy(e, t, n, r) {
	if (!ny(r.tag)) return;
	let i = r.end - +!!r.closed, a = t.headerText.slice(r.nameEnd, i).trim() || (r.tag === "inherits" ? "true" : "");
	if (a) return ay(e, t, n, r.tag, a, q(t, r.start, r.end));
}
function cy(e) {
	let t = e.authoredDocTags ?? [], n = [];
	for (let r of t) if (r.known && r.enabled && r.canonicalName === "property") {
		let t = qr(r.argument);
		t && n.push(...oy(e, r, t.canonicalName));
	}
	return n;
}
function ly(e) {
	let t = [];
	for (let [n, r] of e.cssPropertyRegistrations ?? []) {
		if (r.syntax === void 0) continue;
		let i = Xy(r.syntax), a = i === void 0 ? "The CSS syntax descriptor must be a single quoted string." : Yg(i);
		a && t.push(K("invalid-property-syntax", `Invalid syntax for "${n}": ${a}`, e.entry.name, r.syntaxSpan));
	}
	return t.push(...dy(e)), t;
}
function uy(e, t) {
	let n = [];
	for (let r of e.headerMetadata) {
		if (r.tag !== "syntax") continue;
		let i = r.end - +!!r.closed, a = e.headerText.slice(r.nameEnd, i).trim(), o = Yg(Xy(a) ?? a);
		o && n.push(K("invalid-property-syntax", `Invalid authored property syntax: ${o}`, t, q(e, r.start, r.end), "property"));
	}
	return n;
}
function dy(e) {
	let t = [];
	for (let n of e.authoredDocTags ?? []) n.known && n.enabled && n.canonicalName === "property" && t.push(...uy(n, e.entry.name));
	return t;
}
function fy(e) {
	return e.canonicalName === "container" || e.canonicalName === "media" || e.canonicalName === "supports";
}
function py(e, t, n) {
	let r = {
		scope: { kind: "workspace" },
		name: t.name,
		kind: t.kind,
		member: {
			kind: e.canonicalName,
			subject: e.argument
		}
	};
	return e.canonicalName === "media" ? Pp(r, n) : e.canonicalName === "supports" ? Ip(r, n) : Fp(r, n);
}
function my(e, t, n) {
	switch (e.status) {
		case "resolved":
		case "unavailable": return;
		case "ambiguous": return e.stage === "member" ? void 0 : K("ambiguous-reference", `Record "${n}" is ambiguous in the CSS index.`, n, t.span);
		case "invalid-subject": return K("invalid-surface-subject", `Invalid @${t.canonicalName} condition subject ${JSON.stringify(t.argument)}.`, n, t.span);
		case "missing": return K("surface-not-found", `Documented @${t.canonicalName} condition has no matching CSS occurrence.`, n, t.span);
		default: return;
	}
}
function hy(e) {
	return gy(e, (e, t, n) => {
		if (!fy(t) || !t.known || !t.enabled || $1(t, e.entry.name)) return [];
		let r = my(py(t, e.entry, n), t, e.entry.name);
		return r ? [r] : [];
	});
}
function gy(e, t) {
	let n = { workspace: {
		complete: !0,
		sources: [{ index: e }]
	} };
	return e.records.flatMap((e) => (e.authoredDocTags ?? []).flatMap((r) => T0(t(e, r, n), r)));
}
function _y(e, t, n, r) {
	return {
		...K(e, t, n, r),
		tag: "scope"
	};
}
function vy(e, t, n) {
	if (e.recordsForName(t.entry.name).filter(({ entry: e }) => e.kind === t.entry.kind).length > 1) return [_y("ambiguous-reference", `Record "${t.entry.name}" is ambiguous in the CSS index.`, t.entry.name, n.span)];
	let r = t.scopeOccurrences;
	return r ? r.length === 0 ? [_y("surface-not-found", "Documented @scope has no matching CSS occurrence.", t.entry.name, n.span)] : r.length > 1 ? [_y("ambiguous-surface", "Subjectless @scope matches multiple CSS occurrences.", t.entry.name, n.span)] : [] : [];
}
function yy(e, t, n) {
	switch (e.status) {
		case "resolved":
		case "unavailable": return;
		case "ambiguous": return _y(e.stage === "member" ? "ambiguous-surface" : "ambiguous-reference", e.stage === "member" ? "Documented @scope matches multiple CSS occurrences." : `Record "${n}" is ambiguous in the CSS index.`, n, t.span);
		case "invalid-subject": return _y("invalid-surface-subject", `Invalid @scope prelude ${JSON.stringify(t.argument)}.`, n, t.span);
		case "missing": return _y("surface-not-found", "Documented @scope has no matching CSS occurrence.", n, t.span);
		default: return;
	}
}
function by(e) {
	return gy(e, (t, n, r) => {
		if (n.canonicalName !== "scope" || !n.known || !n.enabled || !n.hasDivider || $1(n, t.entry.name)) return [];
		if (!n.argument.trim()) return vy(e, t, n);
		let i = yy(Np({
			scope: { kind: "workspace" },
			name: t.entry.name,
			kind: t.entry.kind,
			member: {
				kind: "scope",
				subject: n.argument
			}
		}, r), n, t.entry.name);
		return i ? [i] : [];
	});
}
function xy(e, t, n, r, i) {
	let a = V_(e, t, r);
	if (a.status === "unavailable") return [];
	if (a.status === "invalid-subject") return [K("invalid-surface-subject", `Invalid @for modifier selector ${JSON.stringify(r)}.`, t.entry.name, i)];
	if (a.status === "missing") return [K("surface-not-found", `@remarks ${n} targets no CSS modifier matching ${JSON.stringify(r)}.`, t.entry.name, i)];
	if (a.status === "ambiguous") return [K("ambiguous-surface", `@for selector ${JSON.stringify(r)} matches multiple CSS modifiers.`, t.entry.name, i)];
	let o = a.modifier;
	return (n === "deprecation" ? o?.deprecated : o?.alias) === void 0 ? [K("modifier-guidance-mismatch", `@remarks ${n} targets ${JSON.stringify(r)}, which has no matching ${n} relationship.`, t.entry.name, i)] : [];
}
function Sy(e, t, n) {
	if (n.canonicalName !== "remarks" || !n.known || !n.enabled || $1(n, t.entry.name) || n.remarkKind !== "deprecation" && n.remarkKind !== "alias") return [];
	let r = n.headerMetadata.find(({ tag: e }) => e === "for");
	if (!r || h0(n, r, t.entry.name)) return [];
	let i = n.headerText.slice(r.nameEnd, r.end - +!!r.closed).trim();
	return xy(e, t, n.remarkKind, i, q(n, r.start, r.end));
}
function Cy(e) {
	return gy(e, (t, n) => Sy(e, t, n));
}
function wy(e) {
	let t = new Set(e.entry.annotations.filter((e) => e.private).map(({ ref: e }) => e));
	return t.size === 0 ? [] : (e.authoredDocTags ?? []).flatMap((n) => {
		if (n.canonicalName !== "ref" || !n.known || !n.enabled || n.headerMetadata.some(({ tag: e }) => e === "private")) return [];
		let r = n.argument.trim().split(A2, 1)[0];
		if (!r) return [];
		let i = U2.test(r) ? Number(r) : r;
		return t.has(i) ? [K("public-ref-to-private-annotation", `Public @ref "${r}" targets a private annotation.`, e.entry.name, n.span, n.canonicalName)] : [];
	});
}
function Ty(e) {
	let t = /* @__PURE__ */ new Map(), n = [];
	for (let r of e.authoredDocTags ?? []) {
		if (r.canonicalName !== "annotation" || !r.known || !r.enabled) continue;
		let i = J(r).trim().split(A2, 1)[0], a = r.proseText.trim().replaceAll(/\r\n?/gu, "\n");
		i && e0(a) && ey(t, i, a) && n.push(K("conflicting-annotation-definition", `Annotation "${i}" has conflicting definitions.`, e.entry.name, r.span, r.canonicalName));
	}
	return n;
}
function Ey(e, t, n, r) {
	let i = t, a = [];
	for (let t of e) {
		let e = t.tag ?? r?.(t), o = (e && n?.[e]?.[t.rule]) ?? i[t.rule] ?? "warn";
		o !== "off" && a.push({
			...t,
			severity: o === "error" ? "error" : "warning"
		});
	}
	return a;
}
function Dy(e, t) {
	return e.line - t.line || e.column - t.column;
}
function Oy(e, t) {
	let n = t.span?.start;
	if (n) for (let r of e.records) {
		if (t.record !== void 0 && r.entry.name !== t.record) continue;
		let e = r.authoredDocTags?.find((e) => ky(e, n));
		if (e) return e.canonicalName;
	}
}
function ky(e, t) {
	return !!(e.canonicalName && e.span && Dy(e.span.start, t) <= 0 && Dy(t, e.span.end) < 0);
}
function Ay(e) {
	let t = [], n = /* @__PURE__ */ new Set();
	for (let r of e.authoredDocTags ?? []) r.known && r.enabled && r.allowMultiple === !1 && r.canonicalName && (n.has(r.canonicalName) ? t.push(K("duplicate-singleton-tag", `Block tag "@${r.name}" repeats singleton "@${r.canonicalName}".`, e.entry.name, r.span, r.canonicalName)) : n.add(r.canonicalName)), t.push(...T0([
		...w0(r, e.entry.name),
		...C0(r, e.entry.name),
		...Yv(r, e.entry.name),
		...Ny(r, e.entry.name),
		...jy(r, e.entry.name),
		...My(r, e.entry.name),
		...(r.inlineTagCandidates ?? []).filter(({ known: e }) => !e).map(({ name: t, start: n, end: i }) => K("unknown-inline-tag", `Unknown inline tag "{@${t}}".`, e.entry.name, q(r, n, i)))
	], r));
	return t;
}
function jy(e, t) {
	let { prose: n } = e;
	return !e.known || !e.enabled || n?.mode !== "markdown" ? [] : Mf(n.text).map(({ start: e, end: r }) => K("unsafe-prose-link", "Markdown link destination isn't allowed for public output.", t, K1(n.text, n.span?.start, e, r)));
}
function My(e, t) {
	let { prose: n } = e;
	return !e.known || !e.enabled || !n || !Xn(n.text) ? [] : [K("markdown-unclosed-fence", "Fenced Markdown code block isn't closed.", t, e.span ?? n.span)];
}
function Ny(e, t) {
	let { prose: n } = e;
	return !e.known || !e.enabled || n?.mode !== "plain" ? [] : qs(n.text).map(({ start: e, end: r, kind: i }) => K("markdown-in-plain-prose", `Markdown ${i} syntax appears in prose configured for plain-text rendering.`, t, K1(n.text, n.span?.start, e, r)));
}
function Py(e, t) {
	if (e.remarkKind !== void 0 && (!e.remarkKindKnown || e.remarkKindEnabled === !1)) return;
	let n = e.remarkKind === void 0 ? void 0 : `remarks.${e.remarkKind}`;
	return (n === void 0 ? void 0 : t.get(n)) ?? t.get("remarks");
}
function Fy(e, t) {
	return (e.exampleLabels ?? []).map((e) => ({
		label: e,
		position: t.get(`example.${e}`)
	})).filter((e) => e.position !== void 0);
}
function Iy(e, t) {
	let n = e.text.indexOf("@") + e.name.length + 1, r = t.map(({ label: t }) => e.text.indexOf(t, n));
	if (r.some((e) => e < 0)) return {
		ambiguous: t.map(({ label: e }) => e),
		span: e.span
	};
	let i = Math.min(...r), a = Math.max(...t.map(({ label: e }, t) => r[t] + e.length));
	return {
		ambiguous: t.map(({ label: e }) => e),
		span: q(e, i, a)
	};
}
function Ly(e, t) {
	let n = Fy(e, t);
	return new Set(n.map(({ position: e }) => e)).size > 1 ? Iy(e, n) : { position: n[0]?.position ?? t.get("example") };
}
function Ry(e, t) {
	return !e.known || !e.enabled ? {} : e.canonicalName === "remarks" ? { position: Py(e, t) } : e.canonicalName === "example" ? Ly(e, t) : {};
}
function zy(e, t) {
	return !!($1(e, t) ?? s0(e, t));
}
function By(e, t, n, r) {
	if (zy(e, t)) return;
	let i = Ry(e, n);
	if (i.ambiguous) {
		r.diagnostics.push(K("tag-order", `Example labels ${i.ambiguous.map((e) => JSON.stringify(e)).join(", ")} match different configured positions.`, t, i.span, e.canonicalName));
		return;
	}
	if (i.position === void 0) return;
	let a = e.canonicalName === "remarks" && e.remarkKind !== void 0 ? `@remarks ${e.remarkKind}` : e.canonicalName === "example" && e.exampleLabels?.length ? `@example ${e.exampleLabels.join(", ")}` : `@${e.name}`;
	r.previous !== void 0 && i.position < r.previous.position && r.diagnostics.push(K("tag-order", `Block tag "${a}" is out of the configured order after "${r.previous.description}".`, t, e.span, e.canonicalName)), r.previous = {
		position: i.position,
		description: a
	};
}
function Vy(e, t) {
	let n = { diagnostics: [] }, r = new Map(t.map((e, t) => [e, t]));
	for (let t of e.authoredDocTags ?? []) By(t, e.entry.name, r, n);
	return n.diagnostics;
}
function Hy(e, t) {
	let n = e.records.flatMap((e) => (e.authoredDocTags ?? []).flatMap((n) => {
		if (!x0(n)) return [];
		let r = J1(n, e.entry.name, t?.sinceFormat), i = $1(n, e.entry.name);
		return T0([...r ? [r] : [], ...i ? [] : Q1(n, e.entry.name, t)], n);
	}));
	return [
		...e.records.flatMap((e) => e.docPreludeSpan ? [K("unattached-prose", "Text before the first block tag isn't attached to documentation.", e.entry.name, e.docPreludeSpan)] : []),
		...e.records.flatMap(Ay),
		...e.records.flatMap(ty),
		...e.records.flatMap(Qv),
		...e.records.flatMap(cy),
		...e.records.flatMap(ly),
		...e.records.flatMap(wy),
		...e.records.flatMap(Ty),
		...hy(e),
		...by(e),
		...Cy(e),
		...n,
		...t?.tagOrder?.length ? e.records.flatMap((e) => Vy(e, t.tagOrder ?? [])) : []
	];
}
function Uy(e, t = Pg, n, r, i, a, o, s) {
	let c = { ...t };
	return a?.tagOrder?.length && !Wh(t, "tag-order") && c["tag-order"] === "off" && (c["tag-order"] = "warn"), Ey([
		...Hy(e, a),
		...L2.model(e, n, r ?? a?.structureIgnore, i, a, s),
		...y2.model(e),
		...R2.model(e, n),
		...z2.model(e),
		...B2.model(e)
	], c, o, o && Object.keys(o).length > 0 ? (t) => Oy(e, t) : void 0);
}
function Wy(e, t, n = Pg) {
	return Ey(e.flatMap((e) => B2.assignment(e, t)), n);
}
function Gy(e, t, n = Pg) {
	return Ey(e.flatMap((e) => {
		let n = Lv(e, t), r = e.base ? t.matcher.usageKind(e.token, e.base) : void 0;
		return r === "state" ? [...n, ...Rv(e, t)] : r === "element" ? [...n, ...zv(e, t)] : [...n, ...y2.classUsage(e, t)];
	}), n);
}
var Ky, qy, Jy, Yy, Xy, Zy, Qy, $y, e2, t2, n2, r2, i2, Y, a2, o2, X, s2, c2, l2, u2, d2, f2, p2, m2, Z, h2, g2, _2, v2, y2, b2, x2, S2, C2, w2, T2, E2, D2, O2, k2, A2, j2, M2, N2, P2, F2, I2, L2, R2, z2, B2, V2, H2, U2, W2;
function G2() {
	return (G2 = t((() => {
		Gg(), mt(), m(), es(), Gs(), wt(), bf(), Pf(), Cl(), Uh(), Ky = { types: {
			"alpha()": "[ alpha(from <color> / [<alpha-value> | none]) | alpha(from <color> / [<alpha-value> | none | alpha]) ]",
			"alpha-value": "<number> | <percentage>",
			"angle-percentage": "[ <angle> | <percentage> ]",
			"angular-color-hint": "<angle-percentage> | <zero>",
			"angular-color-stop": "<color> <color-stop-angle>?",
			"angular-color-stop-list": "<angular-color-stop> , [ <angular-color-hint>? , <angular-color-stop> ]#?",
			"cf-image": "[ <image> | <color> ] && <percentage [0,100]>?",
			"cmyk-component": "<number> | <percentage> | none",
			color: "<color-base> | currentColor | <system-color> | <contrast-color()> | <device-cmyk()> | <light-dark-color>",
			"color()": "[ color( [from <color>]? <colorspace-params> [ / [ <alpha-value> | none ] ]? ) | color( from <color> <predefined-rgb> [ <number> | <percentage> | none | r | g | b | alpha ]{3} [ / [ <alpha-value> | none | r | g | b | alpha ] ]? ) | color( from <color> <xyz-space> [ <number> | <percentage> | none | x | y | z | alpha ]{3} [ / [ <alpha-value> | none | x | y | z | alpha ] ]? ) | color( from <color> <dashed-ident> [ <number> | <percentage> | none | <ident> ]+ [ / [ <alpha-value> | none | <ident> ] ]? ) ]",
			"color-base": "<hex-color> | <color-function> | <named-color> | <color-mix()> | transparent",
			"color-function": "<rgb()> | <rgba()> | <hsl()> | <hsla()> | <hwb()> | <lab()> | <lch()> | <oklab()> | <oklch()> | <ictcp()> | <jzazbz()> | <jzczhz()> | <alpha()> | <color()> | <hdr-color()>",
			"color-interpolation-method": "in [ <rectangular-color-space> | <polar-color-space> <hue-interpolation-method>? | <custom-color-space> ]",
			"color-mix()": "color-mix( <color-interpolation-method>? , [ <color> && <percentage [0,100]>? ]#)",
			"color-stop-angle": "[ <angle-percentage> | <zero> ]{1,2}",
			"color-stop-length": "<length-percentage>{1,2}",
			"color-stop-list": "<linear-color-stop> , [ <linear-color-hint>? , <linear-color-stop> ]#?",
			"colorspace-params": "[<custom-params> | <predefined-rgb-params> | <xyz-params>]",
			"conic-gradient()": "conic-gradient( [ <conic-gradient-syntax> ] )",
			"conic-gradient-syntax": "[ [ [ from [ <angle> | <zero> ] ]? [ at <position> ]? ] || <color-interpolation-method> ]? , <angular-color-stop-list>",
			"contrast-color()": "contrast-color( [ [ <color> && [ tbd-fg | tbd-bg ] && <target-contrast>? ] | [ <color> && [ tbd-fg | tbd-bg ] && <target-contrast>, <color># ] ] )",
			"cross-fade()": "cross-fade( <cf-image># )",
			"custom-color-space": "<dashed-ident>",
			"custom-params": "<dashed-ident> [ <number> | <percentage> | none ]+",
			"deprecated-color": "ActiveBorder | ActiveCaption | AppWorkspace | Background | ButtonHighlight | ButtonShadow | CaptionText | InactiveBorder | InactiveCaption | InactiveCaptionText | InfoBackground | InfoText | Menu | MenuText | Scrollbar | ThreeDDarkShadow | ThreeDFace | ThreeDHighlight | ThreeDLightShadow | ThreeDShadow | Window | WindowFrame | WindowText",
			"device-cmyk()": "<legacy-device-cmyk-syntax> | <modern-device-cmyk-syntax>",
			"element()": "element( <id-selector> )",
			gradient: "[ <linear-gradient()> | <repeating-linear-gradient()> | <radial-gradient()> | <repeating-radial-gradient()> | <conic-gradient()> | <repeating-conic-gradient()> ]",
			"hdr-color()": "color-hdr([ <color> && <number [0,∞]>? ]#{2})",
			"hsl()": "[ <legacy-hsl-syntax> | <modern-hsl-syntax> ]",
			"hsla()": "[ <legacy-hsla-syntax> | <modern-hsla-syntax> ]",
			hue: "<number> | <angle>",
			"hue-interpolation-method": "[ shorter | longer | increasing | decreasing ] hue",
			"hwb()": "[ hwb([from <color>]? [<hue> | none] [<percentage> | <number> | none] [<percentage> | <number> | none] [ / [<alpha-value> | none] ]? ) | hwb(from <color> [<hue> | none | h | w | b | alpha] [<percentage> | <number> | none | h | w | b | alpha] [<percentage> | <number> | none | h | w | b | alpha] [ / [<alpha-value> | none | h | w | b | alpha] ]? ) ]",
			"ictcp()": "[ ictcp([from <color>]? [<percentage> | <number> | none] [<percentage> | <number> | none] [<percentage> | <number> | none] [ / [<alpha-value> | none] ]? ) | ictcp(from <color> [<percentage> | <number> | none | i | ct | cp | alpha] [<percentage> | <number> | none | i | ct | cp | alpha] [<percentage> | <number> | none | i | ct | cp | alpha] [ / [<alpha-value> | none | i | ct | cp | alpha] ]? ) ]",
			"id-selector": "<hash-token>",
			image: "<url> | <image()> | <image-set()> | <cross-fade()> | <element()> | <gradient>",
			"image()": "image( <image-tags>? [ <image-src>? , <color>? ]! )",
			"image-set()": "image-set( <image-set-option># )",
			"image-set-option": "[ <image> | <string> ] [ <resolution> || type(<string>) ]?",
			"image-src": "[ <url> | <string> ]",
			"image-tags": "[ ltr | rtl ]",
			integer: "<number-token>",
			"jzazbz()": "[ jzazbz([from <color>]? [<percentage> | <number> | none] [<percentage> | <number> | none] [<percentage> | <number> | none] [ / [<alpha-value> | none] ]? ) | jzazbz(from <color> [<percentage> | <number> | none | jz | az | bz | alpha] [<percentage> | <number> | none | jz | az | bz | alpha] [<percentage> | <number> | none | jz | az | bz | alpha] [ / [<alpha-value> | none | jz | az | bz | alpha] ]? ) ]",
			"jzczhz()": "[ jzczhz([from <color>]? [<percentage> | <number> | none] [<percentage> | <number> | none] [<hue> | none] [ / [<alpha-value> | none] ]? ) | jzczhz(from <color> [<percentage> | <number> | none | jz | cz | hz | alpha] [<percentage> | <number> | none | jz | cz | hz | alpha] [<hue> | none | jz | cz | hz | alpha] [ / [<alpha-value> | none | jz | cz | hz | alpha] ]? ) ]",
			"lab()": "[ lab([from <color>]? [<percentage> | <number> | none] [<percentage> | <number> | none] [<percentage> | <number> | none] [ / [<alpha-value> | none] ]? ) | lab(from <color> [<percentage> | <number> | none | l | a | b | alpha] [<percentage> | <number> | none | l | a | b | alpha] [<percentage> | <number> | none | l | a | b | alpha] [ / [<alpha-value> | none | l | a | b | alpha] ]? ) ]",
			"lch()": "[ lch([from <color>]? [<percentage> | <number> | none] [<percentage> | <number> | none] [<hue> | none] [ / [<alpha-value> | none] ]? ) | lch(from <color> [<percentage> | <number> | none | l | c | h | alpha] [<percentage> | <number> | none | l | c | h | alpha] [<hue> | none | l | c | h | alpha] [ / [<alpha-value> | none | l | c | h | alpha] ]? ) ]",
			"legacy-device-cmyk-syntax": "device-cmyk( <number>#{4} )",
			"legacy-hsl-syntax": "hsl( <hue>, <percentage>, <percentage>, <alpha-value>? )",
			"legacy-hsla-syntax": "hsla( <hue>, <percentage>, <percentage>, <alpha-value>? )",
			"legacy-rgb-syntax": "rgb( <percentage>#{3} , <alpha-value>? ) | rgb( <number>#{3} , <alpha-value>? )",
			"legacy-rgba-syntax": "rgba( <percentage>#{3} , <alpha-value>? ) | rgba( <number>#{3} , <alpha-value>? )",
			"length-percentage": "[ <length> | <percentage> ]",
			"light-dark-color": "light-dark(<color>, <color>)",
			"linear-color-hint": "<length-percentage>",
			"linear-color-stop": "<color> <color-stop-length>?",
			"linear-gradient()": "linear-gradient( [ <linear-gradient-syntax> ] )",
			"linear-gradient-syntax": "[ [ <angle> | <zero> | to <side-or-corner> ] || <color-interpolation-method> ]? , <color-stop-list>",
			"matrix3d()": "matrix3d( <number>#{16} )",
			"modern-device-cmyk-syntax": "device-cmyk( <cmyk-component>{4} [ / [ <alpha-value> | none ] ]? )",
			"modern-hsl-syntax": "[ hsl([from <color>]? [<hue> | none] [<percentage> | <number> | none] [<percentage> | <number> | none] [ / [<alpha-value> | none] ]? ) | hsl(from <color> [<hue> | none | h | s | l | alpha] [<percentage> | <number> | none | h | s | l | alpha] [<percentage> | <number> | none | h | s | l | alpha] [ / [<alpha-value> | none | h | s | l | alpha] ]? ) ]",
			"modern-hsla-syntax": "[ hsla([from <color>]? [<hue> | none] [<percentage> | <number> | none] [<percentage> | <number> | none] [ / [<alpha-value> | none] ]? ) | hsla(from <color> [<hue> | none | h | s | l | alpha] [<percentage> | <number> | none | h | s | l | alpha] [<percentage> | <number> | none | h | s | l | alpha] [ / [<alpha-value> | none | h | s | l | alpha] ]? ) ]",
			"modern-rgb-syntax": "[ rgb( [ from <color> ]? [ <number> | <percentage> | none]{3} [ / [<alpha-value> | none] ]? ) | rgb( from <color> [ <number> | <percentage> | none | r | g | b | alpha]{3} [ / [<alpha-value> | none | r | g | b | alpha] ]? ) ]",
			"modern-rgba-syntax": "[ rgba( [ from <color> ]? [ <number> | <percentage> | none]{3} [ / [<alpha-value> | none] ]? ) | rgba( from <color> [ <number> | <percentage> | none | r | g | b | alpha]{3} [ / [<alpha-value> | none | r | g | b | alpha] ]? ) ]",
			"named-color": "aliceblue | antiquewhite | aqua | aquamarine | azure | beige | bisque | black | blanchedalmond | blue | blueviolet | brown | burlywood | cadetblue | chartreuse | chocolate | coral | cornflowerblue | cornsilk | crimson | cyan | darkblue | darkcyan | darkgoldenrod | darkgray | darkgreen | darkgrey | darkkhaki | darkmagenta | darkolivegreen | darkorange | darkorchid | darkred | darksalmon | darkseagreen | darkslateblue | darkslategray | darkslategrey | darkturquoise | darkviolet | deeppink | deepskyblue | dimgray | dimgrey | dodgerblue | firebrick | floralwhite | forestgreen | fuchsia | gainsboro | ghostwhite | gold | goldenrod | gray | green | greenyellow | grey | honeydew | hotpink | indianred | indigo | ivory | khaki | lavender | lavenderblush | lawngreen | lemonchiffon | lightblue | lightcoral | lightcyan | lightgoldenrodyellow | lightgray | lightgreen | lightgrey | lightpink | lightsalmon | lightseagreen | lightskyblue | lightslategray | lightslategrey | lightsteelblue | lightyellow | lime | limegreen | linen | magenta | maroon | mediumaquamarine | mediumblue | mediumorchid | mediumpurple | mediumseagreen | mediumslateblue | mediumspringgreen | mediumturquoise | mediumvioletred | midnightblue | mintcream | mistyrose | moccasin | navajowhite | navy | oldlace | olive | olivedrab | orange | orangered | orchid | palegoldenrod | palegreen | paleturquoise | palevioletred | papayawhip | peachpuff | peru | pink | plum | powderblue | purple | rebeccapurple | red | rosybrown | royalblue | saddlebrown | salmon | sandybrown | seagreen | seashell | sienna | silver | skyblue | slateblue | slategray | slategrey | snow | springgreen | steelblue | tan | teal | thistle | tomato | turquoise | violet | wheat | white | whitesmoke | yellow | yellowgreen | transparent",
			"oklab()": "[ oklab([from <color>]? [<percentage> | <number> | none] [<percentage> | <number> | none] [<percentage> | <number> | none] [ / [<alpha-value> | none] ]? ) | oklab(from <color> [<percentage> | <number> | none | l | a | b | alpha] [<percentage> | <number> | none | l | a | b | alpha] [<percentage> | <number> | none | l | a | b | alpha] [ / [<alpha-value> | none | l | a | b | alpha] ]? ) ]",
			"oklch()": "[ oklch([from <color>]? [<percentage> | <number> | none] [<percentage> | <number> | none] [<hue> | none] [ / [<alpha-value> | none] ]? ) | oklch(from <color> [<percentage> | <number> | none | l | c | h | alpha] [<percentage> | <number> | none | l | c | h | alpha] [<hue> | none | l | c | h | alpha] [ / [<alpha-value> | none | l | c | h | alpha] ]? ) ]",
			"perspective()": "perspective( [ <length [0,∞]> | none ] )",
			"polar-color-space": "hsl | hwb | lch | oklch",
			position: "<position-one> | <position-two> | <position-four>",
			"position-four": "[ [ [ left | right | x-start | x-end ] <length-percentage> ] && [ [ top | bottom | y-start | y-end ] <length-percentage> ] | [ [ block-start | block-end ] <length-percentage> ] && [ [ inline-start | inline-end ] <length-percentage> ] | [ [ start | end ] <length-percentage> ]{2} ]",
			"position-one": "[ left | center | right | top | bottom | x-start | x-end | y-start | y-end | block-start | block-end | inline-start | inline-end | <length-percentage> ]",
			"position-two": "[ [ left | center | right | x-start | x-end ] && [ top | center | bottom | y-start | y-end ] | [ left | center | right | x-start | x-end | <length-percentage> ] [ top | center | bottom | y-start | y-end | <length-percentage> ] | [ block-start | center | block-end ] && [ inline-start | center | inline-end ] | [ start | center | end ]{2} ]",
			"predefined-rgb": "srgb | srgb-linear | display-p3 | display-p3-linear | a98-rgb | prophoto-rgb | rec2020 | rec2100-pq | rec2100-hlg | rec2100-linear",
			"predefined-rgb-params": "<predefined-rgb> [ <number> | <percentage> | none ]{3}",
			"radial-extent": "closest-corner | closest-side | farthest-corner | farthest-side",
			"radial-gradient()": "radial-gradient( [ <radial-gradient-syntax> ] )",
			"radial-gradient-syntax": "[ [ [ <radial-shape> || <radial-size> ]? [ at <position> ]? ] || <color-interpolation-method>]? , <color-stop-list>",
			"radial-shape": "circle | ellipse",
			"radial-size": "<radial-extent> | <length [0,∞]> | <length-percentage [0,∞]>{2}",
			"rectangular-color-space": "srgb | srgb-linear | display-p3 | display-p3-linear | a98-rgb | prophoto-rgb | rec2020 | lab | oklab | <xyz-space>",
			"repeating-conic-gradient()": "repeating-conic-gradient( [ <conic-gradient-syntax> ] )",
			"repeating-linear-gradient()": "repeating-linear-gradient( [ <linear-gradient-syntax> ] )",
			"repeating-radial-gradient()": "repeating-radial-gradient( [ <radial-gradient-syntax> ] )",
			"rgb()": "[ <legacy-rgb-syntax> | <modern-rgb-syntax> ]",
			"rgba()": "[ <legacy-rgba-syntax> | <modern-rgba-syntax> ]",
			"rotate3d()": "rotate3d( <number> , <number> , <number> , [ <angle> | <zero> ] )",
			"rotateX()": "rotateX( [ <angle> | <zero> ] )",
			"rotateY()": "rotateY( [ <angle> | <zero> ] )",
			"rotateZ()": "rotateZ( [ <angle> | <zero> ] )",
			"scale()": "scale( [ <number> | <percentage> ]#{1,2} )",
			"scale3d()": "scale3d( [ <number> | <percentage> ]#{3} )",
			"scaleX()": "scaleX( [ <number> | <percentage> ] )",
			"scaleY()": "scaleY( [ <number> | <percentage> ] )",
			"scaleZ()": "scaleZ( [ <number> | <percentage> ] )",
			"side-or-corner": "[left | right] || [top | bottom]",
			"system-color": "AccentColor | AccentColorText | ActiveText | ButtonBorder | ButtonFace | ButtonText | Canvas | CanvasText | Field | FieldText | GrayText | Highlight | HighlightText | LinkText | Mark | MarkText | SelectedItem | SelectedItemText | VisitedText | <deprecated-color>",
			"target-contrast": "<wcag2>",
			"transform-function": "<scale3d()> | <scale()> | <scaleX()> | <scaleY()> | <scaleZ()> | <translate3d()> | <translate()> | <translateX()> | <translateY()> | <translateZ()> | <rotate3d()> | <rotate()> | <rotateX()> | <rotateY()> | <rotateZ()> | <skew()> | <skewX()> | <skewY()> | <matrix3d()> | <matrix()> | <perspective()>",
			"transform-list": "<transform-function>+",
			"translate3d()": "translate3d( <length-percentage> , <length-percentage> , <length> )",
			"translateZ()": "translateZ( <length> )",
			wcag2: "wcag2 | wcag2([<number> | [ aa | aaa ] && large? ])",
			"xyz-params": "<xyz-space> [ <number> | <percentage> | none ]{3}",
			"xyz-space": "xyz | xyz-d50 | xyz-d65"
		} }, qy = ["contrast-color"], Jy = new Set(xt), Yy = /* @__PURE__ */ new Set([
			"initial",
			"inherit",
			"unset",
			"revert",
			"revert-layer",
			"default"
		]), Xy = ms, Zy = "-cssdoc-syntax-probe", Qy = ee(Ky), $y = /* @__PURE__ */ new Map(), e2 = new Set(qy), t2 = Object.freeze({
			ok: !0,
			skipped: !0
		}), n2 = {
			"alpha()": "https://drafts.csswg.org/css-color-5/#funcdef-alpha",
			"alpha-value": "https://drafts.csswg.org/css-color-4/#typedef-color-alpha-value",
			angle: "https://drafts.csswg.org/css-values-4/#angle-value",
			"angle-percentage": "https://drafts.csswg.org/css-values-4/#typedef-angle-percentage",
			"angular-color-hint": "https://drafts.csswg.org/css-images-4/#typedef-angular-color-hint",
			"angular-color-stop": "https://drafts.csswg.org/css-images-4/#typedef-angular-color-stop",
			"angular-color-stop-list": "https://drafts.csswg.org/css-images-4/#typedef-angular-color-stop-list",
			"cf-image": "https://drafts.csswg.org/css-images-4/#typedef-cf-image",
			"cmyk-component": "https://drafts.csswg.org/css-color-5/#typedef-cmyk-component",
			color: "https://drafts.csswg.org/css-color-5/#typedef-color",
			"color()": "https://drafts.csswg.org/css-color-5/#funcdef-color",
			"color-base": "https://drafts.csswg.org/css-color-5/#typedef-color-base",
			"color-function": "https://drafts.csswg.org/css-color-hdr-1/#typedef-color-function",
			"color-interpolation-method": "https://drafts.csswg.org/css-color-5/#color-interpolation-method",
			"color-mix()": "https://drafts.csswg.org/css-color-5/#funcdef-color-mix",
			"color-stop-angle": "https://drafts.csswg.org/css-images-4/#typedef-color-stop-angle",
			"color-stop-length": "https://drafts.csswg.org/css-images-4/#typedef-color-stop-length",
			"color-stop-list": "https://drafts.csswg.org/css-images-4/#typedef-color-stop-list",
			"colorspace-params": "https://drafts.csswg.org/css-color-5/#typedef-colorspace-params",
			"conic-gradient()": "https://drafts.csswg.org/css-images-4/#funcdef-conic-gradient",
			"conic-gradient-syntax": "https://drafts.csswg.org/css-images-4/#typedef-conic-gradient-syntax",
			"contrast-color()": "https://drafts.csswg.org/css-color-6/#funcdef-contrast-color",
			"cross-fade()": "https://drafts.csswg.org/css-images-4/#funcdef-cross-fade",
			"custom-color-space": "https://drafts.csswg.org/css-color-5/#typedef-custom-color-space",
			"custom-ident": "https://drafts.csswg.org/css-values-4/#identifier-value",
			"custom-params": "https://drafts.csswg.org/css-color-5/#typedef-custom-params",
			"dashed-ident": "https://drafts.csswg.org/css-values-4/#typedef-dashed-ident",
			"deprecated-color": "https://drafts.csswg.org/css-color-4/#typedef-deprecated-color",
			"device-cmyk()": "https://drafts.csswg.org/css-color-5/#funcdef-device-cmyk",
			"element()": "https://drafts.csswg.org/css-images-4/#funcdef-element",
			gradient: "https://drafts.csswg.org/css-images-4/#typedef-gradient",
			"hash-token": "https://drafts.csswg.org/css-syntax-3/#typedef-hash-token",
			"hdr-color()": "https://drafts.csswg.org/css-color-hdr-1/#funcdef-hdr-color",
			"hex-color": "https://drafts.csswg.org/css-color-4/#typedef-hex-color",
			"hsl()": "https://drafts.csswg.org/css-color-4/#funcdef-hsl",
			"hsla()": "https://drafts.csswg.org/css-color-4/#funcdef-hsla",
			hue: "https://drafts.csswg.org/css-color-4/#typedef-hue",
			"hue-interpolation-method": "https://drafts.csswg.org/css-color-5/#typedef-hue-interpolation-method",
			"hwb()": "https://drafts.csswg.org/css-color-5/#funcdef-hwb",
			"ictcp()": "https://drafts.csswg.org/css-color-hdr-1/#funcdef-ictcp",
			"id-selector": "https://drafts.csswg.org/selectors-4/#typedef-id-selector",
			ident: "https://drafts.csswg.org/css-values-4/#typedef-ident",
			image: "https://drafts.csswg.org/css-images-4/#typedef-image",
			"image()": "https://drafts.csswg.org/css-images-5/#funcdef-image",
			"image-set()": "https://drafts.csswg.org/css-images-4/#funcdef-image-set",
			"image-set-option": "https://drafts.csswg.org/css-images-4/#typedef-image-set-option",
			"image-src": "https://drafts.csswg.org/css-images-5/#typedef-image-src",
			"image-tags": "https://drafts.csswg.org/css-images-5/#typedef-image-tags",
			integer: "https://drafts.csswg.org/css-values-4/#integer-value",
			"jzazbz()": "https://drafts.csswg.org/css-color-hdr-1/#funcdef-jzazbz",
			"jzczhz()": "https://drafts.csswg.org/css-color-hdr-1/#funcdef-jzczhz",
			"lab()": "https://drafts.csswg.org/css-color-5/#funcdef-lab",
			"lch()": "https://drafts.csswg.org/css-color-5/#funcdef-lch",
			"legacy-device-cmyk-syntax": "https://drafts.csswg.org/css-color-5/#typedef-legacy-device-cmyk-syntax",
			"legacy-hsl-syntax": "https://drafts.csswg.org/css-color-4/#typedef-legacy-hsl-syntax",
			"legacy-hsla-syntax": "https://drafts.csswg.org/css-color-4/#typedef-legacy-hsla-syntax",
			"legacy-rgb-syntax": "https://drafts.csswg.org/css-color-4/#typedef-legacy-rgb-syntax",
			"legacy-rgba-syntax": "https://drafts.csswg.org/css-color-4/#typedef-legacy-rgba-syntax",
			length: "https://drafts.csswg.org/css-values-4/#length-value",
			"length-percentage": "https://drafts.csswg.org/css-values-4/#typedef-length-percentage",
			"light-dark-color": "https://drafts.csswg.org/css-color-5/#typedef-light-dark-color",
			"linear-color-hint": "https://drafts.csswg.org/css-images-4/#typedef-linear-color-hint",
			"linear-color-stop": "https://drafts.csswg.org/css-images-4/#typedef-linear-color-stop",
			"linear-gradient()": "https://drafts.csswg.org/css-images-3/#funcdef-linear-gradient",
			"linear-gradient-syntax": "https://drafts.csswg.org/css-images-4/#typedef-linear-gradient-syntax",
			"matrix3d()": "https://drafts.csswg.org/css-transforms-2/#funcdef-matrix3d",
			"modern-device-cmyk-syntax": "https://drafts.csswg.org/css-color-5/#typedef-modern-device-cmyk-syntax",
			"modern-hsl-syntax": "https://drafts.csswg.org/css-color-5/#typedef-modern-hsl-syntax",
			"modern-hsla-syntax": "https://drafts.csswg.org/css-color-5/#typedef-modern-hsla-syntax",
			"modern-rgb-syntax": "https://drafts.csswg.org/css-color-5/#typedef-modern-rgb-syntax",
			"modern-rgba-syntax": "https://drafts.csswg.org/css-color-5/#typedef-modern-rgba-syntax",
			"named-color": "https://drafts.csswg.org/css-color-4/#typedef-named-color",
			number: "https://drafts.csswg.org/css-values-4/#number-value",
			"number-token": "https://drafts.csswg.org/css-syntax-3/#typedef-number-token",
			"oklab()": "https://drafts.csswg.org/css-color-5/#funcdef-oklab",
			"oklch()": "https://drafts.csswg.org/css-color-5/#funcdef-oklch",
			percentage: "https://drafts.csswg.org/css-values-4/#percentage-value",
			"perspective()": "https://drafts.csswg.org/css-transforms-2/#funcdef-perspective",
			"polar-color-space": "https://drafts.csswg.org/css-color-5/#typedef-polar-color-space",
			position: "https://drafts.csswg.org/css-values-5/#typedef-position",
			"position-four": "https://drafts.csswg.org/css-values-5/#typedef-position-four",
			"position-one": "https://drafts.csswg.org/css-values-5/#typedef-position-one",
			"position-two": "https://drafts.csswg.org/css-values-5/#typedef-position-two",
			"predefined-rgb": "https://drafts.csswg.org/css-color-hdr-1/#typedef-predefined-rgb",
			"predefined-rgb-params": "https://drafts.csswg.org/css-color-5/#typedef-predefined-rgb-params",
			"radial-extent": "https://drafts.csswg.org/css-images-3/#typedef-radial-extent",
			"radial-gradient()": "https://drafts.csswg.org/css-images-3/#funcdef-radial-gradient",
			"radial-gradient-syntax": "https://drafts.csswg.org/css-images-4/#typedef-radial-gradient-syntax",
			"radial-shape": "https://drafts.csswg.org/css-images-3/#typedef-radial-shape",
			"radial-size": "https://drafts.csswg.org/css-images-3/#typedef-radial-size",
			"rectangular-color-space": "https://drafts.csswg.org/css-color-5/#typedef-rectangular-color-space",
			"repeating-conic-gradient()": "https://drafts.csswg.org/css-images-4/#funcdef-repeating-conic-gradient",
			"repeating-linear-gradient()": "https://drafts.csswg.org/css-images-4/#funcdef-repeating-linear-gradient",
			"repeating-radial-gradient()": "https://drafts.csswg.org/css-images-4/#funcdef-repeating-radial-gradient",
			resolution: "https://drafts.csswg.org/css-values-4/#resolution-value",
			"rgb()": "https://drafts.csswg.org/css-color-4/#funcdef-rgb",
			"rgba()": "https://drafts.csswg.org/css-color-4/#funcdef-rgba",
			"rotate3d()": "https://drafts.csswg.org/css-transforms-2/#funcdef-rotate3d",
			"rotateX()": "https://drafts.csswg.org/css-transforms-2/#funcdef-rotatex",
			"rotateY()": "https://drafts.csswg.org/css-transforms-2/#funcdef-rotatey",
			"rotateZ()": "https://drafts.csswg.org/css-transforms-2/#funcdef-rotatez",
			"scale()": "https://drafts.csswg.org/css-transforms-2/#funcdef-scale",
			"scale3d()": "https://drafts.csswg.org/css-transforms-2/#funcdef-scale3d",
			"scaleX()": "https://drafts.csswg.org/css-transforms-2/#funcdef-scalex",
			"scaleY()": "https://drafts.csswg.org/css-transforms-2/#funcdef-scaley",
			"scaleZ()": "https://drafts.csswg.org/css-transforms-2/#funcdef-scalez",
			"side-or-corner": "https://drafts.csswg.org/css-images-4/#typedef-side-or-corner",
			"src()": "https://drafts.csswg.org/css-values-4/#funcdef-src",
			string: "https://drafts.csswg.org/css-values-4/#string-value",
			"system-color": "https://drafts.csswg.org/css-color-4/#typedef-system-color",
			"target-contrast": "https://drafts.csswg.org/css-color-6/#typedef-target-contrast",
			time: "https://drafts.csswg.org/css-values-4/#time-value",
			"transform-function": "https://drafts.csswg.org/css-transforms-2/#typedef-transform-function",
			"transform-list": "https://drafts.csswg.org/css-transforms-1/#typedef-transform-list",
			"translate3d()": "https://drafts.csswg.org/css-transforms-2/#funcdef-translate3d",
			"translateZ()": "https://drafts.csswg.org/css-transforms-2/#funcdef-translatez",
			url: "https://drafts.csswg.org/css-values-4/#url-value",
			"url()": "https://drafts.csswg.org/css-values-4/#funcdef-url",
			"url-modifier": "https://drafts.csswg.org/css-values-4/#typedef-url-modifier",
			"url-token": "https://drafts.csswg.org/css-syntax-3/#typedef-url-token",
			wcag2: "https://drafts.csswg.org/css-color-6/#typedef-wcag2",
			"xyz-params": "https://drafts.csswg.org/css-color-5/#typedef-xyz-params",
			"xyz-space": "https://drafts.csswg.org/css-color-4/#typedef-xyz-space",
			zero: "https://drafts.csswg.org/css-values-4/#zero-value"
		}, r2 = /<(?<name>[a-z][\w-]*)>/gu, i2 = { color: "https://developer.mozilla.org/en-US/docs/Web/CSS/color_value" }, Y = (e) => ({
			...e,
			severity: "warning"
		}), a2 = (e, t) => {
			if (!e) return;
			let n = Math.max(1, e.start.column), r = " ".repeat(n - 1), i = {
				line: e.end.line,
				column: 1
			};
			return { edits: [{
				span: {
					start: i,
					end: i
				},
				text: `${r} * ${t}\n`
			}] };
		}, o2 = (e) => {
			let t = r_(e, (e, t) => {
				let n = `[\`<${e}>\`](${t})`, r = n_(e);
				return r ? `${n} ([spec](${r}))` : n;
			});
			return t === e ? `\`${e}\`` : t;
		}, X = (e) => `\`${e}\``, s2 = new RegExp(E, "gu"), c2 = (e) => Ca(Ys(e, "plain")).replaceAll(s2, "  \n"), l2 = (e) => `${"*".repeat(2)}${e}${"*".repeat(2)}`, u2 = (e) => `\$(${e})`, d2 = (e) => e ? ` — ${H(e)}` : "", f2 = "_—_", p2 = (e, t = 0) => e.flatMap((e) => {
			let n = "  ".repeat(t);
			if (e.variants !== void 0) return e.variants.flatMap((e) => [
				`${n}@variant${e.name ? ` ${e.name}` : ""} {`,
				...p2(e.nodes, t + 1),
				`${n}}`
			]);
			let r = e.description ? ` /* ${e.description} */` : "", i = e.colocated ? `:is(${e.colocated})` : "", a = `${e.selector}${i}`;
			return e.children.length > 0 ? [
				`${n}${a} {${r}`,
				...p2(e.children, t + 1),
				`${n}}`
			] : [`${n}${a}${r}`];
		}), m2 = {
			baseHref: "/",
			extension: ".md"
		}, Z = (e) => e.startsWith(".") ? e.slice(1) : e, h2 = (e) => e.split("*").map((e) => RegExp.escape(e)).join(`${Ie.source}*`), g2 = new RegExp(lt, "gu"), _2 = (e, t) => {
			if (t.startsWith(".")) {
				let n = Z(t);
				return F_(e, n) || I_(e, n) || P_(e, t);
			}
			return P_(e, t) || e.includes(t);
		}, v2 = /* @__PURE__ */ new Set([
			"AttributeSelector",
			"ClassSelector",
			"IdSelector",
			"PseudoClassSelector"
		]), y2 = {
			model(e) {
				let t = [];
				for (let n of e.records) {
					for (let r of n.entry.modifiers) t.push(...G_(n, r, e));
					t.push(...K_(n, e));
				}
				return t;
			},
			classUsage(e, t) {
				if (!e.base || !t.matcher.looksLikeUsage(e.token, e.base)) return [];
				let n = t.componentForClass(e.base);
				if (!n) return [];
				let r = t.matcher.selectorFor(t.matcher.normalizeMember(e.token));
				if (!t.isModifier(e.base, e.token)) return [Y({
					aspect: "modifier",
					rule: "unknown-modifier",
					message: `"${r}" is not a documented modifier of "${n.name}".`,
					record: n.name,
					span: e.loc
				})];
				let i = t.deprecationOf(e.base, e.token);
				if (i) {
					let a = i.canonical ? `use "${sc(i.target) ?? t.matcher.selectorFor(i.canonical)}"` : i.note ?? "no replacement given";
					return [Y({
						aspect: "modifier",
						rule: "deprecated-modifier",
						message: `Modifier "${r}" of "${n.name}" is deprecated — ${a}.`,
						record: n.name,
						span: e.loc
					})];
				}
				return [];
			},
			completions(e, t, n = m2) {
				let r = t.componentForClass(e);
				if (!r) return [];
				let i = o_(r, t, n);
				if (!i) return [];
				let a = {
					...n,
					view: n.viewForEntry?.(r) ?? n.view
				}, o = n1(r, t, n), s = i.modifiers.map((e) => {
					let n = t.matcher.normalizeMember($_(e)), r = o.get(n), s = r && t.globalPrecedence === "global" ? r : {
						entry: i,
						modifier: e,
						references: a
					};
					return o.delete(n), {
						label: $_(e),
						kind: "modifier",
						detail: s.modifier.prop,
						documentation: e1(s),
						deprecated: !!s.modifier.deprecated,
						sortText: `0-${$_(e)}`
					};
				}), c = [...o.values()].map((e) => {
					let t = e1(e);
					return {
						label: $_(e.modifier),
						kind: "modifier",
						detail: e.modifier.prop,
						documentation: t ? `${t} (global)` : "(global)",
						deprecated: !!e.modifier.deprecated,
						sortText: `1-${$_(e.modifier)}`
					};
				});
				return [...s, ...c];
			},
			hover(e, t, n, r = m2) {
				let i = n.componentForClass(e), a = (e) => n.matcher.matchesModifier(n.matcher.normalizeMember($_(e)), n.matcher.normalizeMember(t));
				if (!i?.modifiers.some(a)) return;
				let o = o_(i, n, r), s = o?.modifiers.find(a);
				if (!o || !s) return;
				let c = a_(r, i);
				return { contents: Nf([`${X(s.selector ?? n.matcher.selectorFor(s.name))} — modifier of ${X(o.className)}`, ...Q_(s, n, (e) => __(o, e, c))].join("\n")) };
			},
			definition(e, t, n) {
				let r = n.componentForClass(e);
				return r ? n.location(r.name, R("modifier", n.matcher.normalizeMember(t))) : void 0;
			}
		}, b2 = /^[.#]/u, x2 = new RegExp(rt, "gu"), S2 = (e, t) => e.includes("*") ? RegExp(`^${e.split("*").map((e) => RegExp.escape(e)).join(".*")}$`, "u").test(t) : e === t, C2 = Me, w2 = /^(?<kind>component|name|utility|declaration)\s+(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)(?:\s+(?<restricted>restricted))?$/u, T2 = /^(?<identifier>[\w-]+(?:\.[\w-]+)*)\s+\(\s*(?<profile>--[\w-]+)\s*\)(?:\s+(?<restricted>restricted))?$/u, E2 = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u, D2 = /\s/u, O2 = /[\r\n]/u, k2 = /^\s$/u, A2 = /\s/u, j2 = /* @__PURE__ */ new Set([
			"component",
			"declaration",
			"utility",
			"selector",
			"modifier",
			"part",
			"wrapper",
			"csspart",
			"pseudo",
			"property",
			"cssstate",
			"element",
			"function",
			"keyframes",
			"layer",
			"container",
			"supports",
			"media",
			"member",
			"memberOf",
			"affects",
			"extends",
			"stage",
			"since"
		]), M2 = /* @__PURE__ */ new Set([
			"deprecated",
			"usage",
			"compat",
			"a11y",
			"accessibility",
			"todo"
		]), N2 = /* @__PURE__ */ new Set(["example", "structure"]), P2 = {
			component: /* @__PURE__ */ new Set(["private"]),
			utility: /* @__PURE__ */ new Set(["private"]),
			declaration: /* @__PURE__ */ new Set(["private"]),
			modifier: /* @__PURE__ */ new Set([
				"as",
				"interaction",
				"global",
				"deprecated",
				"replacement",
				"alias"
			]),
			part: /* @__PURE__ */ new Set(["as"]),
			wrapper: /* @__PURE__ */ new Set(["as"]),
			property: /* @__PURE__ */ new Set([
				"syntax",
				"initial",
				"inherits"
			]),
			element: /* @__PURE__ */ new Set(["profile"]),
			member: /* @__PURE__ */ new Set(["restricted"]),
			memberOf: /* @__PURE__ */ new Set(["restricted"]),
			example: /* @__PURE__ */ new Set(["private"]),
			annotation: /* @__PURE__ */ new Set(["private"]),
			ref: /* @__PURE__ */ new Set(["private"]),
			remarks: /* @__PURE__ */ new Set(["for", "private"])
		}, F2 = /^(?:\*\*\s*\*\*|__\s*__|\*\s*\*|_\s*_)$/u, I2 = /^[a-z][\d._a-z]*-[\d\-._a-z]+$/u, L2 = {
			model(e, t, n = [], r = e, i, a) {
				let o = z1(e, t, n, r, i, a), s = $0(e), c = [];
				for (let t of e.records) {
					let n = [
						...jv(t, o),
						...Mv(t),
						...Nv(t),
						...Pv(t, o),
						...Fv(t, o),
						...rv(t, o),
						...s(t)
					];
					p1(t, o, n), n.push(...sv(t, o), ...cv(t, o), ...uv(t, o), ...Tv(t, o), ..._1(t, e), ...y1(t, e)), c.push(...n);
				}
				return c;
			},
			completions(e, t = m2) {
				return e.entries.flatMap((n) => {
					let r = o_(n, e, t);
					if (!r) return [];
					let i = t.viewForEntry?.(n) ?? t.view, a = m_(r, {
						...t,
						view: i
					}), o = r.visibility === "internal";
					return [{
						label: Z(r.className),
						kind: "component",
						detail: o ? `${r.kind} · Internal` : r.kind,
						documentation: a && Nf(H(a)),
						deprecated: !!r.deprecated,
						sortText: `${o ? "1" : "0"}-${Z(r.className)}`
					}];
				});
			},
			hover(e, t, n = "full", r, i, a, o = "vscode", s = m2) {
				return N_(e, t, n, r, i, a, o, s);
			},
			definition(e, t) {
				let n = t.componentForClass(e);
				return n ? t.location(n.name, "record") : void 0;
			}
		}, R2 = { model(e, t) {
			return I1(e, t);
		} }, z2 = { model(e) {
			return Q0(e);
		} }, B2 = {
			model(e) {
				let t = [];
				for (let n of e.records) for (let r of n.entry.cssPropertiesDeclared) {
					let i = n.entry.name, a = e.location(i, R("property", r.name))?.span;
					if (r.initialValue === void 0) continue;
					let o = Gv(r, i, "Initial value", r.initialValue, a, Vv(r, n));
					o && t.push(o);
				}
				return t;
			},
			assignment(e, t) {
				let n = Bv(t, e.name);
				if (!n) return [];
				let r = Vv(n.record.entry.cssPropertiesDeclared[n.index], n.record);
				if (!r) return [];
				let i = e_(r, e.value);
				return i.skipped || i.ok ? [] : [Y({
					aspect: "custom-property",
					rule: "invalid-property-value",
					message: `${X(e.value)} doesn't match the declared syntax ${X(r)} of ${X(e.name)}.`,
					record: n.record.entry.name,
					span: e.loc
				})];
			},
			propertyUsage(e, t, n) {
				let r = [], i = Kv(e, t);
				return i && r.push(i), n.propertyNamespaces?.some((t) => V1(e.name, t)) && !Bv(t, e.name) && r.push(Y({
					aspect: "custom-property",
					rule: "unknown-custom-property",
					message: `${X(e.name)} is not a documented custom property.`,
					span: e.loc
				})), r;
			},
			completions(e, t = m2) {
				return e.records.flatMap(({ entry: n }) => {
					let r = o_(n, e, t);
					if (!r) return [];
					let i = a_(t, n);
					return r.cssPropertiesDeclared.map((e) => ({
						label: e.name,
						kind: "property",
						detail: e.syntax,
						documentation: e.description ? Nf(__(r, e.description, i)) : void 0
					}));
				});
			},
			hover(e, t, n = t, r = m2) {
				let i = Bv(t, e), { declared: a, resolved: o } = n.resolveCustomProperty(e);
				if (!i && a === void 0) return;
				let s = i && o_(i.record.entry, t, r);
				if (!i || s) return Wv(e, a, o, i && s ? s.cssPropertiesDeclared[i.index] : void 0, s, a_(r, i?.record.entry));
			},
			definition(e, t) {
				let n = Bv(t, e);
				return n ? t.location(n.record.entry.name, R("property", e)) : void 0;
			}
		}, V2 = new Set(ht.map((e) => e.toLowerCase())), H2 = new Set(gt.map((e) => e.toLowerCase())), U2 = /^\d+$/u, W2 = /* @__PURE__ */ new Set([
			"syntax",
			"initial",
			"inherits"
		]);
	})))();
}
// packages/embedded/dist/index.mjs
function K2(e, t) {
	let n = 0, r = t + 1;
	for (; r < e.length; r++) {
		let t = e[r];
		if (t === "{") n++;
		else if (t === "}") {
			if (n--, n === 0) return r + 1;
		} else t === "'" || t === "\"" ? r = q2(e, r, t) : t === "`" && (r = J2(e, r));
	}
	return r;
}
function q2(e, t, n) {
	let r = t + 1;
	for (; r < e.length; r++) if (e[r] === "\\") r++;
	else if (e[r] === n) return r;
	return r;
}
function J2(e, t) {
	let n = t + 1;
	for (; n < e.length; n++) if (e[n] === "\\") n++;
	else if (e[n] === "`") return n;
	else e[n] === "$" && e[n + 1] === "{" && (n = K2(e, n) - 1);
	return n;
}
function Y2(e) {
	let t = [];
	for (let n of a4) for (let r of e.matchAll(n)) {
		let e = r.index ?? 0;
		t.push([e, e + r[0].length]);
	}
	return t;
}
function X2(e, t, n, r) {
	for (let i = n; i < r && i < t.length; i++) e[i] !== "\n" && (e[i] = " ");
}
function Z2(e) {
	let t = Y2(e);
	if (t.length === 0) return e;
	let n = Array.from({ length: e.length }, (t, n) => e[n]);
	for (let [r, i] of t) X2(n, e, r, i);
	return n.join("");
}
function* Q2(e, t) {
	for (let n of t.matchAll(e)) yield n;
}
function $2(e) {
	if (e === void 0) throw Error("Required class-usage capture did not participate");
	return e;
}
function e4(e) {
	let t = e;
	for (let e = 0; e < t.length; e++) if (t[e] === "$" && t[e + 1] === "{") {
		let n = K2(t, e);
		t = t.slice(0, e) + " ".repeat(n - e) + t.slice(n);
	}
	return t;
}
function t4(e, t, n) {
	for (let r of t.matchAll(f4)) {
		let t = n + r.index;
		e.push({
			token: r[0],
			start: t,
			end: t + r[0].length
		});
	}
}
function n4(e, t, n) {
	for (let r of Q2(d4, t)) {
		let t = $2(r.groups.value);
		t4(e, r.groups.quote === "`" ? e4(t) : t, n + r.index + 1);
	}
}
function r4(e, t) {
	let n = [];
	for (let r of Q2(s4, e)) {
		let e = $2(r.groups.doubleValue ?? r.groups.singleValue);
		t4(n, e, t + r.index + r[0].length - 1 - e.length);
	}
	for (let r of Q2(c4, e)) {
		let e = $2(r.groups.expression);
		n4(n, e, t + r.index + r[0].length - 1 - e.length);
	}
	for (let r of Q2(l4, e)) {
		let e = $2(r.groups.doubleValue ?? r.groups.singleValue);
		n4(n, e, t + r.index + r[0].length - 1 - e.length);
	}
	for (let r of Q2(u4, e)) {
		let e = $2(r.groups.name), i = t + r.index + r[0].length - e.length;
		n.push({
			token: e,
			start: i,
			end: i + e.length
		});
	}
	return n;
}
function i4(e) {
	let t = [], n = Z2(e);
	for (let e of Q2(o4, n)) {
		let n = e.groups.attributes;
		if (!n) continue;
		let r = $2(e.groups.name).toLowerCase(), i = r4(n, e.index + e[0].length - 1 - n.length);
		i.length > 0 && t.push({
			tokens: i,
			elementName: r
		});
	}
	return t;
}
var a4, o4, s4, c4, l4, u4, d4, f4;
function p4() {
	return (p4 = t((() => {
		mt(), a4 = [
			/<!--[\s\S]*?-->/gu,
			/\/\*[\s\S]*?\*\//gu,
			/(?<![:/])\/{2}[^\n]*/gu
		], o4 = /<(?<name>[A-Za-z][\w.-]*)\b(?<attributes>[^>]*)>/gu, s4 = /(?<![:\w-])(?:className|class)\s*=\s*(?<quoted>"(?<doubleValue>[^"]*)"|'(?<singleValue>[^']*)')/gu, c4 = /(?<![:\w-])(?:className|class)\s*=\s*\{(?<expression>[^{}]*)\}/gu, l4 = /(?::class|v-bind:class)\s*=\s*(?<quoted>"(?<doubleValue>[^"]*)"|'(?<singleValue>[^']*)')/gu, u4 = /\bclass:(?<name>[\w-]+)/gu, d4 = new RegExp(et, "gu"), f4 = new RegExp(Ue, "gu");
	})))();
}
// docs/.vitepress/theme/playground/model/playground-inputs.ts
function m4(e, t, n, r = !1) {
	let i = Object.entries(e()).at(0);
	if (i === void 0) throw Error("The playground requires at least one preset.");
	let a = Se(i[0]), o = Se(i[1].css), s = Se(i[1].html), c = Se(i[1].config);
	return {
		active: a,
		css: o,
		html: s,
		config: c,
		loadPreset: (t) => {
			let n = e()[t];
			a.value = t, o.value = n.css, s.value = n.html, c.value = n.config;
		},
		cfg: he(() => {
			let e = [], i = se(c.value, e, { allowTrailingComma: !0 });
			if (e.length > 0 || i === void 0) {
				let r = e.at(0);
				return {
					convention: void 0,
					severities: t(),
					naming: n(),
					structureIgnore: [],
					error: r === void 0 ? "empty or unparseable config" : `${ce(r.error)} at offset ${r.offset}`
				};
			}
			return {
				convention: i.modifierConvention,
				severities: t(i.rules),
				naming: n(i.naming),
				structureIgnore: r ? i.structureIgnore ?? [] : i.ruleOptions?.structureIgnore ?? [],
				error: void 0
			};
		})
	};
}
function h4() {
	return (h4 = t((() => {
		le();
	})))();
}
// docs/.vitepress/theme/playground/model/playground-model.ts
function g4(e) {
	let t;
	try {
		t = e();
	} catch (e) {
		if (e instanceof Error && e.name === "CssSyntaxError") return {};
		throw e;
	}
	let n = {};
	for (let e of t) n[e.name] = e.value.trim();
	return n;
}
function _4(e) {
	try {
		return {
			...e(),
			error: void 0
		};
	} catch (e) {
		return {
			entries: [],
			diagnostics: [],
			error: e instanceof Error ? e.message : String(e)
		};
	}
}
// docs/.vitepress/theme/playground/model/playground-prose.ts
function v4(e, t) {
	return e.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll(b4, (e, n) => `<a href="${t(n)}" target="_blank" rel="noopener noreferrer">&lt;${n}&gt;</a>`);
}
var y4, b4, x4, S4;
function C4() {
	return (C4 = t((() => {
		de(), y4 = new ue({
			html: !1,
			linkify: !0
		}), b4 = /&lt;(?<type>[a-z][\w-]*)&gt;/gu, x4 = (e) => e ? y4.renderInline(e) : "", S4 = (e) => e ? y4.render(e) : "";
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundMemberRows.vue?vue&type=script&setup=true&lang.ts
var w4, T4, E4, D4;
function O4() {
	return (O4 = t((() => {
		C4(), w4 = {
			key: 0,
			class: "pg__pill"
		}, T4 = {
			key: 1,
			class: "pg__badge"
		}, E4 = ["innerHTML"], D4 = /*@__PURE__*/ x({
			__name: "PlaygroundMemberRows",
			props: { items: {} },
			setup(e) {
				return (t, n) => (S(!0), v(g, null, C(e.items, (e) => (S(), v("div", {
					key: e.name,
					class: "pg__member"
				}, [
					y("code", null, w(e.name), 1),
					e.value === void 0 ? _("v-if", !0) : (S(), v("span", w4, w(e.value), 1)),
					e.deprecated ? (S(), v("span", T4, w(e.deprecated), 1)) : _("v-if", !0),
					e.description ? (S(), v("span", {
						key: 2,
						class: "pg__desc",
						innerHTML: T(x4)(e.description)
					}, null, 8, E4)) : _("v-if", !0)
				]))), 128));
			}
		});
	})))();
}
// \0plugin-vue:export-helper
var Q;
function $() {
	return ($ = t((() => {
		Q = (e, t) => {
			let n = e.__vccOpts || e;
			for (let [e, r] of t) n[e] = r;
			return n;
		};
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundMemberRows.vue
var k4;
function A4() {
	return (A4 = t((() => {
		O4(), $(), k4 = /*#__PURE__*/ Q(D4, [["__scopeId", "data-v-69d63e5e"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundMembers.vue?vue&type=script&setup=true&lang.ts
var j4, M4;
function N4() {
	return (N4 = t((() => {
		A4(), j4 = { class: "pg__facet-label" }, M4 = /*@__PURE__*/ x({
			__name: "PlaygroundMembers",
			props: { entry: {} },
			setup(e) {
				let t = e, n = (e) => `${e.prop ?? ""}${e.value ? `=${e.value}` : ""}`, r = (e) => e.deprecated?.canonical ? `deprecated \u2192 ${e.deprecated.canonical}` : "deprecated", i = he(() => [
					{
						label: "Modifiers",
						items: t.entry.modifiers.map((e) => ({
							name: e.name,
							description: e.description,
							value: n(e),
							deprecated: e.deprecated ? r(e) : void 0
						}))
					},
					{
						label: "Parts",
						items: t.entry.parts.map((e) => ({
							name: e.name,
							description: e.description,
							value: void 0,
							deprecated: void 0
						}))
					},
					{
						label: "States",
						items: t.entry.states.map((e) => ({
							name: e.name,
							description: e.description,
							value: void 0,
							deprecated: void 0
						}))
					},
					{
						label: "Slots",
						items: t.entry.slots.map((e) => ({
							name: e.name,
							description: e.description,
							value: void 0,
							deprecated: void 0
						}))
					}
				].filter((e) => e.items.length > 0));
				return (e, t) => (S(!0), v(g, null, C(i.value, (e) => (S(), v("section", {
					key: e.label,
					class: "pg__facet"
				}, [y("h5", j4, w(e.label), 1), b(k4, { items: e.items }, null, 8, ["items"])]))), 128));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundMembers.vue
var P4;
function F4() {
	return (F4 = t((() => {
		N4(), $(), P4 = /*#__PURE__*/ Q(M4, [["__scopeId", "data-v-8876e62b"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundDeclaredProperty.vue?vue&type=script&setup=true&lang.ts
var I4, L4, R4, z4;
function B4() {
	return (B4 = t((() => {
		G2(), C4(), I4 = { class: "pg__member" }, L4 = ["innerHTML"], R4 = ["innerHTML"], z4 = /*@__PURE__*/ x({
			__name: "PlaygroundDeclaredProperty",
			props: {
				property: {},
				assignedValue: {},
				mdnUrlForType: {}
			},
			setup(e) {
				let t = e, n = he(() => {
					let { property: e } = t;
					return "initialValue" in e ? e.initialValue : "defaultValue" in e ? e.defaultValue : void 0;
				}), r = he(() => {
					let { assignedValue: e } = t;
					return e && e !== n.value?.trim() ? e : void 0;
				}), i = he(() => [{
					value: n.value,
					className: "pg__meta",
					text: `${"initialValue" in t.property ? "initial" : "default"} ${n.value}`
				}, {
					value: r.value,
					className: "pg__pill pg__pill--resolved",
					text: `resolved: ${r.value}`
				}].filter((e) => e.value));
				return (t, n) => (S(), v("div", I4, [
					y("code", null, w(e.property.name), 1),
					e.property.syntax ? (S(), v("span", {
						key: 0,
						class: "pg__pill",
						innerHTML: T(v4)(e.property.syntax, e.mdnUrlForType ?? T(t_))
					}, null, 8, L4)) : _("v-if", !0),
					(S(!0), v(g, null, C(i.value, (e) => (S(), v("span", {
						key: e.className,
						class: ye(e.className)
					}, w(e.text), 3))), 128)),
					e.property.description ? (S(), v("span", {
						key: 1,
						class: "pg__desc",
						innerHTML: T(x4)(e.property.description)
					}, null, 8, R4)) : _("v-if", !0)
				]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundDeclaredProperty.vue
var V4;
function H4() {
	return (H4 = t((() => {
		B4(), $(), V4 = /*#__PURE__*/ Q(z4, [["__scopeId", "data-v-7997f701"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundProperties.vue?vue&type=script&setup=true&lang.ts
var U4, W4, G4, K4;
function q4() {
	return (q4 = t((() => {
		H4(), U4 = {
			key: 0,
			class: "pg__facet"
		}, W4 = {
			key: 1,
			class: "pg__facet"
		}, G4 = { class: "pg__member" }, K4 = /*@__PURE__*/ x({
			__name: "PlaygroundProperties",
			props: {
				entry: {},
				assignedValues: {},
				mdnUrlForType: {}
			},
			setup(e) {
				return (t, n) => (S(), v(g, null, [e.entry.cssPropertiesDeclared.length ? (S(), v("section", U4, [n[0] ||= y("h5", { class: "pg__facet-label" }, "Custom properties", -1), (S(!0), v(g, null, C(e.entry.cssPropertiesDeclared, (t) => (S(), ge(V4, {
					key: t.name,
					property: t,
					"assigned-value": e.assignedValues[t.name],
					"mdn-url-for-type": e.mdnUrlForType
				}, null, 8, [
					"property",
					"assigned-value",
					"mdn-url-for-type"
				]))), 128))])) : _("v-if", !0), e.entry.cssPropertiesConsumed.length ? (S(), v("section", W4, [n[1] ||= y("h5", { class: "pg__facet-label" }, "Consumes", -1), y("div", G4, [(S(!0), v(g, null, C(e.entry.cssPropertiesConsumed, (e) => (S(), v("code", { key: e.name }, w(e.name), 1))), 128))])])) : _("v-if", !0)], 64));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundProperties.vue
var J4;
function Y4() {
	return (Y4 = t((() => {
		q4(), $(), J4 = /*#__PURE__*/ Q(K4, [["__scopeId", "data-v-f28330b6"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundEntryFacets.vue?vue&type=script&setup=true&lang.ts
var X4, Z4, Q4, $4, e3;
function t3() {
	return (t3 = t((() => {
		C4(), F4(), Y4(), X4 = {
			key: 0,
			class: "pg__facet pg__a11y"
		}, Z4 = ["innerHTML"], Q4 = {
			key: 1,
			class: "pg__facet"
		}, $4 = ["innerHTML"], e3 = /*@__PURE__*/ x({
			__name: "PlaygroundEntryFacets",
			props: {
				entry: {},
				assignedValues: {},
				mdnUrlForType: {}
			},
			setup(e) {
				return (t, n) => (S(), v(g, null, [
					e.entry.accessibility ? (S(), v("section", X4, [n[0] ||= y("h5", { class: "pg__facet-label" }, "♿ Accessibility", -1), y("p", { innerHTML: T(x4)(e.entry.accessibility) }, null, 8, Z4)])) : _("v-if", !0),
					b(P4, { entry: e.entry }, null, 8, ["entry"]),
					b(J4, {
						entry: e.entry,
						"assigned-values": e.assignedValues,
						"mdn-url-for-type": e.mdnUrlForType
					}, null, 8, [
						"entry",
						"assigned-values",
						"mdn-url-for-type"
					]),
					e.entry.examples.length ? (S(), v("section", Q4, [n[1] ||= y("h5", { class: "pg__facet-label" }, "Examples", -1), (S(!0), v(g, null, C(e.entry.examples, (e, t) => (S(), v("div", {
						key: t,
						class: "pg__example",
						innerHTML: T(S4)(typeof e == "string" ? e : e.text)
					}, null, 8, $4))), 128))])) : _("v-if", !0)
				], 64));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundEntryFacets.vue
var n3;
function r3() {
	return (r3 = t((() => {
		t3(), $(), n3 = /*#__PURE__*/ Q(e3, [["__scopeId", "data-v-ca68ca50"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundEntryIntro.vue?vue&type=script&setup=true&lang.ts
var i3, a3, o3, s3, c3, l3, u3, d3;
function f3() {
	return (f3 = t((() => {
		C4(), i3 = { class: "pg__entry-head" }, a3 = { class: "pg__cls" }, o3 = { class: "pg__pill" }, s3 = {
			key: 0,
			class: "pg__pill pg__pill--stage"
		}, c3 = {
			key: 1,
			class: "pg__pill pg__pill--stage"
		}, l3 = ["innerHTML"], u3 = {
			key: 1,
			class: "pg__badge"
		}, d3 = /*@__PURE__*/ x({
			__name: "PlaygroundEntryIntro",
			props: { entry: {} },
			setup(e) {
				return (t, n) => (S(), v(g, null, [
					y("header", i3, [
						y("code", a3, w(e.entry.className), 1),
						y("span", o3, w(e.entry.kind), 1),
						e.entry.releaseStage ? (S(), v("span", s3, w(e.entry.releaseStage), 1)) : _("v-if", !0),
						e.entry.since ? (S(), v("span", c3, "since " + w(e.entry.since), 1)) : _("v-if", !0)
					]),
					e.entry.summary ? (S(), v("p", {
						key: 0,
						class: "pg__summary",
						innerHTML: T(x4)(e.entry.summary)
					}, null, 8, l3)) : _("v-if", !0),
					e.entry.deprecated ? (S(), v("p", u3, "deprecated → " + w(e.entry.deprecated), 1)) : _("v-if", !0)
				], 64));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundEntryIntro.vue
var p3;
function m3() {
	return (m3 = t((() => {
		f3(), $(), p3 = /*#__PURE__*/ Q(d3, [["__scopeId", "data-v-800386e3"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundEntryStructure.vue?vue&type=script&setup=true&lang.ts
var h3, g3, _3;
function v3() {
	return (v3 = t((() => {
		bf(), h3 = {
			key: 0,
			class: "pg__facet"
		}, g3 = {
			key: 0,
			class: "pg__summary"
		}, _3 = /*@__PURE__*/ x({
			__name: "PlaygroundEntryStructure",
			props: {
				entry: {},
				toMermaid: {}
			},
			setup(e) {
				return (t, n) => {
					let r = we("vitepress-mermaid");
					return e.entry.structure && e.entry.structure.length ? (S(), v("section", h3, [
						n[0] ||= y("h5", { class: "pg__facet-label" }, "Structure", -1),
						e.entry.structureDescription ? (S(), v("p", g3, w(e.entry.structureDescription), 1)) : _("v-if", !0),
						b(r, { graph: encodeURIComponent((e.toMermaid ?? T(Ts))(e.entry.structure)) }, null, 8, ["graph"])
					])) : _("v-if", !0);
				};
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundEntryStructure.vue
var y3;
function b3() {
	return (b3 = t((() => {
		v3(), $(), y3 = /*#__PURE__*/ Q(_3, [["__scopeId", "data-v-93bde607"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundEntry.vue?vue&type=script&setup=true&lang.ts
var x3, S3;
function C3() {
	return (C3 = t((() => {
		r3(), m3(), b3(), x3 = { class: "pg__entry" }, S3 = /*@__PURE__*/ x({
			__name: "PlaygroundEntry",
			props: {
				entry: {},
				assignedValues: {}
			},
			setup(e) {
				return (t, n) => (S(), v("article", x3, [
					b(p3, { entry: e.entry }, null, 8, ["entry"]),
					b(y3, { entry: e.entry }, null, 8, ["entry"]),
					b(n3, {
						entry: e.entry,
						"assigned-values": e.assignedValues
					}, null, 8, ["entry", "assigned-values"])
				]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundEntry.vue
var w3;
function T3() {
	return (T3 = t((() => {
		C3(), $(), w3 = /*#__PURE__*/ Q(S3, [["__scopeId", "data-v-4eabb041"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundFindings.vue?vue&type=script&setup=true&lang.ts
var E3, D3, O3;
function k3() {
	return (k3 = t((() => {
		E3 = { class: "pg__findings" }, D3 = {
			key: 0,
			class: "pg__ok"
		}, O3 = /*@__PURE__*/ x({
			__name: "PlaygroundFindings",
			props: {
				diagnostics: {},
				error: {}
			},
			setup(e) {
				return (t, n) => (S(), v("div", E3, [!e.diagnostics.length && !e.error ? (S(), v("p", D3, "✓ No lint issues")) : _("v-if", !0), (S(!0), v(g, null, C(e.diagnostics, (e, t) => (S(), v("p", {
					key: t,
					class: ye(["pg__diag", `pg__diag--${e.severity}`])
				}, [y("code", null, w(e.rule), 1), _e(" " + w(e.message), 1)], 2))), 128))]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundFindings.vue
var A3;
function j3() {
	return (j3 = t((() => {
		k3(), $(), A3 = /*#__PURE__*/ Q(O3, [["__scopeId", "data-v-2902daba"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundCssOutput.vue?vue&type=script&setup=true&lang.ts
var M3, N3, P3;
function F3() {
	return (F3 = t((() => {
		T3(), j3(), M3 = { class: "pg__cell pg__resolved" }, N3 = {
			key: 0,
			class: "pg__error"
		}, P3 = /*@__PURE__*/ x({
			__name: "PlaygroundCssOutput",
			props: {
				entries: {},
				assignedValues: {},
				diagnostics: {},
				error: {}
			},
			setup(e) {
				return (t, n) => (S(), v("div", M3, [
					e.error ? (S(), v("p", N3, "⚠ " + w(e.error), 1)) : _("v-if", !0),
					(S(!0), v(g, null, C(e.entries, (t) => (S(), ge(w3, {
						key: t.name,
						entry: t,
						"assigned-values": e.assignedValues
					}, null, 8, ["entry", "assigned-values"]))), 128)),
					b(A3, {
						diagnostics: e.diagnostics,
						error: e.error
					}, null, 8, ["diagnostics", "error"])
				]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundCssOutput.vue
var I3;
function L3() {
	return (L3 = t((() => {
		F3(), $(), I3 = /*#__PURE__*/ Q(P3, [["__scopeId", "data-v-c3d785c8"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/CodeEditor.vue?vue&type=script&setup=true&lang.ts
var R3;
function z3() {
	return (z3 = t((() => {
		fe(), R3 = /*@__PURE__*/ x({
			__name: "CodeEditor",
			props: {
				modelValue: {},
				lang: {},
				readonly: { type: Boolean },
				version: {}
			},
			emits: ["update:modelValue"],
			setup(e, { emit: t }) {
				let n = e, r = t, { isDark: i } = Oe(), a = Se(), o, s, c = [], l = !1, u = { "0.20": () => import("./cssdoc-codemirror-B6PxkKKW.js") }, d = async (e) => {
					if (e === "css") {
						let e = await (n.version && n.version !== "next" ? u[n.version] : () => import("./dist-DwcSUm0v.js"))();
						return [(await import("./codemirror-lang-css-RmBj6b5x.js").then((e) => (e.i(), e.r))).css(), e.cssdocHighlight()];
					}
					return e === "html" ? (await import("./codemirror-lang-html-E7AamwDf.js")).html() : (await import("./codemirror-lang-json-C0sWhLb1.js")).json();
				};
				return xe(async () => {
					let { basicSetup: e, EditorView: t } = await import("./codemirror-Dy4D6GyV.js");
					c = (await import("./codemirror-theme-one-dark-COel28FJ.js")).oneDark;
					let u = await d(n.lang);
					if (l) return;
					s = new pe();
					let f = t.theme({
						"&": {
							minHeight: "8rem",
							maxHeight: "30rem",
							fontSize: "0.8rem",
							border: "1px solid var(--vp-c-divider)",
							borderRadius: "8px",
							backgroundColor: "var(--vp-c-bg-alt)"
						},
						"&.cm-focused": { outline: "none" },
						".cm-scroller": {
							fontFamily: "var(--vp-font-family-mono)",
							overflow: "auto"
						},
						...n.lang === "css" && n.version !== "0.20" ? {
							"[class*=\"cm-cssdoc-\"] span": { color: "inherit" },
							".cm-cssdoc-record, .cm-cssdoc-property": { color: "var(--vp-c-text-1)" }
						} : {}
					}), p = t.updateListener.of((e) => {
						if (!e.docChanged) return;
						let t = e.state.doc.toString();
						t !== n.modelValue && r("update:modelValue", t);
					});
					o = new t({
						parent: a.value,
						state: me.create({
							doc: n.modelValue,
							extensions: [
								e,
								u,
								s.of(i.value ? c : []),
								me.readOnly.of(n.readonly ?? !1),
								t.editable.of(!n.readonly),
								f,
								p
							]
						})
					});
				}), Ee(() => n.modelValue, (e) => {
					o && e !== o.state.doc.toString() && o.dispatch({ changes: {
						from: 0,
						to: o.state.doc.length,
						insert: e
					} });
				}), Ee(i, (e) => {
					o && s && o.dispatch({ effects: s.reconfigure(e ? c : []) });
				}), be(() => {
					l = !0, o?.destroy();
				}), (e, t) => (S(), v("div", {
					ref_key: "host",
					ref: a,
					class: "code-editor"
				}, null, 512));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/CodeEditor.vue
var B3;
function V3() {
	return (V3 = t((() => {
		z3(), $(), B3 = /*#__PURE__*/ Q(R3, [["__scopeId", "data-v-3afef88b"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundConfigEditor.vue?vue&type=script&setup=true&lang.ts
var H3, U3, W3, G3, K3;
function q3() {
	return (q3 = t((() => {
		V3(), H3 = { class: "pg__row pg__row--config" }, U3 = { class: "pg__cell" }, W3 = {
			key: 0,
			class: "pg__error"
		}, G3 = { class: "pg__cell" }, K3 = /*@__PURE__*/ x({
			__name: "PlaygroundConfigEditor",
			props: {
				modelValue: {},
				schema: {},
				error: {}
			},
			emits: ["update:modelValue"],
			setup(e, { emit: t }) {
				let n = t;
				return (t, r) => (S(), v("div", H3, [y("div", U3, [b(B3, {
					"model-value": e.modelValue,
					lang: "json",
					"onUpdate:modelValue": r[0] ||= (e) => n("update:modelValue", e)
				}, null, 8, ["model-value"]), e.error ? (S(), v("p", W3, "⚠ Invalid JSON — " + w(e.error), 1)) : _("v-if", !0)]), y("div", G3, [b(B3, {
					"model-value": e.schema,
					lang: "json",
					readonly: ""
				}, null, 8, ["model-value"])])]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundConfigEditor.vue
var J3;
function Y3() {
	return (Y3 = t((() => {
		q3(), $(), J3 = /*#__PURE__*/ Q(K3, [["__scopeId", "data-v-6cc277e0"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundHtmlOutput.vue?vue&type=script&setup=true&lang.ts
var X3, Z3, Q3, $3, e6;
function t6() {
	return (t6 = t((() => {
		X3 = { class: "pg__cell pg__resolved" }, Z3 = {
			key: 0,
			class: "pg__meta"
		}, Q3 = { class: "pg__findings" }, $3 = {
			key: 0,
			class: "pg__ok"
		}, e6 = /*@__PURE__*/ x({
			__name: "PlaygroundHtmlOutput",
			props: {
				bases: {},
				diagnostics: {}
			},
			setup(e) {
				return (t, n) => (S(), v("div", X3, [e.bases.length ? (S(), v("p", Z3, [n[0] ||= _e(" References ", -1), (S(!0), v(g, null, C(e.bases, (e) => (S(), v("code", { key: e }, "." + w(e), 1))), 128))])) : _("v-if", !0), y("div", Q3, [e.diagnostics.length ? _("v-if", !0) : (S(), v("p", $3, "✓ No usage findings")), (S(!0), v(g, null, C(e.diagnostics, (e, t) => (S(), v("p", {
					key: t,
					class: ye(["pg__diag", `pg__diag--${e.severity}`])
				}, [
					y("code", null, w(e.rule), 1),
					n[1] ||= y("br", null, null, -1),
					_e(w(e.message), 1)
				], 2))), 128))])]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundHtmlOutput.vue
var n6;
function r6() {
	return (r6 = t((() => {
		t6(), $(), n6 = /*#__PURE__*/ Q(e6, [["__scopeId", "data-v-6f8a9ca4"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundPresetBar.vue?vue&type=script&setup=true&lang.ts
var i6, a6, o6;
function s6() {
	return (s6 = t((() => {
		i6 = {
			class: "pg__presets",
			role: "group",
			"aria-label": "Convention preset"
		}, a6 = ["onClick"], o6 = /*@__PURE__*/ x({
			__name: "PlaygroundPresetBar",
			props: {
				active: {},
				presets: {}
			},
			emits: ["select"],
			setup(e, { emit: t }) {
				let n = t;
				return (t, r) => (S(), v("div", i6, [(S(!0), v(g, null, C(e.presets, (t, r) => (S(), v("button", {
					key: r,
					type: "button",
					class: ye(["pg__preset", { "is-active": e.active === r }]),
					onClick: (e) => n("select", r)
				}, w(t.label), 11, a6))), 128))]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundPresetBar.vue
var c6;
function l6() {
	return (l6 = t((() => {
		s6(), $(), c6 = /*#__PURE__*/ Q(o6, [["__scopeId", "data-v-d7ed8893"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundLayout.vue?vue&type=script&setup=true&lang.ts
var u6, d6, f6, p6, m6, h6;
function g6() {
	return (g6 = t((() => {
		V3(), Y3(), r6(), l6(), u6 = { class: "pg" }, d6 = { class: "pg__row" }, f6 = { class: "pg__cell" }, p6 = { class: "pg__row" }, m6 = { class: "pg__cell" }, h6 = /*@__PURE__*/ x({
			__name: "PlaygroundLayout",
			props: {
				active: {},
				presets: {},
				schemaJson: {},
				config: {},
				configError: {},
				css: {},
				html: {},
				version: {},
				bases: {},
				diagnostics: {}
			},
			emits: [
				"select",
				"update:config",
				"update:css",
				"update:html"
			],
			setup(e, { emit: t }) {
				let n = t;
				return (t, r) => (S(), v("div", u6, [
					b(c6, {
						active: e.active,
						presets: e.presets,
						onSelect: r[0] ||= (e) => n("select", e)
					}, null, 8, ["active", "presets"]),
					r[4] ||= y("h2", { class: "pg__label" }, "cssdoc.jsonc", -1),
					b(J3, {
						"model-value": e.config,
						schema: e.schemaJson,
						error: e.configError,
						"onUpdate:modelValue": r[1] ||= (e) => n("update:config", e)
					}, null, 8, [
						"model-value",
						"schema",
						"error"
					]),
					r[5] ||= y("h2", { class: "pg__label" }, "tabs.css", -1),
					y("div", d6, [y("div", f6, [b(B3, {
						"model-value": e.css,
						lang: "css",
						version: e.version,
						"onUpdate:modelValue": r[2] ||= (e) => n("update:css", e)
					}, null, 8, ["model-value", "version"])]), Ce(t.$slots, "default", {}, void 0, !0)]),
					r[6] ||= y("h2", { class: "pg__label" }, "tabs.html", -1),
					y("div", p6, [y("div", m6, [b(B3, {
						"model-value": e.html,
						lang: "html",
						"onUpdate:modelValue": r[3] ||= (e) => n("update:html", e)
					}, null, 8, ["model-value"])]), b(n6, {
						bases: e.bases,
						diagnostics: e.diagnostics
					}, null, 8, ["bases", "diagnostics"])])
				]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/PlaygroundLayout.vue
var _6;
function v6() {
	return (v6 = t((() => {
		g6(), $(), _6 = /*#__PURE__*/ Q(h6, [["__scopeId", "data-v-0d3bbb8e"]]);
	})))();
}
// docs/.vitepress/theme/playground/components/CssdocPlayground.vue?vue&type=script&setup=true&lang.ts
var y6;
function b6() {
	return (b6 = t((() => {
		bf(), p4(), Uh(), G2(), h4(), L3(), v6(), y6 = /*@__PURE__*/ x({
			__name: "CssdocPlayground",
			props: {
				schemaJson: {},
				presets: {}
			},
			setup(e) {
				let t = e, { active: n, css: r, html: i, config: a, loadPreset: o, cfg: s } = m4(() => t.presets, Yh, Zh), c = he(() => _4(() => {
					let e = Xd(r.value, { modifierConvention: s.value.convention }), t = oh(r.value, { modifierConvention: s.value.convention });
					return {
						entries: e,
						diagnostics: [...Uy(t, s.value.severities, s.value.naming, s.value.structureIgnore), ...Wy(sp(r.value).assignments, t, s.value.severities)]
					};
				})), l = he(() => g4(() => sp(r.value).assignments)), u = he(() => {
					try {
						let e = oh(r.value, { modifierConvention: s.value.convention }), { matcher: t } = e, n = /* @__PURE__ */ new Set(), a = [];
						for (let r of i4(i.value)) {
							let i = r.tokens.map((e) => e.token), o = i.find((t) => e.componentForClass(t));
							if (o) {
								n.add(o);
								for (let e of r.tokens) t.usageKind(e.token, o) !== void 0 && a.push({
									base: o,
									tokens: i,
									token: e.token
								});
							}
						}
						return {
							bases: [...n],
							diagnostics: Gy(a, e, s.value.severities)
						};
					} catch {
						return {
							bases: [],
							diagnostics: []
						};
					}
				});
				return (t, d) => (S(), ge(_6, {
					config: T(a),
					"onUpdate:config": d[0] ||= (e) => ve(a) ? a.value = e : null,
					css: T(r),
					"onUpdate:css": d[1] ||= (e) => ve(r) ? r.value = e : null,
					html: T(i),
					"onUpdate:html": d[2] ||= (e) => ve(i) ? i.value = e : null,
					active: T(n),
					presets: e.presets,
					"schema-json": e.schemaJson,
					"config-error": T(s).error,
					bases: u.value.bases,
					diagnostics: u.value.diagnostics,
					onSelect: T(o)
				}, {
					default: De(() => [b(I3, {
						entries: c.value.entries,
						"assigned-values": l.value,
						diagnostics: c.value.diagnostics,
						error: c.value.error
					}, null, 8, [
						"entries",
						"assigned-values",
						"diagnostics",
						"error"
					])]),
					_: 1
				}, 8, [
					"config",
					"css",
					"html",
					"active",
					"presets",
					"schema-json",
					"config-error",
					"bases",
					"diagnostics",
					"onSelect"
				]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/components/CssdocPlayground.vue
var x6;
function S6() {
	return (S6 = t((() => {
		b6(), $(), x6 = /*#__PURE__*/ Q(y6, [["__scopeId", "data-v-38006ddb"]]);
	})))();
}
function C6() {
	return (C6 = t((() => {})))();
}
// examples/tabs-bare/cssdoc.jsonc?raw
var w6;
function T6() {
	return (T6 = t((() => {
		w6 = "{\n  \"$schema\": \"https://cssdoc.dev/schemas/1.0/cssdoc.schema.json\",\n  \"configVersion\": 1,\n  \"sources\": [\"tabs.css\"],\n  \"modifierConvention\": \"bare\",\n  \"rules\": {\n    // Off: avoid lint warnings for every chained class.\n    \"unknown-modifier\": \"off\",\n  },\n  \"naming\": {\n    \"component\": \"lowercase\",\n    \"part\": \"lowercase\",\n  },\n}\n";
	})))();
}
// examples/tabs-bem/cssdoc.json?raw
var E6;
function D6() {
	return (D6 = t((() => {
		E6 = "{\n  \"$schema\": \"https://cssdoc.dev/schemas/1.0/cssdoc.schema.json\",\n  \"configVersion\": 1,\n  \"sources\": [\"tabs.css\"],\n  \"modifierConvention\": \"bem\",\n  \"rules\": {\n    \"unknown-modifier\": \"error\"\n  },\n  \"naming\": {\n    \"component\": \"lowercase\",\n    \"part\": \"lowercase\"\n  }\n}\n";
	})))();
}
// examples/tabs-rscss/cssdoc.json?raw
var O6;
function k6() {
	return (k6 = t((() => {
		O6 = "{\n  \"$schema\": \"https://cssdoc.dev/schemas/1.0/cssdoc.schema.json\",\n  \"configVersion\": 1,\n  \"sources\": [\"tabs.css\"],\n  \"modifierConvention\": \"rscss\",\n  \"rules\": {\n    \"unknown-modifier\": \"warn\"\n  },\n  \"naming\": {\n    \"component\": \"lowercase\",\n    \"part\": \"lowercase\"\n  }\n}\n";
	})))();
}
// docs/.vitepress/theme/playground/model/playground-presets.ts
function A6(e, t = "@cssproperty") {
	return {
		bem: {
			label: "BEM",
			css: e.bem.css + j6(t),
			config: e.bem.config,
			html: N6("tabs--vertical") + M6("tabs--vertical", "tabs--huge", "tabs--boxed")
		},
		rscss: {
			label: "rscss",
			css: e.rscss.css + j6(t),
			config: e.rscss.config,
			html: N6("-orientation-vertical") + M6("-orientation-vertical", "-orientation-huge", "-variant-boxed")
		},
		bare: {
			label: "bare",
			css: e.bare.css + j6(t),
			config: e.bare.config,
			html: N6("vertical") + M6("vertical", "huge", "boxed", " (off for bare — set \"unknown-modifier\" to \"warn\" in the config to see it)")
		}
	};
}
var j6, M6, N6;
function P6() {
	return (P6 = t((() => {
		j6 = (e) => `

/* ─── Sandbox — uncomment a snippet to change the resolved model. ─── */

/* Extend → a new custom property shows under "Custom properties" (no ${e} tag needed). */
/* @property --tabs-radius { syntax: "<length>"; inherits: false; initial-value: 4px; } */

/* Extend → a new state, read straight from the selector, shows under "States". */
/* .tabs:state(loading) { opacity: 0.5; } */

/* Extend → a native pseudo-class state (kind "pseudo-class") shows under "States". */
/* .tabs:disabled { opacity: 0.4; } */

/* Extend → a shadow-DOM exposed part shows under "Shadow parts". */
/* .tabs::part(indicator) { height: 2px; } */

/* Break → "invalid-property-value": #F00 isn't a <length>. */
/* .tabs { --tabs-gap: #F00; } */
`, M6 = (e, t, n, r = "") => `

<!-- ─── Sandbox — uncomment a snippet to see a usage finding. ─── -->
<!-- Valid usage, no findings: -->
<!-- <div class="tabs ${e}"></div> -->
<!-- Break → "unknown-modifier"${r}: -->
<!-- <div class="tabs ${t}"></div> -->
<!-- Break → "deprecated-modifier": -->
<!-- <div class="tabs ${n}"></div> -->
`, N6 = (e) => `<div class="tabs ${e}">
  <ul class="list">
    <li class="tab">One</li>
  </ul>
  <div class="panel">Panel one</div>
</div>`;
	})))();
}
// examples/tabs-bare/tabs.css?raw
var F6;
function I6() {
	return (I6 = t((() => {
		F6 = "/**\n * @component tabs - A tabbed interface — a labelled list of tabs, each revealing a panel.\n * @remarks a11y - Only the selected tab is in the tab order. The list is `role=\"tablist\"`; each `.tab` is `role=\"tab\"` and each `.panel` `role=\"tabpanel\"`.\n * @since 1.2.0\n * @part .list — The tablist row.\n * @part .tab — A single tab control. `:state(selected)` shows its panel; `:state(disabled)` prevents interaction.\n * @part .panel — The content panel for the selected tab.\n * @slot label — A tab's visible label.\n * @property --tabs-gap — Space between the tabs.\n * @property --tabs-active-color - Foreground colour for the selected tab.\n * @example -\n * ```html\n * <div class=\"tabs\">\n *   <ul class=\"list\" role=\"tablist\"><li class=\"tab\" role=\"tab\">Overview</li></ul>\n *   <div class=\"panel\" role=\"tabpanel\">…</div>\n * </div>\n * ```\n * @structure How the parts nest in the DOM.\n * .tabs {\n *   .list {\n *     .tab {}\n *   }\n *   .panel {}\n * }\n * @modifier vertical — Stacks the tabs down the side.\n * @modifier boxed {@deprecated} {@replacement vertical}\n */\n@property --tabs-gap {\n  syntax: \"<length>\";\n  inherits: false;\n  initial-value: 0.5rem;\n}\n\n/* cssdoc reads property metadata from the @property at-rule. */\n@property --tabs-active-color {\n  syntax: \"<color>\";\n  inherits: false;\n  initial-value: currentColor;\n}\n\n.tabs {\n  display: flex;\n  flex-direction: column;\n  gap: var(--tabs-gap);\n}\n.tabs.vertical {\n  flex-direction: row;\n}\n.tabs.boxed {\n  border: 1px solid;\n}\n\n@scope (.tabs) {\n  :scope .list {\n    display: flex;\n    gap: var(--tabs-gap);\n  }\n  :scope .tab {\n    cursor: pointer;\n  }\n  :scope .tab:state(selected) {\n    font-weight: 700;\n    color: var(--tabs-active-color);\n  }\n  /* Disabled tabs cannot receive interaction. */\n  :scope .tab:state(disabled) {\n    opacity: 0.4;\n  }\n  :scope .panel {\n    padding: 1rem;\n  }\n}\n";
	})))();
}
// examples/tabs-bem/tabs.css?raw
var L6;
function R6() {
	return (R6 = t((() => {
		L6 = "/**\n * @component tabs - A tabbed interface — a labelled list of tabs, each revealing a panel.\n * @remarks a11y - Only the selected tab is in the tab order. The list is `role=\"tablist\"`; each `.tab` is `role=\"tab\"` and each `.panel` `role=\"tabpanel\"`.\n * @since 1.2.0\n * @part .list — The tablist row.\n * @part .tab — A single tab control. `:state(selected)` shows its panel; `:state(disabled)` prevents interaction.\n * @part .panel — The content panel for the selected tab.\n * @slot label — A tab's visible label.\n * @property --tabs-gap — Space between the tabs.\n * @property --tabs-active-color - Foreground colour for the selected tab.\n * @example -\n * ```html\n * <div class=\"tabs\">\n *   <ul class=\"list\" role=\"tablist\"><li class=\"tab\" role=\"tab\">Overview</li></ul>\n *   <div class=\"panel\" role=\"tabpanel\">…</div>\n * </div>\n * ```\n * @structure How the parts nest in the DOM.\n * .tabs {\n *   .list {\n *     .tab {}\n *   }\n *   .panel {}\n * }\n * @modifier tabs--vertical — Stacks the tabs down the side.\n * @modifier tabs--boxed {@deprecated} {@replacement tabs--vertical}\n */\n@property --tabs-gap {\n  syntax: \"<length>\";\n  inherits: false;\n  initial-value: 0.5rem;\n}\n\n/* cssdoc reads property metadata from the @property at-rule. */\n@property --tabs-active-color {\n  syntax: \"<color>\";\n  inherits: false;\n  initial-value: currentColor;\n}\n\n.tabs {\n  display: flex;\n  flex-direction: column;\n  gap: var(--tabs-gap);\n}\n.tabs--vertical {\n  flex-direction: row;\n}\n.tabs--boxed {\n  border: 1px solid;\n}\n\n@scope (.tabs) {\n  :scope .list {\n    display: flex;\n    gap: var(--tabs-gap);\n  }\n  :scope .tab {\n    cursor: pointer;\n  }\n  :scope .tab:state(selected) {\n    font-weight: 700;\n    color: var(--tabs-active-color);\n  }\n  /* Disabled tabs cannot receive interaction. */\n  :scope .tab:state(disabled) {\n    opacity: 0.4;\n  }\n  :scope .panel {\n    padding: 1rem;\n  }\n}\n";
	})))();
}
// examples/tabs-rscss/tabs.css?raw
var z6;
function B6() {
	return (B6 = t((() => {
		z6 = "/**\n * @component tabs - A tabbed interface — a labelled list of tabs, each revealing a panel.\n * @remarks a11y - Only the selected tab is in the tab order. The list is `role=\"tablist\"`; each `.tab` is `role=\"tab\"` and each `.panel` `role=\"tabpanel\"`.\n * @since 1.2.0\n * @part .list — The tablist row.\n * @part .tab — A single tab control. `:state(selected)` shows its panel; `:state(disabled)` prevents interaction.\n * @part .panel — The content panel for the selected tab.\n * @slot label — A tab's visible label.\n * @property --tabs-gap — Space between the tabs.\n * @property --tabs-active-color - Foreground colour for the selected tab.\n * @example -\n * ```html\n * <div class=\"tabs\">\n *   <ul class=\"list\" role=\"tablist\"><li class=\"tab\" role=\"tab\">Overview</li></ul>\n *   <div class=\"panel\" role=\"tabpanel\">…</div>\n * </div>\n * ```\n * @structure How the parts nest in the DOM.\n * .tabs {\n *   .list {\n *     .tab {}\n *   }\n *   .panel {}\n * }\n * @modifier -orientation-vertical — Stacks the tabs down the side.\n * @modifier -variant-boxed {@deprecated} {@replacement -orientation-vertical}\n */\n@property --tabs-gap {\n  syntax: \"<length>\";\n  inherits: false;\n  initial-value: 0.5rem;\n}\n\n/* cssdoc reads property metadata from the @property at-rule. */\n@property --tabs-active-color {\n  syntax: \"<color>\";\n  inherits: false;\n  initial-value: currentColor;\n}\n\n.tabs {\n  display: flex;\n  flex-direction: column;\n  gap: var(--tabs-gap);\n}\n.tabs.-orientation-vertical {\n  flex-direction: row;\n}\n.tabs.-variant-boxed {\n  border: 1px solid;\n}\n\n@scope (.tabs) {\n  :scope .list {\n    display: flex;\n    gap: var(--tabs-gap);\n  }\n  :scope .tab {\n    cursor: pointer;\n  }\n  :scope .tab:state(selected) {\n    font-weight: 700;\n    color: var(--tabs-active-color);\n  }\n  /* Disabled tabs cannot receive interaction. */\n  :scope .tab:state(disabled) {\n    opacity: 0.4;\n  }\n  :scope .panel {\n    padding: 1rem;\n  }\n}\n";
	})))();
}
// docs/.vitepress/theme/playground/model/presets.ts
var V6;
function H6() {
	return (H6 = t((() => {
		T6(), D6(), k6(), P6(), I6(), R6(), B6(), V6 = A6({
			bem: {
				css: L6,
				config: E6
			},
			rscss: {
				css: z6,
				config: O6
			},
			bare: {
				css: F6,
				config: w6
			}
		}, "@property");
	})))();
}
// docs/.vitepress/theme/playground/runtime/PlaygroundInputsNext.vue?vue&type=script&setup=true&lang.ts
var U6;
function W6() {
	return (W6 = t((() => {
		C6(), H6(), U6 = /*@__PURE__*/ x({
			__name: "PlaygroundInputsNext",
			props: {
				playground: { type: [Object, Function] },
				schema: {},
				presets: {}
			},
			setup(e) {
				return (t, n) => (S(), ge(Te(e.playground), {
					"schema-json": e.schema ?? T("{\n  \"$schema\": \"http://json-schema.org/draft-07/schema#\",\n  \"$id\": \"https://cssdoc.dev/schemas/1.0/cssdoc.schema.json\",\n  \"title\": \"cssdoc.json\",\n  \"description\": \"Configuration for cssdoc: custom tags, lint rules, and markdown render options.\",\n  \"type\": \"object\",\n  \"additionalProperties\": false,\n  \"required\": [\n    \"configVersion\"\n  ],\n  \"properties\": {\n    \"$schema\": {\n      \"type\": \"string\"\n    },\n    \"configVersion\": {\n      \"description\": \"The cssdoc configuration format version.\",\n      \"type\": \"integer\",\n      \"const\": 1\n    },\n    \"extends\": {\n      \"description\": \"Paths to other cssdoc.json files (or packages) to inherit tag definitions from.\",\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"string\"\n      }\n    },\n    \"sources\": {\n      \"description\": \"Project source globs relative to the governing config directory. Later lists replace inherited lists; null restores default CSS discovery.\",\n      \"type\": [\n        \"array\",\n        \"null\"\n      ],\n      \"items\": {\n        \"type\": \"string\",\n        \"minLength\": 1\n      }\n    },\n    \"noStandardTags\": {\n      \"description\": \"Disable every built-in standard tag; only tagDefinitions remain supported. Null resets to the default, with standard tags enabled.\",\n      \"type\": [\n        \"boolean\",\n        \"null\"\n      ]\n    },\n    \"tagDefinitions\": {\n      \"description\": \"Custom tags to register.\",\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"object\",\n        \"additionalProperties\": false,\n        \"required\": [\n          \"tagName\",\n          \"syntaxKind\"\n        ],\n        \"properties\": {\n          \"tagName\": {\n            \"type\": \"string\",\n            \"pattern\": \"^@?[a-zA-Z][a-zA-Z0-9-]*$\"\n          },\n          \"syntaxKind\": {\n            \"enum\": [\n              \"record\",\n              \"block\",\n              \"modifier\",\n              \"inline\"\n            ]\n          },\n          \"allowMultiple\": {\n            \"type\": \"boolean\"\n          },\n          \"recordKind\": {\n            \"enum\": [\n              \"component\",\n              \"utility\",\n              \"declaration\"\n            ]\n          },\n          \"aliasFor\": {\n            \"type\": \"string\"\n          },\n          \"metadata\": {\n            \"description\": \"Header-metadata grammar for a custom inline tag; prose use is unchanged.\",\n            \"type\": \"object\",\n            \"additionalProperties\": false,\n            \"required\": [\n              \"parents\",\n              \"argument\"\n            ],\n            \"properties\": {\n              \"parents\": {\n                \"type\": \"array\",\n                \"minItems\": 1,\n                \"uniqueItems\": true,\n                \"items\": {\n                  \"type\": \"string\",\n                  \"pattern\": \"^@?[a-zA-Z][a-zA-Z0-9-]*$\"\n                }\n              },\n              \"argument\": {\n                \"enum\": [\n                  \"none\",\n                  \"optional\",\n                  \"required\"\n                ]\n              }\n            }\n          }\n        }\n      }\n    },\n    \"supportForTags\": {\n      \"description\": \"Enable or disable specific tags by name; null clears inherited support overrides, and null entries reset that tag to its default.\",\n      \"type\": [\n        \"object\",\n        \"null\"\n      ],\n      \"additionalProperties\": {\n        \"type\": [\n          \"boolean\",\n          \"null\"\n        ]\n      }\n    },\n    \"stages\": {\n      \"description\": \"Add or remove release-stage names in this config layer.\",\n      \"type\": \"object\",\n      \"additionalProperties\": false,\n      \"properties\": {\n        \"add\": {\n          \"type\": \"array\",\n          \"uniqueItems\": true,\n          \"items\": {\n            \"type\": \"string\",\n            \"pattern\": \"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$\"\n          }\n        },\n        \"remove\": {\n          \"type\": \"array\",\n          \"uniqueItems\": true,\n          \"items\": {\n            \"type\": \"string\",\n            \"pattern\": \"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$\"\n          }\n        }\n      }\n    },\n    \"modifierConvention\": {\n      \"description\": \"How modifier classes are spelled: a preset name (bem, rscss, bare) or a custom convention.\",\n      \"oneOf\": [\n        {\n          \"type\": \"null\"\n        },\n        {\n          \"enum\": [\n            \"bem\",\n            \"rscss\",\n            \"bare\"\n          ]\n        },\n        {\n          \"type\": \"object\",\n          \"additionalProperties\": false,\n          \"required\": [\n            \"structure\",\n            \"separator\"\n          ],\n          \"properties\": {\n            \"structure\": {\n              \"enum\": [\n                \"chained\",\n                \"suffix\",\n                \"attribute\"\n              ]\n            },\n            \"separator\": {\n              \"oneOf\": [\n                {\n                  \"type\": \"string\"\n                },\n                {\n                  \"type\": \"array\",\n                  \"items\": {\n                    \"type\": \"string\"\n                  }\n                }\n              ]\n            },\n            \"elementSeparator\": {\n              \"description\": \"BEM-style element delimiter (e.g. \\\"__\\\"); matched classes become parts.\",\n              \"oneOf\": [\n                {\n                  \"type\": \"string\"\n                },\n                {\n                  \"type\": \"array\",\n                  \"items\": {\n                    \"type\": \"string\"\n                  }\n                }\n              ]\n            },\n            \"statePrefixes\": {\n              \"description\": \"Class prefixes that mark a state (e.g. [\\\"is-\\\",\\\"has-\\\"]).\",\n              \"type\": \"array\",\n              \"items\": {\n                \"type\": \"string\"\n              }\n            },\n            \"statePseudoClasses\": {\n              \"description\": \"Native pseudo-classes (without the colon) recognized as states, e.g. [\\\"disabled\\\",\\\"checked\\\"]. Overrides the built-in default set.\",\n              \"type\": \"array\",\n              \"items\": {\n                \"type\": \"string\"\n              }\n            },\n            \"pseudoElements\": {\n              \"description\": \"Native pseudo-elements (without the ::) to document, e.g. [\\\"before\\\",\\\"after\\\"]. Overrides the built-in default set.\",\n              \"type\": \"array\",\n              \"items\": {\n                \"type\": \"string\"\n              }\n            },\n            \"propValue\": {\n              \"type\": \"boolean\"\n            },\n            \"propValueSeparator\": {\n              \"type\": \"string\"\n            }\n          }\n        }\n      ]\n    },\n    \"inlineComments\": {\n      \"description\": \"How a /* … */ comment on a member's rule combines with its tag prose: append (default), prepend, replace, or ignore.\",\n      \"enum\": [\n        \"append\",\n        \"prepend\",\n        \"replace\",\n        \"ignore\",\n        null\n      ]\n    },\n    \"providers\": {\n      \"description\": \"Upstream cssdoc providers this config consumes, so their components resolve in this scope's lint/hover/docs. Each points at a provider's model.json or a source stylesheet.\",\n      \"type\": \"array\",\n      \"items\": {\n        \"type\": \"object\",\n        \"additionalProperties\": false,\n        \"required\": [\n          \"path\"\n        ],\n        \"properties\": {\n          \"id\": {\n            \"type\": \"string\",\n            \"pattern\": \"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$\",\n            \"description\": \"Consumer-side identity used by provider-qualified references.\"\n          },\n          \"path\": {\n            \"type\": \"string\",\n            \"description\": \"Path to the provider's model.json or a source stylesheet — relative (starts with .) or a package specifier.\"\n          },\n          \"baseHref\": {\n            \"type\": \"string\",\n            \"description\": \"URL prefix for links to the provider's rendered doc pages.\"\n          },\n          \"prefix\": {\n            \"type\": \"object\",\n            \"additionalProperties\": false,\n            \"required\": [\n              \"from\"\n            ],\n            \"description\": \"Rewrite the provider's base-class prefix before merging its records (e.g. a published `vendor-` consumed under a different spelling). `to` is used verbatim — no separator is added or assumed.\",\n            \"properties\": {\n              \"from\": {\n                \"type\": \"string\",\n                \"description\": \"The prefix as published, matched from the start of the class name — a literal string, or a regex source when isRegExp is true.\"\n              },\n              \"to\": {\n                \"type\": \"string\",\n                \"description\": \"The literal replacement text (verbatim, no separator assumed). Omit or use \\\"\\\" to strip the prefix to a bare class.\"\n              },\n              \"isRegExp\": {\n                \"type\": \"boolean\",\n                \"description\": \"Treat `from` as a regex source instead of a literal string.\"\n              }\n            }\n          }\n        }\n      }\n    },\n    \"prose\": {\n      \"description\": \"Prose interpretation and scoped mode overrides.\",\n      \"anyOf\": [\n        {\n          \"type\": \"null\"\n        },\n        {\n          \"type\": \"object\",\n          \"additionalProperties\": false,\n          \"properties\": {\n            \"mode\": {\n              \"enum\": [\n                \"plain\",\n                \"markdown\",\n                \"auto\",\n                null\n              ]\n            },\n            \"tags\": {\n              \"anyOf\": [\n                {\n                  \"type\": \"null\"\n                },\n                {\n                  \"type\": \"object\",\n                  \"additionalProperties\": {\n                    \"enum\": [\n                      \"plain\",\n                      \"markdown\",\n                      \"auto\",\n                      null\n                    ]\n                  }\n                }\n              ]\n            },\n            \"remarkKinds\": {\n              \"anyOf\": [\n                {\n                  \"type\": \"null\"\n                },\n                {\n                  \"type\": \"object\",\n                  \"additionalProperties\": {\n                    \"enum\": [\n                      \"plain\",\n                      \"markdown\",\n                      \"auto\",\n                      null\n                    ]\n                  }\n                }\n              ]\n            }\n          }\n        }\n      ]\n    },\n    \"remarks\": {\n      \"description\": \"Remark-kind enablement and output visibility policies.\",\n      \"anyOf\": [\n        {\n          \"type\": \"null\"\n        },\n        {\n          \"type\": \"object\",\n          \"additionalProperties\": false,\n          \"properties\": {\n            \"kinds\": {\n              \"anyOf\": [\n                {\n                  \"type\": \"null\"\n                },\n                {\n                  \"type\": \"object\",\n                  \"propertyNames\": {\n                    \"pattern\": \"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$\"\n                  },\n                  \"additionalProperties\": {\n                    \"anyOf\": [\n                      {\n                        \"type\": \"null\"\n                      },\n                      {\n                        \"type\": \"object\",\n                        \"additionalProperties\": false,\n                        \"properties\": {\n                          \"enabled\": {\n                            \"type\": [\n                              \"boolean\",\n                              \"null\"\n                            ]\n                          },\n                          \"visibility\": {\n                            \"enum\": [\n                              \"public\",\n                              \"private\",\n                              null\n                            ]\n                          }\n                        }\n                      }\n                    ]\n                  }\n                }\n              ]\n            }\n          }\n        }\n      ]\n    },\n    \"membership\": {\n      \"description\": \"Membership conflict and reciprocity policies; null resets inherited policies or fields to defaults.\",\n      \"anyOf\": [\n        {\n          \"type\": \"null\"\n        },\n        {\n          \"type\": \"object\",\n          \"additionalProperties\": false,\n          \"properties\": {\n            \"conflicts\": {\n              \"enum\": [\n                \"unresolved\",\n                \"prefer-child\",\n                \"prefer-unique-parent\",\n                null\n              ]\n            },\n            \"reciprocity\": {\n              \"enum\": [\n                \"infer\",\n                \"require\",\n                null\n              ]\n            }\n          }\n        }\n      ]\n    },\n    \"inheritance\": {\n      \"description\": \"Per-field and per-remark-kind prose inheritance overrides; null clears inherited overrides so field-specific defaults apply.\",\n      \"anyOf\": [\n        {\n          \"type\": \"null\"\n        },\n        {\n          \"type\": \"object\",\n          \"additionalProperties\": false,\n          \"properties\": {\n            \"fields\": {\n              \"anyOf\": [\n                {\n                  \"type\": \"null\"\n                },\n                {\n                  \"type\": \"object\",\n                  \"additionalProperties\": {\n                    \"enum\": [\n                      \"fill\",\n                      \"append\",\n                      \"prepend\",\n                      \"local-if-present\",\n                      \"local-only\",\n                      null\n                    ]\n                  }\n                }\n              ]\n            },\n            \"remarkKinds\": {\n              \"anyOf\": [\n                {\n                  \"type\": \"null\"\n                },\n                {\n                  \"type\": \"object\",\n                  \"propertyNames\": {\n                    \"pattern\": \"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$\"\n                  },\n                  \"additionalProperties\": {\n                    \"enum\": [\n                      \"append\",\n                      \"prepend\",\n                      \"local-if-present\",\n                      \"local-only\",\n                      null\n                    ]\n                  }\n                }\n              ]\n            }\n          }\n        }\n      ]\n    },\n    \"rules\": {\n      \"description\": \"Per-rule severity overrides (off/warn/error); null clears inherited settings.\",\n      \"type\": [\n        \"object\",\n        \"null\"\n      ],\n      \"additionalProperties\": false,\n      \"properties\": {\n        \"missing-summary\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A record lacks a summary in its header.\",\n          \"markdownDescription\": \"A record lacks a summary in its header.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-summary)\"\n        },\n        \"unknown-release-stage\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An @stage value isn't among the configured release stages.\",\n          \"markdownDescription\": \"An `@stage` value isn't among the configured release stages.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-release-stage)\"\n        },\n        \"component-name-case\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Component class names must match the configured naming convention.\",\n          \"markdownDescription\": \"Component class names must match the configured naming convention.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#component-name-case)\"\n        },\n        \"part-name-case\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Part name must match the configured naming convention.\",\n          \"markdownDescription\": \"Part name must match the configured naming convention.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#part-name-case)\"\n        },\n        \"unknown-element\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An @element name isn't a known element or a valid custom element name.\",\n          \"markdownDescription\": \"An `@element` name isn't a known element or a valid custom element name.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-element)\"\n        },\n        \"obsolete-element\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An @element name is obsolete in the web platform.\",\n          \"markdownDescription\": \"An `@element` name is obsolete in the web platform.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#obsolete-element)\"\n        },\n        \"invalid-property-syntax\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A custom property's syntax descriptor isn't a valid registration syntax.\",\n          \"markdownDescription\": \"A custom property's syntax descriptor isn't a valid registration syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-syntax)\"\n        },\n        \"deprecated-requires-canonical\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A deprecated modifier has neither a {@replacement} target nor a note.\",\n          \"markdownDescription\": \"A deprecated modifier has neither a `{@replacement}` target nor a note.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-requires-canonical)\"\n        },\n        \"duplicate-record-id\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Record identifier is duplicated within the same kind in this scope.\",\n          \"markdownDescription\": \"Record identifier is duplicated within the same kind in this scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id)\"\n        },\n        \"duplicate-record-id-cross-kind\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Records of different kinds share an ID.\",\n          \"markdownDescription\": \"Records of different kinds share an ID.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id-cross-kind)\"\n        },\n        \"structure-unknown-selector\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"@structure references a selector that isn't the component class or a documented member.\",\n          \"markdownDescription\": \"`@structure` references a selector that isn't the component class or a documented member.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#structure-unknown-selector)\"\n        },\n        \"unknown-annotation-ref\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"@ref doesn't match an @annotation entry in the record.\",\n          \"markdownDescription\": \"`@ref` doesn't match an `@annotation` entry in the record.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-annotation-ref)\"\n        },\n        \"readonly-redefinition\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A @readonly or @frozen record redefines a property with incompatible values.\",\n          \"markdownDescription\": \"A `@readonly` or `@frozen` record redefines a property with incompatible values.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#readonly-redefinition)\"\n        },\n        \"sealed-reset-value\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A @sealed or @frozen record uses a disallowed reset keyword.\",\n          \"markdownDescription\": \"A `@sealed` or `@frozen` record uses a disallowed reset keyword.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#sealed-reset-value)\"\n        },\n        \"conflicting-global-modifier\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Component modifiers conflicting with global modifier definitions must be resolved.\",\n          \"markdownDescription\": \"Component modifiers conflicting with global modifier definitions must be resolved.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-global-modifier)\"\n        },\n        \"invalid-default-value\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Custom property default value doesn't match declared syntax.\",\n          \"markdownDescription\": \"Custom property default value doesn't match declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-default-value)\"\n        },\n        \"invalid-property-value\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Custom property value doesn't match declared syntax.\",\n          \"markdownDescription\": \"Custom property value doesn't match declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value)\"\n        },\n        \"invalid-fallback-value\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A var() fallback doesn't match the custom property's declared syntax.\",\n          \"markdownDescription\": \"A `var()` fallback doesn't match the custom property's declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-fallback-value)\"\n        },\n        \"cssdoc-directive\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A cssdoc-expect-error directive matched no diagnostic on the next line.\",\n          \"markdownDescription\": \"A `cssdoc-expect-error` directive matched no diagnostic on the next line.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#cssdoc-directive)\"\n        },\n        \"malformed-tag-header\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A block-tag header is malformed or lacks a required argument.\",\n          \"markdownDescription\": \"A block-tag header is malformed or lacks a required argument.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#malformed-tag-header)\"\n        },\n        \"missing-prose-divider\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Prose is missing the required divider after a tag subject.\",\n          \"markdownDescription\": \"Prose is missing the required divider after a tag subject.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-prose-divider)\"\n        },\n        \"duplicate-singleton-tag\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A tag that allows one occurrence appears more than once, including through an alias.\",\n          \"markdownDescription\": \"A tag that allows one occurrence appears more than once, including through an alias.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-tag)\"\n        },\n        \"duplicate-singleton-metadata\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Singleton metadata occurs more than once in its applicable scope.\",\n          \"markdownDescription\": \"Singleton metadata occurs more than once in its applicable scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-metadata)\"\n        },\n        \"invalid-surface-subject\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An AST-backed surface tag has a subject that doesn't match its required syntax.\",\n          \"markdownDescription\": \"An AST-backed surface tag has a subject that doesn't match its required syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-surface-subject)\"\n        },\n        \"inheritance-cycle\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An annotation inheritance chain resolves back to an earlier annotation.\",\n          \"markdownDescription\": \"An annotation inheritance chain resolves back to an earlier annotation.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#inheritance-cycle)\"\n        },\n        \"conflicting-annotation-definition\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An annotation name has conflicting definitions in its applicable scope.\",\n          \"markdownDescription\": \"An annotation name has conflicting definitions in its applicable scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-annotation-definition)\"\n        },\n        \"unknown-block-tag\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A block tag isn't recognized by the built-in or configured tag vocabulary.\",\n          \"markdownDescription\": \"A block tag isn't recognized by the built-in or configured tag vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-block-tag)\"\n        },\n        \"disabled-block-tag\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A recognized block tag is disabled by the effective configuration.\",\n          \"markdownDescription\": \"A recognized block tag is disabled by the effective configuration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-block-tag)\"\n        },\n        \"unknown-remark-kind\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A @remarks kind isn't recognized by the built-in or configured vocabulary.\",\n          \"markdownDescription\": \"A `@remarks` kind isn't recognized by the built-in or configured vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-remark-kind)\"\n        },\n        \"disabled-remark-kind\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A recognized @remarks kind is disabled by the effective configuration.\",\n          \"markdownDescription\": \"A recognized `@remarks` kind is disabled by the effective configuration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-remark-kind)\"\n        },\n        \"invalid-inline-tag\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An inline tag has invalid syntax or is missing a required argument.\",\n          \"markdownDescription\": \"An inline tag has invalid syntax or is missing a required argument.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-inline-tag)\"\n        },\n        \"unknown-inline-tag\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An inline tag isn't recognized by the built-in or configured tag vocabulary.\",\n          \"markdownDescription\": \"An inline tag isn't recognized by the built-in or configured tag vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-inline-tag)\"\n        },\n        \"empty-prose\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A prose tag has no description.\",\n          \"markdownDescription\": \"A prose tag has no description.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#empty-prose)\"\n        },\n        \"unattached-prose\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Text appears before the first block tag.\",\n          \"markdownDescription\": \"Text appears before the first block tag.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unattached-prose)\"\n        },\n        \"surface-not-found\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A valid authored surface subject has no matching AST-derived surface.\",\n          \"markdownDescription\": \"A valid authored surface subject has no matching AST-derived surface.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#surface-not-found)\"\n        },\n        \"ambiguous-surface\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A valid authored surface subject matches more than one AST-derived surface.\",\n          \"markdownDescription\": \"A valid authored surface subject matches more than one AST-derived surface.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-surface)\"\n        },\n        \"undocumented-surface\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An AST-derived surface lacks a corresponding documentation tag.\",\n          \"markdownDescription\": \"An AST-derived surface lacks a corresponding documentation tag.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#undocumented-surface)\"\n        },\n        \"conflicting-token-description\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Repeated @token tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\",\n          \"markdownDescription\": \"Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-token-description)\"\n        },\n        \"property-descriptor-conflict\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An authored @property descriptor conflicts with its CSS @property registration.\",\n          \"markdownDescription\": \"An authored `@property` descriptor conflicts with its CSS `@property` registration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#property-descriptor-conflict)\"\n        },\n        \"reference-not-found\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A prose reference or relationship names a target that can't be resolved.\",\n          \"markdownDescription\": \"A prose reference or relationship names a target that can't be resolved.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#reference-not-found)\"\n        },\n        \"ambiguous-reference\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"An unqualified prose reference or relationship matches multiple record targets.\",\n          \"markdownDescription\": \"An unqualified prose reference or relationship matches multiple record targets.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-reference)\"\n        },\n        \"relationship-conflict\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Authored relationship tags specify conflicting targets.\",\n          \"markdownDescription\": \"Authored relationship tags specify conflicting targets.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#relationship-conflict)\"\n        },\n        \"restriction-mismatch\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Parent-side and child-side membership declarations disagree about restriction.\",\n          \"markdownDescription\": \"Parent-side and child-side membership declarations disagree about restriction.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restriction-mismatch)\"\n        },\n        \"modifier-guidance-mismatch\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Modifier guidance conflicts with the modifier's documented interaction or scope.\",\n          \"markdownDescription\": \"Modifier guidance conflicts with the modifier's documented interaction or scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#modifier-guidance-mismatch)\"\n        },\n        \"public-ref-to-private-annotation\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A public reference targets an annotation marked private.\",\n          \"markdownDescription\": \"A public reference targets an annotation marked private.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#public-ref-to-private-annotation)\"\n        },\n        \"unsafe-prose-link\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A prose link uses a URL scheme or form that isn't allowed.\",\n          \"markdownDescription\": \"A prose link uses a URL scheme or form that isn't allowed.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unsafe-prose-link)\"\n        },\n        \"since-format\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A @since value doesn't match the configured version format.\",\n          \"markdownDescription\": \"A `@since` value doesn't match the configured version format.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#since-format)\"\n        },\n        \"tag-order\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A tag, remark kind, or example label appears outside the configured order.\",\n          \"markdownDescription\": \"A tag, remark kind, or example label appears outside the configured order.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#tag-order)\"\n        },\n        \"missing-membership-reciprocity\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A parent-side @member or child-side @memberOf claim lacks a reciprocal declaration.\",\n          \"markdownDescription\": \"A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-membership-reciprocity)\"\n        },\n        \"record-deprecation-requires-replacement\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A deprecated record doesn't identify a replacement.\",\n          \"markdownDescription\": \"A deprecated record doesn't identify a replacement.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#record-deprecation-requires-replacement)\"\n        },\n        \"markdown-unclosed-fence\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A fenced Markdown code block in prose isn't closed.\",\n          \"markdownDescription\": \"A fenced Markdown code block in prose isn't closed.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-unclosed-fence)\"\n        },\n        \"markdown-in-plain-prose\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Markdown syntax appears in prose configured to use plain-text rendering.\",\n          \"markdownDescription\": \"Markdown syntax appears in prose configured to use plain-text rendering.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-in-plain-prose)\"\n        },\n        \"restricted-member-outside-structure\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A restricted member isn't included in its parent's @structure.\",\n          \"markdownDescription\": \"A restricted member isn't included in its parent's `@structure`.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restricted-member-outside-structure)\"\n        },\n        \"unknown-modifier\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Applied or referenced modifier isn't documented for the component.\",\n          \"markdownDescription\": \"Applied or referenced modifier isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-modifier)\"\n        },\n        \"deprecated-modifier\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A consumer uses a deprecated modifier.\",\n          \"markdownDescription\": \"A consumer uses a deprecated modifier.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-modifier)\"\n        },\n        \"disallowed-element\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A component is applied to an HTML element outside its @element allow-list.\",\n          \"markdownDescription\": \"A component is applied to an HTML element outside its `@element` allow-list.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disallowed-element)\"\n        },\n        \"unknown-state\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Applied or referenced pseudo-class state isn't documented for the component.\",\n          \"markdownDescription\": \"Applied or referenced pseudo-class state isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-state)\"\n        },\n        \"unknown-part\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"Applied or referenced part isn't documented for the component.\",\n          \"markdownDescription\": \"Applied or referenced part isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-part)\"\n        },\n        \"unknown-custom-property\": {\n          \"enum\": [\n            \"off\",\n            \"warn\",\n            \"error\",\n            null\n          ],\n          \"description\": \"A var() references a property in one of the project's propertyNamespaces that isn't documented.\",\n          \"markdownDescription\": \"A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-custom-property)\"\n        }\n      }\n    },\n    \"ruleSeveritiesByTag\": {\n      \"type\": [\n        \"object\",\n        \"null\"\n      ],\n      \"propertyNames\": {\n        \"pattern\": \"^@?[A-Za-z][A-Za-z0-9-]*$\"\n      },\n      \"additionalProperties\": {\n        \"anyOf\": [\n          {\n            \"type\": \"null\"\n          },\n          {\n            \"type\": \"object\",\n            \"additionalProperties\": false,\n            \"properties\": {\n              \"missing-summary\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A record lacks a summary in its header.\",\n                \"markdownDescription\": \"A record lacks a summary in its header.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-summary)\"\n              },\n              \"unknown-release-stage\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An @stage value isn't among the configured release stages.\",\n                \"markdownDescription\": \"An `@stage` value isn't among the configured release stages.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-release-stage)\"\n              },\n              \"component-name-case\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Component class names must match the configured naming convention.\",\n                \"markdownDescription\": \"Component class names must match the configured naming convention.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#component-name-case)\"\n              },\n              \"part-name-case\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Part name must match the configured naming convention.\",\n                \"markdownDescription\": \"Part name must match the configured naming convention.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#part-name-case)\"\n              },\n              \"unknown-element\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An @element name isn't a known element or a valid custom element name.\",\n                \"markdownDescription\": \"An `@element` name isn't a known element or a valid custom element name.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-element)\"\n              },\n              \"obsolete-element\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An @element name is obsolete in the web platform.\",\n                \"markdownDescription\": \"An `@element` name is obsolete in the web platform.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#obsolete-element)\"\n              },\n              \"invalid-property-syntax\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A custom property's syntax descriptor isn't a valid registration syntax.\",\n                \"markdownDescription\": \"A custom property's syntax descriptor isn't a valid registration syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-syntax)\"\n              },\n              \"deprecated-requires-canonical\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A deprecated modifier has neither a {@replacement} target nor a note.\",\n                \"markdownDescription\": \"A deprecated modifier has neither a `{@replacement}` target nor a note.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-requires-canonical)\"\n              },\n              \"duplicate-record-id\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Record identifier is duplicated within the same kind in this scope.\",\n                \"markdownDescription\": \"Record identifier is duplicated within the same kind in this scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id)\"\n              },\n              \"duplicate-record-id-cross-kind\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Records of different kinds share an ID.\",\n                \"markdownDescription\": \"Records of different kinds share an ID.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id-cross-kind)\"\n              },\n              \"structure-unknown-selector\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"@structure references a selector that isn't the component class or a documented member.\",\n                \"markdownDescription\": \"`@structure` references a selector that isn't the component class or a documented member.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#structure-unknown-selector)\"\n              },\n              \"unknown-annotation-ref\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"@ref doesn't match an @annotation entry in the record.\",\n                \"markdownDescription\": \"`@ref` doesn't match an `@annotation` entry in the record.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-annotation-ref)\"\n              },\n              \"readonly-redefinition\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A @readonly or @frozen record redefines a property with incompatible values.\",\n                \"markdownDescription\": \"A `@readonly` or `@frozen` record redefines a property with incompatible values.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#readonly-redefinition)\"\n              },\n              \"sealed-reset-value\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A @sealed or @frozen record uses a disallowed reset keyword.\",\n                \"markdownDescription\": \"A `@sealed` or `@frozen` record uses a disallowed reset keyword.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#sealed-reset-value)\"\n              },\n              \"conflicting-global-modifier\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Component modifiers conflicting with global modifier definitions must be resolved.\",\n                \"markdownDescription\": \"Component modifiers conflicting with global modifier definitions must be resolved.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-global-modifier)\"\n              },\n              \"invalid-default-value\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Custom property default value doesn't match declared syntax.\",\n                \"markdownDescription\": \"Custom property default value doesn't match declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-default-value)\"\n              },\n              \"invalid-property-value\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Custom property value doesn't match declared syntax.\",\n                \"markdownDescription\": \"Custom property value doesn't match declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value)\"\n              },\n              \"invalid-fallback-value\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A var() fallback doesn't match the custom property's declared syntax.\",\n                \"markdownDescription\": \"A `var()` fallback doesn't match the custom property's declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-fallback-value)\"\n              },\n              \"cssdoc-directive\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A cssdoc-expect-error directive matched no diagnostic on the next line.\",\n                \"markdownDescription\": \"A `cssdoc-expect-error` directive matched no diagnostic on the next line.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#cssdoc-directive)\"\n              },\n              \"malformed-tag-header\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A block-tag header is malformed or lacks a required argument.\",\n                \"markdownDescription\": \"A block-tag header is malformed or lacks a required argument.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#malformed-tag-header)\"\n              },\n              \"missing-prose-divider\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Prose is missing the required divider after a tag subject.\",\n                \"markdownDescription\": \"Prose is missing the required divider after a tag subject.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-prose-divider)\"\n              },\n              \"duplicate-singleton-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A tag that allows one occurrence appears more than once, including through an alias.\",\n                \"markdownDescription\": \"A tag that allows one occurrence appears more than once, including through an alias.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-tag)\"\n              },\n              \"duplicate-singleton-metadata\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Singleton metadata occurs more than once in its applicable scope.\",\n                \"markdownDescription\": \"Singleton metadata occurs more than once in its applicable scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-metadata)\"\n              },\n              \"invalid-surface-subject\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An AST-backed surface tag has a subject that doesn't match its required syntax.\",\n                \"markdownDescription\": \"An AST-backed surface tag has a subject that doesn't match its required syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-surface-subject)\"\n              },\n              \"inheritance-cycle\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An annotation inheritance chain resolves back to an earlier annotation.\",\n                \"markdownDescription\": \"An annotation inheritance chain resolves back to an earlier annotation.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#inheritance-cycle)\"\n              },\n              \"conflicting-annotation-definition\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An annotation name has conflicting definitions in its applicable scope.\",\n                \"markdownDescription\": \"An annotation name has conflicting definitions in its applicable scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-annotation-definition)\"\n              },\n              \"unknown-block-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A block tag isn't recognized by the built-in or configured tag vocabulary.\",\n                \"markdownDescription\": \"A block tag isn't recognized by the built-in or configured tag vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-block-tag)\"\n              },\n              \"disabled-block-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A recognized block tag is disabled by the effective configuration.\",\n                \"markdownDescription\": \"A recognized block tag is disabled by the effective configuration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-block-tag)\"\n              },\n              \"unknown-remark-kind\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A @remarks kind isn't recognized by the built-in or configured vocabulary.\",\n                \"markdownDescription\": \"A `@remarks` kind isn't recognized by the built-in or configured vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-remark-kind)\"\n              },\n              \"disabled-remark-kind\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A recognized @remarks kind is disabled by the effective configuration.\",\n                \"markdownDescription\": \"A recognized `@remarks` kind is disabled by the effective configuration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-remark-kind)\"\n              },\n              \"invalid-inline-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An inline tag has invalid syntax or is missing a required argument.\",\n                \"markdownDescription\": \"An inline tag has invalid syntax or is missing a required argument.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-inline-tag)\"\n              },\n              \"unknown-inline-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An inline tag isn't recognized by the built-in or configured tag vocabulary.\",\n                \"markdownDescription\": \"An inline tag isn't recognized by the built-in or configured tag vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-inline-tag)\"\n              },\n              \"empty-prose\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A prose tag has no description.\",\n                \"markdownDescription\": \"A prose tag has no description.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#empty-prose)\"\n              },\n              \"unattached-prose\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Text appears before the first block tag.\",\n                \"markdownDescription\": \"Text appears before the first block tag.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unattached-prose)\"\n              },\n              \"surface-not-found\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A valid authored surface subject has no matching AST-derived surface.\",\n                \"markdownDescription\": \"A valid authored surface subject has no matching AST-derived surface.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#surface-not-found)\"\n              },\n              \"ambiguous-surface\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A valid authored surface subject matches more than one AST-derived surface.\",\n                \"markdownDescription\": \"A valid authored surface subject matches more than one AST-derived surface.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-surface)\"\n              },\n              \"undocumented-surface\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An AST-derived surface lacks a corresponding documentation tag.\",\n                \"markdownDescription\": \"An AST-derived surface lacks a corresponding documentation tag.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#undocumented-surface)\"\n              },\n              \"conflicting-token-description\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Repeated @token tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\",\n                \"markdownDescription\": \"Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-token-description)\"\n              },\n              \"property-descriptor-conflict\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An authored @property descriptor conflicts with its CSS @property registration.\",\n                \"markdownDescription\": \"An authored `@property` descriptor conflicts with its CSS `@property` registration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#property-descriptor-conflict)\"\n              },\n              \"reference-not-found\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A prose reference or relationship names a target that can't be resolved.\",\n                \"markdownDescription\": \"A prose reference or relationship names a target that can't be resolved.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#reference-not-found)\"\n              },\n              \"ambiguous-reference\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An unqualified prose reference or relationship matches multiple record targets.\",\n                \"markdownDescription\": \"An unqualified prose reference or relationship matches multiple record targets.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-reference)\"\n              },\n              \"relationship-conflict\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Authored relationship tags specify conflicting targets.\",\n                \"markdownDescription\": \"Authored relationship tags specify conflicting targets.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#relationship-conflict)\"\n              },\n              \"restriction-mismatch\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Parent-side and child-side membership declarations disagree about restriction.\",\n                \"markdownDescription\": \"Parent-side and child-side membership declarations disagree about restriction.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restriction-mismatch)\"\n              },\n              \"modifier-guidance-mismatch\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Modifier guidance conflicts with the modifier's documented interaction or scope.\",\n                \"markdownDescription\": \"Modifier guidance conflicts with the modifier's documented interaction or scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#modifier-guidance-mismatch)\"\n              },\n              \"public-ref-to-private-annotation\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A public reference targets an annotation marked private.\",\n                \"markdownDescription\": \"A public reference targets an annotation marked private.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#public-ref-to-private-annotation)\"\n              },\n              \"unsafe-prose-link\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A prose link uses a URL scheme or form that isn't allowed.\",\n                \"markdownDescription\": \"A prose link uses a URL scheme or form that isn't allowed.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unsafe-prose-link)\"\n              },\n              \"since-format\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A @since value doesn't match the configured version format.\",\n                \"markdownDescription\": \"A `@since` value doesn't match the configured version format.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#since-format)\"\n              },\n              \"tag-order\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A tag, remark kind, or example label appears outside the configured order.\",\n                \"markdownDescription\": \"A tag, remark kind, or example label appears outside the configured order.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#tag-order)\"\n              },\n              \"missing-membership-reciprocity\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A parent-side @member or child-side @memberOf claim lacks a reciprocal declaration.\",\n                \"markdownDescription\": \"A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-membership-reciprocity)\"\n              },\n              \"record-deprecation-requires-replacement\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A deprecated record doesn't identify a replacement.\",\n                \"markdownDescription\": \"A deprecated record doesn't identify a replacement.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#record-deprecation-requires-replacement)\"\n              },\n              \"markdown-unclosed-fence\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A fenced Markdown code block in prose isn't closed.\",\n                \"markdownDescription\": \"A fenced Markdown code block in prose isn't closed.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-unclosed-fence)\"\n              },\n              \"markdown-in-plain-prose\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Markdown syntax appears in prose configured to use plain-text rendering.\",\n                \"markdownDescription\": \"Markdown syntax appears in prose configured to use plain-text rendering.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-in-plain-prose)\"\n              },\n              \"restricted-member-outside-structure\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A restricted member isn't included in its parent's @structure.\",\n                \"markdownDescription\": \"A restricted member isn't included in its parent's `@structure`.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restricted-member-outside-structure)\"\n              },\n              \"unknown-modifier\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Applied or referenced modifier isn't documented for the component.\",\n                \"markdownDescription\": \"Applied or referenced modifier isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-modifier)\"\n              },\n              \"deprecated-modifier\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A consumer uses a deprecated modifier.\",\n                \"markdownDescription\": \"A consumer uses a deprecated modifier.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-modifier)\"\n              },\n              \"disallowed-element\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A component is applied to an HTML element outside its @element allow-list.\",\n                \"markdownDescription\": \"A component is applied to an HTML element outside its `@element` allow-list.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disallowed-element)\"\n              },\n              \"unknown-state\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Applied or referenced pseudo-class state isn't documented for the component.\",\n                \"markdownDescription\": \"Applied or referenced pseudo-class state isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-state)\"\n              },\n              \"unknown-part\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Applied or referenced part isn't documented for the component.\",\n                \"markdownDescription\": \"Applied or referenced part isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-part)\"\n              },\n              \"unknown-custom-property\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A var() references a property in one of the project's propertyNamespaces that isn't documented.\",\n                \"markdownDescription\": \"A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-custom-property)\"\n              }\n            }\n          }\n        ]\n      },\n      \"description\": \"Per-tag rule severity overrides; null clears inherited tag-scoped settings and null entries reset one tag.\"\n    },\n    \"overrides\": {\n      \"description\": \"Per-glob lint severity and policy overrides. Globs are relative to this config file; null clears inherited overrides.\",\n      \"type\": [\n        \"array\",\n        \"null\"\n      ],\n      \"items\": {\n        \"type\": \"object\",\n        \"additionalProperties\": false,\n        \"required\": [\n          \"files\"\n        ],\n        \"properties\": {\n          \"files\": {\n            \"description\": \"One or more glob patterns relative to this config file.\",\n            \"oneOf\": [\n              {\n                \"type\": \"string\"\n              },\n              {\n                \"type\": \"array\",\n                \"items\": {\n                  \"type\": \"string\"\n                }\n              }\n            ]\n          },\n          \"rules\": {\n            \"description\": \"Per-rule severity overrides for matching files (off/warn/error); null clears earlier settings.\",\n            \"type\": [\n              \"object\",\n              \"null\"\n            ],\n            \"additionalProperties\": false,\n            \"properties\": {\n              \"missing-summary\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A record lacks a summary in its header.\",\n                \"markdownDescription\": \"A record lacks a summary in its header.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-summary)\"\n              },\n              \"unknown-release-stage\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An @stage value isn't among the configured release stages.\",\n                \"markdownDescription\": \"An `@stage` value isn't among the configured release stages.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-release-stage)\"\n              },\n              \"component-name-case\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Component class names must match the configured naming convention.\",\n                \"markdownDescription\": \"Component class names must match the configured naming convention.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#component-name-case)\"\n              },\n              \"part-name-case\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Part name must match the configured naming convention.\",\n                \"markdownDescription\": \"Part name must match the configured naming convention.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#part-name-case)\"\n              },\n              \"unknown-element\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An @element name isn't a known element or a valid custom element name.\",\n                \"markdownDescription\": \"An `@element` name isn't a known element or a valid custom element name.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-element)\"\n              },\n              \"obsolete-element\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An @element name is obsolete in the web platform.\",\n                \"markdownDescription\": \"An `@element` name is obsolete in the web platform.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#obsolete-element)\"\n              },\n              \"invalid-property-syntax\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A custom property's syntax descriptor isn't a valid registration syntax.\",\n                \"markdownDescription\": \"A custom property's syntax descriptor isn't a valid registration syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-syntax)\"\n              },\n              \"deprecated-requires-canonical\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A deprecated modifier has neither a {@replacement} target nor a note.\",\n                \"markdownDescription\": \"A deprecated modifier has neither a `{@replacement}` target nor a note.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-requires-canonical)\"\n              },\n              \"duplicate-record-id\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Record identifier is duplicated within the same kind in this scope.\",\n                \"markdownDescription\": \"Record identifier is duplicated within the same kind in this scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id)\"\n              },\n              \"duplicate-record-id-cross-kind\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Records of different kinds share an ID.\",\n                \"markdownDescription\": \"Records of different kinds share an ID.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id-cross-kind)\"\n              },\n              \"structure-unknown-selector\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"@structure references a selector that isn't the component class or a documented member.\",\n                \"markdownDescription\": \"`@structure` references a selector that isn't the component class or a documented member.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#structure-unknown-selector)\"\n              },\n              \"unknown-annotation-ref\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"@ref doesn't match an @annotation entry in the record.\",\n                \"markdownDescription\": \"`@ref` doesn't match an `@annotation` entry in the record.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-annotation-ref)\"\n              },\n              \"readonly-redefinition\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A @readonly or @frozen record redefines a property with incompatible values.\",\n                \"markdownDescription\": \"A `@readonly` or `@frozen` record redefines a property with incompatible values.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#readonly-redefinition)\"\n              },\n              \"sealed-reset-value\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A @sealed or @frozen record uses a disallowed reset keyword.\",\n                \"markdownDescription\": \"A `@sealed` or `@frozen` record uses a disallowed reset keyword.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#sealed-reset-value)\"\n              },\n              \"conflicting-global-modifier\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Component modifiers conflicting with global modifier definitions must be resolved.\",\n                \"markdownDescription\": \"Component modifiers conflicting with global modifier definitions must be resolved.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-global-modifier)\"\n              },\n              \"invalid-default-value\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Custom property default value doesn't match declared syntax.\",\n                \"markdownDescription\": \"Custom property default value doesn't match declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-default-value)\"\n              },\n              \"invalid-property-value\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Custom property value doesn't match declared syntax.\",\n                \"markdownDescription\": \"Custom property value doesn't match declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value)\"\n              },\n              \"invalid-fallback-value\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A var() fallback doesn't match the custom property's declared syntax.\",\n                \"markdownDescription\": \"A `var()` fallback doesn't match the custom property's declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-fallback-value)\"\n              },\n              \"cssdoc-directive\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A cssdoc-expect-error directive matched no diagnostic on the next line.\",\n                \"markdownDescription\": \"A `cssdoc-expect-error` directive matched no diagnostic on the next line.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#cssdoc-directive)\"\n              },\n              \"malformed-tag-header\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A block-tag header is malformed or lacks a required argument.\",\n                \"markdownDescription\": \"A block-tag header is malformed or lacks a required argument.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#malformed-tag-header)\"\n              },\n              \"missing-prose-divider\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Prose is missing the required divider after a tag subject.\",\n                \"markdownDescription\": \"Prose is missing the required divider after a tag subject.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-prose-divider)\"\n              },\n              \"duplicate-singleton-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A tag that allows one occurrence appears more than once, including through an alias.\",\n                \"markdownDescription\": \"A tag that allows one occurrence appears more than once, including through an alias.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-tag)\"\n              },\n              \"duplicate-singleton-metadata\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Singleton metadata occurs more than once in its applicable scope.\",\n                \"markdownDescription\": \"Singleton metadata occurs more than once in its applicable scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-metadata)\"\n              },\n              \"invalid-surface-subject\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An AST-backed surface tag has a subject that doesn't match its required syntax.\",\n                \"markdownDescription\": \"An AST-backed surface tag has a subject that doesn't match its required syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-surface-subject)\"\n              },\n              \"inheritance-cycle\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An annotation inheritance chain resolves back to an earlier annotation.\",\n                \"markdownDescription\": \"An annotation inheritance chain resolves back to an earlier annotation.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#inheritance-cycle)\"\n              },\n              \"conflicting-annotation-definition\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An annotation name has conflicting definitions in its applicable scope.\",\n                \"markdownDescription\": \"An annotation name has conflicting definitions in its applicable scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-annotation-definition)\"\n              },\n              \"unknown-block-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A block tag isn't recognized by the built-in or configured tag vocabulary.\",\n                \"markdownDescription\": \"A block tag isn't recognized by the built-in or configured tag vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-block-tag)\"\n              },\n              \"disabled-block-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A recognized block tag is disabled by the effective configuration.\",\n                \"markdownDescription\": \"A recognized block tag is disabled by the effective configuration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-block-tag)\"\n              },\n              \"unknown-remark-kind\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A @remarks kind isn't recognized by the built-in or configured vocabulary.\",\n                \"markdownDescription\": \"A `@remarks` kind isn't recognized by the built-in or configured vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-remark-kind)\"\n              },\n              \"disabled-remark-kind\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A recognized @remarks kind is disabled by the effective configuration.\",\n                \"markdownDescription\": \"A recognized `@remarks` kind is disabled by the effective configuration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-remark-kind)\"\n              },\n              \"invalid-inline-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An inline tag has invalid syntax or is missing a required argument.\",\n                \"markdownDescription\": \"An inline tag has invalid syntax or is missing a required argument.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-inline-tag)\"\n              },\n              \"unknown-inline-tag\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An inline tag isn't recognized by the built-in or configured tag vocabulary.\",\n                \"markdownDescription\": \"An inline tag isn't recognized by the built-in or configured tag vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-inline-tag)\"\n              },\n              \"empty-prose\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A prose tag has no description.\",\n                \"markdownDescription\": \"A prose tag has no description.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#empty-prose)\"\n              },\n              \"unattached-prose\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Text appears before the first block tag.\",\n                \"markdownDescription\": \"Text appears before the first block tag.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unattached-prose)\"\n              },\n              \"surface-not-found\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A valid authored surface subject has no matching AST-derived surface.\",\n                \"markdownDescription\": \"A valid authored surface subject has no matching AST-derived surface.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#surface-not-found)\"\n              },\n              \"ambiguous-surface\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A valid authored surface subject matches more than one AST-derived surface.\",\n                \"markdownDescription\": \"A valid authored surface subject matches more than one AST-derived surface.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-surface)\"\n              },\n              \"undocumented-surface\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An AST-derived surface lacks a corresponding documentation tag.\",\n                \"markdownDescription\": \"An AST-derived surface lacks a corresponding documentation tag.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#undocumented-surface)\"\n              },\n              \"conflicting-token-description\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Repeated @token tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\",\n                \"markdownDescription\": \"Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-token-description)\"\n              },\n              \"property-descriptor-conflict\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An authored @property descriptor conflicts with its CSS @property registration.\",\n                \"markdownDescription\": \"An authored `@property` descriptor conflicts with its CSS `@property` registration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#property-descriptor-conflict)\"\n              },\n              \"reference-not-found\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A prose reference or relationship names a target that can't be resolved.\",\n                \"markdownDescription\": \"A prose reference or relationship names a target that can't be resolved.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#reference-not-found)\"\n              },\n              \"ambiguous-reference\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"An unqualified prose reference or relationship matches multiple record targets.\",\n                \"markdownDescription\": \"An unqualified prose reference or relationship matches multiple record targets.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-reference)\"\n              },\n              \"relationship-conflict\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Authored relationship tags specify conflicting targets.\",\n                \"markdownDescription\": \"Authored relationship tags specify conflicting targets.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#relationship-conflict)\"\n              },\n              \"restriction-mismatch\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Parent-side and child-side membership declarations disagree about restriction.\",\n                \"markdownDescription\": \"Parent-side and child-side membership declarations disagree about restriction.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restriction-mismatch)\"\n              },\n              \"modifier-guidance-mismatch\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Modifier guidance conflicts with the modifier's documented interaction or scope.\",\n                \"markdownDescription\": \"Modifier guidance conflicts with the modifier's documented interaction or scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#modifier-guidance-mismatch)\"\n              },\n              \"public-ref-to-private-annotation\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A public reference targets an annotation marked private.\",\n                \"markdownDescription\": \"A public reference targets an annotation marked private.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#public-ref-to-private-annotation)\"\n              },\n              \"unsafe-prose-link\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A prose link uses a URL scheme or form that isn't allowed.\",\n                \"markdownDescription\": \"A prose link uses a URL scheme or form that isn't allowed.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unsafe-prose-link)\"\n              },\n              \"since-format\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A @since value doesn't match the configured version format.\",\n                \"markdownDescription\": \"A `@since` value doesn't match the configured version format.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#since-format)\"\n              },\n              \"tag-order\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A tag, remark kind, or example label appears outside the configured order.\",\n                \"markdownDescription\": \"A tag, remark kind, or example label appears outside the configured order.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#tag-order)\"\n              },\n              \"missing-membership-reciprocity\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A parent-side @member or child-side @memberOf claim lacks a reciprocal declaration.\",\n                \"markdownDescription\": \"A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-membership-reciprocity)\"\n              },\n              \"record-deprecation-requires-replacement\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A deprecated record doesn't identify a replacement.\",\n                \"markdownDescription\": \"A deprecated record doesn't identify a replacement.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#record-deprecation-requires-replacement)\"\n              },\n              \"markdown-unclosed-fence\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A fenced Markdown code block in prose isn't closed.\",\n                \"markdownDescription\": \"A fenced Markdown code block in prose isn't closed.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-unclosed-fence)\"\n              },\n              \"markdown-in-plain-prose\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Markdown syntax appears in prose configured to use plain-text rendering.\",\n                \"markdownDescription\": \"Markdown syntax appears in prose configured to use plain-text rendering.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-in-plain-prose)\"\n              },\n              \"restricted-member-outside-structure\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A restricted member isn't included in its parent's @structure.\",\n                \"markdownDescription\": \"A restricted member isn't included in its parent's `@structure`.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restricted-member-outside-structure)\"\n              },\n              \"unknown-modifier\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Applied or referenced modifier isn't documented for the component.\",\n                \"markdownDescription\": \"Applied or referenced modifier isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-modifier)\"\n              },\n              \"deprecated-modifier\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A consumer uses a deprecated modifier.\",\n                \"markdownDescription\": \"A consumer uses a deprecated modifier.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-modifier)\"\n              },\n              \"disallowed-element\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A component is applied to an HTML element outside its @element allow-list.\",\n                \"markdownDescription\": \"A component is applied to an HTML element outside its `@element` allow-list.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disallowed-element)\"\n              },\n              \"unknown-state\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Applied or referenced pseudo-class state isn't documented for the component.\",\n                \"markdownDescription\": \"Applied or referenced pseudo-class state isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-state)\"\n              },\n              \"unknown-part\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"Applied or referenced part isn't documented for the component.\",\n                \"markdownDescription\": \"Applied or referenced part isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-part)\"\n              },\n              \"unknown-custom-property\": {\n                \"enum\": [\n                  \"off\",\n                  \"warn\",\n                  \"error\",\n                  null\n                ],\n                \"description\": \"A var() references a property in one of the project's propertyNamespaces that isn't documented.\",\n                \"markdownDescription\": \"A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-custom-property)\"\n              }\n            }\n          },\n          \"ruleSeveritiesByTag\": {\n            \"type\": [\n              \"object\",\n              \"null\"\n            ],\n            \"propertyNames\": {\n              \"pattern\": \"^@?[A-Za-z][A-Za-z0-9-]*$\"\n            },\n            \"additionalProperties\": {\n              \"anyOf\": [\n                {\n                  \"type\": \"null\"\n                },\n                {\n                  \"type\": \"object\",\n                  \"additionalProperties\": false,\n                  \"properties\": {\n                    \"missing-summary\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A record lacks a summary in its header.\",\n                      \"markdownDescription\": \"A record lacks a summary in its header.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-summary)\"\n                    },\n                    \"unknown-release-stage\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An @stage value isn't among the configured release stages.\",\n                      \"markdownDescription\": \"An `@stage` value isn't among the configured release stages.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-release-stage)\"\n                    },\n                    \"component-name-case\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Component class names must match the configured naming convention.\",\n                      \"markdownDescription\": \"Component class names must match the configured naming convention.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#component-name-case)\"\n                    },\n                    \"part-name-case\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Part name must match the configured naming convention.\",\n                      \"markdownDescription\": \"Part name must match the configured naming convention.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#part-name-case)\"\n                    },\n                    \"unknown-element\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An @element name isn't a known element or a valid custom element name.\",\n                      \"markdownDescription\": \"An `@element` name isn't a known element or a valid custom element name.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-element)\"\n                    },\n                    \"obsolete-element\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An @element name is obsolete in the web platform.\",\n                      \"markdownDescription\": \"An `@element` name is obsolete in the web platform.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#obsolete-element)\"\n                    },\n                    \"invalid-property-syntax\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A custom property's syntax descriptor isn't a valid registration syntax.\",\n                      \"markdownDescription\": \"A custom property's syntax descriptor isn't a valid registration syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-syntax)\"\n                    },\n                    \"deprecated-requires-canonical\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A deprecated modifier has neither a {@replacement} target nor a note.\",\n                      \"markdownDescription\": \"A deprecated modifier has neither a `{@replacement}` target nor a note.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-requires-canonical)\"\n                    },\n                    \"duplicate-record-id\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Record identifier is duplicated within the same kind in this scope.\",\n                      \"markdownDescription\": \"Record identifier is duplicated within the same kind in this scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id)\"\n                    },\n                    \"duplicate-record-id-cross-kind\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Records of different kinds share an ID.\",\n                      \"markdownDescription\": \"Records of different kinds share an ID.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-record-id-cross-kind)\"\n                    },\n                    \"structure-unknown-selector\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"@structure references a selector that isn't the component class or a documented member.\",\n                      \"markdownDescription\": \"`@structure` references a selector that isn't the component class or a documented member.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#structure-unknown-selector)\"\n                    },\n                    \"unknown-annotation-ref\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"@ref doesn't match an @annotation entry in the record.\",\n                      \"markdownDescription\": \"`@ref` doesn't match an `@annotation` entry in the record.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-annotation-ref)\"\n                    },\n                    \"readonly-redefinition\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A @readonly or @frozen record redefines a property with incompatible values.\",\n                      \"markdownDescription\": \"A `@readonly` or `@frozen` record redefines a property with incompatible values.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#readonly-redefinition)\"\n                    },\n                    \"sealed-reset-value\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A @sealed or @frozen record uses a disallowed reset keyword.\",\n                      \"markdownDescription\": \"A `@sealed` or `@frozen` record uses a disallowed reset keyword.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#sealed-reset-value)\"\n                    },\n                    \"conflicting-global-modifier\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Component modifiers conflicting with global modifier definitions must be resolved.\",\n                      \"markdownDescription\": \"Component modifiers conflicting with global modifier definitions must be resolved.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-global-modifier)\"\n                    },\n                    \"invalid-default-value\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Custom property default value doesn't match declared syntax.\",\n                      \"markdownDescription\": \"Custom property default value doesn't match declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-default-value)\"\n                    },\n                    \"invalid-property-value\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Custom property value doesn't match declared syntax.\",\n                      \"markdownDescription\": \"Custom property value doesn't match declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-property-value)\"\n                    },\n                    \"invalid-fallback-value\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A var() fallback doesn't match the custom property's declared syntax.\",\n                      \"markdownDescription\": \"A `var()` fallback doesn't match the custom property's declared syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-fallback-value)\"\n                    },\n                    \"cssdoc-directive\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A cssdoc-expect-error directive matched no diagnostic on the next line.\",\n                      \"markdownDescription\": \"A `cssdoc-expect-error` directive matched no diagnostic on the next line.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#cssdoc-directive)\"\n                    },\n                    \"malformed-tag-header\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A block-tag header is malformed or lacks a required argument.\",\n                      \"markdownDescription\": \"A block-tag header is malformed or lacks a required argument.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#malformed-tag-header)\"\n                    },\n                    \"missing-prose-divider\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Prose is missing the required divider after a tag subject.\",\n                      \"markdownDescription\": \"Prose is missing the required divider after a tag subject.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-prose-divider)\"\n                    },\n                    \"duplicate-singleton-tag\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A tag that allows one occurrence appears more than once, including through an alias.\",\n                      \"markdownDescription\": \"A tag that allows one occurrence appears more than once, including through an alias.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-tag)\"\n                    },\n                    \"duplicate-singleton-metadata\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Singleton metadata occurs more than once in its applicable scope.\",\n                      \"markdownDescription\": \"Singleton metadata occurs more than once in its applicable scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#duplicate-singleton-metadata)\"\n                    },\n                    \"invalid-surface-subject\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An AST-backed surface tag has a subject that doesn't match its required syntax.\",\n                      \"markdownDescription\": \"An AST-backed surface tag has a subject that doesn't match its required syntax.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-surface-subject)\"\n                    },\n                    \"inheritance-cycle\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An annotation inheritance chain resolves back to an earlier annotation.\",\n                      \"markdownDescription\": \"An annotation inheritance chain resolves back to an earlier annotation.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#inheritance-cycle)\"\n                    },\n                    \"conflicting-annotation-definition\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An annotation name has conflicting definitions in its applicable scope.\",\n                      \"markdownDescription\": \"An annotation name has conflicting definitions in its applicable scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-annotation-definition)\"\n                    },\n                    \"unknown-block-tag\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A block tag isn't recognized by the built-in or configured tag vocabulary.\",\n                      \"markdownDescription\": \"A block tag isn't recognized by the built-in or configured tag vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-block-tag)\"\n                    },\n                    \"disabled-block-tag\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A recognized block tag is disabled by the effective configuration.\",\n                      \"markdownDescription\": \"A recognized block tag is disabled by the effective configuration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-block-tag)\"\n                    },\n                    \"unknown-remark-kind\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A @remarks kind isn't recognized by the built-in or configured vocabulary.\",\n                      \"markdownDescription\": \"A `@remarks` kind isn't recognized by the built-in or configured vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-remark-kind)\"\n                    },\n                    \"disabled-remark-kind\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A recognized @remarks kind is disabled by the effective configuration.\",\n                      \"markdownDescription\": \"A recognized `@remarks` kind is disabled by the effective configuration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disabled-remark-kind)\"\n                    },\n                    \"invalid-inline-tag\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An inline tag has invalid syntax or is missing a required argument.\",\n                      \"markdownDescription\": \"An inline tag has invalid syntax or is missing a required argument.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#invalid-inline-tag)\"\n                    },\n                    \"unknown-inline-tag\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An inline tag isn't recognized by the built-in or configured tag vocabulary.\",\n                      \"markdownDescription\": \"An inline tag isn't recognized by the built-in or configured tag vocabulary.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-inline-tag)\"\n                    },\n                    \"empty-prose\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A prose tag has no description.\",\n                      \"markdownDescription\": \"A prose tag has no description.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#empty-prose)\"\n                    },\n                    \"unattached-prose\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Text appears before the first block tag.\",\n                      \"markdownDescription\": \"Text appears before the first block tag.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unattached-prose)\"\n                    },\n                    \"surface-not-found\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A valid authored surface subject has no matching AST-derived surface.\",\n                      \"markdownDescription\": \"A valid authored surface subject has no matching AST-derived surface.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#surface-not-found)\"\n                    },\n                    \"ambiguous-surface\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A valid authored surface subject matches more than one AST-derived surface.\",\n                      \"markdownDescription\": \"A valid authored surface subject matches more than one AST-derived surface.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-surface)\"\n                    },\n                    \"undocumented-surface\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An AST-derived surface lacks a corresponding documentation tag.\",\n                      \"markdownDescription\": \"An AST-derived surface lacks a corresponding documentation tag.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#undocumented-surface)\"\n                    },\n                    \"conflicting-token-description\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Repeated @token tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\",\n                      \"markdownDescription\": \"Repeated `@token` tags provide different descriptions for the same consumed token; the first nonempty description remains effective.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#conflicting-token-description)\"\n                    },\n                    \"property-descriptor-conflict\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An authored @property descriptor conflicts with its CSS @property registration.\",\n                      \"markdownDescription\": \"An authored `@property` descriptor conflicts with its CSS `@property` registration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#property-descriptor-conflict)\"\n                    },\n                    \"reference-not-found\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A prose reference or relationship names a target that can't be resolved.\",\n                      \"markdownDescription\": \"A prose reference or relationship names a target that can't be resolved.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#reference-not-found)\"\n                    },\n                    \"ambiguous-reference\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"An unqualified prose reference or relationship matches multiple record targets.\",\n                      \"markdownDescription\": \"An unqualified prose reference or relationship matches multiple record targets.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#ambiguous-reference)\"\n                    },\n                    \"relationship-conflict\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Authored relationship tags specify conflicting targets.\",\n                      \"markdownDescription\": \"Authored relationship tags specify conflicting targets.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#relationship-conflict)\"\n                    },\n                    \"restriction-mismatch\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Parent-side and child-side membership declarations disagree about restriction.\",\n                      \"markdownDescription\": \"Parent-side and child-side membership declarations disagree about restriction.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restriction-mismatch)\"\n                    },\n                    \"modifier-guidance-mismatch\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Modifier guidance conflicts with the modifier's documented interaction or scope.\",\n                      \"markdownDescription\": \"Modifier guidance conflicts with the modifier's documented interaction or scope.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#modifier-guidance-mismatch)\"\n                    },\n                    \"public-ref-to-private-annotation\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A public reference targets an annotation marked private.\",\n                      \"markdownDescription\": \"A public reference targets an annotation marked private.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#public-ref-to-private-annotation)\"\n                    },\n                    \"unsafe-prose-link\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A prose link uses a URL scheme or form that isn't allowed.\",\n                      \"markdownDescription\": \"A prose link uses a URL scheme or form that isn't allowed.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unsafe-prose-link)\"\n                    },\n                    \"since-format\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A @since value doesn't match the configured version format.\",\n                      \"markdownDescription\": \"A `@since` value doesn't match the configured version format.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#since-format)\"\n                    },\n                    \"tag-order\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A tag, remark kind, or example label appears outside the configured order.\",\n                      \"markdownDescription\": \"A tag, remark kind, or example label appears outside the configured order.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#tag-order)\"\n                    },\n                    \"missing-membership-reciprocity\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A parent-side @member or child-side @memberOf claim lacks a reciprocal declaration.\",\n                      \"markdownDescription\": \"A parent-side `@member` or child-side `@memberOf` claim lacks a reciprocal declaration.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#missing-membership-reciprocity)\"\n                    },\n                    \"record-deprecation-requires-replacement\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A deprecated record doesn't identify a replacement.\",\n                      \"markdownDescription\": \"A deprecated record doesn't identify a replacement.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#record-deprecation-requires-replacement)\"\n                    },\n                    \"markdown-unclosed-fence\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A fenced Markdown code block in prose isn't closed.\",\n                      \"markdownDescription\": \"A fenced Markdown code block in prose isn't closed.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-unclosed-fence)\"\n                    },\n                    \"markdown-in-plain-prose\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Markdown syntax appears in prose configured to use plain-text rendering.\",\n                      \"markdownDescription\": \"Markdown syntax appears in prose configured to use plain-text rendering.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#markdown-in-plain-prose)\"\n                    },\n                    \"restricted-member-outside-structure\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A restricted member isn't included in its parent's @structure.\",\n                      \"markdownDescription\": \"A restricted member isn't included in its parent's `@structure`.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#restricted-member-outside-structure)\"\n                    },\n                    \"unknown-modifier\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Applied or referenced modifier isn't documented for the component.\",\n                      \"markdownDescription\": \"Applied or referenced modifier isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-modifier)\"\n                    },\n                    \"deprecated-modifier\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A consumer uses a deprecated modifier.\",\n                      \"markdownDescription\": \"A consumer uses a deprecated modifier.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#deprecated-modifier)\"\n                    },\n                    \"disallowed-element\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A component is applied to an HTML element outside its @element allow-list.\",\n                      \"markdownDescription\": \"A component is applied to an HTML element outside its `@element` allow-list.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#disallowed-element)\"\n                    },\n                    \"unknown-state\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Applied or referenced pseudo-class state isn't documented for the component.\",\n                      \"markdownDescription\": \"Applied or referenced pseudo-class state isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-state)\"\n                    },\n                    \"unknown-part\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"Applied or referenced part isn't documented for the component.\",\n                      \"markdownDescription\": \"Applied or referenced part isn't documented for the component.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-part)\"\n                    },\n                    \"unknown-custom-property\": {\n                      \"enum\": [\n                        \"off\",\n                        \"warn\",\n                        \"error\",\n                        null\n                      ],\n                      \"description\": \"A var() references a property in one of the project's propertyNamespaces that isn't documented.\",\n                      \"markdownDescription\": \"A `var()` references a property in one of the project's `propertyNamespaces` that isn't documented.\\n\\n[Rule reference](https://cssdoc.dev/1.0/reference/project/lint#unknown-custom-property)\"\n                    }\n                  }\n                }\n              ]\n            },\n            \"description\": \"Per-tag rule severity overrides for matching files.\"\n          },\n          \"ruleOptions\": {\n            \"$ref\": \"#/properties/ruleOptions\"\n          },\n          \"naming\": {\n            \"$ref\": \"#/properties/naming\"\n          }\n        }\n      }\n    },\n    \"ruleOptions\": {\n      \"description\": \"Policy options for rule behavior families; null clears inherited options.\",\n      \"anyOf\": [\n        {\n          \"type\": \"null\"\n        },\n        {\n          \"type\": \"object\",\n          \"additionalProperties\": false,\n          \"properties\": {\n            \"values\": {\n              \"anyOf\": [\n                {\n                  \"type\": \"null\"\n                },\n                {\n                  \"type\": \"object\",\n                  \"additionalProperties\": false,\n                  \"properties\": {\n                    \"allowInherit\": {\n                      \"type\": [\n                        \"boolean\",\n                        \"null\"\n                      ],\n                      \"description\": \"Allow `inherit` in sealed/frozen value checks; null resets it.\"\n                    }\n                  }\n                }\n              ]\n            },\n            \"sealed\": {\n              \"anyOf\": [\n                {\n                  \"type\": \"null\"\n                },\n                {\n                  \"type\": \"object\",\n                  \"additionalProperties\": false,\n                  \"properties\": {\n                    \"mode\": {\n                      \"enum\": [\n                        \"strict\",\n                        \"compat\",\n                        null\n                      ],\n                      \"description\": \"strict flags full reset-keyword set; null resets to strict.\"\n                    }\n                  }\n                }\n              ]\n            },\n            \"tagOrder\": {\n              \"type\": [\n                \"array\",\n                \"null\"\n              ],\n              \"description\": \"Ordered entries: \\\"remarks\\\", \\\"remarks.<kind>\\\", \\\"example\\\", or \\\"example.<label>\\\"; an empty array selects no entries.\",\n              \"items\": {\n                \"type\": \"string\",\n                \"pattern\": \"^(?:remarks(?:\\\\.[a-z][a-z0-9]*(?:-[a-z0-9]+)*)?|example(?:\\\\.[a-z0-9]+(?:-[a-z0-9]+)*)?)$\"\n              }\n            },\n            \"propertyNameForm\": {\n              \"enum\": [\n                \"either\",\n                \"prefixed\",\n                \"bare\",\n                null\n              ],\n              \"description\": \"Accepted custom-property subject spelling; null resets to either.\"\n            },\n            \"propertyNamespaces\": {\n              \"type\": [\n                \"array\",\n                \"null\"\n              ],\n              \"description\": \"The project's custom-property namespaces. Documented subjects must use one, and unknown-custom-property checks var() names in them. null resets to none.\",\n              \"uniqueItems\": true,\n              \"items\": {\n                \"type\": \"string\",\n                \"pattern\": \"^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$\"\n              }\n            },\n            \"structureIgnore\": {\n              \"type\": [\n                \"array\",\n                \"null\"\n              ],\n              \"description\": \"External class names or simple globs exempt from structure-unknown-selector; replaces inherited lists, and null resets the default.\",\n              \"items\": {\n                \"type\": \"string\"\n              }\n            },\n            \"sinceFormat\": {\n              \"anyOf\": [\n                {\n                  \"enum\": [\n                    \"any\",\n                    \"semver\",\n                    null\n                  ]\n                },\n                {\n                  \"type\": \"object\",\n                  \"additionalProperties\": false,\n                  \"required\": [\n                    \"pattern\"\n                  ],\n                  \"properties\": {\n                    \"pattern\": {\n                      \"type\": \"string\"\n                    }\n                  }\n                }\n              ],\n              \"description\": \"Accepted version format for `@since`; defaults to \\\"any\\\".\"\n            }\n          }\n        }\n      ]\n    },\n    \"naming\": {\n      \"description\": \"Enforce naming conventions; null clears inherited settings, and null fields reset to defaults.\",\n      \"anyOf\": [\n        {\n          \"type\": \"null\"\n        },\n        {\n          \"type\": \"object\",\n          \"additionalProperties\": false,\n          \"properties\": {\n            \"component\": {\n              \"type\": [\n                \"string\",\n                \"null\"\n              ]\n            },\n            \"part\": {\n              \"type\": [\n                \"string\",\n                \"null\"\n              ]\n            }\n          }\n        }\n      ]\n    },\n    \"globalPrecedence\": {\n      \"description\": \"Precedence model when multiple records define the same modifier, with at least one marked @global: \\\"base\\\" (explicit modifiers override global; default) or \\\"global\\\" (global overrides explicit).\",\n      \"enum\": [\n        \"base\",\n        \"global\",\n        null\n      ]\n    },\n    \"render\": {\n      \"description\": \"Presentation options for CSS API pages and editor hovers; null clears inherited settings.\",\n      \"type\": [\n        \"object\",\n        \"null\"\n      ],\n      \"additionalProperties\": false,\n      \"properties\": {\n        \"destinations\": {\n          \"description\": \"Extensionless output slugs keyed by record reference; null resets inherited mappings or one entry.\",\n          \"anyOf\": [\n            {\n              \"type\": \"null\"\n            },\n            {\n              \"type\": \"object\",\n              \"additionalProperties\": {\n                \"type\": [\n                  \"string\",\n                  \"null\"\n                ]\n              }\n            }\n          ]\n        },\n        \"includeInternal\": {\n          \"description\": \"Include records marked {@private} in generated API pages.\",\n          \"type\": [\n            \"boolean\",\n            \"null\"\n          ],\n          \"default\": false\n        },\n        \"exampleFilters\": {\n          \"anyOf\": [\n            {\n              \"type\": \"null\"\n            },\n            {\n              \"type\": \"object\",\n              \"additionalProperties\": false,\n              \"properties\": {\n                \"markdown\": {\n                  \"description\": \"\\\"all\\\" disables label filtering; null resets to the surface default.\",\n                  \"oneOf\": [\n                    {\n                      \"const\": \"all\"\n                    },\n                    {\n                      \"type\": \"null\"\n                    },\n                    {\n                      \"type\": \"object\",\n                      \"additionalProperties\": false,\n                      \"required\": [\n                        \"labels\"\n                      ],\n                      \"properties\": {\n                        \"labels\": {\n                          \"type\": \"array\",\n                          \"uniqueItems\": true,\n                          \"items\": {\n                            \"type\": \"string\",\n                            \"pattern\": \"^[a-z0-9]+(?:-[a-z0-9]+)*$\"\n                          }\n                        },\n                        \"includeUnlabeled\": {\n                          \"type\": \"boolean\",\n                          \"default\": true\n                        }\n                      }\n                    }\n                  ]\n                },\n                \"html\": {\n                  \"description\": \"\\\"all\\\" disables label filtering; null resets to the surface default.\",\n                  \"oneOf\": [\n                    {\n                      \"const\": \"all\"\n                    },\n                    {\n                      \"type\": \"null\"\n                    },\n                    {\n                      \"type\": \"object\",\n                      \"additionalProperties\": false,\n                      \"required\": [\n                        \"labels\"\n                      ],\n                      \"properties\": {\n                        \"labels\": {\n                          \"type\": \"array\",\n                          \"uniqueItems\": true,\n                          \"items\": {\n                            \"type\": \"string\",\n                            \"pattern\": \"^[a-z0-9]+(?:-[a-z0-9]+)*$\"\n                          }\n                        },\n                        \"includeUnlabeled\": {\n                          \"type\": \"boolean\",\n                          \"default\": true\n                        }\n                      }\n                    }\n                  ]\n                },\n                \"hover\": {\n                  \"description\": \"\\\"all\\\" disables label filtering; null resets to the surface default.\",\n                  \"oneOf\": [\n                    {\n                      \"const\": \"all\"\n                    },\n                    {\n                      \"type\": \"null\"\n                    },\n                    {\n                      \"type\": \"object\",\n                      \"additionalProperties\": false,\n                      \"required\": [\n                        \"labels\"\n                      ],\n                      \"properties\": {\n                        \"labels\": {\n                          \"type\": \"array\",\n                          \"uniqueItems\": true,\n                          \"items\": {\n                            \"type\": \"string\",\n                            \"pattern\": \"^[a-z0-9]+(?:-[a-z0-9]+)*$\"\n                          }\n                        },\n                        \"includeUnlabeled\": {\n                          \"type\": \"boolean\",\n                          \"default\": true\n                        }\n                      }\n                    }\n                  ]\n                }\n              }\n            }\n          ]\n        },\n        \"sectionOrder\": {\n          \"description\": \"Order (and inclusion) of the reorderable ## sections on a record page; omitted keys are dropped.\",\n          \"type\": [\n            \"array\",\n            \"null\"\n          ],\n          \"items\": {\n            \"anyOf\": [\n              {\n                \"enum\": [\n                  \"examples\",\n                  \"annotations\",\n                  \"modifiers\",\n                  \"parts\",\n                  \"shadowParts\",\n                  \"pseudoElements\",\n                  \"states\",\n                  \"slots\",\n                  \"structure\",\n                  \"subcomponents\",\n                  \"cssProperties\",\n                  \"functions\",\n                  \"animations\",\n                  \"layers\",\n                  \"conditions\",\n                  \"scopes\",\n                  \"tokensConsumed\",\n                  \"remarks\",\n                  \"remarks:usage\",\n                  \"remarks:compat\",\n                  \"remarks:a11y\",\n                  \"remarks:see\",\n                  \"remarks:todo\",\n                  \"remarks:deprecation\",\n                  \"remarks:alias\",\n                  \"related\"\n                ]\n              },\n              {\n                \"type\": \"string\",\n                \"pattern\": \"^remarks:[a-z][a-z0-9]*(?:-[a-z0-9]+)*$\"\n              }\n            ]\n          }\n        },\n        \"headingPrefix\": {\n          \"description\": \"Prefix for each record page title, e.g. \\\"CSS:\\\".\",\n          \"type\": [\n            \"string\",\n            \"null\"\n          ]\n        },\n        \"baseHref\": {\n          \"description\": \"Base href for @related cross-links and the sidebar/index links.\",\n          \"type\": [\n            \"string\",\n            \"null\"\n          ]\n        },\n        \"structureView\": {\n          \"description\": \"Which Structure representation(s) to emit: \\\"text\\\" tree, \\\"diagram\\\" flowchart, or \\\"both\\\" (default).\",\n          \"enum\": [\n            \"text\",\n            \"diagram\",\n            \"both\",\n            null\n          ]\n        },\n        \"structureVariantView\": {\n          \"description\": \"How alternative DOM shapes (from top-level @variant blocks in @structure) render: \\\"diagram\\\" (default) emits one combined flowchart with a labelled subgraph per variant; \\\"sections\\\" emits a \\\"### Variant: <name>\\\" subsection per variant.\",\n          \"enum\": [\n            \"diagram\",\n            \"sections\",\n            null\n          ]\n        },\n        \"groups\": {\n          \"description\": \"Explicit sidebar/index group order. Listed group labels come first, in this order; unlisted groups follow the default order (record kinds, then custom @group groups).\",\n          \"type\": [\n            \"array\",\n            \"null\"\n          ],\n          \"items\": {\n            \"type\": \"string\"\n          }\n        }\n      }\n    }\n  }\n}\n"),
					presets: e.presets ?? T(V6)
				}, null, 8, ["schema-json", "presets"]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/runtime/PlaygroundInputsNext.vue
var G6;
function K6() {
	return (K6 = t((() => {
		W6(), G6 = U6;
	})))();
}
// docs/.vitepress/theme/playground/runtime/WorkspacePlayground.vue?vue&type=script&setup=true&lang.ts
var q6;
function J6() {
	return (J6 = t((() => {
		S6(), K6(), q6 = /*@__PURE__*/ x({
			__name: "WorkspacePlayground",
			props: {
				schema: {},
				presets: {}
			},
			setup(e) {
				return (t, n) => (S(), ge(G6, {
					playground: x6,
					schema: e.schema,
					presets: e.presets
				}, null, 8, ["schema", "presets"]));
			}
		});
	})))();
}
// docs/.vitepress/theme/playground/runtime/WorkspacePlayground.vue
var Y6;
function X6() {
	return (X6 = t((() => {
		J6(), Y6 = q6;
	})))();
}
export { yg as a, ac as c, wt as d, rg as i, bt as l, X6 as n, bg as o, J6 as r, Gg as s, Y6 as t, yt as u };
