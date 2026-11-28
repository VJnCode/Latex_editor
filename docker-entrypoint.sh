#!/bin/sh
set -e
# Apply pending migrations before serving traffic. For multi-replica deployments,
# set RUN_MIGRATIONS=false and run `node migrate.mjs` once as a release job instead.
if [ "$RUN_MIGRATIONS" = "true" ]; then
  node migrate.mjs
fi
exec node server.js
