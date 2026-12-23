// Monopoly Türkiye - Resmi Tahta Verileri (Klasik İstanbul & Türkiye 22 Şehir)
// Tüm fiyatlar, kira tabloları, bina maliyetleri ve kartlar orijinal Monopoly kurallarıyla birebirdir.

export const COLOR_GROUPS = {
  brown:     { name: 'Kahverengi', hex: '#8B4513', text: '#ffffff', indices: [1, 3] },
  lightblue: { name: 'Açık Mavi',  hex: '#64B5E5', text: '#0f172a', indices: [6, 8, 9] },
  pink:      { name: 'Pembe',      hex: '#D63384', text: '#ffffff', indices: [11, 13, 14] },
  orange:    { name: 'Turuncu',    hex: '#F28C28', text: '#0f172a', indices: [16, 18, 19] },
  red:       { name: 'Kırmızı',    hex: '#DC2626', text: '#ffffff', indices: [21, 23, 24] },
  yellow:    { name: 'Sarı',       hex: '#FACC15', text: '#0f172a', indices: [26, 27, 29] },
  green:     { name: 'Yeşil',      hex: '#16A34A', text: '#ffffff', indices: [31, 32, 34] },
  darkblue:  { name: 'Lacivert',   hex: '#1D4ED8', text: '#ffffff', indices: [37, 39] },
};

export const TOKENS = [
  { id: 'hat',     emoji: '🎩', label: 'Şapka',      color: '#F43F5E' },
  { id: 'car',     emoji: '🏎️', label: 'Yarış Ar.',  color: '#3B82F6' },
  { id: 'ship',    emoji: '🚢', label: 'Vapur',      color: '#10B981' },
  { id: 'lion',    emoji: '🦁', label: 'Aslan',      color: '#F59E0B' },
  { id: 'eagle',   emoji: '🦅', label: 'Kartal',     color: '#38BDF8' },
  { id: 'cat',     emoji: '🐈', label: 'Kedi',       color: '#FB923C' },
  { id: 'dog',     emoji: '🐕', label: 'Köpek',      color: '#A855F7' },
  { id: 'crown',   emoji: '👑', label: 'Taç',        color: '#EAB308' },
  { id: 'rocket',  emoji: '🚀', label: 'Roket',      color: '#EC4899' },
  { id: 'diamond', emoji: '💎', label: 'Elmas',      color: '#06B6D4' },
  { id: 'dino',    emoji: '🦖', label: 'Dinozor',    color: '#22C55E' },
  { id: 'dragon',  emoji: '🐉', label: 'Ejderha',    color: '#F97316' },
  { id: 'unicorn', emoji: '🦄', label: 'Tekboynuz',  color: '#D946EF' },
  { id: 'ufo',     emoji: '🛸', label: 'UFO',        color: '#14B8A6' },
  { id: 'ball',    emoji: '⚽', label: 'Futbol',     color: '#84CC16' },
  { id: 'guitar',  emoji: '🎸', label: 'Gitar',      color: '#EF4444' },
];

