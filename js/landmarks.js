// Monopoly Türkiye — Simgesel Şehir ve Semt İllüstrasyonları (SVG Kartpostal Çizimleri)
// Harici görsel bağımlılığı olmadan tüm İstanbul semtleri ve 22 Türk şehri için özel vektörel çizimler üretir.

const IZMIR_ART = {
  1:  { caption: 'Kiraz & Bozdağ Etekleri', sky: ['#2e1065', '#991b1b', '#fca5a5'], scene: 'kiraz_hills' },
  3:  { caption: 'Kozak Yaylası Fıstık Çamları', sky: ['#14532d', '#15803d', '#fde047'], scene: 'kozak_pines' },
  5:  { caption: 'Tarihi Alsancak Garı & İZBAN', sky: ['#0f172a', '#1e3a8a', '#38bdf8'], scene: 'train' },
  6:  { caption: 'Ödemiş Birgi Tarihi Evleri', sky: ['#0c4a6e', '#0284c7', '#fde047'], scene: 'mansion' },
  8:  { caption: 'Tire Tarihi Bedesten & Kubbeler', sky: ['#172554', '#0369a1', '#bae6fd'], scene: 'uludag' },
  9:  { caption: 'Bergama Pergamon Antik Kenti', sky: ['#0f172a', '#0284c7', '#fef08a'], scene: 'pergamon' },
  11: { caption: 'Torbalı Metropolis & Ova', sky: ['#4a044e', '#be185d', '#fda4af'], scene: 'pergamon' },
  12: { caption: 'Gediz Elektrik Dağıtım', sky: ['#0f172a', '#1e293b', '#facc15'], scene: 'electric' },
  13: { caption: 'Menemen Gediz Ovası & Çömlek', sky: ['#500724', '#be185d', '#fed7aa'], scene: 'orchard' },
  14: { caption: 'Aliağa Limanı & Körfez', sky: ['#3b0764', '#9d174d', '#93c5fd'], scene: 'ferry' },
  15: { caption: 'Konak İskelesi (İZDENİZ)', sky: ['#0f172a', '#0f766e', '#5eead4'], scene: 'ferry' },
  16: { caption: 'Dikili Bademli Turkuaz Koyu', sky: ['#431407', '#ea580c', '#7dd3fc'], scene: 'sailboat' },
  18: { caption: 'Selçuk Efes Celsus Kütüphanesi', sky: ['#451a03', '#c2410c', '#fde68a'], scene: 'efes_celsus' },
  19: { caption: 'Eski Foça Yel Değirmenleri & Koy', sky: ['#7c2d12', '#ea580c', '#fed7aa'], scene: 'foca_coast' },
  21: { caption: 'Buca Levanten Köşkleri & Hasanağa', sky: ['#450a0a', '#b91c1c', '#fca5a5'], scene: 'mansion' },
  23: { caption: 'Gaziemir Fuar & Sarnıç Ormanı', sky: ['#7f1d1d', '#dc2626', '#fde68a'], scene: 'towers' },
  24: { caption: 'Bayraklı Gökdelenler & Smyrna', sky: ['#7f1d1d', '#ef4444', '#fde047'], scene: 'skyline' },
  25: { caption: 'Karşıyaka İskelesi & Körfez', sky: ['#0f172a', '#0e7490', '#67e8f9'], scene: 'ferry' },
  26: { caption: 'Bornova Kampüs & Tarihi Köşkler', sky: ['#422006', '#ca8a04', '#fef08a'], scene: 'mansion' },
  27: { caption: 'Balçova Teleferiği & Termal', sky: ['#713f12', '#eab308', '#86efac'], scene: 'cablecar' },
  28: { caption: 'İZSU İzmir Sular İdaresi', sky: ['#082f49', '#0284c7', '#7dd3fc'], scene: 'water' },
  29: { caption: 'Ayvalık Cunda & Şeytan Sofrası', sky: ['#7c2d12', '#ea580c', '#fef08a'], scene: 'ayvalik_cunda' },
  31: { caption: 'Konak Saat Kulesi & Kordon', sky: ['#052e16', '#15803d', '#fde047'], scene: 'clocktower' },
  32: { caption: 'Karşıyaka Bostanlı Gün Batımı', sky: ['#064e3b', '#059669', '#fdba74'], scene: 'sailboat' },
  34: { caption: 'Narlıdere Sahilevleri & Körfez', sky: ['#052e16', '#16a34a', '#bbf7d0'], scene: 'yali' },
  35: { caption: 'İzmir Adnan Menderes Havalimanı', sky: ['#0f172a', '#1d4ed8', '#7dd3fc'], scene: 'airport' },
  37: { caption: 'Urla Bağ Yolu, Sanat Sokağı & İskele', sky: ['#0f172a', '#1e40af', '#86efac'], scene: 'urla_vineyard' },
  39: { caption: 'Çeşme Alaçatı Yel Değirmeni & Ilıca', sky: ['#0c4a6e', '#1d4ed8', '#7dd3fc'], scene: 'alacati_windmill' },
};

