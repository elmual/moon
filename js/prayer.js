(function (app) {
  'use strict';

  const { DAY, HOUR, MINUTE, RAD, HORIZON, CITIES, RAMADAN, SHAWWAL, OFFICIAL_RAMADAN, OFFICIAL_EID } = app;

  // Bucaqlar QMİ cədvəllərindən çıxarılıb
  const FAJR_ANGLE = -16;
  const MAGHRIB_ANGLE = -3.5;
  const ISHA_ANGLE = -15;
  const ASR_SHADOW = 2;
  const IMSAK_MINUTES = 5;
  // QMİ cədvəli hər il eynidir və uzun ilə uyğun gəlir
  const REFERENCE_YEAR = 2024;

  const place = (city) => city.prayer || city;

  // PRAYERS siyahısının sırası ilə vaxtlar
  function prayerTimes(day, city) {
    const { lat, lon, addMinutes = 0 } = place(city);
    const { month, date } = app.dateParts(day);
    const referenceDay = Date.UTC(REFERENCE_YEAR, month, date) / DAY;
    const middle = referenceDay * DAY + (12 - lon / 15) * HOUR;
    const sky = (t) => app.skyAt(t, { lat, lon });
    const noon = app.findCrossing((t) => 180 - sky(t).sunAzimuth, middle - HOUR, middle + HOUR);
    const after = (angle) => app.findCrossing((t) => sky(t).sunAltitude - angle, noon, noon + 11 * HOUR);
    const before = (angle) => -app.findCrossing((t) => sky(-t).sunAltitude - angle, -noon, -noon + 11 * HOUR);

    const fajr = before(FAJR_ANGLE);
    const sunset = after(HORIZON);
    const asrAltitude = Math.atan(1 / (ASR_SHADOW + 1 / Math.tan(sky(noon).sunAltitude * RAD))) / RAD;
    const shift = (day - referenceDay) * DAY + addMinutes * MINUTE;
    const rounded = (time, round) => round(time / MINUTE) * MINUTE + shift;

    // İmsak və sübh aşağı, məğrib yuxarı yuvarlaqlaşdırılır ki, oruc vaxtı qısalmasın
    return [
      rounded(fajr - IMSAK_MINUTES * MINUTE, Math.floor),
      rounded(fajr, Math.floor),
      rounded(before(HORIZON), Math.round),
      rounded(noon, Math.round),
      rounded(after(asrAltitude), Math.round),
      rounded(sunset, Math.round),
      rounded(after(MAGHRIB_ANGLE), Math.ceil),
      rounded(after(ISHA_ANGLE), Math.round),
      rounded((sunset + fajr + DAY) / 2, Math.round),
    ];
  }

  // Ramazanın ilk günü və bayram günü: QMİ tarixi yoxdursa, Bakı üçün hesab
  function ramadanRange(hijriYear) {
    const computed = (month) => app.firstCrescent(hijriYear, month, CITIES[0]).first.day + 1;
    const start = OFFICIAL_RAMADAN[hijriYear] ? app.parseDay(OFFICIAL_RAMADAN[hijriYear]) : computed(RAMADAN);
    const end = OFFICIAL_EID[hijriYear]
      ? app.parseDay(OFFICIAL_EID[hijriYear])
      : Math.min(start + 30, computed(SHAWWAL));
    return [start, end];
  }

  Object.assign(app, { prayerTimes, ramadanRange });
})(window.MoonApp);
