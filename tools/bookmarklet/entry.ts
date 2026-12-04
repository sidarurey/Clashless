import { exportPage } from './exportPage.ts';

const result = exportPage(document, location.href);
if (!result.ok) {
  alert(`Clashless: ${result.error}`);
} else {
  const blob = new Blob([result.json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = result.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  if (result.warnings.length)
    alert(`Clashless: ${result.filename} indirildi, ama uyarılar var:\n${result.warnings.join('\n')}`);
}
