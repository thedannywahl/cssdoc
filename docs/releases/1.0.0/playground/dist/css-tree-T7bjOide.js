import { n as e, r as t } from "./rolldown-runtime-FLdVVtjm.js";
import { t as n } from "./source-map-js-ZEI1cYBM.js";
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/List.js
var r, i;
function a() {
	return (a = e((() => {
		r = null, i = class e {
			static createItem(e) {
				return {
					prev: null,
					next: null,
					data: e
				};
			}
			constructor() {
				this.head = null, this.tail = null, this.cursor = null;
			}
			createItem(t) {
				return e.createItem(t);
			}
			allocateCursor(e, t) {
				let n;
				return r === null ? n = {
					prev: e,
					next: t,
					cursor: this.cursor
				} : (n = r, r = r.cursor, n.prev = e, n.next = t, n.cursor = this.cursor), this.cursor = n, n;
			}
			releaseCursor() {
				let { cursor: e } = this;
				this.cursor = e.cursor, e.prev = null, e.next = null, e.cursor = r, r = e;
			}
			updateCursors(e, t, n, r) {
				let { cursor: i } = this;
				for (; i !== null;) i.prev === e && (i.prev = t), i.next === n && (i.next = r), i = i.cursor;
			}
			*[Symbol.iterator]() {
				for (let e = this.head; e !== null; e = e.next) yield e.data;
			}
			get size() {
				let e = 0;
				for (let t = this.head; t !== null; t = t.next) e++;
				return e;
			}
			get isEmpty() {
				return this.head === null;
			}
			get first() {
				return this.head && this.head.data;
			}
			get last() {
				return this.tail && this.tail.data;
			}
			fromArray(t) {
				let n = null;
				this.head = null;
				for (let r of t) {
					let t = e.createItem(r);
					n === null ? this.head = t : n.next = t, t.prev = n, n = t;
				}
				return this.tail = n, this;
			}
			toArray() {
				return [...this];
			}
			toJSON() {
				return [...this];
			}
			forEach(e, t = this) {
				let n = this.allocateCursor(null, this.head);
				for (; n.next !== null;) {
					let r = n.next;
					n.next = r.next, e.call(t, r.data, r, this);
				}
				this.releaseCursor();
			}
			forEachRight(e, t = this) {
				let n = this.allocateCursor(this.tail, null);
				for (; n.prev !== null;) {
					let r = n.prev;
					n.prev = r.prev, e.call(t, r.data, r, this);
				}
				this.releaseCursor();
			}
			reduce(e, t, n = this) {
				let r = this.allocateCursor(null, this.head), i = t, a;
				for (; r.next !== null;) a = r.next, r.next = a.next, i = e.call(n, i, a.data, a, this);
				return this.releaseCursor(), i;
			}
			reduceRight(e, t, n = this) {
				let r = this.allocateCursor(this.tail, null), i = t, a;
				for (; r.prev !== null;) a = r.prev, r.prev = a.prev, i = e.call(n, i, a.data, a, this);
				return this.releaseCursor(), i;
			}
			some(e, t = this) {
				for (let n = this.head; n !== null; n = n.next) if (e.call(t, n.data, n, this)) return !0;
				return !1;
			}
			map(t, n = this) {
				let r = new e();
				for (let e = this.head; e !== null; e = e.next) r.appendData(t.call(n, e.data, e, this));
				return r;
			}
			filter(t, n = this) {
				let r = new e();
				for (let e = this.head; e !== null; e = e.next) t.call(n, e.data, e, this) && r.appendData(e.data);
				return r;
			}
			nextUntil(e, t, n = this) {
				if (e === null) return;
				let r = this.allocateCursor(null, e);
				for (; r.next !== null;) {
					let e = r.next;
					if (r.next = e.next, t.call(n, e.data, e, this)) break;
				}
				this.releaseCursor();
			}
			prevUntil(e, t, n = this) {
				if (e === null) return;
				let r = this.allocateCursor(e, null);
				for (; r.prev !== null;) {
					let e = r.prev;
					if (r.prev = e.prev, t.call(n, e.data, e, this)) break;
				}
				this.releaseCursor();
			}
			clear() {
				this.head = null, this.tail = null;
			}
			copy() {
				let t = new e();
				for (let e of this) t.appendData(e);
				return t;
			}
			prepend(e) {
				return this.updateCursors(null, e, this.head, e), this.head === null ? this.tail = e : (this.head.prev = e, e.next = this.head), this.head = e, this;
			}
			prependData(t) {
				return this.prepend(e.createItem(t));
			}
			append(e) {
				return this.insert(e);
			}
			appendData(t) {
				return this.insert(e.createItem(t));
			}
			insert(e, t = null) {
				if (t !== null) {
					if (this.updateCursors(t.prev, e, t, e), t.prev === null) {
						if (this.head !== t) throw Error("before doesn't belong to list");
						this.head = e, t.prev = e, e.next = t, this.updateCursors(null, e);
					} else t.prev.next = e, e.prev = t.prev, t.prev = e, e.next = t;
				} else this.updateCursors(this.tail, e, null, e), this.tail === null ? this.head = e : (this.tail.next = e, e.prev = this.tail), this.tail = e;
				return this;
			}
			insertData(t, n) {
				return this.insert(e.createItem(t), n);
			}
			remove(e) {
				if (this.updateCursors(e, e.prev, e, e.next), e.prev !== null) e.prev.next = e.next;
				else {
					if (this.head !== e) throw Error("item doesn't belong to list");
					this.head = e.next;
				}
				if (e.next !== null) e.next.prev = e.prev;
				else {
					if (this.tail !== e) throw Error("item doesn't belong to list");
					this.tail = e.prev;
				}
				return e.prev = null, e.next = null, e;
			}
			push(t) {
				this.insert(e.createItem(t));
			}
			pop() {
				return this.tail === null ? null : this.remove(this.tail);
			}
			unshift(t) {
				this.prepend(e.createItem(t));
			}
			shift() {
				return this.head === null ? null : this.remove(this.head);
			}
			prependList(e) {
				return this.insertList(e, this.head);
			}
			appendList(e) {
				return this.insertList(e);
			}
			insertList(e, t) {
				return e.head === null || (t == null ? (this.updateCursors(this.tail, e.tail, null, e.head), this.tail === null ? this.head = e.head : (this.tail.next = e.head, e.head.prev = this.tail), this.tail = e.tail) : (this.updateCursors(t.prev, e.tail, t, e.head), t.prev === null ? this.head = e.head : (t.prev.next = e.head, e.head.prev = t.prev), t.prev = e.tail, e.tail.next = t), e.head = null, e.tail = null), this;
			}
			replace(e, t) {
				"head" in t ? this.insertList(t, e) : this.insert(t, e), this.remove(e);
			}
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/create-custom-error.js
function o(e, t) {
	let n = Object.create(SyntaxError.prototype), r = /* @__PURE__ */ Error();
	return Object.assign(n, {
		name: e,
		message: t,
		get stack() {
			return (r.stack || "").replace(/^(.+\n){1,3}/, `${e}: ${t}\n`);
		}
	});
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/parser/SyntaxError.js
function s({ source: e, line: t, column: n, baseLine: r, baseColumn: i }, a) {
	function o(e, t) {
		return s.slice(e, t).map((t, n) => String(e + n + 1).padStart(p) + " |" + t).join("\n");
	}
	let s = ("\n".repeat(Math.max(r - 1, 0)) + " ".repeat(Math.max(i - 1, 0)) + e).split(/\r\n?|\n|\f/), c = Math.max(1, t - a) - 1, f = Math.min(t + a, s.length + 1), p = Math.max(4, String(f).length) + 1, m = 0;
	n += 3 * (s[t - 1].substr(0, n - 1).match(/\t/g) || []).length, n > l && (m = n - u + 3, n = 58);
	for (let e = c; e <= f; e++) e >= 0 && e < s.length && (s[e] = s[e].replace(/\t/g, d), s[e] = (m > 0 && s[e].length > m ? "…" : "") + s[e].substr(m, 98) + (s[e].length > m + l - 1 ? "…" : ""));
	return [
		o(c, t),
		Array(n + p + 2).join("-") + "^",
		o(t, f)
	].filter(Boolean).join("\n").replace(/^(\s+\d+\s+\|\n)+/, "").replace(/\n(\s+\d+\s+\|)+$/, "");
}
function c(e, t, n, r, i, a = 1, c = 1) {
	return Object.assign(o("SyntaxError", e), {
		source: t,
		offset: n,
		line: r,
		column: i,
		sourceFragment(e) {
			return s({
				source: t,
				line: r,
				column: i,
				baseLine: a,
				baseColumn: c
			}, isNaN(e) ? 0 : e);
		},
		get formattedMessage() {
			return `Parse error: ${e}\n` + s({
				source: t,
				line: r,
				column: i,
				baseLine: a,
				baseColumn: c
			}, 2);
		}
	});
}
var l, u, d;
function f() {
	return (f = e((() => {
		l = 100, u = 60, d = "    ";
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/char-code-definitions.js
function p(e) {
	return e >= 48 && e <= 57;
}
function m(e) {
	return p(e) || e >= 65 && e <= 70 || e >= 97 && e <= 102;
}
function h(e) {
	return e >= 65 && e <= 90;
}
function g(e) {
	return e >= 97 && e <= 122;
}
function _(e) {
	return h(e) || g(e);
}
function v(e) {
	return e >= 128;
}
function y(e) {
	return _(e) || v(e) || e === 95;
}
function b(e) {
	return y(e) || p(e) || e === 45;
}
function ee(e) {
	return e >= 0 && e <= 8 || e === 11 || e >= 14 && e <= 31 || e === 127;
}
function te(e) {
	return e === 10 || e === 13 || e === 12;
}
function x(e) {
	return te(e) || e === 32 || e === 9;
}
function S(e, t) {
	return !(e !== 92 || te(t) || t === oe);
}
function ne(e, t, n) {
	return e === 45 ? y(t) || t === 45 || S(t, n) : y(e) ? !0 : e === 92 && S(e, t);
}
function re(e, t, n) {
	return e === 43 || e === 45 ? p(t) ? 2 : t === 46 && p(n) ? 3 : 0 : e === 46 ? p(t) ? 2 : 0 : +!!p(e);
}
function ie(e) {
	return +(e === 65279 || e === 65534);
}
function ae(e) {
	return e < 128 ? se[e] : 132;
}
var oe, se;
function ce() {
	return (ce = e((() => {
		oe = 0, se = Array(128);
		for (let e = 0; e < se.length; e++) se[e] = x(e) && 130 || p(e) && 131 || y(e) && 132 || ee(e) && 133 || e || 128;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/utils.js
function C(e, t) {
	return t < e.length ? e.charCodeAt(t) : 0;
}
function le(e, t, n) {
	return n === 13 && C(e, t + 1) === 10 ? 2 : 1;
}
function ue(e, t, n) {
	let r = e.charCodeAt(t);
	return h(r) && (r |= 32), r === n;
}
function de(e, t, n, r) {
	if (n - t !== r.length || t < 0 || n > e.length) return !1;
	for (let i = t; i < n; i++) {
		let n = r.charCodeAt(i - t), a = e.charCodeAt(i);
		if (h(a) && (a |= 32), a !== n) return !1;
	}
	return !0;
}
function fe(e, t) {
	for (; t >= 0 && x(e.charCodeAt(t)); t--);
	return t + 1;
}
function pe(e, t) {
	for (; t < e.length && x(e.charCodeAt(t)); t++);
	return t;
}
function me(e, t) {
	for (; t < e.length && p(e.charCodeAt(t)); t++);
	return t;
}
function w(e, t) {
	if (t += 2, m(C(e, t - 1))) {
		for (let n = Math.min(e.length, t + 5); t < n && m(C(e, t)); t++);
		let n = C(e, t);
		x(n) && (t += le(e, t, n));
	}
	return t;
}
function he(e, t) {
	for (; t < e.length; t++) {
		let n = e.charCodeAt(t);
		if (!b(n)) {
			if (S(n, C(e, t + 1))) t = w(e, t) - 1;
			else break;
		}
	}
	return t;
}
function ge(e, t) {
	let n = e.charCodeAt(t);
	if ((n === 43 || n === 45) && (n = e.charCodeAt(t += 1)), p(n) && (t = me(e, t + 1), n = e.charCodeAt(t)), n === 46 && p(e.charCodeAt(t + 1)) && (t += 2, t = me(e, t)), ue(e, t, 101)) {
		let r = 0;
		n = e.charCodeAt(t + 1), (n === 45 || n === 43) && (r = 1, n = e.charCodeAt(t + 2)), p(n) && (t = me(e, t + 1 + r + 1));
	}
	return t;
}
function _e(e, t) {
	for (; t < e.length; t++) {
		let n = e.charCodeAt(t);
		if (n === 41) {
			t++;
			break;
		}
		S(n, C(e, t + 1)) && (t = w(e, t));
	}
	return t;
}
function ve(e) {
	if (e.length === 1 && !m(e.charCodeAt(0))) return e[0];
	let t = parseInt(e, 16);
	return (t === 0 || t >= 55296 && t <= 57343 || t > 1114111) && (t = 65533), String.fromCodePoint(t);
}
function ye() {
	return (ye = e((() => {
		ce();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/names.js
var be;
function xe() {
	return (xe = e((() => {
		be = /* @__PURE__ */ "EOF-token.ident-token.function-token.at-keyword-token.hash-token.string-token.bad-string-token.url-token.bad-url-token.delim-token.number-token.percentage-token.dimension-token.whitespace-token.CDO-token.CDC-token.colon-token.semicolon-token.comma-token.[-token.]-token.(-token.)-token.{-token.}-token.comment-token".split(".");
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/adopt-buffer.js
function Se(e = null, t) {
	return e === null || e.length < t ? new Uint32Array(Math.max(t + 1024, Ce)) : e;
}
var Ce;
function we() {
	return (we = e((() => {
		Ce = 16384;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/OffsetToLocation.js
function Te(e) {
	let t = e.source, n = t.length, r = t.length > 0 ? ie(t.charCodeAt(0)) : 0, i = Se(e.lines, n), a = Se(e.columns, n), o = e.startLine, s = e.startColumn;
	for (let e = r; e < n; e++) {
		let r = t.charCodeAt(e);
		i[e] = o, a[e] = s++, (r === Ee || r === Oe || r === De) && (r === Oe && e + 1 < n && t.charCodeAt(e + 1) === Ee && (e++, i[e] = o, a[e] = s), o++, s = 1);
	}
	i[n] = o, a[n] = s, e.lines = i, e.columns = a, e.computed = !0;
}
var Ee, De, Oe, ke;
function Ae() {
	return (Ae = e((() => {
		we(), ce(), Ee = 10, De = 12, Oe = 13, ke = class {
			constructor(e, t, n, r) {
				this.setSource(e, t, n, r), this.lines = null, this.columns = null;
			}
			setSource(e = "", t = 0, n = 1, r = 1) {
				this.source = e, this.startOffset = t, this.startLine = n, this.startColumn = r, this.computed = !1;
			}
			getLocation(e, t) {
				return this.computed || Te(this), {
					source: t,
					offset: this.startOffset + e,
					line: this.lines[e],
					column: this.columns[e]
				};
			}
			getLocationRange(e, t, n) {
				return this.computed || Te(this), {
					source: n,
					start: {
						offset: this.startOffset + e,
						line: this.lines[e],
						column: this.columns[e]
					},
					end: {
						offset: this.startOffset + t,
						line: this.lines[t],
						column: this.columns[t]
					}
				};
			}
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/TokenStream.js
function je(e, t, n) {
	return e < t ? t : e > n ? n : e;
}
var T, E, Me, Ne, D, O, Pe;
function Fe() {
	return (Fe = e((() => {
		we(), ye(), xe(), T = 0xffffff, E = 24, Me = 1, Ne = 2, D = /* @__PURE__ */ new Uint8Array(32), D[2] = 22, D[21] = 22, D[19] = 20, D[23] = 24, O = /* @__PURE__ */ new Uint8Array(32), O[2] = Me, O[21] = Me, O[19] = Me, O[23] = Me, O[22] = Ne, O[20] = Ne, O[24] = Ne, Pe = class {
			constructor(e, t) {
				this.setSource(e, t);
			}
			reset() {
				this.eof = !1, this.tokenIndex = -1, this.tokenType = 0, this.tokenStart = this.firstCharOffset, this.tokenEnd = this.firstCharOffset;
			}
			setSource(e = "", t = () => {}) {
				e = String(e || "");
				let n = e.length, r = Se(this.offsetAndType, e.length + 1), i = Se(this.balance, e.length + 1), a = 0, o = -1, s = 0, c = e.length;
				this.offsetAndType = null, this.balance = null, i.fill(0), t(e, (e, t, n) => {
					let l = a++;
					if (r[l] = e << E | n, o === -1 && (o = t), i[l] = c, e === s) {
						let e = i[c];
						i[c] = l, c = e, s = D[r[e] >> E];
					} else this.isBlockOpenerTokenType(e) && (c = l, s = D[e]);
				}), r[a] = 0 << E | n, i[a] = a;
				for (let e = 0; e < a; e++) {
					let t = i[e];
					if (t <= e) {
						let n = i[t];
						n !== e && (i[e] = n);
					} else t > a && (i[e] = a);
				}
				this.source = e, this.firstCharOffset = o === -1 ? 0 : o, this.tokenCount = a, this.offsetAndType = r, this.balance = i, this.reset(), this.next();
			}
			lookupType(e) {
				return e += this.tokenIndex, e < this.tokenCount ? this.offsetAndType[e] >> E : 0;
			}
			lookupTypeNonSC(e) {
				for (let t = this.tokenIndex; t < this.tokenCount; t++) {
					let n = this.offsetAndType[t] >> E;
					if (n !== 13 && n !== 25 && e-- === 0) return n;
				}
				return 0;
			}
			lookupOffset(e) {
				return e += this.tokenIndex, e < this.tokenCount ? this.offsetAndType[e - 1] & T : this.source.length;
			}
			lookupOffsetNonSC(e) {
				for (let t = this.tokenIndex; t < this.tokenCount; t++) {
					let n = this.offsetAndType[t] >> E;
					if (n !== 13 && n !== 25 && e-- === 0) return t - this.tokenIndex;
				}
				return 0;
			}
			lookupValue(e, t) {
				return e += this.tokenIndex, e < this.tokenCount && de(this.source, this.offsetAndType[e - 1] & T, this.offsetAndType[e] & T, t);
			}
			getTokenStart(e) {
				return e === this.tokenIndex ? this.tokenStart : e > 0 ? e < this.tokenCount ? this.offsetAndType[e - 1] & T : this.offsetAndType[this.tokenCount] & T : this.firstCharOffset;
			}
			getTokenEnd(e) {
				return e === this.tokenIndex ? this.tokenEnd : this.offsetAndType[je(e, 0, this.tokenCount)] & T;
			}
			getTokenType(e) {
				return e === this.tokenIndex ? this.tokenType : this.offsetAndType[je(e, 0, this.tokenCount)] >> E;
			}
			substrToCursor(e) {
				return this.source.substring(e, this.tokenStart);
			}
			isBlockOpenerTokenType(e) {
				return O[e] === Me;
			}
			isBlockCloserTokenType(e) {
				return O[e] === Ne;
			}
			getBlockTokenPairIndex(e) {
				let t = this.getTokenType(e);
				if (O[t] === 1) {
					let n = this.balance[e], r = this.getTokenType(n);
					return D[t] === r ? n : -1;
				}
				if (O[t] === 2) {
					let n = this.balance[e], r = this.getTokenType(n);
					return D[r] === t ? n : -1;
				}
				return -1;
			}
			isBalanceEdge(e) {
				return this.balance[this.tokenIndex] < e;
			}
			isDelim(e, t) {
				return t ? this.lookupType(t) === 9 && this.source.charCodeAt(this.lookupOffset(t)) === e : this.tokenType === 9 && this.source.charCodeAt(this.tokenStart) === e;
			}
			skip(e) {
				let t = this.tokenIndex + e;
				t < this.tokenCount ? (this.tokenIndex = t, this.tokenStart = this.offsetAndType[t - 1] & T, t = this.offsetAndType[t], this.tokenType = t >> E, this.tokenEnd = t & T) : (this.tokenIndex = this.tokenCount, this.next());
			}
			next() {
				let e = this.tokenIndex + 1;
				e < this.tokenCount ? (this.tokenIndex = e, this.tokenStart = this.tokenEnd, e = this.offsetAndType[e], this.tokenType = e >> E, this.tokenEnd = e & T) : (this.eof = !0, this.tokenIndex = this.tokenCount, this.tokenType = 0, this.tokenStart = this.tokenEnd = this.source.length);
			}
			skipSC() {
				for (; this.tokenType === 13 || this.tokenType === 25;) this.next();
			}
			skipUntilBalanced(e, t) {
				let n = e, r = 0, i = 0;
				e: for (; n < this.tokenCount && (r = this.balance[n], !(r < e)); n++) switch (i = n > 0 ? this.offsetAndType[n - 1] & T : this.firstCharOffset, t(this.source.charCodeAt(i))) {
					case 1: break e;
					case 2:
						n++;
						break e;
					default: this.isBlockOpenerTokenType(this.offsetAndType[n] >> E) && (n = r);
				}
				this.skip(n - this.tokenIndex);
			}
			forEachToken(e) {
				for (let t = 0, n = this.firstCharOffset; t < this.tokenCount; t++) {
					let r = n, i = this.offsetAndType[t], a = i & T, o = i >> E;
					n = a, e(o, r, a, t);
				}
			}
			dump() {
				let e = Array(this.tokenCount);
				return this.forEachToken((t, n, r, i) => {
					e[i] = {
						idx: i,
						type: be[t],
						chunk: this.source.substring(n, r),
						balance: this.balance[i]
					};
				}), e;
			}
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/index.js
function Ie(e, t) {
	function n(t) {
		return t < s ? e.charCodeAt(t) : 0;
	}
	function r() {
		l = ge(e, l), ne(n(l), n(l + 1), n(l + 2)) ? (u = 12, l = he(e, l)) : n(l) === 37 ? (u = 11, l++) : u = 10;
	}
	function i() {
		let t = l;
		if (l = he(e, l), de(e, t, l, "url") && n(l) === 40) {
			if (l = pe(e, l + 1), n(l) === 34 || n(l) === 39) {
				u = 2, l = t + 4;
				return;
			}
			o();
		} else n(l) === 40 ? (u = 2, l++) : u = 1;
	}
	function a(t) {
		for (t ||= n(l++), u = 5; l < e.length; l++) {
			let r = e.charCodeAt(l);
			switch (ae(r)) {
				case t:
					l++;
					return;
				case 130:
					if (te(r)) {
						l += le(e, l, r), u = 6;
						return;
					}
					break;
				case 92:
					if (l === e.length - 1) break;
					let i = n(l + 1);
					te(i) ? l += le(e, l + 1, i) : S(r, i) && (l = w(e, l) - 1);
			}
		}
	}
	function o() {
		for (u = 7, l = pe(e, l); l < e.length; l++) {
			let t = e.charCodeAt(l);
			switch (ae(t)) {
				case 41:
					l++;
					return;
				case 130:
					if (l = pe(e, l), n(l) === 41 || l >= e.length) {
						l < e.length && l++;
						return;
					}
					l = _e(e, l), u = 8;
					return;
				case 34:
				case 39:
				case 40:
				case 133:
					l = _e(e, l), u = 8;
					return;
				case 92:
					if (S(t, n(l + 1))) {
						l = w(e, l) - 1;
						break;
					}
					l = _e(e, l), u = 8;
					return;
			}
		}
	}
	e = String(e || "");
	let s = e.length, c = ie(n(0)), l = c, u;
	for (; l < s;) {
		let o = e.charCodeAt(l);
		switch (ae(o)) {
			case 130:
				u = 13, l = pe(e, l + 1);
				break;
			case 34:
				a();
				break;
			case 35:
				b(n(l + 1)) || S(n(l + 1), n(l + 2)) ? (u = 4, l = he(e, l + 1)) : (u = 9, l++);
				break;
			case 39:
				a();
				break;
			case 40:
				u = 21, l++;
				break;
			case 41:
				u = 22, l++;
				break;
			case 43:
				re(o, n(l + 1), n(l + 2)) ? r() : (u = 9, l++);
				break;
			case 44:
				u = 18, l++;
				break;
			case 45:
				re(o, n(l + 1), n(l + 2)) ? r() : n(l + 1) === 45 && n(l + 2) === 62 ? (u = 15, l += 3) : ne(o, n(l + 1), n(l + 2)) ? i() : (u = 9, l++);
				break;
			case 46:
				re(o, n(l + 1), n(l + 2)) ? r() : (u = 9, l++);
				break;
			case 47:
				n(l + 1) === 42 ? (u = 25, l = e.indexOf("*/", l + 2), l = l === -1 ? e.length : l + 2) : (u = 9, l++);
				break;
			case 58:
				u = 16, l++;
				break;
			case 59:
				u = 17, l++;
				break;
			case 60:
				n(l + 1) === 33 && n(l + 2) === 45 && n(l + 3) === 45 ? (u = 14, l += 4) : (u = 9, l++);
				break;
			case 64:
				ne(n(l + 1), n(l + 2), n(l + 3)) ? (u = 3, l = he(e, l + 1)) : (u = 9, l++);
				break;
			case 91:
				u = 19, l++;
				break;
			case 92:
				S(o, n(l + 1)) ? i() : (u = 9, l++);
				break;
			case 93:
				u = 20, l++;
				break;
			case 123:
				u = 23, l++;
				break;
			case 125:
				u = 24, l++;
				break;
			case 131:
				r();
				break;
			case 132:
				i();
				break;
			default: u = 9, l++;
		}
		t(u, c, c = l);
	}
}
function k() {
	return (k = e((() => {
		ce(), ye(), xe(), Ae(), Fe();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/parser/sequence.js
function Le(e) {
	let t = this.createList(), n = !1, r = { recognizer: e };
	for (; !this.eof;) {
		switch (this.tokenType) {
			case 25:
				this.next();
				continue;
			case 13:
				n = !0, this.next();
				continue;
		}
		let i = e.getNode.call(this, r);
		if (i === void 0) break;
		n &&= (e.onWhiteSpace && e.onWhiteSpace.call(this, i, t, r), !1), t.push(i);
	}
	return n && e.onWhiteSpace && e.onWhiteSpace.call(this, null, t, r), t;
}
function Re() {
	return (Re = e((() => {
		k();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/parser/create.js
function ze(e) {
	return function() {
		return this[e]();
	};
}
function Be(e) {
	let t = Object.create(null);
	for (let n of Object.keys(e)) {
		let r = e[n], i = r.parse || r;
		i && (t[n] = i);
	}
	return t;
}
function Ve(e) {
	let t = {
		context: Object.create(null),
		features: Object.assign(Object.create(null), e.features),
		scope: Object.assign(Object.create(null), e.scope),
		atrule: Be(e.atrule),
		pseudo: Be(e.pseudo),
		node: Be(e.node)
	};
	for (let [n, r] of Object.entries(e.parseContext)) switch (typeof r) {
		case "function":
			t.context[n] = r;
			break;
		case "string": t.context[n] = ze(r);
	}
	return {
		config: t,
		...t,
		...t.node
	};
}
function He(e) {
	let t = "", n = "<unknown>", r = !1, i = A, a = !1, o = new ke(), s = Object.assign(new Pe(), Ve(e || {}), {
		parseAtrulePrelude: !0,
		parseRulePrelude: !0,
		parseValue: !0,
		parseCustomProperty: !1,
		readSequence: Le,
		consumeUntilBalanceEnd: () => 0,
		consumeUntilLeftCurlyBracket(e) {
			return +(e === Ke);
		},
		consumeUntilLeftCurlyBracketOrSemicolon(e) {
			return +(e === Ke || e === Ge);
		},
		consumeUntilExclamationMarkOrSemicolon(e) {
			return +(e === Ue || e === Ge);
		},
		consumeUntilSemicolonIncluded(e) {
			return e === Ge ? 2 : 0;
		},
		createList: A,
		createSingleNodeList: A,
		getFirstListNode: A,
		getLastListNode: A,
		parseWithFallback(e, t) {
			let n = this.tokenIndex;
			try {
				return e.call(this);
			} catch (e) {
				if (a) throw e;
				this.skip(n - this.tokenIndex);
				let r = t.call(this);
				return a = !0, i(e, r), a = !1, r;
			}
		},
		lookupNonWSType(e) {
			let t;
			do
				if (t = this.lookupType(e++), t !== 13 && t !== 25) return t;
			while (t !== qe);
			return qe;
		},
		charCodeAt(e) {
			return e >= 0 && e < t.length ? t.charCodeAt(e) : 0;
		},
		substring(e, n) {
			return t.substring(e, n);
		},
		substrToCursor(e) {
			return this.source.substring(e, this.tokenStart);
		},
		cmpChar(e, n) {
			return ue(t, e, n);
		},
		cmpStr(e, n, r) {
			return de(t, e, n, r);
		},
		consume(e) {
			let t = this.tokenStart;
			return this.eat(e), this.substrToCursor(t);
		},
		consumeFunctionName() {
			let e = t.substring(this.tokenStart, this.tokenEnd - 1);
			return this.eat(2), e;
		},
		consumeNumber(e) {
			let n = t.substring(this.tokenStart, ge(t, this.tokenStart));
			return this.eat(e), n;
		},
		eat(e) {
			if (this.tokenType !== e) {
				let t = be[e].slice(0, -6).replace(/-/g, " ").replace(/^./, (e) => e.toUpperCase()), n = `${/[[\](){}]/.test(t) ? `"${t}"` : t} is expected`, r = this.tokenStart;
				switch (e) {
					case 1:
						this.tokenType === 2 || this.tokenType === 7 ? (r = this.tokenEnd - 1, n = "Identifier is expected but function found") : n = "Identifier is expected";
						break;
					case 4:
						this.isDelim(We) && (this.next(), r++, n = "Name is expected");
						break;
					case 11: this.tokenType === 10 && (r = this.tokenEnd, n = "Percent sign is expected");
				}
				this.error(n, r);
			}
			this.next();
		},
		eatIdent(e) {
			(this.tokenType !== 1 || this.lookupValue(0, e) === !1) && this.error(`Identifier "${e}" is expected`), this.next();
		},
		eatDelim(e) {
			this.isDelim(e) || this.error(`Delim "${String.fromCharCode(e)}" is expected`), this.next();
		},
		getLocation(e, t) {
			return r ? o.getLocationRange(e, t, n) : null;
		},
		getLocationFromList(e) {
			if (r) {
				let t = this.getFirstListNode(e), r = this.getLastListNode(e);
				return o.getLocationRange(t === null ? this.tokenStart : t.loc.start.offset - o.startOffset, r === null ? this.tokenStart : r.loc.end.offset - o.startOffset, n);
			}
			return null;
		},
		error(e, n) {
			let r = n !== void 0 && n < t.length ? o.getLocation(n) : this.eof ? o.getLocation(fe(t, t.length - 1)) : o.getLocation(this.tokenStart);
			throw new c(e || "Unexpected input", t, r.offset, r.line, r.column, o.startLine, o.startColumn);
		}
	}), l = () => ({
		filename: n,
		source: t,
		tokenCount: s.tokenCount,
		getTokenType: (e) => s.getTokenType(e),
		getTokenTypeName: (e) => be[s.getTokenType(e)],
		getTokenStart: (e) => s.getTokenStart(e),
		getTokenEnd: (e) => s.getTokenEnd(e),
		getTokenValue: (e) => s.source.substring(s.getTokenStart(e), s.getTokenEnd(e)),
		substring: (e, t) => s.source.substring(e, t),
		balance: s.balance.subarray(0, s.tokenCount + 1),
		isBlockOpenerTokenType: s.isBlockOpenerTokenType,
		isBlockCloserTokenType: s.isBlockCloserTokenType,
		getBlockTokenPairIndex: (e) => s.getBlockTokenPairIndex(e),
		getLocation: (e) => o.getLocation(e, n),
		getRangeLocation: (e, t) => o.getLocationRange(e, t, n)
	});
	return Object.assign(function(e, c) {
		t = e, c ||= {}, s.setSource(t, Ie), o.setSource(t, c.offset, c.line, c.column), n = c.filename || "<unknown>", r = !!c.positions, i = typeof c.onParseError == "function" ? c.onParseError : A, a = !1, s.parseAtrulePrelude = "parseAtrulePrelude" in c ? !!c.parseAtrulePrelude : !0, s.parseRulePrelude = "parseRulePrelude" in c ? !!c.parseRulePrelude : !0, s.parseValue = "parseValue" in c ? !!c.parseValue : !0, s.parseCustomProperty = "parseCustomProperty" in c && !!c.parseCustomProperty;
		let { context: u = "default", list: d = !0, onComment: f, onToken: p } = c;
		if (!(u in s.context)) throw Error("Unknown context `" + u + "`");
		Object.assign(s, d ? Ye : Je), Array.isArray(p) ? s.forEachToken((e, t, n) => {
			p.push({
				type: e,
				start: t,
				end: n
			});
		}) : typeof p == "function" && s.forEachToken(p.bind(l())), typeof f == "function" && s.forEachToken((e, n, r) => {
			if (e === 25) {
				let e = s.getLocation(n, r), i = de(t, r - 2, r, "*/") ? t.slice(n + 2, r - 2) : t.slice(n + 2, r);
				f(i, e);
			}
		});
		let m = s.context[u].call(s, c);
		return s.eof || s.error(), m;
	}, {
		SyntaxError: c,
		config: s.config
	});
}
var A, Ue, We, Ge, Ke, qe, Je, Ye;
function Xe() {
	return (Xe = e((() => {
		a(), f(), k(), Re(), A = () => {}, Ue = 33, We = 35, Ge = 59, Ke = 123, qe = 0, Je = {
			createList() {
				return [];
			},
			createSingleNodeList(e) {
				return [e];
			},
			getFirstListNode(e) {
				return e && e[0] || null;
			},
			getLastListNode(e) {
				return e && e.length > 0 ? e[e.length - 1] : null;
			}
		}, Ye = {
			createList() {
				return new i();
			},
			createSingleNodeList(e) {
				return new i().appendData(e);
			},
			getFirstListNode(e) {
				return e && e.first;
			},
			getLastListNode(e) {
				return e && e.last;
			}
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/scope/default.js
function Ze(e) {
	switch (this.tokenType) {
		case 4: return this.Hash();
		case 18: return this.Operator();
		case 21: return this.Parentheses(this.readSequence, e.recognizer);
		case 19: return this.Brackets(this.readSequence, e.recognizer);
		case 5: return this.String();
		case 12: return this.Dimension();
		case 11: return this.Percentage();
		case 10: return this.Number();
		case 2: return this.cmpStr(this.tokenStart, this.tokenEnd, "url(") ? this.Url() : this.Function(this.readSequence, e.recognizer);
		case 7: return this.Url();
		case 1: return this.cmpChar(this.tokenStart, rt) && this.cmpChar(this.tokenStart + 1, et) ? this.UnicodeRange() : this.Identifier();
		case 9: {
			let e = this.charCodeAt(this.tokenStart);
			if (e === nt || e === $e || e === et || e === tt) return this.Operator();
			e === Qe && this.error("Hex or identifier is expected", this.tokenStart + 1);
			break;
		}
	}
}
var Qe, $e, et, tt, nt, rt;
function it() {
	return (it = e((() => {
		k(), Qe = 35, $e = 42, et = 43, tt = 45, nt = 47, rt = 117;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/scope/atrulePrelude.js
var at;
function ot() {
	return (ot = e((() => {
		it(), at = { getNode: Ze };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/scope/selector.js
function st(e, t) {
	t.last !== null && t.last.type !== "Combinator" && e !== null && e.type !== "Combinator" && t.push({
		type: "Combinator",
		loc: null,
		name: " "
	});
}
function ct() {
	switch (this.tokenType) {
		case 19: return this.AttributeSelector();
		case 4: return this.IdSelector();
		case 16: return this.lookupType(1) === 16 ? this.PseudoElementSelector() : this.PseudoClassSelector();
		case 1: return this.TypeSelector();
		case 10:
		case 11: return this.Percentage();
		case 12:
			this.charCodeAt(this.tokenStart) === mt && this.error("Identifier is expected", this.tokenStart + 1);
			break;
		case 9: switch (this.charCodeAt(this.tokenStart)) {
			case ft:
			case ht:
			case _t:
			case pt: return this.Combinator();
			case mt: return this.ClassSelector();
			case dt:
			case gt: return this.TypeSelector();
			case lt: return this.IdSelector();
			case ut: return this.NestingSelector();
		}
	}
}
var lt, ut, dt, ft, pt, mt, ht, gt, _t, vt;
function yt() {
	return (yt = e((() => {
		k(), lt = 35, ut = 38, dt = 42, ft = 43, pt = 47, mt = 46, ht = 62, gt = 124, _t = 126, vt = {
			onWhiteSpace: st,
			getNode: ct
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/function/expression.js
function bt() {
	return this.createSingleNodeList(this.Raw(null, !1));
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/function/var.js
function xt() {
	let e = this.createList();
	if (this.skipSC(), e.push(this.Identifier()), this.skipSC(), this.tokenType === 18) {
		e.push(this.Operator());
		let t = this.tokenIndex, n = this.parseCustomProperty ? this.Value(null) : this.Raw(this.consumeUntilExclamationMarkOrSemicolon, !1);
		if (n.type === "Value" && n.children.isEmpty) {
			for (let e = t - this.tokenIndex; e <= 0; e++) if (this.lookupType(e) === 13) {
				n.children.appendData({
					type: "WhiteSpace",
					loc: null,
					value: " "
				});
				break;
			}
		}
		e.push(n);
	}
	return e;
}
function St() {
	return (St = e((() => {
		k();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/scope/value.js
function Ct(e) {
	return e !== null && e.type === "Operator" && (e.value[e.value.length - 1] === "-" || e.value[e.value.length - 1] === "+");
}
var wt;
function Tt() {
	return (Tt = e((() => {
		it(), St(), wt = {
			getNode: Ze,
			onWhiteSpace(e, t) {
				Ct(e) && (e.value = " " + e.value), Ct(t.last) && (t.last.value += " ");
			},
			expression: bt,
			var: xt
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/scope/index.js
var Et = /* @__PURE__ */ t({
	AtrulePrelude: () => at,
	Selector: () => vt,
	Value: () => wt
});
function Dt() {
	return (Dt = e((() => {
		ot(), yt(), Tt();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/pseudo/lang.js
function Ot() {
	let e = this.createList();
	this.skipSC();
	e: for (; !this.eof;) {
		switch (this.tokenType) {
			case 1:
				e.push(this.Identifier());
				break;
			case 5:
				e.push(this.String());
				break;
			case 18:
				e.push(this.Operator());
				break;
			case 22: break e;
			default: this.error("Identifier, string or comma is expected");
		}
		this.skipSC();
	}
	return e;
}
function kt() {
	return (kt = e((() => {
		k();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/pseudo/index.js
var j, At, jt, Mt, Nt, Pt;
function Ft() {
	return (Ft = e((() => {
		kt(), j = { parse() {
			return this.createSingleNodeList(this.SelectorList());
		} }, At = { parse() {
			return this.createSingleNodeList(this.Selector());
		} }, jt = { parse() {
			return this.createSingleNodeList(this.Identifier());
		} }, Mt = { parse: Ot }, Nt = { parse() {
			return this.createSingleNodeList(this.Nth());
		} }, Pt = {
			dir: jt,
			has: j,
			lang: Mt,
			matches: j,
			is: j,
			"-moz-any": j,
			"-webkit-any": j,
			where: j,
			not: j,
			"nth-child": Nt,
			"nth-last-child": Nt,
			"nth-last-of-type": Nt,
			"nth-of-type": Nt,
			slotted: At,
			host: At,
			"host-context": At
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/AnPlusB.js
var It = /* @__PURE__ */ t({
	generate: () => Bt,
	name: () => Ut,
	parse: () => zt,
	structure: () => Wt
});
function Lt(e, t) {
	let n = this.tokenStart + e, r = this.charCodeAt(n);
	for ((r === P || r === F) && (t && this.error("Number sign is not allowed"), n++); n < this.tokenEnd; n++) p(this.charCodeAt(n)) || this.error("Integer is expected", n);
}
function M(e) {
	return Lt.call(this, 0, e);
}
function N(e, t) {
	if (!this.cmpChar(this.tokenStart + e, t)) {
		let n = "";
		switch (t) {
			case Vt:
				n = "N is expected";
				break;
			case F: n = "HyphenMinus is expected";
		}
		this.error(n, this.tokenStart + e);
	}
}
function Rt() {
	let e = 0, t = 0, n = this.tokenType;
	for (; n === 13 || n === 25;) n = this.lookupType(++e);
	if (n !== 10) {
		if (this.isDelim(P, e) || this.isDelim(F, e)) {
			t = this.isDelim(P, e) ? P : F;
			do
				n = this.lookupType(++e);
			while (n === 13 || n === 25);
			n !== 10 && (this.skip(e), M.call(this, I));
		} else return null;
	}
	return e > 0 && this.skip(e), t === 0 && (n = this.charCodeAt(this.tokenStart), n !== P && n !== F && this.error("Number sign is expected")), M.call(this, t !== 0), t === F ? "-" + this.consume(10) : this.consume(10);
}
function zt() {
	let e = this.tokenStart, t = null, n = null;
	if (this.tokenType === 10) M.call(this, Ht), n = this.consume(10);
	else if (this.tokenType === 1 && this.cmpChar(this.tokenStart, F)) switch (t = "-1", N.call(this, 1, Vt), this.tokenEnd - this.tokenStart) {
		case 2:
			this.next(), n = Rt.call(this);
			break;
		case 3:
			N.call(this, 2, F), this.next(), this.skipSC(), M.call(this, I), n = "-" + this.consume(10);
			break;
		default: N.call(this, 2, F), Lt.call(this, 3, I), this.next(), n = this.substrToCursor(e + 2);
	}
	else if (this.tokenType === 1 || this.isDelim(P) && this.lookupType(1) === 1) {
		let r = 0;
		switch (t = "1", this.isDelim(P) && (r = 1, this.next()), N.call(this, 0, Vt), this.tokenEnd - this.tokenStart) {
			case 1:
				this.next(), n = Rt.call(this);
				break;
			case 2:
				N.call(this, 1, F), this.next(), this.skipSC(), M.call(this, I), n = "-" + this.consume(10);
				break;
			default: N.call(this, 1, F), Lt.call(this, 2, I), this.next(), n = this.substrToCursor(e + r + 1);
		}
	} else if (this.tokenType === 12) {
		let r = this.charCodeAt(this.tokenStart), i = r === P || r === F, a = this.tokenStart + i;
		for (; a < this.tokenEnd && p(this.charCodeAt(a)); a++);
		a === this.tokenStart + i && this.error("Integer is expected", this.tokenStart + i), N.call(this, a - this.tokenStart, Vt), t = this.substring(e, a), a + 1 === this.tokenEnd ? (this.next(), n = Rt.call(this)) : (N.call(this, a - this.tokenStart + 1, F), a + 2 === this.tokenEnd ? (this.next(), this.skipSC(), M.call(this, I), n = "-" + this.consume(10)) : (Lt.call(this, a - this.tokenStart + 2, I), this.next(), n = this.substrToCursor(a + 1)));
	} else this.error();
	return t !== null && t.charCodeAt(0) === P && (t = t.substr(1)), n !== null && n.charCodeAt(0) === P && (n = n.substr(1)), {
		type: "AnPlusB",
		loc: this.getLocation(e, this.tokenStart),
		a: t,
		b: n
	};
}
function Bt(e) {
	if (e.a) {
		let t = e.a === "+1" && "n" || e.a === "1" && "n" || e.a === "-1" && "-n" || e.a + "n";
		if (e.b) {
			let n = e.b[0] === "-" || e.b[0] === "+" ? e.b : "+" + e.b;
			this.tokenize(t + n);
		} else this.tokenize(t);
	} else this.tokenize(e.b);
}
var P, F, Vt, I, Ht, Ut, Wt;
function Gt() {
	return (Gt = e((() => {
		k(), P = 43, F = 45, Vt = 110, I = !0, Ht = !1, Ut = "AnPlusB", Wt = {
			a: [String, null],
			b: [String, null]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/AttributeSelector.js
var Kt = /* @__PURE__ */ t({
	generate: () => Xt,
	name: () => rn,
	parse: () => Yt,
	structure: () => an
});
function qt() {
	this.eof && this.error("Unexpected end of input");
	let e = this.tokenStart, t = !1;
	return this.isDelim(Qt) ? (t = !0, this.next()) : this.isDelim(tn) || this.eat(1), this.isDelim(tn) ? this.charCodeAt(this.tokenStart + 1) === $t ? t && this.error("Identifier is expected", this.tokenEnd) : (this.next(), this.eat(1)) : t && this.error("Vertical line is expected"), {
		type: "Identifier",
		loc: this.getLocation(e, this.tokenStart),
		name: this.substrToCursor(e)
	};
}
function Jt() {
	let e = this.tokenStart, t = this.charCodeAt(e);
	return t !== $t && t !== nn && t !== en && t !== Zt && t !== Qt && t !== tn && this.error("Attribute selector (=, ~=, ^=, $=, *=, |=) is expected"), this.next(), t !== $t && (this.isDelim($t) || this.error("Equal sign is expected"), this.next()), this.substrToCursor(e);
}
function Yt() {
	let e = this.tokenStart, t, n = null, r = null, i = null;
	return this.eat(19), this.skipSC(), t = qt.call(this), this.skipSC(), this.tokenType !== 20 && (this.tokenType !== 1 && (n = Jt.call(this), this.skipSC(), r = this.tokenType === 5 ? this.String() : this.Identifier(), this.skipSC()), this.tokenType === 1 && (i = this.consume(1), this.skipSC())), this.eat(20), {
		type: "AttributeSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: t,
		matcher: n,
		value: r,
		flags: i
	};
}
function Xt(e) {
	this.token(9, "["), this.node(e.name), e.matcher !== null && (this.tokenize(e.matcher), this.node(e.value)), e.flags !== null && this.token(1, e.flags), this.token(9, "]");
}
var Zt, Qt, $t, en, tn, nn, rn, an;
function on() {
	return (on = e((() => {
		k(), Zt = 36, Qt = 42, $t = 61, en = 94, tn = 124, nn = 126, rn = "AttributeSelector", an = {
			name: "Identifier",
			matcher: [String, null],
			value: [
				"String",
				"Identifier",
				null
			],
			flags: [String, null]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/ClassSelector.js
var sn = /* @__PURE__ */ t({
	generate: () => ln,
	name: () => dn,
	parse: () => cn,
	structure: () => fn
});
function cn() {
	return this.eatDelim(un), {
		type: "ClassSelector",
		loc: this.getLocation(this.tokenStart - 1, this.tokenEnd),
		name: this.consume(1)
	};
}
function ln(e) {
	this.token(9, "."), this.token(1, e.name);
}
var un, dn, fn;
function pn() {
	return (pn = e((() => {
		k(), un = 46, dn = "ClassSelector", fn = { name: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Combinator.js
var mn = /* @__PURE__ */ t({
	generate: () => gn,
	name: () => xn,
	parse: () => hn,
	structure: () => Sn
});
function hn() {
	let e = this.tokenStart, t;
	switch (this.tokenType) {
		case 13:
			t = " ";
			break;
		case 9:
			switch (this.charCodeAt(this.tokenStart)) {
				case yn:
				case _n:
				case bn:
					this.next();
					break;
				case vn:
					this.next(), this.eatIdent("deep"), this.eatDelim(vn);
					break;
				default: this.error("Combinator is expected");
			}
			t = this.substrToCursor(e);
	}
	return {
		type: "Combinator",
		loc: this.getLocation(e, this.tokenStart),
		name: t
	};
}
function gn(e) {
	this.tokenize(e.name);
}
var _n, vn, yn, bn, xn, Sn;
function Cn() {
	return (Cn = e((() => {
		k(), _n = 43, vn = 47, yn = 62, bn = 126, xn = "Combinator", Sn = { name: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Identifier.js
var wn = /* @__PURE__ */ t({
	generate: () => En,
	name: () => Dn,
	parse: () => Tn,
	structure: () => On
});
function Tn() {
	return {
		type: "Identifier",
		loc: this.getLocation(this.tokenStart, this.tokenEnd),
		name: this.consume(1)
	};
}
function En(e) {
	this.token(1, e.name);
}
var Dn, On;
function kn() {
	return (kn = e((() => {
		k(), Dn = "Identifier", On = { name: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/IdSelector.js
var An = /* @__PURE__ */ t({
	generate: () => Mn,
	name: () => Nn,
	parse: () => jn,
	structure: () => Pn
});
function jn() {
	let e = this.tokenStart;
	return this.eat(4), {
		type: "IdSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: this.substrToCursor(e + 1)
	};
}
function Mn(e) {
	this.token(9, "#" + e.name);
}
var Nn, Pn;
function Fn() {
	return (Fn = e((() => {
		k(), Nn = "IdSelector", Pn = { name: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/NestingSelector.js
var In = /* @__PURE__ */ t({
	generate: () => Rn,
	name: () => Bn,
	parse: () => Ln,
	structure: () => Vn
});
function Ln() {
	let e = this.tokenStart;
	return this.eatDelim(zn), {
		type: "NestingSelector",
		loc: this.getLocation(e, this.tokenStart)
	};
}
function Rn() {
	this.token(9, "&");
}
var zn, Bn, Vn;
function Hn() {
	return (Hn = e((() => {
		k(), zn = 38, Bn = "NestingSelector", Vn = {};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Nth.js
var Un = /* @__PURE__ */ t({
	generate: () => Gn,
	name: () => "Nth",
	parse: () => Wn,
	structure: () => Kn
});
function Wn() {
	this.skipSC();
	let e = this.tokenStart, t = e, n = null, r;
	return r = this.lookupValue(0, "odd") || this.lookupValue(0, "even") ? this.Identifier() : this.AnPlusB(), t = this.tokenStart, this.skipSC(), this.lookupValue(0, "of") && (this.next(), n = this.SelectorList(), t = this.tokenStart), {
		type: "Nth",
		loc: this.getLocation(e, t),
		nth: r,
		selector: n
	};
}
function Gn(e) {
	this.node(e.nth), e.selector !== null && (this.token(1, "of"), this.node(e.selector));
}
var Kn;
function qn() {
	return (qn = e((() => {
		k(), Kn = {
			nth: ["AnPlusB", "Identifier"],
			selector: ["SelectorList", null]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Operator.js
var Jn = /* @__PURE__ */ t({
	generate: () => Xn,
	name: () => Zn,
	parse: () => Yn,
	structure: () => Qn
});
function Yn() {
	let e = this.tokenStart;
	return this.next(), {
		type: "Operator",
		loc: this.getLocation(e, this.tokenStart),
		value: this.substrToCursor(e)
	};
}
function Xn(e) {
	this.tokenize(e.value);
}
var Zn, Qn;
function $n() {
	return ($n = e((() => {
		Zn = "Operator", Qn = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Percentage.js
var er = /* @__PURE__ */ t({
	generate: () => nr,
	name: () => rr,
	parse: () => tr,
	structure: () => ir
});
function tr() {
	return {
		type: "Percentage",
		loc: this.getLocation(this.tokenStart, this.tokenEnd),
		value: this.consumeNumber(11)
	};
}
function nr(e) {
	this.token(11, e.value + "%");
}
var rr, ir;
function ar() {
	return (ar = e((() => {
		k(), rr = "Percentage", ir = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/PseudoClassSelector.js
var or = /* @__PURE__ */ t({
	generate: () => cr,
	name: () => lr,
	parse: () => sr,
	structure: () => dr,
	walkContext: () => ur
});
function sr() {
	let e = this.tokenStart, t = null, n, r;
	return this.eat(16), this.tokenType === 2 ? (n = this.consumeFunctionName(), r = n.toLowerCase(), this.lookupNonWSType(0) == 22 ? t = this.createList() : hasOwnProperty.call(this.pseudo, r) ? (this.skipSC(), t = this.pseudo[r].call(this), this.skipSC()) : (t = this.createList(), t.push(this.Raw(null, !1))), this.eat(22)) : n = this.consume(1), {
		type: "PseudoClassSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: n,
		children: t
	};
}
function cr(e) {
	this.token(16, ":"), e.children === null ? this.token(1, e.name) : (this.token(2, e.name + "("), this.children(e), this.token(22, ")"));
}
var lr, ur, dr;
function fr() {
	return (fr = e((() => {
		k(), lr = "PseudoClassSelector", ur = "function", dr = {
			name: String,
			children: [["Raw"], null]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/PseudoElementSelector.js
var pr = /* @__PURE__ */ t({
	generate: () => hr,
	name: () => gr,
	parse: () => mr,
	structure: () => vr,
	walkContext: () => _r
});
function mr() {
	let e = this.tokenStart, t = null, n, r;
	return this.eat(16), this.eat(16), this.tokenType === 2 ? (n = this.consumeFunctionName(), r = n.toLowerCase(), this.lookupNonWSType(0) == 22 ? t = this.createList() : hasOwnProperty.call(this.pseudo, r) ? (this.skipSC(), t = this.pseudo[r].call(this), this.skipSC()) : (t = this.createList(), t.push(this.Raw(null, !1))), this.eat(22)) : n = this.consume(1), {
		type: "PseudoElementSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: n,
		children: t
	};
}
function hr(e) {
	this.token(16, ":"), this.token(16, ":"), e.children === null ? this.token(1, e.name) : (this.token(2, e.name + "("), this.children(e), this.token(22, ")"));
}
var gr, _r, vr;
function yr() {
	return (yr = e((() => {
		k(), gr = "PseudoElementSelector", _r = "function", vr = {
			name: String,
			children: [["Raw"], null]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Raw.js
var br = /* @__PURE__ */ t({
	generate: () => Cr,
	name: () => "Raw",
	parse: () => Sr,
	structure: () => wr
});
function xr() {
	return this.tokenIndex > 0 && this.lookupType(-1) === 13 ? this.tokenIndex > 1 ? this.getTokenStart(this.tokenIndex - 1) : this.firstCharOffset : this.tokenStart;
}
function Sr(e, t) {
	let n = this.getTokenStart(this.tokenIndex), r;
	return this.skipUntilBalanced(this.tokenIndex, e || this.consumeUntilBalanceEnd), r = t && this.tokenStart > n ? xr.call(this) : this.tokenStart, {
		type: "Raw",
		loc: this.getLocation(n, r),
		value: this.substring(n, r)
	};
}
function Cr(e) {
	this.tokenize(e.value);
}
var wr;
function Tr() {
	return (Tr = e((() => {
		k(), wr = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Selector.js
var Er = /* @__PURE__ */ t({
	generate: () => Or,
	name: () => kr,
	parse: () => Dr,
	structure: () => Ar
});
function Dr() {
	let e = this.readSequence(this.scope.Selector);
	return this.getFirstListNode(e) === null && this.error("Selector is expected"), {
		type: "Selector",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function Or(e) {
	this.children(e);
}
var kr, Ar;
function jr() {
	return (jr = e((() => {
		kr = "Selector", Ar = { children: [[
			"TypeSelector",
			"IdSelector",
			"ClassSelector",
			"AttributeSelector",
			"PseudoClassSelector",
			"PseudoElementSelector",
			"Combinator"
		]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/SelectorList.js
var Mr = /* @__PURE__ */ t({
	generate: () => Pr,
	name: () => Fr,
	parse: () => Nr,
	structure: () => Lr,
	walkContext: () => Ir
});
function Nr() {
	let e = this.createList();
	for (; !this.eof && (e.push(this.Selector()), this.tokenType === 18);) this.next();
	return {
		type: "SelectorList",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function Pr(e) {
	this.children(e, () => this.token(18, ","));
}
var Fr, Ir, Lr;
function Rr() {
	return (Rr = e((() => {
		k(), Fr = "SelectorList", Ir = "selector", Lr = { children: [["Selector", "Raw"]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/string.js
function zr(e) {
	let t = e.length, n = e.charCodeAt(0), r = +(n === Hr || n === Ur), i = r === 1 && t > 1 && e.charCodeAt(t - 1) === n ? t - 2 : t - 1, a = "";
	for (let n = r; n <= i; n++) {
		let r = e.charCodeAt(n);
		if (r === Vr) {
			if (n === i) {
				n !== t - 1 && (a = e.substr(n + 1));
				break;
			}
			if (r = e.charCodeAt(++n), S(Vr, r)) {
				let t = n - 1, r = w(e, t);
				n = r - 1, a += ve(e.substring(t + 1, r));
			} else r === 13 && e.charCodeAt(n + 1) === 10 && n++;
		} else a += e[n];
	}
	return a;
}
function Br(e, t) {
	let n = t ? "'" : "\"", r = t ? Ur : Hr, i = "", a = !1;
	for (let t = 0; t < e.length; t++) {
		let n = e.charCodeAt(t);
		n === 0 ? i += "�" : n <= 31 || n === 127 ? (i += "\\" + n.toString(16), a = !0) : n === r || n === Vr ? (i += "\\" + e.charAt(t), a = !1) : (a && (m(n) || x(n)) && (i += " "), i += e.charAt(t), a = !1);
	}
	return n + i + n;
}
var Vr, Hr, Ur;
function Wr() {
	return (Wr = e((() => {
		k(), Vr = 92, Hr = 34, Ur = 39;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/String.js
var Gr = /* @__PURE__ */ t({
	generate: () => qr,
	name: () => Jr,
	parse: () => Kr,
	structure: () => Yr
});
function Kr() {
	return {
		type: "String",
		loc: this.getLocation(this.tokenStart, this.tokenEnd),
		value: zr(this.consume(5))
	};
}
function qr(e) {
	this.token(5, Br(e.value));
}
var Jr, Yr;
function Xr() {
	return (Xr = e((() => {
		k(), Wr(), Jr = "String", Yr = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/TypeSelector.js
var Zr = /* @__PURE__ */ t({
	generate: () => ei,
	name: () => ri,
	parse: () => $r,
	structure: () => ii
});
function Qr() {
	this.tokenType !== 1 && this.isDelim(ti) === !1 && this.error("Identifier or asterisk is expected"), this.next();
}
function $r() {
	let e = this.tokenStart;
	return this.isDelim(ni) ? (this.next(), Qr.call(this)) : (Qr.call(this), this.isDelim(ni) && (this.next(), Qr.call(this))), {
		type: "TypeSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: this.substrToCursor(e)
	};
}
function ei(e) {
	this.tokenize(e.name);
}
var ti, ni, ri, ii;
function ai() {
	return (ai = e((() => {
		k(), ti = 42, ni = 124, ri = "TypeSelector", ii = { name: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/index-parse-selector.js
var oi = /* @__PURE__ */ t({
	AnPlusB: () => zt,
	AttributeSelector: () => Yt,
	ClassSelector: () => cn,
	Combinator: () => hn,
	IdSelector: () => jn,
	Identifier: () => Tn,
	NestingSelector: () => Ln,
	Nth: () => Wn,
	Operator: () => Yn,
	Percentage: () => tr,
	PseudoClassSelector: () => sr,
	PseudoElementSelector: () => mr,
	Raw: () => Sr,
	Selector: () => Dr,
	SelectorList: () => Nr,
	String: () => Kr,
	TypeSelector: () => $r
});
function si() {
	return (si = e((() => {
		Gt(), on(), pn(), Cn(), kn(), Fn(), Hn(), qn(), $n(), ar(), fr(), yr(), Tr(), jr(), Rr(), Xr(), ai();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/config/parser-selector.js
var ci;
function li() {
	return (li = e((() => {
		Dt(), Ft(), si(), ci = {
			parseContext: {
				default: "SelectorList",
				selectorList: "SelectorList",
				selector: "Selector"
			},
			scope: { Selector: vt },
			atrule: {},
			pseudo: Pt,
			node: oi
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/parser/parse-selector.js
var ui;
function di() {
	return (di = e((() => {
		Xe(), li(), ui = He(ci);
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/ident.js
function fi(e) {
	let t = e.length - 1, n = "";
	for (let r = 0; r < e.length; r++) {
		let i = e.charCodeAt(r);
		if (i === mi) {
			if (r === t) break;
			if (i = e.charCodeAt(++r), S(mi, i)) {
				let t = r - 1, i = w(e, t);
				r = i - 1, n += ve(e.substring(t + 1, i));
			} else i === 13 && e.charCodeAt(r + 1) === 10 && r++;
		} else n += e[r];
	}
	return n;
}
function pi(e) {
	let t = "";
	if (e.length === 1 && e.charCodeAt(0) === 45) return "\\-";
	for (let n = 0; n < e.length; n++) {
		let r = e.charCodeAt(n);
		r === 0 ? t += "�" : r <= 31 || r === 127 || r >= 48 && r <= 57 && (n === 0 || n === 1 && e.charCodeAt(0) === 45) ? t += "\\" + r.toString(16) + " " : b(r) ? t += e.charAt(n) : t += "\\" + e.charAt(n);
	}
	return t;
}
var mi;
function hi() {
	return (hi = e((() => {
		k(), mi = 92;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/names.js
function gi(e, t) {
	return t ||= 0, e.length - t >= 2 && e.charCodeAt(t) === xi && e.charCodeAt(t + 1) === xi;
}
function _i(e, t) {
	if (t ||= 0, e.length - t >= 3 && e.charCodeAt(t) === xi && e.charCodeAt(t + 1) !== xi) {
		let n = e.indexOf("-", t + 2);
		if (n !== -1) return e.substring(t, n + 1);
	}
	return "";
}
function vi(e) {
	if (bi.has(e)) return bi.get(e);
	let t = e.toLowerCase(), n = bi.get(t);
	if (n === void 0) {
		let e = gi(t, 0), r = e ? "" : _i(t, 0);
		n = Object.freeze({
			basename: t.substr(r.length),
			name: t,
			prefix: r,
			vendor: r,
			custom: e
		});
	}
	return bi.set(e, n), n;
}
function yi(e) {
	if (L.has(e)) return L.get(e);
	let t = e, n = e[0];
	n === "/" ? n = e[1] === "/" ? "//" : "/" : n !== "_" && n !== "*" && n !== "$" && n !== "#" && n !== "+" && n !== "&" && (n = "");
	let r = gi(t, n.length);
	if (!r && (t = t.toLowerCase(), L.has(t))) {
		let n = L.get(t);
		return L.set(e, n), n;
	}
	let i = r ? "" : _i(t, n.length), a = t.substr(0, n.length + i.length), o = Object.freeze({
		basename: t.substr(a.length),
		name: t.substr(n.length),
		hack: n,
		vendor: i,
		prefix: a,
		custom: r
	});
	return L.set(e, o), o;
}
var bi, L, xi, Si, Ci;
function wi() {
	return (wi = e((() => {
		bi = /* @__PURE__ */ new Map(), L = /* @__PURE__ */ new Map(), xi = 45, Si = vi, Ci = yi;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/url.js
function Ti(e) {
	let t = e.length, n = 4, r = e.charCodeAt(t - 1) === Mi ? t - 2 : t - 1, i = "";
	for (; n < r && x(e.charCodeAt(n));) n++;
	for (; n < r && x(e.charCodeAt(r));) r--;
	for (let a = n; a <= r; a++) {
		let n = e.charCodeAt(a);
		if (n === Oi) {
			if (a === r) {
				a !== t - 1 && (i = e.substr(a + 1));
				break;
			}
			if (n = e.charCodeAt(++a), S(Oi, n)) {
				let t = a - 1, n = w(e, t);
				a = n - 1, i += ve(e.substring(t + 1, n));
			} else n === 13 && e.charCodeAt(a + 1) === 10 && a++;
		} else i += e[a];
	}
	return i;
}
function Ei(e) {
	let t = "", n = !1;
	for (let r = 0; r < e.length; r++) {
		let i = e.charCodeAt(r);
		i === 0 ? t += "�" : i <= 31 || i === 127 ? (t += "\\" + i.toString(16), n = !0) : i === Di || i === Oi || i === ki || i === Ai || i === ji || i === Mi ? (t += "\\" + e.charAt(r), n = !1) : (n && m(i) && (t += " "), t += e.charAt(r), n = !1);
	}
	return "url(" + t + ")";
}
var Di, Oi, ki, Ai, ji, Mi;
function Ni() {
	return (Ni = e((() => {
		k(), Di = 32, Oi = 92, ki = 34, Ai = 39, ji = 40, Mi = 41;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/generator/sourceMap.js
function Pi(e) {
	let t = new Fi.SourceMapGenerator(), n = {
		line: 1,
		column: 0
	}, r = {
		line: 0,
		column: 0
	}, i = {
		line: 1,
		column: 0
	}, a = { generated: i }, o = 1, s = 0, c = !1, l = e.node;
	e.node = function(e) {
		if (e.loc && e.loc.start && Ii.has(e.type)) {
			let l = e.loc.start.line, u = e.loc.start.column - 1;
			(r.line !== l || r.column !== u) && (r.line = l, r.column = u, n.line = o, n.column = s, c && (c = !1, (n.line !== i.line || n.column !== i.column) && t.addMapping(a)), c = !0, t.addMapping({
				source: e.loc.source,
				original: r,
				generated: n
			}));
		}
		l.call(this, e), c && Ii.has(e.type) && (i.line = o, i.column = s);
	};
	let u = e.emit;
	e.emit = function(e, t, n) {
		for (let t = 0; t < e.length; t++) e.charCodeAt(t) === 10 ? (o++, s = 0) : s++;
		u(e, t, n);
	};
	let d = e.result;
	return e.result = function() {
		return c && t.addMapping(a), {
			css: d(),
			map: t
		};
	}, e;
}
var Fi, Ii;
function Li() {
	return (Li = e((() => {
		Fi = n(), Ii = /* @__PURE__ */ new Set([
			"Atrule",
			"Selector",
			"Declaration"
		]);
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/generator/token-before.js
var Ri = /* @__PURE__ */ t({
	safe: () => Ki,
	spec: () => Gi
});
function zi(e) {
	let t = new Set(e.map(([e, t]) => Hi(e) << 16 | Hi(t)));
	return function(e, n, r) {
		let i = Hi(n, r), a = r.charCodeAt(0);
		return i | (a === Vi && n !== 1 && n !== 2 && n !== 15 || a === Bi ? t.has((e & 65534) << 16 | a << 7) : t.has((e & 65534) << 16 | i));
	};
}
var Bi, Vi, Hi, Ui, Wi, Gi, Ki;
function qi() {
	return (qi = e((() => {
		k(), Bi = 43, Vi = 45, Hi = (e, t) => (e === 9 && (e = t), typeof e == "string" && (e = Math.min(e.charCodeAt(0), 128) << 6), e << 1), Ui = [
			[1, 1],
			[1, 2],
			[1, 7],
			[1, 8],
			[1, "-"],
			[1, 10],
			[1, 11],
			[1, 12],
			[1, 15],
			[1, 21],
			[3, 1],
			[3, 2],
			[3, 7],
			[3, 8],
			[3, "-"],
			[3, 10],
			[3, 11],
			[3, 12],
			[3, 15],
			[4, 1],
			[4, 2],
			[4, 7],
			[4, 8],
			[4, "-"],
			[4, 10],
			[4, 11],
			[4, 12],
			[4, 15],
			[12, 1],
			[12, 2],
			[12, 7],
			[12, 8],
			[12, "-"],
			[12, 10],
			[12, 11],
			[12, 12],
			[12, 15],
			["#", 1],
			["#", 2],
			["#", 7],
			["#", 8],
			["#", "-"],
			["#", 10],
			["#", 11],
			["#", 12],
			["#", 15],
			["-", 1],
			["-", 2],
			["-", 7],
			["-", 8],
			["-", "-"],
			["-", 10],
			["-", 11],
			["-", 12],
			["-", 15],
			[10, 1],
			[10, 2],
			[10, 7],
			[10, 8],
			[10, 10],
			[10, 11],
			[10, 12],
			[10, "%"],
			[10, 15],
			["@", 1],
			["@", 2],
			["@", 7],
			["@", 8],
			["@", "-"],
			["@", 15],
			[".", 10],
			[".", 11],
			[".", 12],
			["+", 10],
			["+", 11],
			["+", 12],
			["/", "*"]
		], Wi = Ui.concat([
			[1, 4],
			[12, 4],
			[4, 4],
			[3, 21],
			[3, 5],
			[3, 16],
			[11, 11],
			[11, 12],
			[11, 2],
			[11, "-"],
			[22, 1],
			[22, 2],
			[22, 11],
			[22, 12],
			[22, 4],
			[22, "-"]
		]), Gi = zi(Ui), Ki = zi(Wi);
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/generator/create.js
function Ji(e, t) {
	if (typeof t == "function") {
		let n = null;
		e.children.forEach((e) => {
			n !== null && t.call(this, n), this.node(e), n = e;
		});
	} else e.children.forEach(this.node, this);
}
function Yi(e) {
	let t = /* @__PURE__ */ new Map();
	for (let [n, r] of Object.entries(e.node)) typeof (r.generate || r) == "function" && t.set(n, r.generate || r);
	return function(e, n) {
		let r = "", i = 0, a = {
			node(e) {
				if (t.has(e.type)) t.get(e.type).call(o, e);
				else throw Error("Unknown node type: " + e.type);
			},
			tokenBefore: Ki,
			token(e, t, n) {
				i = this.tokenBefore(i, e, t), !n && i & 1 && this.emit(" ", 13, !0), this.emit(t, e, !1), e === 9 && t.charCodeAt(0) === Xi && this.emit("\n", 13, !0);
			},
			emit(e) {
				r += e;
			},
			result() {
				return r;
			}
		};
		n && (typeof n.decorator == "function" && (a = n.decorator(a)), n.sourceMap && (a = Pi(a)), n.mode in Ri && (a.tokenBefore = Ri[n.mode]));
		let o = {
			node: (e) => a.node(e),
			children: Ji,
			token: (e, t) => a.token(e, t),
			tokenize: (e) => Ie(e, (t, n, r) => {
				a.token(t, e.slice(n, r), n !== 0);
			})
		};
		return a.node(e), a.result();
	};
}
var Xi;
function Zi() {
	return (Zi = e((() => {
		k(), Li(), qi(), Xi = 92;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/convertor/create.js
function Qi(e) {
	return {
		fromPlainObject(t) {
			return e(t, { enter(e) {
				e.children && !(e.children instanceof i) && (e.children = new i().fromArray(e.children));
			} }), t;
		},
		toPlainObject(t) {
			return e(t, { leave(e) {
				e.children && e.children instanceof i && (e.children = e.children.toArray());
			} }), t;
		}
	};
}
function $i() {
	return ($i = e((() => {
		a();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/walker/create.js
function ea(e) {
	return typeof e == "function" ? e : ca;
}
function ta(e, t) {
	return function(n, r, i) {
		n.type === t && e.call(this, n, r, i);
	};
}
function na(e, t) {
	let n = t.structure, r = [];
	for (let e in n) {
		if (sa.call(n, e) === !1) continue;
		let t = n[e], i = {
			name: e,
			type: !1,
			nullable: !1
		};
		Array.isArray(t) || (t = [t]);
		for (let e of t) e === null ? i.nullable = !0 : typeof e == "string" ? i.type = "node" : Array.isArray(e) && (i.type = "list");
		i.type && r.push(i);
	}
	return r.length ? {
		context: t.walkContext,
		fields: r
	} : null;
}
function ra(e) {
	let t = {};
	for (let n in e.node) if (sa.call(e.node, n)) {
		let r = e.node[n];
		if (!r.structure) throw Error("Missed `structure` field in `" + n + "` node type definition");
		t[n] = na(n, r);
	}
	return t;
}
function ia(e, t) {
	let n = e.fields.slice(), r = e.context, i = typeof r == "string";
	return t && n.reverse(), function(e, a, o, s) {
		let c;
		i && (c = a[r], a[r] = e);
		for (let r of n) {
			let n = e[r.name];
			if (!r.nullable || n) {
				if (r.type === "list") {
					if (t ? n.reduceRight(s, !1) : n.reduce(s, !1)) return !0;
				} else if (o(n)) return !0;
			}
		}
		i && (a[r] = c);
	};
}
function aa({ StyleSheet: e, Atrule: t, Rule: n, Block: r, DeclarationList: i }) {
	return {
		Atrule: {
			StyleSheet: e,
			Atrule: t,
			Rule: n,
			Block: r
		},
		Rule: {
			StyleSheet: e,
			Atrule: t,
			Rule: n,
			Block: r
		},
		Declaration: {
			StyleSheet: e,
			Atrule: t,
			Rule: n,
			Block: r,
			DeclarationList: i
		}
	};
}
function oa(e) {
	let t = ra(e), n = {}, r = {}, i = Symbol("break-walk"), a = Symbol("skip-node");
	for (let e in t) sa.call(t, e) && t[e] !== null && (n[e] = ia(t[e], !1), r[e] = ia(t[e], !0));
	let o = aa(n), s = aa(r), c = function(e, c) {
		function l(e, t, n) {
			let r = u.call(m, e, t, n);
			return r === i || r !== a && !!(f.hasOwnProperty(e.type) && f[e.type](e, m, l, p) || d.call(m, e, t, n) === i);
		}
		let u = ca, d = ca, f = n, p = (e, t, n, r) => e || l(t, n, r), m = {
			break: i,
			skip: a,
			root: e,
			stylesheet: null,
			atrule: null,
			atrulePrelude: null,
			rule: null,
			selector: null,
			block: null,
			declaration: null,
			function: null
		};
		if (typeof c == "function") u = c;
		else if (c && (u = ea(c.enter), d = ea(c.leave), c.reverse && (f = r), c.visit)) {
			if (o.hasOwnProperty(c.visit)) f = c.reverse ? s[c.visit] : o[c.visit];
			else if (!t.hasOwnProperty(c.visit)) throw Error("Bad value `" + c.visit + "` for `visit` option (should be: " + Object.keys(t).sort().join(", ") + ")");
			u = ta(u, c.visit), d = ta(d, c.visit);
		}
		if (u === ca && d === ca) throw Error("Neither `enter` nor `leave` walker handler is set or both aren't a function");
		l(e);
	};
	return c.break = i, c.skip = a, c.find = function(e, t) {
		let n = null;
		return c(e, function(e, r, a) {
			if (t.call(this, e, r, a)) return n = e, i;
		}), n;
	}, c.findLast = function(e, t) {
		let n = null;
		return c(e, {
			reverse: !0,
			enter(e, r, a) {
				if (t.call(this, e, r, a)) return n = e, i;
			}
		}), n;
	}, c.findAll = function(e, t) {
		let n = [];
		return c(e, function(e, r, i) {
			t.call(this, e, r, i) && n.push(e);
		}), n;
	}, c;
}
var sa, ca;
function la() {
	return (la = e((() => {
		({hasOwnProperty: sa} = Object.prototype), ca = function() {};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/generate.js
function ua(e) {
	return e;
}
function da(e) {
	let { min: t, max: n, comma: r } = e;
	return t === 0 && n === 0 ? r ? "#?" : "*" : t === 0 && n === 1 ? "?" : t === 1 && n === 0 ? r ? "#" : "+" : t === 1 && n === 1 ? "" : (r ? "#" : "") + (t === n ? "{" + t + "}" : "{" + t + "," + (n === 0 ? "" : n) + "}");
}
function fa(e) {
	if (e.type === "Range") return " [" + (e.min === null ? "-∞" : e.min) + "," + (e.max === null ? "∞" : e.max) + "]";
	throw Error("Unknown node type `" + e.type + "`");
}
function pa(e, t, n, r) {
	let i = e.combinator === " " || r ? e.combinator : " " + e.combinator + " ", a = e.terms.map((e) => ma(e, t, n, r)).join(i);
	return e.explicit || n ? (r || a[0] === "," ? "[" : "[ ") + a + (r ? "]" : " ]") : a;
}
function ma(e, t, n, r) {
	let i;
	switch (e.type) {
		case "Group":
			i = pa(e, t, n, r) + (e.disallowEmpty ? "!" : "");
			break;
		case "Multiplier": return ma(e.term, t, n, r) + t(da(e), e);
		case "Boolean":
			i = "<boolean-expr[" + ma(e.term, t, n, r) + "]>";
			break;
		case "Type":
			i = "<" + e.name + (e.opts ? t(fa(e.opts), e.opts) : "") + ">";
			break;
		case "Property":
			i = "<'" + e.name + "'>";
			break;
		case "Keyword":
			i = e.name;
			break;
		case "AtKeyword":
			i = "@" + e.name;
			break;
		case "Function":
			i = e.name + "(";
			break;
		case "String":
		case "Token":
			i = e.value;
			break;
		case "Comma":
			i = ",";
			break;
		default: throw Error("Unknown node type `" + e.type + "`");
	}
	return t(i, e);
}
function ha(e, t) {
	let n = ua, r = !1, i = !1;
	return typeof t == "function" ? n = t : t && (r = !!t.forceBraces, i = !!t.compact, typeof t.decorate == "function" && (n = t.decorate)), ma(e, n, r, i);
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/error.js
function ga(e, t) {
	let n = e.tokens, r = e.longestMatch, i = r < n.length && n[r].node || null, a = i === t ? null : i, o = 0, s = 0, c = 0, l = "", u, d;
	for (let e = 0; e < n.length; e++) {
		let t = n[e].value;
		e === r && (s = t.length, o = l.length), a !== null && n[e].node === a && (e <= r ? c++ : c = 0), l += t;
	}
	return r === n.length || c > 1 ? (u = _a(a || t, "end") || va(ya, l), d = va(u)) : (u = _a(a, "start") || va(_a(t, "start") || ya, l.slice(0, o)), d = _a(a, "end") || va(u, l.substr(o, s))), {
		css: l,
		mismatchOffset: o,
		mismatchLength: s,
		start: u,
		end: d
	};
}
function _a(e, t) {
	let n = e && e.loc && e.loc[t];
	return n ? "line" in n ? va(n) : n : null;
}
function va({ offset: e, line: t, column: n }, r) {
	let i = {
		offset: e,
		line: t,
		column: n
	};
	if (r) {
		let e = r.split(/\n|\r\n?|\f/);
		i.offset += r.length, i.line += e.length - 1, i.column = e.length === 1 ? i.column + r.length : e.pop().length + 1;
	}
	return i;
}
var ya, ba, xa;
function Sa() {
	return (Sa = e((() => {
		ya = {
			offset: 0,
			line: 1,
			column: 1
		}, ba = function(e, t) {
			let n = o("SyntaxReferenceError", e + (t ? " `" + t + "`" : ""));
			return n.reference = t, n;
		}, xa = function(e, t, n, r) {
			let i = o("SyntaxMatchError", e), { css: a, mismatchOffset: s, mismatchLength: c, start: l, end: u } = ga(r, n);
			return i.rawMessage = e, i.syntax = t ? ha(t) : "<generic>", i.css = a, i.mismatchOffset = s, i.mismatchLength = c, i.message = e + "\n  syntax: " + i.syntax + "\n   value: " + (a || "<empty string>") + "\n  --------" + Array(i.mismatchOffset + 1).join("-") + "^", Object.assign(i, l), i.loc = {
				source: n && n.loc && n.loc.source || "<unknown>",
				start: l,
				end: u
			}, i;
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/generic-const.js
var Ca;
function wa() {
	return (wa = e((() => {
		Ca = [
			"initial",
			"inherit",
			"unset",
			"revert",
			"revert-layer"
		];
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/generic-an-plus-b.js
function Ta(e, t) {
	return e !== null && e.type === 9 && e.value.charCodeAt(0) === t;
}
function Ea(e, t, n) {
	for (; e !== null && (e.type === 13 || e.type === 25);) e = n(++t);
	return t;
}
function R(e, t, n, r) {
	if (!e) return 0;
	let i = e.value.charCodeAt(t);
	if (i === z || i === B) {
		if (n) return 0;
		t++;
	}
	for (; t < e.value.length; t++) if (!p(e.value.charCodeAt(t))) return 0;
	return r + 1;
}
function Da(e, t, n) {
	let r = !1, i = Ea(e, t, n);
	if (e = n(i), e === null) return t;
	if (e.type !== 10) {
		if (Ta(e, z) || Ta(e, B)) {
			if (r = !0, i = Ea(n(++i), i, n), e = n(i), e === null || e.type !== 10) return 0;
		} else return t;
	}
	if (!r) {
		let t = e.value.charCodeAt(0);
		if (t !== z && t !== B) return 0;
	}
	return R(e, +!r, r, i);
}
function Oa(e, t) {
	let n = 0;
	if (!e) return 0;
	if (e.type === 10) return R(e, 0, Aa, n);
	if (e.type === 1 && e.value.charCodeAt(0) === B) {
		if (!ue(e.value, 1, ka)) return 0;
		switch (e.value.length) {
			case 2: return Da(t(++n), n, t);
			case 3: return e.value.charCodeAt(2) === B ? (n = Ea(t(++n), n, t), e = t(n), R(e, 0, V, n)) : 0;
			default: return e.value.charCodeAt(2) === B ? R(e, 3, V, n) : 0;
		}
	} else if (e.type === 1 || Ta(e, z) && t(n + 1).type === 1) {
		if (e.type !== 1 && (e = t(++n)), e === null || !ue(e.value, 0, ka)) return 0;
		switch (e.value.length) {
			case 1: return Da(t(++n), n, t);
			case 2: return e.value.charCodeAt(1) === B ? (n = Ea(t(++n), n, t), e = t(n), R(e, 0, V, n)) : 0;
			default: return e.value.charCodeAt(1) === B ? R(e, 2, V, n) : 0;
		}
	} else if (e.type === 12) {
		let r = e.value.charCodeAt(0), i = +(r === z || r === B), a = i;
		for (; a < e.value.length && p(e.value.charCodeAt(a)); a++);
		return a === i || !ue(e.value, a, ka) ? 0 : a + 1 === e.value.length ? Da(t(++n), n, t) : e.value.charCodeAt(a + 1) === B ? a + 2 === e.value.length ? (n = Ea(t(++n), n, t), e = t(n), R(e, 0, V, n)) : R(e, a + 2, V, n) : 0;
	}
	return 0;
}
var z, B, ka, V, Aa;
function ja() {
	return (ja = e((() => {
		k(), z = 43, B = 45, ka = 110, V = !0, Aa = !1;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/generic-urange.js
function Ma(e, t) {
	return e !== null && e.type === 9 && e.value.charCodeAt(0) === t;
}
function Na(e, t) {
	return e.value.charCodeAt(0) === t;
}
function Pa(e, t, n) {
	let r = 0;
	for (let i = t; i < e.value.length; i++) {
		let a = e.value.charCodeAt(i);
		if (a === Ra && n && r !== 0) return Pa(e, t + r + 1, !1), 6;
		if (!m(a) || ++r > 6) return 0;
	}
	return r;
}
function Fa(e, t, n) {
	if (!e) return 0;
	for (; Ma(n(t), za);) {
		if (++e > 6) return 0;
		t++;
	}
	return t;
}
function Ia(e, t) {
	let n = 0;
	if (e === null || e.type !== 1 || !ue(e.value, 0, Ba) || (e = t(++n), e === null)) return 0;
	if (Ma(e, La)) return e = t(++n), e === null ? 0 : e.type === 1 ? Fa(Pa(e, 0, !0), ++n, t) : Ma(e, za) ? Fa(1, ++n, t) : 0;
	if (e.type === 10) {
		let r = Pa(e, 1, !0);
		return r === 0 ? 0 : (e = t(++n), e === null ? n : e.type === 12 || e.type === 10 ? !Na(e, Ra) || !Pa(e, 1, !1) ? 0 : n + 1 : Fa(r, n, t));
	}
	return e.type === 12 ? Fa(Pa(e, 1, !0), ++n, t) : 0;
}
var La, Ra, za, Ba;
function Va() {
	return (Va = e((() => {
		k(), La = 43, Ra = 45, za = 63, Ba = 117;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/generic.js
function H(e, t) {
	return t < e.length ? e.charCodeAt(t) : 0;
}
function Ha(e, t) {
	return de(e, 0, e.length, t);
}
function Ua(e, t) {
	for (let n = 0; n < t.length; n++) if (Ha(e, t[n])) return !0;
	return !1;
}
function Wa(e, t) {
	return t === e.length - 2 && H(e, t) === 92 && p(H(e, t + 1));
}
function Ga(e, t, n) {
	if (e && e.type === "Range") {
		let r = Number(n !== void 0 && n !== t.length ? t.substr(0, n) : t);
		if (isNaN(r) || e.min !== null && r < e.min && typeof e.min != "string" || e.max !== null && r > e.max && typeof e.max != "string") return !0;
	}
	return !1;
}
function Ka(e, t) {
	let n = 0, r = [], i = 0;
	e: do {
		switch (e.type) {
			case 24:
			case 22:
			case 20:
				if (e.type !== n) break e;
				if (n = r.pop(), r.length === 0) {
					i++;
					break e;
				}
				break;
			case 2:
			case 21:
			case 19:
			case 23: r.push(n), n = vo.get(e.type);
		}
		i++;
	} while (e = t(i));
	return i;
}
function U(e, t) {
	return function(n, r, i) {
		return n === null ? 0 : n.type === 2 && Ua(n.value, t) ? Ka(n, r) : e(n, r, i);
	};
}
function W(e) {
	return function(t) {
		return t === null || t.type !== e ? 0 : 1;
	};
}
function qa(e) {
	if (e === null || e.type !== 1) return 0;
	let t = e.value.toLowerCase();
	return Ua(t, Ca) || Ha(t, "default") ? 0 : 1;
}
function Ja(e) {
	return e === null || e.type !== 1 || H(e.value, 0) !== 45 || H(e.value, 1) !== 45 ? 0 : 1;
}
function Ya(e) {
	return !Ja(e) || e.value === "--" ? 0 : 1;
}
function Xa(e) {
	if (e === null || e.type !== 4) return 0;
	let t = e.value.length;
	if (t !== 4 && t !== 5 && t !== 7 && t !== 9) return 0;
	for (let n = 1; n < t; n++) if (!m(H(e.value, n))) return 0;
	return 1;
}
function Za(e) {
	return e === null || e.type !== 4 || !ne(H(e.value, 1), H(e.value, 2), H(e.value, 3)) ? 0 : 1;
}
function Qa(e, t) {
	if (!e) return 0;
	let n = 0, r = [], i = 0;
	e: do {
		switch (e.type) {
			case 6:
			case 8: break e;
			case 24:
			case 22:
			case 20:
				if (e.type !== n) break e;
				n = r.pop();
				break;
			case 17:
				if (n === 0) break e;
				break;
			case 9:
				if (n === 0 && e.value === "!") break e;
				break;
			case 2:
			case 21:
			case 19:
			case 23: r.push(n), n = vo.get(e.type);
		}
		i++;
	} while (e = t(i));
	return i;
}
function $a(e, t) {
	if (!e) return 0;
	let n = 0, r = [], i = 0;
	e: do {
		switch (e.type) {
			case 6:
			case 8: break e;
			case 24:
			case 22:
			case 20:
				if (e.type !== n) break e;
				n = r.pop();
				break;
			case 2:
			case 21:
			case 19:
			case 23: r.push(n), n = vo.get(e.type);
		}
		i++;
	} while (e = t(i));
	return i;
}
function G(e) {
	return e &&= new Set(e), function(t, n, r) {
		if (t === null || t.type !== 12) return 0;
		let i = ge(t.value, 0);
		if (e !== null) {
			let n = t.value.indexOf("\\", i), r = n === -1 || !Wa(t.value, n) ? t.value.substr(i) : t.value.substring(i, n);
			if (e.has(r.toLowerCase()) === !1) return 0;
		}
		return +!Ga(r, t.value, i);
	};
}
function eo(e, t, n) {
	return e === null || e.type !== 11 || Ga(n, e.value, e.value.length - 1) ? 0 : 1;
}
function to(e) {
	return typeof e != "function" && (e = function() {
		return 0;
	}), function(t, n, r) {
		return t !== null && t.type === 10 && Number(t.value) === 0 ? 1 : e(t, n, r);
	};
}
function no(e, t, n) {
	if (e === null) return 0;
	let r = ge(e.value, 0);
	return r !== e.value.length && !Wa(e.value, r) || Ga(n, e.value, r) ? 0 : 1;
}
function ro(e, t, n) {
	if (e === null || e.type !== 10) return 0;
	let r = +(H(e.value, 0) === 43 || H(e.value, 0) === 45);
	for (; r < e.value.length; r++) if (!p(H(e.value, r))) return 0;
	return +!Ga(n, e.value, r);
}
function io(e) {
	let { angle: t, decibel: n, frequency: r, flex: i, length: a, resolution: o, semitones: s, time: c } = e || {};
	return {
		dimension: U(G(null), K),
		angle: U(G(t), K),
		decibel: U(G(n), K),
		frequency: U(G(r), K),
		flex: U(G(i), K),
		length: U(to(G(a)), K),
		resolution: U(G(o), K),
		semitones: U(G(s), K),
		time: U(G(c), K)
	};
}
function ao(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of xo) if (Array.isArray(e[n])) for (let r of e[n]) t.add(r.toLowerCase());
	return function(e) {
		return e === null ? 0 : e.type === 9 && e.value === "%" || e.type === 1 && t.has(e.value.toLowerCase()) ? 1 : 0;
	};
}
function oo(e) {
	return {
		...yo,
		...bo,
		...io(e),
		"attr-unit": ao(e)
	};
}
var so, co, lo, uo, fo, po, mo, ho, go, _o, K, vo, yo, bo, xo;
function So() {
	return (So = e((() => {
		wa(), ja(), Va(), k(), so = [
			"calc(",
			"-moz-calc(",
			"-webkit-calc("
		], co = [
			"min(",
			"max(",
			"clamp("
		], lo = [
			"round(",
			"mod(",
			"rem("
		], uo = [
			"sin(",
			"cos(",
			"tan("
		], fo = [
			"asin(",
			"acos(",
			"atan(",
			"atan2("
		], po = [
			"pow(",
			"sqrt(",
			"log(",
			"exp(",
			"sign("
		], mo = ["hypot("], ho = ["abs("], go = [
			...so,
			...co,
			...lo,
			...uo,
			...po,
			...mo,
			...ho
		], _o = [
			...so,
			...co,
			...lo,
			...mo,
			...ho
		], K = [
			...so,
			...co,
			...lo,
			...fo,
			...mo,
			...ho
		], vo = /* @__PURE__ */ new Map([
			[2, 22],
			[21, 22],
			[19, 20],
			[23, 24]
		]), yo = {
			"ident-token": W(1),
			"function-token": W(2),
			"at-keyword-token": W(3),
			"hash-token": W(4),
			"string-token": W(5),
			"bad-string-token": W(6),
			"url-token": W(7),
			"bad-url-token": W(8),
			"delim-token": W(9),
			"number-token": W(10),
			"percentage-token": W(11),
			"dimension-token": W(12),
			"whitespace-token": W(13),
			"CDO-token": W(14),
			"CDC-token": W(15),
			"colon-token": W(16),
			"semicolon-token": W(17),
			"comma-token": W(18),
			"[-token": W(19),
			"]-token": W(20),
			"(-token": W(21),
			")-token": W(22),
			"{-token": W(23),
			"}-token": W(24)
		}, bo = {
			string: W(5),
			ident: W(1),
			percentage: U(eo, _o),
			zero: to(),
			number: U(no, go),
			integer: U(ro, go),
			"custom-ident": qa,
			"dashed-ident": Ja,
			"custom-property-name": Ya,
			"hex-color": Xa,
			"id-selector": Za,
			"an-plus-b": Oa,
			urange: Ia,
			"declaration-value": Qa,
			"any-value": $a
		}, xo = [
			"length",
			"angle",
			"time",
			"frequency",
			"resolution",
			"flex",
			"decibel",
			"semitones"
		];
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/units.js
var Co = /* @__PURE__ */ t({
	angle: () => To,
	decibel: () => Ao,
	flex: () => ko,
	frequency: () => Do,
	length: () => wo,
	resolution: () => Oo,
	semitones: () => jo,
	time: () => Eo
}), wo, To, Eo, Do, Oo, ko, Ao, jo;
function Mo() {
	return (Mo = e((() => {
		wo = /* @__PURE__ */ "cm.mm.q.in.pt.pc.px.em.rem.ex.rex.cap.rcap.ch.rch.ic.ric.lh.rlh.vw.svw.lvw.dvw.vh.svh.lvh.dvh.vi.svi.lvi.dvi.vb.svb.lvb.dvb.vmin.svmin.lvmin.dvmin.vmax.svmax.lvmax.dvmax.cqw.cqh.cqi.cqb.cqmin.cqmax".split("."), To = [
			"deg",
			"grad",
			"rad",
			"turn"
		], Eo = ["s", "ms"], Do = ["hz", "khz"], Oo = [
			"dpi",
			"dpcm",
			"dppx",
			"x"
		], ko = ["fr"], Ao = ["db"], jo = ["st"];
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/SyntaxError.js
function No(e, t, n) {
	return Object.assign(o("SyntaxError", e), {
		input: t,
		offset: n,
		rawMessage: e,
		message: e + "\n  " + t + "\n--" + Array((n || t.length) + 1).join("-") + "^"
	});
}
function Po() {
	return (Po = e((() => {})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/scanner.js
var Fo, Io, Lo, Ro, zo, Bo, Vo;
function Ho() {
	return (Ho = e((() => {
		Po(), Fo = 9, Io = 10, Lo = 12, Ro = 13, zo = 32, Bo = (/* @__PURE__ */ new Uint8Array(128)).map((e, t) => +!!/[a-zA-Z0-9\-]/.test(String.fromCharCode(t))), Vo = class {
			constructor(e) {
				this.str = e, this.pos = 0;
			}
			charCodeAt(e) {
				return e < this.str.length ? this.str.charCodeAt(e) : 0;
			}
			charCode() {
				return this.charCodeAt(this.pos);
			}
			isNameCharCode(e = this.charCode()) {
				return e < 128 && Bo[e] === 1;
			}
			nextCharCode() {
				return this.charCodeAt(this.pos + 1);
			}
			nextNonWsCode(e) {
				return this.charCodeAt(this.findWsEnd(e));
			}
			skipWs() {
				this.pos = this.findWsEnd(this.pos);
			}
			findWsEnd(e) {
				for (; e < this.str.length; e++) {
					let t = this.str.charCodeAt(e);
					if (t !== Ro && t !== Io && t !== Lo && t !== zo && t !== Fo) break;
				}
				return e;
			}
			substringToPos(e) {
				return this.str.substring(this.pos, this.pos = e);
			}
			eat(e) {
				this.charCode() !== e && this.error("Expect `" + String.fromCharCode(e) + "`"), this.pos++;
			}
			peek() {
				return this.pos < this.str.length ? this.str.charAt(this.pos++) : "";
			}
			error(e) {
				throw new No(e, this.str, this.pos);
			}
			scanSpaces() {
				return this.substringToPos(this.findWsEnd(this.pos));
			}
			scanWord() {
				let e = this.pos;
				for (; e < this.str.length; e++) {
					let t = this.str.charCodeAt(e);
					if (t >= 128 || Bo[t] === 0) break;
				}
				return this.pos === e && this.error("Expect a keyword"), this.substringToPos(e);
			}
			scanNumber() {
				let e = this.pos;
				for (; e < this.str.length; e++) {
					let t = this.str.charCodeAt(e);
					if (t < 48 || t > 57) break;
				}
				return this.pos === e && this.error("Expect a number"), this.substringToPos(e);
			}
			scanString() {
				let e = this.str.indexOf("'", this.pos + 1);
				return e === -1 && (this.pos = this.str.length, this.error("Expect an apostrophe")), this.substringToPos(e + 1);
			}
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/parse.js
function Uo(e) {
	let t = null, n = null;
	return e.eat(xs), e.skipWs(), t = e.scanNumber(e), e.skipWs(), e.charCode() === ms ? (e.pos++, e.skipWs(), e.charCode() !== Cs && (n = e.scanNumber(e), e.skipWs())) : n = t, e.eat(Cs), {
		min: Number(t),
		max: n ? Number(n) : 0
	};
}
function Wo(e) {
	let t = null, n = !1;
	switch (e.charCode()) {
		case fs:
			e.pos++, t = {
				min: 0,
				max: 0
			};
			break;
		case ps:
			e.pos++, t = {
				min: 1,
				max: 0
			};
			break;
		case vs:
			e.pos++, t = {
				min: 0,
				max: 1
			};
			break;
		case ss:
			e.pos++, n = !0, e.charCode() === xs ? t = Uo(e) : e.charCode() === vs ? (e.pos++, t = {
				min: 0,
				max: 0
			}) : t = {
				min: 1,
				max: 0
			};
			break;
		case xs:
			t = Uo(e);
			break;
		default: return null;
	}
	return {
		type: "Multiplier",
		comma: n,
		min: t.min,
		max: t.max,
		term: null
	};
}
function q(e, t) {
	let n = Wo(e);
	return n === null ? t : (n.term = t, e.charCode() === ss && e.charCodeAt(e.pos - 1) === ps || e.charCode() === vs && e.charCodeAt(e.pos - 1) === Cs ? q(e, n) : n);
}
function Go(e) {
	let t = e.peek();
	return t === "" ? null : q(e, {
		type: "Token",
		value: t
	});
}
function Ko(e) {
	let t;
	return e.eat(gs), e.eat(ls), t = e.scanWord(), e.eat(ls), e.eat(_s), q(e, {
		type: "Property",
		name: t
	});
}
function qo(e) {
	let t = null, n = null, r = 1;
	return e.eat(bs), e.charCode() === hs && (e.peek(), r = -1), r == -1 && e.charCode() === ws ? e.peek() : (t = r * Number(e.scanNumber(e)), e.isNameCharCode() && (t += e.scanWord())), e.skipWs(), e.eat(ms), e.skipWs(), e.charCode() === ws ? e.peek() : (r = 1, e.charCode() === hs && (e.peek(), r = -1), n = r * Number(e.scanNumber(e)), e.isNameCharCode() && (n += e.scanWord())), e.eat(J), {
		type: "Range",
		min: t,
		max: n
	};
}
function Jo(e) {
	let t, n = null;
	if (e.eat(gs), t = e.scanWord(), t === "boolean-expr") {
		e.eat(bs);
		let t = Zo(e, J);
		return e.eat(J), e.eat(_s), q(e, {
			type: "Boolean",
			term: t.terms.length === 1 ? t.terms[0] : t
		});
	}
	return e.charCode() === us && e.nextCharCode() === ds && (e.pos += 2, t += "()"), e.charCodeAt(e.findWsEnd(e.pos)) === bs && (e.skipWs(), n = qo(e)), e.eat(_s), q(e, {
		type: "Type",
		name: t,
		opts: n
	});
}
function Yo(e) {
	let t = e.scanWord();
	return e.charCode() === us ? (e.pos++, {
		type: "Function",
		name: t
	}) : q(e, {
		type: "Keyword",
		name: t
	});
}
function Xo(e, t) {
	function n(e, t) {
		return {
			type: "Group",
			terms: e,
			combinator: t,
			disallowEmpty: !1,
			explicit: !1
		};
	}
	let r;
	for (t = Object.keys(t).sort((e, t) => Ts[e] - Ts[t]); t.length > 0;) {
		r = t.shift();
		let i = 0, a = 0;
		for (; i < e.length; i++) {
			let t = e[i];
			t.type === "Combinator" && (t.value === r ? (a === -1 && (a = i - 1), e.splice(i, 1), i--) : (a !== -1 && i - a > 1 && (e.splice(a, i - a, n(e.slice(a, i), r)), i = a + 1), a = -1));
		}
		a !== -1 && t.length && e.splice(a, i - a, n(e.slice(a, i), r));
	}
	return r;
}
function Zo(e, t = -1) {
	let n = Object.create(null), r = [], i = null, a = e.pos, o = !1;
	for (; e.charCode() !== t;) {
		let t = o ? Zo(e, ds) : $o(e);
		if (!t) break;
		if (t.type !== "Spaces") {
			if (o) {
				if (t.terms.length === 0) {
					o = !1;
					continue;
				}
				if (t.combinator === " ") {
					for (; t.terms.length > 1;) n[" "] = !0, r.push({
						type: "Combinator",
						value: " "
					}, t.terms.shift());
					t = t.terms[0];
				}
			}
			t.type === "Combinator" ? ((i === null || i.type === "Combinator") && (e.pos = a, e.error("Unexpected combinator")), n[t.value] = !0) : i !== null && i.type !== "Combinator" && (n[" "] = !0, r.push({
				type: "Combinator",
				value: " "
			})), r.push(t), i = t, a = e.pos, o = t.type === "Function";
		}
	}
	return i !== null && i.type === "Combinator" && (e.pos -= a, e.error("Unexpected combinator")), {
		type: "Group",
		terms: r,
		combinator: Xo(r, n) || " ",
		disallowEmpty: !1,
		explicit: !1
	};
}
function Qo(e) {
	let t;
	return e.eat(bs), t = Zo(e, J), e.eat(J), t.explicit = !0, e.charCode() === os && (e.pos++, t.disallowEmpty = !0), t;
}
function $o(e) {
	let t = e.charCode();
	switch (t) {
		case J: break;
		case bs: return q(e, Qo(e));
		case gs: return e.nextCharCode() === ls ? Ko(e) : Jo(e);
		case Ss: return {
			type: "Combinator",
			value: e.substringToPos(e.pos + (e.nextCharCode() === Ss ? 2 : 1))
		};
		case cs: return e.pos++, e.eat(cs), {
			type: "Combinator",
			value: "&&"
		};
		case ms: return e.pos++, { type: "Comma" };
		case ls: return q(e, {
			type: "String",
			value: e.scanString()
		});
		case as:
		case ts:
		case ns:
		case is:
		case rs: return {
			type: "Spaces",
			value: e.scanSpaces()
		};
		case ys: return t = e.nextCharCode(), e.isNameCharCode(t) ? (e.pos++, {
			type: "AtKeyword",
			name: e.scanWord()
		}) : Go(e);
		case fs:
		case ps:
		case vs:
		case ss:
		case os: break;
		case xs:
			if (t = e.nextCharCode(), t < 48 || t > 57) return Go(e);
			break;
		default: return e.isNameCharCode(t) ? Yo(e) : Go(e);
	}
}
function es(e) {
	let t = new Vo(e), n = Zo(t);
	return t.pos !== e.length && t.error("Unexpected input"), n.terms.length === 1 && n.terms[0].type === "Group" ? n.terms[0] : n;
}
var ts, ns, rs, is, as, os, ss, cs, ls, us, ds, fs, ps, ms, hs, gs, _s, vs, ys, bs, J, xs, Ss, Cs, ws, Ts;
function Es() {
	return (Es = e((() => {
		Ho(), ts = 9, ns = 10, rs = 12, is = 13, as = 32, os = 33, ss = 35, cs = 38, ls = 39, us = 40, ds = 41, fs = 42, ps = 43, ms = 44, hs = 45, gs = 60, _s = 62, vs = 63, ys = 64, bs = 91, J = 93, xs = 123, Ss = 124, Cs = 125, ws = 8734, Ts = {
			" ": 1,
			"&&": 2,
			"||": 3,
			"|": 4
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/walk.js
function Ds(e) {
	return typeof e == "function" ? e : ks;
}
function Os(e, t, n) {
	function r(e) {
		switch (i.call(n, e), e.type) {
			case "Group":
				e.terms.forEach(r);
				break;
			case "Multiplier":
			case "Boolean":
				r(e.term);
				break;
			case "Type":
			case "Property":
			case "Keyword":
			case "AtKeyword":
			case "Function":
			case "String":
			case "Token":
			case "Comma": break;
			default: throw Error("Unknown type: " + e.type);
		}
		a.call(n, e);
	}
	let i = ks, a = ks;
	if (typeof t == "function" ? i = t : t && (i = Ds(t.enter), a = Ds(t.leave)), i === ks && a === ks) throw Error("Neither `enter` nor `leave` walker handler is set or both aren't a function");
	r(e, n);
}
var ks;
function As() {
	return (As = e((() => {
		ks = function() {};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/prepare-tokens.js
function js(e) {
	let t = [];
	return Ie(e, (n, r, i) => t.push({
		type: n,
		value: e.slice(r, i),
		node: null
	})), t;
}
function Ms(e, t) {
	return typeof e == "string" ? js(e) : t.generate(e, Ns);
}
var Ns;
function Ps() {
	return (Ps = e((() => {
		k(), Ns = { decorator(e) {
			let t = [], n = null;
			return {
				...e,
				node(t) {
					let r = n;
					n = t, e.node.call(this, t), n = r;
				},
				emit(e, r, i) {
					t.push({
						type: r,
						value: e,
						node: i ? null : n
					});
				},
				result() {
					return t;
				}
			};
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/match-graph.js
function Y(e, t, n) {
	return t === Z && n === Q || e === Z && t === Z && n === Z ? e : (e.type === "If" && e.else === Q && t === Z && (t = e.then, e = e.match), {
		type: "If",
		match: e,
		then: t,
		else: n
	});
}
function Fs(e) {
	return e.length > 2 && e.charCodeAt(e.length - 2) === Us && e.charCodeAt(e.length - 1) === Ws;
}
function Is(e) {
	return e.type === "Keyword" || e.type === "AtKeyword" || e.type === "Function" || e.type === "Type" && Fs(e.name);
}
function X(e, t = " ", n = !1) {
	return {
		type: "Group",
		terms: e,
		combinator: t,
		disallowEmpty: !1,
		explicit: n
	};
}
function Ls(e, t, n = /* @__PURE__ */ new Set()) {
	if (!n.has(e)) switch (n.add(e), e.type) {
		case "If":
			e.match = Ls(e.match, t, n), e.then = Ls(e.then, t, n), e.else = Ls(e.else, t, n);
			break;
		case "Type": return t[e.name] || e;
	}
	return e;
}
function Rs(e, t, n) {
	switch (e) {
		case " ": {
			let e = Z;
			for (let n = t.length - 1; n >= 0; n--) e = Y(t[n], e, Q);
			return e;
		}
		case "|": {
			let e = Q, n = null;
			for (let r = t.length - 1; r >= 0; r--) {
				let i = t[r];
				if (Is(i) && (n === null && r > 0 && Is(t[r - 1]) && (n = Object.create(null), e = Y({
					type: "Enum",
					map: n
				}, Z, e)), n !== null)) {
					let e = (Fs(i.name) ? i.name.slice(0, -1) : i.name).toLowerCase();
					if (!(e in n)) {
						n[e] = i;
						continue;
					}
				}
				n = null, e = Y(i, Z, e);
			}
			return e;
		}
		case "&&": {
			if (t.length > 5) return {
				type: "MatchOnce",
				terms: t,
				all: !0
			};
			let n = Q;
			for (let r = t.length - 1; r >= 0; r--) {
				let i = t[r], a;
				a = t.length > 1 ? Rs(e, t.filter(function(e) {
					return e !== i;
				}), !1) : Z, n = Y(i, a, n);
			}
			return n;
		}
		case "||": {
			if (t.length > 5) return {
				type: "MatchOnce",
				terms: t,
				all: !1
			};
			let r = n ? Z : Q;
			for (let n = t.length - 1; n >= 0; n--) {
				let i = t[n], a;
				a = t.length > 1 ? Rs(e, t.filter(function(e) {
					return e !== i;
				}), !0) : Z, r = Y(i, a, r);
			}
			return r;
		}
	}
}
function zs(e) {
	let t = Z, n = Bs(e.term);
	if (e.max === 0) n = Y(n, Hs, Q), t = Y(n, null, Q), t.then = Y(Z, Z, t), e.comma && (t.then.else = Y({
		type: "Comma",
		syntax: e
	}, t, Q));
	else for (let r = e.min || 1; r <= e.max; r++) e.comma && t !== Z && (t = Y({
		type: "Comma",
		syntax: e
	}, t, Q)), t = Y(n, Y(Z, Z, t), Q);
	if (e.min === 0) t = Y(Z, Z, t);
	else for (let r = 0; r < e.min - 1; r++) e.comma && t !== Z && (t = Y({
		type: "Comma",
		syntax: e
	}, t, Q)), t = Y(n, t, Q);
	return t;
}
function Bs(e) {
	if (typeof e == "function") return {
		type: "Generic",
		fn: e
	};
	switch (e.type) {
		case "Group": {
			let t = Rs(e.combinator, e.terms.map(Bs), !1);
			return e.disallowEmpty && (t = Y(t, Hs, Q)), t;
		}
		case "Multiplier": return zs(e);
		case "Boolean": {
			let t = Bs(e.term), n = Bs(X([X([{
				type: "Keyword",
				name: "not"
			}, {
				type: "Type",
				name: "!boolean-group"
			}]), X([{
				type: "Type",
				name: "!boolean-group"
			}, X([{
				type: "Multiplier",
				comma: !1,
				min: 0,
				max: 0,
				term: X([{
					type: "Keyword",
					name: "and"
				}, {
					type: "Type",
					name: "!boolean-group"
				}])
			}, {
				type: "Multiplier",
				comma: !1,
				min: 0,
				max: 0,
				term: X([{
					type: "Keyword",
					name: "or"
				}, {
					type: "Type",
					name: "!boolean-group"
				}])
			}], "|")])], "|")), r = Bs(X([
				{
					type: "Type",
					name: "!term"
				},
				X([
					{
						type: "Token",
						value: "("
					},
					{
						type: "Type",
						name: "!self"
					},
					{
						type: "Token",
						value: ")"
					}
				]),
				{
					type: "Type",
					name: "general-enclosed"
				}
			], "|"));
			return Ls(r, {
				"!term": t,
				"!self": n
			}), Ls(n, { "!boolean-group": r }), n;
		}
		case "Type":
		case "Property": return {
			type: e.type,
			name: e.name,
			syntax: e
		};
		case "Keyword": return {
			type: e.type,
			name: e.name.toLowerCase(),
			syntax: e
		};
		case "AtKeyword": return {
			type: e.type,
			name: "@" + e.name.toLowerCase(),
			syntax: e
		};
		case "Function": return {
			type: e.type,
			name: e.name.toLowerCase() + "(",
			syntax: e
		};
		case "String": return e.value.length === 3 ? {
			type: "Token",
			value: e.value.charAt(1),
			syntax: e
		} : {
			type: e.type,
			value: e.value.substr(1, e.value.length - 2).replace(/\\'/g, "'"),
			syntax: e
		};
		case "Token": return {
			type: e.type,
			value: e.value,
			syntax: e
		};
		case "Comma": return {
			type: e.type,
			syntax: e
		};
		default: throw Error("Unknown node type:", e.type);
	}
}
function Vs(e, t) {
	return typeof e == "string" && (e = es(e)), {
		type: "MatchGraph",
		match: Bs(e),
		syntax: t || null,
		source: e
	};
}
var Z, Q, Hs, Us, Ws;
function Gs() {
	return (Gs = e((() => {
		Es(), Z = { type: "Match" }, Q = { type: "Mismatch" }, Hs = { type: "DisallowEmpty" }, Us = 40, Ws = 41;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/match.js
function Ks(e) {
	let t = null, n = null, r = e;
	for (; r !== null;) n = r.prev, r.prev = t, t = r, r = n;
	return t;
}
function qs(e, t) {
	if (e.length !== t.length) return !1;
	for (let n = 0; n < e.length; n++) {
		let r = t.charCodeAt(n), i = e.charCodeAt(n);
		if (i >= 65 && i <= 90 && (i |= 32), i !== r) return !1;
	}
	return !0;
}
function Js(e) {
	return e.type === 9 && e.value !== "?";
}
function Ys(e) {
	return e === null || e.type === 18 || e.type === 2 || e.type === 21 || e.type === 19 || e.type === 23 || Js(e);
}
function Xs(e) {
	return e === null || e.type === 22 || e.type === 20 || e.type === 24 || e.type === 9 && e.value === "/";
}
function Zs(e, t, n) {
	function r() {
		do
			v++, _ = v < e.length ? e[v] : null;
		while (_ !== null && (_.type === 13 || _.type === 25));
	}
	function i(t) {
		let n = v + t;
		return n < e.length ? e[n] : null;
	}
	function a(e, t) {
		return {
			nextState: e,
			matchStack: b,
			syntaxStack: d,
			thenStack: f,
			tokenIndex: v,
			prev: t
		};
	}
	function o(e) {
		f = {
			nextState: e,
			matchStack: b,
			syntaxStack: d,
			prev: f
		};
	}
	function s(e) {
		p = a(e, p);
	}
	function c() {
		b = {
			type: tc,
			syntax: t.syntax,
			token: _,
			prev: b
		}, r(), m = null, v > y && (y = v);
	}
	function l() {
		d = {
			syntax: t.syntax,
			opts: t.syntax.opts || d !== null && d.opts || null,
			prev: d
		}, b = {
			type: nc,
			syntax: t.syntax,
			token: b.token,
			prev: b
		};
	}
	function u() {
		b = b.type === nc ? b.prev : {
			type: rc,
			syntax: d.syntax,
			token: b.token,
			prev: b
		}, d = d.prev;
	}
	let d = null, f = null, p = null, m = null, h = 0, g = null, _ = null, v = -1, y = 0, b = {
		type: ec,
		syntax: null,
		token: null,
		prev: null
	};
	for (r(); g === null && ++h < sc;) switch (t.type) {
		case "Match":
			if (f === null) {
				if (_ !== null && (v !== e.length - 1 || _.value !== "\\0" && _.value !== "\\9")) {
					t = Q;
					break;
				}
				g = ic;
				break;
			}
			if (t = f.nextState, t === Hs) {
				if (f.matchStack === b) {
					t = Q;
					break;
				}
				t = Z;
			}
			for (; f.syntaxStack !== d;) u();
			f = f.prev;
			break;
		case "Mismatch":
			if (m !== null && m !== !1) (p === null || v > p.tokenIndex) && (p = m, m = !1);
			else if (p === null) {
				g = ac;
				break;
			}
			t = p.nextState, f = p.thenStack, d = p.syntaxStack, b = p.matchStack, v = p.tokenIndex, _ = v < e.length ? e[v] : null, p = p.prev;
			break;
		case "MatchGraph":
			t = t.match;
			break;
		case "If":
			t.else !== Q && s(t.else), t.then !== Z && o(t.then), t = t.match;
			break;
		case "MatchOnce":
			t = {
				type: "MatchOnceBuffer",
				syntax: t,
				index: 0,
				mask: 0
			};
			break;
		case "MatchOnceBuffer": {
			let e = t.syntax.terms;
			if (t.index === e.length) {
				if (t.mask === 0 || t.syntax.all) {
					t = Q;
					break;
				}
				t = Z;
				break;
			}
			if (t.mask === (1 << e.length) - 1) {
				t = Z;
				break;
			}
			for (; t.index < e.length; t.index++) {
				let n = 1 << t.index;
				if ((t.mask & n) === 0) {
					s(t), o({
						type: "AddMatchOnce",
						syntax: t.syntax,
						mask: t.mask | n
					}), t = e[t.index++];
					break;
				}
			}
			break;
		}
		case "AddMatchOnce":
			t = {
				type: "MatchOnceBuffer",
				syntax: t.syntax,
				index: 0,
				mask: t.mask
			};
			break;
		case "Enum":
			if (_ !== null) {
				let e = _.value.toLowerCase();
				if (e.indexOf("\\") !== -1 && (e = e.replace(/\\[09].*$/, "")), $s.call(t.map, e)) {
					t = t.map[e];
					break;
				}
			}
			t = Q;
			break;
		case "Generic": {
			let e = d === null ? null : d.opts, n = v + Math.floor(t.fn(_, i, e));
			if (!isNaN(n) && n > v) {
				for (; v < n;) c();
				t = Z;
			} else t = Q;
			break;
		}
		case "Type":
		case "Property": {
			let e = t.type === "Type" ? "types" : "properties", r = $s.call(n, e) ? n[e][t.name] : null;
			if (!r || !r.match) throw Error("Bad syntax reference: " + (t.type === "Type" ? "<" + t.name + ">" : "<'" + t.name + "'>"));
			if (m !== !1 && _ !== null && t.type === "Type" && (t.name === "custom-ident" && _.type === 1 || t.name === "length" && _.value === "0")) {
				m === null && (m = a(t, p)), t = Q;
				break;
			}
			l(), t = r.matchRef || r.match;
			break;
		}
		case "Keyword": {
			let e = t.name;
			if (_ !== null) {
				let n = _.value;
				if (n.indexOf("\\") !== -1 && (n = n.replace(/\\[09].*$/, "")), qs(n, e)) {
					c(), t = Z;
					break;
				}
			}
			t = Q;
			break;
		}
		case "AtKeyword":
		case "Function":
			if (_ !== null && qs(_.value, t.name)) {
				c(), t = Z;
				break;
			}
			t = Q;
			break;
		case "Token":
			if (_ !== null && _.value === t.value) {
				c(), t = Z;
				break;
			}
			t = Q;
			break;
		case "Comma":
			_ !== null && _.type === 18 ? Ys(b.token) ? t = Q : (c(), t = Xs(_) ? Q : Z) : t = Ys(b.token) || Xs(_) ? Z : Q;
			break;
		case "String":
			let r = "", h = v;
			for (; h < e.length && r.length < t.value.length; h++) r += e[h].value;
			if (qs(r, t.value)) {
				for (; v < h;) c();
				t = Z;
			} else t = Q;
			break;
		default: throw Error("Unknown node type: " + t.type);
	}
	switch (cc += h, g) {
		case null:
			console.warn("[csstree-match] BREAK after 15000 iterations"), g = oc, b = null;
			break;
		case ic:
			for (; d !== null;) u();
			break;
		default: b = null;
	}
	return {
		tokens: e,
		reason: g,
		iterations: h,
		match: b,
		longestMatch: y
	};
}
function Qs(e, t, n) {
	let r = Zs(e, t, n || {});
	if (r.match === null) return r;
	let i = r.match, a = r.match = {
		syntax: t.syntax || null,
		match: []
	}, o = [a];
	for (i = Ks(i).prev; i !== null;) {
		switch (i.type) {
			case nc:
				a.match.push(a = {
					syntax: i.syntax,
					match: []
				}), o.push(a);
				break;
			case rc:
				o.pop(), a = o[o.length - 1];
				break;
			default: a.match.push({
				syntax: i.syntax || null,
				token: i.token.value,
				node: i.token.node
			});
		}
		i = i.prev;
	}
	return r;
}
var $s, ec, tc, nc, rc, ic, ac, oc, sc, cc;
function lc() {
	return (lc = e((() => {
		Gs(), {hasOwnProperty: $s} = Object.prototype, ec = 0, tc = 1, nc = 2, rc = 3, ic = "Match", ac = "Mismatch", oc = "Maximum iteration number exceeded (please fill an issue on https://github.com/csstree/csstree/issues)", sc = 15e3, cc = 0;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/trace.js
var uc = /* @__PURE__ */ t({
	getTrace: () => dc,
	isKeyword: () => mc,
	isProperty: () => pc,
	isType: () => fc
});
function dc(e) {
	function t(e) {
		return e === null ? !1 : e.type === "Type" || e.type === "Property" || e.type === "Keyword";
	}
	function n(i) {
		if (Array.isArray(i.match)) {
			for (let e = 0; e < i.match.length; e++) if (n(i.match[e])) return t(i.syntax) && r.unshift(i.syntax), !0;
		} else if (i.node === e) return r = t(i.syntax) ? [i.syntax] : [], !0;
		return !1;
	}
	let r = null;
	return this.matched !== null && n(this.matched), r;
}
function fc(e, t) {
	return hc(this, e, (e) => e.type === "Type" && e.name === t);
}
function pc(e, t) {
	return hc(this, e, (e) => e.type === "Property" && e.name === t);
}
function mc(e) {
	return hc(this, e, (e) => e.type === "Keyword");
}
function hc(e, t, n) {
	let r = dc.call(e, t);
	return r !== null && r.some(n);
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/search.js
function gc(e) {
	return "node" in e ? e.node : gc(e.match[0]);
}
function _c(e) {
	return "node" in e ? e.node : _c(e.match[e.match.length - 1]);
}
function vc(e, t, n, r, a) {
	function o(n) {
		if (n.syntax !== null && n.syntax.type === r && n.syntax.name === a) {
			let r = gc(n), a = _c(n);
			e.syntax.walk(t, function(e, t, n) {
				if (e === r) {
					let e = new i();
					do {
						if (e.appendData(t.data), t.data === a) break;
						t = t.next;
					} while (t !== null);
					s.push({
						parent: n,
						nodes: e
					});
				}
			});
		}
		Array.isArray(n.match) && n.match.forEach(o);
	}
	let s = [];
	return n.matched !== null && o(n.matched), s;
}
function yc() {
	return (yc = e((() => {
		a();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/structure.js
function bc(e) {
	return typeof e == "number" && isFinite(e) && Math.floor(e) === e && e >= 0;
}
function xc(e) {
	return !!e && bc(e.offset) && bc(e.line) && bc(e.column);
}
function Sc(e, t) {
	return function(n, r) {
		if (!n || n.constructor !== Object) return r(n, "Type of node should be an Object");
		for (let a in n) {
			let o = !0;
			if (Ec.call(n, a) !== !1) {
				if (a === "type") n.type !== e && r(n, "Wrong node type `" + n.type + "`, expected `" + e + "`");
				else if (a === "loc") {
					if (n.loc === null) continue;
					if (n.loc && n.loc.constructor === Object) {
						if (typeof n.loc.source != "string") a += ".source";
						else if (!xc(n.loc.start)) a += ".start";
						else if (!xc(n.loc.end)) a += ".end";
						else continue;
					}
					o = !1;
				} else if (t.hasOwnProperty(a)) {
					o = !1;
					for (let e = 0; !o && e < t[a].length; e++) {
						let r = t[a][e];
						switch (r) {
							case String:
								o = typeof n[a] == "string";
								break;
							case Boolean:
								o = typeof n[a] == "boolean";
								break;
							case null:
								o = n[a] === null;
								break;
							default: typeof r == "string" ? o = n[a] && n[a].type === r : Array.isArray(r) && (o = n[a] instanceof i);
						}
					}
				} else r(n, "Unknown field `" + a + "` for " + e + " node type");
				o || r(n, "Bad value for `" + e + "." + a + "`");
			}
		}
		for (let i in t) Ec.call(t, i) && Ec.call(n, i) === !1 && r(n, "Field `" + e + "." + i + "` is missed");
	};
}
function Cc(e, t) {
	let n = [];
	for (let r = 0; r < e.length; r++) {
		let i = e[r];
		if (i === String || i === Boolean) n.push(i.name.toLowerCase());
		else if (i === null) n.push("null");
		else if (typeof i == "string") n.push(i);
		else if (Array.isArray(i)) n.push("List<" + (Cc(i, t) || "any") + ">");
		else throw Error("Wrong value `" + i + "` in `" + t + "` structure definition");
	}
	return n.join(" | ");
}
function wc(e, t) {
	let n = t.structure, r = {
		type: String,
		loc: !0
	}, i = { type: "\"" + e + "\"" };
	for (let t in n) Ec.call(n, t) !== !1 && (i[t] = Cc(r[t] = Array.isArray(n[t]) ? n[t].slice() : [n[t]], e + "." + t));
	return {
		docs: i,
		check: Sc(e, r)
	};
}
function Tc(e) {
	let t = {};
	if (e.node) {
		for (let n in e.node) if (Ec.call(e.node, n)) {
			let r = e.node[n];
			if (r.structure) t[n] = wc(n, r);
			else throw Error("Missed `structure` field in `" + n + "` node type definition");
		}
	}
	return t;
}
var Ec;
function Dc() {
	return (Dc = e((() => {
		a(), {hasOwnProperty: Ec} = Object.prototype;
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/Lexer.js
function Oc(e, t, n) {
	let r = {};
	for (let i in e) e[i].syntax && (r[i] = n ? e[i].syntax : ha(e[i].syntax, { compact: t }));
	return r;
}
function kc(e, t, n) {
	let r = {};
	for (let [i, a] of Object.entries(e)) r[i] = {
		prelude: a.prelude && (n ? a.prelude.syntax : ha(a.prelude.syntax, { compact: t })),
		descriptors: a.descriptors && Oc(a.descriptors, t, n)
	};
	return r;
}
function Ac(e) {
	for (let t = 0; t < e.length; t++) if (e[t].value.toLowerCase() === "var(") return !0;
	return !1;
}
function jc(e) {
	let t = e.terms[0];
	return e.explicit === !1 && e.terms.length === 1 && t.type === "Multiplier" && t.comma === !0;
}
function $(e, t, n) {
	return {
		matched: e,
		iterations: n,
		error: t,
		...uc
	};
}
function Mc(e, t, n, r) {
	let i = Ms(n, e.syntax), a;
	return Ac(i) ? $(null, /* @__PURE__ */ Error("Matching for a tree with var() is not supported")) : (r && (a = Qs(i, e.cssWideKeywordsSyntax, e)), (!r || !a.match) && (a = Qs(i, t.match, e), !a.match) ? $(null, new xa(a.reason, t.syntax, n, a), a.iterations) : $(a.match, null, a.iterations));
}
var Nc;
function Pc() {
	return (Pc = e((() => {
		Sa(), wi(), wa(), So(), Mo(), Es(), As(), Ps(), Gs(), lc(), yc(), Dc(), Nc = class {
			constructor(e, t, n) {
				if (this.cssWideKeywords = Ca, this.syntax = t, this.generic = !1, this.units = { ...Co }, this.atrules = Object.create(null), this.properties = Object.create(null), this.types = Object.create(null), this.structure = n || Tc(e), e) {
					if (e.cssWideKeywords && (this.cssWideKeywords = e.cssWideKeywords), e.units) for (let t of Object.keys(Co)) Array.isArray(e.units[t]) && (this.units[t] = e.units[t]);
					if (e.types) for (let [t, n] of Object.entries(e.types)) this.addType_(t, n);
					if (e.generic) {
						this.generic = !0;
						for (let [e, t] of Object.entries(oo(this.units))) this.addType_(e, t);
					}
					if (e.atrules) for (let [t, n] of Object.entries(e.atrules)) this.addAtrule_(t, n);
					if (e.properties) for (let [t, n] of Object.entries(e.properties)) this.addProperty_(t, n);
				}
				this.cssWideKeywordsSyntax = Vs(this.cssWideKeywords.join(" |  "));
			}
			checkStructure(e) {
				function t(e, t) {
					r.push({
						node: e,
						message: t
					});
				}
				let n = this.structure, r = [];
				return this.syntax.walk(e, function(e) {
					n.hasOwnProperty(e.type) ? n[e.type].check(e, t) : t(e, "Unknown node type `" + e.type + "`");
				}), r.length ? r : !1;
			}
			createDescriptor(e, t, n, r = null) {
				let i = {
					type: t,
					name: n
				}, a = {
					type: t,
					name: n,
					parent: r,
					serializable: typeof e == "string" || e && typeof e.type == "string",
					syntax: null,
					match: null,
					matchRef: null
				};
				return typeof e == "function" ? a.match = Vs(e, i) : (typeof e == "string" ? Object.defineProperty(a, "syntax", { get() {
					return Object.defineProperty(a, "syntax", { value: es(e) }), a.syntax;
				} }) : a.syntax = e, Object.defineProperty(a, "match", { get() {
					return Object.defineProperty(a, "match", { value: Vs(a.syntax, i) }), a.match;
				} }), t === "Property" && Object.defineProperty(a, "matchRef", { get() {
					let e = a.syntax, t = jc(e) ? Vs({
						...e,
						terms: [e.terms[0].term]
					}, i) : null;
					return Object.defineProperty(a, "matchRef", { value: t }), t;
				} })), a;
			}
			addAtrule_(e, t) {
				t && (this.atrules[e] = {
					type: "Atrule",
					name: e,
					prelude: t.prelude ? this.createDescriptor(t.prelude, "AtrulePrelude", e) : null,
					descriptors: t.descriptors ? Object.keys(t.descriptors).reduce((n, r) => (n[r] = this.createDescriptor(t.descriptors[r], "AtruleDescriptor", r, e), n), Object.create(null)) : null
				});
			}
			addProperty_(e, t) {
				t && (this.properties[e] = this.createDescriptor(t, "Property", e));
			}
			addType_(e, t) {
				t && (this.types[e] = this.createDescriptor(t, "Type", e));
			}
			checkAtruleName(e) {
				if (!this.getAtrule(e)) return new ba("Unknown at-rule", "@" + e);
			}
			checkAtrulePrelude(e, t) {
				let n = this.checkAtruleName(e);
				if (n) return n;
				let r = this.getAtrule(e);
				if (!r.prelude && t) return /* @__PURE__ */ SyntaxError("At-rule `@" + e + "` should not contain a prelude");
				if (r.prelude && !t && !Mc(this, r.prelude, "", !1).matched) return /* @__PURE__ */ SyntaxError("At-rule `@" + e + "` should contain a prelude");
			}
			checkAtruleDescriptorName(e, t) {
				let n = this.checkAtruleName(e);
				if (n) return n;
				let r = this.getAtrule(e), i = Si(t);
				if (!r.descriptors) return /* @__PURE__ */ SyntaxError("At-rule `@" + e + "` has no known descriptors");
				if (!r.descriptors[i.name] && !r.descriptors[i.basename]) return new ba("Unknown at-rule descriptor", t);
			}
			checkPropertyName(e) {
				if (!this.getProperty(e)) return new ba("Unknown property", e);
			}
			matchAtrulePrelude(e, t) {
				let n = this.checkAtrulePrelude(e, t);
				if (n) return $(null, n);
				let r = this.getAtrule(e);
				return r.prelude ? Mc(this, r.prelude, t || "", !1) : $(null, null);
			}
			matchAtruleDescriptor(e, t, n) {
				let r = this.checkAtruleDescriptorName(e, t);
				if (r) return $(null, r);
				let i = this.getAtrule(e), a = Si(t);
				return Mc(this, i.descriptors[a.name] || i.descriptors[a.basename], n, !1);
			}
			matchDeclaration(e) {
				return e.type === "Declaration" ? this.matchProperty(e.property, e.value) : $(null, /* @__PURE__ */ Error("Not a Declaration node"));
			}
			matchProperty(e, t) {
				if (Ci(e).custom) return $(null, /* @__PURE__ */ Error("Lexer matching doesn't applicable for custom properties"));
				let n = this.checkPropertyName(e);
				return n ? $(null, n) : Mc(this, this.getProperty(e), t, !0);
			}
			matchType(e, t) {
				let n = this.getType(e);
				return n ? Mc(this, n, t, !1) : $(null, new ba("Unknown type", e));
			}
			match(e, t) {
				return typeof e != "string" && (!e || !e.type) ? $(null, new ba("Bad syntax")) : (typeof e != "string" && e.match || (e = this.createDescriptor(e, "Type", "anonymous")), Mc(this, e, t, !1));
			}
			findValueFragments(e, t, n, r) {
				return vc(this, t, this.matchProperty(e, t), n, r);
			}
			findDeclarationValueFragments(e, t, n) {
				return vc(this, e.value, this.matchDeclaration(e), t, n);
			}
			findAllFragments(e, t, n) {
				let r = [];
				return this.syntax.walk(e, {
					visit: "Declaration",
					enter: (e) => {
						r.push.apply(r, this.findDeclarationValueFragments(e, t, n));
					}
				}), r;
			}
			getAtrule(e, t = !0) {
				let n = Si(e);
				return (n.vendor && t ? this.atrules[n.name] || this.atrules[n.basename] : this.atrules[n.name]) || null;
			}
			getAtrulePrelude(e, t = !0) {
				let n = this.getAtrule(e, t);
				return n && n.prelude || null;
			}
			getAtruleDescriptor(e, t) {
				return this.atrules.hasOwnProperty(e) && this.atrules.declarators && this.atrules[e].declarators[t] || null;
			}
			getProperty(e, t = !0) {
				let n = Ci(e);
				return (n.vendor && t ? this.properties[n.name] || this.properties[n.basename] : this.properties[n.name]) || null;
			}
			getType(e) {
				return hasOwnProperty.call(this.types, e) ? this.types[e] : null;
			}
			validate() {
				function e(e, t) {
					return t ? `<${e}>` : `<'${e}'>`;
				}
				function t(a, o, s, c) {
					if (s.has(o)) return s.get(o);
					s.set(o, !1), c.syntax !== null && Os(c.syntax, function(c) {
						if (c.type !== "Type" && c.type !== "Property") return;
						let l = c.type === "Type" ? a.types : a.properties, u = c.type === "Type" ? r : i;
						hasOwnProperty.call(l, c.name) ? t(a, c.name, u, l[c.name]) && (n.push(`${e(o, s === r)} used broken syntax definition ${e(c.name, c.type === "Type")}`), s.set(o, !0)) : (n.push(`${e(o, s === r)} used missed syntax definition ${e(c.name, c.type === "Type")}`), s.set(o, !0));
					}, this);
				}
				let n = [], r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map();
				for (let e in this.types) t(this, e, r, this.types[e]);
				for (let e in this.properties) t(this, e, i, this.properties[e]);
				let a = [...r.keys()].filter((e) => r.get(e)), o = [...i.keys()].filter((e) => i.get(e));
				return a.length || o.length ? {
					errors: n,
					types: a,
					properties: o
				} : null;
			}
			dump(e, t) {
				return {
					generic: this.generic,
					cssWideKeywords: this.cssWideKeywords,
					units: this.units,
					types: Oc(this.types, !t, e),
					properties: Oc(this.properties, !t, e),
					atrules: kc(this.atrules, !t, e)
				};
			}
			toString() {
				return JSON.stringify(this.dump());
			}
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/config/mix.js
function Fc(e, t) {
	return typeof t == "string" && /^\s*\|/.test(t) ? typeof e == "string" ? e + t : t.replace(/^\s*\|\s*/, "") : t || null;
}
function Ic(e, t) {
	let n = Object.create(null);
	for (let r of Object.keys(e)) t.includes(r) && (n[r] = e[r]);
	return n;
}
function Lc(e, t, n) {
	let r = { ...e };
	for (let [e, i] of Object.entries(t)) r[e] = {
		...r[e],
		...n ? Ic(i, n) : i
	};
	return r;
}
function Rc(e, t) {
	let n = { ...e };
	for (let [r, i] of Object.entries(t)) switch (r) {
		case "generic":
			n[r] = !!i;
			break;
		case "cssWideKeywords":
			n[r] = e[r] ? [...e[r], ...i] : i || [];
			break;
		case "units":
			n[r] = { ...e[r] };
			for (let [e, t] of Object.entries(i)) n[r][e] = Array.isArray(t) ? t : [];
			break;
		case "atrules":
			n[r] = { ...e[r] };
			for (let [e, t] of Object.entries(i)) {
				let i = n[r][e] || {}, a = n[r][e] = {
					prelude: i.prelude || null,
					descriptors: { ...i.descriptors }
				};
				if (t) {
					a.prelude = t.prelude ? Fc(a.prelude, t.prelude) : a.prelude || null;
					for (let [e, n] of Object.entries(t.descriptors || {})) a.descriptors[e] = n ? Fc(a.descriptors[e], n) : null;
					Object.keys(a.descriptors).length || (a.descriptors = null);
				}
			}
			break;
		case "types":
		case "properties":
			n[r] = { ...e[r] };
			for (let [e, t] of Object.entries(i)) n[r][e] = Fc(n[r][e], t);
			break;
		case "parseContext":
			n[r] = {
				...e[r],
				...i
			};
			break;
		case "scope":
		case "features":
			n[r] = Lc(e[r], i);
			break;
		case "atrule":
		case "pseudo":
			n[r] = Lc(e[r], i, ["parse"]);
			break;
		case "node": n[r] = Lc(e[r], i, [
			"name",
			"structure",
			"parse",
			"generate",
			"walkContext"
		]);
	}
	return n;
}
function zc() {
	return (zc = e((() => {})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/create.js
function Bc(e) {
	let t = He(e), n = oa(e), r = Yi(e), { fromPlainObject: i, toPlainObject: a } = Qi(n), o = {
		lexer: null,
		createLexer: (e) => new Nc(e, o, o.lexer.structure),
		tokenize: Ie,
		parse: t,
		generate: r,
		walk: n,
		find: n.find,
		findLast: n.findLast,
		findAll: n.findAll,
		fromPlainObject: i,
		toPlainObject: a,
		fork(t) {
			let n = Rc({}, e);
			return Bc(typeof t == "function" ? t(n) : Rc(n, t));
		}
	};
	return o.lexer = new Nc({
		generic: e.generic,
		cssWideKeywords: e.cssWideKeywords,
		units: e.units,
		types: e.types,
		atrules: e.atrules,
		properties: e.properties,
		node: e.node
	}, o), o;
}
var Vc;
function Hc() {
	return (Hc = e((() => {
		k(), Xe(), Zi(), $i(), la(), Pc(), zc(), Vc = (e) => Bc(Rc({}, e));
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/dist/data.js
var Uc;
function Wc() {
	return (Wc = e((() => {
		Uc = {
			generic: !0,
			cssWideKeywords: [
				"initial",
				"inherit",
				"unset",
				"revert",
				"revert-layer"
			],
			units: {
				angle: [
					"deg",
					"grad",
					"rad",
					"turn"
				],
				decibel: ["db"],
				flex: ["fr"],
				frequency: ["hz", "khz"],
				length: /* @__PURE__ */ "cm.mm.q.in.pt.pc.px.em.rem.ex.rex.cap.rcap.ch.rch.ic.ric.lh.rlh.vw.svw.lvw.dvw.vh.svh.lvh.dvh.vi.svi.lvi.dvi.vb.svb.lvb.dvb.vmin.svmin.lvmin.dvmin.vmax.svmax.lvmax.dvmax.cqw.cqh.cqi.cqb.cqmin.cqmax".split("."),
				resolution: [
					"dpi",
					"dpcm",
					"dppx",
					"x"
				],
				semitones: ["st"],
				time: ["s", "ms"]
			},
			types: {
				"abs()": "abs( <calc-sum> )",
				"absolute-size": "xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large",
				"acos()": "acos( <calc-sum> )",
				"alpha-value": "<number>|<percentage>",
				"an+b": "odd|even|<integer>|<n-dimension>|'+'? † n|-n|<ndashdigit-dimension>|'+'? † <ndashdigit-ident>|<dashndashdigit-ident>|<n-dimension> <signed-integer>|'+'? † n <signed-integer>|-n <signed-integer>|<ndash-dimension> <signless-integer>|'+'? † n- <signless-integer>|-n- <signless-integer>|<n-dimension> ['+'|'-'] <signless-integer>|'+'? † n ['+'|'-'] <signless-integer>|-n ['+'|'-'] <signless-integer>",
				"anchor()": "anchor( <anchor-name>?&&<anchor-side> , <length-percentage>? )",
				"anchor-name": "<dashed-ident>",
				"anchor-side": "inside|outside|top|left|right|bottom|start|end|self-start|self-end|<percentage>|center",
				"anchor-size": "width|height|block|inline|self-block|self-inline",
				"anchor-size()": "anchor-size( [<anchor-name>||<anchor-size>]? , <length-percentage>? )",
				"angle-percentage": "<angle>|<percentage>",
				"angular-color-hint": "<angle-percentage>|<zero>",
				"angular-color-stop": "<color> <color-stop-angle>?",
				"angular-color-stop-list": "<angular-color-stop> , [<angular-color-hint>? , <angular-color-stop>]#?",
				"animateable-feature": "scroll-position|contents|<custom-ident>",
				"animation-action": "none|play|play-once|play-forwards|play-backwards|pause|reset|replay",
				"asin()": "asin( <calc-sum> )",
				"atan()": "atan( <calc-sum> )",
				"atan2()": "atan2( <calc-sum> , <calc-sum> )",
				attachment: "scroll|fixed|local",
				"attr()": "attr( <attr-name> <attr-type>? , <declaration-value>? )",
				"attr-matcher": "['~'|'|'|'^'|'$'|'*']? '='",
				"attr-modifier": "i|s",
				"attr-type": "type( <syntax> )|raw-string|number|<attr-unit>",
				"attribute-selector": "'[' <wq-name> ']'|'[' <wq-name> <attr-matcher> [<string-token>|<ident-token>] <attr-modifier>? ']'",
				"auto-repeat": "repeat( [auto-fill|auto-fit] , [<line-names>? <fixed-size>]+ <line-names>? )",
				"auto-track-list": "[<line-names>? [<fixed-size>|<fixed-repeat>]]* <line-names>? <auto-repeat> [<line-names>? [<fixed-size>|<fixed-repeat>]]* <line-names>?",
				axis: "block|inline|x|y",
				"baseline-position": "[first|last]? baseline",
				"basic-shape": "<inset()>|<xywh()>|<rect()>|<circle()>|<ellipse()>|<polygon()>|<path()>",
				"basic-shape-rect": "<inset()>|<rect()>|<xywh()>",
				"bg-clip": "<visual-box>|border-area|text",
				"bg-image": "<image>|none",
				"bg-layer": "<bg-image>||<bg-position> [/ <bg-size>]?||<repeat-style>||<attachment>||<visual-box>||<visual-box>",
				"bg-position": "[[left|center|right|top|bottom|<length-percentage>]|[left|center|right|<length-percentage>] [top|center|bottom|<length-percentage>]|[center|[left|right] <length-percentage>?]&&[center|[top|bottom] <length-percentage>?]]",
				"bg-size": "[<length-percentage [0,∞]>|auto]{1,2}|cover|contain",
				"blend-mode": "normal|multiply|screen|overlay|darken|lighten|color-dodge|color-burn|hard-light|soft-light|difference|exclusion|hue|saturation|color|luminosity",
				"blur()": "blur( <length>? )",
				"brightness()": "brightness( [<number>|<percentage>]? )",
				"calc()": "calc( <calc-sum> )",
				"calc-constant": "e|pi|infinity|-infinity|NaN",
				"calc-product": "<calc-value> ['*' <calc-value>|'/' <number>]*",
				"calc-size()": "calc-size( <calc-size-basis> , <calc-sum> )",
				"calc-size-basis": "<intrinsic-size-keyword>|<calc-size()>|any|<calc-sum>",
				"calc-sum": "<calc-product> [['+'|'-'] <calc-product>]*",
				"calc-value": "<number>|<dimension>|<percentage>|<calc-constant>|( <calc-sum> )",
				"cf-final-image": "<image>|<color>",
				"cf-mixing-image": "<percentage>?&&<image>",
				"circle()": "circle( <radial-size>? [at <position>]? )",
				"clamp()": "clamp( <calc-sum>#{3} )",
				"class-selector": "'.' <ident-token>",
				"clip-source": "<url>",
				color: "<color-base>|currentColor|<system-color>|<device-cmyk()>|<light-dark()>|<-non-standard-color>",
				"color()": "color( <colorspace-params> [/ [<alpha-value>|none]]? )",
				"color-base": "<hex-color>|<color-function>|<named-color>|<color-mix()>|transparent",
				"color-function": "<rgb()>|<rgba()>|<hsl()>|<hsla()>|<hwb()>|<lab()>|<lch()>|<oklab()>|<oklch()>|<color()>",
				"color-interpolation-method": "in [<rectangular-color-space>|<polar-color-space> <hue-interpolation-method>?|<custom-color-space>]",
				"color-mix()": "color-mix( <color-interpolation-method> , [<color>&&<percentage [0,100]>?]#{2} )",
				"color-stop": "<color-stop-length>|<color-stop-angle>",
				"color-stop-angle": "[<angle-percentage>|<zero>]{1,2}",
				"color-stop-length": "<length-percentage>{1,2}",
				"color-stop-list": "<linear-color-stop> , [<linear-color-hint>? , <linear-color-stop>]#?",
				"colorspace-params": "[<predefined-rgb-params>|<xyz-params>]",
				combinator: "'>'|'+'|'~'|['|' '|']",
				"common-lig-values": "[common-ligatures|no-common-ligatures]",
				"compat-auto": "searchfield|textarea|checkbox|radio|menulist|listbox|meter|progress-bar|button",
				"compat-special": "textfield|menulist-button",
				"complex-selector": "<complex-selector-unit> [<combinator>? <complex-selector-unit>]*",
				"complex-selector-list": "<complex-selector>#",
				"composite-style": "clear|copy|source-over|source-in|source-out|source-atop|destination-over|destination-in|destination-out|destination-atop|xor",
				"compositing-operator": "add|subtract|intersect|exclude",
				"compound-selector": "[<type-selector>? <subclass-selector>*]!",
				"compound-selector-list": "<compound-selector>#",
				"conic-gradient()": "conic-gradient( [<conic-gradient-syntax>] )",
				"conic-gradient-syntax": "[[[from [<angle>|<zero>]]? [at <position>]?]||<color-interpolation-method>]? , <angular-color-stop-list>",
				"container-condition": "not <query-in-parens>|<query-in-parens> [[and <query-in-parens>]*|[or <query-in-parens>]*]",
				"container-name": "<custom-ident>",
				"container-query": "not <query-in-parens>|<query-in-parens> [[and <query-in-parens>]*|[or <query-in-parens>]*]",
				"content-distribution": "space-between|space-around|space-evenly|stretch",
				"content-list": "[<string>|contents|<image>|<counter>|<quote>|<target>|<leader()>|<attr()>]+",
				"content-position": "center|start|end|flex-start|flex-end",
				"content-replacement": "<image>",
				"contextual-alt-values": "[contextual|no-contextual]",
				"contrast()": "contrast( [<number>|<percentage>]? )",
				"coord-box": "content-box|padding-box|border-box|fill-box|stroke-box|view-box",
				"corner-shape-value": "round|scoop|bevel|notch|square|squircle|<superellipse()>",
				"cos()": "cos( <calc-sum> )",
				counter: "<counter()>|<counters()>",
				"counter()": "counter( <counter-name> , <counter-style>? )",
				"counter-name": "<custom-ident>",
				"counter-style": "<counter-style-name>|symbols( )",
				"counter-style-name": "<custom-ident>",
				"counters()": "counters( <counter-name> , <string> , <counter-style>? )",
				"cross-fade()": "cross-fade( <cf-mixing-image> , <cf-final-image>? )",
				"cubic-bezier()": "cubic-bezier( [<number [0,1]> , <number>]#{2} )",
				"cubic-bezier-easing-function": "ease|ease-in|ease-out|ease-in-out|cubic-bezier( <number [0,1]> , <number> , <number [0,1]> , <number> )",
				"cursor-predefined": "auto|default|none|context-menu|help|pointer|progress|wait|cell|crosshair|text|vertical-text|alias|copy|move|no-drop|not-allowed|e-resize|n-resize|ne-resize|nw-resize|s-resize|se-resize|sw-resize|w-resize|ew-resize|ns-resize|nesw-resize|nwse-resize|col-resize|row-resize|all-scroll|zoom-in|zoom-out|grab|grabbing",
				"custom-color-space": "<dashed-ident>",
				"custom-params": "<dashed-ident> [<number>|<percentage>|none]+",
				dasharray: "[[<length-percentage>|<number>]+]#",
				"dashndashdigit-ident": "<ident-token>",
				"deprecated-system-color": "ActiveBorder|ActiveCaption|AppWorkspace|Background|ButtonHighlight|ButtonShadow|CaptionText|InactiveBorder|InactiveCaption|InactiveCaptionText|InfoBackground|InfoText|Menu|MenuText|Scrollbar|ThreeDDarkShadow|ThreeDFace|ThreeDHighlight|ThreeDLightShadow|ThreeDShadow|Window|WindowFrame|WindowText",
				"discretionary-lig-values": "[discretionary-ligatures|no-discretionary-ligatures]",
				"display-box": "contents|none",
				"display-inside": "flow|flow-root|table|flex|grid|ruby",
				"display-internal": "table-row-group|table-header-group|table-footer-group|table-row|table-cell|table-column-group|table-column|table-caption|ruby-base|ruby-text|ruby-base-container|ruby-text-container",
				"display-legacy": "inline-block|inline-list-item|inline-table|inline-flex|inline-grid",
				"display-listitem": "<display-outside>?&&[flow|flow-root]?&&list-item",
				"display-outside": "block|inline|run-in",
				"drop-shadow()": "drop-shadow( [<color>?&&<length>{2,3}] )",
				"dynamic-range-limit-mix()": "dynamic-range-limit-mix( [<'dynamic-range-limit'>&&<percentage [0,100]>]#{2,} )",
				"easing-function": "<linear-easing-function>|<cubic-bezier-easing-function>|<step-easing-function>",
				"east-asian-variant-values": "[jis78|jis83|jis90|jis04|simplified|traditional]",
				"east-asian-width-values": "[full-width|proportional-width]",
				"element()": "element( <custom-ident> , [first|start|last|first-except]? )|element( <id-selector> )",
				"ellipse()": "ellipse( <radial-size>? [at <position>]? )",
				"env()": "env( <custom-ident> , <declaration-value>? )",
				"exp()": "exp( <calc-sum> )",
				"explicit-track-list": "[<line-names>? <track-size>]+ <line-names>?",
				"family-name": "<string>|<custom-ident>+",
				"feature-tag-value": "<string> [<integer>|on|off]?",
				"feature-type": "@stylistic|@historical-forms|@styleset|@character-variant|@swash|@ornaments|@annotation",
				"feature-value-block": "<feature-type> '{' <feature-value-declaration-list> '}'",
				"feature-value-block-list": "<feature-value-block>+",
				"feature-value-declaration": "<custom-ident> : <integer>+ ;",
				"feature-value-declaration-list": "<feature-value-declaration>",
				"feature-value-name": "<custom-ident>",
				"filter-function": "<blur()>|<brightness()>|<contrast()>|<drop-shadow()>|<grayscale()>|<hue-rotate()>|<invert()>|<opacity()>|<saturate()>|<sepia()>",
				"filter-value-list": "[<filter-function>|<url>]+",
				"final-bg-layer": "<bg-image>||<bg-position> [/ <bg-size>]?||<repeat-style>||<attachment>||<visual-box>||<visual-box>||<'background-color'>",
				"fit-content()": "fit-content( <length-percentage [0,∞]> )",
				"fixed-breadth": "<length-percentage>",
				"fixed-repeat": "repeat( [<integer [1,∞]>] , [<line-names>? <fixed-size>]+ <line-names>? )",
				"fixed-size": "<fixed-breadth>|minmax( <fixed-breadth> , <track-breadth> )|minmax( <inflexible-breadth> , <fixed-breadth> )",
				"font-stretch-absolute": "normal|ultra-condensed|extra-condensed|condensed|semi-condensed|semi-expanded|expanded|extra-expanded|ultra-expanded|<percentage>",
				"font-variant-css2": "normal|small-caps",
				"font-weight-absolute": "normal|bold|<number [1,1000]>",
				"font-width-css3": "normal|ultra-condensed|extra-condensed|condensed|semi-condensed|semi-expanded|expanded|extra-expanded|ultra-expanded",
				"form-control-identifier": "select",
				"frequency-percentage": "<frequency>|<percentage>",
				"generic-complete": "serif|sans-serif|system-ui|cursive|fantasy|math|monospace",
				"general-enclosed": "[<function-token> <any-value>? )]|[( <any-value>? )]",
				"generic-family": "<generic-script-specific>|<generic-complete>|<generic-incomplete>|<-non-standard-generic-family>",
				"generic-incomplete": "ui-serif|ui-sans-serif|ui-monospace|ui-rounded",
				"geometry-box": "<shape-box>|fill-box|stroke-box|view-box",
				gradient: "<linear-gradient()>|<repeating-linear-gradient()>|<radial-gradient()>|<repeating-radial-gradient()>|<conic-gradient()>|<repeating-conic-gradient()>|<-legacy-gradient>",
				"grayscale()": "grayscale( [<number>|<percentage>]? )",
				"grid-line": "auto|<custom-ident>|[<integer>&&<custom-ident>?]|[span&&[<integer>||<custom-ident>]]",
				"historical-lig-values": "[historical-ligatures|no-historical-ligatures]",
				"hsl()": "hsl( <hue> , <percentage> , <percentage> , <alpha-value>? )|hsl( [<hue>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
				"hsla()": "hsla( <hue> , <percentage> , <percentage> , <alpha-value>? )|hsla( [<hue>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
				hue: "<number>|<angle>",
				"hue-interpolation-method": "[shorter|longer|increasing|decreasing] hue",
				"hue-rotate()": "hue-rotate( [<angle>|<zero>]? )",
				"hwb()": "hwb( [<hue>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
				"hypot()": "hypot( <calc-sum># )",
				image: "<url>|<image()>|<image-set()>|<element()>|<paint()>|<cross-fade()>|<gradient>",
				"image()": "image( <image-tags>? [<image-src>? , <color>?]! )",
				"image-set()": "image-set( <image-set-option># )",
				"image-set-option": "[<image>|<string>] [<resolution>||type( <string> )]",
				"image-src": "<url>|<string>",
				"image-tags": "ltr|rtl",
				"inflexible-breadth": "<length-percentage>|min-content|max-content|auto",
				"inset()": "inset( <length-percentage>{1,4} [round <'border-radius'>]? )",
				"invert()": "invert( [<number>|<percentage>]? )",
				"keyframe-block": "<keyframe-selector># { <declaration-list> }",
				"keyframe-selector": "from|to|<percentage [0,100]>|<timeline-range-name> <percentage>",
				"keyframes-name": "<custom-ident>|<string>",
				"lab()": "lab( [<percentage>|<number>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
				"layer()": "layer( <layer-name> )",
				"layer-name": "<ident> ['.' <ident>]*",
				"lch()": "lch( [<percentage>|<number>|none] [<percentage>|<number>|none] [<hue>|none] [/ [<alpha-value>|none]]? )",
				"leader()": "leader( <leader-type> )",
				"leader-type": "dotted|solid|space|<string>",
				"length-percentage": "<length>|<percentage>",
				"light-dark()": "light-dark( <color> , <color> )",
				"line-name-list": "[<line-names>|<name-repeat>]+",
				"line-names": "'[' <custom-ident>* ']'",
				"line-style": "none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset",
				"line-width": "<length>|thin|medium|thick",
				"linear()": "linear( [<number>&&<percentage>{0,2}]# )",
				"linear-color-hint": "<length-percentage>",
				"linear-color-stop": "<color> <color-stop-length>?",
				"linear-easing-function": "linear|<linear()>",
				"linear-gradient()": "linear-gradient( [<linear-gradient-syntax>] )",
				"linear-gradient-syntax": "[[<angle>|<zero>|to <side-or-corner>]||<color-interpolation-method>]? , <color-stop-list>",
				"log()": "log( <calc-sum> , <calc-sum>? )",
				"mask-layer": "<mask-reference>||<position> [/ <bg-size>]?||<repeat-style>||<geometry-box>||[<geometry-box>|no-clip]||<compositing-operator>||<masking-mode>",
				"mask-position": "[<length-percentage>|left|center|right] [<length-percentage>|top|center|bottom]?",
				"mask-reference": "none|<image>|<mask-source>",
				"mask-source": "<url>",
				"masking-mode": "alpha|luminance|match-source",
				"matrix()": "matrix( <number>#{6} )",
				"matrix3d()": "matrix3d( <number>#{16} )",
				"max()": "max( <calc-sum># )",
				"media-and": "<media-in-parens> [and <media-in-parens>]+",
				"media-condition": "<media-not>|<media-and>|<media-or>|<media-in-parens>",
				"media-condition-without-or": "<media-not>|<media-and>|<media-in-parens>",
				"media-feature": "( [<mf-plain>|<mf-boolean>|<mf-range>] )",
				"media-in-parens": "( <media-condition> )|<media-feature>|<general-enclosed>",
				"media-not": "not <media-in-parens>",
				"media-or": "<media-in-parens> [or <media-in-parens>]+",
				"media-query": "<media-condition>|[not|only]? <media-type> [and <media-condition-without-or>]?",
				"media-query-list": "<media-query>#",
				"media-type": "<ident>",
				"mf-boolean": "<mf-name>",
				"mf-name": "<ident>",
				"mf-plain": "<mf-name> : <mf-value>",
				"mf-range": "<mf-name> ['<'|'>']? '='? <mf-value>|<mf-value> ['<'|'>']? '='? <mf-name>|<mf-value> '<' '='? <mf-name> '<' '='? <mf-value>|<mf-value> '>' '='? <mf-name> '>' '='? <mf-value>",
				"mf-value": "<number>|<dimension>|<ident>|<ratio>",
				"min()": "min( <calc-sum># )",
				"minmax()": "minmax( [<length-percentage>|min-content|max-content|auto] , [<length-percentage>|<flex>|min-content|max-content|auto] )",
				"mod()": "mod( <calc-sum> , <calc-sum> )",
				"n-dimension": "<dimension-token>",
				"name-repeat": "repeat( [<integer [1,∞]>|auto-fill] , <line-names>+ )",
				"named-color": "aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen",
				"namespace-prefix": "<ident>",
				"ndash-dimension": "<dimension-token>",
				"ndashdigit-dimension": "<dimension-token>",
				"ndashdigit-ident": "<ident-token>",
				"ns-prefix": "[<ident-token>|'*']? '|'",
				"number-percentage": "<number>|<percentage>",
				"numeric-figure-values": "[lining-nums|oldstyle-nums]",
				"numeric-fraction-values": "[diagonal-fractions|stacked-fractions]",
				"numeric-spacing-values": "[proportional-nums|tabular-nums]",
				"offset-path": "<ray()>|<url>|<basic-shape>",
				"oklab()": "oklab( [<percentage>|<number>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
				"oklch()": "oklch( [<percentage>|<number>|none] [<percentage>|<number>|none] [<hue>|none] [/ [<alpha-value>|none]]? )",
				"opacity()": "opacity( [<number>|<percentage>]? )",
				"opacity-value": "<number>|<percentage>",
				"outline-line-style": "none|dotted|dashed|solid|double|groove|ridge|inset|outset",
				"outline-radius": "<length>|<percentage>",
				"overflow-position": "unsafe|safe",
				"page-body": "<declaration>? [; <page-body>]?|<page-margin-box> <page-body>",
				"page-margin-box": "<page-margin-box-type> '{' <declaration-list> '}'",
				"page-margin-box-type": "@top-left-corner|@top-left|@top-center|@top-right|@top-right-corner|@bottom-left-corner|@bottom-left|@bottom-center|@bottom-right|@bottom-right-corner|@left-top|@left-middle|@left-bottom|@right-top|@right-middle|@right-bottom",
				"page-selector": "<pseudo-page>+|<ident> <pseudo-page>*",
				"page-selector-list": "[<page-selector>#]?",
				"page-size": "A5|A4|A3|B5|B4|JIS-B5|JIS-B4|letter|legal|ledger",
				paint: "none|<color>|<url> [none|<color>]?|context-fill|context-stroke",
				"paint()": "paint( <ident> , <declaration-value>? )",
				"paint-box": "<visual-box>|fill-box|stroke-box",
				"palette-identifier": "<dashed-ident>",
				"palette-mix()": "palette-mix( <color-interpolation-method> , [[normal|light|dark|<palette-identifier>|<palette-mix()>]&&<percentage [0,100]>?]#{2} )",
				"path()": "path( <'fill-rule'>? , <string> )",
				"perspective()": "perspective( [<length [0,∞]>|none] )",
				"polar-color-space": "hsl|hwb|lch|oklch",
				"polygon()": "polygon( <'fill-rule'>? , [<length-percentage> <length-percentage>]# )",
				position: "[[left|center|right]||[top|center|bottom]|[left|center|right|<length-percentage>] [top|center|bottom|<length-percentage>]?|[[left|right] <length-percentage>]&&[[top|bottom] <length-percentage>]]",
				"position-area": "[[left|center|right|span-left|span-right|x-start|x-end|span-x-start|span-x-end|x-self-start|x-self-end|span-x-self-start|span-x-self-end|span-all]||[top|center|bottom|span-top|span-bottom|y-start|y-end|span-y-start|span-y-end|y-self-start|y-self-end|span-y-self-start|span-y-self-end|span-all]|[block-start|center|block-end|span-block-start|span-block-end|span-all]||[inline-start|center|inline-end|span-inline-start|span-inline-end|span-all]|[self-block-start|center|self-block-end|span-self-block-start|span-self-block-end|span-all]||[self-inline-start|center|self-inline-end|span-self-inline-start|span-self-inline-end|span-all]|[start|center|end|span-start|span-end|span-all]{1,2}|[self-start|center|self-end|span-self-start|span-self-end|span-all]{1,2}]",
				"pow()": "pow( <calc-sum> , <calc-sum> )",
				"predefined-rgb": "srgb|srgb-linear|display-p3|display-p3-linear|a98-rgb|prophoto-rgb|rec2020",
				"predefined-rgb-params": "<predefined-rgb> [<number>|<percentage>|none]{3}",
				"pseudo-class-selector": "':' <ident-token>|':' <function-token> <any-value> ')'",
				"pseudo-element-selector": "':' <pseudo-class-selector>|<legacy-pseudo-element-selector>",
				"pseudo-page": ": [left|right|first|blank]",
				"query-in-parens": "( <container-condition> )|( <size-feature> )|style( <style-query> )|<general-enclosed>",
				quote: "open-quote|close-quote|no-open-quote|no-close-quote",
				"radial-extent": "closest-corner|closest-side|farthest-corner|farthest-side",
				"radial-gradient()": "radial-gradient( [<radial-gradient-syntax>] )",
				"radial-gradient-syntax": "[[[<radial-shape>||<radial-size>]? [at <position>]?]||<color-interpolation-method>]? , <color-stop-list>",
				"radial-shape": "circle|ellipse",
				"radial-size": "<radial-extent>|<length [0,∞]>|<length-percentage [0,∞]>{2}",
				ratio: "<number [0,∞]> [/ <number [0,∞]>]?",
				"ray()": "ray( <angle>&&<ray-size>?&&contain?&&[at <position>]? )",
				"ray-size": "closest-side|closest-corner|farthest-side|farthest-corner|sides",
				"rect()": "rect( [<length-percentage>|auto]{4} [round <'border-radius'>]? )",
				"rectangular-color-space": "srgb|srgb-linear|display-p3|display-p3-linear|a98-rgb|prophoto-rgb|rec2020|lab|oklab|xyz|xyz-d50|xyz-d65",
				"relative-selector": "<combinator>? <complex-selector>",
				"relative-selector-list": "<relative-selector>#",
				"relative-size": "larger|smaller",
				"rem()": "rem( <calc-sum> , <calc-sum> )",
				"repeat-style": "repeat-x|repeat-y|[repeat|space|round|no-repeat]{1,2}",
				"repeating-conic-gradient()": "repeating-conic-gradient( [<conic-gradient-syntax>] )",
				"repeating-linear-gradient()": "repeating-linear-gradient( [<linear-gradient-syntax>] )",
				"repeating-radial-gradient()": "repeating-radial-gradient( [<radial-gradient-syntax>] )",
				"reversed-counter-name": "reversed( <counter-name> )",
				"rgb()": "rgb( <percentage>#{3} , <alpha-value>? )|rgb( <number>#{3} , <alpha-value>? )|rgb( [<number>|<percentage>|none]{3} [/ [<alpha-value>|none]]? )",
				"rgba()": "rgba( <percentage>#{3} , <alpha-value>? )|rgba( <number>#{3} , <alpha-value>? )|rgba( [<number>|<percentage>|none]{3} [/ [<alpha-value>|none]]? )",
				"rotate()": "rotate( [<angle>|<zero>] )",
				"rotate3d()": "rotate3d( <number> , <number> , <number> , [<angle>|<zero>] )",
				"rotateX()": "rotateX( [<angle>|<zero>] )",
				"rotateY()": "rotateY( [<angle>|<zero>] )",
				"rotateZ()": "rotateZ( [<angle>|<zero>] )",
				"round()": "round( <rounding-strategy>? , <calc-sum> , <calc-sum> )",
				"rounding-strategy": "nearest|up|down|to-zero",
				"saturate()": "saturate( [<number>|<percentage>]? )",
				"scale()": "scale( [<number>|<percentage>]#{1,2} )",
				"scale3d()": "scale3d( [<number>|<percentage>]#{3} )",
				"scaleX()": "scaleX( [<number>|<percentage>] )",
				"scaleY()": "scaleY( [<number>|<percentage>] )",
				"scaleZ()": "scaleZ( [<number>|<percentage>] )",
				"scope-end": "<forgiving-selector-list>",
				"scope-start": "<forgiving-selector-list>",
				"scroll()": "scroll( [<scroller>||<axis>]? )",
				scroller: "root|nearest|self",
				"scroll-state-feature": "<media-query-list>",
				"scroll-state-in-parens": "( <scroll-state-query> )|( <scroll-state-feature> )|<general-enclosed>",
				"scroll-state-query": "not <scroll-state-in-parens>|<scroll-state-in-parens> [[and <scroll-state-in-parens>]*|[or <scroll-state-in-parens>]*]|<scroll-state-feature>",
				"selector-list": "<complex-selector-list>",
				"self-position": "center|start|end|self-start|self-end|flex-start|flex-end",
				"sepia()": "sepia( [<number>|<percentage>]? )",
				shadow: "inset?&&<length>{2,4}&&<color>?",
				"shadow-t": "[<length>{2,3}&&<color>?]",
				shape: "rect( <top> , <right> , <bottom> , <left> )|rect( <top> <right> <bottom> <left> )",
				"shape-box": "<visual-box>|margin-box",
				"side-or-corner": "[left|right]||[top|bottom]",
				"sign()": "sign( <calc-sum> )",
				"signed-integer": "<number-token>",
				"signless-integer": "<number-token>",
				"sin()": "sin( <calc-sum> )",
				"single-animation": "<'animation-duration'>||<easing-function>||<'animation-delay'>||<single-animation-iteration-count>||<single-animation-direction>||<single-animation-fill-mode>||<single-animation-play-state>||[none|<keyframes-name>]||<single-animation-timeline>",
				"single-animation-composition": "replace|add|accumulate",
				"single-animation-direction": "normal|reverse|alternate|alternate-reverse",
				"single-animation-fill-mode": "none|forwards|backwards|both",
				"single-animation-iteration-count": "infinite|<number>",
				"single-animation-play-state": "running|paused",
				"single-animation-timeline": "auto|none|<dashed-ident>|<scroll()>|<view()>",
				"single-transition": "[none|<single-transition-property>]||<time>||<easing-function>||<time>||<transition-behavior-value>",
				"single-transition-property": "all|<custom-ident>",
				size: "closest-side|farthest-side|closest-corner|farthest-corner|<length>|<length-percentage>{2}",
				"size-feature": "<mf-plain>|<mf-boolean>|<mf-range>",
				"skew()": "skew( [<angle>|<zero>] , [<angle>|<zero>]? )",
				"skewX()": "skewX( [<angle>|<zero>] )",
				"skewY()": "skewY( [<angle>|<zero>] )",
				"sqrt()": "sqrt( <calc-sum> )",
				"step-position": "jump-start|jump-end|jump-none|jump-both|start|end",
				"step-easing-function": "step-start|step-end|<steps()>",
				"steps()": "steps( <integer> , <step-position>? )",
				"style-feature": "<declaration>",
				"style-in-parens": "( <style-condition> )|( <style-feature> )|<general-enclosed>",
				"style-query": "<style-condition>|<style-feature>",
				"subclass-selector": "<id-selector>|<class-selector>|<attribute-selector>|<pseudo-class-selector>",
				"superellipse()": "superellipse( [<number>|infinity|-infinity] )",
				"supports-condition": "not <supports-in-parens>|<supports-in-parens> [and <supports-in-parens>]*|<supports-in-parens> [or <supports-in-parens>]*",
				"supports-decl": "( <declaration> )",
				"supports-feature": "<supports-decl>|<supports-selector-fn>",
				"supports-in-parens": "( <supports-condition> )|<supports-feature>|<general-enclosed>",
				"supports-selector-fn": "selector( <complex-selector> )",
				symbol: "<string>|<image>|<custom-ident>",
				"symbols()": "symbols( <symbols-type>? [<string>|<image>]+ )",
				"symbols-type": "cyclic|numeric|alphabetic|symbolic|fixed",
				"system-color": "AccentColor|AccentColorText|ActiveText|ButtonBorder|ButtonFace|ButtonText|Canvas|CanvasText|Field|FieldText|GrayText|Highlight|HighlightText|LinkText|Mark|MarkText|SelectedItem|SelectedItemText|VisitedText",
				"system-family-name": "caption|icon|menu|message-box|small-caption|status-bar",
				"tan()": "tan( <calc-sum> )",
				target: "<target-counter()>|<target-counters()>|<target-text()>",
				"target-counter()": "target-counter( [<string>|<url>] , <custom-ident> , <counter-style>? )",
				"target-counters()": "target-counters( [<string>|<url>] , <custom-ident> , <string> , <counter-style>? )",
				"target-text()": "target-text( [<string>|<url>] , [content|before|after|first-letter]? )",
				"text-edge": "[text|cap|ex|ideographic|ideographic-ink] [text|alphabetic|ideographic|ideographic-ink]?",
				"time-percentage": "<time>|<percentage>",
				"timeline-range-name": "cover|contain|entry|exit|entry-crossing|exit-crossing",
				"track-breadth": "<length-percentage>|<flex>|min-content|max-content|auto",
				"track-list": "[<line-names>? [<track-size>|<track-repeat>]]+ <line-names>?",
				"track-repeat": "repeat( [<integer [1,∞]>] , [<line-names>? <track-size>]+ <line-names>? )",
				"track-size": "<track-breadth>|minmax( <inflexible-breadth> , <track-breadth> )|fit-content( <length-percentage> )",
				"transform-function": "<matrix()>|<translate()>|<translateX()>|<translateY()>|<scale()>|<scaleX()>|<scaleY()>|<rotate()>|<skew()>|<skewX()>|<skewY()>|<matrix3d()>|<translate3d()>|<translateZ()>|<scale3d()>|<scaleZ()>|<rotate3d()>|<rotateX()>|<rotateY()>|<rotateZ()>|<perspective()>",
				"transform-list": "<transform-function>+",
				"transition-behavior-value": "normal|allow-discrete",
				"translate()": "translate( <length-percentage> , <length-percentage>? )",
				"translate3d()": "translate3d( <length-percentage> , <length-percentage> , <length> )",
				"translateX()": "translateX( <length-percentage> )",
				"translateY()": "translateY( <length-percentage> )",
				"translateZ()": "translateZ( <length> )",
				"try-size": "most-width|most-height|most-block-size|most-inline-size",
				"try-tactic": "flip-block||flip-inline||flip-start",
				"type-or-unit": "string|color|url|integer|number|length|angle|time|frequency|cap|ch|em|ex|ic|lh|rlh|rem|vb|vi|vw|vh|vmin|vmax|mm|Q|cm|in|pt|pc|px|deg|grad|rad|turn|ms|s|Hz|kHz|%",
				"type-selector": "<wq-name>|<ns-prefix>? '*'",
				"var()": "var( <custom-property-name> , <declaration-value>? )",
				"view()": "view( [<axis>||<'view-timeline-inset'>]? )",
				"viewport-length": "auto|<length-percentage>",
				"visual-box": "content-box|padding-box|border-box",
				"wq-name": "<ns-prefix>? <ident-token>",
				"xywh()": "xywh( <length-percentage>{2} <length-percentage [0,∞]>{2} [round <'border-radius'>]? )",
				xyz: "xyz|xyz-d50|xyz-d65",
				"xyz-params": "<xyz-space> [<number>|<percentage>|none]{3}",
				"-legacy-gradient": "<-webkit-gradient()>|<-legacy-linear-gradient>|<-legacy-repeating-linear-gradient>|<-legacy-radial-gradient>|<-legacy-repeating-radial-gradient>",
				"-legacy-linear-gradient": "-moz-linear-gradient( <-legacy-linear-gradient-arguments> )|-webkit-linear-gradient( <-legacy-linear-gradient-arguments> )|-o-linear-gradient( <-legacy-linear-gradient-arguments> )",
				"-legacy-repeating-linear-gradient": "-moz-repeating-linear-gradient( <-legacy-linear-gradient-arguments> )|-webkit-repeating-linear-gradient( <-legacy-linear-gradient-arguments> )|-o-repeating-linear-gradient( <-legacy-linear-gradient-arguments> )",
				"-legacy-linear-gradient-arguments": "[<angle>|<side-or-corner>]? , <color-stop-list>",
				"-legacy-radial-gradient": "-moz-radial-gradient( <-legacy-radial-gradient-arguments> )|-webkit-radial-gradient( <-legacy-radial-gradient-arguments> )|-o-radial-gradient( <-legacy-radial-gradient-arguments> )",
				"-legacy-repeating-radial-gradient": "-moz-repeating-radial-gradient( <-legacy-radial-gradient-arguments> )|-webkit-repeating-radial-gradient( <-legacy-radial-gradient-arguments> )|-o-repeating-radial-gradient( <-legacy-radial-gradient-arguments> )",
				"-legacy-radial-gradient-arguments": "[<position> ,]? [[[<-legacy-radial-gradient-shape>||<-legacy-radial-gradient-size>]|[<length>|<percentage>]{2}] ,]? <color-stop-list>",
				"-legacy-radial-gradient-size": "closest-side|closest-corner|farthest-side|farthest-corner|contain|cover",
				"-legacy-radial-gradient-shape": "circle|ellipse",
				"-non-standard-font": "-apple-system-body|-apple-system-headline|-apple-system-subheadline|-apple-system-caption1|-apple-system-caption2|-apple-system-footnote|-apple-system-short-body|-apple-system-short-headline|-apple-system-short-subheadline|-apple-system-short-caption1|-apple-system-short-footnote|-apple-system-tall-body",
				"-non-standard-color": "-moz-ButtonDefault|-moz-ButtonHoverFace|-moz-ButtonHoverText|-moz-CellHighlight|-moz-CellHighlightText|-moz-Combobox|-moz-ComboboxText|-moz-Dialog|-moz-DialogText|-moz-dragtargetzone|-moz-EvenTreeRow|-moz-Field|-moz-FieldText|-moz-html-CellHighlight|-moz-html-CellHighlightText|-moz-mac-accentdarkestshadow|-moz-mac-accentdarkshadow|-moz-mac-accentface|-moz-mac-accentlightesthighlight|-moz-mac-accentlightshadow|-moz-mac-accentregularhighlight|-moz-mac-accentregularshadow|-moz-mac-chrome-active|-moz-mac-chrome-inactive|-moz-mac-focusring|-moz-mac-menuselect|-moz-mac-menushadow|-moz-mac-menutextselect|-moz-MenuHover|-moz-MenuHoverText|-moz-MenuBarText|-moz-MenuBarHoverText|-moz-nativehyperlinktext|-moz-OddTreeRow|-moz-win-communicationstext|-moz-win-mediatext|-moz-activehyperlinktext|-moz-default-background-color|-moz-default-color|-moz-hyperlinktext|-moz-visitedhyperlinktext|-webkit-activelink|-webkit-focus-ring-color|-webkit-link|-webkit-text",
				"-non-standard-image-rendering": "optimize-contrast|-moz-crisp-edges|-o-crisp-edges|-webkit-optimize-contrast",
				"-non-standard-overflow": "overlay|-moz-scrollbars-none|-moz-scrollbars-horizontal|-moz-scrollbars-vertical|-moz-hidden-unscrollable",
				"-non-standard-size": "intrinsic|min-intrinsic|-webkit-fill-available|-webkit-fit-content|-webkit-min-content|-webkit-max-content|-moz-available|-moz-fit-content|-moz-min-content|-moz-max-content",
				"-webkit-gradient()": "-webkit-gradient( <-webkit-gradient-type> , <-webkit-gradient-point> [, <-webkit-gradient-point>|, <-webkit-gradient-radius> , <-webkit-gradient-point>] [, <-webkit-gradient-radius>]? [, <-webkit-gradient-color-stop>]* )",
				"-webkit-gradient-color-stop": "from( <color> )|color-stop( [<number-zero-one>|<percentage>] , <color> )|to( <color> )",
				"-webkit-gradient-point": "[left|center|right|<length-percentage>] [top|center|bottom|<length-percentage>]",
				"-webkit-gradient-radius": "<length>|<percentage>",
				"-webkit-gradient-type": "linear|radial",
				"-webkit-mask-box-repeat": "repeat|stretch|round",
				"-ms-filter-function-list": "<-ms-filter-function>+",
				"-ms-filter-function": "<-ms-filter-function-progid>|<-ms-filter-function-legacy>",
				"-ms-filter-function-progid": "'progid:' [<ident-token> '.']* [<ident-token>|<function-token> <any-value>? )]",
				"-ms-filter-function-legacy": "<ident-token>|<function-token> <any-value>? )",
				age: "child|young|old",
				"attr-name": "<wq-name>",
				"attr-fallback": "<any-value>",
				autospace: "no-autospace|[ideograph-alpha||ideograph-numeric||punctuation]||[insert|replace]",
				bottom: "<length>|auto",
				"generic-voice": "[<age>? <gender> <integer>?]",
				gender: "male|female|neutral",
				"generic-script-specific": "generic( kai )|generic( fangsong )|generic( nastaliq )",
				"-non-standard-generic-family": "-apple-system|BlinkMacSystemFont",
				"intrinsic-size-keyword": "min-content|max-content|fit-content",
				left: "<length>|auto",
				"device-cmyk()": "<legacy-device-cmyk-syntax>|<modern-device-cmyk-syntax>",
				"legacy-device-cmyk-syntax": "device-cmyk( <number>#{4} )",
				"modern-device-cmyk-syntax": "device-cmyk( <cmyk-component>{4} [/ [<alpha-value>|none]]? )",
				"cmyk-component": "<number>|<percentage>|none",
				"color-space": "<rectangular-color-space>|<polar-color-space>|<custom-color-space>",
				right: "<length>|auto",
				"forgiving-selector-list": "<complex-real-selector-list>",
				"forgiving-relative-selector-list": "<relative-real-selector-list>",
				"complex-real-selector-list": "<complex-real-selector>#",
				"simple-selector-list": "<simple-selector>#",
				"relative-real-selector-list": "<relative-real-selector>#",
				"complex-selector-unit": "[<compound-selector>? <pseudo-compound-selector>*]!",
				"complex-real-selector": "<compound-selector> [<combinator>? <compound-selector>]*",
				"relative-real-selector": "<combinator>? <complex-real-selector>",
				"pseudo-compound-selector": "<pseudo-element-selector> <pseudo-class-selector>*",
				"simple-selector": "<type-selector>|<subclass-selector>",
				"legacy-pseudo-element-selector": "':' [before|after|first-line|first-letter]",
				"svg-length": "<percentage>|<length>|<number>",
				"svg-writing-mode": "lr-tb|rl-tb|tb-rl|lr|rl|tb",
				top: "<length>|auto",
				x: "<number>",
				y: "<number>",
				declaration: "<ident-token> : <declaration-value>? ['!' important]?",
				"declaration-list": "[<declaration>? ';']* <declaration>?",
				url: "url( <string> <url-modifier>* )|<url-token>",
				"url-modifier": "<ident>|<function-token> <any-value> )",
				"number-zero-one": "<number [0,1]>",
				"number-one-or-greater": "<number [1,∞]>",
				"xyz-space": "xyz|xyz-d50|xyz-d65",
				"style-condition": "not <style-in-parens>|<style-in-parens> [[and <style-in-parens>]*|[or <style-in-parens>]*]",
				"-non-standard-display": "-ms-inline-flexbox|-ms-grid|-ms-inline-grid|-webkit-flex|-webkit-inline-flex|-webkit-box|-webkit-inline-box|-moz-inline-stack|-moz-box|-moz-inline-box",
				"inset-area": "[[left|center|right|span-left|span-right|x-start|x-end|span-x-start|span-x-end|x-self-start|x-self-end|span-x-self-start|span-x-self-end|span-all]||[top|center|bottom|span-top|span-bottom|y-start|y-end|span-y-start|span-y-end|y-self-start|y-self-end|span-y-self-start|span-y-self-end|span-all]|[block-start|center|block-end|span-block-start|span-block-end|span-all]||[inline-start|center|inline-end|span-inline-start|span-inline-end|span-all]|[self-block-start|self-block-end|span-self-block-start|span-self-block-end|span-all]||[self-inline-start|self-inline-end|span-self-inline-start|span-self-inline-end|span-all]|[start|center|end|span-start|span-end|span-all]{1,2}|[self-start|center|self-end|span-self-start|span-self-end|span-all]{1,2}]",
				syntax: "'*'|<syntax-component> [<syntax-combinator> <syntax-component>]*|<syntax-string>",
				"syntax-component": "<syntax-single-component> <syntax-multiplier>?|'<' transform-list '>'",
				"syntax-single-component": "'<' <syntax-type-name> '>'|<ident>",
				"syntax-type-name": "angle|color|custom-ident|image|integer|length|length-percentage|number|percentage|resolution|string|time|url|transform-function",
				"syntax-combinator": "'|'",
				"syntax-multiplier": "'#'|'+'",
				"syntax-string": "<string>"
			},
			properties: {
				"--*": "<declaration-value>",
				"-ms-accelerator": "false|true",
				"-ms-block-progression": "tb|rl|bt|lr",
				"-ms-content-zoom-chaining": "none|chained",
				"-ms-content-zoom-limit": "<'-ms-content-zoom-limit-min'> <'-ms-content-zoom-limit-max'>",
				"-ms-content-zoom-limit-max": "<percentage>",
				"-ms-content-zoom-limit-min": "<percentage>",
				"-ms-content-zoom-snap": "<'-ms-content-zoom-snap-type'>||<'-ms-content-zoom-snap-points'>",
				"-ms-content-zoom-snap-points": "snapInterval( <percentage> , <percentage> )|snapList( <percentage># )",
				"-ms-content-zoom-snap-type": "none|proximity|mandatory",
				"-ms-content-zooming": "none|zoom",
				"-ms-filter": "<string>",
				"-ms-flow-from": "[none|<custom-ident>]#",
				"-ms-flow-into": "[none|<custom-ident>]#",
				"-ms-grid-columns": "none|<track-list>|<auto-track-list>",
				"-ms-grid-rows": "none|<track-list>|<auto-track-list>",
				"-ms-high-contrast-adjust": "auto|none",
				"-ms-hyphenate-limit-chars": "auto|<integer>{1,3}",
				"-ms-hyphenate-limit-lines": "no-limit|<integer>",
				"-ms-hyphenate-limit-zone": "<percentage>|<length>",
				"-ms-ime-align": "auto|after",
				"-ms-overflow-style": "auto|none|scrollbar|-ms-autohiding-scrollbar",
				"-ms-scroll-chaining": "chained|none",
				"-ms-scroll-limit": "<'-ms-scroll-limit-x-min'> <'-ms-scroll-limit-y-min'> <'-ms-scroll-limit-x-max'> <'-ms-scroll-limit-y-max'>",
				"-ms-scroll-limit-x-max": "auto|<length>",
				"-ms-scroll-limit-x-min": "<length>",
				"-ms-scroll-limit-y-max": "auto|<length>",
				"-ms-scroll-limit-y-min": "<length>",
				"-ms-scroll-rails": "none|railed",
				"-ms-scroll-snap-points-x": "snapInterval( <length-percentage> , <length-percentage> )|snapList( <length-percentage># )",
				"-ms-scroll-snap-points-y": "snapInterval( <length-percentage> , <length-percentage> )|snapList( <length-percentage># )",
				"-ms-scroll-snap-type": "none|proximity|mandatory",
				"-ms-scroll-snap-x": "<'-ms-scroll-snap-type'> <'-ms-scroll-snap-points-x'>",
				"-ms-scroll-snap-y": "<'-ms-scroll-snap-type'> <'-ms-scroll-snap-points-y'>",
				"-ms-scroll-translation": "none|vertical-to-horizontal",
				"-ms-scrollbar-3dlight-color": "<color>",
				"-ms-scrollbar-arrow-color": "<color>",
				"-ms-scrollbar-base-color": "<color>",
				"-ms-scrollbar-darkshadow-color": "<color>",
				"-ms-scrollbar-face-color": "<color>",
				"-ms-scrollbar-highlight-color": "<color>",
				"-ms-scrollbar-shadow-color": "<color>",
				"-ms-scrollbar-track-color": "<color>",
				"-ms-text-autospace": "none|ideograph-alpha|ideograph-numeric|ideograph-parenthesis|ideograph-space",
				"-ms-touch-select": "grippers|none",
				"-ms-user-select": "none|element|text",
				"-ms-wrap-flow": "auto|both|start|end|maximum|clear",
				"-ms-wrap-margin": "<length>",
				"-ms-wrap-through": "wrap|none",
				"-moz-appearance": "none|button|button-arrow-down|button-arrow-next|button-arrow-previous|button-arrow-up|button-bevel|button-focus|caret|checkbox|checkbox-container|checkbox-label|checkmenuitem|dualbutton|groupbox|listbox|listitem|menuarrow|menubar|menucheckbox|menuimage|menuitem|menuitemtext|menulist|menulist-button|menulist-text|menulist-textfield|menupopup|menuradio|menuseparator|meterbar|meterchunk|progressbar|progressbar-vertical|progresschunk|progresschunk-vertical|radio|radio-container|radio-label|radiomenuitem|range|range-thumb|resizer|resizerpanel|scale-horizontal|scalethumbend|scalethumb-horizontal|scalethumbstart|scalethumbtick|scalethumb-vertical|scale-vertical|scrollbarbutton-down|scrollbarbutton-left|scrollbarbutton-right|scrollbarbutton-up|scrollbarthumb-horizontal|scrollbarthumb-vertical|scrollbartrack-horizontal|scrollbartrack-vertical|searchfield|separator|sheet|spinner|spinner-downbutton|spinner-textfield|spinner-upbutton|splitter|statusbar|statusbarpanel|tab|tabpanel|tabpanels|tab-scroll-arrow-back|tab-scroll-arrow-forward|textfield|textfield-multiline|toolbar|toolbarbutton|toolbarbutton-dropdown|toolbargripper|toolbox|tooltip|treeheader|treeheadercell|treeheadersortarrow|treeitem|treeline|treetwisty|treetwistyopen|treeview|-moz-mac-unified-toolbar|-moz-win-borderless-glass|-moz-win-browsertabbar-toolbox|-moz-win-communicationstext|-moz-win-communications-toolbox|-moz-win-exclude-glass|-moz-win-glass|-moz-win-mediatext|-moz-win-media-toolbox|-moz-window-button-box|-moz-window-button-box-maximized|-moz-window-button-close|-moz-window-button-maximize|-moz-window-button-minimize|-moz-window-button-restore|-moz-window-frame-bottom|-moz-window-frame-left|-moz-window-frame-right|-moz-window-titlebar|-moz-window-titlebar-maximized",
				"-moz-binding": "<url>|none",
				"-moz-border-bottom-colors": "<color>+|none",
				"-moz-border-left-colors": "<color>+|none",
				"-moz-border-right-colors": "<color>+|none",
				"-moz-border-top-colors": "<color>+|none",
				"-moz-context-properties": "none|[fill|fill-opacity|stroke|stroke-opacity]#",
				"-moz-float-edge": "border-box|content-box|margin-box|padding-box",
				"-moz-force-broken-image-icon": "0|1",
				"-moz-orient": "inline|block|horizontal|vertical",
				"-moz-outline-radius": "<outline-radius>{1,4} [/ <outline-radius>{1,4}]?",
				"-moz-outline-radius-bottomleft": "<outline-radius>",
				"-moz-outline-radius-bottomright": "<outline-radius>",
				"-moz-outline-radius-topleft": "<outline-radius>",
				"-moz-outline-radius-topright": "<outline-radius>",
				"-moz-stack-sizing": "ignore|stretch-to-fit",
				"-moz-text-blink": "none|blink",
				"-moz-user-focus": "ignore|normal|select-after|select-before|select-menu|select-same|select-all|none",
				"-moz-user-input": "auto|none|enabled|disabled",
				"-moz-user-modify": "read-only|read-write|write-only",
				"-moz-window-dragging": "drag|no-drag",
				"-moz-window-shadow": "default|menu|tooltip|sheet|none",
				"-webkit-appearance": "none|button|button-bevel|caps-lock-indicator|caret|checkbox|default-button|inner-spin-button|listbox|listitem|media-controls-background|media-controls-fullscreen-background|media-current-time-display|media-enter-fullscreen-button|media-exit-fullscreen-button|media-fullscreen-button|media-mute-button|media-overlay-play-button|media-play-button|media-seek-back-button|media-seek-forward-button|media-slider|media-sliderthumb|media-time-remaining-display|media-toggle-closed-captions-button|media-volume-slider|media-volume-slider-container|media-volume-sliderthumb|menulist|menulist-button|menulist-text|menulist-textfield|meter|progress-bar|progress-bar-value|push-button|radio|scrollbarbutton-down|scrollbarbutton-left|scrollbarbutton-right|scrollbarbutton-up|scrollbargripper-horizontal|scrollbargripper-vertical|scrollbarthumb-horizontal|scrollbarthumb-vertical|scrollbartrack-horizontal|scrollbartrack-vertical|searchfield|searchfield-cancel-button|searchfield-decoration|searchfield-results-button|searchfield-results-decoration|slider-horizontal|slider-vertical|sliderthumb-horizontal|sliderthumb-vertical|square-button|textarea|textfield|-apple-pay-button",
				"-webkit-border-before": "<'border-width'>||<'border-style'>||<color>",
				"-webkit-border-before-color": "<color>",
				"-webkit-border-before-style": "<'border-style'>",
				"-webkit-border-before-width": "<'border-width'>",
				"-webkit-box-reflect": "[above|below|right|left]? <length>? <image>?",
				"-webkit-line-clamp": "none|<integer>",
				"-webkit-mask": "[<mask-reference>||<position> [/ <bg-size>]?||<repeat-style>||[<visual-box>|border|padding|content|text]||[<visual-box>|border|padding|content]]#",
				"-webkit-mask-attachment": "<attachment>#",
				"-webkit-mask-clip": "[<coord-box>|no-clip|border|padding|content|text]#",
				"-webkit-mask-composite": "<composite-style>#",
				"-webkit-mask-image": "<mask-reference>#",
				"-webkit-mask-origin": "[<coord-box>|border|padding|content]#",
				"-webkit-mask-position": "<position>#",
				"-webkit-mask-position-x": "[<length-percentage>|left|center|right]#",
				"-webkit-mask-position-y": "[<length-percentage>|top|center|bottom]#",
				"-webkit-mask-repeat": "<repeat-style>#",
				"-webkit-mask-repeat-x": "repeat|no-repeat|space|round",
				"-webkit-mask-repeat-y": "repeat|no-repeat|space|round",
				"-webkit-mask-size": "<bg-size>#",
				"-webkit-overflow-scrolling": "auto|touch",
				"-webkit-tap-highlight-color": "<color>",
				"-webkit-text-fill-color": "<color>",
				"-webkit-text-stroke": "<length>||<color>",
				"-webkit-text-stroke-color": "<color>",
				"-webkit-text-stroke-width": "<length>",
				"-webkit-touch-callout": "default|none",
				"-webkit-user-modify": "read-only|read-write|read-write-plaintext-only",
				"-webkit-user-select": "auto|none|text|all",
				"accent-color": "auto|<color>",
				"align-content": "normal|<baseline-position>|<content-distribution>|<overflow-position>? <content-position>",
				"align-items": "normal|stretch|<baseline-position>|[<overflow-position>? <self-position>]|anchor-center",
				"align-self": "auto|normal|stretch|<baseline-position>|<overflow-position>? <self-position>|anchor-center",
				"align-tracks": "[normal|<baseline-position>|<content-distribution>|<overflow-position>? <content-position>]#",
				"alignment-baseline": "auto|baseline|before-edge|text-before-edge|middle|central|after-edge|text-after-edge|ideographic|alphabetic|hanging|mathematical",
				all: "initial|inherit|unset|revert|revert-layer",
				"anchor-name": "none|<dashed-ident>#",
				"anchor-scope": "none|all|<dashed-ident>#",
				animation: "<single-animation>#",
				"animation-composition": "<single-animation-composition>#",
				"animation-delay": "<time>#",
				"animation-direction": "<single-animation-direction>#",
				"animation-duration": "[auto|<time [0s,∞]>]#",
				"animation-fill-mode": "<single-animation-fill-mode>#",
				"animation-iteration-count": "<single-animation-iteration-count>#",
				"animation-name": "[none|<keyframes-name>]#",
				"animation-play-state": "<single-animation-play-state>#",
				"animation-range": "[<'animation-range-start'> <'animation-range-end'>?]#",
				"animation-range-end": "[normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
				"animation-range-start": "[normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
				"animation-timeline": "<single-animation-timeline>#",
				"animation-timing-function": "<easing-function>#",
				"animation-trigger": "[none|[<dashed-ident> <animation-action>+]+]#",
				appearance: "none|auto|<compat-auto>|<compat-special>",
				"aspect-ratio": "auto||<ratio>",
				"backdrop-filter": "none|<filter-value-list>",
				"backface-visibility": "visible|hidden",
				background: "<bg-layer>#? , <final-bg-layer>",
				"background-attachment": "<attachment>#",
				"background-blend-mode": "<blend-mode>#",
				"background-clip": "<bg-clip>#",
				"background-color": "<color>",
				"background-image": "<bg-image>#",
				"background-origin": "<visual-box>#",
				"background-position": "<bg-position>#",
				"background-position-x": "[center|[[left|right|x-start|x-end]? <length-percentage>?]!]#",
				"background-position-y": "[center|[[top|bottom|y-start|y-end]? <length-percentage>?]!]#",
				"background-repeat": "<repeat-style>#",
				"background-size": "<bg-size>#",
				"baseline-shift": "baseline|sub|super|<svg-length>",
				"baseline-source": "auto|first|last",
				"block-size": "<'width'>",
				border: "<line-width>||<line-style>||<color>",
				"border-block": "<'border-block-start'>",
				"border-block-color": "<'border-top-color'>{1,2}",
				"border-block-end": "<'border-top-width'>||<'border-top-style'>||<color>",
				"border-block-end-color": "<'border-top-color'>",
				"border-block-end-style": "<'border-top-style'>",
				"border-block-end-width": "<'border-top-width'>",
				"border-block-start": "<'border-top-width'>||<'border-top-style'>||<color>",
				"border-block-start-color": "<'border-top-color'>",
				"border-block-start-style": "<'border-top-style'>",
				"border-block-start-width": "<'border-top-width'>",
				"border-block-style": "<'border-top-style'>{1,2}",
				"border-block-width": "<'border-top-width'>{1,2}",
				"border-bottom": "<line-width>||<line-style>||<color>",
				"border-bottom-color": "<'border-top-color'>",
				"border-bottom-left-radius": "<length-percentage [0,∞]>{1,2}",
				"border-bottom-right-radius": "<length-percentage [0,∞]>{1,2}",
				"border-bottom-style": "<line-style>",
				"border-bottom-width": "<line-width>",
				"border-collapse": "separate|collapse",
				"border-color": "<color>{1,4}",
				"border-end-end-radius": "<'border-top-left-radius'>",
				"border-end-start-radius": "<'border-top-left-radius'>",
				"border-image": "<'border-image-source'>||<'border-image-slice'> [/ <'border-image-width'>|/ <'border-image-width'>? / <'border-image-outset'>]?||<'border-image-repeat'>",
				"border-image-outset": "[<length [0,∞]>|<number [0,∞]>]{1,4}",
				"border-image-repeat": "[stretch|repeat|round|space]{1,2}",
				"border-image-slice": "[<number [0,∞]>|<percentage [0,∞]>]{1,4}&&fill?",
				"border-image-source": "none|<image>",
				"border-image-width": "[<length-percentage [0,∞]>|<number [0,∞]>|auto]{1,4}",
				"border-inline": "<'border-block-start'>",
				"border-inline-color": "<'border-top-color'>{1,2}",
				"border-inline-end": "<'border-top-width'>||<'border-top-style'>||<color>",
				"border-inline-end-color": "<'border-top-color'>",
				"border-inline-end-style": "<'border-top-style'>",
				"border-inline-end-width": "<'border-top-width'>",
				"border-inline-start": "<'border-top-width'>||<'border-top-style'>||<color>",
				"border-inline-start-color": "<'border-top-color'>",
				"border-inline-start-style": "<'border-top-style'>",
				"border-inline-start-width": "<'border-top-width'>",
				"border-inline-style": "<'border-top-style'>{1,2}",
				"border-inline-width": "<'border-top-width'>{1,2}",
				"border-left": "<line-width>||<line-style>||<color>",
				"border-left-color": "<color>",
				"border-left-style": "<line-style>",
				"border-left-width": "<line-width>",
				"border-radius": "<length-percentage [0,∞]>{1,4} [/ <length-percentage [0,∞]>{1,4}]?",
				"border-right": "<line-width>||<line-style>||<color>",
				"border-right-color": "<color>",
				"border-right-style": "<line-style>",
				"border-right-width": "<line-width>",
				"border-spacing": "<length>{1,2}",
				"border-start-end-radius": "<'border-top-left-radius'>",
				"border-start-start-radius": "<'border-top-left-radius'>",
				"border-style": "<line-style>{1,4}",
				"border-top": "<line-width>||<line-style>||<color>",
				"border-top-color": "<color>",
				"border-top-left-radius": "<length-percentage [0,∞]>{1,2}",
				"border-top-right-radius": "<length-percentage [0,∞]>{1,2}",
				"border-top-style": "<line-style>",
				"border-top-width": "<line-width>",
				"border-width": "<line-width>{1,4}",
				bottom: "auto|<length-percentage>|<anchor()>|<anchor-size()>",
				"box-align": "start|center|end|baseline|stretch",
				"box-decoration-break": "slice|clone",
				"box-direction": "normal|reverse|inherit",
				"box-flex": "<number>",
				"box-flex-group": "<integer>",
				"box-lines": "single|multiple",
				"box-ordinal-group": "<integer>",
				"box-orient": "horizontal|vertical|inline-axis|block-axis|inherit",
				"box-pack": "start|center|end|justify",
				"box-shadow": "none|<shadow>#",
				"box-sizing": "content-box|border-box",
				"break-after": "auto|avoid|always|all|avoid-page|page|left|right|recto|verso|avoid-column|column|avoid-region|region",
				"break-before": "auto|avoid|always|all|avoid-page|page|left|right|recto|verso|avoid-column|column|avoid-region|region",
				"break-inside": "auto|avoid|avoid-page|avoid-column|avoid-region",
				"caption-side": "top|bottom",
				caret: "<'caret-color'>||<'caret-animation'>||<'caret-shape'>",
				"caret-animation": "auto|manual",
				"caret-color": "auto|<color>",
				"caret-shape": "auto|bar|block|underscore",
				clear: "none|left|right|both|inline-start|inline-end",
				clip: "<shape>|auto",
				"clip-path": "<clip-source>|[<basic-shape>||<geometry-box>]|none",
				"clip-rule": "nonzero|evenodd",
				color: "<color>",
				"color-interpolation-filters": "auto|sRGB|linearRGB",
				"color-scheme": "normal|[light|dark|<custom-ident>]+&&only?",
				"column-count": "<integer>|auto",
				"column-fill": "auto|balance",
				"column-gap": "normal|<length-percentage>",
				"column-height": "auto|<length [0,∞]>",
				"column-rule": "<'column-rule-width'>||<'column-rule-style'>||<'column-rule-color'>",
				"column-rule-color": "<color>",
				"column-rule-style": "<'border-style'>",
				"column-rule-width": "<'border-width'>",
				"column-span": "none|all",
				"column-width": "auto|<length [0,∞]>",
				"column-wrap": "auto|nowrap|wrap",
				columns: "[<'column-width'>||<'column-count'>] [/ <'column-height'>]?",
				contain: "none|strict|content|[[size||inline-size]||layout||style||paint]",
				"contain-intrinsic-block-size": "auto? [none|<length>]",
				"contain-intrinsic-height": "auto? [none|<length>]",
				"contain-intrinsic-inline-size": "auto? [none|<length>]",
				"contain-intrinsic-size": "[auto? [none|<length>]]{1,2}",
				"contain-intrinsic-width": "auto? [none|<length>]",
				container: "<'container-name'> [/ <'container-type'>]?",
				"container-name": "none|<custom-ident>+",
				"container-type": "normal||[size|inline-size]",
				content: "normal|none|[<content-replacement>|<content-list>] [/ [<string>|<counter>|<attr()>]+]?",
				"content-visibility": "visible|auto|hidden",
				"corner-block-end-shape": "<corner-shape-value>{1,2}",
				"corner-block-start-shape": "<corner-shape-value>{1,2}",
				"corner-bottom-shape": "<corner-shape-value>{1,2}",
				"corner-bottom-left-shape": "<corner-shape-value>",
				"corner-bottom-right-shape": "<corner-shape-value>",
				"corner-end-end-shape": "<corner-shape-value>",
				"corner-end-start-shape": "<corner-shape-value>",
				"corner-inline-end-shape": "<corner-shape-value>{1,2}",
				"corner-inline-start-shape": "<corner-shape-value>{1,2}",
				"corner-left-shape": "<corner-shape-value>{1,2}",
				"corner-right-shape": "<corner-shape-value>{1,2}",
				"corner-shape": "<corner-shape-value>{1,4}",
				"corner-start-start-shape": "<corner-shape-value>",
				"corner-start-end-shape": "<corner-shape-value>",
				"corner-top-shape": "<corner-shape-value>{1,2}",
				"corner-top-left-shape": "<corner-shape-value>",
				"corner-top-right-shape": "<corner-shape-value>",
				"counter-increment": "[<counter-name> <integer>?]+|none",
				"counter-reset": "[<counter-name> <integer>?|<reversed-counter-name> <integer>?]+|none",
				"counter-set": "[<counter-name> <integer>?]+|none",
				cursor: "[[<url> [<x> <y>]? ,]* [auto|default|none|context-menu|help|pointer|progress|wait|cell|crosshair|text|vertical-text|alias|copy|move|no-drop|not-allowed|e-resize|n-resize|ne-resize|nw-resize|s-resize|se-resize|sw-resize|w-resize|ew-resize|ns-resize|nesw-resize|nwse-resize|col-resize|row-resize|all-scroll|zoom-in|zoom-out|grab|grabbing|hand|-webkit-grab|-webkit-grabbing|-webkit-zoom-in|-webkit-zoom-out|-moz-grab|-moz-grabbing|-moz-zoom-in|-moz-zoom-out]]",
				cx: "<length>|<percentage>",
				cy: "<length>|<percentage>",
				d: "none|path( <string> )",
				direction: "ltr|rtl",
				display: "[<display-outside>||<display-inside>]|<display-listitem>|<display-internal>|<display-box>|<display-legacy>|<-non-standard-display>",
				"dominant-baseline": "auto|use-script|no-change|reset-size|ideographic|alphabetic|hanging|mathematical|central|middle|text-after-edge|text-before-edge",
				"dynamic-range-limit": "standard|no-limit|constrained|<dynamic-range-limit-mix()>",
				"empty-cells": "show|hide",
				"field-sizing": "content|fixed",
				fill: "<paint>",
				"fill-opacity": "<number-zero-one>|<percentage>",
				"fill-rule": "nonzero|evenodd",
				filter: "none|<filter-value-list>|<-ms-filter-function-list>",
				flex: "none|[<'flex-grow'> <'flex-shrink'>?||<'flex-basis'>]",
				"flex-basis": "content|<'width'>",
				"flex-direction": "row|row-reverse|column|column-reverse",
				"flex-flow": "<'flex-direction'>||<'flex-wrap'>",
				"flex-grow": "<number>",
				"flex-shrink": "<number>",
				"flex-wrap": "nowrap|wrap|wrap-reverse",
				float: "left|right|none|inline-start|inline-end",
				"flood-color": "<color>",
				"flood-opacity": "<'opacity'>",
				font: "[[<'font-style'>||<font-variant-css2>||<'font-weight'>||<font-width-css3>]? <'font-size'> [/ <'line-height'>]? <'font-family'>#]|<system-family-name>|<-non-standard-font>",
				"font-family": "[<family-name>|<generic-family>]#",
				"font-feature-settings": "normal|<feature-tag-value>#",
				"font-kerning": "auto|normal|none",
				"font-language-override": "normal|<string>",
				"font-optical-sizing": "auto|none",
				"font-palette": "normal|light|dark|<palette-identifier>|<palette-mix()>",
				"font-size": "<absolute-size>|<relative-size>|<length-percentage [0,∞]>|math",
				"font-size-adjust": "none|[ex-height|cap-height|ch-width|ic-width|ic-height]? [from-font|<number>]",
				"font-smooth": "auto|never|always|<absolute-size>|<length>",
				"font-stretch": "<font-stretch-absolute>",
				"font-style": "normal|italic|oblique <angle>?",
				"font-synthesis": "none|[weight||style||small-caps||position]",
				"font-synthesis-position": "auto|none",
				"font-synthesis-small-caps": "auto|none",
				"font-synthesis-style": "auto|none",
				"font-synthesis-weight": "auto|none",
				"font-variant": "normal|none|[<common-lig-values>||<discretionary-lig-values>||<historical-lig-values>||<contextual-alt-values>||stylistic( <feature-value-name> )||historical-forms||styleset( <feature-value-name># )||character-variant( <feature-value-name># )||swash( <feature-value-name> )||ornaments( <feature-value-name> )||annotation( <feature-value-name> )||[small-caps|all-small-caps|petite-caps|all-petite-caps|unicase|titling-caps]||<numeric-figure-values>||<numeric-spacing-values>||<numeric-fraction-values>||ordinal||slashed-zero||<east-asian-variant-values>||<east-asian-width-values>||ruby]",
				"font-variant-alternates": "normal|[stylistic( <feature-value-name> )||historical-forms||styleset( <feature-value-name># )||character-variant( <feature-value-name># )||swash( <feature-value-name> )||ornaments( <feature-value-name> )||annotation( <feature-value-name> )]",
				"font-variant-caps": "normal|small-caps|all-small-caps|petite-caps|all-petite-caps|unicase|titling-caps",
				"font-variant-east-asian": "normal|[<east-asian-variant-values>||<east-asian-width-values>||ruby]",
				"font-variant-emoji": "normal|text|emoji|unicode",
				"font-variant-ligatures": "normal|none|[<common-lig-values>||<discretionary-lig-values>||<historical-lig-values>||<contextual-alt-values>]",
				"font-variant-numeric": "normal|[<numeric-figure-values>||<numeric-spacing-values>||<numeric-fraction-values>||ordinal||slashed-zero]",
				"font-variant-position": "normal|sub|super",
				"font-variation-settings": "normal|[<string> <number>]#",
				"font-weight": "<font-weight-absolute>|bolder|lighter",
				"font-width": "normal|<percentage [0,∞]>|ultra-condensed|extra-condensed|condensed|semi-condensed|semi-expanded|expanded|extra-expanded|ultra-expanded",
				"forced-color-adjust": "auto|none|preserve-parent-color",
				gap: "<'row-gap'> <'column-gap'>?",
				grid: "<'grid-template'>|<'grid-template-rows'> / [auto-flow&&dense?] <'grid-auto-columns'>?|[auto-flow&&dense?] <'grid-auto-rows'>? / <'grid-template-columns'>",
				"grid-area": "<grid-line> [/ <grid-line>]{0,3}",
				"grid-auto-columns": "<track-size>+",
				"grid-auto-flow": "[row|column]||dense",
				"grid-auto-rows": "<track-size>+",
				"grid-column": "<grid-line> [/ <grid-line>]?",
				"grid-column-end": "<grid-line>",
				"grid-column-gap": "<length-percentage>",
				"grid-column-start": "<grid-line>",
				"grid-gap": "<'grid-row-gap'> <'grid-column-gap'>?",
				"grid-row": "<grid-line> [/ <grid-line>]?",
				"grid-row-end": "<grid-line>",
				"grid-row-gap": "<length-percentage>",
				"grid-row-start": "<grid-line>",
				"grid-template": "none|[<'grid-template-rows'> / <'grid-template-columns'>]|[<line-names>? <string> <track-size>? <line-names>?]+ [/ <explicit-track-list>]?",
				"grid-template-areas": "none|<string>+",
				"grid-template-columns": "none|<track-list>|<auto-track-list>|subgrid <line-name-list>?",
				"grid-template-rows": "none|<track-list>|<auto-track-list>|subgrid <line-name-list>?",
				"hanging-punctuation": "none|[first||[force-end|allow-end]||last]",
				height: "auto|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
				"hyphenate-character": "auto|<string>",
				"hyphenate-limit-chars": "[auto|<integer>]{1,3}",
				hyphens: "none|manual|auto",
				"image-orientation": "from-image|<angle>|[<angle>? flip]",
				"image-rendering": "auto|crisp-edges|pixelated|smooth|optimizeSpeed|optimizeQuality|<-non-standard-image-rendering>",
				"image-resolution": "[from-image||<resolution>]&&snap?",
				"ime-mode": "auto|normal|active|inactive|disabled",
				"initial-letter": "normal|[<number> <integer>?]",
				"initial-letter-align": "[auto|alphabetic|hanging|ideographic]",
				"inline-size": "<'width'>",
				inset: "<'top'>{1,4}",
				"inset-block": "<'top'>{1,2}",
				"inset-block-end": "<'top'>",
				"inset-block-start": "<'top'>",
				"inset-inline": "<'top'>{1,2}",
				"inset-inline-end": "<'top'>",
				"inset-inline-start": "<'top'>",
				"interpolate-size": "numeric-only|allow-keywords",
				isolation: "auto|isolate",
				interactivity: "auto|inert",
				"interest-delay": "<'interest-delay-start'>{1,2}",
				"interest-delay-end": "normal|<time>",
				"interest-delay-start": "normal|<time>",
				"justify-content": "normal|<content-distribution>|<overflow-position>? [<content-position>|left|right]",
				"justify-items": "normal|stretch|<baseline-position>|<overflow-position>? [<self-position>|left|right]|legacy|legacy&&[left|right|center]|anchor-center",
				"justify-self": "auto|normal|stretch|<baseline-position>|<overflow-position>? [<self-position>|left|right]|anchor-center",
				"justify-tracks": "[normal|<content-distribution>|<overflow-position>? [<content-position>|left|right]]#",
				left: "auto|<length-percentage>|<anchor()>|<anchor-size()>",
				"letter-spacing": "normal|<length-percentage>",
				"lighting-color": "<color>",
				"line-break": "auto|loose|normal|strict|anywhere",
				"line-clamp": "none|<integer>",
				"line-height": "normal|<number>|<length>|<percentage>",
				"line-height-step": "<length>",
				"list-style": "<'list-style-type'>||<'list-style-position'>||<'list-style-image'>",
				"list-style-image": "<image>|none",
				"list-style-position": "inside|outside",
				"list-style-type": "<counter-style>|<string>|none",
				margin: "<'margin-top'>{1,4}",
				"margin-block": "<'margin-top'>{1,2}",
				"margin-block-end": "<'margin-top'>",
				"margin-block-start": "<'margin-top'>",
				"margin-bottom": "<length-percentage>|auto|<anchor-size()>",
				"margin-inline": "<'margin-top'>{1,2}",
				"margin-inline-end": "<'margin-top'>",
				"margin-inline-start": "<'margin-top'>",
				"margin-left": "<length-percentage>|auto|<anchor-size()>",
				"margin-right": "<length-percentage>|auto|<anchor-size()>",
				"margin-top": "<length-percentage>|auto|<anchor-size()>",
				"margin-trim": "none|in-flow|all",
				marker: "none|<url>",
				"marker-end": "none|<url>",
				"marker-mid": "none|<url>",
				"marker-start": "none|<url>",
				mask: "<mask-layer>#",
				"mask-border": "<'mask-border-source'>||<'mask-border-slice'> [/ <'mask-border-width'>? [/ <'mask-border-outset'>]?]?||<'mask-border-repeat'>||<'mask-border-mode'>",
				"mask-border-mode": "luminance|alpha",
				"mask-border-outset": "[<length>|<number>]{1,4}",
				"mask-border-repeat": "[stretch|repeat|round|space]{1,2}",
				"mask-border-slice": "<number-percentage>{1,4} fill?",
				"mask-border-source": "none|<image>",
				"mask-border-width": "[<length-percentage>|<number>|auto]{1,4}",
				"mask-clip": "[<coord-box>|no-clip]#",
				"mask-composite": "<compositing-operator>#",
				"mask-image": "<mask-reference>#",
				"mask-mode": "<masking-mode>#",
				"mask-origin": "<coord-box>#",
				"mask-position": "<position>#",
				"mask-repeat": "<repeat-style>#",
				"mask-size": "<bg-size>#",
				"mask-type": "luminance|alpha",
				"masonry-auto-flow": "[pack|next]||[definite-first|ordered]",
				"math-depth": "auto-add|add( <integer> )|<integer>",
				"math-shift": "normal|compact",
				"math-style": "normal|compact",
				"max-block-size": "<'max-width'>",
				"max-height": "none|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
				"max-inline-size": "<'max-width'>",
				"max-lines": "none|<integer>",
				"max-width": "none|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
				"min-block-size": "<'min-width'>",
				"min-height": "auto|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
				"min-inline-size": "<'min-width'>",
				"min-width": "auto|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
				"mix-blend-mode": "<blend-mode>|plus-darker|plus-lighter",
				"object-fit": "fill|contain|cover|none|scale-down",
				"object-position": "<position>",
				"object-view-box": "none|<basic-shape-rect>",
				offset: "[<'offset-position'>? [<'offset-path'> [<'offset-distance'>||<'offset-rotate'>]?]?]! [/ <'offset-anchor'>]?",
				"offset-anchor": "auto|<position>",
				"offset-distance": "<length-percentage>",
				"offset-path": "none|<offset-path>||<coord-box>",
				"offset-position": "normal|auto|<position>",
				"offset-rotate": "[auto|reverse]||<angle>",
				opacity: "<opacity-value>",
				order: "<integer>",
				orphans: "<integer>",
				outline: "<'outline-width'>||<'outline-style'>||<'outline-color'>",
				"outline-color": "auto|<color>",
				"outline-offset": "<length>",
				"outline-style": "auto|<outline-line-style>",
				"outline-width": "<line-width>",
				overflow: "[visible|hidden|clip|scroll|auto]{1,2}|<-non-standard-overflow>",
				"overflow-anchor": "auto|none",
				"overflow-block": "visible|hidden|clip|scroll|auto|<-non-standard-overflow>",
				"overflow-clip-box": "padding-box|content-box",
				"overflow-clip-margin": "<visual-box>||<length [0,∞]>",
				"overflow-inline": "visible|hidden|clip|scroll|auto|<-non-standard-overflow>",
				"overflow-wrap": "normal|break-word|anywhere",
				"overflow-x": "visible|hidden|clip|scroll|auto|<-non-standard-overflow>",
				"overflow-y": "visible|hidden|clip|scroll|auto|<-non-standard-overflow>",
				overlay: "none|auto",
				"overscroll-behavior": "[contain|none|auto]{1,2}",
				"overscroll-behavior-block": "contain|none|auto",
				"overscroll-behavior-inline": "contain|none|auto",
				"overscroll-behavior-x": "contain|none|auto",
				"overscroll-behavior-y": "contain|none|auto",
				padding: "<'padding-top'>{1,4}",
				"padding-block": "<'padding-top'>{1,2}",
				"padding-block-end": "<'padding-top'>",
				"padding-block-start": "<'padding-top'>",
				"padding-bottom": "<length-percentage [0,∞]>",
				"padding-inline": "<'padding-top'>{1,2}",
				"padding-inline-end": "<'padding-top'>",
				"padding-inline-start": "<'padding-top'>",
				"padding-left": "<length-percentage [0,∞]>",
				"padding-right": "<length-percentage [0,∞]>",
				"padding-top": "<length-percentage [0,∞]>",
				page: "auto|<custom-ident>",
				"page-break-after": "auto|always|avoid|left|right|recto|verso",
				"page-break-before": "auto|always|avoid|left|right|recto|verso",
				"page-break-inside": "auto|avoid",
				"paint-order": "normal|[fill||stroke||markers]",
				perspective: "none|<length>",
				"perspective-origin": "<position>",
				"place-content": "<'align-content'> <'justify-content'>?",
				"place-items": "<'align-items'> <'justify-items'>?",
				"place-self": "<'align-self'> <'justify-self'>?",
				"pointer-events": "auto|none|visiblePainted|visibleFill|visibleStroke|visible|painted|fill|stroke|all|inherit",
				position: "static|relative|absolute|sticky|fixed|-webkit-sticky",
				"position-anchor": "auto|none|<anchor-name>",
				"position-area": "none|<position-area>",
				"position-try": "<'position-try-order'>? <'position-try-fallbacks'>",
				"position-try-fallbacks": "none|[[<dashed-ident>||<try-tactic>]|<'position-area'>]#",
				"position-try-order": "normal|<try-size>",
				"position-visibility": "always|[anchors-valid||anchors-visible||no-overflow]",
				"print-color-adjust": "economy|exact",
				quotes: "none|auto|[<string> <string>]+",
				r: "<length>|<percentage>",
				"reading-flow": "normal|source-order|flex-visual|flex-flow|grid-rows|grid-columns|grid-order",
				"reading-order": "<integer>",
				resize: "none|both|horizontal|vertical|block|inline",
				right: "auto|<length-percentage>|<anchor()>|<anchor-size()>",
				rotate: "none|<angle>|[x|y|z|<number>{3}]&&<angle>",
				"row-gap": "normal|<length-percentage>",
				"ruby-align": "start|center|space-between|space-around",
				"ruby-merge": "separate|collapse|auto",
				"ruby-overhang": "auto|none",
				"ruby-position": "[alternate||[over|under]]|inter-character",
				rx: "<length>|<percentage>",
				ry: "<length>|<percentage>",
				scale: "none|[<number>|<percentage>]{1,3}",
				"scroll-behavior": "auto|smooth",
				"scroll-initial-target": "none|nearest",
				"scroll-margin": "<length>{1,4}",
				"scroll-margin-block": "<length>{1,2}",
				"scroll-margin-block-end": "<length>",
				"scroll-margin-block-start": "<length>",
				"scroll-margin-bottom": "<length>",
				"scroll-margin-inline": "<length>{1,2}",
				"scroll-margin-inline-end": "<length>",
				"scroll-margin-inline-start": "<length>",
				"scroll-margin-left": "<length>",
				"scroll-margin-right": "<length>",
				"scroll-margin-top": "<length>",
				"scroll-marker-group": "none|before|after",
				"scroll-padding": "[auto|<length-percentage>]{1,4}",
				"scroll-padding-block": "[auto|<length-percentage>]{1,2}",
				"scroll-padding-block-end": "auto|<length-percentage>",
				"scroll-padding-block-start": "auto|<length-percentage>",
				"scroll-padding-bottom": "auto|<length-percentage>",
				"scroll-padding-inline": "[auto|<length-percentage>]{1,2}",
				"scroll-padding-inline-end": "auto|<length-percentage>",
				"scroll-padding-inline-start": "auto|<length-percentage>",
				"scroll-padding-left": "auto|<length-percentage>",
				"scroll-padding-right": "auto|<length-percentage>",
				"scroll-padding-top": "auto|<length-percentage>",
				"scroll-snap-align": "[none|start|end|center]{1,2}",
				"scroll-snap-coordinate": "none|<position>#",
				"scroll-snap-destination": "<position>",
				"scroll-snap-points-x": "none|repeat( <length-percentage> )",
				"scroll-snap-points-y": "none|repeat( <length-percentage> )",
				"scroll-snap-stop": "normal|always",
				"scroll-snap-type": "none|[x|y|block|inline|both] [mandatory|proximity]?",
				"scroll-snap-type-x": "none|mandatory|proximity",
				"scroll-snap-type-y": "none|mandatory|proximity",
				"scroll-target-group": "none|auto",
				"scroll-timeline": "[<'scroll-timeline-name'> <'scroll-timeline-axis'>?]#",
				"scroll-timeline-axis": "[block|inline|x|y]#",
				"scroll-timeline-name": "[none|<dashed-ident>]#",
				"scrollbar-color": "auto|<color>{2}",
				"scrollbar-gutter": "auto|stable&&both-edges?",
				"scrollbar-width": "auto|thin|none",
				"shape-image-threshold": "<opacity-value>",
				"shape-margin": "<length-percentage>",
				"shape-outside": "none|[<shape-box>||<basic-shape>]|<image>",
				"shape-rendering": "auto|optimizeSpeed|crispEdges|geometricPrecision",
				"speak-as": "normal|spell-out||digits||[literal-punctuation|no-punctuation]",
				"stop-color": "<'color'>",
				"stop-opacity": "<'opacity'>",
				stroke: "<paint>",
				"stroke-color": "<color>",
				"stroke-dasharray": "none|[<svg-length>+]#",
				"stroke-dashoffset": "<svg-length>",
				"stroke-linecap": "butt|round|square",
				"stroke-linejoin": "miter|round|bevel",
				"stroke-miterlimit": "<number-one-or-greater>",
				"stroke-opacity": "<'opacity'>",
				"stroke-width": "<svg-length>",
				"tab-size": "<integer>|<length>",
				"table-layout": "auto|fixed",
				"text-align": "start|end|left|right|center|justify|match-parent",
				"text-align-last": "auto|start|end|left|right|center|justify",
				"text-anchor": "start|middle|end",
				"text-autospace": "normal|<autospace>|auto",
				"text-box": "normal|<'text-box-trim'>||<'text-box-edge'>",
				"text-box-edge": "auto|<text-edge>",
				"text-box-trim": "none|trim-start|trim-end|trim-both",
				"text-combine-upright": "none|all|[digits <integer>?]",
				"text-decoration": "<'text-decoration-line'>||<'text-decoration-style'>||<'text-decoration-color'>||<'text-decoration-thickness'>",
				"text-decoration-color": "<color>",
				"text-decoration-inset": "<length>{1,2}|auto",
				"text-decoration-line": "none|[underline||overline||line-through||blink]|spelling-error|grammar-error",
				"text-decoration-skip": "none|[objects||[spaces|[leading-spaces||trailing-spaces]]||edges||box-decoration]",
				"text-decoration-skip-ink": "auto|all|none",
				"text-decoration-style": "solid|double|dotted|dashed|wavy",
				"text-decoration-thickness": "auto|from-font|<length>|<percentage>",
				"text-emphasis": "<'text-emphasis-style'>||<'text-emphasis-color'>",
				"text-emphasis-color": "<color>",
				"text-emphasis-position": "auto|[over|under]&&[right|left]?",
				"text-emphasis-style": "none|[[filled|open]||[dot|circle|double-circle|triangle|sesame]]|<string>",
				"text-indent": "<length-percentage>&&hanging?&&each-line?",
				"text-justify": "auto|inter-character|inter-word|none",
				"text-orientation": "mixed|upright|sideways",
				"text-overflow": "[clip|ellipsis|<string>]{1,2}",
				"text-rendering": "auto|optimizeSpeed|optimizeLegibility|geometricPrecision",
				"text-shadow": "none|<shadow-t>#",
				"text-size-adjust": "none|auto|<percentage>",
				"text-spacing-trim": "space-all|normal|space-first|trim-start",
				"text-transform": "none|[capitalize|uppercase|lowercase]||full-width||full-size-kana|math-auto",
				"text-underline-offset": "auto|<length>|<percentage>",
				"text-underline-position": "auto|from-font|[under||[left|right]]",
				"text-wrap": "<'text-wrap-mode'>||<'text-wrap-style'>",
				"text-wrap-mode": "wrap|nowrap",
				"text-wrap-style": "auto|balance|stable|pretty",
				"timeline-scope": "none|<dashed-ident>#",
				"timeline-trigger": "none|[<'timeline-trigger-name'> <'timeline-trigger-source'> <'timeline-trigger-range'> ['/' <'timeline-trigger-exit-range'>]?]#",
				"timeline-trigger-name": "none|<dashed-ident>#",
				"timeline-trigger-exit-range": "[<'timeline-trigger-exit-range-start'> <'timeline-trigger-exit-range-end'>?]#",
				"timeline-trigger-exit-range-end": "[auto|normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
				"timeline-trigger-exit-range-start": "[auto|normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
				"timeline-trigger-range": "[<'timeline-trigger-range-start'> <'timeline-trigger-range-end'>?]#",
				"timeline-trigger-range-end": "[normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
				"timeline-trigger-range-start": "[normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
				"timeline-trigger-source": "<single-animation-timeline>#",
				top: "auto|<length-percentage>|<anchor()>|<anchor-size()>",
				"touch-action": "auto|none|[[pan-x|pan-left|pan-right]||[pan-y|pan-up|pan-down]||pinch-zoom]|manipulation",
				transform: "none|<transform-list>",
				"transform-box": "content-box|border-box|fill-box|stroke-box|view-box",
				"transform-origin": "[<length-percentage>|left|center|right|top|bottom]|[[<length-percentage>|left|center|right]&&[<length-percentage>|top|center|bottom]] <length>?",
				"transform-style": "flat|preserve-3d",
				transition: "<single-transition>#",
				"transition-behavior": "<transition-behavior-value>#",
				"transition-delay": "<time>#",
				"transition-duration": "<time>#",
				"transition-property": "none|<single-transition-property>#",
				"transition-timing-function": "<easing-function>#",
				translate: "none|<length-percentage> [<length-percentage> <length>?]?",
				"trigger-scope": "none|all|<dashed-ident>#",
				"unicode-bidi": "normal|embed|isolate|bidi-override|isolate-override|plaintext|-moz-isolate|-moz-isolate-override|-moz-plaintext|-webkit-isolate|-webkit-isolate-override|-webkit-plaintext",
				"user-select": "auto|text|none|all",
				"vector-effect": "none|non-scaling-stroke|non-scaling-size|non-rotation|fixed-position",
				"vertical-align": "baseline|sub|super|text-top|text-bottom|middle|top|bottom|<percentage>|<length>",
				"view-timeline": "[<'view-timeline-name'> [<'view-timeline-axis'>||<'view-timeline-inset'>]?]#",
				"view-timeline-axis": "[block|inline|x|y]#",
				"view-timeline-inset": "[[auto|<length-percentage>]{1,2}]#",
				"view-timeline-name": "[none|<dashed-ident>]#",
				"view-transition-class": "none|<custom-ident>+",
				"view-transition-name": "none|<custom-ident>|match-element",
				visibility: "visible|hidden|collapse",
				"white-space": "normal|pre|pre-wrap|pre-line|<'white-space-collapse'>||<'text-wrap-mode'>",
				"white-space-collapse": "collapse|preserve|preserve-breaks|preserve-spaces|break-spaces",
				widows: "<integer>",
				width: "auto|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
				"will-change": "auto|<animateable-feature>#",
				"word-break": "normal|break-all|keep-all|break-word|auto-phrase",
				"word-spacing": "normal|<length>",
				"word-wrap": "normal|break-word",
				"writing-mode": "horizontal-tb|vertical-rl|vertical-lr|sideways-rl|sideways-lr|<svg-writing-mode>",
				x: "<length>|<percentage>",
				y: "<length>|<percentage>",
				"z-index": "auto|<integer>",
				zoom: "normal|reset|<number [0,∞]>||<percentage [0,∞]>",
				"-moz-background-clip": "padding|border",
				"-moz-border-radius-bottomleft": "<'border-bottom-left-radius'>",
				"-moz-border-radius-bottomright": "<'border-bottom-right-radius'>",
				"-moz-border-radius-topleft": "<'border-top-left-radius'>",
				"-moz-border-radius-topright": "<'border-bottom-right-radius'>",
				"-moz-control-character-visibility": "visible|hidden",
				"-moz-osx-font-smoothing": "auto|grayscale",
				"-moz-user-select": "none|text|all|-moz-none",
				"-ms-flex-align": "start|end|center|baseline|stretch",
				"-ms-flex-item-align": "auto|start|end|center|baseline|stretch",
				"-ms-flex-line-pack": "start|end|center|justify|distribute|stretch",
				"-ms-flex-negative": "<'flex-shrink'>",
				"-ms-flex-pack": "start|end|center|justify|distribute",
				"-ms-flex-order": "<integer>",
				"-ms-flex-positive": "<'flex-grow'>",
				"-ms-flex-preferred-size": "<'flex-basis'>",
				"-ms-interpolation-mode": "nearest-neighbor|bicubic",
				"-ms-grid-column-align": "start|end|center|stretch",
				"-ms-grid-row-align": "start|end|center|stretch",
				"-ms-hyphenate-limit-last": "none|always|column|page|spread",
				"-webkit-background-clip": "[<visual-box>|border|padding|content|text]#",
				"-webkit-column-break-after": "always|auto|avoid",
				"-webkit-column-break-before": "always|auto|avoid",
				"-webkit-column-break-inside": "always|auto|avoid",
				"-webkit-font-smoothing": "auto|none|antialiased|subpixel-antialiased",
				"-webkit-mask-box-image": "[<url>|<gradient>|none] [<length-percentage>{4} <-webkit-mask-box-repeat>{2}]?",
				"-webkit-print-color-adjust": "economy|exact",
				"-webkit-text-security": "none|circle|disc|square",
				"-webkit-user-drag": "none|element|auto",
				behavior: "<url>+",
				cue: "<'cue-before'> <'cue-after'>?",
				"cue-after": "<url> <decibel>?|none",
				"cue-before": "<url> <decibel>?|none",
				"glyph-orientation-horizontal": "<angle>",
				"glyph-orientation-vertical": "<angle>",
				kerning: "auto|<svg-length>",
				pause: "<'pause-before'> <'pause-after'>?",
				"pause-after": "<time>|none|x-weak|weak|medium|strong|x-strong",
				"pause-before": "<time>|none|x-weak|weak|medium|strong|x-strong",
				"position-try-options": "<'position-try-fallbacks'>",
				rest: "<'rest-before'> <'rest-after'>?",
				"rest-after": "<time>|none|x-weak|weak|medium|strong|x-strong",
				"rest-before": "<time>|none|x-weak|weak|medium|strong|x-strong",
				speak: "auto|never|always",
				"voice-balance": "<number>|left|center|right|leftwards|rightwards",
				"voice-duration": "auto|<time>",
				"voice-family": "[[<family-name>|<generic-voice>] ,]* [<family-name>|<generic-voice>]|preserve",
				"voice-pitch": "<frequency>&&absolute|[[x-low|low|medium|high|x-high]||[<frequency>|<semitones>|<percentage>]]",
				"voice-range": "<frequency>&&absolute|[[x-low|low|medium|high|x-high]||[<frequency>|<semitones>|<percentage>]]",
				"voice-rate": "[normal|x-slow|slow|medium|fast|x-fast]||<percentage>",
				"voice-stress": "normal|strong|moderate|none|reduced",
				"voice-volume": "silent|[[x-soft|soft|medium|loud|x-loud]||<decibel>]",
				"white-space-trim": "none|discard-before||discard-after||discard-inner"
			},
			atrules: {
				charset: {
					prelude: "<string>",
					descriptors: null
				},
				"counter-style": {
					prelude: "<counter-style-name>",
					descriptors: {
						"additive-symbols": "[<integer [0,∞]>&&<symbol>]#",
						fallback: "<counter-style-name>",
						negative: "<symbol> <symbol>?",
						pad: "<integer [0,∞]>&&<symbol>",
						prefix: "<symbol>",
						range: "[[<integer>|infinite]{2}]#|auto",
						"speak-as": "auto|bullets|numbers|words|spell-out|<counter-style-name>",
						suffix: "<symbol>",
						symbols: "<symbol>+",
						system: "cyclic|numeric|alphabetic|symbolic|additive|[fixed <integer>?]|[extends <counter-style-name>]"
					}
				},
				container: {
					prelude: "[<container-name>]? <container-condition>",
					descriptors: null
				},
				document: {
					prelude: "[<url>|url-prefix( <string> )|domain( <string> )|media-document( <string> )|regexp( <string> )]#",
					descriptors: null
				},
				"font-face": {
					prelude: null,
					descriptors: {
						"ascent-override": "normal|<percentage>",
						"descent-override": "normal|<percentage>",
						"font-display": "auto|block|swap|fallback|optional",
						"font-family": "<family-name>",
						"font-feature-settings": "normal|<feature-tag-value>#",
						"font-stretch": "<font-stretch-absolute>{1,2}",
						"font-style": "normal|italic|oblique <angle>{0,2}",
						"font-variation-settings": "normal|[<string> <number>]#",
						"font-weight": "<font-weight-absolute>{1,2}",
						"line-gap-override": "normal|<percentage>",
						"size-adjust": "<percentage>",
						src: "[<url> [format( <string># )]?|local( <family-name> )]#",
						"unicode-range": "<urange>#"
					}
				},
				"font-feature-values": {
					prelude: "<family-name>#",
					descriptors: null
				},
				"font-palette-values": {
					prelude: "<dashed-ident>",
					descriptors: {
						"base-palette": "light|dark|<integer [0,∞]>",
						"font-family": "<family-name>#",
						"override-colors": "[<integer [0,∞]> <color>]#"
					}
				},
				import: {
					prelude: "[<string>|<url>] [layer|layer( <layer-name> )]? [supports( [<supports-condition>|<declaration>] )]? <media-query-list>?",
					descriptors: null
				},
				keyframes: {
					prelude: "<keyframes-name>",
					descriptors: null
				},
				layer: {
					prelude: "[<layer-name>#|<layer-name>?]",
					descriptors: null
				},
				media: {
					prelude: "<media-query-list>",
					descriptors: null
				},
				namespace: {
					prelude: "<namespace-prefix>? [<string>|<url>]",
					descriptors: null
				},
				page: {
					prelude: "<page-selector-list>",
					descriptors: {
						bleed: "auto|<length>",
						marks: "none|[crop||cross]",
						"page-orientation": "upright|rotate-left|rotate-right",
						size: "<length [0,∞]>{1,2}|auto|[<page-size>||[portrait|landscape]]"
					}
				},
				"position-try": {
					prelude: "<dashed-ident>",
					descriptors: {
						top: "<'top'>",
						left: "<'left'>",
						bottom: "<'bottom'>",
						right: "<'right'>",
						"inset-block-start": "<'inset-block-start'>",
						"inset-block-end": "<'inset-block-end'>",
						"inset-inline-start": "<'inset-inline-start'>",
						"inset-inline-end": "<'inset-inline-end'>",
						"inset-block": "<'inset-block'>",
						"inset-inline": "<'inset-inline'>",
						inset: "<'inset'>",
						"margin-top": "<'margin-top'>",
						"margin-left": "<'margin-left'>",
						"margin-bottom": "<'margin-bottom'>",
						"margin-right": "<'margin-right'>",
						"margin-block-start": "<'margin-block-start'>",
						"margin-block-end": "<'margin-block-end'>",
						"margin-inline-start": "<'margin-inline-start'>",
						"margin-inline-end": "<'margin-inline-end'>",
						margin: "<'margin'>",
						"margin-block": "<'margin-block'>",
						"margin-inline": "<'margin-inline'>",
						width: "<'width'>",
						height: "<'height'>",
						"min-width": "<'min-width'>",
						"min-height": "<'min-height'>",
						"max-width": "<'max-width'>",
						"max-height": "<'max-height'>",
						"block-size": "<'block-size'>",
						"inline-size": "<'inline-size'>",
						"min-block-size": "<'min-block-size'>",
						"min-inline-size": "<'min-inline-size'>",
						"max-block-size": "<'max-block-size'>",
						"max-inline-size": "<'max-inline-size'>",
						"align-self": "<'align-self'>|anchor-center",
						"justify-self": "<'justify-self'>|anchor-center"
					}
				},
				property: {
					prelude: "<custom-property-name>",
					descriptors: {
						inherits: "true|false",
						"initial-value": "<declaration-value>?",
						syntax: "<string>"
					}
				},
				scope: {
					prelude: "[( <scope-start> )]? [to ( <scope-end> )]?",
					descriptors: null
				},
				"starting-style": {
					prelude: null,
					descriptors: null
				},
				supports: {
					prelude: "<supports-condition>",
					descriptors: null
				},
				"view-transition": {
					prelude: null,
					descriptors: {
						navigation: "auto|none",
						types: "none|<custom-ident>+"
					}
				},
				"font-features-values": {
					prelude: "[<string>|<custom-ident>]+",
					descriptors: { "font-display": "auto|block|swap|fallback|optional" }
				}
			}
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Atrule.js
var Gc = /* @__PURE__ */ t({
	generate: () => Yc,
	name: () => Xc,
	parse: () => Jc,
	structure: () => Qc,
	walkContext: () => Zc
});
function Kc() {
	return this.Raw(this.consumeUntilLeftCurlyBracketOrSemicolon, !0);
}
function qc() {
	for (let e = 1, t; t = this.lookupType(e); e++) {
		if (t === 24) return !0;
		if (t === 23 || t === 3) return !1;
	}
	return !1;
}
function Jc(e = !1) {
	let t = this.tokenStart, n, r, i = null, a = null;
	switch (this.eat(3), n = this.substrToCursor(t + 1), r = n.toLowerCase(), this.skipSC(), this.eof === !1 && this.tokenType !== 23 && this.tokenType !== 17 && (i = this.parseAtrulePrelude ? this.parseWithFallback(this.AtrulePrelude.bind(this, n, e), Kc) : Kc.call(this, this.tokenIndex), this.skipSC()), this.tokenType) {
		case 17:
			this.next();
			break;
		case 23: a = hasOwnProperty.call(this.atrule, r) && typeof this.atrule[r].block == "function" ? this.atrule[r].block.call(this, e) : this.Block(qc.call(this));
	}
	return {
		type: "Atrule",
		loc: this.getLocation(t, this.tokenStart),
		name: n,
		prelude: i,
		block: a
	};
}
function Yc(e) {
	this.token(3, "@" + e.name), e.prelude !== null && this.node(e.prelude), e.block ? this.node(e.block) : this.token(17, ";");
}
var Xc, Zc, Qc;
function $c() {
	return ($c = e((() => {
		k(), Xc = "Atrule", Zc = "atrule", Qc = {
			name: String,
			prelude: [
				"AtrulePrelude",
				"Raw",
				null
			],
			block: ["Block", null]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/AtrulePrelude.js
var el = /* @__PURE__ */ t({
	generate: () => nl,
	name: () => rl,
	parse: () => tl,
	structure: () => al,
	walkContext: () => il
});
function tl(e) {
	let t = null;
	return e !== null && (e = e.toLowerCase()), this.skipSC(), t = hasOwnProperty.call(this.atrule, e) && typeof this.atrule[e].prelude == "function" ? this.atrule[e].prelude.call(this) : this.readSequence(this.scope.AtrulePrelude), this.skipSC(), this.eof !== !0 && this.tokenType !== 23 && this.tokenType !== 17 && this.error("Semicolon or block is expected"), {
		type: "AtrulePrelude",
		loc: this.getLocationFromList(t),
		children: t
	};
}
function nl(e) {
	this.children(e);
}
var rl, il, al;
function ol() {
	return (ol = e((() => {
		k(), rl = "AtrulePrelude", il = "atrulePrelude", al = { children: [[]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Block.js
var sl = /* @__PURE__ */ t({
	generate: () => pl,
	name: () => hl,
	parse: () => fl,
	structure: () => _l,
	walkContext: () => gl
});
function cl() {
	return this.Raw(null, !0);
}
function ll() {
	return this.parseWithFallback(this.Rule, cl);
}
function ul() {
	return this.Raw(this.consumeUntilSemicolonIncluded, !0);
}
function dl() {
	if (this.tokenType === 17) return ul.call(this, this.tokenIndex);
	let e = this.parseWithFallback(this.Declaration, ul);
	return this.tokenType === 17 && this.next(), e;
}
function fl(e) {
	let t = e ? dl : ll, n = this.tokenStart, r = this.createList();
	this.eat(23);
	e: for (; !this.eof;) switch (this.tokenType) {
		case 24: break e;
		case 13:
		case 25:
			this.next();
			break;
		case 3:
			r.push(this.parseWithFallback(this.Atrule.bind(this, e), cl));
			break;
		default: e && this.isDelim(ml) ? r.push(ll.call(this)) : r.push(t.call(this));
	}
	return this.eof || this.eat(24), {
		type: "Block",
		loc: this.getLocation(n, this.tokenStart),
		children: r
	};
}
function pl(e) {
	this.token(23, "{"), this.children(e, (e) => {
		e.type === "Declaration" && this.token(17, ";");
	}), this.token(24, "}");
}
var ml, hl, gl, _l;
function vl() {
	return (vl = e((() => {
		k(), ml = 38, hl = "Block", gl = "block", _l = { children: [[
			"Atrule",
			"Rule",
			"Declaration"
		]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Brackets.js
var yl = /* @__PURE__ */ t({
	generate: () => xl,
	name: () => Sl,
	parse: () => bl,
	structure: () => Cl
});
function bl(e, t) {
	let n = this.tokenStart, r = null;
	return this.eat(19), r = e.call(this, t), this.eof || this.eat(20), {
		type: "Brackets",
		loc: this.getLocation(n, this.tokenStart),
		children: r
	};
}
function xl(e) {
	this.token(9, "["), this.children(e), this.token(9, "]");
}
var Sl, Cl;
function wl() {
	return (wl = e((() => {
		k(), Sl = "Brackets", Cl = { children: [[]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/CDC.js
var Tl = /* @__PURE__ */ t({
	generate: () => Dl,
	name: () => "CDC",
	parse: () => El,
	structure: () => Ol
});
function El() {
	let e = this.tokenStart;
	return this.eat(15), {
		type: "CDC",
		loc: this.getLocation(e, this.tokenStart)
	};
}
function Dl() {
	this.token(15, "-->");
}
var Ol;
function kl() {
	return (kl = e((() => {
		k(), Ol = [];
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/CDO.js
var Al = /* @__PURE__ */ t({
	generate: () => Ml,
	name: () => "CDO",
	parse: () => jl,
	structure: () => Nl
});
function jl() {
	let e = this.tokenStart;
	return this.eat(14), {
		type: "CDO",
		loc: this.getLocation(e, this.tokenStart)
	};
}
function Ml() {
	this.token(14, "<!--");
}
var Nl;
function Pl() {
	return (Pl = e((() => {
		k(), Nl = [];
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Comment.js
var Fl = /* @__PURE__ */ t({
	generate: () => Ll,
	name: () => Bl,
	parse: () => Il,
	structure: () => Vl
});
function Il() {
	let e = this.tokenStart, t = this.tokenEnd;
	return this.eat(25), t - e + 2 >= 2 && this.charCodeAt(t - 2) === Rl && this.charCodeAt(t - 1) === zl && (t -= 2), {
		type: "Comment",
		loc: this.getLocation(e, this.tokenStart),
		value: this.substring(e + 2, t)
	};
}
function Ll(e) {
	this.token(25, "/*" + e.value + "*/");
}
var Rl, zl, Bl, Vl;
function Hl() {
	return (Hl = e((() => {
		k(), Rl = 42, zl = 47, Bl = "Comment", Vl = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Condition.js
var Ul = /* @__PURE__ */ t({
	generate: () => Kl,
	name: () => Jl,
	parse: () => Gl,
	structure: () => Yl
});
function Wl(e) {
	return this.lookupTypeNonSC(1) === 1 && ql.has(this.lookupTypeNonSC(2)) ? this.Feature(e) : this.FeatureRange(e);
}
function Gl(e = "media") {
	let t = this.createList();
	e: for (; !this.eof;) switch (this.tokenType) {
		case 25:
		case 13:
			this.next();
			continue;
		case 1:
			t.push(this.Identifier());
			break;
		case 21: {
			let n = this.parseWithFallback(() => Xl[e].call(this, e), () => null);
			n ||= this.parseWithFallback(() => {
				this.eat(21);
				let t = this.Condition(e);
				return this.eat(22), t;
			}, () => this.GeneralEnclosed(e)), t.push(n);
			break;
		}
		case 2: {
			let n = this.parseWithFallback(() => this.FeatureFunction(e), () => null);
			n ||= this.GeneralEnclosed(e), t.push(n);
			break;
		}
		default: break e;
	}
	return t.isEmpty && this.error("Condition is expected"), {
		type: "Condition",
		loc: this.getLocationFromList(t),
		kind: e,
		children: t
	};
}
function Kl(e) {
	e.children.forEach((e) => {
		e.type === "Condition" ? (this.token(21, "("), this.node(e), this.token(22, ")")) : this.node(e);
	});
}
var ql, Jl, Yl, Xl;
function Zl() {
	return (Zl = e((() => {
		k(), ql = /* @__PURE__ */ new Set([
			16,
			22,
			0
		]), Jl = "Condition", Yl = {
			kind: String,
			children: [[
				"Identifier",
				"Feature",
				"FeatureFunction",
				"FeatureRange",
				"SupportsDeclaration"
			]]
		}, Xl = {
			media: Wl,
			container: Wl,
			supports() {
				return this.SupportsDeclaration();
			}
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Declaration.js
var Ql = /* @__PURE__ */ t({
	generate: () => ru,
	name: () => pu,
	parse: () => nu,
	structure: () => hu,
	walkContext: () => mu
});
function $l() {
	return this.Raw(this.consumeUntilExclamationMarkOrSemicolon, !0);
}
function eu() {
	return this.Raw(this.consumeUntilExclamationMarkOrSemicolon, !1);
}
function tu() {
	let e = this.tokenIndex, t = this.Value();
	return t.type !== "Raw" && this.eof === !1 && this.tokenType !== 17 && this.isDelim(ou) === !1 && this.isBalanceEdge(e) === !1 && this.error(), t;
}
function nu() {
	let e = this.tokenStart, t = this.tokenIndex, n = iu.call(this), r = gi(n), i = r ? this.parseCustomProperty : this.parseValue, a = r ? eu : $l, o = !1, s;
	this.skipSC(), this.eat(16);
	let c = this.tokenIndex;
	if (r || this.skipSC(), s = i ? this.parseWithFallback(tu, a) : a.call(this, this.tokenIndex), r && s.type === "Value" && s.children.isEmpty) {
		for (let e = c - this.tokenIndex; e <= 0; e++) if (this.lookupType(e) === 13) {
			s.children.appendData({
				type: "WhiteSpace",
				loc: null,
				value: " "
			});
			break;
		}
	}
	return this.isDelim(ou) && (o = au.call(this), this.skipSC()), this.eof === !1 && this.tokenType !== 17 && this.isBalanceEdge(t) === !1 && this.error(), {
		type: "Declaration",
		loc: this.getLocation(e, this.tokenStart),
		important: o,
		property: n,
		value: s
	};
}
function ru(e) {
	this.token(1, e.property), this.token(16, ":"), this.node(e.value), e.important && (this.token(9, "!"), this.token(1, e.important === !0 ? "important" : e.important));
}
function iu() {
	let e = this.tokenStart;
	if (this.tokenType === 9) switch (this.charCodeAt(this.tokenStart)) {
		case uu:
		case cu:
		case du:
		case su:
		case lu:
			this.next();
			break;
		case fu: this.next(), this.isDelim(fu) && this.next();
	}
	return this.tokenType === 4 ? this.eat(4) : this.eat(1), this.substrToCursor(e);
}
function au() {
	this.eat(9), this.skipSC();
	let e = this.consume(1);
	return e === "important" || e;
}
var ou, su, cu, lu, uu, du, fu, pu, mu, hu;
function gu() {
	return (gu = e((() => {
		wi(), k(), ou = 33, su = 35, cu = 36, lu = 38, uu = 42, du = 43, fu = 47, pu = "Declaration", mu = "declaration", hu = {
			important: [Boolean, String],
			property: String,
			value: ["Value", "Raw"]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/DeclarationList.js
var _u = /* @__PURE__ */ t({
	generate: () => bu,
	name: () => Su,
	parse: () => yu,
	structure: () => Cu
});
function vu() {
	return this.Raw(this.consumeUntilSemicolonIncluded, !0);
}
function yu() {
	let e = this.createList();
	for (; !this.eof;) switch (this.tokenType) {
		case 13:
		case 25:
		case 17:
			this.next();
			break;
		case 3:
			e.push(this.parseWithFallback(this.Atrule.bind(this, !0), vu));
			break;
		default: this.isDelim(xu) ? e.push(this.parseWithFallback(this.Rule, vu)) : e.push(this.parseWithFallback(this.Declaration, vu));
	}
	return {
		type: "DeclarationList",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function bu(e) {
	this.children(e, (e) => {
		e.type === "Declaration" && this.token(17, ";");
	});
}
var xu, Su, Cu;
function wu() {
	return (wu = e((() => {
		k(), xu = 38, Su = "DeclarationList", Cu = { children: [[
			"Declaration",
			"Atrule",
			"Rule"
		]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Dimension.js
var Tu = /* @__PURE__ */ t({
	generate: () => Du,
	name: () => Ou,
	parse: () => Eu,
	structure: () => ku
});
function Eu() {
	let e = this.tokenStart, t = this.consumeNumber(12);
	return {
		type: "Dimension",
		loc: this.getLocation(e, this.tokenStart),
		value: t,
		unit: this.substring(e + t.length, this.tokenStart)
	};
}
function Du(e) {
	this.token(12, e.value + e.unit);
}
var Ou, ku;
function Au() {
	return (Au = e((() => {
		k(), Ou = "Dimension", ku = {
			value: String,
			unit: String
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Feature.js
var ju = /* @__PURE__ */ t({
	generate: () => Nu,
	name: () => Fu,
	parse: () => Mu,
	structure: () => Iu
});
function Mu(e) {
	let t = this.tokenStart, n, r = null;
	if (this.eat(21), this.skipSC(), n = this.consume(1), this.skipSC(), this.tokenType !== 22) {
		switch (this.eat(16), this.skipSC(), this.tokenType) {
			case 10:
				r = this.lookupNonWSType(1) === 9 ? this.Ratio() : this.Number();
				break;
			case 12:
				r = this.Dimension();
				break;
			case 1:
				r = this.Identifier();
				break;
			case 2:
				r = this.parseWithFallback(() => {
					let e = this.Function(this.readSequence, this.scope.Value);
					return this.skipSC(), this.isDelim(Pu) && this.error(), e;
				}, () => this.Ratio());
				break;
			default: this.error("Number, dimension, ratio or identifier is expected");
		}
		this.skipSC();
	}
	return this.eof || this.eat(22), {
		type: "Feature",
		loc: this.getLocation(t, this.tokenStart),
		kind: e,
		name: n,
		value: r
	};
}
function Nu(e) {
	this.token(21, "("), this.token(1, e.name), e.value !== null && (this.token(16, ":"), this.node(e.value)), this.token(22, ")");
}
var Pu, Fu, Iu;
function Lu() {
	return (Lu = e((() => {
		k(), Pu = 47, Fu = "Feature", Iu = {
			kind: String,
			name: String,
			value: [
				"Identifier",
				"Number",
				"Dimension",
				"Ratio",
				"Function",
				null
			]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/FeatureFunction.js
var Ru = /* @__PURE__ */ t({
	generate: () => Vu,
	name: () => Hu,
	parse: () => Bu,
	structure: () => Uu
});
function zu(e, t) {
	let n = (this.features[e] || {})[t];
	return typeof n != "function" && this.error(`Unknown feature ${t}()`), n;
}
function Bu(e = "unknown") {
	let t = this.tokenStart, n = this.consumeFunctionName(), r = zu.call(this, e, n.toLowerCase());
	this.skipSC();
	let i = this.parseWithFallback(() => {
		let e = this.tokenIndex, t = r.call(this);
		return this.eof === !1 && this.isBalanceEdge(e) === !1 && this.error(), t;
	}, () => this.Raw(null, !1));
	return this.eof || this.eat(22), {
		type: "FeatureFunction",
		loc: this.getLocation(t, this.tokenStart),
		kind: e,
		feature: n,
		value: i
	};
}
function Vu(e) {
	this.token(2, e.feature + "("), this.node(e.value), this.token(22, ")");
}
var Hu, Uu;
function Wu() {
	return (Wu = e((() => {
		k(), Hu = "FeatureFunction", Uu = {
			kind: String,
			feature: String,
			value: ["Declaration", "Selector"]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/FeatureRange.js
var Gu = /* @__PURE__ */ t({
	generate: () => Yu,
	name: () => ed,
	parse: () => Ju,
	structure: () => td
});
function Ku() {
	switch (this.skipSC(), this.tokenType) {
		case 10: return this.isDelim(Xu, this.lookupOffsetNonSC(1)) ? this.Ratio() : this.Number();
		case 12: return this.Dimension();
		case 1: return this.Identifier();
		case 2: return this.parseWithFallback(() => {
			let e = this.Function(this.readSequence, this.scope.Value);
			return this.skipSC(), this.isDelim(Xu) && this.error(), e;
		}, () => this.Ratio());
		default: this.error("Number, dimension, ratio or identifier is expected");
	}
}
function qu(e) {
	if (this.skipSC(), this.isDelim(Zu) || this.isDelim($u)) {
		let e = this.source[this.tokenStart];
		return this.next(), this.isDelim(Qu) ? (this.next(), e + "=") : e;
	}
	if (this.isDelim(Qu)) return "=";
	this.error(`Expected ${e ? "\":\", " : ""}"<", ">", "=" or ")"`);
}
function Ju(e = "unknown") {
	let t = this.tokenStart;
	this.skipSC(), this.eat(21);
	let n = Ku.call(this), r = qu.call(this, n.type === "Identifier"), i = Ku.call(this), a = null, o = null;
	return this.lookupNonWSType(0) !== 22 && (a = qu.call(this), o = Ku.call(this)), this.skipSC(), this.eat(22), {
		type: "FeatureRange",
		loc: this.getLocation(t, this.tokenStart),
		kind: e,
		left: n,
		leftComparison: r,
		middle: i,
		rightComparison: a,
		right: o
	};
}
function Yu(e) {
	this.token(21, "("), this.node(e.left), this.tokenize(e.leftComparison), this.node(e.middle), e.right && (this.tokenize(e.rightComparison), this.node(e.right)), this.token(22, ")");
}
var Xu, Zu, Qu, $u, ed, td;
function nd() {
	return (nd = e((() => {
		k(), Xu = 47, Zu = 60, Qu = 61, $u = 62, ed = "FeatureRange", td = {
			kind: String,
			left: [
				"Identifier",
				"Number",
				"Dimension",
				"Ratio",
				"Function"
			],
			leftComparison: String,
			middle: [
				"Identifier",
				"Number",
				"Dimension",
				"Ratio",
				"Function"
			],
			rightComparison: [String, null],
			right: [
				"Identifier",
				"Number",
				"Dimension",
				"Ratio",
				"Function",
				null
			]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Function.js
var rd = /* @__PURE__ */ t({
	generate: () => ad,
	name: () => od,
	parse: () => id,
	structure: () => cd,
	walkContext: () => sd
});
function id(e, t) {
	let n = this.tokenStart, r = this.consumeFunctionName(), i = r.toLowerCase(), a;
	return a = t.hasOwnProperty(i) ? t[i].call(this, t) : e.call(this, t), this.eof || this.eat(22), {
		type: "Function",
		loc: this.getLocation(n, this.tokenStart),
		name: r,
		children: a
	};
}
function ad(e) {
	this.token(2, e.name + "("), this.children(e), this.token(22, ")");
}
var od, sd, cd;
function ld() {
	return (ld = e((() => {
		k(), od = "Function", sd = "function", cd = {
			name: String,
			children: [[]]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/GeneralEnclosed.js
var ud = /* @__PURE__ */ t({
	generate: () => fd,
	name: () => pd,
	parse: () => dd,
	structure: () => md
});
function dd(e) {
	let t = this.tokenStart, n = null;
	this.tokenType === 2 ? n = this.consumeFunctionName() : this.eat(21);
	let r = this.parseWithFallback(() => {
		let e = this.tokenIndex, t = this.readSequence(this.scope.Value);
		return this.eof === !1 && this.isBalanceEdge(e) === !1 && this.error(), t;
	}, () => this.createSingleNodeList(this.Raw(null, !1)));
	return this.eof || this.eat(22), {
		type: "GeneralEnclosed",
		loc: this.getLocation(t, this.tokenStart),
		kind: e,
		function: n,
		children: r
	};
}
function fd(e) {
	e.function ? this.token(2, e.function + "(") : this.token(21, "("), this.children(e), this.token(22, ")");
}
var pd, md;
function hd() {
	return (hd = e((() => {
		k(), pd = "GeneralEnclosed", md = {
			kind: String,
			function: [String, null],
			children: [[]]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Hash.js
var gd = /* @__PURE__ */ t({
	generate: () => vd,
	name: () => yd,
	parse: () => _d,
	structure: () => bd,
	xxx: () => "XXX"
});
function _d() {
	let e = this.tokenStart;
	return this.eat(4), {
		type: "Hash",
		loc: this.getLocation(e, this.tokenStart),
		value: this.substrToCursor(e + 1)
	};
}
function vd(e) {
	this.token(4, "#" + e.value);
}
var yd, bd;
function xd() {
	return (xd = e((() => {
		k(), yd = "Hash", bd = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Layer.js
var Sd = /* @__PURE__ */ t({
	generate: () => wd,
	name: () => Ed,
	parse: () => Cd,
	structure: () => Dd
});
function Cd() {
	let e = this.tokenStart, t = this.consume(1);
	for (; this.isDelim(Td);) this.eat(9), t += "." + this.consume(1);
	return {
		type: "Layer",
		loc: this.getLocation(e, this.tokenStart),
		name: t
	};
}
function wd(e) {
	this.tokenize(e.name);
}
var Td, Ed, Dd;
function Od() {
	return (Od = e((() => {
		k(), Td = 46, Ed = "Layer", Dd = { name: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/LayerList.js
var kd = /* @__PURE__ */ t({
	generate: () => jd,
	name: () => Md,
	parse: () => Ad,
	structure: () => Nd
});
function Ad() {
	let e = this.createList();
	for (this.skipSC(); !this.eof && (e.push(this.Layer()), this.lookupTypeNonSC(0) === 18);) this.skipSC(), this.next(), this.skipSC();
	return {
		type: "LayerList",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function jd(e) {
	this.children(e, () => this.token(18, ","));
}
var Md, Nd;
function Pd() {
	return (Pd = e((() => {
		k(), Md = "LayerList", Nd = { children: [["Layer"]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/MediaQuery.js
var Fd = /* @__PURE__ */ t({
	generate: () => Ld,
	name: () => Rd,
	parse: () => Id,
	structure: () => zd
});
function Id() {
	let e = this.tokenStart, t = null, n = null, r = null;
	if (this.skipSC(), this.tokenType === 1 && this.lookupTypeNonSC(1) !== 21) {
		let e = this.consume(1), i = e.toLowerCase();
		switch (i === "not" || i === "only" ? (this.skipSC(), t = i, n = this.consume(1)) : n = e, this.lookupTypeNonSC(0)) {
			case 1:
				this.skipSC(), this.eatIdent("and"), r = this.Condition("media");
				break;
			case 23:
			case 17:
			case 18:
			case 0: break;
			default: this.error("Identifier or parenthesis is expected");
		}
	} else switch (this.tokenType) {
		case 1:
		case 21:
		case 2:
			r = this.Condition("media");
			break;
		case 23:
		case 17:
		case 0: break;
		default: this.error("Identifier or parenthesis is expected");
	}
	return {
		type: "MediaQuery",
		loc: this.getLocation(e, this.tokenStart),
		modifier: t,
		mediaType: n,
		condition: r
	};
}
function Ld(e) {
	e.mediaType ? (e.modifier && this.token(1, e.modifier), this.token(1, e.mediaType), e.condition && (this.token(1, "and"), this.node(e.condition))) : e.condition && this.node(e.condition);
}
var Rd, zd;
function Bd() {
	return (Bd = e((() => {
		k(), Rd = "MediaQuery", zd = {
			modifier: [String, null],
			mediaType: [String, null],
			condition: ["Condition", null]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/MediaQueryList.js
var Vd = /* @__PURE__ */ t({
	generate: () => Ud,
	name: () => Wd,
	parse: () => Hd,
	structure: () => Gd
});
function Hd() {
	let e = this.createList();
	for (this.skipSC(); !this.eof && (e.push(this.MediaQuery()), this.tokenType === 18);) this.next();
	return {
		type: "MediaQueryList",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function Ud(e) {
	this.children(e, () => this.token(18, ","));
}
var Wd, Gd;
function Kd() {
	return (Kd = e((() => {
		k(), Wd = "MediaQueryList", Gd = { children: [["MediaQuery"]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Number.js
var qd = /* @__PURE__ */ t({
	generate: () => Yd,
	name: () => Xd,
	parse: () => Jd,
	structure: () => Zd
});
function Jd() {
	return {
		type: "Number",
		loc: this.getLocation(this.tokenStart, this.tokenEnd),
		value: this.consume(10)
	};
}
function Yd(e) {
	this.token(10, e.value);
}
var Xd, Zd;
function Qd() {
	return (Qd = e((() => {
		k(), Xd = "Number", Zd = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Parentheses.js
var $d = /* @__PURE__ */ t({
	generate: () => tf,
	name: () => nf,
	parse: () => ef,
	structure: () => rf
});
function ef(e, t) {
	let n = this.tokenStart, r = null;
	return this.eat(21), r = e.call(this, t), this.eof || this.eat(22), {
		type: "Parentheses",
		loc: this.getLocation(n, this.tokenStart),
		children: r
	};
}
function tf(e) {
	this.token(21, "("), this.children(e), this.token(22, ")");
}
var nf, rf;
function af() {
	return (af = e((() => {
		k(), nf = "Parentheses", rf = { children: [[]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Ratio.js
var of = /* @__PURE__ */ t({
	generate: () => lf,
	name: () => df,
	parse: () => cf,
	structure: () => ff
});
function sf() {
	switch (this.skipSC(), this.tokenType) {
		case 10: return this.Number();
		case 2: return this.Function(this.readSequence, this.scope.Value);
		default: this.error("Number of function is expected");
	}
}
function cf() {
	let e = this.tokenStart, t = sf.call(this), n = null;
	return this.skipSC(), this.isDelim(uf) && (this.eatDelim(uf), n = sf.call(this)), {
		type: "Ratio",
		loc: this.getLocation(e, this.tokenStart),
		left: t,
		right: n
	};
}
function lf(e) {
	this.node(e.left), this.token(9, "/"), e.right ? this.node(e.right) : this.node(10, 1);
}
var uf, df, ff;
function pf() {
	return (pf = e((() => {
		k(), uf = 47, df = "Ratio", ff = {
			left: ["Number", "Function"],
			right: [
				"Number",
				"Function",
				null
			]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Rule.js
var mf = /* @__PURE__ */ t({
	generate: () => vf,
	name: () => yf,
	parse: () => _f,
	structure: () => xf,
	walkContext: () => bf
});
function hf() {
	return this.Raw(this.consumeUntilLeftCurlyBracket, !0);
}
function gf() {
	let e = this.SelectorList();
	return e.type !== "Raw" && this.eof === !1 && this.tokenType !== 23 && this.error(), e;
}
function _f() {
	let e = this.tokenIndex, t = this.tokenStart, n, r;
	return n = this.parseRulePrelude ? this.parseWithFallback(gf, hf) : hf.call(this, e), r = this.Block(!0), {
		type: "Rule",
		loc: this.getLocation(t, this.tokenStart),
		prelude: n,
		block: r
	};
}
function vf(e) {
	this.node(e.prelude), this.node(e.block);
}
var yf, bf, xf;
function Sf() {
	return (Sf = e((() => {
		k(), yf = "Rule", bf = "rule", xf = {
			prelude: ["SelectorList", "Raw"],
			block: ["Block"]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Scope.js
var Cf = /* @__PURE__ */ t({
	generate: () => Tf,
	name: () => Ef,
	parse: () => wf,
	structure: () => Df
});
function wf() {
	let e = null, t = null;
	this.skipSC();
	let n = this.tokenStart;
	return this.tokenType === 21 && (this.next(), this.skipSC(), e = this.parseWithFallback(this.SelectorList, () => this.Raw(!1, !0)), this.skipSC(), this.eat(22)), this.lookupNonWSType(0) === 1 && (this.skipSC(), this.eatIdent("to"), this.skipSC(), this.eat(21), this.skipSC(), t = this.parseWithFallback(this.SelectorList, () => this.Raw(!1, !0)), this.skipSC(), this.eat(22)), {
		type: "Scope",
		loc: this.getLocation(n, this.tokenStart),
		root: e,
		limit: t
	};
}
function Tf(e) {
	e.root && (this.token(21, "("), this.node(e.root), this.token(22, ")")), e.limit && (this.token(1, "to"), this.token(21, "("), this.node(e.limit), this.token(22, ")"));
}
var Ef, Df;
function Of() {
	return (Of = e((() => {
		k(), Ef = "Scope", Df = {
			root: [
				"SelectorList",
				"Raw",
				null
			],
			limit: [
				"SelectorList",
				"Raw",
				null
			]
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/StyleSheet.js
var kf = /* @__PURE__ */ t({
	generate: () => Mf,
	name: () => Pf,
	parse: () => jf,
	structure: () => If,
	walkContext: () => Ff
});
function Af() {
	return this.Raw(null, !1);
}
function jf() {
	let e = this.tokenStart, t = this.createList(), n;
	for (; !this.eof;) {
		switch (this.tokenType) {
			case 13:
				this.next();
				continue;
			case 25:
				if (this.charCodeAt(this.tokenStart + 2) !== Nf) {
					this.next();
					continue;
				}
				n = this.Comment();
				break;
			case 14:
				n = this.CDO();
				break;
			case 15:
				n = this.CDC();
				break;
			case 3:
				n = this.parseWithFallback(this.Atrule, Af);
				break;
			default: n = this.parseWithFallback(this.Rule, Af);
		}
		t.push(n);
	}
	return {
		type: "StyleSheet",
		loc: this.getLocation(e, this.tokenStart),
		children: t
	};
}
function Mf(e) {
	this.children(e);
}
var Nf, Pf, Ff, If;
function Lf() {
	return (Lf = e((() => {
		k(), Nf = 33, Pf = "StyleSheet", Ff = "stylesheet", If = { children: [[
			"Comment",
			"CDO",
			"CDC",
			"Atrule",
			"Rule",
			"Raw"
		]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/SupportsDeclaration.js
var Rf = /* @__PURE__ */ t({
	generate: () => Bf,
	name: () => Vf,
	parse: () => zf,
	structure: () => Hf
});
function zf() {
	let e = this.tokenStart;
	this.eat(21), this.skipSC();
	let t = this.Declaration();
	return this.eof || this.eat(22), {
		type: "SupportsDeclaration",
		loc: this.getLocation(e, this.tokenStart),
		declaration: t
	};
}
function Bf(e) {
	this.token(21, "("), this.node(e.declaration), this.token(22, ")");
}
var Vf, Hf;
function Uf() {
	return (Uf = e((() => {
		k(), Vf = "SupportsDeclaration", Hf = { declaration: "Declaration" };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/UnicodeRange.js
var Wf = /* @__PURE__ */ t({
	generate: () => Xf,
	name: () => ep,
	parse: () => Yf,
	structure: () => tp
});
function Gf(e, t) {
	let n = 0;
	for (let r = this.tokenStart + e; r < this.tokenEnd; r++) {
		let i = this.charCodeAt(r);
		if (i === Qf && t && n !== 0) return Gf.call(this, e + n + 1, !1), -1;
		m(i) || this.error(t && n !== 0 ? "Hyphen minus" + (n < 6 ? " or hex digit" : "") + " is expected" : n < 6 ? "Hex digit is expected" : "Unexpected input", r), ++n > 6 && this.error("Too many hex digits", r);
	}
	return this.next(), n;
}
function Kf(e) {
	let t = 0;
	for (; this.isDelim($f);) ++t > e && this.error("Too many question marks"), this.next();
}
function qf(e) {
	this.charCodeAt(this.tokenStart) !== e && this.error((e === Zf ? "Plus sign" : "Hyphen minus") + " is expected");
}
function Jf() {
	let e = 0;
	switch (this.tokenType) {
		case 10:
			if (e = Gf.call(this, 1, !0), this.isDelim($f)) {
				Kf.call(this, 6 - e);
				break;
			}
			if (this.tokenType === 12 || this.tokenType === 10) {
				qf.call(this, Qf), Gf.call(this, 1, !1);
				break;
			}
			break;
		case 12:
			e = Gf.call(this, 1, !0), e > 0 && Kf.call(this, 6 - e);
			break;
		default:
			if (this.eatDelim(Zf), this.tokenType === 1) {
				e = Gf.call(this, 0, !0), e > 0 && Kf.call(this, 6 - e);
				break;
			}
			if (this.isDelim($f)) {
				this.next(), Kf.call(this, 5);
				break;
			}
			this.error("Hex digit or question mark is expected");
	}
}
function Yf() {
	let e = this.tokenStart;
	return this.eatIdent("u"), Jf.call(this), {
		type: "UnicodeRange",
		loc: this.getLocation(e, this.tokenStart),
		value: this.substrToCursor(e)
	};
}
function Xf(e) {
	this.tokenize(e.value);
}
var Zf, Qf, $f, ep, tp;
function np() {
	return (np = e((() => {
		k(), Zf = 43, Qf = 45, $f = 63, ep = "UnicodeRange", tp = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Url.js
var rp = /* @__PURE__ */ t({
	generate: () => ap,
	name: () => "Url",
	parse: () => ip,
	structure: () => op
});
function ip() {
	let e = this.tokenStart, t;
	switch (this.tokenType) {
		case 7:
			t = Ti(this.consume(7));
			break;
		case 2:
			this.cmpStr(this.tokenStart, this.tokenEnd, "url(") || this.error("Function name must be `url`"), this.eat(2), this.skipSC(), t = zr(this.consume(5)), this.skipSC(), this.eof || this.eat(22);
			break;
		default: this.error("Url or Function is expected");
	}
	return {
		type: "Url",
		loc: this.getLocation(e, this.tokenStart),
		value: t
	};
}
function ap(e) {
	this.token(7, Ei(e.value));
}
var op;
function sp() {
	return (sp = e((() => {
		Ni(), Wr(), k(), op = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Value.js
var cp = /* @__PURE__ */ t({
	generate: () => up,
	name: () => dp,
	parse: () => lp,
	structure: () => fp
});
function lp() {
	let e = this.tokenStart, t = this.readSequence(this.scope.Value);
	return {
		type: "Value",
		loc: this.getLocation(e, this.tokenStart),
		children: t
	};
}
function up(e) {
	this.children(e);
}
var dp, fp;
function pp() {
	return (pp = e((() => {
		dp = "Value", fp = { children: [[]] };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/WhiteSpace.js
var mp = /* @__PURE__ */ t({
	generate: () => gp,
	name: () => vp,
	parse: () => hp,
	structure: () => yp
});
function hp() {
	return this.eat(13), _p;
}
function gp(e) {
	this.token(13, e.value);
}
var _p, vp, yp;
function bp() {
	return (bp = e((() => {
		k(), _p = Object.freeze({
			type: "WhiteSpace",
			loc: null,
			value: " "
		}), vp = "WhiteSpace", yp = { value: String };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/index.js
var xp = /* @__PURE__ */ t({
	AnPlusB: () => It,
	Atrule: () => Gc,
	AtrulePrelude: () => el,
	AttributeSelector: () => Kt,
	Block: () => sl,
	Brackets: () => yl,
	CDC: () => Tl,
	CDO: () => Al,
	ClassSelector: () => sn,
	Combinator: () => mn,
	Comment: () => Fl,
	Condition: () => Ul,
	Declaration: () => Ql,
	DeclarationList: () => _u,
	Dimension: () => Tu,
	Feature: () => ju,
	FeatureFunction: () => Ru,
	FeatureRange: () => Gu,
	Function: () => rd,
	GeneralEnclosed: () => ud,
	Hash: () => gd,
	IdSelector: () => An,
	Identifier: () => wn,
	Layer: () => Sd,
	LayerList: () => kd,
	MediaQuery: () => Fd,
	MediaQueryList: () => Vd,
	NestingSelector: () => In,
	Nth: () => Un,
	Number: () => qd,
	Operator: () => Jn,
	Parentheses: () => $d,
	Percentage: () => er,
	PseudoClassSelector: () => or,
	PseudoElementSelector: () => pr,
	Ratio: () => of,
	Raw: () => br,
	Rule: () => mf,
	Scope: () => Cf,
	Selector: () => Er,
	SelectorList: () => Mr,
	String: () => Gr,
	StyleSheet: () => kf,
	SupportsDeclaration: () => Rf,
	TypeSelector: () => Zr,
	UnicodeRange: () => Wf,
	Url: () => rp,
	Value: () => cp,
	WhiteSpace: () => mp
});
function Sp() {
	return (Sp = e((() => {
		Gt(), $c(), ol(), on(), vl(), wl(), kl(), Pl(), pn(), Cn(), Hl(), Zl(), gu(), wu(), Au(), Lu(), Wu(), nd(), ld(), hd(), xd(), kn(), Fn(), Od(), Pd(), Bd(), Kd(), Hn(), qn(), Qd(), $n(), af(), ar(), fr(), yr(), pf(), Tr(), Sf(), Of(), jr(), Rr(), Xr(), Lf(), Uf(), ai(), np(), sp(), pp(), bp();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/config/lexer.js
var Cp;
function wp() {
	return (wp = e((() => {
		wa(), Wc(), Sp(), Cp = {
			generic: !0,
			cssWideKeywords: Ca,
			...Uc,
			node: xp
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/container.js
var Tp, Ep;
function Dp() {
	return (Dp = e((() => {
		k(), Tp = /* @__PURE__ */ new Set([
			"none",
			"and",
			"not",
			"or"
		]), Ep = { parse: {
			prelude() {
				let e = this.createList();
				if (this.tokenType === 1) {
					let t = this.substring(this.tokenStart, this.tokenEnd);
					Tp.has(t.toLowerCase()) || e.push(this.Identifier());
				}
				return e.push(this.Condition("container")), e;
			},
			block(e = !1) {
				return this.Block(e);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/font-face.js
var Op;
function kp() {
	return (kp = e((() => {
		Op = { parse: {
			prelude: null,
			block() {
				return this.Block(!0);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/import.js
function Ap(e, t) {
	return this.parseWithFallback(() => {
		try {
			return e.call(this);
		} finally {
			this.skipSC(), this.lookupNonWSType(0) !== 22 && this.error();
		}
	}, t || (() => this.Raw(null, !0)));
}
var jp, Mp;
function Np() {
	return (Np = e((() => {
		k(), jp = {
			layer() {
				this.skipSC();
				let e = this.createList(), t = Ap.call(this, this.Layer);
				return (t.type !== "Raw" || t.value !== "") && e.push(t), e;
			},
			supports() {
				this.skipSC();
				let e = this.createList(), t = Ap.call(this, this.Declaration, () => Ap.call(this, () => this.Condition("supports")));
				return (t.type !== "Raw" || t.value !== "") && e.push(t), e;
			}
		}, Mp = { parse: {
			prelude() {
				let e = this.createList();
				switch (this.tokenType) {
					case 5:
						e.push(this.String());
						break;
					case 7:
					case 2:
						e.push(this.Url());
						break;
					default: this.error("String or url() is expected");
				}
				return this.skipSC(), this.tokenType === 1 && this.cmpStr(this.tokenStart, this.tokenEnd, "layer") ? e.push(this.Identifier()) : this.tokenType === 2 && this.cmpStr(this.tokenStart, this.tokenEnd, "layer(") && e.push(this.Function(null, jp)), this.skipSC(), this.tokenType === 2 && this.cmpStr(this.tokenStart, this.tokenEnd, "supports(") && e.push(this.Function(null, jp)), (this.lookupNonWSType(0) === 1 || this.lookupNonWSType(0) === 21) && e.push(this.MediaQueryList()), e;
			},
			block: null
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/layer.js
var Pp;
function Fp() {
	return (Fp = e((() => {
		Pp = { parse: {
			prelude() {
				return this.createSingleNodeList(this.LayerList());
			},
			block() {
				return this.Block(!1);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/media.js
var Ip;
function Lp() {
	return (Lp = e((() => {
		Ip = { parse: {
			prelude() {
				return this.createSingleNodeList(this.MediaQueryList());
			},
			block(e = !1) {
				return this.Block(e);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/nest.js
var Rp;
function zp() {
	return (zp = e((() => {
		Rp = { parse: {
			prelude() {
				return this.createSingleNodeList(this.SelectorList());
			},
			block() {
				return this.Block(!0);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/page.js
var Bp;
function Vp() {
	return (Vp = e((() => {
		Bp = { parse: {
			prelude() {
				return this.createSingleNodeList(this.SelectorList());
			},
			block() {
				return this.Block(!0);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/scope.js
var Hp;
function Up() {
	return (Up = e((() => {
		Hp = { parse: {
			prelude() {
				return this.createSingleNodeList(this.Scope());
			},
			block(e = !1) {
				return this.Block(e);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/starting-style.js
var Wp;
function Gp() {
	return (Gp = e((() => {
		Wp = { parse: {
			prelude: null,
			block(e = !1) {
				return this.Block(e);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/supports.js
var Kp;
function qp() {
	return (qp = e((() => {
		Kp = { parse: {
			prelude() {
				return this.createSingleNodeList(this.Condition("supports"));
			},
			block(e = !1) {
				return this.Block(e);
			}
		} };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/index.js
var Jp;
function Yp() {
	return (Yp = e((() => {
		Dp(), kp(), Np(), Fp(), Lp(), zp(), Vp(), Up(), Gp(), qp(), Jp = {
			container: Ep,
			"font-face": Op,
			import: Mp,
			layer: Pp,
			media: Ip,
			nest: Rp,
			page: Bp,
			scope: Hp,
			"starting-style": Wp,
			supports: Kp
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/index-parse.js
var Xp = /* @__PURE__ */ t({
	AnPlusB: () => zt,
	Atrule: () => Jc,
	AtrulePrelude: () => tl,
	AttributeSelector: () => Yt,
	Block: () => fl,
	Brackets: () => bl,
	CDC: () => El,
	CDO: () => jl,
	ClassSelector: () => cn,
	Combinator: () => hn,
	Comment: () => Il,
	Condition: () => Gl,
	Declaration: () => nu,
	DeclarationList: () => yu,
	Dimension: () => Eu,
	Feature: () => Mu,
	FeatureFunction: () => Bu,
	FeatureRange: () => Ju,
	Function: () => id,
	GeneralEnclosed: () => dd,
	Hash: () => _d,
	IdSelector: () => jn,
	Identifier: () => Tn,
	Layer: () => Cd,
	LayerList: () => Ad,
	MediaQuery: () => Id,
	MediaQueryList: () => Hd,
	NestingSelector: () => Ln,
	Nth: () => Wn,
	Number: () => Jd,
	Operator: () => Yn,
	Parentheses: () => ef,
	Percentage: () => tr,
	PseudoClassSelector: () => sr,
	PseudoElementSelector: () => mr,
	Ratio: () => cf,
	Raw: () => Sr,
	Rule: () => _f,
	Scope: () => wf,
	Selector: () => Dr,
	SelectorList: () => Nr,
	String: () => Kr,
	StyleSheet: () => jf,
	SupportsDeclaration: () => zf,
	TypeSelector: () => $r,
	UnicodeRange: () => Yf,
	Url: () => ip,
	Value: () => lp,
	WhiteSpace: () => hp
});
function Zp() {
	return (Zp = e((() => {
		Gt(), $c(), ol(), on(), vl(), wl(), kl(), Pl(), pn(), Cn(), Hl(), Zl(), gu(), wu(), Au(), Lu(), Wu(), nd(), ld(), hd(), xd(), kn(), Fn(), Od(), Pd(), Bd(), Kd(), Hn(), qn(), Qd(), $n(), af(), ar(), fr(), yr(), pf(), Tr(), Sf(), Of(), jr(), Rr(), Xr(), Lf(), Uf(), ai(), np(), sp(), pp(), bp();
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/config/parser.js
var Qp;
function $p() {
	return ($p = e((() => {
		Dt(), Yp(), Ft(), Zp(), Qp = {
			parseContext: {
				default: "StyleSheet",
				stylesheet: "StyleSheet",
				atrule: "Atrule",
				atrulePrelude(e) {
					return this.AtrulePrelude(e.atrule ? String(e.atrule) : null);
				},
				mediaQueryList: "MediaQueryList",
				mediaQuery: "MediaQuery",
				condition(e) {
					return this.Condition(e.kind);
				},
				rule: "Rule",
				selectorList: "SelectorList",
				selector: "Selector",
				block() {
					return this.Block(!0);
				},
				declarationList: "DeclarationList",
				declaration: "Declaration",
				value: "Value"
			},
			features: {
				supports: { selector() {
					return this.Selector();
				} },
				container: { style() {
					return this.Declaration();
				} }
			},
			scope: Et,
			atrule: Jp,
			pseudo: Pt,
			node: Xp
		};
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/config/walker.js
var em;
function tm() {
	return (tm = e((() => {
		Sp(), em = { node: xp };
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/index.js
var nm;
function rm() {
	return (rm = e((() => {
		Hc(), wp(), $p(), tm(), nm = Vc({
			...Cp,
			...Qp,
			...em
		});
	})))();
}
// node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/index.js
var im, am, om, sm, cm, lm, um, dm, fm, pm, mm, hm;
function gm() {
	return (gm = e((() => {
		rm(), k(), hi(), {tokenize: im, parse: am, generate: om, lexer: sm, createLexer: cm, walk: lm, find: um, findLast: dm, findAll: fm, toPlainObject: pm, fromPlainObject: mm, fork: hm} = nm;
	})))();
}
export { im as a, pi as c, ui as d, zr as f, Ie as h, am as i, hi as l, k as m, om as n, lm as o, Wr as p, gm as r, fi as s, hm as t, di as u };
