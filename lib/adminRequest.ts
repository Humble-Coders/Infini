/**
 * Browser side of an admin save or delete. Returns the server's answer, or
 * throws with a message the admin can read when the change was not stored, so
 * a failed write can't be mistaken for a successful one.
 */
export async function adminRequest<T = unknown>(url: string, method: "POST" | "DELETE", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      ...(body !== undefined ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("The server could not be reached. Check your connection and try again.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `The server answered with an error (${res.status}).`);
  }
  return data as T;
}
