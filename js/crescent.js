(function (app) {
  'use strict';

  const { CITIES, HIJRI_MONTHS, RAMADAN, FIRST_HIJRI_YEAR, HIJRI_YEAR_COUNT, OFFICIAL_RAMADAN, byId, setText } = app;

  let firstEveningDay;

  const selectedMonth = () => Number(byId('hmonth').value);
  const selectedCity = () => CITIES[byId('city').value];

  function fillYears(keepYear) {
    const years = Array.from({ length: HIJRI_YEAR_COUNT }, (_, i) => {
      const year = FIRST_HIJRI_YEAR + i;
      return { year, start: app.firstCrescent(year, selectedMonth(), selectedCity()).first.day + 1 };
    });
    app.fillSelect(
      'hyear',
      years.map(({ year, start }) => [year, `${app.dateParts(start).year} (hicri ${year})`]),
    );
    byId('hyear').value = keepYear || (years.find(({ start }) => start >= app.state.today) || years[0]).year;
  }

  function officialNote(month, year, computedStart) {
    const official = month === RAMADAN && OFFICIAL_RAMADAN[year];
    if (official) {
      const start = app.parseDay(official);
      const comparison = start === computedStart ? ', hesabla eynidir.' : ', yəni hesabdan bir gün əvvəl.';
      return `QMİ təqvimində bu Ramazanın ilk günü ${app.longDate(start)} göstərilib${comparison}`;
    }
    return (
      'Bu, astronomik hesablamadır. Rəsmi tarixi QMİ elan edir və o, bir gün fərqlənə bilər.' +
      (month === RAMADAN ? ' 2024 və 2025-ci illərdə QMİ-nin tarixi hesabdan bir gün əvvəl olub.' : '')
    );
  }

  function direction(azimuthFromSunset) {
    if (Math.abs(azimuthFromSunset) < 3) return 'qərbə, Günəşin batdığı yerin üstünə';
    return `qərbə, Günəşin batdığı yerdən ${azimuthFromSunset < 0 ? 'sola' : 'sağa'}`;
  }

  function renderCrescent() {
    const month = selectedMonth();
    const year = Number(byId('hyear').value);
    const city = selectedCity();
    const { newMoon, first, easy } = app.firstCrescent(year, month, city);
    const monthName = HIJRI_MONTHS[month - 1];
    const thinNote =
      easy.day > first.day
        ? ` Çox nazik olacaq: əvvəlcə binoklla axtarmaq lazım gələ bilər. Adi gözlə rahat görünən axşam ${app.longDate(easy.day)} günüdür.`
        : '';

    firstEveningDay = first.day;
    setText('hday', app.longDate(first.day));
    setText(
      'hsay',
      `Hava açıq olsa, ${monthName} ayının ayparası ${city.locative} ilk dəfə bu axşam, təxminən saat ${app.roundedClock(first.best)} radələrində görünə bilər.${thinNote}`,
    );
    setText('hfirst', `Buna görə ${monthName} ayının ilk günü: ${app.longDate(first.day + 1)}.`);
    setText('hnote', officialNote(month, year, first.day + 1));
    byId('toram').hidden = month !== RAMADAN;
    app.fillFacts('facts', [
      ['Günəş batır', app.roundedClock(first.sunset)],
      ['Baxmaq üçün ən yaxşı vaxt', app.roundedClock(first.best)],
      ['Ay batır', app.roundedClock(first.moonset)],
      ['Üfüqdən hündürlüyü', `${Math.round(first.altitude)}°`],
      ['Hara baxmalı', direction(first.azimuthFromSunset)],
      ['Təzə Ayın anı', `${app.shortDate(app.dayOf(newMoon))}, ${app.roundedClock(newMoon)}`],
    ]);
  }

  app.initCrescent = () => {
    app.fillSelect(
      'hmonth',
      HIJRI_MONTHS.map((name, i) => [i + 1, name]),
    );
    app.fillSelect(
      'city',
      CITIES.map(({ name }, i) => [i, name]),
    );
    byId('hmonth').value = RAMADAN;
    fillYears();
    renderCrescent();

    byId('hmonth').addEventListener('change', () => {
      fillYears();
      renderCrescent();
    });
    byId('city').addEventListener('change', () => {
      fillYears(byId('hyear').value);
      renderCrescent();
    });
    byId('hyear').addEventListener('change', renderCrescent);
    byId('show').addEventListener('click', () => {
      app.selectDay(firstEveningDay);
      byId('hero').scrollIntoView();
      app.focusMoon();
    });
    byId('toram').addEventListener('click', () => {
      app.showRamadan(Number(byId('hyear').value), byId('city').value);
    });
  };
})(window.MoonApp);