const BASE_TEMPLATE = [
  { id: 0,  type: 'go' },
  { id: 1,  type: 'street', group: 'brown',     price: 60,  houseCost: 50,  rent: [2, 10, 30, 90, 160, 250],     mortgage: 30  },
  { id: 2,  type: 'chest' },
  { id: 3,  type: 'street', group: 'brown',     price: 60,  houseCost: 50,  rent: [4, 20, 60, 180, 320, 450],    mortgage: 30  },
  { id: 4,  type: 'tax',    amount: 200 },
  { id: 5,  type: 'station',                    price: 200, rent: [25, 50, 100, 200],                            mortgage: 100 },
  { id: 6,  type: 'street', group: 'lightblue', price: 100, houseCost: 50,  rent: [6, 30, 90, 270, 400, 550],    mortgage: 50  },
  { id: 7,  type: 'chance' },
  { id: 8,  type: 'street', group: 'lightblue', price: 100, houseCost: 50,  rent: [6, 30, 90, 270, 400, 550],    mortgage: 50  },
  { id: 9,  type: 'street', group: 'lightblue', price: 120, houseCost: 50,  rent: [8, 40, 100, 300, 450, 600],   mortgage: 60  },
  { id: 10, type: 'jail' },
  { id: 11, type: 'street', group: 'pink',      price: 140, houseCost: 100, rent: [10, 50, 150, 450, 625, 750],  mortgage: 70  },
  { id: 12, type: 'utility',                    price: 150,                                                      mortgage: 75  },
  { id: 13, type: 'street', group: 'pink',      price: 140, houseCost: 100, rent: [10, 50, 150, 450, 625, 750],  mortgage: 70  },
  { id: 14, type: 'street', group: 'pink',      price: 160, houseCost: 100, rent: [12, 60, 180, 500, 700, 900],  mortgage: 80  },
  { id: 15, type: 'station',                    price: 200, rent: [25, 50, 100, 200],                            mortgage: 100 },
  { id: 16, type: 'street', group: 'orange',    price: 180, houseCost: 100, rent: [14, 70, 200, 550, 750, 950],  mortgage: 90  },
  { id: 17, type: 'chest' },
  { id: 18, type: 'street', group: 'orange',    price: 180, houseCost: 100, rent: [14, 70, 200, 550, 750, 950],  mortgage: 90  },
  { id: 19, type: 'street', group: 'orange',    price: 200, houseCost: 100, rent: [16, 80, 220, 600, 800, 1000], mortgage: 100 },
  { id: 20, type: 'parking' },
  { id: 21, type: 'street', group: 'red',       price: 220, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050], mortgage: 110 },
  { id: 22, type: 'chance' },
  { id: 23, type: 'street', group: 'red',       price: 220, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050], mortgage: 110 },
  { id: 24, type: 'street', group: 'red',       price: 240, houseCost: 150, rent: [20, 100, 300, 750, 925, 1100],mortgage: 120 },
  { id: 25, type: 'station',                    price: 200, rent: [25, 50, 100, 200],                            mortgage: 100 },
  { id: 26, type: 'street', group: 'yellow',    price: 260, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150],mortgage: 130 },
  { id: 27, type: 'street', group: 'yellow',    price: 260, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150],mortgage: 130 },
  { id: 28, type: 'utility',                    price: 150,                                                      mortgage: 75  },
  { id: 29, type: 'street', group: 'yellow',    price: 280, houseCost: 150, rent: [24, 120, 360, 850, 1025, 1200],mortgage: 140 },
  { id: 30, type: 'go_to_jail' },
  { id: 31, type: 'street', group: 'green',     price: 300, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275],mortgage: 150 },
  { id: 32, type: 'street', group: 'green',     price: 300, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275],mortgage: 150 },
  { id: 33, type: 'chest' },
  { id: 34, type: 'street', group: 'green',     price: 320, houseCost: 200, rent: [28, 150, 450, 1000, 1200, 1400],mortgage: 160 },
  { id: 35, type: 'station',                    price: 200, rent: [25, 50, 100, 200],                            mortgage: 100 },
  { id: 36, type: 'chance' },
  { id: 37, type: 'street', group: 'darkblue',  price: 350, houseCost: 200, rent: [35, 175, 500, 1100, 1300, 1500],mortgage: 175 },
  { id: 38, type: 'tax',    amount: 100 },
  { id: 39, type: 'street', group: 'darkblue',  price: 400, houseCost: 200, rent: [50, 200, 600, 1400, 1700, 2000],mortgage: 200 },
];

