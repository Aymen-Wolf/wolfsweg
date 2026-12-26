/* Prayer times (astronomical calculation). Fajr 18°, Isha 17° (Algerian ministry angles), Asr: shadow = 1 (Maliki/jumhur). */
window.Prayer = (function () {
  const D = Math.PI / 180, dsin = d => Math.sin(d * D), dcos = d => Math.cos(d * D), dtan = d => Math.tan(d * D),
    darcsin = x => Math.asin(x) / D, darccos = x => Math.acos(x) / D, darctan2 = (y, x) => Math.atan2(y, x) / D, darccot = x => Math.atan(1 / x) / D,
    fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a };
  function sun(jd) {
    const d = jd - 2451545.0, g = fix(357.529 + 0.98560028 * d, 360), q = fix(280.459 + 0.98564736 * d, 360),
      L = fix(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g), 360), e = 23.439 - 0.00000036 * d,
      RA = fix(darctan2(dcos(e) * dsin(L), dcos(L)) / 15, 24);
    return { decl: darcsin(dsin(e) * dsin(L)), eqt: q / 15 - RA };
  }
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12 } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 }
  function times(date, lat, lng, tz, o) {
    o = Object.assign({ fajr: 18, isha: 17, asr: 1 }, o || {});
    const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
    const mid = t => { const s = sun(jd + t); return fix(12 - s.eqt, 24) };
    const ang = (a, t, ccw) => { const s = sun(jd + t), z = mid(t), v = darccos((-dsin(a) - dsin(s.decl) * dsin(lat)) / (dcos(s.decl) * dcos(lat))) / 15; return z + (ccw ? -v : v) };
    const asrT = (f, t) => { const s = sun(jd + t), a = -darccot(f + dtan(Math.abs(lat - s.decl))); return ang(a, t) };
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
    for (let i = 0; i < 2; i++) {
      const p = k => t[k] / 24;
      t = { fajr: ang(o.fajr, p('fajr'), 1), sunrise: ang(0.833, p('sunrise'), 1), dhuhr: mid(p('dhuhr')), asr: asrT(o.asr, p('asr')), maghrib: ang(0.833, p('maghrib')), isha: ang(o.isha, p('isha')) };
    }
    const adj = tz - lng / 15, r = {};
    for (const k in t) r[k] = t[k] + adj;
    return r;
  }
  function fmt(h) { if (!isFinite(h)) return '--:--'; h = fix(h + 0.5 / 60, 24); const H = Math.floor(h), M = Math.floor((h - H) * 60); return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0') }
  return { times, fmt };
})();
