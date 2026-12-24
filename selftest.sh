#!/usr/bin/env bash
# Validate + render every example twice; assert byte-identical output.
set -euo pipefail
cd "$(dirname "$0")"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

pass=0
for spec in examples/*.json; do
  name="$(basename "$spec" .json)"
  node bin/codeviz.mjs validate "$spec" >/dev/null
  node bin/codeviz.mjs render "$spec" --out "$tmp/$name.a.html" >/dev/null
  node bin/codeviz.mjs render "$spec" --out "$tmp/$name.b.html" >/dev/null
  cmp "$tmp/$name.a.html" "$tmp/$name.b.html"
  pass=$((pass + 1))
  echo "ok  $name"
done

# A bad spec must fail validation.
cat > "$tmp/bad.json" <<'JSON'
{"kind":"bars","title":"bad","items":[{"label":"x","value":1}],"nope":true}
JSON
if node bin/codeviz.mjs validate "$tmp/bad.json" >/dev/null 2>&1; then
  echo "FAIL: malformed spec accepted"
  exit 1
fi
echo "ok  rejected malformed spec"
echo "passed $pass example(s)"
