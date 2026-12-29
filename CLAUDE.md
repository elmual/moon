# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Layihə

"Bu gecə Ay": Azərbaycan dilində Ay fazaları təqvimi, namaz, imsak və iftar vaxtları, hicri ayların ilk ayparasının Azərbaycan şəhərlərində görünmə hesabı. Statik saytdır: build və asılılıq yoxdur, `index.html` brauzerdə birbaşa açılır. Yeganə xarici resurs Google Fonts-dan Alegreya Sans şriftidir.

## Struktur

- `index.html`: yalnız struktur və sabit mətn
- `css/`: `base` (dəyişənlər, ümumi elementlər), `hero` (səma və böyük Ay), `sections` (aşağı bölmələr), `responsive`
- `images/land.svg`: təpələr
- `js/`, yüklənmə sırası ilə:
  - `config`: sabitlər, şəhərlər, rəsmi QMİ tarixləri, mətn siyahıları
  - `dom`: element yaratmaq üçün köməkçilər
  - `dates`: gün/vaxt çevirmələri və tarix mətnləri
  - `astronomy`: Ayın və Günəşin yeri, fazalar, ilk aypara
  - `prayer`: namaz vaxtları, Ramazanın aralığı
  - `moon`, `sky`: Ayın səthi, ikonlar, buludlar, ulduzlar
  - `hero`, `calendar`, `crescent`, `prayer-times`: səhifənin bölmələri
  - `app`: ümumi vəziyyət və başlanğıc

Skriptlər ES module deyil, çünki module-lar `file://` ilə açılanda işləmir. Hər fayl `window.MoonApp` obyektinə əlavə edir; yeni fayl `index.html`-də düzgün sıraya yazılmalıdır.

## Qaydalar

- Inline CSS, JS, `style` və `onclick` atributları yazılmır. CSP onları onsuz da bloklayır.
- `innerHTML` işlədilmir: elementlər `app.el`, `app.svg`, mətnlər `textContent` ilə qurulur.
- Yeni xarici resurs əlavə edəndə `index.html`-dəki CSP-ni də yenilə.

## Vaxt modeli

- **`ms`**: adi Unix vaxtı (UTC).
- **`day`**: Bakı təqvimi ilə 1970-dən bəri günlərin tam sayı.

Çevirmə: `dayOf(ms)` və `startOf(day)`. `BAKU_OFFSET` sabit UTC+4-dür. Lokal `Date` metodları işlədilmir, yoxsa nəticə istifadəçinin saat qurşağından asılı olar. Günün Ayı saat 21:00 üçün, bu gün isə cari an üçün göstərilir (`momentOf`).

## Hesablama

- `elongation(ms)`: Ayla Günəş arasındakı bucaq (0 təzə Ay, 180 bədr). Fazalar, ikonlar və böyük Ay buna əsaslanır.
- `firstCrescent(year, month, city)`: `first` (Yallop q > -0.16, binokl lazım ola bilər) və `easy` (q > -0.014, adi gözlə rahat). Hicri ayın ilk günü `first.day + 1` sayılır.
- `prayerTimes(day, city)`: bucaqlar QMİ cədvəllərindən çıxarılıb, rəsmi cədvəldən fərq ən çoxu 1 dəqiqədir. İmsak və sübh aşağı, məğrib yuxarı yuvarlaqlaşdırılır ki, oruc vaxtı qısalmasın; bunu dəyişmə. QMİ cədvəli hər il eynidir, ona görə 2024-cü il istinad götürülür.
- `CITIES` içində `prayer`: QMİ-nin namaz üçün işlətdiyi yer (Lənkəran = Bakı + 5 dəqiqə).

Hər il `config.js`-də `OFFICIAL_RAMADAN` və `OFFICIAL_EID` yenilənməlidir (qafqazislam.com). `crescent.js`-dəki `officialNote` rəsmi tarixin hesabla eyni, ya da ondan bir gün əvvəl olduğunu fərz edir, "2024 və 2025" cümləsi isə sabitdir: yeni il əlavə edəndə yoxla.

## Vəziyyət

`app.state`: `today`, `selected`, `view` (təqvimdə açıq ay). Seçilmiş günü yalnız `app.selectDay(day)` ilə dəyiş: o, tarixi 1950–2099 aralığına salır və bölmələri yeniləyir.

## Mətn

- İnterfeys və şərhlər Azərbaycan dilindədir.
- Böyük hərf üçün `capitalize()` işlət: adi `toUpperCase()` "i" hərfini səhv çevirir.
- `CITIES` şəhərin yerlik hal formasını da saxlayır ("Bakıda").
- `MAIN_PHASES` və `phaseName()` qaytardığı adlar `PHASE_TEXT` obyektinin açarlarıdır, birlikdə dəyişdirilməlidir.
