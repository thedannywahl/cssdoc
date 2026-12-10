/** Require a nonempty process environment value before invoking release automation. */
export function requiredEnvironment(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing required ${name} environment variable.`);
  return value;
}
