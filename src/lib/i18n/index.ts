/**
 * Message lookup. Domain and interface code refer to stable ids; the words
 * live in `es.ts` (the reference) and `en.ts` (which must have the same ids,
 * enforced by its type). Parameters are positional: `{0}`, `{1}`…
 */
import { en } from './en';
import { es, type MessageId } from './es';
import { getLocale } from './locale';

export type { MessageId };
export const messages = { es, en };

export function t(id: MessageId, ...params: unknown[]): string {
  const text: string = messages[getLocale()][id];
  return params.length
    ? text.replace(/\{(\d+)\}/g, (all, i) =>
        Number(i) < params.length ? String(params[Number(i)]) : all,
      )
    : text;
}

/** A message named now and read later, for tables built when a module loads. */
class Message {
  constructor(
    readonly id: MessageId,
    readonly params: unknown[],
  ) {}
  toString() {
    return t(this.id, ...this.params);
  }
}

/**
 * For module-level tables only. The result is typed as text but is not a
 * string until `localised()` (or `String()`) reads it.
 */
export const msg = (id: MessageId, ...params: unknown[]) =>
  new Message(id, params) as unknown as string;

/**
 * Turns every `msg()` inside a table into a getter, so it follows the language
 * without rebuilding the table. Copying a property at module load would freeze
 * one language: build from the `msg()` values first, then localise the result.
 */
export function localised<T>(value: T, seen = new Set<object>()): T {
  if (typeof value !== 'object' || value === null || seen.has(value)) {
    return value;
  }
  seen.add(value);
  for (const key of Object.keys(value)) {
    const property = Object.getOwnPropertyDescriptor(value, key)!;
    if (!('value' in property)) continue;
    const inner: unknown = property.value;
    if (inner instanceof Message) {
      Object.defineProperty(value, key, {
        get: () => String(inner),
        enumerable: true,
        configurable: true,
      });
    } else localised(inner, seen);
  }
  return value;
}

/** A `msg()` parameter that must be read in the language in use at the time. */
export const later = (read: () => string) => ({ toString: read });
