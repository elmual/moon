(function (app) {
  'use strict';

  const { HOUR, MIN_DAY, MAX_DAY, MAIN_PHASES, byId, setText, el } = app;

  function dayButton(day, first) {
    const { today, selected } = app.state;
    const button = el(
      'button',
      {
        type: 'button',
        'data-day': day,
        'aria-pressed': day === selected,
        'aria-label': `${app.shortDate(day)}, ${app.phaseName(day)}`,
      },
      app.moonIcon(app.elongation(app.startOf(day) + 21 * HOUR)),
      String(day - first + 1),
    );
    if (day === today) button.classList.add('now');
    if (day === first) button.style.gridColumn = ((app.dateParts(first).weekday + 6) % 7) + 1;
    return button;
  }

  app.renderCalendar = () => {
    const { view } = app.state;
    const [first, end] = app.monthRange(view.year, view.month);
    setText('month', app.monthTitle(view));
    byId('grid').replaceChildren(...Array.from({ length: end - first }, (_, i) => dayButton(first + i, first)));
  };

  app.renderNextPhases = () => {
    const moment = app.momentOf(app.state.selected);
    const phases = [0, 90, 180, 270]
      .map((angle) => ({ angle, time: app.nextElongation(angle, moment) }))
      .sort((a, b) => a.time - b.time);
    byId('next').replaceChildren(
      ...phases.map(({ angle, time }) =>
        el(
          'li',
          {},
          app.moonIcon(angle),
          el(
            'div',
            {},
            el('b', {}, MAIN_PHASES[angle]),
            el('span', {}, `${app.fullDate(app.dayOf(time))}, saat ${app.clock(time)}`),
          ),
        ),
      ),
    );
  };

  app.renderGuide = () => {
    const examples = [
      [55, 'Sağ tərəf işıqlıdırsa', 'Ay böyüyür. Onu axşam, gün batandan sonra axtar.'],
      [305, 'Sol tərəf işıqlıdırsa', 'Ay kiçilir. Onu səhərə yaxın, gün çıxmamış axtar.'],
    ];
    byId('pair').replaceChildren(
      ...examples.map(([angle, title, text]) =>
        el('div', {}, app.moonIcon(angle), el('p', {}, el('b', {}, title), text)),
      ),
    );
  };

  function shiftMonth(step) {
    const { view } = app.state;
    const [first] = app.monthRange(view.year, view.month + step);
    if (first < MIN_DAY || first > MAX_DAY) return;
    app.showMonthOf(first);
    app.renderCalendar();
    app.renderPrayerTable();
  }

  app.bindCalendar = () => {
    byId('prev').addEventListener('click', () => shiftMonth(-1));
    byId('fwd').addEventListener('click', () => shiftMonth(1));
    byId('grid').addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      app.selectDay(Number(button.dataset.day));
      byId('grid').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    });
    byId('date').addEventListener('change', (event) => {
      const day = app.parseDay(event.target.value);
      if (Number.isInteger(day)) app.selectDay(day);
    });
  };
})(window.MoonApp);
