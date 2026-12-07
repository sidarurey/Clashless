/** G-095: ders verisinin önbelleğini silip sayfayı ağdan yeniden yükler (sepet ve tercihler kalır). */
export async function refreshData(reload: () => void = () => window.location.reload()): Promise<void> {
  try {
    if (typeof caches !== 'undefined') await caches.delete('clashless-data');
  } catch {
    /* önbellek erişimi yok: yine de yenile */
  }
  reload();
}
