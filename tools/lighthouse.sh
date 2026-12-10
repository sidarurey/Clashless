#!/usr/bin/env bash
# G-167: Lighthouse (mobil) — 3 koşunun medyanı: erişilebilirlik 100 (engeller), performans ≥ 90 (uyarı; LH_STRICT=1 ile engeller).
# Kullanım: npm run build && tools/lighthouse.sh   (CHROME_PATH gerekirse ayarlanır)
set -euo pipefail
port=4179
npx vite preview --port "$port" --strictPort >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do curl -fs "http://localhost:$port/" >/dev/null && break; sleep 1; done
out=$(mktemp -d)
for i in 1 2 3; do
  npx -y lighthouse@12 "http://localhost:$port/" --quiet --chrome-flags="--headless=new --no-sandbox" \
    --only-categories=performance,accessibility --output=json --output-path="$out/$i.json" >/dev/null 2>&1
done
node -e '
const fs = require("fs");
const dir = process.argv[1];
const runs = [1, 2, 3].map((i) => JSON.parse(fs.readFileSync(`${dir}/${i}.json`, "utf8")).categories);
const med = (k) => runs.map((r) => r[k].score).sort((a, b) => a - b)[1];
const perf = med("performance"), a11y = med("accessibility");
console.log(`performans ${Math.round(perf * 100)} · erişilebilirlik ${Math.round(a11y * 100)}`);
for (const i of [1, 2, 3]) {
  const au = JSON.parse(fs.readFileSync(`${dir}/${i}.json`, "utf8")).audits;
  const m = ["first-contentful-paint", "largest-contentful-paint", "total-blocking-time", "cumulative-layout-shift", "speed-index"];
  console.log(`  koşu ${i}: ` + m.map((k) => `${k.split("-").map((w) => w[0]).join("")} ${au[k].displayValue}`).join(" · "));
  for (const it of (au["layout-shifts"]?.details?.items ?? []).slice(0, 3))
    console.log(`    kayma ${it.score?.toFixed?.(3)} ${it.node?.selector ?? ""} ${(it.subItems?.items ?? []).map((x) => x.cause).join(", ")}`);
}
if (a11y < 1) { console.error("✗ Erişilebilirlik 100 değil"); process.exit(1); }
if (perf < 0.9) {
  // CI makinesi yavaş: performans uyarı olarak raporlanır; LH_STRICT=1 ile engeller.
  console.log("::warning::Lighthouse performans 90'ın altında");
  if (process.env.LH_STRICT === "1") process.exit(1);
}
console.log("✓ Lighthouse eşiği tuttu");
' "$out"
