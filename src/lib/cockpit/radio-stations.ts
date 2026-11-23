/** Live internet radio streams (HTTPS, MP3). Checked working in Nov 2026; streams can go offline. */
export interface Station {
  id: string;
  name: string;
  nameEn: string;
  freq: number | null; // FM dial number shown for familiarity only — playback is the internet stream
  url: string;
  hue: number;
}

export const STATIONS: [Station, ...Station[]] = [
  { id: "mega", name: "ميجا إف إم", nameEn: "Mega FM", freq: 92.7, url: "https://megafm927.radioca.st/stream", hue: 190 },
  { id: "nagham", name: "نغم إف إم", nameEn: "Nagham FM", freq: 105.3, url: "https://ahmsamir.radioca.st/stream", hue: 160 },
  { id: "hits", name: "راديو هيتس", nameEn: "Radio Hits", freq: 88.2, url: "https://radiohits882.radioca.st/;", hue: 210 },
  { id: "9090", name: "راديو 9090", nameEn: "Radio 9090", freq: 90.9, url: "https://9090streaming.mobtada.com/9090FMEGYPT", hue: 230 },
  { id: "90s", name: "إذاعة التسعينات", nameEn: "90s FM", freq: null, url: "https://eu1.fastcast4u.com/proxy/prontofm?mp=/1", hue: 250 },
  { id: "shaabi", name: "شعبي إف إم", nameEn: "Shaabi FM", freq: null, url: "https://radio95.radioca.st/;", hue: 175 },
  { id: "quran-cairo", name: "إذاعة القرآن الكريم", nameEn: "Holy Quran Cairo", freq: 98.2, url: "https://stream.radiojar.com/8s5u5tpdtwzuv", hue: 150 },
  { id: "alafasi", name: "مشاري العفاسي", nameEn: "Mishary Alafasy", freq: null, url: "https://qurango.net/radio/mishary_alafasi", hue: 140 },
  { id: "hussary", name: "محمود خليل الحصري", nameEn: "Al-Hussary", freq: null, url: "https://backup.qurango.net/radio/mahmoud_khalil_alhussary", hue: 130 },
];

export function stationAt(i: number): Station {
  return STATIONS[i] ?? STATIONS[0];
}
