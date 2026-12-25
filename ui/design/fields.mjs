import { API, TypeFlags } from 'typescript/sync';
import { resolve } from 'node:path';
const api = new API();
const filePath = resolve('engine/input/types.ts');
const project = api.createSnapshot({ openFiles: [filePath] }).getDefaultProjectForFile(filePath);
const c = project.checker;
const node = project.program.getSourceFile(filePath).statements.find((s) => s.name?.text === 'TaxInput');
function schema(type) {
  const t = c.getNonNullableType(type),
    name = c.typeToString(t);
  if (name === 'Rate') return 'percent';
  if (name === 'Cents') return 'money';
  if (['string', 'boolean', 'number'].includes(name)) return name;
  if (c.isArrayType(t)) return { repeat: schema(c.getTypeArguments(t)[0]) };
  if (t.flags & TypeFlags.Union) {
    const parts = t.getTypes();
    if (parts.every((x) => x.value !== undefined)) return parts.map((x) => x.value).sort();
    const result = {};
    for (const branch of parts.map(schema))
      for (const [key, v] of Object.entries(branch))
        result[key] = Array.isArray(v) ? [...new Set([...(result[key] || []), ...v])].sort() : v;
    return result;
  }
  if (t.value !== undefined) return [t.value];
  return Object.fromEntries(c.getPropertiesOfType(t).map((s) => [s.name, schema(c.getTypeOfSymbol(s))]));
}
export const fields = schema(c.getTypeAtLocation(node));
api.close();
