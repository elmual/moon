(function (app) {
  'use strict';

  const { DAY, PHASE_TEXT, byId, setText } = app;
  const PIXELS_PER_DAY = 24;
  const KEY_STEPS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 30, PageDown: -30 };

  app.renderHero = () => {
    const { today, selected } = app.state;
    const moment = app.momentOf(selected);
    const angle = app.elongation(moment);
    const phase = app.phaseName(selected);
    const percent = Math.round(app.illumination(angle) * 100);
    const age = ((moment - app.previousNewMoon(moment)) / DAY).toFixed(1).replace('.', ',');

    app.drawMoon(angle);
    setText('day', (selected === today ? 'Bu gün, ' : '') + app.longDate(selected));
    setText('name', phase);
    setText('say', `${PHASE_TEXT[phase]} Diskin ${percent} faizi işıqlıdır, Ayın yaşı ${age} gündür.`);
    byId('today').hidden = selected === today;
    byId('date').value = app.isoDay(selected);
    const moon = byId('moon');
    moon.setAttribute('aria-valuemin', app.MIN_DAY - today);
    moon.setAttribute('aria-valuemax', app.MAX_DAY - today);
    moon.setAttribute('aria-valuenow', selected - today);
    byId('moon').setAttribute('aria-valuetext', `${app.fullDate(selected)}, ${phase}`);
  };

  app.focusMoon = () => byId('moon').focus({ preventScroll: true });

  app.showMoon = () => {
    byId('hero').scrollIntoView();
    app.focusMoon();
  };

  function toggleClouds() {
    const cleared = byId('hero').classList.toggle('clear');
    byId('clear').setAttribute('aria-pressed', cleared);
    setText('clear', cleared ? 'Buludları qaytar' : 'Buludları qov');
  }

  app.bindHero = () => {
    const moon = byId('moon');
    let drag = null;
    const stop = () => {
      drag = null;
    };

    moon.addEventListener('pointerdown', (event) => {
      drag = { x: event.clientX, day: app.state.selected };
      moon.setPointerCapture(event.pointerId);
    });
    moon.addEventListener('pointermove', (event) => {
      if (!drag) return;
      const day = drag.day + Math.round((event.clientX - drag.x) / PIXELS_PER_DAY);
      if (day !== app.state.selected) app.selectDay(day);
    });
    moon.addEventListener('pointerup', stop);
    moon.addEventListener('pointercancel', stop);
    moon.addEventListener('keydown', (event) => {
      const step = KEY_STEPS[event.key];
      if (!step) return;
      event.preventDefault();
      app.selectDay(app.state.selected + step);
    });

    byId('clear').addEventListener('click', toggleClouds);
    byId('today').addEventListener('click', () => {
      app.state.today = app.dayOf(Date.now());
      app.selectDay(app.state.today);
      app.focusMoon();
    });
  };
})(window.MoonApp);
