#!/usr/bin/env bash
# G-160: yayın sonrası duman testi. Kullanım: tools/smoke.sh https://clashless.vercel.app
set -euo pipefail
base="${1:?adres gerekli}"
fail=0
headers=$(curl -fsSI "$base/")
for h in content-security-policy x-content-type-options referrer-policy permissions-policy cross-origin-opener-policy; do
  if grep -qi "^$h:" <<<"$headers"; then echo "✓ $h"; else echo "✗ $h yok"; fail=1; fi
done
for path in / /data/terms.json /gizlilik.html /sss.html; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$base$path")
  if [ "$code" = 200 ]; then echo "✓ $path 200"; else echo "✗ $path $code"; fail=1; fi
done
exit $fail
