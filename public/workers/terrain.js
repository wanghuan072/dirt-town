function mix(a, b, t) { return a + (b - a) * t; }
function random(x, y, seed) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1664525);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, seed) {
  const X = Math.floor(x), Y = Math.floor(y);
  const dx = x - X, dy = y - Y;
  const u = dx * dx * (3 - 2 * dx), v = dy * dy * (3 - 2 * dy);
  return mix(mix(random(X, Y, seed), random(X + 1, Y, seed), u),
    mix(random(X, Y + 1, seed), random(X + 1, Y + 1, seed), u), v);
}
self.onmessage = ({data: {size, seed, type, roughness, detail, smoothing}}) => {
  const pixels = new Uint8Array(size * size);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = col / (size - 1), y = row / (size - 1);
      const radius = Math.hypot(x - .5, y - .5);
      const wobble = noise(x * 4, y * 4, seed) - .5;
      const channel = Math.abs(y - .5 + wobble * .27);
      let base;
      switch (type) {
        case 'Mountain': base = 1 - Math.min(1, radius * 1.55); break;
        case 'Valley': base = Math.min(.9, channel * 1.85); break;
        case 'Quarry': base = Math.floor(Math.min(.92, radius * 1.5) * 7) / 7; break;
        case 'Dunes': base = .4 + Math.sin(x * 27 + y * 10 + wobble * 5) * .25; break;
        case 'Island': base = Math.max(0, .95 - radius * 1.85); break;
        default: base = .32 + wobble * .2;
      }
      let texture = 0;
      for (let octave = 0; octave < detail; octave++) {
        const frequency = 3 * 2 ** octave;
        texture += (noise(x * frequency, y * frequency, seed + octave * 79) - .5) / (1 + octave + smoothing * octave);
      }
      pixels[row * size + col] = Math.round(255 * Math.max(0, Math.min(1, base + texture * roughness)));
    }
  }
  self.postMessage(pixels, [pixels.buffer]);
};
