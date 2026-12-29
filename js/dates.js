(function (app) {
  'use strict';

  const { DAY, HOUR, MINUTE, BAKU_OFFSET, MONTHS, WEEKDAYS } = app;

  // Gün: Bakı təqvimi ilə 1970-dən bəri günlərin sayı. Vaxt: adi Unix millisaniyəsi.
  app.dayOf = (ms) => Math.floor((ms + BAKU_OFFSET) / DAY);
  app.startOf = (day) => day * DAY - BAKU_OFFSET;
  app.parseDay = (isoDate) => Date.parse(isoDate) / DAY;
  app.isoDay = (day) => new Date(day * DAY).toISOString().slice(0, 10);

  app.dateParts = (day) => {
    const date = new Date(day * DAY);
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth(),
      date: date.getUTCDate(),
      weekday: date.getUTCDay(),
    };
  };

  app.monthRange = (year, month) => [Date.UTC(year, month, 1) / DAY, Date.UTC(year, month + 1, 1) / DAY];

  // Günün Ayı saat 21:00 üçün, bu gün isə cari an üçün göstərilir
  app.momentOf = (day) => (day === app.state.today ? Date.now() : app.startOf(day) + 21 * HOUR);

  app.capitalize = (text) => (text[0] === 'i' ? 'İ' : text[0].toUpperCase()) + text.slice(1);
  app.monthTitle = ({ year, month }) => `${app.capitalize(MONTHS[month])} ${year}`;

  app.shortDate = (day) => {
    const { month, date } = app.dateParts(day);
    return `${date} ${MONTHS[month]}`;
  };
  app.fullDate = (day) => `${app.shortDate(day)} ${app.dateParts(day).year}`;
  app.longDate = (day) => `${app.fullDate(day)}, ${WEEKDAYS[app.dateParts(day).weekday]}`;

  app.clock = (ms) => new Date(ms + BAKU_OFFSET).toISOString().slice(11, 16);
  app.roundedClock = (ms) => app.clock(ms + MINUTE / 2);

  app.ordinalSuffix = (number) => {
    const tens = { 10: 'cu', 20: 'ci', 30: 'cu' };
    const units = { 1: 'ci', 2: 'ci', 3: 'cü', 4: 'cü', 5: 'ci', 6: 'cı', 7: 'ci', 8: 'ci', 9: 'cu' };
    return tens[number] || units[number % 10];
  };
})(window.MoonApp);
