(function () {
  var root = document.documentElement, btn = document.getElementById('theme');
  function isDark() {
    var t = root.getAttribute('data-theme');
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function paint() {
    // луна — включить тёмную тему, солнце — вернуть светлую
    btn.querySelector('.moon').toggleAttribute('hidden', isDark());
    btn.querySelector('.sun').toggleAttribute('hidden', !isDark());
    btn.setAttribute('aria-pressed', isDark());
  }
  paint();
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  btn.addEventListener('click', function () {
    var n = isDark() ? 'light' : 'dark';
    function apply() {
      root.setAttribute('data-theme', n);
      try { localStorage.setItem('mx-theme', n); } catch (e) {}
      paint();
    }
    if (!document.startViewTransition || still) return apply();
    // новая тема раскрывается кругом от кнопки (Chrome/Edge/Safari 18; в остальных — сразу)
    var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theme-vt');
    var vt = document.startViewTransition(apply);
    vt.ready.then(function () {
      root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 550, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' });
    }, function () {});
    vt.finished.then(done, done);
    function done() { root.classList.remove('theme-vt'); }
  });
  // почта: адрес собирается из data-u/data-d только здесь — в html нет открытого mailto (без JS адрес виден в <noscript>)
  function addrOf(el) { return el.getAttribute('data-u') + '@' + el.getAttribute('data-d'); }
  document.querySelectorAll('a[data-u]').forEach(function (a) { a.href = 'mailto:' + addrOf(a); });
  // «Скопировать адрес» (подвал и «Напишите нам»): почта не видна на странице; если буфер недоступен — показываем адрес текстом
  document.querySelectorAll('button.copy[data-u]').forEach(function (copy) {
    var lbl = copy.querySelector('.lbl'), label = lbl.textContent, timer;
    var iCopy = copy.querySelector('.i-copy'), iDone = copy.querySelector('.i-done');
    function state(done) { iCopy.toggleAttribute('hidden', done); iDone.toggleAttribute('hidden', !done); copy.classList.toggle('done', done); }
    copy.addEventListener('click', function () {
      var addr = addrOf(copy);
      // ширина подписи не уменьшается, чтобы соседние ссылки подвала не прыгали
      if (!lbl.style.minWidth) lbl.style.minWidth = lbl.getBoundingClientRect().width + 'px';
      function show() { lbl.textContent = addr; lbl.style.userSelect = 'all'; }
      if (!navigator.clipboard) return show();
      navigator.clipboard.writeText(addr).then(function () {
        lbl.textContent = copy.getAttribute('data-done'); state(true);
        clearTimeout(timer);   // повторное нажатие продлевает «Скопировано», а не сбрасывает раньше
        timer = setTimeout(function () { lbl.textContent = label; state(false); }, 2000);
      }, show);
    });
  });
  // лёгкий параллакс веера кадров и героев тизера: сдвиг ±14 px (телефон ±8) по положению блока на экране, только transform
  var par = [].slice.call(document.querySelectorAll('[data-parallax]'));
  if (par.length && !still) {
    var pTick = false;
    function parallax() {
      pTick = false;
      var amp = innerWidth < 641 ? 8 : 14;
      par.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var k = (r.top + r.height / 2) / innerHeight - .5;   // -0.5 (вверху) .. 0.5 (внизу)
        el.style.setProperty('--py', (k * amp * 2).toFixed(1) + 'px');
      });
    }
    addEventListener('scroll', function () { if (!pTick) { pTick = true; requestAnimationFrame(parallax); } }, { passive: true });
    addEventListener('resize', parallax);
    parallax();
  }
  // появление «ходами» ([data-reveal], порядок детей — style="--i"): что уже на экране — играет сразу,
  // что ниже — ждёт с классом wait. Без JS и при reduced-motion ничего не прячется. Проверка по положению блока —
  // на прокрутке, по IntersectionObserver и по таймерам: в iframe/headless наблюдатель срабатывает не всегда.
  // глубина: пятна и боковые телефоны веера сдвигаются при прокрутке с разной скоростью (data-depth), только translate; телефон — вполсилы
  var deep = [].slice.call(document.querySelectorAll('[data-depth]'));
  if (deep.length && !still) {
    var dTick = false;
    function depth() {
      dTick = false;
      var vh = innerHeight, k = innerWidth < 861 ? .5 : 1;
      deep.forEach(function (el) {
        var host = el.parentElement.getBoundingClientRect();
        if (host.bottom < -200 || host.top > vh + 200) return;
        el.style.translate = '0 ' + (-(host.top + host.height / 2 - vh / 2) * el.getAttribute('data-depth') * k).toFixed(1) + 'px';
      });
    }
    addEventListener('scroll', function () { if (!dTick) { dTick = true; requestAnimationFrame(depth); } }, { passive: true });
    addEventListener('resize', depth);
    depth();
  }
  // «сценарий» (раздел layout story): активный пункт — тот, чья середина ближе к линии чтения; по прокрутке, а не IntersectionObserver
  document.querySelectorAll('[data-story]').forEach(function (sty) {
    var shots = sty.querySelectorAll('.st-shot'), steps = sty.querySelectorAll('.st-step'), k = -1, cur = 0;
    function go(n) {
      if (n === k) return;
      k = n;
      var s = +steps[n].getAttribute('data-shot');
      steps.forEach(function (x, i) { x.classList.toggle('on', i === n); });
      if (s === cur) return;
      shots.forEach(function (a, i) { a.classList.toggle('out', i === cur); a.classList.toggle('on', i === s); });
      cur = s;
    }
    var sTick = false;
    function pick() {
      sTick = false;
      var line = innerHeight * (innerWidth < 861 ? .66 : .5), best = 0, bd = 1e9;
      steps.forEach(function (st, i) { var r = st.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - line); if (d < bd) { bd = d; best = i; } });
      go(best);
    }
    addEventListener('scroll', function () { if (!sTick) { sTick = true; requestAnimationFrame(pick); } }, { passive: true });
    addEventListener('resize', pick);
    pick();
  });
  // родительский раздел: линии от точек на экране к карточкам пунктов (только на широком экране; анимация — в CSS при .in)
  function lines() {
    document.querySelectorAll('[data-par]').forEach(function (st) {
      var svg = st.querySelector('.par-lines');
      if (!svg) return;
      if (innerWidth < 861) { svg.innerHTML = ''; return; }
      var b = st.getBoundingClientRect(), out = '';
      st.querySelectorAll('[data-dot]').forEach(function (d) {
        var n = d.getAttribute('data-dot'), lab = st.querySelector('[data-lab="' + n + '"]');
        if (!lab) return;
        var p = d.getBoundingClientRect(), l = lab.getBoundingClientRect();
        var x1 = p.left + p.width / 2 - b.left, y1 = p.top + p.height / 2 - b.top;
        var x2 = (l.right < p.left ? l.right + 8 : l.left - 8) - b.left, y2 = l.top + l.height / 2 - b.top, mx = (x1 + x2) / 2;
        var len = Math.round(Math.hypot(x2 - x1, y2 - y1) * 1.3);
        out += '<path style="--n:' + n + ';--len:' + len + '" d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' C' + mx.toFixed(1) + ' ' + y1.toFixed(1) + ' ' +
          mx.toFixed(1) + ' ' + y2.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '"/><circle style="--n:' + n + '" cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="3.5"/>';
        d.onmouseenter = lab.onmouseenter = function () { lab.classList.add('hot'); };
        d.onmouseleave = lab.onmouseleave = function () { lab.classList.remove('hot'); };
      });
      svg.innerHTML = out;
    });
  }
  var lTimer;
  addEventListener('resize', function () { clearTimeout(lTimer); lTimer = setTimeout(lines, 150); });
  addEventListener('load', lines);
  lines();
  // увеличение кадра: нативный <dialog>; без JS ссылка просто открывает картинку. Esc закрывает, фокус возвращается на кадр
  var box = document.querySelector('.zoombox'), zooms = [].slice.call(document.querySelectorAll('a.zoom'));
  if (box && box.showModal && zooms.length) {
    var zImg = box.querySelector('img'), zCap = box.querySelector('figcaption'), cur = 0, opener = null;
    function show(i) {
      cur = (i + zooms.length) % zooms.length;
      var a = zooms[cur];
      zImg.src = a.getAttribute('href');
      zImg.alt = a.querySelector('img').alt;
      zCap.textContent = a.getAttribute('data-cap') || '';
    }
    zooms.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        opener = a; show(i); box.showModal();
        box.querySelector('.zclose').focus();
      });
    });
    box.querySelector('.zprev').addEventListener('click', function () { show(cur - 1); });
    box.querySelector('.znext').addEventListener('click', function () { show(cur + 1); });
    box.querySelector('.zclose').addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });   // клик по фону
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); }
    });
    box.addEventListener('close', function () { if (opener) opener.focus(); });
  }
  if (still) return;
  var pending = [];
  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    if (el.getBoundingClientRect().top < innerHeight * .92) el.classList.add('in');
    else { el.classList.add('wait'); pending.push(el); }
  });
  if (!pending.length) return;
  function check() {
    pending = pending.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < innerHeight * .88 && r.bottom > 0) { el.classList.remove('wait'); el.classList.add('in'); return false; }
      return true;
    });
  }
  var tick = false;
  function soon() { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; check(); }); } }
  addEventListener('scroll', soon, { passive: true });
  addEventListener('resize', soon);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(soon, { threshold: [0, .15] });
    pending.forEach(function (el) { io.observe(el); });
  }
  [500, 1500, 4000].forEach(function (t) { setTimeout(check, t); });
})();
