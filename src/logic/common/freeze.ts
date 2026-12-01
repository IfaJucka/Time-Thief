/**
 * Deep-freeze utility ensuring static LevelDefinition and WorldDefinition objects
 * cannot be mutated at runtime by any logic manager or test.
 */

export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    Object.freeze(value);
    for (const key of Object.keys(value)) {
      const prop = (value as Record<string, unknown>)[key];
      if (
        prop !== null &&
        typeof prop === 'object' &&
        !Object.isFrozen(prop)
      ) {
        deepFreeze(prop);
      }
    }
  }
  return value;
}
