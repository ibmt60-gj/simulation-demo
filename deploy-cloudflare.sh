#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_NAME="${PROJECT_NAME:-mycv}"
BRANCH_NAME="${BRANCH_NAME:-main}"
BUNDLED_PNPM="/Users/jing/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm"
BUNDLED_NODE_DIR="/Users/jing/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin"

cd "$ROOT_DIR"

if [[ -x "$BUNDLED_NODE_DIR/node" ]]; then
  export PATH="$BUNDLED_NODE_DIR:$PATH"
fi

mkdir -p "$ROOT_DIR/.wrangler-logs"
export WRANGLER_LOG_PATH="$ROOT_DIR/.wrangler-logs"

build_site() {
  mkdir -p dist-cloudflare
  cp \
    index.html \
    home.css \
    home.js \
    pseudoinverse-dashboard.html \
    styles.css \
    script.js \
    role-dual-dashboard.html \
    role-dual-dashboard.css \
    role-dual-dashboard.js \
    svd-pseudoinverse-dashboard-standalone.html \
    vector-space-learning-lab-page.html \
    dual-space-learning-lab-page.html \
    moore-penrose-geometry-dashboard.html \
    svd-pseudoinverse-pipeline-dashboard.html \
    dist-cloudflare/
  cp pseudoinverse-dashboard.html dist-cloudflare/pseudoinverse-dashboard
  cp role-dual-dashboard.html dist-cloudflare/role-dual-dashboard
  cp svd-pseudoinverse-dashboard-standalone.html dist-cloudflare/svd-pseudoinverse-dashboard
  cp vector-space-learning-lab-page.html dist-cloudflare/vector-space-learning-lab
  cp dual-space-learning-lab-page.html dist-cloudflare/dual-space-learning-lab
  cp moore-penrose-geometry-dashboard.html dist-cloudflare/moore-penrose-geometry
  cp svd-pseudoinverse-pipeline-dashboard.html dist-cloudflare/svd-pseudoinverse-pipeline
  cat > dist-cloudflare/_headers <<'HEADERS'
/pseudoinverse-dashboard
  Content-Type: text/html; charset=utf-8

/role-dual-dashboard
  Content-Type: text/html; charset=utf-8

/svd-pseudoinverse-dashboard
  Content-Type: text/html; charset=utf-8

/vector-space-learning-lab
  Content-Type: text/html; charset=utf-8

/dual-space-learning-lab
  Content-Type: text/html; charset=utf-8

/moore-penrose-geometry
  Content-Type: text/html; charset=utf-8

/svd-pseudoinverse-pipeline
  Content-Type: text/html; charset=utf-8
HEADERS
  cat > dist-cloudflare/_redirects <<'REDIRECTS'
/pseudoinverse-dashboard.html /pseudoinverse-dashboard 301
/role-dual-dashboard.html /role-dual-dashboard 301
/svd-pseudoinverse-dashboard-standalone.html /svd-pseudoinverse-dashboard 301
/vector-space-learning-lab-page.html /vector-space-learning-lab 301
/dual-space-learning-lab-page.html /dual-space-learning-lab 301
/moore-penrose-geometry-dashboard.html /moore-penrose-geometry 301
/svd-pseudoinverse-pipeline-dashboard.html /svd-pseudoinverse-pipeline 301
/pseudoinverse-dashboard-standalone.html /pseudoinverse-dashboard 302
/role-dual-dashboard-standalone.html /role-dual-dashboard 302
REDIRECTS
}

run_wrangler() {
  if command -v wrangler >/dev/null 2>&1; then
    wrangler "$@"
  elif command -v npx >/dev/null 2>&1; then
    npx wrangler "$@"
  elif [[ -x "$BUNDLED_PNPM" ]]; then
    "$BUNDLED_PNPM" dlx wrangler "$@"
  else
    echo "没有找到 wrangler、npx，也没有找到 Codex 自带 pnpm。"
    echo "请先安装 Node.js，或把 npm/npx 加入 PATH。"
    exit 1
  fi
}

case "${1:-deploy}" in
  login)
    run_wrangler login
    ;;
  build)
    build_site
    echo "已同步到 dist-cloudflare/"
    ;;
  deploy)
    build_site
    run_wrangler pages deploy dist-cloudflare --project-name="$PROJECT_NAME" --branch="$BRANCH_NAME"
    ;;
  *)
    echo "用法："
    echo "  ./deploy-cloudflare.sh login"
    echo "  ./deploy-cloudflare.sh deploy"
    echo "  ./deploy-cloudflare.sh build"
    exit 1
    ;;
esac
