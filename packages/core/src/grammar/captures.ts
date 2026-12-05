/** Returns a required capture or fails when it is absent. */
export function requiredCapture(value: string | undefined): string {
  if (value === undefined) throw new Error("Required doc-grammar capture did not participate");
  return value;
}
