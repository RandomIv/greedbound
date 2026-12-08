// A tiny schema checker for the JSON data. validate() returns a list of readable problems
// ("items[3].price: expected a number > 0, got -5"), so a failing data test says exactly what is wrong.

export type Rule = (
  | { type: 'string'; nonEmpty?: boolean; oneOf?: readonly string[]; pattern?: RegExp }
  | { type: 'number'; min?: number; max?: number; above?: number; int?: boolean }
  | { type: 'boolean' }
  | { type: 'array'; items?: Rule; length?: number; minLength?: number }
  | { type: 'object'; fields: Record<string, Rule>; allowExtra?: boolean }
  | { type: 'record'; values: Rule; keys?: readonly string[] }
  | { type: 'nullable'; inner: Rule }
) & { optional?: boolean };

const show = (v: unknown): string => (typeof v === 'string' ? `"${v}"` : JSON.stringify(v));

export function validate(value: unknown, rule: Rule, path = '$'): string[] {
  const bad = (msg: string): string[] => [`${path}: ${msg}, got ${show(value)}`];
  switch (rule.type) {
    case 'string': {
      if (typeof value !== 'string') return bad('expected a string');
      if (rule.nonEmpty && value.trim() === '') return bad('expected a non-empty string');
      if (rule.oneOf && !rule.oneOf.includes(value)) return bad(`expected one of ${rule.oneOf.join(', ')}`);
      if (rule.pattern && !rule.pattern.test(value)) return bad(`expected to match ${rule.pattern}`);
      return [];
    }
    case 'number': {
      if (typeof value !== 'number' || !Number.isFinite(value)) return bad('expected a finite number');
      if (rule.int && !Number.isInteger(value)) return bad('expected a whole number');
      if (rule.min !== undefined && value < rule.min) return bad(`expected a number >= ${rule.min}`);
      if (rule.above !== undefined && value <= rule.above) return bad(`expected a number > ${rule.above}`);
      if (rule.max !== undefined && value > rule.max) return bad(`expected a number <= ${rule.max}`);
      return [];
    }
    case 'boolean':
      return typeof value === 'boolean' ? [] : bad('expected true or false');
    case 'nullable':
      return value === null ? [] : validate(value, rule.inner, path);
    case 'array': {
      if (!Array.isArray(value)) return bad('expected an array');
      if (rule.length !== undefined && value.length !== rule.length) return bad(`expected ${rule.length} entries`);
      if (rule.minLength !== undefined && value.length < rule.minLength) return bad(`expected at least ${rule.minLength} entries`);
      const items = rule.items;
      return items ? value.flatMap((v, i) => validate(v, items, `${path}[${i}]`)) : [];
    }
    case 'object': {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) return bad('expected an object');
      const obj = value as Record<string, unknown>;
      const problems: string[] = [];
      for (const [key, r] of Object.entries(rule.fields)) {
        if (!(key in obj)) {
          if (!r.optional) problems.push(`${path}.${key}: missing`);
          continue;
        }
        problems.push(...validate(obj[key], r, `${path}.${key}`));
      }
      if (!rule.allowExtra) {
        for (const key of Object.keys(obj)) {
          if (!(key in rule.fields) && !key.startsWith('_')) problems.push(`${path}.${key}: unknown field`);
        }
      }
      return problems;
    }
    case 'record': {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) return bad('expected an object');
      const obj = value as Record<string, unknown>;
      const problems: string[] = [];
      for (const [key, v] of Object.entries(obj)) {
        if (key.startsWith('_')) continue; // "_about" notes in the JSON files
        if (rule.keys && !rule.keys.includes(key)) problems.push(`${path}.${key}: unknown key`);
        problems.push(...validate(v, rule.values, `${path}.${key}`));
      }
      for (const key of rule.keys ?? []) if (!(key in obj)) problems.push(`${path}.${key}: missing`);
      return problems;
    }
  }
}
