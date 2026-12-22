import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from '../lib/api/client';
import { ApiError } from '../types/api';

describe('API Client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('injects Bearer authorization token header when provided', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: {
        get: (h: string) => (h.toLowerCase() === 'content-type' ? 'application/json' : null),
      },
      json: async () => ({ success: true, data: { status: 'healthy' } }),
    });
    globalThis.fetch = mockFetch;

    const data = await apiClient<{ status: string }>('/api/v1/auth/me', {
      method: 'GET',
      token: 'mock-jwt-token-xyz',
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = mockFetch.mock.calls[0];
    expect(calledUrl).toContain('/api/v1/auth/me');
    expect(calledInit.headers.Authorization).toBe('Bearer mock-jwt-token-xyz');
    expect(calledInit.headers.Accept).toBe('application/json');
    expect(data).toEqual({ status: 'healthy' });
  });

  it('serializes JSON body for POST requests', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: {
        get: () => 'application/json',
      },
      json: async () => ({ success: true, data: { orderId: '123' } }),
    });
    globalThis.fetch = mockFetch;

    await apiClient('/api/v1/payments/initialize', {
      method: 'POST',
      body: { orderId: '123', provider: 'PAYSTACK' },
      token: 'jwt-123',
    });

    const [, calledInit] = mockFetch.mock.calls[0];
    expect(calledInit.headers['Content-Type']).toBe('application/json');
    expect(calledInit.body).toBe(JSON.stringify({ orderId: '123', provider: 'PAYSTACK' }));
  });

  it('normalizes HTTP 401/403/409 errors into ApiError instances', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      headers: {
        get: () => 'application/json',
      },
      json: async () => ({
        success: false,
        error: 'Access denied. Requires FARMER role.',
        code: 'FORBIDDEN',
      }),
    });
    globalThis.fetch = mockFetch;

    await expect(
      apiClient('/api/v1/upload/produce-image', {
        method: 'POST',
        token: 'buyer-token',
      }),
    ).rejects.toThrow(ApiError);

    try {
      await apiClient('/api/v1/upload/produce-image', {
        method: 'POST',
        token: 'buyer-token',
      });
    } catch (err) {
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(403);
      expect(apiErr.code).toBe('FORBIDDEN');
      expect(apiErr.message).toContain('Requires FARMER role');
    }
  });

  it('handles network connection failure gracefully', async () => {
    const mockFetch = vi.fn().mockRejectedValue(new Error('Network request failed'));
    globalThis.fetch = mockFetch;

    await expect(apiClient('/api/v1/auth/me')).rejects.toThrow(ApiError);

    try {
      await apiClient('/api/v1/auth/me');
    } catch (err) {
      const apiErr = err as ApiError;
      expect(apiErr.code).toBe('NETWORK_ERROR');
      expect(apiErr.status).toBe(0);
    }
  });
});