const BOARD_NAMES = {
  izmir: {
    title: 'Monopoly İzmir (Ege Özel)',
    subtitle: 'Sosyal Gelişmişliğe Göre İzmir, Kozak & Ayvalık',
    names: {
      0:  { name: 'Başlangıç',                short: 'BAŞLA' },
      // Kahverengi — Kırsal & Yayla Kademesi (En Ekonomik)
      1:  { name: 'Kiraz',                    short: 'Kiraz' },
      2:  { name: 'Kamu Fonu',                short: 'Kamu Fonu' },
      3:  { name: 'Kozak',                    short: 'Kozak' },
      4:  { name: 'Gelir Vergisi',            short: 'Gelir Verg.' },
      5:  { name: 'Alsancak Garı (İZBAN)',    short: 'Alsancak', icon: '🚂' },
      // Açık Mavi — Tarihi & Gelişen İç İlçeler
      6:  { name: 'Ödemiş',                   short: 'Ödemiş' },
      7:  { name: 'Şans',                     short: 'Şans' },
      8:  { name: 'Tire',                     short: 'Tire' },
      9:  { name: 'Bergama',                  short: 'Bergama' },
      10: { name: 'Kodes / Ziyaretçi',        short: 'KODES' },
      // Pembe — Sanayi & Büyüyen Koridor
      11: { name: 'Torbalı',                  short: 'Torbalı' },
      12: { name: 'Gediz Elektrik',           short: 'Gediz Elk.', icon: '⚡' },
      13: { name: 'Menemen',                  short: 'Menemen' },
      14: { name: 'Aliağa',                   short: 'Aliağa' },
      15: { name: 'Konak İskelesi',           short: 'Konak İsk.', icon: '⛴️' },
      // Turuncu — Kuzey Ege & Tarihi Kıyı İlçeleri
      16: { name: 'Dikili',                   short: 'Dikili' },
      17: { name: 'Kamu Fonu',                short: 'Kamu Fonu' },
      18: { name: 'Selçuk',                   short: 'Selçuk' },
      19: { name: 'Foça',                     short: 'Foça' },
      20: { name: 'Ücretsiz Otopark',         short: 'OTOPARK' },
      // Kırmızı — Büyük Kent & İş Merkezleri
      21: { name: 'Buca',                     short: 'Buca' },
      22: { name: 'Şans',                     short: 'Şans' },
      23: { name: 'Gaziemir',                 short: 'Gaziemir' },
      24: { name: 'Bayraklı',                 short: 'Bayraklı' },
      25: { name: 'Karşıyaka İskelesi',       short: 'KSK İskele', icon: '⛴️' },
      // Sarı — Yüksek Gelişmişlik & Gözde Sahiller
      26: { name: 'Bornova',                  short: 'Bornova' },
      27: { name: 'Balçova',                  short: 'Balçova' },
      28: { name: 'İZSU Sular İdaresi',       short: 'İZSU Sular', icon: '💧' },
      29: { name: 'Ayvalık',                  short: 'Ayvalık' },
      30: { name: 'Kodese Gir!',              short: 'KODESE GİR' },
      // Yeşil — İzmir'in En Gelişmiş Merkez & Sahil İlçeleri
      31: { name: 'Konak',                    short: 'Konak' },
      32: { name: 'Karşıyaka',                short: 'Karşıyaka' },
      33: { name: 'Kamu Fonu',                short: 'Kamu Fonu' },
      34: { name: 'Narlıdere',                short: 'Narlıdere' },
      35: { name: 'Adnan Menderes Hav.',      short: 'A. Menderes', icon: '✈️' },
      36: { name: 'Şans',                     short: 'Şans' },
      // Lacivert — Zirve Gelişmişlik & En Yüksek Kira Değerleri
      37: { name: 'Urla',                     short: 'Urla' },
      38: { name: 'Lüks Vergisi',             short: 'Lüks Verg.' },
      39: { name: 'Çeşme',                    short: 'Çeşme' },
    },
  },
  turkiye: {
    title: 'Monopoly Türkiye (22 Şehir)',
    subtitle: 'Resmi 22 İl Sürümü',
    names: {
      0:  { name: 'Başlangıç',            short: 'BAŞLA' },
      1:  { name: 'Antalya',              short: 'Antalya' },
      2:  { name: 'Kamu Fonu',            short: 'Kamu Fonu' },
      3:  { name: 'Bursa',                short: 'Bursa' },
      4:  { name: 'Gelir Vergisi',        short: 'Gelir Verg.' },
      5:  { name: 'İstanbul Havalimanı',  short: 'İst. Hav.', icon: '✈️' },
      6:  { name: 'Adana',                short: 'Adana' },
      7:  { name: 'Şans',                 short: 'Şans' },
      8:  { name: 'Kocaeli',              short: 'Kocaeli' },
      9:  { name: 'Gaziantep',            short: 'Gaziantep' },
      10: { name: 'Kodes / Ziyaretçi',    short: 'KODES' },
      11: { name: 'Kastamonu',            short: 'Kastamonu' },
      12: { name: 'Elektrik İdaresi',     short: 'Elektrik', icon: '⚡' },
      13: { name: 'Çanakkale',            short: 'Çanakkale' },
      14: { name: 'Çorum',                short: 'Çorum' },
      15: { name: 'Ankara YHT Garı',      short: 'Ankara YHT', icon: '🚄' },
      16: { name: 'Mersin',               short: 'Mersin' },
      17: { name: 'Kamu Fonu',            short: 'Kamu Fonu' },
      18: { name: 'Samsun',               short: 'Samsun' },
      19: { name: 'Erzurum',              short: 'Erzurum' },
      20: { name: 'Ücretsiz Otopark',     short: 'OTOPARK' },
      21: { name: 'Ordu',                 short: 'Ordu' },
      22: { name: 'Şans',                 short: 'Şans' },
      23: { name: 'Rize',                 short: 'Rize' },
      24: { name: 'Trabzon',              short: 'Trabzon' },
      25: { name: 'İzmir Limanı',         short: 'İzmir Lim.', icon: '🚢' },
      26: { name: 'Malatya',              short: 'Malatya' },
      27: { name: 'Elazığ',               short: 'Elazığ' },
      28: { name: 'Sular İdaresi',        short: 'Sular İd.', icon: '💧' },
      29: { name: 'Ankara',               short: 'Ankara' },
      30: { name: 'Kodese Gir!',          short: 'KODESE GİR' },
      31: { name: 'Eskişehir',            short: 'Eskişehir' },
      32: { name: 'Sivas',                short: 'Sivas' },
      33: { name: 'Kamu Fonu',            short: 'Kamu Fonu' },
      34: { name: 'İzmir',                short: 'İzmir' },
      35: { name: 'Antalya Otogarı',      short: 'Ant. Otogar', icon: '🚌' },
      36: { name: 'Şans',                 short: 'Şans' },
      37: { name: 'İstanbul',             short: 'İstanbul' },
      38: { name: 'Lüks Vergisi',         short: 'Lüks Verg.' },
      39: { name: 'Giresun',              short: 'Giresun' },
    },
  },
};

