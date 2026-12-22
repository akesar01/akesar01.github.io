#!/bin/sh
# One step: add a paper or a link to the site and publish it.
#
#   blog https://arxiv.org/abs/1706.03762
#   blog https://example.com/some-post "why it is worth reading"
set -e
cd "$(dirname "$(realpath "$0")")/.."

if [ -z "$1" ]; then
  echo 'Usage: blog <link> ["a note"]' >&2
  exit 1
fi

node scripts/new.mjs add "$@"
git add src/content
git commit -q -m "Add $1"
git pull -q --rebase
git push -q
echo "Pushed. It will be live in about a minute: https://akesar01.github.io/"
