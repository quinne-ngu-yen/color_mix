(function (CM) {
  "use strict";

  const BASE_PAINTS = [
    {
      "id": "Emas",
      "ja": "ゴールド",
      "en": "Gold",
      "zh": "金色",
      "ko": "골드",
      "es": "Dorado",
      "pt": "Dourado",
      "fr": "Or",
      "de": "Gold",
      "it": "Oro",
      "ru": "Золотой",
      "hex": "#e3a62a",
      "zht": "金色",
      "vi": "Vàng kim",
      "th": "ทอง",
      "tr": "Altın"
    },
    {
      "id": "Toska",
      "ja": "ターコイズ",
      "en": "Teal",
      "zh": "绿松石",
      "ko": "터쿼이즈",
      "es": "Turquesa",
      "pt": "Turquesa",
      "fr": "Turquoise",
      "de": "Türkis",
      "it": "Turchese",
      "ru": "Бирюзовый",
      "hex": "#16bfa3",
      "zht": "綠松石",
      "vi": "Ngọc lam",
      "th": "เทอร์ควอยซ์",
      "tr": "Turkuaz"
    },
    {
      "id": "Magenta",
      "ja": "マゼンタ",
      "en": "Magenta",
      "zh": "品红",
      "ko": "마젠타",
      "es": "Magenta",
      "pt": "Magenta",
      "fr": "Magenta",
      "de": "Magenta",
      "it": "Magenta",
      "ru": "Маджента",
      "hex": "#d91f7a",
      "zht": "洋紅",
      "vi": "Hồng cánh sen",
      "th": "แมเจนตา",
      "tr": "Macenta"
    },
    {
      "id": "Ungu",
      "ja": "バイオレット",
      "en": "Violet",
      "zh": "紫罗兰",
      "ko": "바이올렛",
      "es": "Violeta",
      "pt": "Violeta",
      "fr": "Violet",
      "de": "Violett",
      "it": "Viola",
      "ru": "Фиолетовый",
      "hex": "#5a2fc8",
      "zht": "紫羅蘭",
      "vi": "Tím",
      "th": "ม่วง",
      "tr": "Mor"
    },
    {
      "id": "Putih",
      "ja": "ホワイト",
      "en": "White",
      "zh": "白色",
      "ko": "화이트",
      "es": "Blanco",
      "pt": "Branco",
      "fr": "Blanc",
      "de": "Weiß",
      "it": "Bianco",
      "ru": "Белый",
      "hex": "#f6f3ee",
      "zht": "白色",
      "vi": "Trắng",
      "th": "ขาว",
      "tr": "Beyaz"
    },
    {
      "id": "Kuning",
      "ja": "イエロー",
      "en": "Yellow",
      "zh": "黄色",
      "ko": "옐로",
      "es": "Amarillo",
      "pt": "Amarelo",
      "fr": "Jaune",
      "de": "Gelb",
      "it": "Giallo",
      "ru": "Жёлтый",
      "hex": "#ffda00",
      "zht": "黃色",
      "vi": "Vàng",
      "th": "เหลือง",
      "tr": "Sarı"
    },
    {
      "id": "Kobalt",
      "ja": "コバルト",
      "en": "Cobalt",
      "zh": "钴蓝",
      "ko": "코발트",
      "es": "Cobalto",
      "pt": "Cobalto",
      "fr": "Cobalt",
      "de": "Kobalt",
      "it": "Cobalto",
      "ru": "Кобальт",
      "hex": "#1d4ec6",
      "zht": "鈷藍",
      "vi": "Coban",
      "th": "โคบอลต์",
      "tr": "Kobalt"
    },
    {
      "id": "Hitam",
      "ja": "ブラック",
      "en": "Black",
      "zh": "黑色",
      "ko": "블랙",
      "es": "Negro",
      "pt": "Preto",
      "fr": "Noir",
      "de": "Schwarz",
      "it": "Nero",
      "ru": "Чёрный",
      "hex": "#2a2a30",
      "zht": "黑色",
      "vi": "Đen",
      "th": "ดำ",
      "tr": "Siyah"
    },
    {
      "id": "Merah",
      "ja": "レッド",
      "en": "Red",
      "zh": "红色",
      "ko": "레드",
      "es": "Rojo",
      "pt": "Vermelho",
      "fr": "Rouge",
      "de": "Rot",
      "it": "Rosso",
      "ru": "Красный",
      "hex": "#dc2a1e",
      "zht": "紅色",
      "vi": "Đỏ",
      "th": "แดง",
      "tr": "Kırmızı"
    }
  ];
  const JAR_ORDER = [5, 0, 8, 2, 3, 6, 1, 4, 7];
  const SHUFFLE_SLOTS = [5, 0, 8, 2, 3, 6, 1];
  const FIXED_WHITE_INDEX = 4;
  const FIXED_BLACK_INDEX = 7;

  const CONFIG = {
    // Branding
    appName: "Colormixing",
    // Mixing rules
    maxDistinctColors: 0,
    // 0 = unlimited distinct paints selected at once
    maxPartsPerColor: 3,
    // Max taps per paint (×1 .. ×3)
    subtractiveWeight: 0.82,
    // 0.82 Beer-Lambert absorbance + 0.18 linear RGB
    minBaseDeltaE: 22,
    // Minimum perceptual distance between shuffled base colors
    // Canvas & physics
    paperRGB: [1, 1, 1],
    // Canvas background color in [0..1] RGB (matches --paper in tokens.css)
    revealDelayMs: 1e3,
    // Delay after reaching 100% stirred before showing result card
    swatchBookLimit: 2e3,
    // Max saved colors in localStorage (colors in palettes are protected)
    pageSize: 60,
    autoMix: true,
    mixGlossToggle: true,
    editAfterDone: true,
    // Colormatching game settings (match.html)
    match: {
      rankingScriptUrl: "https://script.google.com/macros/s/AKfycbxCAwrZ6Ww8ES2zBP-Whv66xC2vi8n16RlkfdFASKtsFS6ORjkz-FAeNnpunkWC3k_YFA/exec", // Paste the Apps Script web app /exec URL here.
      appName: "Colormatching",
      maxDabs: 0,
      // 0 = unlimited paint drops in normal Match (Rescue mode keeps its own rescueLimit)
      undoLimit: 8,
      // Max undo snapshots
      perfectFxStyle: "E",
      autoMix: true,
      hint: true,
      mixGlossToggle: true,
      editAfterDone: true
    }
  };


  const EDIT_LABELS = {
    en: "Edit",
    ja: "手直し",
    zh: "修改",
    zht: "修改",
    ko: "수정",
    es: "Editar",
    pt: "Editar",
    fr: "Modifier",
    de: "Anpassen",
    it: "Modifica",
    ru: "Изменить",
    id: "Ubah",
    vi: "Sửa lại",
    th: "แก้ไข",
    tr: "Düzenle"
  };
  const GLOSS_LABELS = {
    en: { on: "✨ Gloss", off: "○ Flat", titleOn: "Turn off mixing gloss & shadow", titleOff: "Turn on mixing gloss & shadow" },
    ja: { on: "✨ ツヤ", off: "○ ツヤなし", titleOn: "混ぜ面のツヤ・影をオフ", titleOff: "混ぜ面のツヤ・影をオン" },
    zh: { on: "✨ 光泽", off: "○ 哑光", titleOn: "关闭调色区光泽与阴影", titleOff: "开启调色区光泽与阴影" },
    zht: { on: "✨ 光澤", off: "○ 霧面", titleOn: "關閉調色區光澤與陰影", titleOff: "開啟調色區光澤與陰影" },
    ko: { on: "✨ 광택", off: "○ 무광", titleOn: "혼색 영역 광택·그림자 끄기", titleOff: "혼색 영역 광택·그림자 켜기" },
    es: { on: "✨ Brillo", off: "○ Mate", titleOn: "Desactivar brillo y sombra", titleOff: "Activar brillo y sombra" },
    pt: { on: "✨ Brilho", off: "○ Fosco", titleOn: "Desativar brilho e sombra", titleOff: "Ativar brilho e sombra" },
    fr: { on: "✨ Brillant", off: "○ Mat", titleOn: "Désactiver reflet et ombre", titleOff: "Activer reflet et ombre" },
    de: { on: "✨ Glanz", off: "○ Matt", titleOn: "Glanz & Schatten aus", titleOff: "Glanz & Schatten an" },
    it: { on: "✨ Lucido", off: "○ Opaco", titleOn: "Disattiva lucido e ombra", titleOff: "Attiva lucido e ombra" },
    ru: { on: "✨ Блеск", off: "○ Матовый", titleOn: "Выключить блеск и тень", titleOff: "Включить блеск и тень" },
    id: { on: "✨ Kilap", off: "○ Matte", titleOn: "Matikan kilap & bayangan", titleOff: "Nyalakan kilap & bayangan" },
    vi: { on: "✨ Bóng", off: "○ Tắt bóng", titleOn: "Tắt bóng phần trộn màu", titleOff: "Bật bóng phần trộn màu" },
    th: { on: "✨ เงา", off: "○ ด้าน", titleOn: "ปิดเงาและแสงสะท้อน", titleOff: "เปิดเงาและแสงสะท้อน" },
    tr: { on: "✨ Parlak", off: "○ Mat", titleOn: "Parlaklık ve gölgeyi kapat", titleOff: "Parlaklık ve gölgeyi aç" }
  };
  const AUTO_MIX_LABELS = {
    en: "Auto mix",
    ja: "自動で混ぜる",
    zh: "自动混合",
    zht: "自動混合",
    ko: "자동 섞기",
    es: "Mezcla auto",
    pt: "Mistura auto",
    fr: "Mélange auto",
    de: "Auto-Mix",
    it: "Mescola auto",
    ru: "Авто-микс",
    id: "Aduk otomatis",
    vi: "Trộn tự động",
    th: "ผสมอัตโนมัติ",
    tr: "Oto karıştır"
  };

  Object.assign(CM, {
    BASE_PAINTS,
    JAR_ORDER,
    SHUFFLE_SLOTS,
    FIXED_WHITE_INDEX,
    FIXED_BLACK_INDEX,
    CONFIG,
    EDIT_LABELS,
    GLOSS_LABELS,
    AUTO_MIX_LABELS
  });
})(window.CM = window.CM || {});
