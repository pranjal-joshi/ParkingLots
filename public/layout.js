// Ground floor parking plan, drawn north-up. Units are arbitrary SVG units.
// Derived from the printed "Ground Floor Parking Plan".
(function () {
  const lots = [];      // {id, x, y, w, h}
  const blocks = [];    // non-parking areas {label, x, y, w, h, kind}
  const labels = [];    // driveway labels {text, x, y, rotate}

  // Left column O-1 (bottom) .. O-20 (top)
  const colTop = 100, colBottom = 1100;
  let h = (colBottom - colTop) / 20;
  for (let i = 0; i < 20; i++) lots.push({ id: 'O-' + (20 - i), x: 0, y: colTop + i * h, w: 90, h });
  // Top row O-21 .. O-34 (left to right)
  const rowL = 100, rowR = 960;
  let w = (rowR - rowL) / 14;
  for (let i = 0; i < 14; i++) lots.push({ id: 'O-' + (21 + i), x: rowL + i * w, y: 0, w, h: 90 });
  // Right column O-35 (top) .. O-53 (bottom)
  h = (colBottom - colTop) / 19;
  for (let i = 0; i < 19; i++) lots.push({ id: 'O-' + (35 + i), x: 970, y: colTop + i * h, w: 90, h });

  blocks.push({ label: 'Waste', x: 0, y: 0, w: 90, h: 90, kind: 'svc' });
  blocks.push({ label: 'STP', x: 970, y: 0, w: 90, h: 90, kind: 'svc' });

  // Covered lots inside the building footprint
  const L = 220, R = 840, LW = 65, CORE = 100;
  function splitRow(y, hh, left, right, coreLabel) {
    left.forEach((id, i) => lots.push({ id, x: L + i * LW, y, w: LW, h: hh }));
    if (coreLabel) blocks.push({ label: coreLabel, x: L + 4 * LW, y, w: CORE, h: hh, kind: 'core' });
    right.forEach((id, i) => lots.push({ id, x: L + 4 * LW + CORE + i * LW, y, w: LW, h: hh }));
  }
  function fullRow(y, hh, ids) {
    const ww = (R - L) / ids.length;
    ids.forEach((id, i) => lots.push({ id, x: L + i * ww, y, w: ww, h: hh }));
  }
  const C = n => n.map(k => 'C-' + k);
  // Wing 1 (north)
  splitRow(200, 90, C([51, 50, 49, 48]), C([47, 46, 45, 44]), 'Stairs');
  splitRow(295, 90, C([43, 42, 41, 40]), C([39, 38, 37, 36]), 'Lift');
  // Wing 2 (middle)
  fullRow(475, 90, C([35, 34, 33, 32, 31, 30, 29, 28, 27]));
  blocks.push({ label: 'Lobby', x: L, y: 570, w: 4 * LW + 60, h: 60, kind: 'core' });
  blocks.push({ label: 'Lift · WC · Meters', x: L + 4 * LW + 60, y: 570, w: 220, h: 60, kind: 'core' });
  lots.push({ id: 'C-26', x: L + 4 * LW + 280, y: 570, w: R - (L + 4 * LW + 280), h: 60 });
  fullRow(635, 90, C([25, 24, 23, 22, 21, 20, 19, 18, 17]));
  // Wing 3 (south)
  splitRow(815, 90, C([16, 15, 14, 13]), C([12, 11, 10, 9]), 'Lift');
  splitRow(910, 90, C([8, 7, 6, 5]), C([4, 3, 2, 1]), 'Pump');

  labels.push({ text: 'DRIVEWAY', x: 530, y: 150 });
  labels.push({ text: 'DRIVEWAY', x: 530, y: 435 });
  labels.push({ text: 'DRIVEWAY', x: 530, y: 775 });
  labels.push({ text: 'DRIVEWAY', x: 530, y: 1055 });
  labels.push({ text: 'DRIVEWAY', x: 155, y: 600, rotate: -90 });
  labels.push({ text: 'ENTRANCE ⇩', x: 915, y: 600, rotate: 90, strong: true });

  window.PARKING_LAYOUT = { lots, blocks, labels, width: 1060, height: 1100 };
})();
