(function (app) {
  'use strict';

  const { MINUTE, CITIES, PRAYERS, IMSAK, MAGHRIB, FIRST_HIJRI_YEAR, byId, setText, el } = app;
  const REFRESH_INTERVAL = 20000;
  const MONTH_COLUMNS = PRAYERS.map((_, index) => index);
  // Ramazanda iftar imsakın yanında göstərilir
  const RAMADAN_COLUMNS = [IMSAK, MAGHRIB, ...MONTH_COLUMNS.filter((index) => index !== IMSAK && index !== MAGHRIB)];

  let ramadanYear;
  let ramadan;
  let showingRamadan = false;
  let renderedKey = '';

  const selectedCity = () => CITIES[byId('pcity').value];
  const timesOf = (day) => app.prayerTimes(day, selectedCity());

  function setRamadanYear(year) {
    ramadanYear = year;
    ramadan = app.ramadanRange(year);
  }

  function nextPrayer(day, times) {
    const now = Date.now();
    const index = times.findIndex((time) => time > now);
    const time = index < 0 ? timesOf(day + 1)[IMSAK] : times[index];
    const minutes = Math.ceil((time - now) / MINUTE);
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const name = PRAYERS[Math.max(index, 0)].toLocaleLowerCase('az');
    return {
      index,
      text: `Növbəti: ${name}, ${hours ? `${hours} saat ` : ''}${rest ? `${rest} dəqiqə ` : ''}sonra.`,
    };
  }

  function renderDay() {
    const { today, selected } = app.state;
    const times = timesOf(selected);
    const next = selected === today ? nextPrayer(selected, times) : { index: -1, text: '' };
    setText('soon', next.text);
    setText('imsak', app.clock(times[IMSAK]));
    setText('iftar', app.clock(times[MAGHRIB]));
    app.fillFacts(
      'times',
      PRAYERS.map((name, i) => [name, app.clock(times[i]), i === next.index]),
    );
  }

  function tableHead(columns) {
    const titles = columns.map((index) => (showingRamadan && index === MAGHRIB ? 'İftar (məğrib)' : PRAYERS[index]));
    if (showingRamadan) titles.unshift('Oruc');
    return el('thead', {}, el('tr', {}, ...['Tarix', ...titles].map((title) => el('th', { scope: 'col' }, title))));
  }

  function tableRow(day, first, columns) {
    const times = timesOf(day);
    const cells = columns.map((index) =>
      el('td', index === IMSAK || index === MAGHRIB ? { class: 'k' } : {}, app.clock(times[index])),
    );
    if (showingRamadan) cells.unshift(el('td', {}, String(day - first + 1)));
    return el('tr', { 'data-day': day }, el('th', { scope: 'row' }, app.shortDate(day)), ...cells);
  }

  app.renderPrayerTable = () => {
    const { view, selected } = app.state;
    const [first, end] = showingRamadan ? ramadan : app.monthRange(view.year, view.month);
    const columns = showingRamadan ? RAMADAN_COLUMNS : MONTH_COLUMNS;
    const table = byId('table');
    const key = [first, end, byId('pcity').value].join();

    setText('tmon', app.monthTitle(view));
    setText('tram', `Ramazan ${app.dateParts(ramadan[0]).year}`);
    byId('tmon').setAttribute('aria-pressed', !showingRamadan);
    byId('tram').setAttribute('aria-pressed', showingRamadan);

    if (key !== renderedKey) {
      renderedKey = key;
      const rows = Array.from({ length: end - first }, (_, i) => tableRow(first + i, first, columns));
      table.replaceChildren(tableHead(columns), el('tbody', {}, ...rows));
    }

    let selectedRow = null;
    for (const row of table.tBodies[0].rows) {
      const active = Number(row.dataset.day) === selected;
      row.classList.toggle('sel', active);
      if (active) selectedRow = row;
    }
    const scroller = table.parentNode;
    scroller.scrollTop = selectedRow ? selectedRow.offsetTop - scroller.clientHeight / 2 : 0;
  };

  app.renderPrayers = () => {
    const { selected } = app.state;
    const [start, end] = ramadan;
    const fast = selected - start + 1;
    const fastNote = selected >= start && selected < end ? `, Ramazanın ${fast}-${app.ordinalSuffix(fast)} günü` : '';
    setText('pday', `${selectedCity().name}, ${app.longDate(selected)}${fastNote}`);
    renderDay();
    app.renderPrayerTable();
  };

  function showTable(isRamadan) {
    showingRamadan = isRamadan;
    app.renderPrayerTable();
  }

  app.showRamadan = (year, cityIndex) => {
    setRamadanYear(year);
    showingRamadan = true;
    byId('pcity').value = cityIndex;
    app.renderPrayers();
    byId('tram').scrollIntoView();
    byId('tram').focus({ preventScroll: true });
  };

  function refresh() {
    const { state } = app;
    const today = app.dayOf(Date.now());
    if (today === state.today) {
      if (state.selected === today) renderDay();
      return;
    }
    const followsToday = state.selected === state.today;
    state.today = today;
    if (followsToday) app.selectDay(today);
    else app.renderHero();
  }

  app.initPrayers = () => {
    app.fillSelect(
      'pcity',
      CITIES.map(({ name }, i) => [i, name]),
    );
    setRamadanYear(FIRST_HIJRI_YEAR);
    while (ramadan[1] <= app.state.today) setRamadanYear(ramadanYear + 1);

    byId('pcity').addEventListener('change', app.renderPrayers);
    byId('tmon').addEventListener('click', () => showTable(false));
    byId('tram').addEventListener('click', () => showTable(true));
    setInterval(refresh, REFRESH_INTERVAL);
  };
})(window.MoonApp);
