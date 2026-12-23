// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ApiError } from '@/data/api';
import { mock, open, rowNames, setupApp } from '@/test/app';

setupApp();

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

  it('filters with the status tabs', async () => {
    open('/devices');
    await userEvent.click(await screen.findByRole('button', { name: 'Offline 2' }));
    expect(rowNames()).toEqual(['Discharge monitor', 'Spare probe']);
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
