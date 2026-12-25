const API_BASE = "/api";

let accessToken = "";

export function setToken(token: string) {
  accessToken = token;
}

export function clearToken() {
  accessToken = "";
}

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Habit {
  id: number;
  name: string;
  done: boolean;
}

export interface Dashboard {
  name: string;
  total_habits: number;
  completed_habits: number;
  total_goals: number;
  completed_goals: number;
  learning_minutes: number;
  fitness_minutes: number;
  income: string;
  expenses: string;
  balance: string;
  journal_entries: number;
}

export async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken) {
    headers.set(
      "Authorization",
      `Bearer ${accessToken}`
    );
  }

  const response = await fetch(
    `${API_BASE}${path}`,
    {
      ...options,
      headers
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(
      () => ({ detail: "Request failed" })
    );

    if (response.status === 401 && accessToken) {
      clearToken();
      window.dispatchEvent(
        new Event("lifeos-session-expired")
      );
    }

    throw new Error(
      typeof error.detail === "string"
        ? error.detail
        : "Please check your input"
    );
  }

  return response.json() as Promise<T>;
}

export async function register(
  name: string,
  email: string,
  password: string
) {
  return request<User>("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name,
      email,
      password
    })
  });
}

export async function login(
  email: string,
  password: string
) {
  const result = await request<{
    access_token: string;
    token_type: string;
  }>("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type":
        "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      username: email,
      password
    })
  });

  setToken(result.access_token);

  return request<User>("/auth/me");
}

export function getDashboard() {
  return request<Dashboard>("/dashboard");
}

export function getHabits() {
  return request<Habit[]>("/habits");
}

export function createHabit(name: string) {
  return request<Habit>("/habits", {
    method: "POST",
    body: JSON.stringify({
      name,
      done: false
    })
  });
}

export function updateHabit(
  id: number,
  done: boolean
) {
  return request<Habit>(`/habits/${id}`, {
    method: "PUT",
    body: JSON.stringify({ done })
  });
}

export function deleteHabit(id: number) {
  return request<{ message: string }>(
    `/habits/${id}`,
    { method: "DELETE" }
  );
}

export function getRecords<T>(module: string) {
  return request<T[]>(`/${module}`);
}

export function addRecord<T>(
  module: string,
  data: object
) {
  return request<T>(`/${module}`, {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export function updateRecord<T>(
  module: string,
  id: number,
  data: object
) {
  return request<T>(`/${module}/${id}`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}

export function deleteRecord(
  module: string,
  id: number
) {
  return request<{ message: string }>(
    `/${module}/${id}`,
    { method: "DELETE" }
  );
}
