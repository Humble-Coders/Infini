import "server-only";

/**
 * OWASP 2025 Input Sanitization & Anti-Injection Module
 *
 * Protects against:
 * 1. NoSQL Injection (MongoDB/Firestore operators starting with $, such as $gt, $ne, $where, $regex, etc.)
 * 2. Dot-notation property injection (e.g., "user.role", "admin.password")
 * 3. Prototype Pollution (__proto__, constructor, prototype)
 * 4. Null-byte poisoning and dangerous control characters in string values
 */

const DANGEROUS_KEY_REGEX = /^(\$|__proto__|constructor|prototype)|(\.)/;
const DANGEROUS_CHARS_REGEX = /[\0\u0008\u000B\u000C\u001B]/g;

/**
 * Deeply sanitizes any incoming value (objects, arrays, strings, primitives).
 * Any object key that is a MongoDB operator ($), contains dot notation (.),
 * or attempts prototype pollution (__proto__, constructor, prototype) is stripped.
 */
export function sanitizeInput<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    // Strip null-byte and unsafe control characters
    return value.replace(DANGEROUS_CHARS_REGEX, "") as unknown as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeInput(item)) as unknown as T;
  }

  if (typeof value === "object") {
    // Avoid messing with Buffers, Dates, or other native objects
    if (value instanceof Date || value instanceof RegExp || Buffer.isBuffer(value)) {
      return value;
    }

    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      // Strip dangerous keys: prototype pollution, NoSQL operators, dot notation
      if (DANGEROUS_KEY_REGEX.test(key)) {
        continue;
      }
      clean[key] = sanitizeInput(val);
    }
    return clean as T;
  }

  return value;
}

/**
 * Sanitizes an entire plain object (e.g. parsed JSON request body).
 */
export function sanitizeObject(obj: Record<string, unknown>): Record<string, unknown> {
  return sanitizeInput(obj);
}

/**
 * Sanitizes URL search parameters, returning a clean dictionary.
 */
export function sanitizeQueryParams(searchParams: URLSearchParams): Record<string, string> {
  const result: Record<string, string> = {};
  searchParams.forEach((val, key) => {
    if (!DANGEROUS_KEY_REGEX.test(key)) {
      result[key] = sanitizeInput(val);
    }
  });
  return result;
}

/**
 * Validates that an ID parameter is a safe alphanumeric string with hyphens or underscores.
 * Blocks any path traversal, SQL/NoSQL injection tokens.
 */
export function isSafeId(id: unknown): id is string {
  return typeof id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}