const TURKIYE_ART = {
  1:  { caption: 'Düden Şelalesi & Akdeniz', sky: ['#0c4a6e', '#ea580c', '#fde047'], scene: 'waterfall' },
  3:  { caption: 'Uludağ & Ulucami Kubbeleri', sky: ['#1e293b', '#7c2d12', '#fed7aa'], scene: 'uludag' },
  5:  { caption: 'İstanbul Havalimanı Kulesi', sky: ['#0f172a', '#1d4ed8', '#7dd3fc'], scene: 'airport' },
  6:  { caption: 'Adana Tarihi Taş Köprü', sky: ['#0c4a6e', '#0284c7', '#fde047'], scene: 'stone_bridge' },
  8:  { caption: 'Osmangazi Köprüsü & Körfez', sky: ['#172554', '#0284c7', '#bae6fd'], scene: 'bridge' },
  9:  { caption: 'Gaziantep Kalesi & Fıstık', sky: ['#1e3a8a', '#0369a1', '#fcd34d'], scene: 'castle' },
  11: { caption: 'Kastamonu Tarihi Konakları', sky: ['#4a044e', '#be185d', '#fbcfe8'], scene: 'mansion' },
  12: { caption: 'Türkiye Elektrik İdaresi', sky: ['#0f172a', '#1e293b', '#facc15'], scene: 'electric' },
  13: { caption: 'Çanakkale Şehitler Abidesi', sky: ['#4c0519', '#be123c', '#fda4af'], scene: 'abide' },
  14: { caption: 'Çorum Saat Kulesi & Hitit Güneşi', sky: ['#500724', '#db2777', '#fde68a'], scene: 'clocktower' },
  15: { caption: 'Ankara YHT Hızlı Tren Garı', sky: ['#0f172a', '#0f766e', '#5eead4'], scene: 'train' },
  16: { caption: 'Mersin Kızkalesi & Palmiyeler', sky: ['#431407', '#ea580c', '#fde047'], scene: 'kizkalesi' },
  18: { caption: 'Samsun Onur Anıtı & Karadeniz', sky: ['#7c2d12', '#d97706', '#fed7aa'], scene: 'monument' },
  19: { caption: 'Erzurum Çifte Minare & Palandöken', sky: ['#451a03', '#c2410c', '#e0f2fe'], scene: 'twin_minaret' },
  21: { caption: 'Ordu Boztepe Teleferiği', sky: ['#450a0a', '#b91c1c', '#86efac'], scene: 'cablecar' },
  23: { caption: 'Rize Çay Terasları & Kaçkarlar', sky: ['#7f1d1d', '#dc2626', '#bbf7d0'], scene: 'tea_hills' },
  24: { caption: 'Trabzon Sümela Manastırı', sky: ['#450a0a', '#991b1b', '#fca5a5'], scene: 'sumela' },
  25: { caption: 'İzmir Körfez Limanı', sky: ['#0f172a', '#0e7490', '#67e8f9'], scene: 'ferry' },
  26: { caption: 'Malatya Kayısı Bahçeleri', sky: ['#422006', '#ca8a04', '#fef08a'], scene: 'orchard' },
  27: { caption: 'Elazığ Harput Kalesi & Hazar', sky: ['#713f12', '#d97706', '#fde68a'], scene: 'castle' },
  28: { caption: 'Türkiye Sular İdaresi', sky: ['#082f49', '#0284c7', '#7dd3fc'], scene: 'water' },
  29: { caption: 'Ankara Anıtkabir & Atakule', sky: ['#422006', '#eab308', '#fef9c3'], scene: 'anitkabir' },
  31: { caption: 'Eskişehir Porsuk & Odunpazarı', sky: ['#052e16', '#15803d', '#86efac'], scene: 'odunpazari' },
  32: { caption: 'Sivas Çifte Minareli Medrese', sky: ['#064e3b', '#059669', '#a7f3d0'], scene: 'twin_minaret' },
  34: { caption: 'İzmir Saat Kulesi & Kordon', sky: ['#052e16', '#16a34a', '#fde047'], scene: 'clocktower' },
  35: { caption: 'Antalya Şehirlerarası Terminal', sky: ['#0f172a', '#334155', '#fb923c'], scene: 'bus' },
  37: { caption: 'İstanbul Boğazı & Kız Kulesi', sky: ['#0f172a', '#1e40af', '#60a5fa'], scene: 'istanbul_mix' },
  39: { caption: 'Giresun Adası, Kalesi & Fındık', sky: ['#020617', '#1d4ed8', '#86efac'], scene: 'giresun' },
};

