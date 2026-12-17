(() => {
  'use strict';

  // Lit edge, coat, deep shadow, scarf.
  const palette = {
    wood:     ['#ff8661', '#da3734', '#76162b', '#21405a'],
    fish:     ['#76dbff', '#1683cb', '#17376d', '#dd5931'],
    garden:   ['#ffdc74', '#e79122', '#93461c', '#29846b'],
    engineer: ['#5be6cf', '#14848a', '#103956', '#e0752e']
  };
  const ink = '#252338', leather = '#633c32', fur = '#fff5d6';
  const outlines = new Map();

  // All coordinates are in a 100-unit rig. Only static outlines enter the cache.
  function path(d) {
    if (!outlines.has(d)) outlines.set(d, new Path2D(d));
    return outlines.get(d);
  }

  window.drawVillager = function drawVillager(ctx, x, y, height, phase, kind, direction = 1, walking = true) {
    const [light, coat, shade, scarf] = palette[kind] || palette.wood;
    const stride = walking ? Math.cos(phase) : 0;
    const lift = walking ? Math.sin(phase) : 0;
    const bob = walking ? 2.8 * stride * stride : 0.65 * (1 + Math.cos(phase));

    function gradient(x0, y0, x1, y1, ...colors) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      return g;
    }
    function shape(d, fill, stroke = ink, width = 1.5) {
      const p = path(d);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
      }
      if (stroke) {
        ctx.lineWidth = width;
        ctx.strokeStyle = stroke;
        ctx.stroke(p);
      }
    }
    function oval(cx, cy, rx, ry, fill, border, width = 1.5) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (border) {
        ctx.lineWidth = width;
        ctx.strokeStyle = border;
        ctx.stroke();
      }
    }
    function limb(ax, ay, bx, by, cx, cy, width, color) {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.lineTo(cx, cy);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale((direction < 0 ? -height : height) / 100, height / 100);
    ctx.translate(0, -100);
    ctx.lineCap = ctx.lineJoin = 'round';

    const shadow = ctx.createRadialGradient(-4, 0, 1, -4, 0, 31);
    shadow.addColorStop(0, '#1c173479');
    shadow.addColorStop(1, '#2c3e7700');
    ctx.save();
    ctx.translate(0, 98);
    ctx.scale(1, 0.28);
    oval(-4, 0, 31, 31, shadow);
    ctx.restore();

    // Opposite gait phases. The front knee folds as the boot lifts on the return swing.
    for (const side of [-1, 1]) {
      const swing = Math.max(0, -side * lift);
      const hip = -side * (walking ? 2.5 : 6);
      const ankle = hip + side * 14 * stride;
      const sole = 98 - 10 * swing + side * 1.2;
      const knee = (hip + ankle) / 2 + 3 + 6 * swing;
      const kneeY = (sole + 60 + bob) / 2;
      const contact = 1 - swing;
      if (contact) oval(ankle + 2, sole, 12 * contact, 2.7 * contact, '#1b163d53');
      limb(hip, 67 + bob, knee, kneeY, ankle, sole - 8, 14, ink);
      limb(hip, 67 + bob, knee, kneeY, ankle, sole - 8, 11, side < 0 ? '#2c293c' : '#444864');
      ctx.save();
      ctx.translate(ankle, sole - 7);
      ctx.rotate(-0.22 * stride * side + 0.24 * swing);
      shape('M-7 -7H6L7 -2Q15 -2 14 5Q5 8 -8 6Z', side < 0 ? '#432c30' : leather);
      shape('M-8 4Q3 6 14 3V7Q2 9 -8 7Z', ink, null);
      shape('M-8 -8Q-1 -6 7 -8V-4Q0 -2 -8 -4Z', side < 0 ? '#ac9f99' : '#f4ddba', ink, 1);
      oval(9, 0, 3, 1, '#c58558');
      ctx.restore();
    }

    ctx.translate(0, bob);
    const wool = gradient(-20, 38, 13, 68, light, coat, shade);
    const fleece = gradient(0, 7, -8, 46, '#fffef4', fur, '#b49790');
    const brass = gradient(-5, 0, 9, 2, '#96512a', '#ffe292', '#bd7026');
    const lantern = kind === 'engineer';
    // Far sleeve and satchel.
    limb(10, 49, 21, 56, 32, 51, 14, ink);
    limb(10, 49, 21, 56, 32, 51, 11, gradient(18, 47, 19, 61, light, coat, shade));
    if (lantern) oval(27, 53, 4, 6.5, fleece, ink, 1);
    shape('M-21 42Q-30 39 -32 45L-35 62Q-35 67 -29 68L-17 70L-14 43Z',
      gradient(-32, 42, -28, 67, '#d79559', '#8b4f35', '#4a2d2a'));
    shape('M-32 47L-19 50M-34 57L-20 60', null, '#573930', 2.3);
    shape('M-27 47L-28 52L-25 53L-24 48Z', '#ffc568', ink, 1);
    shape('M-12 39Q0 35 12 42C20 47 17 59 22 71Q6 80 -21 74Q-18 45 -12 39Z', wool);
    shape('M13 49Q12 63 16 72', null, light, 1.7);
    shape('M-20 68Q2 74 21 66L23 73Q7 81 -22 75Z', gradient(12, 68, 12, 77, '#eecfa9', fur, '#bc9590'));
    shape('M-19 60Q0 65 18 60L19 65Q2 71 -19 65Z', leather, ink, 1);
    shape('M7 62H14V67H7Z', '#ffcb57', ink, 1);
    shape('M-15 39Q2 45 19 37L21 45Q9 53 -14 47Z', scarf);

    // Fur-lined hood, swept fringe and round cheeks.
    ctx.save();
    ctx.translate(1 + 0.8 * lift, 0);
    ctx.rotate(0.025 * lift);
    shape('M-12 45Q-29 39 -26 20Q-23 1 -2 1Q20 0 23 20Q25 42 10 43Z', wool);
    shape('M-24 19Q-21 6 -5 4', null, light, 2);
    shape('M-22 30Q-27 16 -18 8Q-20 26 -12 31Q-8 35 -10 41Q-18 39 -22 30Z', shade + '77', null);
    shape('M-21 12Q-15 2 -2 3', null, '#ffffff9e', 2.3);
    shape('M-10 38Q-18 34 -15 28Q-20 23 -15 18Q-17 11 -9 10Q-7 4 0 6Q6 0 12 5Q20 3 22 11Q30 13 27 21Q32 25 28 30Q30 37 24 38Q22 44 14 43Q9 47 4 44Q-5 47 -10 38Z', fleece, '#654446');
    oval(6, 26, 19, 17, '#60382a');
    shape('M-5 25Q-3 13 15 13Q25 17 24 30Q28 37 16 41Q0 44 -5 32Z',
      gradient(13, 21, 6, 42, '#ffdbac', '#fcb782', '#c67156'), '#69372e', 1);
    oval(-5, 30, 3.4, 4, '#eb9467');
    shape('M-9 30Q-14 13 3 10Q19 6 25 21L15 17L18 21Q9 20 6 16Q5 22 -1 22L-3 31Z',
      gradient(4, 11, 5, 26, '#9f5c31', '#402533'), '#4b2930', 1);
    if (kind === 'wood') {
      shape('M-4 30Q2 38 10 34L16 38L23 33Q21 47 13 45Q1 46 -4 30Z', '#6f3e2c', null);
      shape('M6 35Q10 31 15 33Q19 31 22 35Q19 37 15 35Q10 37 6 35Z', '#542e25', null);
    } else if (kind === 'garden') {
      shape('M-4 25Q-6 34 0 35Q-3 39 2 43Q-8 45 -8 35Z', '#854122', '#502632', 1);
      oval(-5, 42, 3, 2, scarf);
    }
    if (lantern) {
      shape('M-24 18Q-5 13 21 14', null, leather, 5);
      for (const gx of [3, 17]) {
        oval(gx, 14, 6.8, 6.5, '#b67532', ink);
        oval(gx, 14, 4.8, 4.5, '#21495d', '#ffe48f', 1.1);
        oval(gx - 1, 12, 2.5, 1, '#99f0ff');
      }
    }
    for (const ex of [6, 20]) {
      oval(ex, 28, 2.1, 3, ink);
      oval(ex + 0.6, 27, 0.8, 1, '#fff');
      oval(ex - 1, 33, 3.6, 1.8, '#f48766');
    }
    oval(15, 32, 2.3, 1.7, '#dd7850');
    shape('M3 24Q5 22 8 23M18 23Q20 22 22 24M11 35Q14 38 17 35', null, '#653327', 1.3);
    ctx.restore();

    ctx.save();
    ctx.translate(0, 0.6 * lift);
    if (lantern) {
      ctx.translate(33, 51);
      ctx.rotate(0.14 * stride);
      const glow = ctx.createRadialGradient(0, 14, 2, 0, 14, 23);
      glow.addColorStop(0, '#ffb21abd');
      glow.addColorStop(1, '#ffa51f00');
      oval(0, 14, 23, 23, glow);
      shape('M-5 8Q0 -6 5 8', null, ink, 2);
      shape('M-7 9H7L6 22H-6Z', '#fff995', '#6c351b', 2);
      shape('M-8 9L-4 4H4L8 9ZM-8 21H8V25H-8Z', brass);
      oval(0, 15, 3, 5, '#fff');
      oval(0, -1, 6, 5.5, leather, ink);
    } else if (kind === 'wood') {
      for (const [lx, ly] of [[18, 60], [8, 57], [13, 48]]) {
        ctx.save();
        ctx.translate(lx, ly);
        shape('M-1 -6L21 -11Q28 -11 26 -1L2 6Z',
          gradient(10, -8, 12, 4, '#d48440', '#84402a', '#502632'));
        shape('M5 -4L20 -8', null, '#ffb654', 1.3);
        oval(0, 0, 6, 6.2, '#f6b964', '#552d2a');
        oval(0, 0, 3.1, 3.1, '#d0803f', '#ffdc8b', 1);
        ctx.restore();
      }
    } else {
      if (kind === 'garden') {
        shape('M21 56Q8 45 17 36Q25 41 21 56Z', '#94cd47', '#2d5631');
        shape('M22 54Q21 34 38 34Q38 47 22 54ZM22 55Q31 42 44 47Q33 57 22 55Z',
          gradient(27, 35, 32, 54, '#ddf360', '#58ad3a', '#16543e'), '#235739');
        shape('M22 55L34 39', null, '#afde5d', 1.2);
      } else {
        shape('M8 56Q10 40 24 45L34 49L42 42L41 55Z',
          gradient(16, 45, 16, 56, '#14618a', '#a0f3ff', '#fff5d7'));
        oval(16, 49, 2, 2, ink);
      }
      shape('M4 53Q17 55 39 51L35 66Q16 72 8 67Z',
        gradient(14, 52, 17, 68, '#ffbb62', '#ab5933', '#603326'));
      shape('M10 61L36 58M12 65L35 62M16 57L17 68M28 56L27 67', null, '#ebaa5f', 1.5);
    }
    ctx.restore();

    // Visible arm either counter-swings with the legs or supports the load.
    const handX = lantern ? -13 + stride * 12 : 3;
    const handY = lantern ? 65 - 3 * stride * stride : 61 + 0.6 * lift;
    const elbowX = lantern ? -16 + stride * 6 : -14;
    limb(-13, 49, elbowX, 58, handX, handY, 16, ink);
    limb(-13, 49, elbowX, 58, handX, handY, 13, gradient(-15, 44, -15, 66, light, coat, shade));
    oval(handX - (lantern ? 1 : 6), handY - (lantern ? 4 : 1), 5, 6.6, fleece, ink, 1);
    oval(handX, handY, 6.4, 6, leather, ink);
    oval(handX + 1, handY - 4, 3.6, 2.4, '#ae7045');
    ctx.restore();
  };
})();
