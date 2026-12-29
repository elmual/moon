(function (app) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function fill(node, attributes, children) {
    for (const [name, value] of Object.entries(attributes || {})) node.setAttribute(name, value);
    node.append(...children);
    return node;
  }

  app.byId = (id) => document.getElementById(id);
  app.setText = (id, text) => {
    app.byId(id).textContent = text;
  };
  app.el = (tag, attributes, ...children) => fill(document.createElement(tag), attributes, children);
  app.svg = (tag, attributes, ...children) => fill(document.createElementNS(SVG_NS, tag), attributes, children);

  app.fillSelect = (id, options) => {
    app.byId(id).replaceChildren(...options.map(([value, text]) => app.el('option', { value }, text)));
  };

  app.fillFacts = (id, rows) => {
    app
      .byId(id)
      .replaceChildren(
        ...rows.map(([term, text, active]) =>
          app.el('div', active ? { class: 'on' } : {}, app.el('dt', {}, term), app.el('dd', {}, text)),
        ),
      );
  };
})(window.MoonApp);
