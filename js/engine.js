(function (CM) {
  "use strict";

  const {
    CONFIG,
    hex2rgb,
    toHex,
    store
  } = CM;

  function createPaintField() {
    const COARSE = matchMedia("(pointer:coarse)").matches;
    const N = COARSE ? 336 : 480;
    const SC = N / 128;
    const NYM = Math.ceil(N * 1.9);
    const totalCells = N * NYM;
    const FA = new Float32Array(totalCells);
    const FR = new Float32Array(totalCells);
    const FG = new Float32Array(totalCells);
    const FB = new Float32Array(totalCells);
    const FH = new Float32Array(totalCells);
    const BA = new Float32Array(totalCells);
    const BR = new Float32Array(totalCells);
    const BG = new Float32Array(totalCells);
    const BB = new Float32Array(totalCells);
    const BH = new Float32Array(totalCells);
    const HC = new Float32Array(totalCells);
    const HT = new Float32Array(totalCells);
    const HV = new Float32Array(totalCells);
    const GX = new Float32Array(totalCells);
    const GY = new Float32Array(totalCells);
    const CR = new Float32Array(totalCells);
    const CG = new Float32Array(totalCells);
    const CB = new Float32Array(totalCells);
    const MASK = new Uint8Array(totalCells);
    const S5 = new Float32Array(5);
    const DR = [1e9, 1e9, -1e9, -1e9];
    const PB = [1e9, 1e9, -1e9, -1e9];
    const field2 = {
      COARSE,
      N,
      SC,
      NYM,
      NY: 256,
      dirty: true,
      full: true,
      paperFill: true,
      reachX: 1e9,
      reachY: 1e9,
      dabScale: 1,
      DR,
      PB,
      MASK,
      FA,
      FR,
      FG,
      FB,
      FH,
      HC,
      HT,
      HV,
      GX,
      GY,
      CR,
      CG,
      CB,
      markDirty(x0, y0, x1, y1) {
        field2.dirty = true;
        if (x0 < DR[0]) DR[0] = x0;
        if (y0 < DR[1]) DR[1] = y0;
        if (x1 > DR[2]) DR[2] = x1;
        if (y1 > DR[3]) DR[3] = y1;
      },
      markFull() {
        field2.dirty = true;
        field2.full = true;
      },
      growPB(x0, y0, x1, y1) {
        if (x0 < PB[0]) PB[0] = x0;
        if (y0 < PB[1]) PB[1] = y0;
        if (x1 > PB[2]) PB[2] = x1;
        if (y1 > PB[3]) PB[3] = y1;
      },
      ovalRX: () => N * 0.34,
      ovalRY: () => Math.min(N * 0.4, field2.NY * 0.4),
      ovalCX: () => N * 0.46,
      ovalCY: () => field2.NY * 0.46,
      outOval(x, y) {
        const u = (x - field2.ovalCX()) / field2.ovalRX();
        const v = (y - field2.ovalCY()) / field2.ovalRY();
        return u * u + v * v >= 1;
      },
      inCorner(x, y) {
        return x < 2 || y < 2 || x >= N - 2 || y >= field2.NY - 2;
      },
      noDrop(x, y, handedness) {
        if (handedness < 0) x = N - 1 - x;
        if (x >= field2.reachX || y >= field2.reachY) return true;
        const u = (x / N - 1) / 0.4;
        const v = (y / field2.NY - 1) / 0.42;
        return u * u + v * v < 1;
      },
      setMask() {
        MASK.fill(0);
        for (let y = 2; y < field2.NY - 2; y++) {
          for (let x = 2; x < N - 2; x++) {
            if (!field2.inCorner(x, y)) MASK[y * N + x] = 1;
          }
        }
      },
      clear() {
        FA.fill(0);
        FR.fill(0);
        FG.fill(0);
        FB.fill(0);
        FH.fill(0);
        PB[0] = PB[1] = 1e9;
        PB[2] = PB[3] = -1e9;
        field2.paperFill = true;
        field2.markFull();
      },
      snapshot(extra) {
        const L = N * field2.NY;
        return {
          a: FA.slice(0, L),
          r: FR.slice(0, L),
          g: FG.slice(0, L),
          b: FB.slice(0, L),
          h: FH.slice(0, L),
          ...extra
        };
      },
      restore(snap) {
        FA.fill(0);
        FA.set(snap.a);
        FR.set(snap.r);
        FG.set(snap.g);
        FB.set(snap.b);
        FH.set(snap.h);
        field2.markFull();
      },
      shiftRight(d, xa, xb) {
        xa = Math.max(1, xa);
        xb = Math.min(N - 2 - d, xb);
        const buffers = [FA, FR, FG, FB, FH];
        for (let y = 0; y < field2.NY; y++) {
          const o = y * N;
          for (const F of buffers) {
            for (let x = xb; x >= xa; x--) F[o + x + d] = F[o + x];
            for (let x = xa; x < xa + d; x++) F[o + x] = 0;
          }
        }
        field2.growPB(xa, 0, xb + d + 2, field2.NY);
        field2.markDirty(xa - 2, 0, xb + d + 3, field2.NY);
      },
      /**
       * Deposit a round 3D paint dab onto the field.
       */
      deposit(paint2, gx, gy) {
        const r = (11.5 + Math.random()) * SC * field2.dabScale;
        const ph = Math.random() * 6.28;
        const k1 = 0.012 + 0.01 * Math.random();
        const sw = Math.random() * 6.28;
        const ext = Math.ceil(r * 1.3);
        const yMin = Math.max(0, Math.floor(gy - ext));
        const yMax = Math.min(field2.NY, gy + ext);
        const xMin = Math.max(0, Math.floor(gx - ext));
        const xMax = Math.min(N, gx + ext);
        for (let y = yMin; y < yMax; y++) {
          for (let x = xMin; x < xMax; x++) {
            const i = y * N + x;
            if (!MASK[i]) continue;
            const dx = x + 0.5 - gx;
            const dy = y + 0.5 - gy;
            const d = Math.hypot(dx, dy);
            const ang = Math.atan2(dy, dx);
            const rr = r * (1 + k1 * Math.sin(ang * 3 + ph) + 6e-3 * Math.sin(ang * 5));
            if (d > rr) continue;
            const t2 = d / rr;
            const amt = Math.min(1, (rr - d) / (1.4 * SC)) * Math.pow(Math.max(0, 1 - Math.pow(t2, 3.2)), 0.42) * 1.55;
            const a0 = FA[i];
            const tot = a0 + amt;
            FR[i] = (a0 * FR[i] + amt * paint2.abs[0]) / tot;
            FG[i] = (a0 * FG[i] + amt * paint2.abs[1]) / tot;
            FB[i] = (a0 * FB[i] + amt * paint2.abs[2]) / tot;
            FA[i] = Math.min(1.9, tot);
            const dt = (t2 - 0.03 * Math.cos(ang - sw)) / 0.42;
            const pk = t2 / 0.11;
            FH[i] += (-1.25 * Math.exp(-dt * dt) + 0.32 * Math.exp(-pk * pk) + 0.02 * Math.sin(t2 * 12 + ang + sw) * (1 - t2)) * Math.min(1, amt * 1.5);
          }
        }
        field2.markDirty(gx - ext, gy - ext, gx + ext, gy + ext);
        field2.growPB(gx - ext, gy - ext, gx + ext, gy + ext);
      },
      /**
       * Find a clean, non-overlapping spot inside the central oval for a new dab.
       */
      pickSpot(pendingSpots, handedness) {
        const r0 = 12 * SC * field2.dabScale;
        const cx = field2.ovalCX();
        const cy = field2.ovalCY();
        const occAt = (gx, gy, rad) => {
          let s = 0;
          let n = 0;
          const st = Math.max(1, rad / 3);
          for (let y = -rad; y <= rad; y += st) {
            for (let x = -rad; x <= rad; x += st) {
              if (x * x + y * y > rad * rad) continue;
              const xx = Math.round(gx + x);
              const yy = Math.round(gy + y);
              if (xx < 0 || yy < 0 || xx >= N || yy >= field2.NY || !MASK[yy * N + xx]) {
                s += 1;
                n++;
                continue;
              }
              s += Math.min(1, FA[yy * N + xx]);
              n++;
            }
          }
          for (const p of pendingSpots) {
            const dd = Math.hypot(p[0] - gx, p[1] - gy);
            if (dd < r0 * 2) s += n * (1 - dd / (r0 * 2)) * 1.2;
          }
          return s / n;
        };
        const inside = (gx, gy) => {
          for (let k = 0; k < 16; k++) {
            const an = k * Math.PI / 8;
            const xx = gx + Math.cos(an) * r0 * 1.1;
            const yy = gy + Math.sin(an) * r0 * 1.1;
            if (field2.outOval(xx, yy) || field2.inCorner(xx, yy) || field2.noDrop(xx, yy, handedness)) {
              return false;
            }
          }
          return true;
        };
        let hasPaint = false;
        outer: for (let y = 0; y < field2.NY; y += 3) {
          for (let x = 0; x < N; x += 3) {
            if (FA[y * N + x] > 0.2) {
              hasPaint = true;
              break outer;
            }
          }
        }
        if (!hasPaint && !pendingSpots.length) {
          return [cx + (Math.random() - 0.5) * r0 * 0.3, cy + (Math.random() - 0.5) * r0 * 0.3];
        }
        let best = null;
        let bestScore = Infinity;
        const step = r0 * 0.25;
        const rx = field2.ovalRX();
        const ry = field2.ovalRY();
        for (let gy = cy - ry; gy <= cy + ry; gy += step) {
          for (let gx = cx - rx; gx <= cx + rx; gx += step) {
            if (!inside(gx, gy)) continue;
            const inner = occAt(gx, gy, r0 * 1.1);
            let ring = 0;
            for (let k = 0; k < 12; k++) {
              const an = k * Math.PI / 6;
              const px = gx + Math.cos(an) * r0 * 1.22;
              const py = gy + Math.sin(an) * r0 * 1.22;
              const xx = Math.round(px);
              const yy = Math.round(py);
              if (xx >= 0 && yy >= 0 && xx < N && yy < field2.NY) {
                ring += Math.min(1, FA[yy * N + xx]);
              }
              for (const p of pendingSpots) {
                if (Math.hypot(p[0] - px, p[1] - py) < r0) ring += 1;
              }
            }
            const score = (inner > 0.03 ? 100 + inner * 10 : 0) + Math.hypot(gx - cx, (gy - cy) * 1.1) / r0 * 0.9 + (gy - cy) / r0 * 0.35 - Math.min(ring, 4) * 0.25 + (ring < 1 && inner < 0.03 ? 0.6 : 0) + Math.random() * 0.3;
            if (score < bestScore) {
              bestScore = score;
              best = [gx, gy];
            }
          }
        }
        return best || [cx + (Math.random() - 0.5) * r0, cy + (Math.random() - 0.5) * r0];
      },
      /**
       * Smudge paint along a knife stroke segment while conserving total paint mass.
       */
      smudge(x0, y0, x1, y1, stirP, meanAbs, hasMean) {
        const rad = 11 * SC;
        const ya = Math.max(0, Math.floor(Math.min(y0, y1) - rad - 6));
        const yb = Math.min(field2.NY, Math.ceil(Math.max(y0, y1) + rad + 6));
        const s0 = ya * N;
        const s1 = yb * N;
        BA.set(FA.subarray(s0, s1), s0);
        BR.set(FR.subarray(s0, s1), s0);
        BG.set(FG.subarray(s0, s1), s0);
        BB.set(FB.subarray(s0, s1), s0);
        BH.set(FH.subarray(s0, s1), s0);
        const dx = x1 - x0;
        const dy = y1 - y0;
        let touched = 0;
        const sp = Math.min(1, stirP);
        const pull = hasMean && sp > 0.25 ? 0.07 * Math.pow((sp - 0.25) / 0.75, 1.3) : 0;
        const yMin = Math.max(1, Math.floor(y1 - rad));
        const yMax = Math.min(field2.NY - 2, Math.ceil(y1 + rad));
        const xMin = Math.max(1, Math.floor(x1 - rad));
        const xMax = Math.min(N - 2, Math.ceil(x1 + rad));
        for (let y = yMin; y <= yMax; y++) {
          for (let x = xMin; x <= xMax; x++) {
            const i = y * N + x;
            if (!MASK[i]) continue;
            const d = Math.hypot(x + 0.5 - x1, y + 0.5 - y1);
            if (d > rad) continue;
            let w = 1 - d / rad;
            w = w * w * 0.92;
            sampleBack(x + 0.5 - dx * 1.15, y + 0.5 - dy * 1.15);
            const n0 = i - 1, n1 = i + 1, n2 = i - N, n3 = i + N;
            const a1 = BA[n0], a2 = BA[n1], a3 = BA[n2], a4 = BA[n3];
            const na = a1 + a2 + a3 + a4;
            const nr = a1 * BR[n0] + a2 * BR[n1] + a3 * BR[n2] + a4 * BR[n3];
            const ng = a1 * BG[n0] + a2 * BG[n1] + a3 * BG[n2] + a4 * BG[n3];
            const nbb = a1 * BB[n0] + a2 * BB[n1] + a3 * BB[n2] + a4 * BB[n3];
            const bw = 0.12 * w;
            const sa = S5[0] * (1 - bw) + na / 4 * bw;
            const sr = S5[1] * (1 - bw) + nr / 4 * bw;
            const sg = S5[2] * (1 - bw) + ng / 4 * bw;
            const sb = S5[3] * (1 - bw) + nbb / 4 * bw;
            const a0 = BA[i];
            const na2 = a0 * (1 - w) + sa * w;
            if (na2 > 1e-4) {
              FR[i] = (a0 * BR[i] * (1 - w) + sr * w) / na2;
              FG[i] = (a0 * BG[i] * (1 - w) + sg * w) / na2;
              FB[i] = (a0 * BB[i] * (1 - w) + sb * w) / na2;
            }
            FA[i] = na2;
            const h = BH[i] * (1 - w) + S5[4] * w;
            FH[i] = h > 1.2 ? 1.2 : h < -0.6 ? -0.6 : h;
            if (pull > 0 && na2 > 0.05) {
              const q = pull * w;
              FR[i] += (meanAbs[0] - FR[i]) * q;
              FG[i] += (meanAbs[1] - FG[i]) * q;
              FB[i] += (meanAbs[2] - FB[i]) * q;
            }
            touched += a0 * w;
          }
        }
        let sbSum = 0;
        let saSum = 0;
        let swSum = 0;
        const yA = Math.max(1, Math.floor(y1 - rad - 2));
        const yB = Math.min(field2.NY - 2, Math.ceil(y1 + rad + 2));
        const xA = Math.max(1, Math.floor(x1 - rad - 2));
        const xB = Math.min(N - 2, Math.ceil(x1 + rad + 2));
        for (let y = yA; y <= yB; y++) {
          for (let x = xA; x <= xB; x++) {
            const i = y * N + x;
            if (!MASK[i]) continue;
            sbSum += BA[i];
            const a = FA[i] < 0 ? 0 : FA[i];
            FA[i] = a;
            saSum += a;
            const d = Math.hypot(x + 0.5 - x1, y + 0.5 - y1);
            if (d < rad) swSum += a * (1 - d / rad);
          }
        }
        const deficit = sbSum - saSum;
        if (swSum > 1e-3) {
          const k = deficit / swSum;
          for (let y = yA; y <= yB; y++) {
            for (let x = xA; x <= xB; x++) {
              const i = y * N + x;
              if (!MASK[i]) continue;
              const d = Math.hypot(x + 0.5 - x1, y + 0.5 - y1);
              if (d < rad) {
                FA[i] = Math.min(2.2, Math.max(0, FA[i] * (1 + k * (1 - d / rad))));
              }
            }
          }
        }
        field2.markDirty(x1 - rad - 3, y1 - rad - 3, x1 + rad + 3, y1 + rad + 3);
        if (touched > 0) field2.growPB(x1 - rad - 3, y1 - rad - 3, x1 + rad + 3, y1 + rad + 3);
        return touched;
      }
    };
    function sampleBack(x, y) {
      x -= 0.5;
      y -= 0.5;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const fx = x - x0;
      const fy = y - y0;
      S5[0] = S5[1] = S5[2] = S5[3] = S5[4] = 0;
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k < 2; k++) {
          const xx = x0 + k;
          const yy = y0 + j;
          if (xx < 0 || yy < 0 || xx >= N || yy >= field2.NY) continue;
          const w = (k ? fx : 1 - fx) * (j ? fy : 1 - fy);
          const i = yy * N + xx;
          const a = BA[i] * w;
          S5[0] += a;
          S5[1] += a * BR[i];
          S5[2] += a * BG[i];
          S5[3] += a * BB[i];
          S5[4] += BH[i] * w;
        }
      }
    }
    field2.setMask();
    return field2;
  }

  const LX = -0.42;
  const LY = -0.58;
  const LZ = 0.7;
  const SH = [0, 0, 0];
  function lightPx(r, g, b, nx, ny) {
    const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    const nX = nx * inv;
    const nY = ny * inv;
    const nZ = inv;
    const rx = 2 * nZ * nX;
    const ry = 2 * nZ * nY;
    let k1 = 1 - ((rx + 0.3) * (rx + 0.3) + (ry + 0.4) * (ry + 0.4)) * 16;
    k1 = k1 > 0 ? k1 * k1 * k1 : 0;
    let k1b = 1 - ((rx + 0.3) * (rx + 0.3) + (ry + 0.4) * (ry + 0.4)) * 4;
    k1b = k1b > 0 ? k1b * k1b : 0;
    let k2 = 1 - ((rx - 0.46) * (rx - 0.46) * 40 + (ry + 0.02) * (ry + 0.02) * 5);
    k2 = k2 > 0 ? k2 * k2 : 0;
    const dd = rx * rx + ry * ry;
    const ring = dd < 0.01 ? 0 : dd > 0.35 ? 1 : (dd - 0.01) / 0.34;
    const base = 0.8 + 0.3 * ring - 0.18 * Math.max(0, ry);
    const ndl = nX * LX + nY * LY + nZ * LZ;
    let tl = (ndl > 0 ? ndl : 0) / LZ;
    if (tl > 1) tl = 1 + (tl - 1) * 0.5;
    const diff = (0.42 + 0.62 * tl) / 1.04;
    const hl = 1.25 * k1 + 0.25 * k1b + 0.65 * k2;
    const f1 = 1 - nZ;
    const F = 0.04 + 0.96 * f1 * f1 * f1 * f1 * f1;
    const gl = hl * 0.68 + (F * base - 0.032) * 0.28;
    SH[0] = r * diff + gl;
    SH[1] = g * diff + gl;
    SH[2] = b * diff + gl;
    return SH;
  }
  function createRenderer(canvas, wrapEl2, boxEl2, field2) {
    const ctx = canvas.getContext("2d");
    const off = document.createElement("canvas");
    let UP = 2;
    const upCap = 3;
    off.width = field2.N * UP;
    off.height = field2.NY * UP;
    const octx = off.getContext("2d");
    let img = octx.createImageData(field2.N * UP, field2.NY * UP);
    const renderer2 = {
      CW: 300,
      CH: 300,
      cs: 1,
      S: 300,
      DPR: 1,
      gloss: true,
      settleFx: null,
      setGloss(on) {
        const next = !!on;
        if (renderer2.gloss === next) return;
        renderer2.gloss = next;
        renderer2.cancelSettle();
        field2.paperFill = true;
        field2.markFull();
      },
      cancelSettle() {
        if (renderer2.settleFx) {
          renderer2.settleFx = null;
          field2.markFull();
        }
      },
      layout(onReachUpdate) {
        renderer2.settleFx = null;
        const CW = Math.max(200, wrapEl2.clientWidth);
        let CH = Math.max(160, wrapEl2.clientHeight);
        const nny = Math.min(field2.NYM, Math.max(60, Math.round(field2.N * CH / CW)));
        CH = Math.round(CW * nny / field2.N);
        const DPR = Math.min(field2.COARSE ? 2 : 3, window.devicePixelRatio || 1);
        const nup = Math.max(2, Math.min(field2.COARSE ? 2 : upCap, Math.round(CW * DPR / field2.N)));
        if (nny !== field2.NY || nup !== UP) {
          if (nny !== field2.NY) {
            field2.NY = nny;
            field2.setMask();
          }
          UP = nup;
          off.width = field2.N * UP;
          off.height = field2.NY * UP;
          img = octx.createImageData(field2.N * UP, field2.NY * UP);
          field2.paperFill = true;
        }
        renderer2.CW = CW;
        renderer2.CH = CH;
        renderer2.DPR = DPR;
        renderer2.cs = CW / field2.N;
        renderer2.S = Math.min(CW, CH * 1.15);
        if (onReachUpdate) onReachUpdate();
        field2.setMask();
        canvas.style.width = CW + "px";
        canvas.style.height = CH + "px";
        canvas.width = Math.round(CW * DPR);
        canvas.height = Math.round(CH * DPR);
        boxEl2.style.width = CW + "px";
        boxEl2.style.height = CH + "px";
        field2.markFull();
      },
      /**
       * Smoothly cross-fade remaining streaks into the final mixed color over banded frames.
       */
      startSettle(meanAbs) {
        const snap = document.createElement("canvas");
        snap.width = canvas.width;
        snap.height = canvas.height;
        snap.getContext("2d").drawImage(canvas, 0, 0);
        const q = 1 - Math.pow(0.8, 18);
        const { N, NY, PB, FA, FR, FG, FB } = field2;
        const x0 = Math.max(0, Math.floor(PB[0]));
        const x1 = Math.min(N - 1, Math.ceil(PB[2]));
        const y0 = Math.max(0, Math.floor(PB[1]));
        const y1 = Math.min(NY - 1, Math.ceil(PB[3]));
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const i = y * N + x;
            if (FA[i] < 0.02) continue;
            FR[i] += (meanAbs[0] - FR[i]) * q;
            FG[i] += (meanAbs[1] - FG[i]) * q;
            FB[i] += (meanAbs[2] - FB[i]) * q;
          }
        }
        const nb = 8;
        const bands = [];
        for (let k = 0; k < nb; k++) {
          const a = y0 + Math.floor((y1 - y0 + 1) * k / nb);
          const b = y0 + Math.floor((y1 - y0 + 1) * (k + 1) / nb) - 1;
          bands.push([x0, a, x1, b]);
        }
        renderer2.settleFx = { snap, bands, k: 0, fade: 1 };
      },
      tickSettle() {
        const f = renderer2.settleFx;
        if (!f) return;
        if (f.k < f.bands.length) {
          const b = f.bands[f.k++];
          field2.markDirty(b[0], b[1], b[2], b[3]);
        } else {
          f.fade -= 1 / 14;
          field2.dirty = true;
          if (f.fade <= 0) renderer2.settleFx = null;
        }
      },
      render() {
        const {
          N,
          NY,
          SC,
          DR,
          PB,
          FA,
          FR,
          FG,
          FB,
          FH,
          HC,
          HT,
          HV,
          GX,
          GY,
          CR,
          CG,
          CB
        } = field2;
        const d = img.data;
        const OW = N * UP;
        const K = 1.35 * SC;
        const so = 1.5 * SC;
        const PAPER = CONFIG.paperRGB;
        const gloss = renderer2.gloss !== false;
        let filledAll = false;
        if (field2.paperFill) {
          field2.paperFill = false;
          const p0 = PAPER[0] * 255;
          const p1 = PAPER[1] * 255;
          const p2 = PAPER[2] * 255;
          for (let o = 0; o < d.length; o += 4) {
            d[o] = p0;
            d[o + 1] = p1;
            d[o + 2] = p2;
            d[o + 3] = 255;
          }
          field2.full = true;
          filledAll = true;
        }
        const pad = Math.ceil(so) + 4;
        let rx0, ry0, rx1, ry1;
        if (field2.full) {
          rx0 = Math.floor(PB[0]) - pad;
          ry0 = Math.floor(PB[1]) - pad;
          rx1 = Math.ceil(PB[2]) + pad;
          ry1 = Math.ceil(PB[3]) + pad;
        } else {
          rx0 = Math.floor(DR[0]) - pad;
          ry0 = Math.floor(DR[1]) - pad;
          rx1 = Math.ceil(DR[2]) + pad;
          ry1 = Math.ceil(DR[3]) + pad;
        }
        rx0 = Math.max(1, rx0);
        ry0 = Math.max(1, ry0);
        rx1 = Math.min(N - 3, rx1);
        ry1 = Math.min(NY - 3, ry1);
        field2.full = false;
        DR[0] = DR[1] = 1e9;
        DR[2] = DR[3] = -1e9;
        if (rx1 >= rx0 && ry1 >= ry0) {
          const clamp = (v, m, lo, hi) => Math.max(lo, Math.min(hi, v + m));
          if (gloss) {
            const a4 = clamp(rx0, -4, 0, N - 1);
            const b4 = clamp(rx1, 4, 0, N - 1);
            const c4 = clamp(ry0, -4, 0, NY - 1);
            const d4 = clamp(ry1, 4, 0, NY - 1);
            for (let y = c4; y <= d4; y++) {
              for (let x = a4; x <= b4; x++) {
                const i = y * N + x;
                const a = FA[i];
                const ha = a < 1 ? a * (2 - a) : 1 + (a - 1) * 0.45;
                HT[i] = ha + 0.34 * FH[i] * (a > 0.35 ? 1 : a / 0.35);
              }
            }
            const a3 = clamp(rx0, -3, 1, N - 2);
            const b3 = clamp(rx1, 3, 1, N - 2);
            const c3 = clamp(ry0, -3, 1, NY - 2);
            const d3 = clamp(ry1, 3, 1, NY - 2);
            for (let y = c4; y <= d4; y++) {
              for (let x = a3; x <= b3; x++) {
                const i = y * N + x;
                HC[i] = (HT[i - 1] + 2 * HT[i] + HT[i + 1]) * 0.25;
              }
            }
            for (let y = c3; y <= d3; y++) {
              for (let x = a3; x <= b3; x++) {
                const i = y * N + x;
                HV[i] = (HC[i - N] + 2 * HC[i] + HC[i + N]) * 0.25;
              }
            }
          }
          const a2 = clamp(rx0, -2, 1, N - 2);
          const b2 = clamp(rx1, 2, 1, N - 2);
          const c2 = clamp(ry0, -2, 1, NY - 2);
          const d2 = clamp(ry1, 2, 1, NY - 2);
          for (let y = c2; y <= d2; y++) {
            for (let x = a2; x <= b2; x++) {
              const i = y * N + x;
              if (gloss) {
                GX[i] = (HV[i - 1] - HV[i + 1]) * K;
                GY[i] = (HV[i - N] - HV[i + N]) * K;
              }
              CR[i] = Math.exp(-FR[i]);
              CG[i] = Math.exp(-FG[i]);
              CB[i] = Math.exp(-FB[i]);
            }
          }
          const P0 = PAPER[0];
          const P1 = PAPER[1];
          const P2 = PAPER[2];
          const X0 = rx0 * UP;
          const X1 = rx1 * UP + UP - 1;
          const Y0 = ry0 * UP;
          const Y1 = ry1 * UP + UP - 1;
          for (let Y = Y0; Y <= Y1; Y++) {
            const v = (Y + 0.5) / UP - 0.5;
            const y0 = v | 0;
            const fy = v - y0;
            const vs = v - so * 1.15;
            const ys = vs | 0;
            const fys = vs - ys;
            for (let X = X0; X <= X1; X++) {
              const u = (X + 0.5) / UP - 0.5;
              const x0 = u | 0;
              const fx = u - x0;
              const i = y0 * N + x0;
              const o = (Y * OW + X) * 4;
              const w00 = (1 - fx) * (1 - fy);
              const w10 = fx * (1 - fy);
              const w01 = (1 - fx) * fy;
              const w11 = fx * fy;
              const A00 = FA[i];
              const A10 = FA[i + 1];
              const A01 = FA[i + N];
              const A11 = FA[i + N + 1];
              const a = A00 * w00 + A10 * w10 + A01 * w01 + A11 * w11;
              let r = P0;
              let g = P1;
              let b = P2;
              if (gloss) {
                const us = u - so;
                const xs = us | 0;
                const fxs = us - xs;
                if (xs >= 0 && ys >= 0) {
                  const j = ys * N + xs;
                  const sa = FA[j] * (1 - fxs) * (1 - fys) + FA[j + 1] * fxs * (1 - fys) + FA[j + N] * (1 - fxs) * fys + FA[j + N + 1] * fxs * fys;
                  if (sa > 0.05) {
                    let s = (sa - 0.05) / 0.7;
                    if (s > 1) s = 1;
                    s = s * s * (3 - 2 * s) * 0.12;
                    r -= s * 0.95;
                    g -= s;
                    b -= s * 1.05;
                  }
                }
              }
              if (a > 0.07) {
                let va = (a - 0.13) / 0.11;
                va = va < 0 ? 0 : va > 1 ? 1 : va;
                va = va * va * (3 - 2 * va);
                const q00 = w00 * A00;
                const q10 = w10 * A10;
                const q01 = w01 * A01;
                const q11 = w11 * A11;
                const qs = 1 / (q00 + q10 + q01 + q11 + 1e-6);
                const cr = (q00 * CR[i] + q10 * CR[i + 1] + q01 * CR[i + N] + q11 * CR[i + N + 1]) * qs;
                const cg = (q00 * CG[i] + q10 * CG[i + 1] + q01 * CG[i + N] + q11 * CG[i + N + 1]) * qs;
                const cb = (q00 * CB[i] + q10 * CB[i + 1] + q01 * CB[i + N] + q11 * CB[i + N + 1]) * qs;
                if (gloss) {
                  const nx = GX[i] * w00 + GX[i + 1] * w10 + GX[i + N] * w01 + GX[i + N + 1] * w11;
                  const ny = GY[i] * w00 + GY[i + 1] * w10 + GY[i + N] * w01 + GY[i + N + 1] * w11;
                  lightPx(cr, cg, cb, nx, ny);
                  const ed = va < 1 ? (1 - va) * 0.25 : 0;
                  r = r * (1 - va) + (SH[0] - ed) * va;
                  g = g * (1 - va) + (SH[1] - ed) * va;
                  b = b * (1 - va) + (SH[2] - ed) * va;
                } else {
                  r = r * (1 - va) + cr * va;
                  g = g * (1 - va) + cg * va;
                  b = b * (1 - va) + cb * va;
                }
              }
              d[o] = r * 255;
              d[o + 1] = g * 255;
              d[o + 2] = b * 255;
              d[o + 3] = 255;
            }
          }
          if (!filledAll) {
            octx.putImageData(img, 0, 0, X0, Y0, X1 - X0 + 1, Y1 - Y0 + 1);
          }
        }
        if (filledAll) {
          octx.putImageData(img, 0, 0);
        }
        ctx.setTransform(renderer2.DPR, 0, 0, renderer2.DPR, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(off, 0, 0, renderer2.CW, renderer2.CH);
        if (renderer2.settleFx) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = Math.max(0, Math.min(1, renderer2.settleFx.fade));
          ctx.drawImage(renderer2.settleFx.snap, 0, 0);
          ctx.globalAlpha = 1;
        }
      }
    };
    return renderer2;
  }

  const GRIP_Y = 196;
  function createKnifeController(knifeEl, kPaintEl, canvasEl2, opts = {}) {
    const gripY = opts.gripY ?? GRIP_Y;
    const scaleFactor = opts.scaleFactor ?? 0.62;
    const state2 = {
      x: 0,
      y: 0,
      ang: -30,
      lift: 0,
      paint: 0,
      color: "#888888",
      vx: 0,
      ready: false,
      ov: null
    };
    function scale(S) {
      return S * scaleFactor / 270;
    }
    function tipFrom(fx, fy, ang, S, CW, CH) {
      const a = ang * Math.PI / 180;
      // Bring the painted tip to the pointer at the rim for precise swatch comparison.
      const inset = Math.max(0, Math.min(fx, CW - fx, fy, CH - fy));
      const d = Math.min((gripY - 2) * scale(S), inset / 2);
      return [fx + Math.sin(a) * d, fy - Math.cos(a) * d];
    }
    function restPos(HS) {
      const r = canvasEl2.getBoundingClientRect();
      return {
        x: r.left + r.width * (HS > 0 ? 0.8 : 0.2),
        y: r.top + r.height * 0.6,
        ang: -12 * HS
      };
    }
    function update({ S, HS, pointer, totalDabs, meanRGB }) {
      if (!canvasEl2.isConnected || !S) return;
      const sc = scale(S);
      const r = canvasEl2.getBoundingClientRect();
      const manualPose = pointer.down || pointer.parked;
      knifeEl.classList.toggle("parked", pointer.parked && !pointer.down && !state2.ov);
      let tx, ty, ta;
      if (state2.ov) {
        tx = state2.ov.x;
        ty = state2.ov.y;
        ta = state2.ov.ang * HS;
      } else if (manualPose) {
        tx = r.left + pointer.x;
        ty = r.top + pointer.y;
        ta = pointer.ang;
      } else {
        const rest = restPos(HS);
        tx = rest.x;
        ty = rest.y;
        ta = rest.ang;
      }
      const active = manualPose || !!state2.ov;
      if (!state2.ready && r.width > 0) {
        state2.x = tx;
        state2.y = ty;
        state2.ang = ta;
        state2.lift = active ? 0 : 1;
      }
      const k = state2.ov ? state2.ov.k : manualPose ? 1 : 0.18;
      state2.x += (tx - state2.x) * k;
      state2.y += (ty - state2.y) * k;
      state2.ang += (ta - state2.ang) * (state2.ov ? state2.ov.k : manualPose ? 1 : 0.2);
      state2.lift += ((active ? 0 : 1) - state2.lift) * 0.15;
      if (pointer.down && totalDabs && pointer.speed > 0.3) {
        state2.paint = Math.min(1, state2.paint + 0.03);
      }
      if (meanRGB) {
        state2.color = toHex(meanRGB);
      }
      kPaintEl.setAttribute("fill", state2.color);
      const comparing = manualPose && !state2.ov && meanRGB && (pointer.x < 0 || pointer.x >= r.width ||
        pointer.y < 0 || pointer.y >= r.height);
      kPaintEl.setAttribute("opacity", comparing ? "1" : (state2.paint * 0.95).toFixed(2));
      const s2 = sc * (1 + state2.lift * 0.04);
      knifeEl.style.transform = `translate(${state2.x}px,${state2.y}px) rotate(${state2.ang}deg) scale(${s2 * HS},${s2}) translate(-30px,-2px)`;
      if (!state2.ready && r.width > 0) {
        state2.ready = true;
        knifeEl.classList.add("ready");
      }
      const th = state2.ang * Math.PI / 180;
      const sx = 5 + state2.lift * 9;
      const sy = 8 + state2.lift * 10;
      const lx = HS * (Math.cos(th) * sx + Math.sin(th) * sy) / s2;
      const ly = (-Math.sin(th) * sx + Math.cos(th) * sy) / s2;
      knifeEl.style.filter = `drop-shadow(${lx.toFixed(1)}px ${ly.toFixed(1)}px ${((3 + state2.lift * 5) / s2).toFixed(1)}px rgba(0,0,0,.45))`;
    }
    function resetPaint() {
      state2.paint = 0;
    }
    return {
      state: state2,
      scale,
      tipFrom,
      update,
      resetPaint
    };
  }

  function createAudioEngine() {
    let AC = null;
    let master = null;
    let outGain = null;
    const clickBufs = [];
    const dabBufs = [];
    const diceBufs = [];
    let clickAcc = 0;
    let lastT = performance.now();
    try {
      if (navigator.audioSession) navigator.audioSession.type = "ambient";
    } catch (_) {
    }
    function isMuted() {
      try {
        return localStorage.getItem("cm_sound") === "off";
      } catch (_) {
        return false;
      }
    }
    function isSoundOn() {
      return !isMuted();
    }
    function setSound(on) {
      try {
        localStorage.setItem("cm_sound", on ? "on" : "off");
      } catch (_) {
      }
      if (outGain && AC) {
        const t2 = AC.currentTime;
        outGain.gain.cancelScheduledValues(t2);
        outGain.gain.setTargetAtTime(on ? 0.9 : 0, t2, 0.015);
        if (on) {
          if (AC.state !== "running") AC.resume();
        } else {
          setTimeout(() => {
            if (isMuted() && AC && AC.state === "running") AC.suspend();
          }, 120);
        }
      }
    }
    function biq(type, f, q, sr) {
      const w = 2 * Math.PI * f / sr;
      const cs = Math.cos(w);
      const al = Math.sin(w) / (2 * q);
      let b0, b1, b2;
      if (type === "hp") {
        b0 = (1 + cs) / 2;
        b1 = -(1 + cs);
        b2 = (1 + cs) / 2;
      } else if (type === "lp") {
        b0 = (1 - cs) / 2;
        b1 = 1 - cs;
        b2 = (1 - cs) / 2;
      } else {
        b0 = al;
        b1 = 0;
        b2 = -al;
      }
      const a0 = 1 + al;
      return {
        b0: b0 / a0,
        b1: b1 / a0,
        b2: b2 / a0,
        a1: -2 * cs / a0,
        a2: (1 - al) / a0,
        x1: 0,
        x2: 0,
        y1: 0,
        y2: 0
      };
    }
    function bq(f, x) {
      const y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
      f.x2 = f.x1;
      f.x1 = x;
      f.y2 = f.y1;
      f.y1 = y;
      return y;
    }
    function synth(sr, dur, o) {
      const n = Math.floor(sr * dur);
      const buf = AC.createBuffer(1, n, sr);
      const out = buf.getChannelData(0);
      const hp1 = biq("hp", o.hp, 0.7, sr);
      const hp2 = biq("hp", o.hp, 0.7, sr);
      const lp1 = biq("lp", Math.min(o.lp, sr * 0.45), 0.7, sr);
      const lp2 = biq("lp", Math.min(o.lp, sr * 0.45), 0.7, sr);
      const bands = o.peaks.map((f) => biq("bp", f, o.q, sr));
      let pk = 0;
      for (let i = 0; i < n; i++) {
        const t2 = i / sr;
        const env = t2 < o.att ? t2 / o.att : o.a1 * Math.exp(-(t2 - o.att) / o.t1) + (1 - o.a1) * Math.exp(-(t2 - o.att) / o.t2);
        let w = Math.random() * 2 - 1;
        if (Math.random() < o.spk * Math.exp(-t2 / 4e-3)) w *= 3;
        let v = bq(lp2, bq(lp1, bq(hp2, bq(hp1, w))));
        let b = 0;
        for (const f of bands) b += bq(f, w);
        v = (v + b * o.bmix) * env;
        out[i] = v;
        pk = Math.max(pk, Math.abs(v));
      }
      const fade = Math.floor(sr * 4e-3);
      for (let i = 0; i < n; i++) {
        out[i] /= pk || 1;
        if (i > n - fade) out[i] *= (n - i) / fade;
      }
      return buf;
    }
    function init() {
      if (isMuted()) return null;
      if (AC) return AC;
      try {
        try {
          if (navigator.audioSession) navigator.audioSession.type = "ambient";
        } catch (_) {
        }
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        AC = new AudioCtx();
        master = AC.createDynamicsCompressor();
        master.threshold.value = -10;
        master.ratio.value = 3;
        master.attack.value = 5e-4;
        const mg = AC.createGain();
        outGain = mg;
        mg.gain.value = isMuted() ? 0 : 0.9;
        master.connect(mg).connect(AC.destination);
        const sr = AC.sampleRate;
        const R = (a, b) => a + Math.random() * (b - a);
        for (let k = 0; k < 16; k++) {
          clickBufs.push(
            synth(sr, 0.04, {
              hp: R(1900, 2400),
              lp: R(16500, 17800),
              att: 4e-4,
              a1: R(0.68, 0.8),
              t1: R(18e-4, 26e-4),
              t2: R(7e-3, 0.011),
              spk: R(0.1, 0.25),
              peaks: [R(7900, 8700), R(10300, 11600), R(12800, 14800)],
              q: R(3, 6),
              bmix: R(0.4, 0.8)
            })
          );
        }
        for (let k = 0; k < 5; k++) {
          const d = 0.07;
          const n = Math.floor(sr * d);
          const b = AC.createBuffer(1, n, sr);
          const x = b.getChannelData(0);
          const f1 = R(1500, 1900);
          const f2 = f1 * R(2.6, 2.9);
          const f3 = R(4200, 5200);
          let lp = 0;
          for (let i = 0; i < n; i++) {
            const tt = i / sr;
            lp += (Math.random() * 2 - 1 - lp) * 0.35;
            x[i] = (Math.sin(6.283 * f1 * tt) * Math.exp(-tt * 70) * 0.6 + Math.sin(6.283 * f2 * tt) * Math.exp(-tt * 120) * 0.25 + Math.sin(6.283 * f3 * tt) * Math.exp(-tt * 200) * 0.12 + lp * Math.exp(-tt * 400) * 0.5) * Math.min(1, i / (sr * 3e-4));
          }
          diceBufs.push(b);
        }
        for (let k = 0; k < 6; k++) {
          dabBufs.push(
            synth(sr, 0.05, {
              hp: R(700, 1e3),
              lp: R(11e3, 13e3),
              att: 5e-4,
              a1: 0.7,
              t1: R(22e-4, 3e-3),
              t2: R(9e-3, 0.013),
              spk: 0.2,
              peaks: [R(3e3, 4200), R(8e3, 9500)],
              q: 4,
              bmix: 0.5
            })
          );
        }
      } catch (_) {
        AC = null;
      }
      return AC;
    }
    function wake() {
      const a = init();
      if (a && !isMuted() && a.state !== "running") a.resume();
    }
    function pick(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }
    function playBuf(buf, gain, rate, when, pan) {
      const a = init();
      if (!a || !buf) return;
      const s = a.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = rate || 1;
      const g = a.createGain();
      g.gain.value = gain;
      let node = s.connect(g);
      if (a.createStereoPanner) {
        const p = a.createStereoPanner();
        p.pan.value = pan || 0;
        node = node.connect(p);
      }
      node.connect(master);
      s.start(when || a.currentTime);
    }
    function stickyClick(gain = 0.5, when) {
      playBuf(pick(clickBufs), gain, 0.95 + Math.random() * 0.1, when, (Math.random() - 0.5) * 0.3);
    }
    function dabSound() {
      const a = init();
      if (!a) return;
      const t0 = a.currentTime;
      playBuf(pick(dabBufs), 0.7, 1, t0, (Math.random() - 0.5) * 0.2);
      stickyClick(0.55, t0 + 0.06 + Math.random() * 0.012);
      stickyClick(0.4, t0 + 0.125 + Math.random() * 0.015);
    }
    function bell(f, when, gain, dur) {
      const a = init();
      if (!a) return;
      const o = a.createOscillator();
      const o2 = a.createOscillator();
      const gg = a.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      o2.type = "sine";
      o2.frequency.value = f * 2.76;
      gg.gain.setValueAtTime(1e-4, when);
      gg.gain.linearRampToValueAtTime(gain, when + 5e-3);
      gg.gain.exponentialRampToValueAtTime(1e-4, when + dur);
      const g2 = a.createGain();
      g2.gain.value = 0.25;
      o.connect(gg);
      o2.connect(g2).connect(gg);
      gg.connect(master);
      o.start(when);
      o2.start(when);
      o.stop(when + dur + 0.05);
      o2.stop(when + dur + 0.05);
    }
    function starSound(i) {
      const a = init();
      if (!a) return;
      bell([1046.5, 1318.5, 1568][i] || 1046.5, a.currentTime + 0.01, 0.14, 0.9);
    }
    function perfectSound() {
      const a = init();
      if (!a) return;
      [1568, 2093, 2637, 3136].forEach((f, k) => bell(f, a.currentTime + 0.02 + k * 0.07, 0.08, 1.2));
    }
    function hintSound() {
      const a = init();
      if (!a) return;
      bell(1760, a.currentTime + 0.01, 0.08, 0.5);
      bell(2217, a.currentTime + 0.09, 0.06, 0.6);
    }
    function scrapeSound() {
      const a = init();
      if (!a) return;
      const t2 = a.currentTime + 0.01;
      const d = 0.26;
      const n = Math.floor(a.sampleRate * d);
      const b = a.createBuffer(1, n, a.sampleRate);
      const x = b.getChannelData(0);
      for (let i = 0; i < n; i++) {
        const tt = i / a.sampleRate;
        x[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * Math.sin(tt * 2 * Math.PI * 38)) * Math.min(1, tt / 0.015) * Math.exp(-tt * 7);
      }
      const s = a.createBufferSource();
      s.buffer = b;
      const f = a.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 2.2;
      f.frequency.setValueAtTime(2600, t2);
      f.frequency.exponentialRampToValueAtTime(900, t2 + d);
      const g = a.createGain();
      g.gain.value = 0.5;
      s.connect(f).connect(g).connect(master);
      s.start(t2);
    }
    function whooshSound(dir) {
      const a = init();
      if (!a) return;
      const t2 = a.currentTime + 0.01;
      const d = 0.38;
      const n = Math.floor(a.sampleRate * d);
      const b = a.createBuffer(1, n, a.sampleRate);
      const x = b.getChannelData(0);
      for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
      const s = a.createBufferSource();
      s.buffer = b;
      const f = a.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 1.4;
      f.frequency.setValueAtTime(dir ? 1800 : 500, t2);
      f.frequency.exponentialRampToValueAtTime(dir ? 500 : 1800, t2 + d);
      const g = a.createGain();
      g.gain.setValueAtTime(1e-4, t2);
      g.gain.linearRampToValueAtTime(0.16, t2 + d * 0.45);
      g.gain.exponentialRampToValueAtTime(1e-4, t2 + d);
      const p = a.createStereoPanner ? a.createStereoPanner() : null;
      if (p) {
        p.pan.setValueAtTime(dir ? 0.6 : 0, t2);
        p.pan.linearRampToValueAtTime(dir ? 0 : -0.6, t2 + d);
      }
      let nd = s.connect(f).connect(g);
      if (p) nd = nd.connect(p);
      nd.connect(master);
      s.start(t2);
      s.stop(t2 + d);
    }
    function diceSound() {
      const a = init();
      if (!a) return;
      let tt = a.currentTime + 5e-3;
      let gap = 0.075;
      for (let i = 0; i < 6; i++) {
        playBuf(pick(diceBufs), 0.55 * Math.pow(0.82, i), 0.92 + Math.random() * 0.16, tt, (Math.random() - 0.5) * 0.5);
        tt += gap * (0.8 + Math.random() * 0.4);
        gap *= 0.78;
      }
    }
    function sparkleSound() {
      const a = init();
      if (!a) return;
      const t0 = a.currentTime + 0.01;
      const base = [0, 4, 7, 11, 14, 19];
      const root = 880 * Math.pow(2, Math.floor(Math.random() * 3) / 12);
      base.forEach((st, i) => {
        const tt = t0 + i * 0.055;
        const f = root * Math.pow(2, st / 12);
        const o = a.createOscillator();
        const m = a.createOscillator();
        const mg = a.createGain();
        const g = a.createGain();
        o.type = "sine";
        o.frequency.value = f;
        m.type = "sine";
        m.frequency.value = f * 3.5;
        mg.gain.setValueAtTime(f * 0.9, tt);
        mg.gain.exponentialRampToValueAtTime(1, tt + 0.25);
        m.connect(mg).connect(o.frequency);
        g.gain.setValueAtTime(1e-4, tt);
        g.gain.linearRampToValueAtTime(0.13 * (1 - i * 0.08), tt + 4e-3);
        g.gain.exponentialRampToValueAtTime(1e-4, tt + 0.55);
        let nd = o.connect(g);
        if (a.createStereoPanner) {
          const p = a.createStereoPanner();
          p.pan.value = (i / 5 - 0.5) * 0.7;
          nd = nd.connect(p);
        }
        nd.connect(master);
        o.start(tt);
        m.start(tt);
        o.stop(tt + 0.6);
        m.stop(tt + 0.6);
      });
    }
    function chime(stars = 3) {
      const a = init();
      if (!a) return;
      const t0 = a.currentTime;
      const notes = stars >= 3 ? [784, 988, 1175, 1568] : [784, 988, 1175];
      notes.forEach((f, k) => {
        const o = a.createOscillator();
        const g = a.createGain();
        o.type = "sine";
        o.frequency.value = f;
        const s = t0 + k * 0.08;
        g.gain.setValueAtTime(1e-4, s);
        g.gain.exponentialRampToValueAtTime(0.09, s + 0.01);
        g.gain.exponentialRampToValueAtTime(1e-4, s + 0.6);
        o.connect(g).connect(master);
        o.start(s);
        o.stop(s + 0.65);
      });
    }
    function tick() {
      stickyClick(0.6);
    }
    function stirAudio(now, pointer) {
      const dt = Math.min(0.1, (now - lastT) / 1e3);
      lastT = now;
      if (!AC || !pointer.down) return;
      if (now - pointer.lastMove > 70) pointer.speed *= 0.6;
      if (pointer.touch < 0.5 || pointer.speed < 0.15) {
        clickAcc = Math.min(clickAcc, 0.6);
        return;
      }
      const rate = Math.min(16.5, 9 + pointer.speed * 1.6);
      clickAcc += rate * dt;
      while (clickAcc >= 1) {
        clickAcc -= 1 + (Math.random() - 0.5) * 0.35;
        const amp = (0.7 + Math.random() * 0.5) * Math.min(1, 0.55 + pointer.touch / 6);
        stickyClick(0.6 * amp, AC.currentTime + Math.random() * 8e-3);
      }
    }
    ["pointerdown", "touchend", "click"].forEach((ev) => {
      document.addEventListener(ev, wake, { capture: true, passive: true });
    });
    return {
      wake,
      isSoundOn,
      setSound,
      stickyClick,
      dabSound,
      diceSound,
      sparkleSound,
      chime,
      bell,
      starSound,
      perfectSound,
      hintSound,
      scrapeSound,
      whooshSound,
      tick,
      stirAudio
    };
  }

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t2 = a;
      t2 = Math.imul(t2 ^ t2 >>> 15, t2 | 1);
      t2 ^= t2 + Math.imul(t2 ^ t2 >>> 7, t2 | 61);
      return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296;
    };
  }
  function blobCanvas(paint2, size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d");
    const im = g.createImageData(size, size);
    const D = im.data;
    let seed = 0;
    for (const ch of paint2.hex) seed = seed * 31 + ch.charCodeAt(0) >>> 0;
    const R0 = rng(seed);
    const ph = R0() * 6.28;
    const ph2 = R0() * 6.28;
    const sw = R0() * 6.28;
    const hgt = new Float32Array(size * size);
    const al = new Float32Array(size * size);
    const cx0 = size / 2;
    const cy0 = size / 2 - 2;
    const RAD0 = size * 0.44;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - cx0;
        const dy = (y + 0.5 - cy0) * 1.04;
        const r = Math.hypot(dx, dy);
        const th = Math.atan2(dy, dx);
        const rr = RAD0 * (1 + 0.014 * Math.sin(3 * th + ph) + 8e-3 * Math.sin(5 * th + ph2));
        const t2 = r / rr;
        if (t2 > 1.02) continue;
        const i = y * size + x;
        al[i] = Math.max(0, Math.min(1, (rr - r) / 1.6 + 0.5));
        const tt = Math.min(1, t2);
        let h = Math.pow(Math.max(0, 1 - Math.pow(tt, 3.2)), 0.42) * 0.62;
        const dt = (t2 - 0.03 * Math.cos(th - sw)) / 0.42;
        h -= 0.22 * Math.exp(-dt * dt);
        const pk = t2 / 0.11;
        h += 0.05 * Math.exp(-pk * pk);
        h += 8e-3 * Math.sin(t2 * 12 + th + sw) * (1 - tt) * (tt > 0.3 ? 1 : tt / 0.3);
        hgt[i] = h;
      }
    }
    const K = 0.55 * size * 0.5;
    const [r0, g0, b0] = paint2.rgb;
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const i = y * size + x;
        if (al[i] <= 0) continue;
        const o = i * 4;
        lightPx(r0, g0, b0, (hgt[i - 1] - hgt[i + 1]) * K, (hgt[i - size] - hgt[i + size]) * K);
        D[o] = SH[0] * 255;
        D[o + 1] = SH[1] * 255;
        D[o + 2] = SH[2] * 255;
        D[o + 3] = al[i] * 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  function cachePut(map, key, value, max = 200) {
    if (!map.has(key) && map.size >= max) {
      map.delete(map.keys().next().value);
    }
    map.set(key, value);
  }
  const blobUrlCache = /* @__PURE__ */ new Map();
  function blobURL(paint2) {
    let url = blobUrlCache.get(paint2.hex);
    if (!url) {
      url = blobCanvas(paint2, 200).toDataURL();
      cachePut(blobUrlCache, paint2.hex, url);
    }
    return url;
  }
  const baseCanvasCache = /* @__PURE__ */ new Map();
  function baseCanvas(paint2) {
    let cached = baseCanvasCache.get(paint2.hex);
    if (!cached) {
      cached = blobCanvas(paint2, 200);
      cachePut(baseCanvasCache, paint2.hex, cached, 64);
    }
    const c = document.createElement("canvas");
    c.className = "blob";
    c.width = c.height = 200;
    c.getContext("2d").drawImage(cached, 0, 0);
    return c;
  }
  const customCanvasCache = /* @__PURE__ */ new Map();
  const paintQueue = [];
  let painting = false;
  function customCanvas(paint2) {
    const c = document.createElement("canvas");
    c.className = "blob";
    c.width = c.height = 128;
    const cached = customCanvasCache.get(paint2.hex);
    if (cached) {
      c.getContext("2d").drawImage(cached, 0, 0);
    } else {
      c.style.background = `radial-gradient(circle at 50% 48%, ${paint2.hex} 0 40%, transparent 41%)`;
      paintQueue.push([c, paint2]);
      if (!painting) {
        painting = true;
        requestAnimationFrame(pumpPaintQueue);
      }
    }
    return c;
  }
  function pumpPaintQueue() {
    const t0 = performance.now();
    while (paintQueue.length && performance.now() - t0 < 12) {
      const [c, paint2] = paintQueue.shift();
      if (!c.isConnected) continue;
      let cached = customCanvasCache.get(paint2.hex);
      if (!cached) {
        cached = blobCanvas(paint2, 128);
        cachePut(customCanvasCache, paint2.hex, cached);
      }
      c.getContext("2d").drawImage(cached, 0, 0);
      c.style.background = "";
    }
    if (paintQueue.length) {
      requestAnimationFrame(pumpPaintQueue);
    } else {
      painting = false;
    }
  }
  const bookDollopCache = /* @__PURE__ */ new Map();
  function bookDollop(hex) {
    let cached = bookDollopCache.get(hex);
    if (cached) return cached;
    const c = document.createElement("canvas");
    c.width = c.height = 180;
    const g = c.getContext("2d");
    g.shadowColor = "rgba(40,30,20,.32)";
    g.shadowBlur = 10;
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 7;
    g.drawImage(blobCanvas({ hex, rgb: hex2rgb(hex) }, 152), 12, 6);
    cachePut(bookDollopCache, hex, c);
    return c;
  }

  Object.assign(CM, {
    createPaintField,
    lightPx,
    createRenderer,
    GRIP_Y,
    createKnifeController,
    createAudioEngine,
    rng,
    blobCanvas,
    blobURL,
    baseCanvas,
    customCanvas,
    pumpPaintQueue,
    bookDollop
  });
})(window.CM = window.CM || {});
