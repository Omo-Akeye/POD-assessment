// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';

import { open, setupApp } from '@/test/app';

setupApp();

describe('accessibility', () => {
  it.each(['/', '/devices', '/devices/POD-002'])(
    'has no axe violations on %s',
    { timeout: 30_000 },
    async (path) => {
      const { container } = open(path);
      await screen.findByRole('heading', { level: 1 });
      await vi.waitFor(() => expect(screen.queryByText('Loading devices')).toBeNull());

      // jsdom does no layout, so contrast is checked in a real browser instead.
      const { violations } = await axe.run(container, {
        rules: { 'color-contrast': { enabled: false } },
      });
      expect(violations.map((v) => v.id)).toEqual([]);
    }
  );

  it('moves focus and sets the title when the page changes, but not while searching', async () => {
    open('/');
    await screen.findByRole('link', { name: /Total devices/ });
    expect(document.title).toBe('Overview · POD Operations');

    await userEvent.click(screen.getByRole('link', { name: 'Devices' }));
    expect(document.activeElement).toBe(screen.getByRole('main'));
    expect(document.title).toBe('Devices · POD Operations');

    await userEvent.type(screen.getByRole('searchbox'), 'pond');
    expect(document.activeElement).toBe(screen.getByRole('searchbox'));
  });

  it('keeps focus on an alert after acknowledging it by keyboard', async () => {
    open('/');
    const [button] = await screen.findAllByRole('button', { name: /^Acknowledge alert/ });
    button.focus();
    await userEvent.keyboard('{Enter}');

    expect(document.activeElement).toBe(button);
    expect(button.textContent).toBe('Acknowledged');
  });
});
