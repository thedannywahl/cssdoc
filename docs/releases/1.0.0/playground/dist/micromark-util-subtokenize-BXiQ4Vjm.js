import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { r as t } from "./micromark-util-chunked-nWECEbl4.js";
// node_modules/.pnpm/micromark-util-subtokenize@2.1.0/node_modules/micromark-util-subtokenize/lib/splice-buffer.js
function n(e, t) {
	let n = 0;
	if (t.length < 1e4) e.push(...t);
	else for (; n < t.length;) e.push(...t.slice(n, n + 1e4)), n += 1e4;
}
var r;
function i() {
	return (i = e((() => {
		r = class {
			constructor(e) {
				this.left = e ? [...e] : [], this.right = [];
			}
			get(e) {
				if (e < 0 || e >= this.left.length + this.right.length) throw RangeError("Cannot access index `" + e + "` in a splice buffer of size `" + (this.left.length + this.right.length) + "`");
				return e < this.left.length ? this.left[e] : this.right[this.right.length - e + this.left.length - 1];
			}
			get length() {
				return this.left.length + this.right.length;
			}
			shift() {
				return this.setCursor(0), this.right.pop();
			}
			slice(e, t) {
				let n = t ?? 1e400;
				return n < this.left.length ? this.left.slice(e, n) : e > this.left.length ? this.right.slice(this.right.length - n + this.left.length, this.right.length - e + this.left.length).reverse() : this.left.slice(e).concat(this.right.slice(this.right.length - n + this.left.length).reverse());
			}
			splice(e, t, r) {
				let i = t || 0;
				this.setCursor(Math.trunc(e));
				let a = this.right.splice(this.right.length - i, 1e400);
				return r && n(this.left, r), a.reverse();
			}
			pop() {
				return this.setCursor(1e400), this.left.pop();
			}
			push(e) {
				this.setCursor(1e400), this.left.push(e);
			}
			pushMany(e) {
				this.setCursor(1e400), n(this.left, e);
			}
			unshift(e) {
				this.setCursor(0), this.right.push(e);
			}
			unshiftMany(e) {
				this.setCursor(0), n(this.right, e.reverse());
			}
			setCursor(e) {
				if (!(e === this.left.length || e > this.left.length && this.right.length === 0 || e < 0 && this.left.length === 0)) {
					if (e < this.left.length) {
						let t = this.left.splice(e, 1e400);
						n(this.right, t.reverse());
					} else {
						let t = this.right.splice(this.left.length + this.right.length - e, 1e400);
						n(this.left, t.reverse());
					}
				}
			}
		};
	})))();
}
// node_modules/.pnpm/micromark-util-subtokenize@2.1.0/node_modules/micromark-util-subtokenize/index.js
function a(e) {
	let n = {}, i = -1, a, s, c, l, u, d, f, p = new r(e);
	for (; ++i < p.length;) {
		for (; i in n;) i = n[i];
		if (a = p.get(i), i && a[1].type === "chunkFlow" && p.get(i - 1)[1].type === "listItemPrefix" && (d = a[1]._tokenizer.events, c = 0, c < d.length && d[c][1].type === "lineEndingBlank" && (c += 2), c < d.length && d[c][1].type === "content")) for (; ++c < d.length && d[c][1].type !== "content";) d[c][1].type === "chunkText" && (d[c][1]._isInFirstContentOfListItem = !0, c++);
		if (a[0] === "enter") a[1].contentType && (Object.assign(n, o(p, i)), i = n[i], f = !0);
		else if (a[1]._container) {
			for (c = i, s = void 0; c--;) if (l = p.get(c), l[1].type === "lineEnding" || l[1].type === "lineEndingBlank") l[0] === "enter" && (s && (p.get(s)[1].type = "lineEndingBlank"), l[1].type = "lineEnding", s = c);
			else if (l[1].type !== "linePrefix" && l[1].type !== "listItemIndent") break;
			s && (a[1].end = { ...p.get(s)[1].start }, u = p.slice(s, i), u.unshift(a), p.splice(s, i - s + 1, u));
		}
	}
	return t(e, 0, 1e400, p.slice(0)), !f;
}
function o(e, t) {
	let n = e.get(t)[1], r = e.get(t)[2], i = t - 1, a = [], o = n._tokenizer;
	o || (o = r.parser[n.contentType](n.start), n._contentTypeTextTrailing && (o._contentTypeTextTrailing = !0));
	let s = o.events, c = [], l = {}, u, d, f = -1, p = n, m = 0, h = 0, g = [h];
	for (; p;) {
		for (; e.get(++i)[1] !== p;);
		a.push(i), p._tokenizer || (u = r.sliceStream(p), p.next || u.push(null), d && o.defineSkip(p.start), p._isInFirstContentOfListItem && (o._gfmTasklistFirstContentOfListItem = !0), o.write(u), p._isInFirstContentOfListItem && (o._gfmTasklistFirstContentOfListItem = void 0)), d = p, p = p.next;
	}
	for (p = n; ++f < s.length;) s[f][0] === "exit" && s[f - 1][0] === "enter" && s[f][1].type === s[f - 1][1].type && s[f][1].start.line !== s[f][1].end.line && (h = f + 1, g.push(h), p._tokenizer = void 0, p.previous = void 0, p = p.next);
	for (o.events = [], p ? (p._tokenizer = void 0, p.previous = void 0) : g.pop(), f = g.length; f--;) {
		let t = s.slice(g[f], g[f + 1]), n = a.pop();
		c.push([n, n + t.length - 1]), e.splice(n, 2, t);
	}
	for (c.reverse(), f = -1; ++f < c.length;) l[m + c[f][0]] = m + c[f][1], m += c[f][1] - c[f][0] - 1;
	return l;
}
function s() {
	return (s = e((() => {
		i();
	})))();
}
export { a as n, s as t };
