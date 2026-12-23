// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '@/App';
import { ApiError, type DeviceApi } from '@/data/api';
import { createMockDeviceApi } from '@/data/mockApi';

const mock = () => createMockDeviceApi({ latencyMs: 0, failureRate: 0, intervalMs: 60_000 });

const open = (path: string, api: DeviceApi = mock()) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App api={api} />
    </MemoryRouter>
  );

const rowNames = () =>
  within(screen.getByRole('table'))
    .getAllByRole('rowheader')
    .map((cell) => within(cell).getByRole('link').textContent);

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  // jsdom cannot measure layout, which the chart asks for.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('device list', () => {
  it('shows a loading state, then searches by site', async () => {
    open('/devices');
    expect(screen.getByText('Loading devices')).toBeDefined();

    await screen.findByRole('table');
    expect(rowNames()).toHaveLength(10);

    await userEvent.type(screen.getByRole('searchbox'), 'lekki');
    expect(rowNames()).toEqual(['Cooling loop sensor', 'Spare probe']);
  });

  it('applies the status filter from the URL and can clear it', async () => {
    open('/devices?status=offline&q=epe');
    await screen.findByText('No devices match your search and filter.');

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(rowNames()).toHaveLength(10);
  });

  it('shows an error and recovers on retry', async () => {
    const api = mock();
    let failing = true;
    open('/devices', {
      ...api,
      getDevices: (signal) =>
        failing ? Promise.reject(new ApiError('down')) : api.getDevices(signal),
    });

    const retry = await screen.findByRole('button', { name: 'Try again' }, { timeout: 4000 });
    failing = false;
    await userEvent.click(retry);
    expect(await screen.findByRole('table')).toBeDefined();
  });
});

describe('overview', () => {
  it('acknowledging an alert lowers the attention count', async () => {
    open('/');
    const card = await screen.findByRole('link', { name: /Alerts needing attention/ });
    const before = Number(card.textContent.replace(/\D/g, ''));

    await userEvent.click(screen.getAllByRole('button', { name: /^Acknowledge alert/ })[0]);
    expect(Number(card.textContent.replace(/\D/g, ''))).toBe(before - 1);
  });
});

describe('device detail', () => {
  it('opens on the parameter with a problem and can switch', { timeout: 20_000 }, async () => {
    open('/devices/POD-002');
    const picker = within(await screen.findByRole('group', { name: 'Parameter to chart' }));
    const isPressed = (name: string) =>
      picker.getByRole('button', { name }).getAttribute('aria-pressed');

    expect(isPressed('Dissolved oxygen')).toBe('true');
    await userEvent.click(picker.getByRole('button', { name: 'Battery level' }));
    expect(isPressed('Battery level')).toBe('true');
  });

  it('explains when a device has no readings', async () => {
    open('/devices/POD-010');
    expect(await screen.findByText('This device has not sent any readings.')).toBeDefined();
  });

  it('handles an unknown device ID', async () => {
    open('/devices/nope');
    expect(await screen.findByRole('heading', { name: 'Device not found' })).toBeDefined();
  });
});

describe('live feed', () => {
  it('can be paused and resumed', async () => {
    open('/');
    await userEvent.click(screen.getByRole('button', { name: 'Pause live feed' }));
    expect(screen.getByText(/^Paused at/)).toBeDefined();

    await userEvent.click(screen.getByRole('button', { name: 'Resume live feed' }));
    expect(screen.getByText(/^Updated/)).toBeDefined();
  });
});
