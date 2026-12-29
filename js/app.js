(function (app) {
  'use strict';

  const { MIN_DAY, MAX_DAY } = app;
  const today = app.dayOf(Date.now());

  app.state = { today, selected: today, view: null };

  app.showMonthOf = (day) => {
    const { year, month } = app.dateParts(day);
    app.state.view = { year, month };
  };

  app.selectDay = (day) => {
    app.state.selected = Math.max(MIN_DAY, Math.min(MAX_DAY, day));
    app.showMonthOf(app.state.selected);
    app.renderHero();
    app.renderCalendar();
    app.renderNextPhases();
    app.renderPrayers();
  };

  app.drawSky();
  app.renderGuide();
  app.bindHero();
  app.bindCalendar();
  app.initPrayers();
  app.initCrescent();
  app.selectDay(today);
})(window.MoonApp);
