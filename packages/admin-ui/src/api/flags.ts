const API_BASE_URL =
  import.meta.env.VITE_FLAG_SERVICE_URL ?? "http://localhost:3000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function listFlags() {
  return request<{ flags: any[] }>("/flags");
}

export async function createFlag(key: string, description: string) {
  return request<{ flag: any }>("/flags", {
    method: "POST",
    body: JSON.stringify({ key, description }),
    headers: { "x-actor-id": "admin-ui" },
  });
}

export async function updateFlagState(
  key: string,
  environment: string,
  enabled: boolean,
) {
  return request<{ flag: any }>(`/flags/${key}/state`, {
    method: "PATCH",
    body: JSON.stringify({ environment, enabled }),
    headers: { "x-actor-id": "admin-ui" },
  });
}

export async function updateFlagRollout(
  key: string,
  environment: string,
  rollout: number,
) {
  return request<{ flag: any }>(`/flags/${key}/rollout`, {
    method: "PATCH",
    body: JSON.stringify({ environment, rollout }),
    headers: { "x-actor-id": "admin-ui" },
  });
}

export async function updateTargeting(
  key: string,
  environment: string,
  userId: string,
) {
  return request<{ flag: any }>(`/flags/${key}/targeting`, {
    method: "POST",
    body: JSON.stringify({ environment, userId }),
    headers: { "x-actor-id": "admin-ui" },
  });
}

export async function removeTargeting(
  key: string,
  environment: string,
  userId: string,
) {
  return request<{ flag: any }>(
    `/flags/${key}/targeting/${encodeURIComponent(userId)}?environment=${encodeURIComponent(environment)}`,
    {
      method: "DELETE",
      headers: { "x-actor-id": "admin-ui" },
    },
  );
}

export async function getHistory(key: string) {
  return request<{ entries: any[] }>(`/flags/${key}/history`);
}
