#!/usr/bin/env bash
# Build a standalone tree without switching the developer's working branch.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
npm run build:pages
out="$PWD/watch/console/dist-pages"
test -s "$out/index.html"
test -s "$out/waveshare.html"
touch "$out/.nojekyll"

# Create a normal child commit of the published branch, never force-push.
parents=()
if [[ -n "$(git ls-remote --heads origin refs/heads/gh-pages)" ]]; then
  git fetch --no-tags origin refs/heads/gh-pages
  parents=(-p "$(git rev-parse FETCH_HEAD)")
fi
index_dir="$(mktemp -d)"
trap 'rm -f "$index_dir/index" "$index_dir/index.lock"; rmdir "$index_dir"' EXIT
export GIT_INDEX_FILE="$index_dir/index"
gitdir="$(git rev-parse --absolute-git-dir)"
git -C "$out" --git-dir="$gitdir" --work-tree="$out" add -f -- .
tree="$(git write-tree)"
if [[ ${#parents[@]} -gt 0 && "$tree" == "$(git rev-parse 'FETCH_HEAD^{tree}')" ]]; then
  echo 'The published tree is unchanged.'
  exit 0
fi
commit="$(git commit-tree "$tree" "${parents[@]}" -m "Publish Orbit One from $(git rev-parse --short HEAD)")"
git push origin "$commit:refs/heads/gh-pages"
