// @vitest-environment jsdom
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/data/api';
import { mock, open, setupApp } from '@/test/app';

setupApp();

describe('overview', () => {
  it('acknowledging an alert lowers the active count', async () => {
    open('/');
    const card = await screen.findByRole('link', { name: /Active alerts/ });
    const before = Number(card.textContent.replace(/\D/g, ''));

    await userEvent.click(screen.getAllByRole('button', { name: /^Acknowledge alert/ })[0]);
    expect(Number(card.textContent.replace(/\D/g, ''))).toBe(before - 1);
  });
});

describe('live feed', () => {
  it('can be paused and resumed', async () => {
    open('/');
    await userEvent.click(screen.getByRole('button', { name: 'Pause live feed' }));
    expect(screen.getByText(/^Paused/)).toBeDefined();

    await userEvent.click(screen.getByRole('button', { name: 'Resume live feed' }));
    expect(await screen.findByText(/^Last data/)).toBeDefined();
  });

  it('fetches missed data on resume, and warns if that fails', async () => {
    const api = mock();
    let failing = false;
    open('/', {
      ...api,
      getReadings: (signal) =>
        failing ? Promise.reject(new ApiError('down')) : api.getReadings(signal),
    });
    await screen.findByRole('link', { name: /Active alerts/ });

    failing = true;
    await userEvent.click(screen.getByRole('button', { name: 'Pause live feed' }));
    await userEvent.click(screen.getByRole('button', { name: 'Resume live feed' }));
    const refresh = await screen.findByRole('button', { name: 'Refresh again' });
    // The data already on screen stays.
    expect(screen.getByRole('link', { name: /Active alerts/ })).toBeDefined();

    failing = false;
    await userEvent.click(refresh);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says so when the stream goes quiet, instead of showing the current time', async () => {
    vi.useFakeTimers({ now: Date.parse('2026-01-01T12:00:00.000Z') });
    const time = new Date().toLocaleTimeString('en-GB');
    open('/', {
      ...mock(),
      subscribe: (listener) => {
        const reading = {
          deviceId: 'POD-001',
          parameter: 'ph' as const,
          value: 7,
          unit: 'pH',
          recordedAt: new Date().toISOString(),
        };
        const timer = setTimeout(() => listener({ readings: [reading], seen: [] }), 0);
        return () => clearTimeout(timer);
      },
    });

    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(screen.getByText(`Last data ${time}`)).toBeDefined();
    await act(() => vi.advanceTimersByTimeAsync(70_000));
    expect(screen.getByText(`No new data since ${time}`)).toBeDefined();
  });
});

describe('sidebar', () => {
  it('collapses, keeps its link names and remembers the choice', async () => {
    const { unmount } = open('/');
    await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.getByRole('link', { name: 'Devices' })).toBeDefined();

    unmount();
    open('/');
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeDefined();
  });
});
