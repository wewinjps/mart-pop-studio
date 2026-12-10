#!/usr/bin/env bash
# 마트연합회 POP 스튜디오 → GitHub Pages 배포
set -euo pipefail
cd "$(dirname "$0")"

REPO="wewinjps/mart-pop-studio"
REMOTE="https://github.com/${REPO}.git"
MSG="${1:-마트연합회 POP 스튜디오 배포}"

git add -A
git -c user.email="wewinjps@users.noreply.github.com" -c user.name="wewinjps" commit -m "$MSG" || true

if ! git remote get-url origin >/dev/null 2>&1; then
  git remote add origin "$REMOTE"
fi
git branch -M main
git push -u origin main --force

gh api -X POST "repos/${REPO}/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 \
  || gh api -X PUT "repos/${REPO}/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 \
  || true

echo "푸시 완료 → https://wewinjps.github.io/mart-pop-studio/"
