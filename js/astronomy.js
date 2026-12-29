(function (app) {
  'use strict';

  const { DAY, HOUR, RAD, MAIN_PHASES } = app;
  const SYNODIC_MONTH = 29.530588 * DAY;
  const UNIX_EPOCH_JD = 2440587.5;
  const J2000_JD = 2451545;
  const DELTA_T_DAYS = 70 / 86400;
  const HORIZON = -0.833;
  const MOON_HORIZON = -0.83;

  // Yallop meyarı: BINOCULAR-dan yuxarı binoklla tapıla bilər, NAKED_EYE-dan yuxarı adi gözlə rahat görünür
  const BINOCULAR = -0.16;
  const NAKED_EYE = -0.014;

  const sin = (degrees) => Math.sin(degrees * RAD);
  const cos = (degrees) => Math.cos(degrees * RAD);
  const tan = (degrees) => Math.tan(degrees * RAD);

  const centuries = (ms) => (ms / DAY + UNIX_EPOCH_JD + DELTA_T_DAYS - J2000_JD) / 36525;

  // D: Ayın elonqasiyası, M: Günəşin anomaliyası, N: Ayın anomaliyası, F: Ayın en arqumenti
  const lunarArguments = (T) => ({
    D: 297.8502 + 445267.1115 * T,
    M: 357.5291 + 35999.0503 * T,
    N: 134.9634 + 477198.8676 * T,
    F: 93.2721 + 483202.0175 * T,
  });

  const sunLongitude = (T, M) => 280.4665 + 36000.7698 * T + 1.915 * sin(M) + 0.02 * sin(2 * M) - 0.0057;

  // Ayla Günəş arasındakı bucaq: 0 təzə Ay, 180 bədr
  function elongation(ms) {
    const T = centuries(ms);
    const { D, M, N, F } = lunarArguments(T);
    const moon =
      218.3165 +
      481267.8813 * T +
      6.289 * sin(N) +
      1.274 * sin(2 * D - N) +
      0.658 * sin(2 * D) +
      0.214 * sin(2 * N) -
      0.186 * sin(M) -
      0.114 * sin(2 * F) +
      0.059 * sin(2 * D - 2 * N) +
      0.057 * sin(2 * D - M - N) +
      0.053 * sin(2 * D + N) +
      0.046 * sin(2 * D - M) -
      0.041 * sin(M - N) -
      0.035 * sin(D) -
      0.03 * sin(M + N);
    return (((moon - sunLongitude(T, M)) % 360) + 360) % 360;
  }

  // Verilən andan sonra bucağın angle olduğu ilk an
  function nextElongation(angle, ms) {
    let time = ms + (((angle - elongation(ms) + 360) % 360) / 360) * SYNODIC_MONTH;
    for (let i = 0; i < 8; i++) {
      time += ((((angle - elongation(time) + 540) % 360) - 180) / 360) * SYNODIC_MONTH;
    }
    return time < ms ? nextElongation(angle, ms + 2 * DAY) : time;
  }

  function previousNewMoon(ms) {
    let found = nextElongation(0, ms - 31 * DAY);
    for (;;) {
      const next = nextElongation(0, found + DAY);
      if (next > ms) return found;
      found = next;
    }
  }

  function phaseName(day) {
    const from = elongation(app.startOf(day));
    const to = elongation(app.startOf(day + 1));
    for (const angle of [0, 90, 180, 270]) {
      if ((angle - from + 360) % 360 < (to - from + 360) % 360) return MAIN_PHASES[angle];
    }
    if (from < 90) return 'Artan aypara';
    if (from < 180) return 'Dolan Ay';
    return from < 270 ? 'Kiçilən Ay' : 'Azalan aypara';
  }

  function moonLatitude({ D, N, F }) {
    return (
      5.128 * sin(F) +
      0.281 * sin(N + F) +
      0.278 * sin(N - F) +
      0.173 * sin(2 * D - F) +
      0.055 * sin(2 * D - N + F) +
      0.046 * sin(2 * D - N - F) +
      0.033 * sin(2 * D + F) +
      0.017 * sin(2 * N + F)
    );
  }

  function moonParallax({ D, N }) {
    return 0.9508 + 0.0518 * cos(N) + 0.0095 * cos(2 * D - N) + 0.0078 * cos(2 * D) + 0.0028 * cos(2 * N);
  }

  function toHorizon(longitude, latitude, obliquity, siderealTime, observerLat) {
    const rightAscension =
      Math.atan2(sin(longitude) * cos(obliquity) - tan(latitude) * sin(obliquity), cos(longitude)) / RAD;
    const declination =
      Math.asin(sin(latitude) * cos(obliquity) + cos(latitude) * sin(obliquity) * sin(longitude)) / RAD;
    const hourAngle = siderealTime - rightAscension;
    return {
      altitude:
        Math.asin(sin(observerLat) * sin(declination) + cos(observerLat) * cos(declination) * cos(hourAngle)) / RAD,
      azimuth:
        (Math.atan2(sin(hourAngle), cos(hourAngle) * sin(observerLat) - tan(declination) * cos(observerLat)) / RAD +
          540) %
        360,
    };
  }

  // Günəşin və Ayın üfüqdəki yeri, ayparanın Yallop görünmə göstəricisi
  function skyAt(ms, { lat, lon }) {
    const T = centuries(ms);
    const daysSinceJ2000 = ms / DAY + UNIX_EPOCH_JD - J2000_JD;
    const args = lunarArguments(T);
    const sunLon = sunLongitude(T, args.M);
    const moonLon = sunLon + elongation(ms);
    const moonLat = moonLatitude(args);
    const parallax = moonParallax(args);
    const obliquity = 23.4393 - 0.013 * T;
    const siderealTime = 280.4606 + 360.98564737 * daysSinceJ2000 + lon;

    const sun = toHorizon(sunLon, 0, obliquity, siderealTime, lat);
    const moon = toHorizon(moonLon, moonLat, obliquity, siderealTime, lat);
    const separation = Math.acos(cos(moonLat) * cos(moonLon - sunLon)) / RAD;
    const width = 0.27245 * parallax * 60 * (1 + sin(moon.altitude) * sin(parallax)) * (1 - cos(separation));
    const arcOfVision = moon.altitude - sun.altitude;

    return {
      sunAltitude: sun.altitude,
      sunAzimuth: sun.azimuth,
      moonAltitude: moon.altitude - parallax * cos(moon.altitude),
      moonAzimuth: moon.azimuth,
      visibility: (arcOfVision - (11.8371 - 6.3226 * width + 0.7319 * width ** 2 - 0.1018 * width ** 3)) / 10,
    };
  }

  // Müsbətdən mənfiyə keçən funksiyanın sıfır nöqtəsi
  function findCrossing(fn, from, to) {
    for (let i = 0; i < 30; i++) {
      const middle = (from + to) / 2;
      if (fn(middle) > 0) from = middle;
      else to = middle;
    }
    return from;
  }

  // Ay Günəşdən əvvəl batıbsa null qaytarır
  function moonEvening(day, place) {
    const noon = day * DAY + (12 - place.lon / 15) * HOUR;
    const sunset = findCrossing((t) => skyAt(t, place).sunAltitude - HORIZON, noon, noon + 9 * HOUR);
    const atSunset = skyAt(sunset, place);
    if (atSunset.moonAltitude < MOON_HORIZON) return null;
    const moonset = findCrossing((t) => skyAt(t, place).moonAltitude - MOON_HORIZON, sunset, sunset + 5 * HOUR);
    const best = sunset + ((moonset - sunset) * 4) / 9;
    const atBest = skyAt(best, place);
    return {
      day,
      sunset,
      moonset,
      best,
      altitude: atBest.moonAltitude,
      azimuthFromSunset: atBest.moonAzimuth - atSunset.sunAzimuth,
      visibility: atBest.visibility,
    };
  }

  function tabularHijriStart(year, month) {
    return (
      Math.ceil(29.5 * (month - 1)) + (year - 1) * 354 + Math.floor((3 + 11 * year) / 30) + 1948439.5 - UNIX_EPOCH_JD
    );
  }

  // first: aypara ilk dəfə tapıla bilər, easy: adi gözlə rahat görünür
  function firstCrescent(year, month, place) {
    const newMoon = nextElongation(0, (tabularHijriStart(year, month) - 9) * DAY);
    const newMoonDay = app.dayOf(newMoon);
    let first = null;
    for (let day = newMoonDay; day < newMoonDay + 6; day++) {
      const evening = moonEvening(day, place);
      if (!evening || evening.best < newMoon) continue;
      if (evening.visibility > BINOCULAR && !first) first = evening;
      if (evening.visibility > NAKED_EYE) return { newMoon, first, easy: evening };
    }
    throw new Error(`Aypara tapılmadı: ${year}/${month}`);
  }

  Object.assign(app, {
    HORIZON,
    elongation,
    nextElongation,
    previousNewMoon,
    phaseName,
    skyAt,
    findCrossing,
    firstCrescent,
    illumination: (angle) => (1 - cos(angle)) / 2,
  });
})(window.MoonApp);
