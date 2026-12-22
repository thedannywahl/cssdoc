import type { CssInterpolationRange } from "@cssdoc/core";
import { containingInterpolation, type CssProjection } from "@cssdoc/embedded";
import type { Expression, Node, SourceFile } from "typescript/ast";
import {
  isArrowFunction,
  isFunctionExpression,
  isParenthesizedExpression,
  isTemplateSpan,
} from "typescript/ast/is";
import { SignatureKind, type Program, type Project, type Type } from "typescript/sync";

/** Returns a finite set only when every possible return type is a string literal. */
function stringAlternatives(type: Type, limit: number): string[] | undefined {
  const members = type.isUnionType() ? type.getTypes() : [type];
  if (members.length > limit || members.some((member) => !member.isStringLiteralType())) {
    return undefined;
  }
  const values = new Set<string>();
  for (const member of members) {
    if (!member.isStringLiteralType()) return undefined;
    values.add(member.value);
  }
  return values.size > 0 && values.size <= limit ? [...values] : undefined;
}

/** Resolves function returns without evaluating host code. */
function functionAlternatives(project: Project, expression: Expression): string[] | undefined {
  let unwrapped = expression;
  while (isParenthesizedExpression(unwrapped)) unwrapped = unwrapped.expression;
  if (!isArrowFunction(unwrapped) && !isFunctionExpression(unwrapped)) return undefined;
  const { checker } = project;
  const signatures = checker.getSignaturesOfType(
    checker.getTypeAtLocation(unwrapped),
    SignatureKind.Call,
  );
  if (signatures.length !== 1) return undefined;
  return stringAlternatives(checker.getReturnTypeOfSignature(signatures[0]), 256);
}

/** Selects the scanner-owned range that contains one direct template expression. */
function interpolationFor(
  projection: CssProjection,
  expression: Expression,
  source: SourceFile,
): CssInterpolationRange | undefined {
  return containingInterpolation(projection, {
    start: expression.getStart(source) - 2,
    end: expression.getEnd() + 1,
  });
}

/** Resolves finite props-function values from an existing, source-matched TypeScript program. */
export function checkerInterpolations(
  project: Project,
  program: Program,
  path: string,
  source: string,
  projection: CssProjection,
): CssInterpolationRange[] {
  const file = program.getSourceFile(path);
  if (!file || file.text !== source) return [];
  const resolved: CssInterpolationRange[] = [];
  const regions = new Set(
    projection.regions
      ?.filter((region) => region.host === "js")
      .map((region) => `${region.start}:${region.end}`),
  );
  const visit = (node: Node): void => {
    if (
      isTemplateSpan(node) &&
      regions.has(`${node.parent.getStart(file) + 1}:${node.parent.getEnd() - 1}`)
    ) {
      const range = interpolationFor(projection, node.expression, file);
      if (range) {
        const values = functionAlternatives(project, node.expression);
        if (values?.length === 1) {
          resolved.push({ start: range.start, end: range.end, kind: "literal", value: values[0] });
        } else if (values) {
          resolved.push({ start: range.start, end: range.end, kind: "literals", values });
        }
      }
    }
    node.forEachChild(visit);
  };
  visit(file);
  return resolved.sort((a, b) => a.start - b.start);
}
