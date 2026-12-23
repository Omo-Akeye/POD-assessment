// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/data/api';
import { mock, open, rowNames, setupApp } from '@/test/app';

setupApp();
afterEach(() => {
  vi.useRealTimers();
});

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('device list', () => {
  it('shows a loading state, then searches by site', async () => {
    open('/devices');
    expect(screen.getByText('Loading devices')).toBeDefined();

    await screen.findByRole('table');
    expect(rowNames()).toHaveLength(10);

    await userEvent.type(screen.getByRole('searchbox'), 'lekki');
    await waitFor(() => expect(rowNames()).toEqual(['Cooling loop sensor', 'Spare probe']));
  });

  it('waits 300ms after the last edit and preserves immediate status changes', async () => {
    open('/devices');
    const input = await screen.findByRole<HTMLInputElement>('searchbox');
    vi.useFakeTimers();
    fireEvent.change(input, { target: { value: 'pond' } });
    await advance(200);
    fireEvent.change(input, { target: { value: 'lekki' } });
    expect(input.value).toBe('lekki');
    await advance(150);
    expect(rowNames()).toHaveLength(10);
    fireEvent.click(screen.getByRole('button', { name: 'Offline 2' }));
    await advance(149);
    expect(rowNames()).toEqual(['Discharge monitor', 'Spare probe']);
    await advance(1);
    expect(rowNames()).toEqual(['Spare probe']);
  });

  it('clears the applied search immediately and cancels a pending edit', async () => {
    open('/devices?q=lekki');
    const input = await screen.findByRole<HTMLInputElement>('searchbox');
    expect(input.value).toBe('lekki');
    vi.useFakeTimers();
    fireEvent.change(input, { target: { value: 'pond' } });
    fireEvent.change(input, { target: { value: '' } });
    await advance(0);
    expect(rowNames()).toHaveLength(10);
    await advance(300);
    expect(input.value).toBe('');
    expect(rowNames()).toHaveLength(10);
  });

  it('never shows the old search while applying a new one', async () => {
    open('/devices?q=lekki');
    const input = await screen.findByRole<HTMLInputElement>('searchbox');
    // React mirrors each value it renders to the attribute, so this records every one.
    const replaced: (string | null)[] = [];
    const observer = new MutationObserver((records) =>
      replaced.push(...records.map((record) => record.oldValue))
    );
    observer.observe(input, { attributeFilter: ['value'], attributeOldValue: true });
    vi.useFakeTimers();
    fireEvent.change(input, { target: { value: 'pond' } });
    await advance(300);
    observer.disconnect();
    expect(input.value).toBe('pond');
    expect(replaced).toEqual(['lekki']);
  });

  it('follows the URL again after an edit is undone', async () => {
    open('/devices?q=lekki');
    const input = await screen.findByRole<HTMLInputElement>('searchbox');
    vi.useFakeTimers();
    fireEvent.change(input, { target: { value: 'lekk' } });
    fireEvent.change(input, { target: { value: 'lekki' } });
    await advance(300);
    fireEvent.click(screen.getByRole('link', { name: 'Devices' }));
    await advance(300);
    expect(screen.getByRole<HTMLInputElement>('searchbox').value).toBe('');
    expect(rowNames()).toHaveLength(10);
  });

  it('can search for the word "all"', async () => {
    open('/devices');
    const input = await screen.findByRole<HTMLInputElement>('searchbox');
    vi.useFakeTimers();
    fireEvent.change(input, { target: { value: 'all' } });
    await advance(300);
    expect(input.value).toBe('all');
    expect(screen.queryAllByRole('rowheader').length).toBeLessThan(10);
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
