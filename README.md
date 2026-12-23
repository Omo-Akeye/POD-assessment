# POD Operations Dashboard

A dashboard for an operations team to monitor IoT devices, inspect recent readings and find the devices that need attention. There is no backend: **all data is simulated**, and the app says so in its header.

## Run it

You need Node 22.12 or newer.

```bash
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

| Command               | What it does                                          |
| --------------------- | ----------------------------------------------------- |
| `npm test`            | Runs all tests once (`npm run test:watch` to keep on) |
| `npm run lint`        | Oxlint, including accessibility rules                 |
| `npm run check-types` | TypeScript                                            |
| `npm run build`       | Production build; `npm run preview` serves it         |

A commit runs lint, formatting and the type check. Commit messages follow Conventional Commits.

## See the live simulation

It starts on its own. New readings arrive every 5 seconds, and **Pause live feed** stops them. Pausing also stops the clock, so devices do not appear to go offline just because you paused. Resuming fetches anything that was missed, and a warning appears if that fails.

Things to look for:

- **Borehole pump (POD-007)** starts online, turns stale after about 30 seconds and goes offline after about 8 and a half minutes.
- **Pond B probe (POD-002)** has low dissolved oxygen, so it has an alert, and its chart shows the limit.
- **Pond A probe (POD-001)** has 15 minutes of missing data, shown as a break in the line.
- **Spare probe (POD-010)** is registered but has never reported.

To change how the mock behaves, copy `.env.example` to `.env.local` and restart. `VITE_MOCK_FAILURE_RATE=1` shows the error state.

## Architecture

```
mock API ──> validation ──> query cache ──> derived status and alerts ──> pages
    └── live updates ───────────^
```

| Folder           | Responsibility                                                           |
| ---------------- | ------------------------------------------------------------------------ |
| `src/domain`     | Types and rules: status, alerts, series clean-up, filtering. No React.   |
| `src/data`       | The `DeviceApi` interface, its mock, sample data and validation          |
| `src/state`      | Live feed, acknowledged alerts, and which API is in use                  |
| `src/hooks`      | Queries, and `useDashboard`, which combines data and rules for the pages |
| `src/components` | Reusable UI                                                              |
| `src/pages`      | Overview, Devices and Device detail                                      |

**Integration boundary.** The UI only knows the `DeviceApi` interface in `src/data/api.ts`: `getDevices`, `getReadings` and `subscribe`. To use a real backend, implement it and change one line in `src/data/index.ts`.

**State.** TanStack Query owns server data. Live updates are added to its cache, so nothing is fetched again. Search and filter live in the URL, so a view can be reloaded or shared.

**Bad data.** Zod checks each record separately, so one malformed reading is dropped without losing the rest. Timestamps are converted to UTC. Series are sorted and de-duplicated before use, and readings in different units are never drawn on one axis.

**Performance.** Device rows receive only plain text and numbers and are memoised, so a row redraws only when something visible changes. The chart library loads only when a device page opens.

**Accessibility.** Status always has a word and an icon as well as a colour. Focus moves to the new page on navigation, and each chart has a table of recent values. Automated axe checks run in the tests.

## Tests

The tests cover status, thresholds and alert timing, series clean-up, filtering, formatting, validation, the mock API, the main user flows and accessibility. The page tests render the whole app, so the full run can take around 30 seconds.

## Assumptions

- **Status is worked out from the last-seen time.** A device is stale after 2 minutes of silence and offline after 10. If the platform reports a device offline, that wins.
- **Limits are placeholders.** The brief gives none, so the values in `src/domain/config.ts` need confirming with the operations team. The time and threshold limits are all set in that file; there is no settings screen.
- **A reading in an unexpected unit raises no alert,** because comparing it with the limit could be wrong.
- **An alert is dated from when the problem began,** not from the latest reading. It stays acknowledged while that problem lasts, and a new occurrence raises a new alert.
- **Data contract.** `Alert` has one extra field, `kind` (stale, offline or threshold). `lastSeenAt` and an alert's `createdAt` can be null, for devices that have never reported.

## Known limitations

- Alerts and acknowledgements exist only in the browser. A reload clears acknowledgements, and other users do not see them.
- The simulated stream never disconnects, so there is no reconnect handling to show.
- The app keeps the newest 20,000 readings, which is a little over an hour of live updates. After that, the oldest history drops off the chart, and the start time of a long-running alert can move forward and clear its acknowledgement.
- All readings are grouped again on each update. That is fine for 10 devices, but not for thousands.
- It has not been tested with a screen reader or on a physical phone.

## Before production

1. **Move alerts and acknowledgements to the server,** so that everyone sees the same state and history.
2. **Use a real stream** (Server-Sent Events or WebSockets) with backoff. On reconnect, fetch what was missed, and show clearly when the connection is down.
3. **Scale the data.** Page and filter devices on the server, virtualise the list, load history per device and reduce the points sent for long time ranges.
4. **Add sign-in, roles, error reporting and end-to-end tests,** and run the checks in CI.
