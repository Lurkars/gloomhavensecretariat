# Multi-user sync tests

Real GHS clients (Playwright, one browser context each) against a real ghs-server. The harness routes every client's websocket
through gates, so a test can hold and release messages per client and play races like two players tapping at the same moment
the same way on every run. Players change the game through the UI (character dialog, keyboard shortcuts), commands
(`commandManager.execute()`) only set up games quickly and cover the command path.

- `sync.spec.ts`: current clients on the current server
- `compat.spec.ts`: the released client with a current client on the current server, current clients on the released server

Based on the multi-user test harness by John Uckele (juckele/gloomhavensecretariat, branch `multiuser-sync-tests`).

## Running

```sh
npm run e2e
```

Playwright starts (or reuses, if they already run):

- the current ghs-server on port 8099: `GHS_SERVER_JAR`, otherwise the newest local build in `../ghs-server/target`, otherwise
  the latest release
- the released ghs-server (`GHS_SERVER_RELEASE`, default: the latest release) on port 8098
- `ng serve` on port 4321
- the released web client (`GHS_CLIENT_RELEASE`, default: the latest release) on port 4322

Both servers run with a fresh temp home folder. Releases are downloaded once into `node_modules/.cache`. Java 17+, `python3` and
`unzip` are required, the browser is installed with `npx playwright install chromium`. Offline, the newest downloaded release is
used. Set e.g. `GHS_CLIENT_RELEASE=v1.4.0` to test an older release.

`GHS_SERVER_PORT`, `GHS_RELEASE_SERVER_PORT`, `GHS_CLIENT_PORT`, `GHS_RELEASE_CLIENT_PORT` and `GHS_BROWSER_CHANNEL` change the
defaults. On failure, traces are kept in `test-results/` (`npx playwright show-trace <trace.zip>`).

Both GitHub workflows (this repo and ghs-server) run the tests against the server built from source.
