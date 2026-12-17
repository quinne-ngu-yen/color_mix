(function (CM) {
  "use strict";

  const HINT_LABELS = {
    en: {
      btn: "Hint",
      start: "Start with {p} (→ {pct}%)",
      add: "Add {p} (+{d}% → {pct}%)",
      addCloser: "Add {p} to get closer",
      halfAdd: "Toss half, then add {p} (→ {pct}%)",
      perfect: "Already 100%! Press Done to score",
      close: "Very close! Try scoring or adjusting amounts",
      done: "No drops left — mix and score"
    },
    ja: {
      btn: "ヒント",
      start: "まずは「{p}」から（→ {pct}%）",
      add: "「{p}」を足す（+{d}% → {pct}%）",
      addCloser: "「{p}」を足すと近づくよ",
      halfAdd: "半分すてて「{p}」を足す（→ {pct}%）",
      perfect: "もう100%！「完成！」を押そう",
      close: "かなり近いよ！採点するか量を調整しよう",
      done: "残り0滴！混ぜて採点しよう"
    },
    zh: {
      btn: "提示",
      start: "先加 {p}（→ {pct}%）",
      add: "加 {p}（+{d}% → {pct}%）",
      addCloser: "加 {p} 会更接近",
      halfAdd: "倒掉一半再加 {p}（→ {pct}%）",
      perfect: "已经100%了！点击完成评分",
      close: "非常接近了！可以评分或微调比例",
      done: "滴数已用完，请搅拌并评分"
    },
    zht: {
      btn: "提示",
      start: "先加 {p}（→ {pct}%）",
      add: "加 {p}（+{d}% → {pct}%）",
      addCloser: "加 {p} 會更接近",
      halfAdd: "倒掉一半再加 {p}（→ {pct}%）",
      perfect: "已經100%了！點擊完成評分",
      close: "非常接近了！可以評分或微調比例",
      done: "滴數已用完，請攪拌並評分"
    },
    ko: {
      btn: "힌트",
      start: "{p}부터 시작해 보세요 (→ {pct}%)",
      add: "{p} 추가 (+{d}% → {pct}%)",
      addCloser: "{p}을(를) 추가하면 더 가까워져요",
      halfAdd: "절반 버린 뒤 {p} 추가 (→ {pct}%)",
      perfect: "이미 100%! 완성을 눌러 채점하세요",
      close: "아주 가까워요! 채점하거나 비율을 조절해 보세요",
      done: "남은 방울이 없어요 — 섞고 채점하세요"
    },
    es: {
      btn: "Pista",
      start: "Empieza con {p} (→ {pct}%)",
      add: "Añade {p} (+{d}% → {pct}%)",
      addCloser: "Añade {p} para acercarte más",
      halfAdd: "Tira mitad y añade {p} (→ {pct}%)",
      perfect: "¡Ya es 100%! Pulsa ¡Listo!",
      close: "¡Muy cerca! Prueba a puntuar o ajustar",
      done: "Sin gotas — mezcla y puntúa"
    },
    pt: {
      btn: "Dica",
      start: "Comece com {p} (→ {pct}%)",
      add: "Adicione {p} (+{d}% → {pct}%)",
      addCloser: "Adicione {p} para chegar mais perto",
      halfAdd: "Jogue metade e adicione {p} (→ {pct}%)",
      perfect: "Já está em 100%! Toque em Pronto",
      close: "Muito perto! Tente pontuar ou ajustar",
      done: "Sem gotas — misture e pontue"
    },
    fr: {
      btn: "Indice",
      start: "Commencez par {p} (→ {pct}%)",
      add: "Ajoutez {p} (+{d}% → {pct}%)",
      addCloser: "Ajoutez {p} pour vous rapprocher",
      halfAdd: "Jetez la moitié puis ajoutez {p} (→ {pct}%)",
      perfect: "Déjà à 100% ! Appuyez sur Terminé",
      close: "Très proche ! Essayez de noter ou d’ajuster",
      done: "Plus de gouttes — mélangez et notez"
    },
    de: {
      btn: "Tipp",
      start: "Starte mit {p} (→ {pct}%)",
      add: "{p} hinzufügen (+{d}% → {pct}%)",
      addCloser: "{p} hinzufügen, um näher zu kommen",
      halfAdd: "Hälfte weg, dann {p} dazu (→ {pct}%)",
      perfect: "Schon 100%! Drücke Fertig",
      close: "Sehr nah dran! Jetzt bewerten oder anpassen",
      done: "Keine Tropfen übrig — mischen und bewerten"
    },
    it: {
      btn: "Aiuto",
      start: "Inizia con {p} (→ {pct}%)",
      add: "Aggiungi {p} (+{d}% → {pct}%)",
      addCloser: "Aggiungi {p} per avvicinarti",
      halfAdd: "Butta metà e aggiungi {p} (→ {pct}%)",
      perfect: "Già al 100%! Premi Fatto",
      close: "Molto vicino! Prova a valutare o regolare",
      done: "Gocce finite — mescola e valuta"
    },
    ru: {
      btn: "Подсказка",
      start: "Начните с {p} (→ {pct}%)",
      add: "Добавьте {p} (+{d}% → {pct}%)",
      addCloser: "Добавьте {p}, чтобы стать ближе",
      halfAdd: "Уберите половину и добавьте {p} (→ {pct}%)",
      perfect: "Уже 100%! Нажмите Готово",
      close: "Очень близко! Попробуйте оценить или скорректировать",
      done: "Капель не осталось — перемешайте и оцените"
    },
    id: {
      btn: "Petunjuk",
      start: "Mulai dengan {p} (→ {pct}%)",
      add: "Tambah {p} (+{d}% → {pct}%)",
      addCloser: "Tambah {p} agar lebih dekat",
      halfAdd: "Buang separuh lalu tambah {p} (→ {pct}%)",
      perfect: "Sudah 100%! Tekan Selesai",
      close: "Sudah sangat dekat! Coba nilai atau ubah takaran",
      done: "Tetes habis — aduk lalu nilai"
    },
    vi: {
      btn: "Gợi ý",
      start: "Bắt đầu với {p} (→ {pct}%)",
      add: "Thêm {p} (+{d}% → {pct}%)",
      addCloser: "Thêm {p} để gần màu đích hơn",
      halfAdd: "Bỏ một nửa rồi thêm {p} (→ {pct}%)",
      perfect: "Đã đạt 100%! Bấm Xong để chấm điểm",
      close: "Đã rất gần rồi! Thử chấm điểm hoặc chỉnh lại tỉ lệ",
      done: "Đã hết giọt — hãy trộn và chấm điểm"
    },
    th: {
      btn: "คำใบ้",
      start: "เริ่มด้วย {p} (→ {pct}%)",
      add: "เพิ่ม {p} (+{d}% → {pct}%)",
      addCloser: "เพิ่ม {p} เพื่อให้ใกล้เคียงขึ้น",
      halfAdd: "ทิ้งครึ่งหนึ่งแล้วเพิ่ม {p} (→ {pct}%)",
      perfect: "ได้ 100% แล้ว! กดเสร็จแล้วเพื่อตรวจคะแนน",
      close: "ใกล้เคียงมากแล้ว! ลองตรวจคะแนนหรือปรับสัดส่วน",
      done: "หมดหยดสีแล้ว — ผสมแล้วตรวจคะแนนเลย"
    },
    tr: {
      btn: "İpucu",
      start: "{p} ile başla (→ %{pct})",
      add: "{p} ekle (+%{d} → %{pct})",
      addCloser: "Yaklaşmak için {p} ekle",
      halfAdd: "Yarısını at, sonra {p} ekle (→ %{pct})",
      perfect: "Zaten %100! Tamam’a bas",
      close: "Çok yaklaştın! Puanla veya oranları ayarla",
      done: "Damla kalmadı — karıştır ve puanla"
    }
  };

  const MATCH_STRINGS = {
    "en": {
      "make": "MAKE THIS COLOR",
      "best": "Best",
      "undo": "↩ Undo",
      "clear": "🗑 Clear",
      "half": "½ Toss half",
      "done": "✅ Done!",
      "again": "🔁 Retry",
      "next": "▶ Next",
      "match": "MATCH",
      "added": "🎯 Saved to your Swatch Book",
      "needPaint": "Add some paint first",
      "max10": "Up to 10 paints",
      "q": "Target",
      "made": "Yours",
      "avg": "Your average"
    },
    "ja": {
      "make": "この色を作ろう",
      "best": "ベスト",
      "undo": "↩ 1つ戻す",
      "clear": "🗑 全部消す",
      "half": "½ 半分すてる",
      "done": "✅ 完成！",
      "again": "🔁 もう一度",
      "next": "▶ 次のお題",
      "match": "一致度",
      "added": "🎯 色見本帳に追加したよ",
      "needPaint": "まずは絵の具を置いてね",
      "max10": "絵の具は10個までだよ",
      "q": "お題",
      "made": "できた色",
      "avg": "あなたの平均"
    },
    "zh": {
      "make": "调出这个颜色",
      "best": "最佳",
      "undo": "↩ 撤销",
      "clear": "🗑 全部清除",
      "half": "½ 倒掉一半",
      "done": "✅ 完成！",
      "again": "🔁 再来一次",
      "next": "▶ 下一题",
      "match": "吻合度",
      "added": "🎯 已加入色卡本",
      "needPaint": "请先放颜料",
      "max10": "颜料最多10份",
      "q": "题目",
      "made": "你的颜色",
      "avg": "你的平均"
    },
    "zht": {
      "make": "調出這個顏色",
      "best": "最佳",
      "undo": "↩ 復原",
      "clear": "🗑 全部清除",
      "half": "½ 倒掉一半",
      "done": "✅ 完成！",
      "again": "🔁 再來一次",
      "next": "▶ 下一題",
      "match": "吻合度",
      "added": "🎯 已加入色卡本",
      "needPaint": "請先放顏料",
      "max10": "顏料最多10份",
      "q": "題目",
      "made": "你的顏色",
      "avg": "你的平均"
    },
    "ko": {
      "make": "이 색을 만들어 보세요",
      "best": "최고",
      "undo": "↩ 되돌리기",
      "clear": "🗑 모두 지우기",
      "half": "½ 절반 버리기",
      "done": "✅ 완성!",
      "again": "🔁 다시 하기",
      "next": "▶ 다음 문제",
      "match": "일치도",
      "added": "🎯 컬러 북에 추가했어요",
      "needPaint": "먼저 물감을 놓아 주세요",
      "max10": "물감은 10개까지예요",
      "q": "문제",
      "made": "만든 색",
      "avg": "내 평균"
    },
    "es": {
      "make": "CREA ESTE COLOR",
      "best": "Mejor",
      "undo": "↩ Deshacer",
      "clear": "🗑 Borrar todo",
      "half": "½ Tirar mitad",
      "done": "✅ ¡Listo!",
      "again": "🔁 Otra vez",
      "next": "▶ Siguiente",
      "match": "COINCIDENCIA",
      "added": "🎯 Guardado en tu Muestrario",
      "needPaint": "Primero añade pintura",
      "max10": "Hasta 10 pinturas",
      "q": "Objetivo",
      "made": "Tu color",
      "avg": "Tu media"
    },
    "pt": {
      "make": "CRIE ESTA COR",
      "best": "Melhor",
      "undo": "↩ Desfazer",
      "clear": "🗑 Limpar tudo",
      "half": "½ Jogar metade",
      "done": "✅ Pronto!",
      "again": "🔁 De novo",
      "next": "▶ Próxima",
      "match": "CORRESPONDÊNCIA",
      "added": "🎯 Salvo no Catálogo de cores",
      "needPaint": "Coloque tinta primeiro",
      "max10": "Até 10 tintas",
      "q": "Alvo",
      "made": "Sua cor",
      "avg": "Sua média"
    },
    "fr": {
      "make": "CRÉEZ CETTE COULEUR",
      "best": "Record",
      "undo": "↩ Annuler",
      "clear": "🗑 Tout effacer",
      "half": "½ Jeter la moitié",
      "done": "✅ Terminé !",
      "again": "🔁 Recommencer",
      "next": "▶ Suivante",
      "match": "CORRESPONDANCE",
      "added": "🎯 Ajoutée à votre Nuancier",
      "needPaint": "Ajoutez d’abord de la peinture",
      "max10": "10 peintures maximum",
      "q": "Cible",
      "made": "Votre couleur",
      "avg": "Votre moyenne"
    },
    "de": {
      "make": "MISCH DIESE FARBE",
      "best": "Bestwert",
      "undo": "↩ Rückgängig",
      "clear": "🗑 Alles löschen",
      "half": "½ Hälfte weg",
      "done": "✅ Fertig!",
      "again": "🔁 Nochmal",
      "next": "▶ Weiter",
      "match": "ÜBEREINSTIMMUNG",
      "added": "🎯 In deinem Farbfächer gespeichert",
      "needPaint": "Gib zuerst Farbe dazu",
      "max10": "Bis zu 10 Farbkleckse",
      "q": "Ziel",
      "made": "Deine Farbe",
      "avg": "Dein Schnitt"
    },
    "it": {
      "make": "CREA QUESTO COLORE",
      "best": "Record",
      "undo": "↩ Annulla",
      "clear": "🗑 Cancella tutto",
      "half": "½ Butta metà",
      "done": "✅ Fatto!",
      "again": "🔁 Riprova",
      "next": "▶ Prossimo",
      "match": "SOMIGLIANZA",
      "added": "🎯 Salvato nella Mazzetta colori",
      "needPaint": "Prima aggiungi del colore",
      "max10": "Massimo 10 colori",
      "q": "Obiettivo",
      "made": "Il tuo colore",
      "avg": "La tua media"
    },
    "ru": {
      "make": "СОЗДАЙТЕ ЭТОТ ЦВЕТ",
      "best": "Рекорд",
      "undo": "↩ Отменить",
      "clear": "🗑 Очистить",
      "half": "½ Убрать половину",
      "done": "✅ Готово!",
      "again": "🔁 Ещё раз",
      "next": "▶ Дальше",
      "match": "СОВПАДЕНИЕ",
      "added": "🎯 Сохранено в «Палитре цветов»",
      "needPaint": "Сначала добавьте краску",
      "max10": "Не больше 10 красок",
      "q": "Цель",
      "made": "Ваш цвет",
      "avg": "Ваш средний"
    },
    "id": {
      "make": "BUAT WARNA INI",
      "best": "Terbaik",
      "undo": "↩ Urungkan",
      "clear": "🗑 Hapus semua",
      "half": "½ Buang separuh",
      "done": "✅ Selesai!",
      "again": "🔁 Ulangi",
      "next": "▶ Berikutnya",
      "match": "KECOCOKAN",
      "added": "🎯 Disimpan di Katalog Warna",
      "needPaint": "Taruh cat dulu",
      "max10": "Maksimal 10 cat",
      "q": "Target",
      "made": "Warnamu",
      "avg": "Rata-ratamu"
    },
    "vi": {
      "make": "HÃY PHA MÀU NÀY",
      "best": "Cao nhất",
      "undo": "↩ Hoàn tác",
      "clear": "🗑 Xóa hết",
      "half": "½ Bỏ một nửa",
      "done": "✅ Xong!",
      "again": "🔁 Làm lại",
      "next": "▶ Tiếp theo",
      "match": "ĐỘ KHỚP",
      "added": "🎯 Đã lưu vào Bảng màu",
      "needPaint": "Hãy đặt màu vẽ trước",
      "max10": "Tối đa 10 phần màu",
      "q": "Đề bài",
      "made": "Màu của bạn",
      "avg": "Trung bình của bạn"
    },
    "th": {
      "make": "ผสมสีนี้ให้ได้",
      "best": "ดีที่สุด",
      "undo": "↩ ย้อนกลับ",
      "clear": "🗑 ล้างทั้งหมด",
      "half": "½ ทิ้งครึ่งหนึ่ง",
      "done": "✅ เสร็จแล้ว!",
      "again": "🔁 เล่นอีกครั้ง",
      "next": "▶ ข้อต่อไป",
      "match": "ความใกล้เคียง",
      "added": "🎯 บันทึกลงสมุดสีแล้ว",
      "needPaint": "วางสีก่อนนะ",
      "max10": "วางสีได้สูงสุด 10 ครั้ง",
      "q": "โจทย์",
      "made": "สีของคุณ",
      "avg": "ค่าเฉลี่ยของคุณ"
    },
    "tr": {
      "make": "BU RENGİ YAP",
      "best": "En iyi",
      "undo": "↩ Geri al",
      "clear": "🗑 Hepsini sil",
      "half": "½ Yarısını at",
      "done": "✅ Tamam!",
      "again": "🔁 Tekrar",
      "next": "▶ Sonraki",
      "match": "BENZERLİK",
      "added": "🎯 Renk Kataloğu’na kaydedildi",
      "needPaint": "Önce boya koy",
      "max10": "En fazla 10 boya",
      "q": "Hedef",
      "made": "Senin rengin",
      "avg": "Ortalaman"
    }
  };
  const CUSTOM_HEX_STRINGS = {
    "ja": {
      "btn": "お題を決める",
      "title": "🎨 お題を自分で決める",
      "ph": "例 E8456B",
      "hint": "HEXコードを入れてね（6けた）",
      "bad": "HEXコードは 0-9 と A-F の6けただよ",
      "reach": "この色に合わせて、下の絵の具9色を選び直すよ",
      "perfect": "この9色で 100% まで作れるよ",
      "cancel": "キャンセル",
      "go": "この色で遊ぶ",
      "max": "あざやかすぎてぴったりは作れない色。この9色で最高 約{p}%",
      "tag": "じぶんのお題"
    },
    "en": {
      "btn": "Pick a color",
      "title": "🎨 Choose your own color",
      "ph": "e.g. E8456B",
      "hint": "Enter a HEX code (6 digits)",
      "bad": "A HEX code is 6 digits of 0-9 and A-F",
      "reach": "The 9 paints below change to fit this color",
      "perfect": "You can reach 100% with these 9",
      "cancel": "Cancel",
      "go": "Play this color",
      "max": "Too vivid to match exactly. Best with these 9: about {p}%",
      "tag": "Your color"
    },
    "zh": {
      "btn": "自选题目",
      "title": "🎨 自己决定题目",
      "ph": "例 E8456B",
      "hint": "请输入HEX色码（6位）",
      "bad": "HEX色码是由0-9和A-F组成的6位",
      "reach": "下方的9种颜料会配合这个颜色重新挑选",
      "perfect": "用这9种颜料可以做到100%",
      "cancel": "取消",
      "go": "用这个颜色玩",
      "max": "颜色太鲜艳，无法完全调出。用这9色最高约{p}%",
      "tag": "自选题目"
    },
    "zht": {
      "btn": "自選題目",
      "title": "🎨 自己決定題目",
      "ph": "例 E8456B",
      "hint": "請輸入HEX色碼（6位）",
      "bad": "HEX色碼是由0-9和A-F組成的6位",
      "reach": "下方的9種顏料會配合這個顏色重新挑選",
      "perfect": "用這9種顏料可以做到100%",
      "cancel": "取消",
      "go": "用這個顏色玩",
      "max": "顏色太鮮豔，無法完全調出。用這9色最高約{p}%",
      "tag": "自選題目"
    },
    "ko": {
      "btn": "문제 정하기",
      "title": "🎨 직접 문제 정하기",
      "ph": "예: E8456B",
      "hint": "HEX 코드를 입력하세요 (6자리)",
      "bad": "HEX 코드는 0-9, A-F로 된 6자리예요",
      "reach": "이 색에 맞춰 아래 물감 9색을 다시 골라요",
      "perfect": "이 9색으로 100%까지 만들 수 있어요",
      "cancel": "취소",
      "go": "이 색으로 하기",
      "max": "너무 선명해서 똑같이는 못 만들어요. 이 9색으로 최대 약 {p}%",
      "tag": "내 문제"
    },
    "es": {
      "btn": "Elegir color",
      "title": "🎨 Elige tu propio color",
      "ph": "ej. E8456B",
      "hint": "Escribe un código HEX (6 dígitos)",
      "bad": "Un código HEX tiene 6 dígitos de 0-9 y A-F",
      "reach": "Las 9 pinturas cambian para este color",
      "perfect": "Con estas 9 puedes llegar al 100%",
      "cancel": "Cancelar",
      "go": "Jugar este color",
      "max": "Demasiado vivo para igualarlo. Con estas 9: aprox. {p}%",
      "tag": "Tu color"
    },
    "pt": {
      "btn": "Escolher cor",
      "title": "🎨 Escolha sua própria cor",
      "ph": "ex. E8456B",
      "hint": "Digite um código HEX (6 dígitos)",
      "bad": "Um código HEX tem 6 dígitos de 0-9 e A-F",
      "reach": "As 9 tintas mudam para combinar com esta cor",
      "perfect": "Com estas 9 você chega a 100%",
      "cancel": "Cancelar",
      "go": "Jogar esta cor",
      "max": "Viva demais para igualar. Com estas 9: cerca de {p}%",
      "tag": "Sua cor"
    },
    "fr": {
      "btn": "Choisir",
      "title": "🎨 Choisis ta couleur",
      "ph": "ex. E8456B",
      "hint": "Saisis un code HEX (6 caractères)",
      "bad": "Un code HEX a 6 caractères de 0-9 et A-F",
      "reach": "Les 9 peintures s’adaptent à cette couleur",
      "perfect": "Avec ces 9, tu peux atteindre 100%",
      "cancel": "Annuler",
      "go": "Jouer cette couleur",
      "max": "Trop vive pour être égalée. Avec ces 9 : environ {p}%",
      "tag": "Ta couleur"
    },
    "de": {
      "btn": "Farbe wählen",
      "title": "🎨 Eigene Farbe wählen",
      "ph": "z. B. E8456B",
      "hint": "HEX-Code eingeben (6 Stellen)",
      "bad": "Ein HEX-Code hat 6 Stellen aus 0-9 und A-F",
      "reach": "Die 9 Farben unten passen sich dieser Farbe an",
      "perfect": "Mit diesen 9 erreichst du 100%",
      "cancel": "Abbrechen",
      "go": "Diese Farbe spielen",
      "max": "Zu leuchtend für 100%. Mit diesen 9: etwa {p}%",
      "tag": "Deine Farbe"
    },
    "it": {
      "btn": "Scegli colore",
      "title": "🎨 Scegli il tuo colore",
      "ph": "es. E8456B",
      "hint": "Inserisci un codice HEX (6 cifre)",
      "bad": "Un codice HEX ha 6 cifre tra 0-9 e A-F",
      "reach": "I 9 colori sotto cambiano per questo colore",
      "perfect": "Con questi 9 arrivi al 100%",
      "cancel": "Annulla",
      "go": "Gioca questo colore",
      "max": "Troppo vivace per il 100%. Con questi 9: circa {p}%",
      "tag": "Il tuo colore"
    },
    "ru": {
      "btn": "Свой цвет",
      "title": "🎨 Выбери свой цвет",
      "ph": "напр. E8456B",
      "hint": "Введите HEX-код (6 символов)",
      "bad": "HEX-код — это 6 символов 0-9 и A-F",
      "reach": "9 красок ниже подбираются под этот цвет",
      "perfect": "Этими 9 красками можно сделать 100%",
      "cancel": "Отмена",
      "go": "Играть этим цветом",
      "max": "Слишком яркий для 100%. Этими 9: около {p}%",
      "tag": "Свой цвет"
    },
    "id": {
      "btn": "Pilih warna",
      "title": "🎨 Pilih warnamu sendiri",
      "ph": "mis. E8456B",
      "hint": "Masukkan kode HEX (6 digit)",
      "bad": "Kode HEX terdiri dari 6 digit 0-9 dan A-F",
      "reach": "9 cat di bawah diganti sesuai warna ini",
      "perfect": "Dengan 9 cat ini bisa mencapai 100%",
      "cancel": "Batal",
      "go": "Main warna ini",
      "max": "Terlalu cerah untuk sama persis. Dengan 9 ini: sekitar {p}%",
      "tag": "Warnamu"
    },
    "vi": {
      "btn": "Chọn màu",
      "title": "🎨 Tự chọn màu đề bài",
      "ph": "vd. E8456B",
      "hint": "Nhập mã HEX (6 ký tự)",
      "bad": "Mã HEX gồm 6 ký tự 0-9 và A-F",
      "reach": "9 màu bên dưới sẽ đổi theo màu này",
      "perfect": "Với 9 màu này có thể đạt 100%",
      "cancel": "Hủy",
      "go": "Chơi màu này",
      "max": "Quá rực để pha y hệt. Với 9 màu này: khoảng {p}%",
      "tag": "Màu của bạn"
    },
    "th": {
      "btn": "เลือกสีเอง",
      "title": "🎨 เลือกโจทย์สีเอง",
      "ph": "เช่น E8456B",
      "hint": "ใส่รหัส HEX (6 หลัก)",
      "bad": "รหัส HEX คือ 6 หลักจาก 0-9 และ A-F",
      "reach": "สี 9 สีด้านล่างจะเปลี่ยนให้เข้ากับสีนี้",
      "perfect": "ใช้ 9 สีนี้ทำได้ถึง 100%",
      "cancel": "ยกเลิก",
      "go": "เล่นสีนี้",
      "max": "สีสดเกินกว่าจะทำให้ตรงเป๊ะ ใช้ 9 สีนี้ได้ประมาณ {p}%",
      "tag": "สีของคุณ"
    },
    "tr": {
      "btn": "Renk seç",
      "title": "🎨 Kendi rengini seç",
      "ph": "örn. E8456B",
      "hint": "Bir HEX kodu gir (6 hane)",
      "bad": "HEX kodu 0-9 ve A-F’den 6 hanedir",
      "reach": "Alttaki 9 boya bu renge göre değişir",
      "perfect": "Bu 9 boyayla %100 yapılabilir",
      "cancel": "İptal",
      "go": "Bu renkle oyna",
      "max": "Tam eşleşme için fazla canlı. Bu 9 ile yaklaşık %{p}",
      "tag": "Senin rengin"
    }
  };
  const MATCH_ABOUT = {
    "en": {
      "menu": "About this site",
      "title": "About Colormatching",
      "whatH": "What is this?",
      "what": "Mix paints to make the same color as the target. You're scored by how close your color is — your match %.",
      "howH": "How to play",
      "how": [
        "Tap the paints below to put them on the slab (up to 10 times)",
        "Drag with your finger to mix with the palette knife",
        "Added too much? “Toss half” cuts the amount in half",
        "When it's well mixed, press “Done!” to see your match %",
        "“Retry” tries the same color again; “Next” moves on"
      ],
      "more": [
        [
          "Seasons",
          "Use the season button at the top to pick Spring, Summer, Autumn or Winter. Targets and paints then come only from that season's (personal color) palette."
        ]
      ],
      "saveH": "Saving",
      "save": "Your Swatch Book, palettes and match records are saved in this device's browser. They aren't shared with other devices."
    },
    "ja": {
      "menu": "このサイトについて",
      "title": "Colormatchingについて",
      "whatH": "どんなゲーム？",
      "what": "お題の色と同じ色を、絵の具を混ぜて作るゲームです。できた色がお題にどれだけ近いかを、一致度（%）で採点します。",
      "howH": "遊び方",
      "how": [
        "下の絵の具をタップして、台にのせます（10回まで）",
        "指でドラッグして、パレットナイフで混ぜます",
        "入れすぎたときは「半分すてる」で量を半分にできます",
        "よく混ざったら「完成！」を押すと、一致度が出ます",
        "「もう一度」で同じお題をやり直し、「次のお題」で次へ進みます"
      ],
      "more": [
        [
          "シーズン",
          "上の「すべて」のボタンから春・夏・秋・冬を選ぶと、そのシーズン（パーソナルカラー）の色だけのお題と絵の具で遊べます。"
        ]
      ],
      "saveH": "保存について",
      "save": "色見本帳・パレット・一致度の記録は、この端末のブラウザの中に保存されます。ほかの端末とは共有されません。"
    },
    "zh": {
      "menu": "关于本站",
      "title": "关于 Colormatching",
      "whatH": "这是什么游戏？",
      "what": "用颜料调出和题目相同的颜色。根据调出的颜色与题目的接近程度，以吻合度（%）评分。",
      "howH": "玩法",
      "how": [
        "点击下方的颜料，放到调色台上（最多10次）",
        "用手指拖动，用调色刀搅拌",
        "放太多时，可以用“倒掉一半”把量减半",
        "充分混合后按“完成！”，就会显示吻合度",
        "按“再来一次”重做同一题，按“下一题”进入下一题"
      ],
      "more": [
        [
          "季节",
          "用上方的季节按钮选择春、夏、秋、冬，就只会用该季节（个人色彩）的颜色出题和提供颜料。"
        ]
      ],
      "saveH": "关于保存",
      "save": "色卡本、调色板和吻合度记录保存在本设备的浏览器中，不会与其他设备共享。"
    },
    "zht": {
      "menu": "關於本站",
      "title": "關於 Colormatching",
      "whatH": "這是什麼遊戲？",
      "what": "用顏料調出和題目相同的顏色。依調出的顏色與題目的接近程度，以吻合度（%）評分。",
      "howH": "玩法",
      "how": [
        "點擊下方的顏料，放到調色台上（最多10次）",
        "用手指拖曳，用調色刀攪拌",
        "放太多時，可以用「倒掉一半」把量減半",
        "充分混合後按「完成！」，就會顯示吻合度",
        "按「再來一次」重做同一題，按「下一題」進入下一題"
      ],
      "more": [
        [
          "季節",
          "用上方的季節按鈕選擇春、夏、秋、冬，就只會用該季節（個人色彩）的顏色出題和提供顏料。"
        ]
      ],
      "saveH": "關於儲存",
      "save": "色卡本、調色盤和吻合度紀錄會保存在這台裝置的瀏覽器中，不會與其他裝置共享。"
    },
    "ko": {
      "menu": "이 사이트에 대해",
      "title": "Colormatching 소개",
      "whatH": "어떤 게임인가요?",
      "what": "물감을 섞어 문제와 같은 색을 만드는 게임이에요. 만든 색이 문제 색에 얼마나 가까운지 일치도(%)로 채점해요.",
      "howH": "노는 법",
      "how": [
        "아래 물감을 탭해서 판 위에 올려요 (최대 10번)",
        "손가락으로 드래그해서 팔레트 나이프로 섞어요",
        "너무 많이 넣었으면 「절반 버리기」로 양을 반으로 줄일 수 있어요",
        "잘 섞였으면 「완성!」을 눌러 일치도를 확인해요",
        "「다시 하기」로 같은 문제를 다시 하고, 「다음 문제」로 넘어가요"
      ],
      "more": [
        [
          "시즌",
          "위쪽 시즌 버튼에서 봄·여름·가을·겨울을 고르면, 그 시즌(퍼스널 컬러)의 색으로만 된 문제와 물감으로 놀 수 있어요."
        ]
      ],
      "saveH": "저장",
      "save": "컬러 북·팔레트·일치도 기록은 이 기기의 브라우저 안에 저장돼요. 다른 기기와는 공유되지 않아요."
    },
    "es": {
      "menu": "Acerca de este sitio",
      "title": "Acerca de Colormatching",
      "whatH": "¿Qué es?",
      "what": "Mezcla pinturas para conseguir el mismo color que el objetivo. Se puntúa según lo cerca que esté tu color: el % de coincidencia.",
      "howH": "Cómo jugar",
      "how": [
        "Toca las pinturas de abajo para ponerlas en la losa (hasta 10 veces)",
        "Arrastra con el dedo para mezclar con la espátula",
        "¿Te pasaste? «Tirar mitad» reduce la cantidad a la mitad",
        "Cuando esté bien mezclado, pulsa «¡Listo!» para ver tu % de coincidencia",
        "«Otra vez» repite el mismo color; «Siguiente» pasa al próximo"
      ],
      "more": [
        [
          "Estaciones",
          "Con el botón de estación de arriba elige primavera, verano, otoño o invierno: los colores objetivo y las pinturas serán solo de esa estación (colorimetría personal)."
        ]
      ],
      "saveH": "Guardado",
      "save": "Tu Muestrario, tus paletas y tus registros de coincidencia se guardan en el navegador de este dispositivo. No se comparten con otros dispositivos."
    },
    "pt": {
      "menu": "Sobre este site",
      "title": "Sobre o Colormatching",
      "whatH": "O que é?",
      "what": "Misture tintas para criar a mesma cor do desafio. Sua pontuação depende de quão perto sua cor chega: a % de semelhança.",
      "howH": "Como jogar",
      "how": [
        "Toque nas tintas abaixo para colocá-las na placa (até 10 vezes)",
        "Arraste com o dedo para misturar com a espátula",
        "Colocou demais? “Jogar metade” reduz a quantidade pela metade",
        "Quando estiver bem misturado, toque em “Pronto!” para ver sua %",
        "“De novo” repete a mesma cor; “Próxima” vai para a seguinte"
      ],
      "more": [
        [
          "Estações",
          "No botão de estação lá em cima, escolha primavera, verão, outono ou inverno: as cores-alvo e as tintas serão só daquela estação (coloração pessoal)."
        ]
      ],
      "saveH": "Salvamento",
      "save": "Seu Catálogo de cores, suas paletas e seus registros de semelhança ficam salvos no navegador deste aparelho. Eles não são compartilhados com outros aparelhos."
    },
    "fr": {
      "menu": "À propos de ce site",
      "title": "À propos de Colormatching",
      "whatH": "Qu’est-ce que c’est ?",
      "what": "Mélangez des peintures pour obtenir la même couleur que la cible. Votre score dépend de la proximité de votre couleur : le % de ressemblance.",
      "howH": "Comment jouer",
      "how": [
        "Touchez les peintures en bas pour les poser sur la plaque (jusqu’à 10 fois)",
        "Faites glisser le doigt pour mélanger avec le couteau à palette",
        "Trop de peinture ? « Jeter la moitié » divise la quantité par deux",
        "Quand c’est bien mélangé, appuyez sur « Terminé ! » pour voir votre %",
        "« Recommencer » rejoue la même couleur ; « Suivante » passe à la suivante"
      ],
      "more": [
        [
          "Saisons",
          "Avec le bouton des saisons en haut, choisissez printemps, été, automne ou hiver : les couleurs cibles et les peintures seront uniquement celles de cette saison (colorimétrie)."
        ]
      ],
      "saveH": "Sauvegarde",
      "save": "Votre Nuancier, vos palettes et vos résultats sont enregistrés dans le navigateur de cet appareil. Ils ne sont pas partagés avec vos autres appareils."
    },
    "de": {
      "menu": "Über diese Seite",
      "title": "Über Colormatching",
      "whatH": "Was ist das?",
      "what": "Mische Farben, um genau die Zielfarbe zu treffen. Bewertet wird, wie nah deine Farbe dran ist – in % Übereinstimmung.",
      "howH": "So geht’s",
      "how": [
        "Tippe unten auf die Farben, um sie auf die Platte zu setzen (bis zu 10-mal)",
        "Ziehe mit dem Finger, um mit dem Palettenmesser zu mischen",
        "Zu viel genommen? „Hälfte weg“ halbiert die Menge",
        "Ist alles gut gemischt, tippe auf „Fertig!“ und sieh deine %",
        "„Nochmal“ wiederholt dieselbe Farbe, „Weiter“ geht zur nächsten"
      ],
      "more": [
        [
          "Jahreszeiten",
          "Wähle oben über den Jahreszeiten-Knopf Frühling, Sommer, Herbst oder Winter: Dann kommen Zielfarben und Farben nur aus dieser Jahreszeit (Farbtyp)."
        ]
      ],
      "saveH": "Speichern",
      "save": "Dein Farbfächer, deine Paletten und deine Ergebnisse werden im Browser dieses Geräts gespeichert. Sie werden nicht mit anderen Geräten geteilt."
    },
    "it": {
      "menu": "Info su questo sito",
      "title": "Informazioni su Colormatching",
      "whatH": "Che cos’è?",
      "what": "Mescola i colori per ottenere la stessa tinta dell’obiettivo. Il punteggio dipende da quanto ti avvicini: la % di somiglianza.",
      "howH": "Come si gioca",
      "how": [
        "Tocca i colori qui sotto per metterli sulla lastra (fino a 10 volte)",
        "Trascina con il dito per mescolare con la spatola",
        "Ne hai messo troppo? «Butta metà» dimezza la quantità",
        "Quando è ben mescolato, premi «Fatto!» per vedere la tua %",
        "«Riprova» ripete lo stesso colore; «Prossimo» passa al successivo"
      ],
      "more": [
        [
          "Stagioni",
          "Con il pulsante delle stagioni in alto scegli primavera, estate, autunno o inverno: colori obiettivo e tubetti saranno solo di quella stagione (armocromia)."
        ]
      ],
      "saveH": "Salvataggio",
      "save": "La tua Mazzetta colori, le palette e i risultati sono salvati nel browser di questo dispositivo. Non vengono condivisi con altri dispositivi."
    },
    "ru": {
      "menu": "Об этом сайте",
      "title": "О Colormatching",
      "whatH": "Что это?",
      "what": "Смешивайте краски, чтобы получить тот же цвет, что и в задании. Оценка зависит от того, насколько ваш цвет близок к нужному, — в % совпадения.",
      "howH": "Как играть",
      "how": [
        "Нажимайте на краски внизу, чтобы класть их на палитру (до 10 раз)",
        "Водите пальцем, чтобы смешивать мастихином",
        "Положили слишком много? «Убрать половину» уменьшает количество вдвое",
        "Когда всё хорошо смешано, нажмите «Готово!» и узнайте свой %",
        "«Ещё раз» — повторить тот же цвет, «Дальше» — перейти к следующему"
      ],
      "more": [
        [
          "Сезоны",
          "Кнопкой сезона вверху выберите весну, лето, осень или зиму — тогда задания и краски будут только из этого сезона (цветотипа)."
        ]
      ],
      "saveH": "Сохранение",
      "save": "«Палитра цветов», ваши палитры и результаты сохраняются в браузере этого устройства. На другие устройства они не передаются."
    },
    "id": {
      "menu": "Tentang situs ini",
      "title": "Tentang Colormatching",
      "whatH": "Apa ini?",
      "what": "Campur cat untuk membuat warna yang sama dengan target. Nilaimu dihitung dari seberapa dekat warnamu — dalam % kecocokan.",
      "howH": "Cara bermain",
      "how": [
        "Ketuk cat di bawah untuk menaruhnya di papan (hingga 10 kali)",
        "Geser dengan jari untuk mengaduk dengan pisau palet",
        "Kebanyakan? “Buang separuh” membuat jumlahnya jadi setengah",
        "Kalau sudah tercampur rata, tekan “Selesai!” untuk melihat % kecocokan",
        "“Ulangi” untuk warna yang sama lagi; “Berikutnya” untuk lanjut"
      ],
      "more": [
        [
          "Musim",
          "Pilih musim semi, panas, gugur, atau dingin lewat tombol musim di atas: target dan cat hanya akan berasal dari musim itu (personal color)."
        ]
      ],
      "saveH": "Penyimpanan",
      "save": "Katalog Warna, palet, dan catatan kecocokanmu disimpan di browser perangkat ini. Tidak dibagikan ke perangkat lain."
    },
    "vi": {
      "menu": "Giới thiệu trang này",
      "title": "Giới thiệu Colormatching",
      "whatH": "Đây là gì?",
      "what": "Pha màu để tạo ra đúng màu của đề bài. Bạn được chấm điểm theo độ gần với màu đề — tính bằng % trùng khớp.",
      "howH": "Cách chơi",
      "how": [
        "Chạm vào các màu bên dưới để đặt lên bàn pha (tối đa 10 lần)",
        "Kéo ngón tay để trộn bằng dao pha màu",
        "Lỡ cho nhiều quá? “Bỏ một nửa” sẽ giảm lượng màu còn một nửa",
        "Khi đã trộn đều, nhấn “Xong!” để xem % trùng khớp",
        "“Làm lại” để chơi lại màu đó; “Tiếp theo” để sang đề kế"
      ],
      "more": [
        [
          "Mùa",
          "Chọn xuân, hạ, thu hoặc đông bằng nút mùa ở trên: đề bài và màu vẽ chỉ gồm màu của mùa đó (màu sắc cá nhân)."
        ]
      ],
      "saveH": "Lưu trữ",
      "save": "Bảng màu, các palette và kết quả trùng khớp của bạn được lưu trong trình duyệt của thiết bị này. Chúng không được chia sẻ với thiết bị khác."
    },
    "th": {
      "menu": "เกี่ยวกับเว็บไซต์นี้",
      "title": "เกี่ยวกับ Colormatching",
      "whatH": "นี่คืออะไร?",
      "what": "ผสมสีให้ได้สีเดียวกับโจทย์ คะแนนวัดจากว่าสีที่ผสมได้ใกล้กับโจทย์แค่ไหน เป็น % ความตรงกัน",
      "howH": "วิธีเล่น",
      "how": [
        "แตะสีด้านล่างเพื่อวางลงบนแผ่นผสมสี (สูงสุด 10 ครั้ง)",
        "ลากนิ้วเพื่อผสมด้วยมีดผสมสี",
        "ใส่มากเกินไป? กด “ทิ้งครึ่งหนึ่ง” เพื่อลดปริมาณลงครึ่งหนึ่ง",
        "เมื่อผสมเข้ากันดีแล้ว กด “เสร็จแล้ว!” เพื่อดู % ความตรงกัน",
        "กด “เล่นอีกครั้ง” เพื่อทำสีเดิมใหม่ หรือ “ข้อต่อไป” เพื่อไปโจทย์ถัดไป"
      ],
      "more": [
        [
          "ฤดู",
          "เลือกฤดูใบไม้ผลิ ร้อน ใบไม้ร่วง หรือหนาว จากปุ่มฤดูด้านบน แล้วโจทย์และสีที่ใช้จะเป็นสีของฤดูนั้นเท่านั้น (Personal Color)"
        ]
      ],
      "saveH": "การบันทึก",
      "save": "สมุดสี พาเลต และบันทึกความตรงกันจะถูกเก็บไว้ในเบราว์เซอร์ของอุปกรณ์นี้ และจะไม่แชร์กับอุปกรณ์อื่น"
    },
    "tr": {
      "menu": "Bu site hakkında",
      "title": "Colormatching hakkında",
      "whatH": "Bu ne?",
      "what": "Hedefle aynı rengi elde etmek için boyaları karıştır. Rengin hedefe ne kadar yakınsa o kadar puan alırsın: % benzerlik.",
      "howH": "Nasıl oynanır",
      "how": [
        "Alttaki boyalara dokunup tablaya koy (en fazla 10 kez)",
        "Parmağını sürükleyerek palet bıçağıyla karıştır",
        "Fazla mı koydun? “Yarısını at” miktarı yarıya indirir",
        "İyice karışınca “Tamam!”a bas ve benzerlik yüzdeni gör",
        "“Tekrar” aynı rengi yeniden dener, “Sonraki” bir sonrakine geçer"
      ],
      "more": [
        [
          "Mevsimler",
          "Üstteki mevsim düğmesinden ilkbahar, yaz, sonbahar veya kışı seç: hedefler ve boyalar yalnızca o mevsimin (kişisel renk) renklerinden olur."
        ]
      ],
      "saveH": "Kaydetme",
      "save": "Renk Kataloğu, paletlerin ve benzerlik kayıtların bu cihazdaki tarayıcıda saklanır. Diğer cihazlarla paylaşılmaz."
    }
  };

  const HUE7 = [37, 80, 140, 195, 265, 305, 350];
  const SEASON_FIXED = {
    autumn: ["#a52a2a", "#cc5500", "#d9826b", "#4f7942", "#005878", "#5c3a5e", "#b07a7a"],
    summer: ["#a97a7e", "#d9d77e", "#6aa88b", "#9cc9e8", "#6a8bd0", "#8e5b8c", "#c24d7c"]
  };
  const SEASON_WB = {
    spring: ["#fefcf0", "#8c6a38"],
    summer: ["#f8faf8", "#30384e"],
    autumn: ["#deccbe", "#321626"],
    winter: ["#ffffff", "#000000"]
  };

  const BASE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const BAND_AIM = {
    spring: [0.05, 0.25, 0.45, 0.25],
    summer: [0.08, 0.27, 0.4, 0.25],
    autumn: [0.2, 0.35, 0.35, 0.1],
    winter: [0.25, 0.3, 0.3, 0.15]
  };

  const RANKING_COPY = {
    ja: ["色を選ぶ", "ランキング", "3桁または6桁のHEXを入力してください。", "この色で遊ぶ", "閉じる", "試し混ぜの一致度", "自分の色", "平均一致度", "通常のお題をあと{n}回遊ぶと参加できます。", "3回遊んだプレイヤーはまだいません。", "プレイヤー名", "10文字以内の名前がほかのプレイヤーに表示されます。", "保存", "名前を変更", "あなた", "ランキングに接続できません。", "順位", "送信回数の上限です。まもなく自動で再送します。"],
    zh: ["选颜色", "排行榜", "输入3位或6位十六进制色码。", "使用此颜色", "关闭", "试配吻合度", "自选颜色", "平均吻合度", "再玩{n}次普通关卡即可上榜。", "还没有人完成三次挑战。", "玩家名称", "最多10个字符，其他玩家可看到此名称。", "保存", "改名", "你", "无法连接排行榜。", "排名", "提交过于频繁，稍后会自动重试。"],
    zht: ["選顏色", "排行榜", "輸入3位或6位十六進位色碼。", "使用此顏色", "關閉", "試配吻合度", "自選顏色", "平均吻合度", "再玩{n}次一般關卡即可上榜。", "還沒有人完成三次挑戰。", "玩家名稱", "最多10個字元，其他玩家可看到此名稱。", "儲存", "改名", "你", "無法連線至排行榜。", "名次", "提交過於頻繁，稍後會自動重試。"],
    ko: ["색 고르기", "순위표", "3자리 또는 6자리 HEX 코드를 입력하세요.", "이 색으로 시작", "닫기", "시험 혼합 일치율", "선택한 색", "평균 일치율", "일반 문제를 {n}번 더 풀면 순위에 오릅니다.", "아직 세 번 완료한 사람이 없습니다.", "플레이어 이름", "다른 사람에게 표시되는 이름입니다(최대 10자).", "저장", "이름 변경", "나", "순위표에 연결할 수 없습니다.", "순위", "전송 횟수 제한에 도달했습니다. 잠시 후 자동으로 다시 시도합니다."],
    es: ["Elegir color", "Clasificación", "Introduce 3 o 6 dígitos HEX.", "Jugar con este color", "Cerrar", "Mezcla de prueba", "Color propio", "Media", "Juega {n} rondas normales más para clasificarte.", "Nadie ha completado tres rondas.", "Nombre", "Tu nombre público puede tener hasta 10 caracteres.", "Guardar", "Cambiar nombre", "Tú", "Clasificación sin conexión.", "Puesto", "Demasiados envíos. Se reintentará en breve."],
    pt: ["Escolher cor", "Classificação", "Digite 3 ou 6 dígitos HEX.", "Jogar com esta cor", "Fechar", "Mistura de teste", "Cor própria", "Média", "Jogue mais {n} rodadas normais para se classificar.", "Ninguém completou três rodadas.", "Nome", "Seu nome público pode ter até 10 caracteres.", "Salvar", "Alterar nome", "Você", "Classificação indisponível.", "Posição", "Envios demais. O jogo tentará de novo em breve."],
    fr: ["Choisir une couleur", "Classement", "Saisissez 3 ou 6 chiffres hexadécimaux.", "Jouer cette couleur", "Fermer", "Mélange testé", "Couleur libre", "Moyenne", "Encore {n} manches normales pour figurer au classement.", "Personne n’a terminé trois manches.", "Pseudo", "Votre pseudo public peut contenir 10 caractères.", "Enregistrer", "Modifier le pseudo", "Vous", "Classement indisponible.", "Rang", "Trop d’envois. Nouvel essai automatique dans un instant."],
    de: ["Farbe wählen", "Rangliste", "3 oder 6 Hexadezimalstellen eingeben.", "Mit dieser Farbe spielen", "Schließen", "Testmischung", "Eigene Farbe", "Durchschnitt", "Noch {n} normale Runden bis zur Platzierung.", "Noch niemand hat drei Runden beendet.", "Spielername", "Dein öffentlicher Name darf bis zu 10 Zeichen enthalten.", "Speichern", "Umbenennen", "Du", "Rangliste nicht erreichbar.", "Platz", "Zu viele Anfragen. Der nächste Versuch erfolgt automatisch."],
    it: ["Scegli colore", "Classifica", "Inserisci 3 o 6 cifre esadecimali.", "Gioca con questo colore", "Chiudi", "Miscela di prova", "Colore scelto", "Media", "Gioca altri {n} turni normali per entrare in classifica.", "Nessuno ha completato tre turni.", "Nome", "Il tuo nome pubblico può contenere fino a 10 caratteri.", "Salva", "Cambia nome", "Tu", "Classifica non disponibile.", "Posizione", "Troppi invii. Il gioco riproverà a breve."],
    ru: ["Выбрать цвет", "Рейтинг", "Введите 3 или 6 цифр HEX.", "Играть с этим цветом", "Закрыть", "Пробная смесь", "Свой цвет", "Среднее совпадение", "До участия в рейтинге осталось обычных раундов: {n}.", "Пока никто не завершил три раунда.", "Имя игрока", "Имя видят другие игроки. До 10 символов.", "Сохранить", "Сменить имя", "Вы", "Рейтинг недоступен.", "Место", "Слишком много запросов. Игра скоро повторит отправку."],
    id: ["Pilih warna", "Peringkat", "Masukkan 3 atau 6 digit HEX.", "Mainkan warna ini", "Tutup", "Hasil uji campuran", "Warna pilihan", "Rata-rata", "Mainkan {n} ronde biasa lagi agar masuk peringkat.", "Belum ada yang menyelesaikan tiga ronde.", "Nama pemain", "Nama publik Anda maksimal 10 karakter.", "Simpan", "Ubah nama", "Anda", "Peringkat tidak dapat diakses.", "Posisi", "Terlalu banyak kiriman. Game akan mencoba lagi sebentar lagi."],
    th: ["เลือกสี", "ตารางอันดับ", "ป้อนรหัส HEX 3 หรือ 6 หลัก", "เล่นสีนี้", "ปิด", "ผลการทดลองผสม", "สีที่เลือก", "คะแนนเฉลี่ย", "เล่นรอบปกติอีก {n} รอบเพื่อเข้าสู่ตารางอันดับ", "ยังไม่มีผู้เล่นครบสามรอบ", "ชื่อผู้เล่น", "ชื่อยาวไม่เกิน 10 ตัวอักษรจะปรากฏแก่ผู้เล่นคนอื่น", "บันทึก", "เปลี่ยนชื่อ", "คุณ", "เชื่อมต่อตารางอันดับไม่ได้", "อันดับ", "ส่งบ่อยเกินไป เกมจะลองส่งอีกครั้งโดยอัตโนมัติ"],
    tr: ["Renk seç", "Sıralama", "3 veya 6 basamaklı HEX kodu girin.", "Bu renkle oyna", "Kapat", "Deneme karışımı", "Özel renk", "Ortalama", "Sıralamaya girmek için {n} normal tur daha oyna.", "Henüz üç tur bitiren yok.", "Oyuncu adı", "Herkese açık adınız en fazla 10 karakter olabilir.", "Kaydet", "Adı değiştir", "Sen", "Sıralamaya erişilemiyor.", "Sıra", "Çok fazla gönderim yapıldı. Birazdan otomatik olarak tekrar denenecek."],
    vi: ["Chọn màu", "Bảng xếp hạng", "Nhập 3 hoặc 6 ký tự HEX (0–9, A–F).", "Chơi màu này", "Đóng", "Công thức thử đạt", "Màu tự chọn", "Điểm trung bình", "Chơi thêm {n} lượt đề thường để xếp hạng.", "Chưa có người chơi đủ 3 lượt.", "Tên người chơi", "Tên tối đa 10 ký tự sẽ hiển thị cho mọi người trên bảng xếp hạng.", "Lưu tên", "Đổi tên", "Bạn", "Chưa kết nối được bảng xếp hạng.", "Hạng", "Đã đạt giới hạn gửi trong phút này. Game sẽ tự gửi lại khi sang phút mới."],
    en: ["Pick a color", "Leaderboard", "Enter 3 or 6 HEX digits (0–9, A–F).", "Play this color", "Close", "Test mix reached", "Custom target", "Average match", "Play {n} more standard rounds to qualify.", "No player has finished three rounds yet.", "Player name", "Your name (up to 10 characters) is visible to other players.", "Save name", "Rename", "You", "Leaderboard connection unavailable.", "Rank", "Too many submissions this minute. The game will retry automatically."]
  };

  Object.assign(CM, {
    HINT_LABELS,
    MATCH_STRINGS,
    MATCH_ABOUT,
    CUSTOM_HEX_STRINGS,
    RANKING_COPY,
    HUE7,
    SEASON_FIXED,
    SEASON_WB,
    BASE,
    BAND_AIM
  });
})(window.CM = window.CM || {});
