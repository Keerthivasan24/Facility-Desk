export function generateUniqueId(prefix: string, existingIds: Iterable<string>): string {
  const knownIds = new Set(existingIds);
  let id: string;

  do {
    const suffix =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    id = `${prefix}-${suffix}`;
  } while (knownIds.has(id));

  return id;
}
