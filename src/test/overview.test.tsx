// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { open, setupApp } from '@/test/app';

setupApp();

describe('overview', () => {
  it('acknowledging an alert lowers the attention count', async () => {
    open('/');
    const card = await screen.findByRole('link', { name: /Alerts needing attention/ });
    const before = Number(card.textContent.replace(/\D/g, ''));

    await userEvent.click(screen.getAllByRole('button', { name: /^Acknowledge alert/ })[0]);
    expect(Number(card.textContent.replace(/\D/g, ''))).toBe(before - 1);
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
