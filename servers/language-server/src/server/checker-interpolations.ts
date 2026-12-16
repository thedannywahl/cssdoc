import type { CssInterpolationRange } from "@cssdoc/core";
import { containingInterpolation, type CssProjection } from "@cssdoc/embedded";
import type * as ts from "typescript-checker";

/** Compiler API used by a project-scoped checker. */
type TypeScript = typeof ts;

/** Returns a finite set only when every possible return type is a string literal. */
function stringAlternatives(type: ts.Type, limit: number): string[] | undefined {
  const members = type.isUnion() ? type.types : [type];
  if (members.length > limit || members.some((member) => !member.isStringLiteral())) {
    return undefined;
  }
  const values = new Set<string>();
  for (const member of members) {
    if (!member.isStringLiteral()) return undefined;
    values.add(member.value);
  }
  return values.size > 0 && values.size <= limit ? [...values] : undefined;
}

/** Resolves function returns without evaluating host code. */
function functionAlternatives(
  compiler: TypeScript,
  checker: ts.TypeChecker,
  expression: ts.Expression,
): string[] | undefined {
  let unwrapped = expression;
  while (compiler.isParenthesizedExpression(unwrapped)) unwrapped = unwrapped.expression;
  if (!compiler.isArrowFunction(unwrapped) && !compiler.isFunctionExpression(unwrapped)) {
    return undefined;
  }
  const signatures = checker.getSignaturesOfType(
    checker.getTypeAtLocation(unwrapped),
    compiler.SignatureKind.Call,
  );
  if (signatures.length !== 1) return undefined;
  return stringAlternatives(checker.getReturnTypeOfSignature(signatures[0]), 256);
}

/** Selects the scanner-owned range that contains one direct template expression. */
function interpolationFor(
  projection: CssProjection,
  expression: ts.Expression,
  source: ts.SourceFile,
): CssInterpolationRange | undefined {
  return containingInterpolation(projection, {
    start: expression.getStart(source) - 2,
    end: expression.getEnd() + 1,
  });
}

/** Resolves finite props-function values from an existing, source-matched TypeScript program. */
export function checkerInterpolations(
  compiler: TypeScript,
  program: ts.Program,
  path: string,
  source: string,
  projection: CssProjection,
): CssInterpolationRange[] {
  const file = program.getSourceFile(path);
  if (!file || file.text !== source) return [];
  const checker = program.getTypeChecker();
  const resolved: CssInterpolationRange[] = [];
  const regions = new Set(
    projection.regions
      ?.filter((region) => region.host === "js")
      .map((region) => `${region.start}:${region.end}`),
  );
  const visit = (node: ts.Node): void => {
    if (
      compiler.isTemplateSpan(node) &&
      regions.has(`${node.parent.getStart(file) + 1}:${node.parent.getEnd() - 1}`)
    ) {
      const range = interpolationFor(projection, node.expression, file);
      if (range) {
        const values = functionAlternatives(compiler, checker, node.expression);
        if (values?.length === 1) {
          resolved.push({ start: range.start, end: range.end, kind: "literal", value: values[0] });
        } else if (values) {
          resolved.push({ start: range.start, end: range.end, kind: "literals", values });
        }
      }
    }
    compiler.forEachChild(node, visit);
  };
  visit(file);
  return resolved.sort((a, b) => a.start - b.start);
}