export function getBoardConfig(edition = 'izmir') {
  const key = BOARD_NAMES[edition] ? edition : 'izmir';
  const cfg = BOARD_NAMES[key];
  const tiles = BASE_TEMPLATE.map((t) => ({
    ...t,
    name: cfg.names[t.id].name,
    short: cfg.names[t.id].short,
    icon: cfg.names[t.id].icon || null,
  }));
  return {
    edition: key,
    title: cfg.title,
    subtitle: cfg.subtitle,
    tiles,
  };
}

export function buildChanceDeck(tiles) {
  return [
    { id: 'ch1',  deck: 'chance', text: 'Başlangıç noktasına ilerle. (₺200 al)', action: 'move', target: 0 },
    { id: 'ch2',  deck: 'chance', text: `${tiles[24].name} karesine ilerle. Başlangıç'tan geçersen ₺200 al.`, action: 'move', target: 24 },
    { id: 'ch3',  deck: 'chance', text: `${tiles[11].name} karesine ilerle. Başlangıç'tan geçersen ₺200 al.`, action: 'move', target: 11 },
    { id: 'ch4',  deck: 'chance', text: `${tiles[39].name} turuna çık! Doğrudan ${tiles[39].name} karesine ilerle.`, action: 'move', target: 39 },
    { id: 'ch5',  deck: 'chance', text: `${tiles[5].name} durağına git. Başlangıç'tan geçersen ₺200 al.`, action: 'move', target: 5 },
    { id: 'ch6',  deck: 'chance', text: 'En yakın Ulaşım/İstasyon karesine ilerle. Sahibi varsa kiranın 2 katını öde.', action: 'nearest_station' },
    { id: 'ch7',  deck: 'chance', text: 'En yakın Ulaşım/İstasyon karesine ilerle. Sahibi varsa kiranın 2 katını öde.', action: 'nearest_station' },
    { id: 'ch8',  deck: 'chance', text: 'En yakın İdare karesine (Elektrik/Sular) ilerle. Sahibi varsa zarın 10 katını öde.', action: 'nearest_utility' },
    { id: 'ch9',  deck: 'chance', text: 'Banka sana ₺50 temettü ödedi.', action: 'collect', amount: 50 },
    { id: 'ch10', deck: 'chance', text: 'Kodesten Ücretsiz Çıkış Kartı! İhtiyaç duyduğunda kullan veya takas et.', action: 'jail_free' },
    { id: 'ch11', deck: 'chance', text: '3 kare geri git.', action: 'move_rel', delta: -3 },
    { id: 'ch12', deck: 'chance', text: 'Doğrudan Kodese Gir! Başlangıç\'tan geçsen bile ₺200 alamazsın.', action: 'go_to_jail' },
    { id: 'ch13', deck: 'chance', text: 'Tüm mülklerinde genel tadilat! Her ev için ₺25, her otel için ₺100 öde.', action: 'repairs', perHouse: 25, perHotel: 100 },
    { id: 'ch14', deck: 'chance', text: 'Hız cezası! ₺15 öde.', action: 'pay', amount: 15 },
    { id: 'ch15', deck: 'chance', text: 'Yönetim kurulu başkanı seçildin! Her oyuncuya ₺50 öde.', action: 'pay_each', amount: 50 },
    { id: 'ch16', deck: 'chance', text: 'İnşaat yatırımının vadesi doldu! ₺150 tahsil et.', action: 'collect', amount: 150 },
  ];
}

