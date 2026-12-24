#!/bin/bash
# Build main and put the result on the gh-pages branch: tools/deploy.sh "what changed"
set -euo pipefail
cd "$(dirname "$0")/.."
npx vite build --logLevel error
V=$(git rev-parse --short HEAD)
sed -i "s#assets/game.js#assets/game.js?v=$V#; s#assets/index.css#assets/index.css?v=$V#" dist/index.html
W=$(mktemp -d)
git worktree add -q --detach "$W"
( cd "$W"
  git fetch -q origin gh-pages
  git checkout -q -B gh-pages origin/gh-pages
  cp -r "$OLDPWD/dist/." .
  git add -A
  git commit -qm "${1:-Playable build of $V}

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01FtDQ18xLPN5XDtE4YnUdbj" && git push -q origin gh-pages )
git worktree remove "$W"
echo "pushed build of $V"
