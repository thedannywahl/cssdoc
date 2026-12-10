import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { S as t, h as n, i as r, p as i, r as a, s as o, v as s } from "./codemirror-language-B_IFfHJq.js";
import { n as c, t as l } from "./lezer-json-DEiD41CX.js";
// node_modules/.pnpm/@codemirror+lang-json@6.0.2/node_modules/@codemirror/lang-json/dist/index.js
function u() {
	return new r(d);
}
var d;
function f() {
	return (f = e((() => {
		l(), t(), d = /*@__PURE__*/ a.define({
			name: "json",
			parser: /*@__PURE__*/ c.configure({ props: [/*@__PURE__*/ s.add({
				Object: /*@__PURE__*/ o({ except: /^\s*\}/ }),
				Array: /*@__PURE__*/ o({ except: /^\s*\]/ })
			}), /*@__PURE__*/ n.add({ "Object Array": i })] }),
			languageData: {
				closeBrackets: { brackets: [
					"[",
					"{",
					"\""
				] },
				indentOnInput: /^\s*[\}\]]$/
			}
		});
	})))();
}
f();
export { u as json };
