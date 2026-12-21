#!/usr/bin/env bash
# Builds the site the suite runs against, in a DDEV project of type php (nginx-fpm, no database container):
#
#   https://<project>.ddev.site   the PDF toolkit (its official ultra-lite image at a pinned release): the web app at /,
#                                 a tool at /<tool> (/merge, /split, /rotate, /compress), the settings at /settings,
#                                 and the API at /api/, through the web container's nginx (site/ddev/nginx-site.conf)
#
# The ultra-lite image is built without the additional (proprietary) features: no login, no accounts, no server-side
# file storage. Files a person adds stay in the browser; the server keeps a run's files only while it runs. Analytics
# and the update check are off (site/ddev/docker-compose.stirlingpdf.yaml). Each container is capped at MEMORY_LIMIT.
#
# Settings (environment variables, all optional):
#   PROJECT_NAME   the DDEV project name                    (default stirlingpdfsteps)
#   SITE_DIR       the project folder                       (default a new temporary folder)
#   APP_VERSION    the release of the app's image            (default 3.6.2; the image tag is <version>-ultra-lite)
#   MEMORY_LIMIT   the memory cap of each container          (default 1g)
#   START_LOCK     a lock file: `ddev start` runs under `flock -x` on it (machines with several builds at once)
#   COUNTS_ONLY    1: build nothing; print what the server holds that a suite could change (its status and version,
#                  the operations it offers, its settings files, its file storage), to compare runs
#
# The app has no accounts in this edition. No account of any vendor service is used.
set -euo pipefail

PROJECT_NAME="${PROJECT_NAME:-stirlingpdfsteps}"
APP_VERSION="${APP_VERSION:-3.6.2}"
MEMORY_LIMIT="${MEMORY_LIMIT:-1g}"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SITE_DIR="${SITE_DIR:-$(mktemp -d)}"
SITE_URL="https://${PROJECT_NAME}.ddev.site"

mkdir -p "$SITE_DIR"
SITE_DIR="$(cd "$SITE_DIR" && pwd)"
cd "$SITE_DIR"

# A command in the web container, with stdin closed (an open stdin pipe keeps some tools waiting).
in_web() { ddev exec "$1" < /dev/null; }

# A command in the app's container.
in_app() { ddev exec -s stirlingpdf "$1" < /dev/null; }

# A call to the app's API from the web container (the app is not published on the host).
api() { in_web "curl -fsS --max-time 30 'http://stirlingpdf:8080/api${1}'"; }

json() { python3 -c "import json,sys; d=json.load(sys.stdin); $1"; }

wait_for_app() {
  local i
  for i in $(seq 1 120); do
    if api /v1/info/status 2> /dev/null | grep -q '"UP"'; then return 0; fi
    sleep 2
  done
  echo "The app did not answer UP at http://stirlingpdf:8080/api/v1/info/status in the project; the last lines of its log:" >&2
  ddev logs -s stirlingpdf --tail 40 < /dev/null >&2 || true
  return 1
}

# What the server holds that a suite could change, one line each, to compare runs (a run must leave it as it found it).
counts() {
  api /v1/info/status | json 'print("status: %s %s" % (d.get("status"), d.get("version")))'
  api /v1/config/endpoints-availability | json '
off = sorted(k for k, v in d.items() if not v.get("enabled"))
print("operations: %d offered, %d not offered: %s" % (len(d) - len(off), len(off), " ".join(off)))'
  in_app 'cd /configs && sha256sum settings.yml custom_settings.yml | sed "s#  # #" | sed "s#^#settings: #"'
  in_app 'printf "stored files: %s\n" "$(find /storage -type f 2> /dev/null | wc -l)"'
}

if [ "${COUNTS_ONLY:-}" = "1" ]; then
  [ -f .ddev/config.yaml ] || { echo "SITE_DIR=${SITE_DIR} holds no site: give SITE_DIR the folder of the built site." >&2; exit 1; }
  counts
  exit 0
fi

# A project of this name somewhere else is somebody else's: never touch it.
if ddev describe "$PROJECT_NAME" -j < /dev/null > /dev/null 2>&1; then
  EXISTING="$(ddev describe "$PROJECT_NAME" -j < /dev/null 2> /dev/null | python3 -c "import json,sys; print(json.load(sys.stdin)['raw']['approot'])" || true)"
  if [ -n "$EXISTING" ] && [ "$EXISTING" != "$SITE_DIR" ]; then
    echo "A DDEV project named $PROJECT_NAME already lives at $EXISTING. Choose another PROJECT_NAME, or delete that project first." >&2
    exit 1
  fi
fi

mkdir -p public
cat > public/index.html <<'HTML'
<!doctype html><title>Served by the PDF toolkit</title><p>Every request of this project goes to the PDF toolkit.</p>
HTML
ddev config --project-type=php --docroot=public --project-name="$PROJECT_NAME" --nodejs-version=24 \
  --webserver-type=nginx-fpm --omit-containers=db < /dev/null
mkdir -p .ddev/nginx_full
cp "$REPO_DIR/site/ddev/nginx-site.conf" .ddev/nginx_full/nginx-site.conf
sed -e "s#@APP_IMAGE@#stirlingtools/stirling-pdf:${APP_VERSION}-ultra-lite#" -e "s#@MEMORY_LIMIT@#${MEMORY_LIMIT}#g" \
  "$REPO_DIR/site/ddev/docker-compose.stirlingpdf.yaml" > .ddev/docker-compose.stirlingpdf.yaml
cat > .ddev/docker-compose.memory.yaml <<YAML
# The memory cap of the web container of this project (nginx in front of the app).
services:
  web:
    mem_limit: ${MEMORY_LIMIT}
YAML

if [ -n "${START_LOCK:-}" ]; then
  flock -x "$START_LOCK" ddev start -y < /dev/null
else
  ddev start -y < /dev/null
fi
wait_for_app

if [ -n "${GITHUB_ENV:-}" ]; then
  echo "LAUNCH_URL=$SITE_URL" >> "$GITHUB_ENV"
fi
VERSION="$(api /v1/info/status | json 'print(d.get("version","unknown"))' 2> /dev/null || echo unknown)"
echo "Built the PDF toolkit ${VERSION} (ultra-lite, no login) at ${SITE_URL}"
counts
