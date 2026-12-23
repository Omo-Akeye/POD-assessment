import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, vi } from 'vitest';

import { App } from '@/App';
import type { DeviceApi } from '@/data/api';
import { createMockDeviceApi } from '@/data/mockApi';

export const mock = () => createMockDeviceApi({ latencyMs: 0, failureRate: 0, intervalMs: 60_000 });

export const open = (path: string, api: DeviceApi = mock()) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App api={api} />
    </MemoryRouter>
  );

export const rowNames = () =>
  within(screen.getByRole('table'))
    .getAllByRole('rowheader')
    .map((cell) => within(cell).getByRole('link').textContent);

/** Call once at the top of each file that renders the app. */
export function setupApp() {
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
}
