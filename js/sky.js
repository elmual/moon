(function (app) {
  'use strict';

  const { clamp, noise, layeredNoise } = app;
  const CLOUD_WIDTH = 640;
  const CLOUD_HEIGHT = 240;
  const STAR_COUNT = 80;

  function cloudTexture(layer) {
    const canvas = document.createElement('canvas');
    canvas.width = CLOUD_WIDTH;
    canvas.height = CLOUD_HEIGHT;
    const context = canvas.getContext('2d');
    const image = context.createImageData(CLOUD_WIDTH, CLOUD_HEIGHT);
    const pixels = image.data;
    for (let row = 0; row < CLOUD_HEIGHT; row++) {
      for (let column = 0; column < CLOUD_WIDTH; column++) {
        const offset = (row * CLOUD_WIDTH + column) * 4;
        const x = (column / CLOUD_WIDTH) * 5;
        const y = (row / CLOUD_HEIGHT) * 4 + layer * 31;
        const band = Math.sin((row / CLOUD_HEIGHT) * Math.PI);
        const density = layeredNoise(x, y, 5);
        const alpha = clamp((density - 0.7 + band * 0.27) / 0.22);
        const light = clamp(0.75 + (density - layeredNoise(x, y + 0.25, 5)) * 3);
        pixels[offset] = 120 + 100 * light;
        pixels[offset + 1] = 165 + 65 * light;
        pixels[offset + 2] = 172 + 55 * light;
        pixels[offset + 3] = 255 * alpha * alpha * (3 - 2 * alpha) * band * 0.92;
      }
    }
    context.putImageData(image, 0, 0);
    return canvas.toDataURL();
  }

  function star(index) {
    return app.svg('circle', {
      cx: `${(noise(index * 3.7, 9, 0) * 130 - 15).toFixed(1)}%`,
      cy: `${(noise(index * 5.3, 40, 0) * 62).toFixed(1)}%`,
      r: (0.6 + noise(index, 70, 0) * 1.1).toFixed(1),
      fill: '#f3ead2',
      opacity: (0.3 + noise(index, 80, 0) * 0.6).toFixed(2),
    });
  }

  app.drawSky = () => {
    [...app.byId('clouds').children].forEach((cloud, layer) => {
      cloud.style.backgroundImage = `url(${cloudTexture(layer)})`;
    });
    app.byId('stars').replaceChildren(...Array.from({ length: STAR_COUNT }, (_, index) => star(index)));
  };
})(window.MoonApp);
