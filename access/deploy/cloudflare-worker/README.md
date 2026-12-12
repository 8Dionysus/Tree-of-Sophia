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
