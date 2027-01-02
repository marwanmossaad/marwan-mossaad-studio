/* The phones on this page play what the app does. Every moving part is cut from
   the same picture it lands on, so the last frame is exactly the screenshot.
   Without JavaScript, or with Reduce Motion on, the page simply stands still. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const W = 804, H = 1740; // the size of the pictures; all numbers below are in it
  const day = n => '/fourfold/assets/' + n + '_day.webp?v=8';
  const q = (s, r = document) => r.querySelector(s);
  const PACE = .7; // one dial for the speed of everything: smaller is faster
  const wait = ms => new Promise(r => setTimeout(r, ms * PACE));
  const run = (e, frames, o) => e.animate(frames, { ...o, duration: o.duration * PACE, delay: (o.delay || 0) * PACE });
  const FALL = 'cubic-bezier(.45,0,.85,.6)', EASE = 'cubic-bezier(.22,1,.36,1)';

  // A window [x, y, w, h] on the phone. Children are placed inside it.
  const box = (parent, [x, y, w, h], from = [0, 0, W, H], css = {}) => {
    const e = document.createElement('div');
    Object.assign(e.style, {
      position: 'absolute', left: (x - from[0]) / from[2] * 100 + '%', top: (y - from[1]) / from[3] * 100 + '%',
      width: w / from[2] * 100 + '%', height: h / from[3] * 100 + '%'
    }, css);
    parent.append(e);
    return e;
  };
  // A piece cut out of a picture, shown at `at` (its own place unless told otherwise)
  const piece = (parent, name, cut, from, r = 0, at = cut) => box(parent, at, from, {
    backgroundImage: `url(${day(name)})`,
    backgroundSize: W / cut[2] * 100 + '% ' + H / cut[3] * 100 + '%',
    backgroundPosition: cut[0] / (W - cut[2]) * 100 + '% ' + cut[1] / (H - cut[3]) * 100 + '%',
    borderRadius: r / W * 100 + 'cqw'
  });
  const layer = phone => {
    const e = document.createElement('div');
    e.className = 'play';
    e.setAttribute('aria-hidden', 'true');
    q('img', phone).after(e);
    return e;
  };
  // Fall from above the window, land, and give a small bounce
  const drop = (e, up, delay, ms = 620, give = 3) => run(e, [
    { transform: `translateY(${-up}%)`, easing: FALL },
    { transform: 'none', offset: .68, easing: 'ease-out' },
    { transform: `translateY(${-give}%)`, offset: .82, easing: 'ease-in' },
    { transform: 'none' }
  ], { duration: ms, delay, fill: 'backwards' }).finished;
  // The pop-out: it starts exactly where the task lies on the screen, then lifts
  // out of the phone, grows past its size, and settles with its shadow under it
  const lift = (e, out, flat, delay) => {
    const dx = (flat[0] + flat[2] / 2 - out[0] - out[2] / 2) / out[2] * 100, dy = (flat[1] + flat[3] / 2 - out[1] - out[3] / 2) / out[3] * 100;
    const lying = `translate(${dx}%,${dy}%) scale(${flat[2] / out[2]},${flat[3] / out[3]})`;
    return run(e, [
      { transform: lying, boxShadow: '0 0 0 #0000', easing: 'cubic-bezier(.3,0,.2,1)' },
      { transform: 'translateY(-9%) scale(1.07) rotate(-1.6deg)', boxShadow: '0 2.4rem 3.6rem #0006', offset: .5, easing: 'ease-in-out' },
      { transform: 'translateY(1%) scale(.988) rotate(.4deg)', boxShadow: '0 .9rem 2rem #0006', offset: .8, easing: 'ease-in-out' },
      { transform: 'none', boxShadow: '0 1.1rem 2.4rem #0006' }
    ], { duration: 950, delay });
  };
  const fadeIn = (e, delay) => run(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay, fill: 'backwards' }).finished;

  // Start when enough of it can be seen and its pictures are ready
  const when = (target, part, play, ...imgs) => {
    const io = new IntersectionObserver(async es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      await Promise.race([Promise.all(imgs.map(i => i.decode().catch(() => {}))), wait(3500)]);
      play();
    }, { threshold: part });
    io.observe(target);
  };

  const phones = document.querySelectorAll('.phone');

  // Today: the day fills up, and the task that matters most lands last, on top
  {
    const phone = phones[0], pop = q('.pop', phone), l = layer(phone);
    const area = [24, 222, 756, 520], w = box(l, area, undefined, { overflow: 'hidden', background: '#FCF5EA' });
    const green = piece(w, 'today', [45, 525, 713, 134], area, 46), red = piece(w, 'today', [45, 423, 713, 90], area, 45);
    const board = piece(w, 'today', [46, 232, 713, 179], area, 46);
    const hint = piece(w, 'today', [40, 690, 500, 48], area);
    [green, red, board, hint, pop].forEach(e => e.style.visibility = 'hidden');
    when(phone, .3, async () => {
      [green, red, board, hint].forEach(e => e.style.visibility = '');
      drop(green, 340, 250);
      drop(red, 340, 480);
      fadeIn(hint, 1500);
      await drop(board, 150, 710);
      await wait(250);
      pop.style.visibility = '';
      board.remove();
      await lift(pop, [-25.7, 207, 855.5, 216.3], [46, 232, 713, 179]).finished;
      l.remove();
    }, q('img', phone), pop);
  }

  // The four questions grow from the floor, one after the other
  {
    const steps = q('.steps'), cards = [...steps.children];
    const hidden = 'inset(100% 0 0 0 round 1.9rem)';
    cards.forEach(c => c.style.clipPath = hidden);
    when(steps, .2, () => cards.forEach((c, i) => {
      c.style.clipPath = '';
      const o = { duration: 850, delay: i * 170, easing: EASE, fill: 'backwards' };
      run(c, [{ clipPath: hidden }, { clipPath: 'inset(0 0 0 0 round 1.9rem)' }], o);
    }));
  }

  // Matrix: tasks land in their boxes, then a deadline comes closer and one moves over
  {
    const phone = phones[1], pop = q('.pop', phone), l = layer(phone);
    const first = [40, 345, 345, 460], plan = [419, 345, 345, 460];
    const a = box(l, first, undefined, { overflow: 'hidden', background: '#EDE1CA' });
    const b = box(l, plan, undefined, { overflow: 'hidden', background: '#F4EBDC' });
    const reviews = piece(a, 'matrix', [55, 472, 315, 70], first, 18);
    const site = piece(b, 'matrix', [434, 516, 315, 106], plan, 18);
    const hire = piece(b, 'matrix', [434, 436, 315, 70], plan, 18);
    const client = piece(b, 'matrix', [434, 357, 315, 70], plan, 18);
    const board = piece(a, 'matrix', [55, 357, 315, 106], first, 18);
    const all = [reviews, site, hire, client, board];
    [...all, pop].forEach(e => e.style.visibility = 'hidden');
    when(phone, .4, async () => {
      all.forEach(e => e.style.visibility = '');
      drop(site, 380, 150);
      drop(reviews, 270, 330);
      drop(hire, 270, 510);
      drop(client, 160, 690);
      await drop(board, 160, 870);
      await wait(250);
      pop.style.visibility = '';
      board.remove();
      await lift(pop, [-64.3, 341, 442.2, 148.3], [55, 357, 315, 106]).finished;
      await wait(700);
      // Client proposal: from Schedule to Do first
      const go = piece(l, 'matrix', [434, 357, 315, 70], undefined, 18, [55, 551, 315, 70]);
      client.remove();
      const dx = (434 - 55) / 315 * 100, dy = (357 - 551) / 70 * 100;
      const move = run(go, [
        { transform: `translate(${dx}%,${dy}%)`, boxShadow: '0 0 0 #0000' },
        { transform: `translate(${dx}%,${dy}%) scale(1.09)`, boxShadow: '0 .8rem 1.6rem #0005', offset: .25, easing: 'cubic-bezier(.6,0,.2,1)' },
        { transform: 'scale(1.09)', boxShadow: '0 .8rem 1.6rem #0005', offset: .8 },
        { transform: 'none', boxShadow: '0 0 0 #0000' }
      ], { duration: 1500, easing: 'ease-out' });
      [[hire, 70], [site, 106]].forEach(([e, h], i) => run(e, [{ transform: 'none' }, { transform: `translateY(${-79.5 / h * 100}%)` }],
        { duration: 520, delay: 620 + i * 80, easing: EASE, fill: 'forwards' }));
      await move.finished;
      // The numbers follow: 2 to do first becomes 3, and the counts swap
      const swap = (bg, area, name, cut, at) => {
        const p = box(l, area, undefined, { background: bg });
        piece(p, name, cut, area, 0, at);
        fadeIn(p, 0);
      };
      swap('#FCF5EA', [40, 122, 46, 62], 'today', [44, 126, 38, 56], [44, 123, 38, 56]);
      const count = (bg, x, n) => {
        const p = box(l, [x, 262, 30, 36], undefined, { background: bg, color: '#66756C', textAlign: 'center',
          font: `400 ${28 / W * 100}cqw/${36 / W * 100}cqw "Red Hat Text",sans-serif` });
        p.textContent = n;
        fadeIn(p, 0);
      };
      count('#EDE1CA', 346, 3);
      count('#F4EBDC', 725, 2);
    }, q('img', phone), pop);
  }

  // Four weeks: one marble for every hour, filling up from the bottom
  {
    const phone = phones[2], l = layer(phone);
    const jars = [
      { at: [47, 286, 164, 361], bg: '#DECBAA', rows: [592, 543, 493, 444, 394, 345], cols: [57, 106, 155] },
      { at: [229, 286, 164, 361], bg: '#EDE1CA', rows: [592], cols: [239, 288, 338] }
    ];
    const falls = [];
    jars.forEach((j, n) => {
      const jar = box(l, j.at, undefined, { overflow: 'hidden', background: j.bg, borderRadius: 34 / W * 100 + 'cqw' });
      const cuts = j.rows.flatMap(y => j.cols.map(x => [x, y, 46, 46]));
      cuts.push(...(n ? [[239, 543, 46, 46]] : [[57, 295, 46, 46], [106, 295, 46, 46], [155, 295, 22, 46], [179, 295, 23, 46]]));
      cuts.forEach((c, i) => {
        const e = piece(jar, 'month', c, j.at, c[2] < 40 ? 0 : 23); // half a marble brings its own shape
        e.style.visibility = 'hidden';
        falls.push([e, (c[1] + c[3] - 270) / c[3] * 100, 200 + (n ? 21 : 0) * 75 + i * 75]);
      });
    });
    const full = box(l, [95, 232, 66, 34], undefined, { background: '#FCF5EA' });
    const title = box(l, [40, 122, 540, 76], undefined, { background: '#FCF5EA' });
    when(phone, .4, async () => {
      const done = falls.map(([e, up, d]) => { e.style.visibility = ''; return drop(e, up, d, 560, 7); });
      await done[20];
      [full, title].forEach(e => run(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }));
      await Promise.all(done);
      await wait(600);
      l.remove();
    }, q('img', phone));
  }
})();
