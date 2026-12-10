/**
 * Rule 2: no profiling by caste or religion.
 * These patterns must never appear as a column name, enum value, topic,
 * tag key or model feature. Checked by tests/unit/schema-rules.test.ts.
 */
export const FORBIDDEN_ATTRIBUTE_PATTERNS: RegExp[] = [
  /caste/i,
  /(^|_)jaa?ti(_|$)/i,
  /religio/i,
  /(^|_)dharma?(_|$)/i,
  /(^|_)faith(_|$)/i,
  /community_(id|type|score|share)/i,
  /(^|_)(obc|dalit|yadav|brahmin|thakur|muslim|hindu|sikh|christian)(_|$)/i,
];

export function isForbiddenAttribute(name: string): boolean {
  return FORBIDDEN_ATTRIBUTE_PATTERNS.some((re) => re.test(name));
}
