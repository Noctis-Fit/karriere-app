#!/usr/bin/env bash
# Baut die App und legt sie auf den Zweig gh-pages, von dem GitHub Pages sie ausliefert. Aufruf: werkzeug/veroeffentliche.sh
set -euo pipefail
cd "$(dirname "$0")/.."
# Nur den gemeinsamen Stand ausliefern, sonst verschwinden Funktionen aus anderen Arbeiten wieder von der Seite.
git fetch -q origin main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then echo 'Abbruch: Erst origin/main einarbeiten und hochladen.' >&2; exit 1; fi
npm run build
# Echte Kader dürfen nie veröffentlicht werden.
if find dist -name '*startdaten*' | grep -q .; then echo 'Abbruch: Kaderdatei im Ausgabeordner.' >&2; exit 1; fi
ziel=$(mktemp -d)
if git fetch -q origin gh-pages 2>/dev/null; then git worktree add -q -B gh-pages "$ziel" FETCH_HEAD; else git worktree add -q --orphan -b gh-pages "$ziel"; fi
trap 'git worktree remove --force "$ziel"' EXIT
find "$ziel" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r dist/. "$ziel"/ && touch "$ziel/.nojekyll"
git -C "$ziel" add -A
git -C "$ziel" diff --cached --quiet && { echo 'Nichts Neues.'; exit 0; }
git -C "$ziel" commit -qm "${1:-App veröffentlicht}"
git -C "$ziel" push -q origin gh-pages && echo 'Hochgeladen.'
