import { t as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/nanoid@3.3.20/node_modules/nanoid/non-secure/index.cjs
var t = /* @__PURE__ */ e(((e, t) => {
	t.exports = {
		nanoid: (e = 21) => {
			let t = "", n = e | 0;
			for (; n-- > 0;) t += "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict"[Math.random() * 64 | 0];
			return t;
		},
		customAlphabet: (e, t = 21) => (n = t) => {
			let r = "", i = n | 0;
			for (; i-- > 0;) r += e[Math.random() * e.length | 0];
			return r;
		}
	};
}));
export { t };