export function buildChestDeck() {
  return [
    { id: 'cc1',  deck: 'chest', text: 'Başlangıç noktasına ilerle. (₺200 al)', action: 'move', target: 0 },
    { id: 'cc2',  deck: 'chest', text: 'Banka lehine hata yaptı! ₺200 tahsil et.', action: 'collect', amount: 200 },
    { id: 'cc3',  deck: 'chest', text: 'Doktor muayene ücreti. ₺50 öde.', action: 'pay', amount: 50 },
    { id: 'cc4',  deck: 'chest', text: 'Hisse senedi satışından ₺50 kâr elde ettin.', action: 'collect', amount: 50 },
    { id: 'cc5',  deck: 'chest', text: 'Kodesten Ücretsiz Çıkış Kartı! İhtiyaç duyduğunda kullan veya takas et.', action: 'jail_free' },
    { id: 'cc6',  deck: 'chest', text: 'Doğrudan Kodese Gir! Başlangıç\'tan geçsen bile ₺200 alamazsın.', action: 'go_to_jail' },
    { id: 'cc7',  deck: 'chest', text: 'Tatil fonunun vadesi doldu! ₺100 al.', action: 'collect', amount: 100 },
    { id: 'cc8',  deck: 'chest', text: 'Gelir vergisi iadesi! ₺20 tahsil et.', action: 'collect', amount: 20 },
    { id: 'cc9',  deck: 'chest', text: 'Bugün doğum günün! Her oyuncudan ₺10 hediye al.', action: 'collect_each', amount: 10 },
    { id: 'cc10', deck: 'chest', text: 'Hayat sigortası vadesi doldu! ₺100 tahsil et.', action: 'collect', amount: 100 },
    { id: 'cc11', deck: 'chest', text: 'Hastane masrafı. ₺100 öde.', action: 'pay', amount: 100 },
    { id: 'cc12', deck: 'chest', text: 'Okul harcı ödemesi. ₺50 öde.', action: 'pay', amount: 50 },
    { id: 'cc13', deck: 'chest', text: 'Danışmanlık ücreti kazandın! ₺25 al.', action: 'collect', amount: 25 },
    { id: 'cc14', deck: 'chest', text: 'Sokak onarım vergisi! Her ev için ₺40, her otel için ₺115 öde.', action: 'repairs', perHouse: 40, perHotel: 115 },
    { id: 'cc15', deck: 'chest', text: 'Güzellik yarışmasında ikinci oldun! ₺10 ödül kazan.', action: 'collect', amount: 10 },
    { id: 'cc16', deck: 'chest', text: 'Mirastan payına ₺100 düştü.', action: 'collect', amount: 100 },
  ];
}

export function formatMoney(amount) {
  const n = Math.round(Number(amount) || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}₺${Math.abs(n).toLocaleString('tr-TR')}`;
}
