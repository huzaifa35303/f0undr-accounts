type FieldType = 'string' | 'boolean';

export async function readFields<T extends Record<string, FieldType>>(
  request: Request,
  fields: T
) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;

  for (const [key, type] of Object.entries(fields)) {
    if (key in body && typeof Reflect.get(body, key) !== type) return null;
  }

  return body as { [K in keyof T]?: T[K] extends 'boolean' ? boolean : string };
}
