/**
 * Düğme ipucu: bilgisayarda fareyle ya da klavyeyle gelince kısa açıklama kutusu (CSS `[data-tip]`, yalnız
 * `hover: hover` cihazlarda). Ekran okuyucu aynı metni açıklama olarak duyar. Telefonda görünmez.
 */
export const tip = (text: string): Record<string, string> => ({ 'data-tip': text, 'aria-description': text });
