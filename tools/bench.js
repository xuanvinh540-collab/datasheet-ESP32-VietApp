// chạy trong trang: so sánh tự đi dây trên vài bo thử
window.bench = (only) => {
  window.confirm = () => true; const C = PCB.cmd, out = [];
  const sets = [["ssd1306","st7789","mpu6050","hcsr04","button","led","R","buzzer","dht22","ws2812"],
                ["ssd1306","mpu6050","vl53l0x","dht22","button","button","led","led","R","R"],
                ["st7789","max98357a","inmp441","ws2812","servo","tb6612fng","button","ldr"]];
  sets.forEach((set, i) => [0, 1, 2].forEach(arr => { if (only && !only.includes(i + "/" + arr)) return;
    if (window.CAP) PCB.opt.timeCap = window.CAP; C.reset(); if (window.SP != null) PCB.S().spread = window.SP; for (const k of set) C.add(k); PCB.S().arr = arr; C.pack();
    const t0 = performance.now(); C.auto(); const S = PCB.S(), L = S.jumpers.map(j => Math.hypot(j.a[0] - j.b[0], j.a[1] - j.b[1]));
    const Pp = PCB.pads().filter(p => !p.jw && !p.hole), hd = Math.min(99, ...S.jumpers.flatMap(j => [j.a, j.b]).map(e => Math.min(...Pp.map(p => Math.hypot(p.x - e[0], p.y - e[1]))))), bad = S.jumpers.filter(j => { const dx = Math.abs(j.a[0] - j.b[0]), dy = Math.abs(j.a[1] - j.b[1]); return dx > 1e-6 && dy > 1e-6 && Math.abs(dx - dy) > 1e-6; }).length;
    const sg = []; S.traces.forEach(t => t.pts.forEach((p, k) => k && sg.push({ t, a: t.pts[k - 1], b: p }))); let ov = 0; for (let x = 0; x < sg.length; x++) for (let y = x + 1; y < sg.length; y++) { const s = sg[x], u = sg[y]; if (s.t === u.t || s.t.net !== u.t.net) continue; const dx = u.b[0] - u.a[0], dy = u.b[1] - u.a[1], l = Math.hypot(dx, dy); if (!l) continue; if ([s.a, s.b].every(p => { const t = ((p[0] - u.a[0]) * dx + (p[1] - u.a[1]) * dy) / l / l; return Math.abs((p[0] - u.a[0]) * dy - (p[1] - u.a[1]) * dx) / l < .3 && t > .01 && t < .99; })) ov++; }
    // chen chúc: lấy mẫu mỗi 1 mm dọc đường đồng, % điểm có đồng / chân khác mạng cách mép < 1,5 mm (không đủ chỗ nhét thêm 1 đường)
    let smp = 0, tight = 0; const PP = PCB.pads();
    for (const t of S.traces) for (let k = 1; k < t.pts.length; k++) { const a = t.pts[k - 1], b = t.pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < L; d += 1) { const x = a[0] + (b[0] - a[0]) * d / L, y = a[1] + (b[1] - a[1]) * d / L; smp++; const w = (t.w || (/^(GND|3V3|5V)$/.test(t.net) ? 1.5 : 1)) / 2;
      let g = 99; for (const u of S.traces) if (u.net !== t.net) for (let m = 1; m < u.pts.length; m++) { const p = u.pts[m - 1], q = u.pts[m], dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy, tt = l2 ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / l2)) : 0; g = Math.min(g, Math.hypot(x - p[0] - tt * dx, y - p[1] - tt * dy) - w - (u.w || (/^(GND|3V3|5V)$/.test(u.net) ? 1.5 : 1)) / 2); }
      for (const p of PP) if (p.net !== t.net) g = Math.min(g, Math.hypot(x - p.x, y - p.y) - w - (p.r || 1));
      if (g < 1.5) tight++; } }
    out.push({ b: i + "/" + arr, crowd: Math.round(100 * tight / Math.max(1, smp)), ov, hole: +hd.toFixed(2), skew: bad, rats: PCB.analyze().rats.length, drc: PCB.analyze().drc.length, jp: L.length, jpLen: Math.round(L.reduce((a, b) => a + b, 0)), jpMax: Math.round(Math.max(0, ...L)), ms: Math.round(performance.now() - t0) });
  }));
  const tot = k => out.reduce((a, o) => a + o[k], 0);
  return { crowd: Math.round(tot("crowd") / out.length), ov: tot("ov"), skew: tot("skew"), minHole: Math.min(...out.map(o => o.hole)), rats: tot("rats"), drc: tot("drc"), jp: tot("jp"), jpLen: tot("jpLen"), ms: tot("ms"), rows: out.map(o => Object.values(o).join(" ")) };
};
