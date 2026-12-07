import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = await build({
  entryPoints: ['tools/bookmarklet/entry.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  write: false,
});
const code = out.outputFiles[0]!.text.trim();
const href = 'javascript:' + encodeURIComponent(code);
mkdirSync('dist-tools', { recursive: true });
mkdirSync('public', { recursive: true }); // temiz klonda public/ yok (içindekiler git'te değil)
writeFileSync('dist-tools/bookmarklet.txt', href + '\n');

// Gönüllüler için kurulum sayfası (site ile birlikte yayınlanır: /yer-imi.html)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
writeFileSync(
  'public/yer-imi.html',
  `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clashless — bölümünü ekle</title>
<style>
body{font-family:system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem;line-height:1.55;color:#e6f0ec;background:#0b1215}
a.bm{display:inline-block;padding:.6rem 1rem;border-radius:8px;background:#34d399;color:#04241a;text-decoration:none;font-weight:600}
code{background:#1c2a26;padding:0 .25rem;border-radius:4px}
@media (prefers-color-scheme:dark){body{background:#0b1215;color:#e6f0ec}code{background:#1c2a26}}
</style></head><body>
<h1>Bölümünü Clashless'a ekle</h1>
<p>Ders saatlerini üniversitenin herkese açık ECTS kataloğundan, sayfayı kendin açıp bir yer imine tıklayarak
kaydediyorsun. Otomatik bot yok; her tıklama tek bir sayfayı okur ve bilgisayarına bir dosya indirir.</p>
<ol>
<li>Bu düğmeyi tarayıcının yer imleri çubuğuna <b>sürükle</b>: <a class="bm" href="${esc(href)}">Clashless dışa aktar</a></li>
<li><a href="https://ects.bilgi.edu.tr/Course">ECTS Ders Kataloğu</a>'nda bölümünün dersini ara, <b>Ders Programı</b>
sayfasını aç; doğru dönem ve <b>All Sections</b> seçili olsun. Yer imine tıkla.</li>
<li>Aynı dersin <b>Ders Bilgileri</b> (detay) sayfasında da tıkla.</li>
<li>Bölümünün seçmeli listelerini <a href="https://ects.bilgi.edu.tr/Elective">Seçmeli Ders Listeleri</a>'nden aç;
her sayfada tıkla.</li>
<li>İnen <code>.json</code> dosyalarını proje sahibine gönder ya da GitHub'da
<code>data-raw/&lt;dönem&gt;/</code> klasörüne pull request aç.</li>
</ol>
<h2>Sık karşılaşılan sorunlar</h2>
<ul>
<li><b>Yer imi çubuğu görünmüyor:</b> Chrome/Edge'de Ctrl+Shift+B (Mac: ⌘+Shift+B), Firefox'ta Görünüm → Araç çubukları.
Telefonda sürükleme çalışmaz; bilgisayardan yap.</li>
<li><b>"Bu bir ECTS ders programı … sayfası değil" uyarısı:</b> yer imine ders listesinde değil, dersin kendi <b>Ders Programı</b>,
<b>Ders Bilgileri</b> ya da seçmeli liste sayfasındayken tıkla.</li>
<li><b>"Önce All Sections görünümünü seç" ya da dönem uyarısı:</b> Ders Programı sayfasında <b>All Sections</b> ve doğru dönemi seç;
düzeltip yeniden tıkla.</li>
<li><b>Seçmeli liste birden çok sayfa:</b> her sayfaya geçip ayrı ayrı tıkla; dosyalar sayfa numarasıyla iner.</li>
<li><b>Dosya inmedi:</b> tarayıcı birden çok indirmeye izin istiyor olabilir; adres çubuğundaki uyarıdan izin ver.</li>
</ul>
<p>Teşekkürler! Resmi değildir; veriler SIS ile karşılaştırılarak kontrol edilir.</p>
</body></html>
`,
);
console.log(`✓ dist-tools/bookmarklet.txt ve public/yer-imi.html (${code.length} bayt)`);
