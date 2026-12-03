import { competitionCookie } from "@/lib/competition-cookie";
import { headers } from "next/headers";
import { getServerApiUrl } from "./api-url";

const API_URL = getServerApiUrl();

async function getCookieHeader() {
  // Preserve duplicate-cookie order so SSR and direct API calls see the same tokens.
  return competitionCookie((await headers()).get("cookie"));
}

async function handleResponse<T>(response: Response, path: string): Promise<T> {
  if (!response.ok) {
    let message = `Server API request to ${path} failed with status ${response.status}`;

    try {
      const errorBody = await response.json();

      if (errorBody?.message) {
        message = errorBody.message;
      }
    } catch {
      // Keep default message if response is not JSON
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function serverApiGet<T>(path: string): Promise<T> {
  const cookieHeader = await getCookieHeader();

  const response = await fetch(`${API_URL}${path}`, {
    method: "GET",
    headers: {
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  return handleResponse<T>(response, path);
}

export async function serverApiGetOrNull<T>(
  path: string
): Promise<T | null> {
  const cookieHeader = await getCookieHeader();

  const response = await fetch(`${API_URL}${path}`, {
    method: "GET",
    headers: {
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  if (response.status === 404) {
    return null;
  }

  return handleResponse<T>(response, path);
}

export async function serverApiPost<TResponse, TBody>(
  path: string,
  body: TBody
): Promise<TResponse> {
  const cookieHeader = await getCookieHeader();

  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      Cookie: cookieHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  return handleResponse<TResponse>(response, path);
}

export async function serverApiPut<TResponse, TBody>(
  path: string,
  body: TBody
): Promise<TResponse> {
  const cookieHeader = await getCookieHeader();

  const response = await fetch(`${API_URL}${path}`, {
    method: "PUT",
    headers: {
      Cookie: cookieHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  return handleResponse<TResponse>(response, path);
}

export async function serverApiDelete(path: string): Promise<void> {
  const cookieHeader = await getCookieHeader();

  const response = await fetch(`${API_URL}${path}`, {
    method: "DELETE",
    headers: {
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  await handleResponse<void>(response, path);
}
