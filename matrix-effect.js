(() => {
    const id = 'local-codex-matrix';
    if (document.getElementById(id)) return true;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx || !document.body) return false;

    const host = document.createElement('div');
    host.id = id;
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden';
    const shadow = host.attachShadow({ mode: 'closed' });
    const effect = new CSSStyleSheet();
    effect.replaceSync(`
      canvas { position:absolute;inset:0;width:100%;height:100% }
      .intro { position:absolute;inset:0;display:grid;place-content:center;text-align:center;
        background:radial-gradient(ellipse at center,#0a1d10 0%,#030603 66%);
        color:#A9EBBA;font:16px "Fusion Pixel 12px Mono zh-Hant",Consolas,monospace;
        transition:opacity .32s ease; }
      .intro[data-done] { opacity:0 }
      .title { font-size:clamp(38px,8vw,106px); letter-spacing:.22em;
        margin-inline-start:.22em; text-shadow:0 0 32px #38d36370; }
      .meter { height:1px;background:#163c24;margin-top:18px;overflow:hidden }
      .meter::after { content:"";display:block;height:1px;width:100%;background:#38D363;
        transform-origin:left;animation:fill .86s cubic-bezier(.2,.65,.3,1) both }
      .intro small { margin-top:13px;color:#8abf98;letter-spacing:.10em }
      @keyframes fill { from { transform:scaleX(0) } to { transform:scaleX(1) } }
    `);
    shadow.adoptedStyleSheets = [effect];
    const intro = document.createElement('div');
    intro.className = 'intro';
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = 'MATRIX';
    const meter = document.createElement('div');
    meter.className = 'meter';
    const hint = document.createElement('small');
    hint.textContent = 'Esc · Skip / 跳过';
    intro.append(title, meter, hint);
    shadow.append(intro, canvas);
    document.body.append(host);
    if (getComputedStyle(intro).position !== 'absolute' || getComputedStyle(host).pointerEvents !== 'none') {
        host.remove();
        return false;
    }

    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const symbols = '0123456789ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ+/<>:';
    const randomGlyph = () => symbols[Math.floor(Math.random() * symbols.length)];
    let columns = [];
    let width = 0;
    let height = 0;
    let introActive = !globalThis.__localMatrixSkipIntro && !preference.matches;
    host.dataset.phase = introActive ? 'opening' : 'background';
    let paused = false;
    let timer = 0;
    let last = 0;
    let introTimer = 0;

    function finishIntro() {
        if (!introActive) return;
        introActive = false;
        host.dataset.phase = 'background';
        clearTimeout(introTimer);
        intro.setAttribute('data-done', '');
        setTimeout(() => intro.remove(), 340);
    }

    function size() {
        width = host.clientWidth;
        height = host.clientHeight;
        const ratio = Math.min(devicePixelRatio || 1, 1.5);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.font = '15px "Fusion Pixel 12px Mono zh-Hant", Consolas, monospace';
        const gap = width >= 900 ? 23 : 27;
        columns = Array.from({ length: Math.ceil(width / gap) }, (_, index) => ({
            x: index * gap + 6,
            y: Math.random() * (height + 250) - 150,
            speed: 44 + Math.random() * 139,
            tail: Array.from({ length: 8 + Math.floor(Math.random() * 12) }, randomGlyph)
        }));
        wake();
    }

    function draw(now) {
        timer = 0;
        if (document.hidden || paused || preference.matches || !host.isConnected) return;
        const step = last ? Math.min((now - last) / 1000, .1) : .05;
        last = now;
        ctx.clearRect(0, 0, width, height);
        for (const column of columns) {
            column.y += step * column.speed;
            if (column.y - column.tail.length * 17 > height) column.y = -20 - Math.random() * 300;
            if (Math.random() < .22) column.tail[Math.floor(Math.random() * column.tail.length)] = randomGlyph();
            const center = Math.abs(column.x / Math.max(1, width) - .51);
            const strength = introActive ? .71 : (.06 + Math.min(.20, center * .4));
            for (let i = 0; i < column.tail.length; i++) {
                const y = column.y - i * 17;
                if (y < -17 || y > height + 17) continue;
                ctx.globalAlpha = strength * (1 - i / column.tail.length) ** 1.65;
                ctx.fillStyle = i === 0 ? '#A9EBBA' : '#38D363';
                ctx.fillText(column.tail[i], column.x, y);
            }
        }
        ctx.globalAlpha = 1;
        wake();
    }

    function wake() {
        if (timer || document.hidden || paused || preference.matches || !host.isConnected) return;
        timer = setTimeout(() => draw(performance.now()), 50);
    }

    function updateMotion() {
        clearTimeout(timer);
        timer = 0;
        last = 0;
        if (paused || preference.matches) {
            finishIntro();
            ctx.clearRect(0, 0, width, height);
        }
        wake();
    }

    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', updateMotion);
    preference.addEventListener('change', updateMotion);
    window.addEventListener('keydown', event => {
        if (event.key === 'Escape' && introActive) finishIntro();
        if (event.code === 'KeyM' && event.ctrlKey && event.altKey && event.shiftKey && !event.repeat) {
            paused = !paused;
            updateMotion();
        }
    });
    if (introActive) introTimer = setTimeout(finishIntro, 1100);
    else intro.remove();
    size();
    return true;
})()

