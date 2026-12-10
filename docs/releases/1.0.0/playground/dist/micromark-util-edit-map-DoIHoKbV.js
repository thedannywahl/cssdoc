import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/micromark-util-edit-map@1.0.0/node_modules/micromark-util-edit-map/index.js
function t(e, t, n, r, i) {
	if (n === 0 && r.length === 0) return;
	let a = e.index.get(t);
	if (a) {
		a[1] += n, i ? (r.push(...a[2]), a[2] = r) : a[2].push(...r);
		return;
	}
	let o = [
		t,
		n,
		r
	];
	e.map.push(o), e.index.set(t, o);
}
var n;
function r() {
	return (r = e((() => {
		n = class {
			constructor() {
				this.index = /* @__PURE__ */ new Map(), this.map = [];
			}
			add(e, n, r) {
				t(this, e, n, r, !1);
			}
			addBefore(e, n, r) {
				t(this, e, n, r, !0);
			}
			consume(e) {
				if (this.map.sort(function(e, t) {
					return e[0] - t[0];
				}), this.map.length === 0) return;
				let t = this.map.length, n = [];
				for (; t > 0;) --t, n.push(e.slice(this.map[t][0] + this.map[t][1]), this.map[t][2]), e.length = this.map[t][0];
				n.push(e.slice()), e.length = 0;
				let r = n.pop();
				for (; r;) {
					for (let t of r) e.push(t);
					r = n.pop();
				}
				this.map.length = 0, this.index.clear();
			}
		};
	})))();
}
export { r as n, n as t };
