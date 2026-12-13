// Seviye yardımcıları (sunucudaki level() ve webdeki LV_TIERS ile aynı)
export const taban = (L: number) => 5 * (L - 1) ** 2; // L. seviyenin başladığı XP: level = floor(sqrt(xp/5)) + 1
export const KADEME: [number, string, string][] = [[1, 'Bronz', '#e0a26a'], [10, 'Gümüş', '#d6dee9'], [25, 'Altın', '#ffd36b'], [50, 'Elmas', '#9fefff'], [100, 'Efsane', '#D4FF00']];
export const kademe = (L: number) => [...KADEME].reverse().find(k => (L || 1) >= k[0])!;
export const unvan = (L: number) => kademe(L)[1] + ' Kanka';
