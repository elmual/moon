(function (app) {
  'use strict';

  const { RAD } = app;
  const SIZE = 480;

  // Uzunluq, enlik, radius (dərəcə): Ay dənizlərinin real yerləri
  const SEAS = [
    [-17, 34, 17],
    [18, 27, 11],
    [31, 8, 13],
    [59, 17, 7],
    [51, -6, 11],
    [35, -15, 6],
    [-38, -23, 7],
    [-17, -20, 11],
    [-55, 20, 18],
    [-50, 2, 15],
    [-28, -8, 12],
    [3, 13, 5],
    [-5, 56, 6],
    [25, 57, 5],
  ];
  // Uzunluq, enlik, radius, şüaların parlaqlığı (mənfi: tünd krater)
  const CRATERS = [
    [-11, -43, 2.6, 30],
    [-20, 10, 2, 13],
    [-38, 8, 1.3, 8],
    [-47, 24, 1.2, 6],
    [61, -9, 1.6, 0],
    [-9, 51, 1.8, -14],
  ];

  const clamp = (value) => Math.max(0, Math.min(1, value));

  function createNoise(seed) {
    const hash = (x, y) => {
      let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed) | 0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    return (x, y, period) => {
      const column = Math.floor(x);
      const row = Math.floor(y);
      const fx = x - column;
      const fy = y - row;
      const u = fx * fx * (3 - 2 * fx);
      const v = fy * fy * (3 - 2 * fy);
      const wrap = (k) => (period ? ((k % period) + period) % period : k);
      const a = hash(wrap(column), row);
      const b = hash(wrap(column + 1), row);
      const c = hash(wrap(column), row + 1);
      const d = hash(wrap(column + 1), row + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  }

  const noise = createNoise(7);

  function layeredNoise(x, y, period) {
    let sum = 0;
    let amplitude = 0.5;
    for (let i = 0; i < 5; i++) {
      sum += amplitude * noise(x, y, period);
      x *= 2;
      y *= 2;
      period *= 2;
      amplitude /= 2;
    }
    return sum;
  }

  const toSphere = ([longitude, latitude, radius, rays]) => ({
    x: Math.cos(latitude * RAD) * Math.sin(longitude * RAD),
    y: Math.sin(latitude * RAD),
    z: Math.cos(latitude * RAD) * Math.cos(longitude * RAD),
    radius: radius * RAD,
    rays,
  });

  function createSurface() {
    const surface = new Float32Array(SIZE * SIZE);
    const seas = SEAS.map(toSphere);
    const craters = CRATERS.map(toSphere);
    for (let row = 0; row < SIZE; row++) {
      for (let column = 0; column < SIZE; column++) {
        const x = ((column + 0.5) / SIZE) * 2 - 1;
        const y = 1 - ((row + 0.5) / SIZE) * 2;
        const squared = x * x + y * y;
        if (squared > 1) continue;
        const z = Math.sqrt(1 - squared);
        const distance = (spot) => Math.acos(Math.min(1, x * spot.x + y * spot.y + z * spot.z));
        const coarse = layeredNoise(x * 5 + 20, y * 5 + 20, 0);
        const fine = layeredNoise(x * 22 + 90, y * 22 + 90, 0);

        let darkness = 0;
        for (const sea of seas) {
          const edge = distance(sea) / sea.radius + (coarse - 0.48) * 1.1;
          darkness = Math.max(darkness, clamp((1.12 - edge) / 0.35));
        }
        let brightness = 222 + (fine - 0.48) * 60 - darkness * 78;
        for (const crater of craters) {
          const away = distance(crater);
          if (crater.rays > 0) {
            const angle = Math.atan2(y - crater.y, x - crater.x);
            brightness += crater.rays * Math.exp(-away * 4) * (0.35 + noise(angle * 7 + 50, 3, 0));
          }
          if (away < crater.radius) {
            brightness += (crater.rays < 0 ? -45 : 18) * (1 - (away / crater.radius) * 0.4);
          }
        }
        surface[row * SIZE + column] = brightness;
      }
    }
    return surface;
  }

  const context = app.byId('disc').getContext('2d');
  const image = context.createImageData(SIZE, SIZE);
  const surface = createSurface();

  function drawMoon(angle) {
    const lightX = Math.sin(angle * RAD);
    const lightZ = -Math.cos(angle * RAD);
    const pixels = image.data;
    for (let row = 0; row < SIZE; row++) {
      for (let column = 0; column < SIZE; column++) {
        const index = row * SIZE + column;
        const offset = index * 4;
        const x = ((column + 0.5) / SIZE) * 2 - 1;
        const y = 1 - ((row + 0.5) / SIZE) * 2;
        const squared = x * x + y * y;
        if (squared > 1) {
          pixels[offset + 3] = 0;
          continue;
        }
        const facing = x * lightX + Math.sqrt(1 - squared) * lightZ;
        const light = Math.pow(clamp((facing + 0.02) / 0.55), 0.6);
        const shade = 1 - light;
        const brightness = surface[index];
        pixels[offset] = brightness * light * 1.06 + (12 + brightness * 0.07) * shade;
        pixels[offset + 1] = brightness * light + (52 + brightness * 0.08) * shade;
        pixels[offset + 2] = brightness * light * 0.87 + (66 + brightness * 0.08) * shade;
        pixels[offset + 3] = Math.min(1, ((1 - Math.sqrt(squared)) * SIZE) / 3) * 255;
      }
    }
    context.putImageData(image, 0, 0);
  }

  function moonIcon(angle) {
    const waxing = angle <= 180;
    const terminator = Math.cos((waxing ? angle : 360 - angle) * RAD);
    const radius = Math.abs(20 * terminator).toFixed(2);
    const lit = {
      fill: '#f3ead2',
      d: `M0-20A20 20 0 0 1 0 20A${radius} 20 0 0 ${terminator > 0 ? 0 : 1} 0-20z`,
    };
    if (!waxing) lit.transform = 'scale(-1 1)';
    return app.svg(
      'svg',
      { viewBox: '-22 -22 44 44', 'aria-hidden': 'true' },
      app.svg('circle', { r: 20, fill: '#2f6470' }),
      app.svg('path', lit),
    );
  }

  Object.assign(app, { clamp, noise, layeredNoise, drawMoon, moonIcon });
})(window.MoonApp);
