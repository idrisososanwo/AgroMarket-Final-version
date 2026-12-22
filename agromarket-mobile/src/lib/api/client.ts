/**
 * AgroMarket Mobile Centralized API Client
 *
 * Implements:
 * - Configurable base URL
 * - Automatic Bearer token header injection
 * - Request timeouts via AbortSignal
 * - Structured error normalization (ApiError)
 * - Zero logging of sensitive tokens or credentials
 */

import { config } from '@/config/env';
import { ApiResponse, ApiError } from '@/types/api';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15000;

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, token, timeoutMs = DEFAULT_TIMEOUT_MS, headers: customHeaders, ...rest } = options;

  const url = `${config.apiBaseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...rest,
      headers,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    let payload: ApiResponse<T> | null = null;
    if (isJson) {
      payload = (await response.json()) as ApiResponse<T>;
    }

    if (!response.ok) {
      const errorMessage =
        payload?.error || `Request failed with HTTP status ${response.status}`;
      const errorCode = payload?.code || `HTTP_${response.status}`;
      throw new ApiError(errorMessage, errorCode, response.status, payload?.details);
    }

    if (payload && payload.success === false) {
      throw new ApiError(
        payload.error || 'Operation failed',
        payload.code || 'OPERATION_FAILED',
        response.status,
        payload.details,
      );
    }

    // Return unwrapped payload data if available, or full payload
    return (payload?.data !== undefined ? payload.data : (payload as unknown as T)) as T;
  } catch (error: unknown) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(
        'The request timed out. Please check your internet connection and try again.',
        'TIMEOUT_ERROR',
        408,
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : 'Network connection error. Please verify your connection.';

    throw new ApiError(message, 'NETWORK_ERROR', 0);
  }
}