function renderSceneShapes(scene) {
  switch (scene) {
    case 'mosque6': // Sultanahmet Camii
      return `
        <circle cx="240" cy="28" r="14" fill="#fef08a" opacity="0.9"/>
        <path d="M90 95 Q160 22 230 95 Z" fill="#0f172a"/>
        <path d="M120 95 Q160 44 200 95 Z" fill="#1e293b"/>
        <path d="M135 55 Q160 32 185 55 Z" fill="#0f172a"/>
        <line x1="160" y1="26" x2="160" y2="38" stroke="#fef08a" stroke-width="2"/>
        ${[52, 74, 102, 218, 246, 268].map((x, i) => `
          <rect x="${x}" y="${i % 2 === 0 ? 34 : 24}" width="6" height="${i % 2 === 0 ? 64 : 74}" fill="#0f172a"/>
          <polygon points="${x - 1},${i % 2 === 0 ? 34 : 24} ${x + 3},${i % 2 === 0 ? 20 : 10} ${x + 7},${i % 2 === 0 ? 34 : 24}" fill="#0f172a"/>
        `).join('')}
        <rect x="0" y="92" width="320" height="28" fill="#0f172a"/>
      `;

    case 'galata': // Galata Kulesi & Karaköy
      return `
        <circle cx="72" cy="30" r="15" fill="#fef08a" opacity="0.88"/>
        <path d="M0 94 Q80 86 160 94 T320 94 L320 120 L0 120 Z" fill="#0c4a6e"/>
        <rect x="142" y="34" width="36" height="62" rx="2" fill="#0f172a"/>
        <polygon points="136,34 160,6 184,34" fill="#1e293b"/>
        <rect x="137" y="33" width="46" height="5" fill="#facc15"/>
        <circle cx="152" cy="52" r="3.5" fill="#fde047"/>
        <circle cx="168" cy="52" r="3.5" fill="#fde047"/>
        <rect x="24" y="68" width="90" height="28" fill="#1e293b"/>
        <rect x="206" y="64" width="96" height="32" fill="#1e293b"/>
        <path d="M32 104 Q70 99 108 104 M195 108 Q240 103 285 108" stroke="#7dd3fc" stroke-width="2" fill="none" opacity="0.6"/>
      `;

    case 'tram': // İstiklal Kırmızı Tramvayı
      return `
        <rect x="0" y="92" width="320" height="28" fill="#1f2937"/>
        <rect x="18" y="24" width="60" height="68" fill="#3b0764" opacity="0.7"/>
        <rect x="242" y="20" width="62" height="72" fill="#3b0764" opacity="0.7"/>
        <line x1="0" y1="22" x2="320" y2="22" stroke="#f8fafc" stroke-width="1.5" opacity="0.5"/>
        <line x1="160" y1="22" x2="160" y2="42" stroke="#f8fafc" stroke-width="2"/>
        <rect x="92" y="40" width="136" height="52" rx="10" fill="#dc2626" stroke="#fef3c7" stroke-width="2.5"/>
        <rect x="104" y="50" width="24" height="20" rx="3" fill="#fef08a"/>
        <rect x="135" y="50" width="24" height="20" rx="3" fill="#fef08a"/>
        <rect x="166" y="50" width="24" height="20" rx="3" fill="#fef08a"/>
        <rect x="197" y="50" width="20" height="20" rx="3" fill="#fef08a"/>
        <circle cx="116" cy="94" r="7" fill="#0f172a" stroke="#94a3b8" stroke-width="2"/>
        <circle cx="204" cy="94" r="7" fill="#0f172a" stroke="#94a3b8" stroke-width="2"/>
      `;

    case 'bridge': // Boğaz / Osmangazi Köprüsü
      return `
        <circle cx="265" cy="28" r="14" fill="#fef08a" opacity="0.88"/>
        <rect x="0" y="88" width="320" height="32" fill="#0c4a6e"/>
        <rect x="78" y="22" width="10" height="72" fill="#0f172a"/>
        <rect x="232" y="22" width="10" height="72" fill="#0f172a"/>
        <path d="M0 74 Q42 54 83 25 Q160 72 237 25 Q278 54 320 74" stroke="#fef08a" stroke-width="3" fill="none"/>
        <line x1="0" y1="74" x2="320" y2="74" stroke="#f8fafc" stroke-width="4"/>
        ${[105, 128, 152, 176, 200, 218].map((x) => `<line x1="${x}" y1="45" x2="${x}" y2="74" stroke="#cbd5e1" stroke-width="1.2" opacity="0.7"/>`).join('')}
        <path d="M22 104 Q80 98 140 104 T290 104" stroke="#7dd3fc" stroke-width="2" fill="none" opacity="0.65"/>
      `;

    case 'yali':
    case 'yali_moon': // Bebek / Yeniköy Boğaz Yalısı
      return `
        <circle cx="258" cy="26" r="13" fill="#fef9c3"/>
        ${scene === 'yali_moon' ? '<circle cx="264" cy="22" r="11" fill="#0f172a"/>' : ''}
        <rect x="0" y="88" width="320" height="32" fill="#0c4a6e"/>
        <path d="M0 88 Q90 66 190 82 Q265 62 320 88 Z" fill="#064e3b" opacity="0.75"/>
        <rect x="76" y="48" width="168" height="40" fill="#faf7ee" stroke="#0f172a" stroke-width="2"/>
        <polygon points="68,48 160,26 252,48" fill="#991b1b"/>
        ${[92, 118, 144, 170, 196, 222].map((x) => `<rect x="${x}" y="58" width="13" height="18" rx="2" fill="#facc15"/>`).join('')}
        <path d="M40 104 Q110 98 180 104 T300 104" stroke="#93c5fd" stroke-width="2" fill="none" opacity="0.6"/>
      `;

    case 'haydarpasa': // Haydarpaşa Garı
      return `
        <rect x="0" y="92" width="320" height="28" fill="#0c4a6e"/>
        <rect x="46" y="44" width="228" height="48" fill="#d6c5a7" stroke="#0f172a" stroke-width="2"/>
        <polygon points="40,44 62,20 84,44" fill="#334155"/>
        <polygon points="236,44 258,20 280,44" fill="#334155"/>
        <polygon points="118,44 160,26 202,44" fill="#475569"/>
        ${[68, 96, 124, 152, 180, 208, 236].map((x) => `<rect x="${x}" y="58" width="14" height="22" rx="7" fill="#1e293b"/>`).join('')}
      `;

    case 'ferry': // Boğaz Vapuru / Liman
      return `
        <circle cx="262" cy="26" r="14" fill="#fef08a" opacity="0.9"/>
        <rect x="0" y="84" width="320" height="36" fill="#0e7490"/>
        <path d="M62 84 L82 96 L238 96 L262 84 Z" fill="#0f172a"/>
        <rect x="88" y="64" width="144" height="20" rx="3" fill="#ffffff"/>
        <rect x="112" y="48" width="96" height="16" rx="2" fill="#f1f5f9"/>
        <rect x="148" y="28" width="22" height="20" fill="#eab308"/>
        <rect x="148" y="28" width="22" height="6" fill="#0f172a"/>
        ${[100, 122, 144, 166, 188, 210].map((x) => `<rect x="${x}" y="69" width="12" height="8" rx="1.5" fill="#0284c7"/>`).join('')}
        <path d="M20 105 Q70 98 120 105 T220 105 T310 105" stroke="#a5f3fc" stroke-width="2.5" fill="none" opacity="0.7"/>
      `;

    case 'anitkabir': // Ankara Anıtkabir & Atakule
      return `
        <circle cx="52" cy="28" r="14" fill="#fef08a"/>
        <rect x="0" y="92" width="320" height="28" fill="#422006"/>
        <rect x="246" y="28" width="8" height="64" fill="#78350f"/>
        <ellipse cx="250" cy="28" rx="16" ry="7" fill="#fef08a"/>
        <rect x="64" y="42" width="154" height="10" fill="#f5e6c8" stroke="#422006" stroke-width="1.5"/>
        <rect x="54" y="84" width="174" height="10" fill="#e7d3ad"/>
        ${[74, 92, 110, 128, 146, 164, 182, 200].map((x) => `<rect x="${x}" y="52" width="9" height="32" fill="#f5e6c8"/>`).join('')}
      `;

    case 'clocktower': // İzmir / Çorum Saat Kulesi
      return `
        <circle cx="258" cy="28" r="15" fill="#fef08a"/>
        <rect x="0" y="92" width="320" height="28" fill="#14532d"/>
        <rect x="145" y="26" width="30" height="66" fill="#f5e6c8" stroke="#0f172a" stroke-width="2"/>
        <polygon points="141,26 160,8 179,26" fill="#0f766e"/>
        <circle cx="160" cy="44" r="9" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
        <line x1="160" y1="44" x2="160" y2="38" stroke="#0f172a" stroke-width="2"/>
        <line x1="160" y1="44" x2="165" y2="44" stroke="#0f172a" stroke-width="2"/>
        <rect x="134" y="82" width="52" height="12" fill="#d6c5a7"/>
      `;

    case 'istanbul_mix': // İstanbul Kız Kulesi & Köprü
      return `
        <circle cx="256" cy="26" r="14" fill="#fef08a"/>
        <rect x="0" y="88" width="320" height="32" fill="#0c4a6e"/>
        <path d="M0 72 Q90 36 180 72" stroke="#93c5fd" stroke-width="2.5" fill="none" opacity="0.65"/>
        <rect x="190" y="54" width="52" height="34" fill="#faf7ee"/>
        <rect x="206" y="34" width="20" height="22" fill="#faf7ee"/>
        <polygon points="203,34 216,16 229,34" fill="#dc2626"/>
        <rect x="178" y="84" width="76" height="8" rx="3" fill="#475569"/>
        <path d="M24 104 Q90 98 160 104 T300 104" stroke="#7dd3fc" stroke-width="2" fill="none" opacity="0.65"/>
      `;

    case 'giresun': // Giresun Adası, Kalesi & Fındık
      return `
        <circle cx="255" cy="26" r="14" fill="#fef08a"/>
        <rect x="0" y="86" width="320" height="34" fill="#0369a1"/>
        <path d="M40 88 Q105 42 175 88 Z" fill="#15803d"/>
        <path d="M185 88 Q235 56 285 88 Z" fill="#166534"/>
        <rect x="86" y="42" width="44" height="22" fill="#cbd5e1"/>
        <rect x="86" y="36" width="10" height="8" fill="#cbd5e1"/>
        <rect x="103" y="36" width="10" height="8" fill="#cbd5e1"/>
        <rect x="120" y="36" width="10" height="8" fill="#cbd5e1"/>
        <circle cx="242" cy="64" r="9" fill="#92400e" stroke="#fde047" stroke-width="2"/>
        <path d="M20 104 Q95 98 170 104 T305 104" stroke="#bae6fd" stroke-width="2" fill="none" opacity="0.6"/>
      `;

    case 'uludag': // Bursa Uludağ & Kubbeler
      return `
        <polygon points="20,96 112,18 204,96" fill="#334155"/>
        <polygon points="84,42 112,18 140,42 126,48 112,38 98,48" fill="#f8fafc"/>
        <polygon points="150,96 232,32 310,96" fill="#1e293b"/>
        <polygon points="210,50 232,32 254,50" fill="#f8fafc"/>
        <path d="M110 96 Q140 66 170 96 Q200 66 230 96 Z" fill="#0f172a"/>
        <rect x="0" y="92" width="320" height="28" fill="#0f172a"/>
      `;

    case 'waterfall': // Antalya Düden Şelalesi & Palmiyeler
      return `
        <circle cx="255" cy="26" r="16" fill="#fde047"/>
        <rect x="0" y="88" width="320" height="32" fill="#0284c7"/>
        <path d="M0 44 L142 44 L152 90 L0 90 Z" fill="#166534"/>
        <rect x="106" y="44" width="26" height="48" fill="#bae6fd"/>
        <line x1="114" y1="46" x2="114" y2="90" stroke="#ffffff" stroke-width="3"/>
        <line x1="124" y1="46" x2="124" y2="90" stroke="#ffffff" stroke-width="2.5"/>
        <ellipse cx="119" cy="92" rx="28" ry="6" fill="#e0f2fe" opacity="0.85"/>
      `;

    case 'stone_bridge': // Adana Taş Köprü
      return `
        <circle cx="256" cy="26" r="15" fill="#fde047"/>
        <rect x="0" y="86" width="320" height="34" fill="#0284c7"/>
        <rect x="0" y="58" width="320" height="10" fill="#e7d3ad"/>
        ${[16, 68, 120, 172, 224, 276].map((x) => `<path d="M${x} 88 L${x} 68 Q${x + 22} 54 ${x + 44} 68 L${x + 44} 88 L${x + 36} 88 L${x + 36} 76 Q${x + 22} 66 ${x + 8} 76 L${x + 8} 88 Z" fill="#d6c5a7"/>`).join('')}
      `;

    case 'abide': // Çanakkale Şehitler Abidesi
      return `
        <circle cx="254" cy="28" r="14" fill="#fde047"/>
        <rect x="0" y="88" width="320" height="32" fill="#1e3a8a"/>
        <rect x="116" y="28" width="88" height="14" fill="#f8fafc"/>
        <rect x="122" y="42" width="14" height="46" fill="#e2e8f0"/>
        <rect x="184" y="42" width="14" height="46" fill="#e2e8f0"/>
        <rect x="148" y="42" width="10" height="46" fill="#cbd5e1"/>
        <rect x="162" y="42" width="10" height="46" fill="#cbd5e1"/>
      `;

    case 'kizkalesi': // Mersin Kızkalesi
      return `
        <circle cx="62" cy="26" r="15" fill="#fde047"/>
        <rect x="0" y="84" width="320" height="36" fill="#0284c7"/>
        <ellipse cx="160" cy="88" rx="68" ry="8" fill="#d97706"/>
        <rect x="114" y="54" width="92" height="32" fill="#fef3c7" stroke="#78350f" stroke-width="2"/>
        <rect x="114" y="42" width="18" height="16" fill="#fef3c7"/>
        <rect x="188" y="42" width="18" height="16" fill="#fef3c7"/>
        <rect x="150" y="46" width="20" height="12" fill="#fef3c7"/>
      `;

    case 'twin_minaret': // Erzurum / Sivas Çifte Minareli Medrese
      return `
        <polygon points="0,94 84,32 160,94" fill="#334155" opacity="0.55"/>
        <rect x="94" y="52" width="132" height="44" fill="#d6c5a7" stroke="#1e293b" stroke-width="2"/>
        <path d="M138 96 L138 66 Q160 50 182 66 L182 96 Z" fill="#1e293b"/>
        <rect x="108" y="18" width="14" height="44" fill="#b45309"/>
        <rect x="198" y="18" width="14" height="44" fill="#b45309"/>
        <polygon points="106,18 115,6 124,18" fill="#0284c7"/>
        <polygon points="196,18 205,6 214,18" fill="#0284c7"/>
        <rect x="0" y="92" width="320" height="28" fill="#1e293b"/>
      `;

    case 'tea_hills': // Rize Çay Terasları
      return `
        <circle cx="262" cy="26" r="14" fill="#fef08a"/>
        <path d="M0 96 Q80 40 165 78 T320 56 L320 120 L0 120 Z" fill="#15803d"/>
        <path d="M0 104 Q100 62 195 92 T320 76 L320 120 L0 120 Z" fill="#16a34a"/>
        <path d="M0 112 Q120 82 225 104 T320 94 L320 120 L0 120 Z" fill="#22c55e"/>
      `;

    case 'sumela': // Trabzon Sümela
      return `
        <polygon points="0,120 0,20 145,120" fill="#1e293b"/>
        <polygon points="120,120 265,24 320,120" fill="#14532d"/>
        <rect x="44" y="48" width="84" height="30" fill="#faf7ee" stroke="#0f172a" stroke-width="2"/>
        ${[54, 68, 82, 96, 110].map((x) => `<rect x="${x}" y="56" width="8" height="12" rx="4" fill="#334155"/>`).join('')}
      `;

    case 'odunpazari': // Eskişehir Odunpazarı & Porsuk
      return `
        <rect x="0" y="90" width="320" height="30" fill="#0284c7"/>
        <rect x="42" y="46" width="54" height="44" fill="#f97316"/>
        <polygon points="38,46 69,24 100,46" fill="#7c2d12"/>
        <rect x="104" y="38" width="58" height="52" fill="#eab308"/>
        <polygon points="100,38 133,18 166,38" fill="#991b1b"/>
        <rect x="170" y="44" width="56" height="46" fill="#38bdf8"/>
        <polygon points="166,44 198,24 230,44" fill="#1e3a8a"/>
        <rect x="234" y="50" width="48" height="40" fill="#ec4899"/>
        <polygon points="230,50 258,32 286,50" fill="#831843"/>
        <path d="M90 105 Q160 112 220 102" stroke="#fef08a" stroke-width="4" fill="none"/>
      `;

    case 'cablecar': // Maçka / Ordu Teleferiği
      return `
        <path d="M0 100 Q90 54 185 88 T320 50 L320 120 L0 120 Z" fill="#15803d"/>
        <line x1="0" y1="42" x2="320" y2="18" stroke="#f8fafc" stroke-width="2"/>
        <line x1="160" y1="30" x2="160" y2="46" stroke="#f8fafc" stroke-width="2"/>
        <rect x="136" y="46" width="48" height="28" rx="6" fill="#dc2626" stroke="#fef08a" stroke-width="2"/>
        <rect x="144" y="52" width="14" height="12" rx="2" fill="#bae6fd"/>
        <rect x="162" y="52" width="14" height="12" rx="2" fill="#bae6fd"/>
      `;

    case 'skyline':
    case 'towers': // Levent / Şişli / Etiler Gökdelenler
      return `
        <circle cx="268" cy="24" r="13" fill="#fef08a" opacity="0.88"/>
        <rect x="44" y="46" width="36" height="60" fill="#0f172a"/>
        <rect x="92" y="20" width="44" height="86" fill="#1e293b"/>
        <rect x="146" y="12" width="48" height="94" fill="#0f172a"/>
        <rect x="204" y="34" width="42" height="72" fill="#1e293b"/>
        ${[154, 168, 182].map((x) => [24, 38, 52, 66, 80].map((y) => `<rect x="${x}" y="${y}" width="6" height="7" fill="#fef08a" opacity="0.85"/>`).join('')).join('')}
        ${[100, 114, 126].map((x) => [32, 46, 60, 74].map((y) => `<rect x="${x}" y="${y}" width="5" height="7" fill="#7dd3fc" opacity="0.8"/>`).join('')).join('')}
        <rect x="0" y="96" width="320" height="24" fill="#020617"/>
      `;

    case 'ferris': // Bostancı Dönme Dolap
      return `
        <rect x="0" y="92" width="320" height="28" fill="#0c4a6e"/>
        <circle cx="160" cy="54" r="32" fill="none" stroke="#fef08a" stroke-width="3"/>
        <circle cx="160" cy="54" r="22" fill="none" stroke="#fca5a5" stroke-width="1.5"/>
        <line x1="160" y1="54" x2="136" y2="96" stroke="#f8fafc" stroke-width="3"/>
        <line x1="160" y1="54" x2="184" y2="96" stroke="#f8fafc" stroke-width="3"/>
        ${[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const cx = (160 + Math.cos(rad) * 32).toFixed(1);
          const cy = (54 + Math.sin(rad) * 32).toFixed(1);
          return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#ef4444" stroke="#fff" stroke-width="1.2"/>`;
        }).join('')}
      `;

    case 'sailboat': // Caddebostan Sahil & Yelkenli
      return `
        <circle cx="256" cy="28" r="16" fill="#fef08a"/>
        <rect x="0" y="84" width="320" height="36" fill="#0284c7"/>
        <polygon points="154,22 154,76 112,76" fill="#ffffff"/>
        <polygon points="160,32 160,76 198,76" fill="#fef08a"/>
        <path d="M104 78 L210 78 L194 90 L120 90 Z" fill="#991b1b"/>
        <path d="M26 104 Q90 98 160 104 T300 104" stroke="#bae6fd" stroke-width="2" fill="none" opacity="0.65"/>
      `;

    case 'airport': // İstanbul Havalimanı
      return `
        <rect x="0" y="92" width="320" height="28" fill="#1e293b"/>
        <path d="M148 92 L154 34 L166 34 L172 92 Z" fill="#e2e8f0"/>
        <polygon points="140,34 160,18 180,34" fill="#38bdf8"/>
        <path d="M54 52 L116 32 L106 46 L124 44 L80 56 Z" fill="#ffffff"/>
      `;

    case 'train': // Sirkeci Garı / Ankara YHT
      return `
        <rect x="0" y="92" width="320" height="28" fill="#1e293b"/>
        <line x1="0" y1="96" x2="320" y2="96" stroke="#94a3b8" stroke-width="3"/>
        <path d="M56 88 L56 54 Q56 42 74 42 L236 42 Q266 42 276 74 L276 88 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
        <rect x="64" y="68" width="204" height="8" fill="#dc2626"/>
        ${[76, 108, 140, 172, 204].map((x) => `<rect x="${x}" y="50" width="22" height="13" rx="3" fill="#0284c7"/>`).join('')}
        <circle cx="92" cy="90" r="6" fill="#0f172a"/>
        <circle cx="160" cy="90" r="6" fill="#0f172a"/>
        <circle cx="228" cy="90" r="6" fill="#0f172a"/>
      `;

    case 'electric': // Elektrik İdaresi
      return `
        <circle cx="160" cy="56" r="34" fill="#facc15" opacity="0.22"/>
        <polygon points="168,14 134,62 158,62 148,104 188,52 162,52" fill="#fde047" stroke="#fff" stroke-width="2"/>
      `;

    case 'water': // Sular İdaresi
      return `
        <rect x="0" y="88" width="320" height="32" fill="#0369a1"/>
        <path d="M160 16 C160 16 124 56 124 74 A36 36 0 0 0 196 74 C196 56 160 16 160 16 Z" fill="#7dd3fc" stroke="#ffffff" stroke-width="2.5"/>
        <path d="M144 68 A16 16 0 0 0 156 84" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round"/>
      `;

    case 'castle': // Gaziantep / Elazığ Kalesi
      return `
        <circle cx="260" cy="26" r="14" fill="#fde047"/>
        <path d="M36 96 Q160 52 284 96 Z" fill="#78350f"/>
        <rect x="92" y="42" width="136" height="40" fill="#e7d3ad" stroke="#422006" stroke-width="2"/>
        ${[92, 114, 136, 158, 180, 202].map((x) => `<rect x="${x}" y="34" width="14" height="10" fill="#e7d3ad"/>`).join('')}
        <path d="M146 82 L146 62 Q160 52 174 62 L174 82 Z" fill="#422006"/>
        <rect x="0" y="92" width="320" height="28" fill="#451a03"/>
      `;

    case 'mansion': // Erenköy / Kastamonu Tarihi Köşk
      return `
        <circle cx="256" cy="26" r="13" fill="#fef08a"/>
        <rect x="0" y="92" width="320" height="28" fill="#14532d"/>
        <rect x="96" y="42" width="128" height="50" fill="#faf7ee" stroke="#422006" stroke-width="2"/>
        <polygon points="84,42 160,16 236,42" fill="#991b1b"/>
        ${[112, 146, 180].map((x) => `<rect x="${x}" y="52" width="20" height="22" rx="2" fill="#facc15" stroke="#78350f" stroke-width="1.5"/>`).join('')}
        <circle cx="52" cy="76" r="20" fill="#166534"/>
        <circle cx="268" cy="76" r="20" fill="#166534"/>
      `;

    case 'kozak_pines': // Kozak Yaylası Fıstık Çamları
      return `
        <circle cx="256" cy="24" r="14" fill="#fef08a"/>
        <path d="M0 94 Q80 60 170 84 T320 68 L320 120 L0 120 Z" fill="#166534"/>
        <path d="M0 104 Q110 78 220 98 T320 88 L320 120 L0 120 Z" fill="#14532d"/>
        ${[
          { x: 74, y: 54, r: 26, h: 40 },
          { x: 158, y: 42, r: 34, h: 52 },
          { x: 240, y: 52, r: 28, h: 42 },
        ].map((p) => `
          <rect x="${p.x - 4}" y="${p.y + 8}" width="8" height="${p.h}" fill="#78350f"/>
          <ellipse cx="${p.x}" cy="${p.y}" rx="${p.r}" ry="${Math.round(p.r * 0.48)}" fill="#15803d" stroke="#052e16" stroke-width="1.5"/>
          <ellipse cx="${p.x - 5}" cy="${p.y - 3}" rx="${Math.round(p.r * 0.65)}" ry="${Math.round(p.r * 0.3)}" fill="#22c55e" opacity="0.65"/>
        `).join('')}
      `;

    case 'ayvalik_cunda': // Ayvalık Cunda & Şeytan Sofrası Gün Batımı
      return `
        <circle cx="160" cy="64" r="24" fill="#fef08a" opacity="0.92"/>
        <rect x="0" y="84" width="320" height="36" fill="#0c4a6e"/>
        <path d="M0 84 Q50 56 112 84 Z" fill="#7c2d12"/>
        <path d="M196 84 Q258 50 320 84 Z" fill="#9a3412"/>
        <rect x="234" y="42" width="26" height="42" fill="#faf7ee" stroke="#422006" stroke-width="1.5"/>
        <polygon points="231,42 247,26 263,42" fill="#dc2626"/>
        <line x1="226" y1="30" x2="268" y2="54" stroke="#fef08a" stroke-width="2.5"/>
        <line x1="268" y1="30" x2="226" y2="54" stroke="#fef08a" stroke-width="2.5"/>
        <rect x="34" y="54" width="26" height="30" fill="#fed7aa" stroke="#431407" stroke-width="1.5"/>
        <polygon points="30,54 47,40 64,54" fill="#b91c1c"/>
        <rect x="64" y="60" width="24" height="24" fill="#fef3c7" stroke="#431407" stroke-width="1.5"/>
        <polygon points="60,60 76,48 92,60" fill="#991b1b"/>
        <path d="M120 96 Q160 92 200 96 M136 105 Q160 101 184 105" stroke="#fde047" stroke-width="2.5" fill="none" opacity="0.8"/>
      `;

    case 'alacati_windmill': // Çeşme Alaçatı Yel Değirmeni & Sörf
      return `
        <circle cx="58" cy="26" r="15" fill="#fef08a"/>
        <rect x="0" y="86" width="320" height="34" fill="#0284c7"/>
        <path d="M0 86 Q90 70 190 86 Z" fill="#15803d" opacity="0.7"/>
        <path d="M138 86 L146 36 L174 36 L182 86 Z" fill="#f8fafc" stroke="#1e3a8a" stroke-width="2"/>
        <polygon points="142,36 160,16 178,36" fill="#1d4ed8"/>
        <rect x="155" y="64" width="10" height="22" rx="5" fill="#1d4ed8"/>
        <line x1="128" y1="18" x2="192" y2="62" stroke="#1e3a8a" stroke-width="3.5"/>
        <line x1="192" y1="18" x2="128" y2="62" stroke="#1e3a8a" stroke-width="3.5"/>
        <circle cx="160" cy="40" r="4" fill="#fef08a"/>
        <polygon points="244,44 244,82 268,82" fill="#f97316"/>
        <path d="M236 84 L274 84" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        <path d="M20 104 Q90 98 160 104 T304 104" stroke="#bae6fd" stroke-width="2" fill="none" opacity="0.75"/>
      `;

    case 'urla_vineyard': // Urla Bağ Yolu & İskele
      return `
        <circle cx="256" cy="26" r="14" fill="#fef08a"/>
        <rect x="0" y="88" width="320" height="32" fill="#0369a1"/>
        <path d="M0 88 Q85 52 190 80 L190 88 Z" fill="#15803d"/>
        <path d="M14 84 Q78 64 150 84 M24 76 Q80 58 142 76" stroke="#86efac" stroke-width="2" fill="none"/>
        <rect x="122" y="50" width="44" height="32" fill="#faf7ee" stroke="#1e293b" stroke-width="1.5"/>
        <polygon points="116,50 144,34 172,50" fill="#dc2626"/>
        <rect x="192" y="80" width="96" height="6" fill="#78350f"/>
        <rect x="206" y="86" width="5" height="14" fill="#78350f"/>
        <rect x="242" y="86" width="5" height="14" fill="#78350f"/>
        <rect x="274" y="86" width="5" height="14" fill="#78350f"/>
        <path d="M202 104 Q250 99 300 104" stroke="#bae6fd" stroke-width="2" fill="none" opacity="0.7"/>
      `;

    case 'efes_celsus': // Selçuk Efes Celsus Kütüphanesi
      return `
        <circle cx="264" cy="24" r="13" fill="#fef08a"/>
        <rect x="0" y="94" width="320" height="26" fill="#451a03"/>
        <rect x="76" y="86" width="168" height="8" fill="#d6c5a7"/>
        <rect x="86" y="56" width="148" height="6" fill="#f5e6c8"/>
        <rect x="92" y="30" width="136" height="6" fill="#f5e6c8"/>
        <polygon points="104,30 124,18 144,30" fill="#e7d3ad"/>
        <polygon points="140,30 160,14 180,30" fill="#f5e6c8"/>
        <polygon points="176,30 196,18 216,30" fill="#e7d3ad"/>
        ${[94, 114, 134, 154, 174, 194, 214].map((x) => `
          <rect x="${x}" y="62" width="7" height="24" fill="#f5e6c8"/>
          <rect x="${x + 2}" y="36" width="6" height="20" fill="#e7d3ad"/>
        `).join('')}
      `;

    case 'pergamon': // Bergama Pergamon Akropolü
      return `
        <circle cx="58" cy="24" r="14" fill="#fef08a"/>
        <path d="M0 120 L0 64 Q120 34 250 66 L320 84 L320 120 Z" fill="#475569"/>
        <rect x="92" y="32" width="128" height="8" fill="#f5e6c8"/>
        ${[100, 120, 140, 160, 180, 200].map((x) => `<rect x="${x}" y="40" width="8" height="26" fill="#f5e6c8"/>`).join('')}
        <rect x="86" y="64" width="140" height="7" fill="#d6c5a7"/>
      `;

    case 'foca_coast': // Eski Foça Yel Değirmenleri & Balıkçı Koyu
      return `
        <circle cx="252" cy="26" r="15" fill="#fef08a"/>
        <rect x="0" y="84" width="320" height="36" fill="#0369a1"/>
        <path d="M0 84 Q75 48 160 84 Z" fill="#78350f"/>
        <rect x="52" y="42" width="18" height="26" fill="#faf7ee"/>
        <polygon points="50,42 61,30 72,42" fill="#991b1b"/>
        <rect x="84" y="48" width="16" height="22" fill="#faf7ee"/>
        <polygon points="82,48 92,38 102,48" fill="#991b1b"/>
        <path d="M182 82 L238 82 L226 92 L192 92 Z" fill="#ffffff"/>
        <polygon points="210,56 210,80 232,80" fill="#ef4444"/>
        <path d="M24 104 Q100 98 180 104 T300 104" stroke="#7dd3fc" stroke-width="2" fill="none" opacity="0.7"/>
      `;

    case 'kiraz_hills': // Kiraz & Bozdağ Etekleri
      return `
        <circle cx="258" cy="26" r="14" fill="#fef08a"/>
        <path d="M0 98 Q88 38 185 84 T320 62 L320 120 L0 120 Z" fill="#166534"/>
        <path d="M138 66 Q156 34 166 28 Q174 40 184 66" stroke="#86efac" stroke-width="3" fill="none"/>
        <circle cx="138" cy="70" r="12" fill="#dc2626" stroke="#fecaca" stroke-width="1.5"/>
        <circle cx="184" cy="70" r="12" fill="#b91c1c" stroke="#fecaca" stroke-width="1.5"/>
        <ellipse cx="174" cy="30" rx="10" ry="5" fill="#22c55e" transform="rotate(-20 174 30)"/>
      `;

    default: // Zarif genel mimari şehir silueti (anıt, butik, liman, bahçe)
      return `
        <circle cx="258" cy="26" r="14" fill="#fef08a" opacity="0.9"/>
        <rect x="0" y="90" width="320" height="30" fill="#0f172a"/>
        <rect x="44" y="54" width="44" height="38" fill="#1e293b"/>
        <rect x="98" y="34" width="54" height="58" fill="#334155"/>
        <polygon points="94,34 125,16 156,34" fill="#f59e0b"/>
        <rect x="162" y="42" width="52" height="50" fill="#1e293b"/>
        <rect x="224" y="50" width="48" height="42" fill="#334155"/>
        ${[108, 128, 174, 194].map((x) => `<rect x="${x}" y="52" width="10" height="12" rx="2" fill="#fef08a" opacity="0.85"/>`).join('')}
      `;
  }
}

export function getLandmarkData(edition, tileId) {
  const map = edition === 'turkiye' ? TURKIYE_ART : IZMIR_ART;
  return map[tileId] || null;
}

export function renderCenterEmblemSvg(edition) {
  if (edition === 'turkiye') {
    return `
      <div class="center-city-watermark" aria-hidden="true">
        <svg viewBox="0 0 240 240" width="100%" height="100%">
          <circle cx="120" cy="120" r="96" fill="none" stroke="#1b4332" stroke-width="2" stroke-dasharray="4 5" opacity="0.45"/>
          <path d="M108 66 A42 42 0 1 0 108 150 A34 34 0 1 1 108 66 Z" fill="#1b4332" opacity="0.22"/>
          <polygon points="148,96 153,110 168,110 156,119 161,133 148,124 135,133 140,119 128,110 143,110" fill="#1b4332" opacity="0.22"/>
          <path d="M36 176 Q120 156 204 176" stroke="#1b4332" stroke-width="2.5" fill="none" opacity="0.32"/>
        </svg>
      </div>
    `;
  }

  // İzmir Şehir Simgesi: Tarihi Konak Saat Kulesi, Palmiyeler, Martılar ve Körfez Dalgaları
  return `
    <div class="center-city-watermark" aria-hidden="true">
      <svg viewBox="0 0 260 260" width="100%" height="100%">
        <circle cx="130" cy="130" r="106" fill="none" stroke="#1b4332" stroke-width="2" stroke-dasharray="5 6" opacity="0.38"/>
        <circle cx="130" cy="130" r="92" fill="#1b4332" opacity="0.06"/>

        <!-- Martılar -->
        <path d="M58 78 Q66 71 74 78 Q82 71 90 78" stroke="#1b4332" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.36"/>
        <path d="M174 68 Q181 62 188 68 Q195 62 202 68" stroke="#1b4332" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.32"/>

        <!-- Sol & Sağ Kordon Palmiyeleri -->
        <path d="M72 190 Q76 154 68 128" stroke="#1b4332" stroke-width="3.2" fill="none" opacity="0.3"/>
        <path d="M68 128 Q50 120 42 132 M68 128 Q56 112 72 110 M68 128 Q84 118 90 130 M68 128 Q54 132 48 144" stroke="#1b4332" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.3"/>

        <path d="M188 190 Q184 154 192 128" stroke="#1b4332" stroke-width="3.2" fill="none" opacity="0.3"/>
        <path d="M192 128 Q210 120 218 132 M192 128 Q204 112 188 110 M192 128 Q176 118 170 130 M192 128 Q206 132 212 144" stroke="#1b4332" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.3"/>

        <!-- İZMİR SAAT KULESİ -->
        <g fill="#1b4332" opacity="0.28">
          <!-- Tepelik & Alem -->
          <line x1="130" y1="30" x2="130" y2="48" stroke="#1b4332" stroke-width="2.6"/>
          <path d="M117 62 Q130 40 143 62 Z"/>
          <!-- Üst Kubbe & Saat Katı -->
          <rect x="115" y="62" width="30" height="28" rx="2"/>
          <circle cx="130" cy="76" r="8.5" fill="#e4f2e2"/>
          <line x1="130" y1="76" x2="130" y2="70.5" stroke="#1b4332" stroke-width="2" stroke-linecap="round"/>
          <line x1="130" y1="76" x2="134.5" y2="76" stroke="#1b4332" stroke-width="2" stroke-linecap="round"/>
          <!-- Gövde -->
          <rect x="111" y="90" width="38" height="4" rx="1"/>
          <rect x="116" y="94" width="28" height="62"/>
          <rect x="123" y="106" width="14" height="22" rx="7" fill="#e4f2e2"/>
          <!-- Geniş Sekizgen Taban & Çeşmeler -->
          <rect x="106" y="156" width="48" height="10" rx="2"/>
          <rect x="96" y="166" width="68" height="14" rx="2"/>
          <rect x="86" y="180" width="88" height="10" rx="2"/>
        </g>

        <!-- İzmir Körfezi Dalgaları -->
        <path d="M46 202 Q74 195 102 202 T158 202 T214 202" stroke="#0369a1" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.3"/>
        <path d="M66 212 Q98 206 130 212 T194 212" stroke="#0369a1" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.24"/>
      </svg>
    </div>
  `;
}

export function renderLandmarkSvg(edition, tileId, compact = false) {
  const data = getLandmarkData(edition, tileId);
  if (!data) return '';
  const gradId = `lg_${edition}_${tileId}_${compact ? 'c' : 'f'}`;
  const [c1, c2, c3] = data.sky;
  const height = compact ? 66 : 112;

  return `
    <div class="landmark-art${compact ? ' compact' : ''}">
      <svg viewBox="0 0 320 116" width="100%" height="${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${c1}" />
            <stop offset="58%" stop-color="${c2}" />
            <stop offset="100%" stop-color="${c3}" />
          </linearGradient>
        </defs>
        <rect width="320" height="116" fill="url(#${gradId})" />
        ${renderSceneShapes(data.scene)}
      </svg>
      <span class="landmark-caption">${data.caption}</span>
    </div>
  `;
}
