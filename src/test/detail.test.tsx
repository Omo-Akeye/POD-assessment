// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { open, setupApp } from '@/test/app';

setupApp();

describe('device detail', () => {
  it('opens on the parameter with a problem and can switch', { timeout: 20_000 }, async () => {
    open('/devices/POD-002');
    // The reading cards also choose what the chart shows.
    const picker = within(await screen.findByRole('group', { name: 'Latest readings' }));
    const card = (name: RegExp) => picker.getByRole('button', { name });

    expect(card(/^Dissolved oxygen/).getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(card(/^Battery level/));
    expect(card(/^Battery level/).getAttribute('aria-pressed')).toBe('true');
    expect(card(/^Dissolved oxygen/).getAttribute('aria-pressed')).toBe('false');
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
