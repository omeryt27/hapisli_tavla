export interface BoardTheme {
    id: string;
    name: string;
    level: number;
    entryFee: number;
    prize: number;
    description: string;
    difficulty: string;
    atmosphere: string;
}

export const BOARD_THEMES: BoardTheme[] = [
    {
        id: 'theme-pine',
        name: 'Çam Ormanı',
        level: 1,
        entryFee: 100,
        prize: 200,
        description: 'Yeni başlayanlar için sade dokular.',
        difficulty: 'Çaylak',
        atmosphere: 'Huzurlu ve Sade'
    },
    {
        id: 'theme-oak',
        name: 'Klasik Meşe',
        level: 2,
        entryFee: 500,
        prize: 1000,
        description: 'Geleneksel cilalı ahşap görünümü.',
        difficulty: 'Acemi',
        atmosphere: 'Geleneksel Dokunuş'
    },
    {
        id: 'theme-leather',
        name: 'Gece Yarısı Derisi',
        level: 3,
        entryFee: 2500,
        prize: 5000,
        description: 'Siyah dikişli deri zemin, gümüş detaylar.',
        difficulty: 'Orta Seviye',
        atmosphere: 'Karanlık ve Şık'
    },
    {
        id: 'theme-cyberpunk',
        name: 'Neon Siberpunk',
        level: 4,
        entryFee: 10000,
        prize: 20000,
        description: 'Holografik gridler ve parlayan neon zarlar.',
        difficulty: 'Deneyimli',
        atmosphere: 'Dijital Gelecek'
    },
    {
        id: 'theme-velvet',
        name: 'Zümrüt ve Kırmızı Kadife',
        level: 5,
        entryFee: 50000,
        prize: 100000,
        description: 'Kırmızı kadife yuva, zümrüt detaylı pullar.',
        difficulty: 'Uzman',
        atmosphere: 'Lüks Casino'
    },
    {
        id: 'theme-marble',
        name: 'Saf Mermer Şölen',
        level: 6,
        entryFee: 250000,
        prize: 500000,
        description: 'Damarlı siyah mermer zemin, bronz pullar.',
        difficulty: 'Büyük Usta',
        atmosphere: 'Antik Saray'
    },
    {
        id: 'theme-galactic',
        name: 'Galaktik Cam',
        level: 7,
        entryFee: 1000000,
        prize: 2000000,
        description: 'Yıldızlı uzay derinliğine sahip cam taban.',
        difficulty: 'Kozmik Seçkin',
        atmosphere: 'Uzay Boşluğu'
    },
    {
        id: 'theme-royal',
        name: 'Kraliyet (Abanoz & Altın)',
        level: 8,
        entryFee: 5000000,
        prize: 10000000,
        description: 'Saf altın kaplama pullar ve abanoz ahşap.',
        difficulty: 'Kraliyet Eliti',
        atmosphere: 'Saray İçi'
    },
    {
        id: 'theme-emperor',
        name: 'Yüce İmparator',
        level: 9,
        entryFee: 25000000,
        prize: 50000000,
        description: 'Lav damarlı obsidyen zemin ve yakut işlemeli pullar.',
        difficulty: 'Efsanevi Uzmanlar',
        atmosphere: 'Tanrıların Arenası'
    }
];
