// Minimal API client with typed helpers and a configurable base URL.
// Uses fetch and returns JSON. Adds small helpers for GET/POST/PUT/DELETE.
export const API_BASE =
    (import.meta.env.VITE_API_BASE as string) ||
    'https://2512.ict-expert.ch'
// 'http://127.0.0.1:8000';

async function request<T>(
    path: string,
    options: RequestInit = {}
): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        },
        credentials: 'include',
        ...options,
    });
    if (!res.ok) {
        // Attempt to parse API error shape
        let err: unknown;
        try {
            err = await res.json();
        } catch {
            err = { error: res.statusText, status: res.status };
        }
        throw err;
    }
    // Some endpoints may have 204/empty
    const text = await res.text();
    return text ? (JSON.parse(text) as T) : (undefined as unknown as T);
}

export const api = {
    get: <T>(path: string) => request<T>(path, { method: 'GET' }),
    post: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
    put: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
    patch: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};


