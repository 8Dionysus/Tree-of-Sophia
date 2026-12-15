# Public research Worker

The public site uses `wrangler.public-research.jsonc` and serves the home,
four stands, the [reading library](../../web/README.md#public-reading-citation-and-search)
and the `/__research/` assets. Unmatched
paths, including the retired atlas API, receive the site's 404 page. The
Worker has no D1, R2 or secret bindings.

Build the site with `npm run build:public-research` from this directory. Run
`npm run typecheck` and `npm test` for the Worker and shared contracts. The
shared tests use the matching generated `tos-web-rules` WASM; prepare it as
specified in [RELEASING](../../../docs/RELEASING.md). Inspect a local upload
with `npm run deploy:public-research:plan`. Deployment follows that release
route. Publish Bonsai deploys after successful validation of the current main commit.

Direct reading routes serve HTML from the same version as the application.
The most numerous pages are packed by the SHA-256 prefix of their exact
public path. Only that path can select a page from a group. The internal
`/_entry/`, `/_read/` and `/_downloads/` assets have no public route.
Downloads use an explicit `/read/download/` URL with a file digest. For a
territorially limited edition, the country group is part of the stored path.
Only Cloudflare's country metadata can allow that group. A missing or
unlisted country receives a private 403 with a return to the source.
Test the allowed and unavailable cases with the Worker fixtures. A local
preview may have no country metadata.

The old access Worker and its D1 database are retired from this codebase. The
operator owns D1 export, custom-domain transfer, and cloud removal after code
merge. The current route configuration is unchanged by that retirement.

The public Worker serves the operator-approved Search Console HTML file
directly on the apex domain so the asset binding cannot strip its extension.
Keep it across deployments while the URL-prefix verification is in use.
The file contains the public verification string. No Analytics tag or
account credential is used for the check.

## Investigating a failed entry

Search the private Workers Logs for `tos.entry` on `tree-of-sophia-public-research`.
Use the 12 hex digits below the recovery buttons to find one failed navigation.
There is no public log reader. For a live reproduction with an authorized
Cloudflare account, run the following from this directory.

```sh
npx --no-install wrangler tail --config wrangler.public-research.jsonc --search tos.entry
```

- `source=worker` records failed HTML delivery (original status and served 503)
  and unusable script responses. A script request can precede the browser's
  incident code. Match it by filename and time.
- `source=browser` is an untrusted observation. Group by `id`, then order by
  `ms` since navigation. Compare the hashed `entry` and `asset` and follow
  `data-retry` to `data-recovered` or `data-failed`. The other stages are
  `entry-fetch`, `entry-eval`, `reader` and `stalled`. A stalled tab can recover.
- `status=0` means no HTTP status was observable. `online` and `controlled`
  describe the connection hint and service worker presence. Neither proves the
  cause. Compare the scheduled browser's network errors with the edge events.
- Browser reports contain no raw URL, exception text, cookies, searches, reading
  position or stable visitor ID. Offline events wait for connectivity in the
  open tab. Reports can be lost if the helper, browser or logging endpoint fails.
  Invocation logging is disabled and query strings are redacted.

[Site health](../../../.github/workflows/site-health.yml) opens the live site in a
fresh Chromium profile after publication and on a 15-minute schedule. Check the
run summary for JSON lines with the failed route, script, status, MIME type,
network error or incident code when available. A recovered request can produce
a warning and still pass. The check requires the actual graph, the return to
the selected branch on the home page and the Russian library. A manual run
also sends a single `probe` through the browser reporter and checks for HTTP
204. Match its ID in Workers Logs to verify ingestion. The normal scheduled
check sends no test event.

```sh
gh workflow run site-health.yml --ref main
gh run list --workflow site-health.yml --limit 5 --json databaseId,conclusion,url
gh run view RUN_ID --log-failed
```

For a direct check from the repository root, set `TOS_E2E_NODE_MODULES` to
the Playwright node_modules directory used by the browser tests and run
`node access/e2e/site-health.mjs`. Use `--local` for the Worker preview on
127.0.0.1 port 8877. Use `--probe-log` to include the labelled diagnostic.
