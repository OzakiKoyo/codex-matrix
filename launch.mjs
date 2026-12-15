import { execFile, spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';

const source = await readFile(new URL('./matrix-effect.js', import.meta.url), 'utf8');
const exec = promisify(execFile);

async function removeTestProfile(profile, prefix) {
    const absolute = resolve(profile);
    if (dirname(absolute) !== resolve(tmpdir()) || !basename(absolute).startsWith(prefix)) return;
    await rm(absolute, { recursive: true, force: true, maxRetries: 4 }).catch(() => {});
}

async function startCodexConnection(executable, args, env) {
    const local = '127.0.0.1';
    const netstat = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'netstat.exe');
    const port = await new Promise((resolvePort, reject) => {
        const reservation = createServer();
        reservation.once('error', reject);
        reservation.listen(0, local, () => {
            const selected = reservation.address().port;
            reservation.close(error => error ? reject(error) : resolvePort(selected));
        });
    });
    const child = spawn(executable, [...args, '--remote-debugging-address=' + local,
        '--remote-debugging-port=' + port], { cwd: dirname(executable), env, stdio: 'ignore', windowsHide: true });
    let stopped = false;
    const exited = new Promise(resolveExit => {
        child.once('error', () => { stopped = true; resolveExit(); });
        child.once('exit', () => { stopped = true; resolveExit(); });
    });
    const pending = new Map();
    let sequence = 0;
    let socket;

    async function connect() {
        const deadline = Date.now() + 20000;
        for (; Date.now() < deadline && !stopped; ) {
            const { stdout } = await exec(netstat, ['-ano', '-p', 'TCP'],
                { windowsHide: true, timeout: 3500 });
            const addresses = stdout.split(/\r?\n/).map(line => line.trim().split(/\s+/))
                .filter(row => row[0] === 'TCP' && row[1]?.endsWith(':' + port) &&
                    (row[2] === '0.0.0.0:0' || row[2] === '[::]:0'));
            if (addresses.some(row => row[1] !== local + ':' + port || Number(row.at(-1)) !== child.pid)) {
                throw new Error('本機外觀連線的位址或程式不符');
            }
            if (addresses.length) {
                const base = 'http://' + local + ':' + port;
                const targets = await fetch(base + '/json/list', {
                    redirect: 'error', signal: AbortSignal.timeout(1200)
                }).then(response => response.json()).catch(() => null);
                const page = Array.isArray(targets) && targets.find(isCodexMain);
                if (page?.webSocketDebuggerUrl) {
                    const url = new URL(page.webSocketDebuggerUrl);
                    if (url.protocol !== 'ws:' || url.hostname !== local || Number(url.port) !== port ||
                        url.username || url.password || url.search || url.hash ||
                        !/^\/devtools\/page\/[\w-]+$/.test(url.pathname)) throw new Error('外觀通道位址不符');
                    socket?.close();
                    socket = new WebSocket(url);
                    socket.addEventListener('message', event => {
                        let message;
                        try { message = JSON.parse(event.data); } catch { return; }
                        pending.get(message.id)?.(message);
                    });
                    await new Promise((resolveOpen, reject) => {
                        const timeout = setTimeout(() => reject(new Error('外觀通道連線逾時')), 3000);
                        socket.addEventListener('open', () => { clearTimeout(timeout); resolveOpen(); }, { once: true });
                        socket.addEventListener('error', () => {
                            clearTimeout(timeout);
                            reject(new Error('無法連線到外觀通道'));
                        }, { once: true });
                    });
                    return;
                }
            }
            await delay(330);
        }
        throw new Error('未找到可套用外觀的 Codex 主視窗');
    }

    function call(method, params = {}, sessionId) {
        return new Promise((resolveCall, reject) => {
            const id = ++sequence;
            const timeout = setTimeout(() => {
                pending.delete(id);
                reject(new Error('外觀指令逾時'));
            }, 4500);
            pending.set(id, message => {
                pending.delete(id);
                clearTimeout(timeout);
                if (message.error) reject(new Error('Codex 拒絕外觀指令'));
                else resolveCall(message.result);
            });
            try { socket.send(JSON.stringify({ id, method, params, sessionId })); }
            catch (error) { pending.delete(id); clearTimeout(timeout); reject(error); }
        });
    }
    return { call, connect, exited, isRunning: () => !stopped, stop: () => child.kill(), disconnect: () => socket?.close() };
}

function createPipe(executable, args, env = process.env, diagnose = false) {
    const child = spawn(executable, [...args, '--remote-debugging-pipe'], {
        stdio: ['ignore', 'ignore', diagnose ? 'pipe' : 'ignore', 'pipe', 'pipe'],
        windowsHide: true,
        env,
        cwd: dirname(executable)
    });
    let sequence = 0;
    let buffer = Buffer.alloc(0);
    const pending = new Map();
    let closed;
    function end(reason) {
        closed = reason;
        for (const request of pending.values()) request.finish(reason);
    }
    child.once('error', error => end(new Error('無法啟動目標程式 ' + (error.code || ''))));
    child.stderr?.on('data', chunk => {
        for (const line of chunk.toString().split(/\r?\n/)) {
            if (/debugging pipe|package identity|fatal|access is denied/i.test(line)) console.error(line.slice(0, 300));
        }
    });
    const exited = new Promise(resolveExit => child.once('close', code => {
        end(new Error('視窗已關閉或不支援私用偵錯管道' + (diagnose ? '（結束碼 ' + code + '）' : '')));
        resolveExit();
    }));
    child.stdio[3].on('error', () => end(new Error('私用偵錯管道已關閉')));
    child.stdio[4].on('error', () => end(new Error('私用偵錯管道已關閉')));
    child.stdio[4].on('data', chunk => {
        buffer = Buffer.concat([buffer, chunk]);
        let separator;
        while ((separator = buffer.indexOf(0)) >= 0) {
            const frame = buffer.subarray(0, separator);
            buffer = buffer.subarray(separator + 1);
            if (!frame.length) continue;
            let message;
            try { message = JSON.parse(frame.toString('utf8')); }
            catch { continue; }
            const request = pending.get(message.id);
            if (request) request.finish(message.error ? new Error('程式拒絕外觀指令') : null, message.result);
        }
    });
    function call(method, params = {}, sessionId) {
        if (closed) return Promise.reject(closed);
        return new Promise((resolveCall, reject) => {
            const id = ++sequence;
            const timeout = setTimeout(() => finish(new Error('私用偵錯管道沒有回應')), 4000);
            function finish(error, result) {
                clearTimeout(timeout);
                pending.delete(id);
                if (error) reject(error);
                else resolveCall(result);
            }
            pending.set(id, { finish });
            child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
        });
    }
    return { call, exited, stop: () => child.kill() };
}

function isCodexMain({ type, url }) {
    try {
        const parsed = new URL(url);
        return type === 'page' && parsed.protocol === 'app:' && parsed.hostname === '-' &&
            parsed.pathname === '/index.html' && (parsed.searchParams.get('initialRoute') || '/') === '/';
    } catch { return false; }
}

async function findPage(pipe, match) {
    const limit = Date.now() + 12000;
    while (Date.now() < limit) {
        const { targetInfos } = await pipe.call('Target.getTargets');
        const page = targetInfos.find(match);
        if (page) return pipe.call('Target.attachToTarget', { targetId: page.targetId, flatten: true });
        await delay(150);
    }
    throw new Error('找不到符合預期的 Codex 主視窗');
}

async function install(pipe, sessionId, official = false) {
    let result;
    const expression = official
        ? 'location.href.startsWith("app://-/index.html") && (globalThis.__localMatrixSkipIntro=' + (process.env.MATRIX_INTRO !== '1') + ', (' + source + '))'
        : source;
    for (let attempt = 0; attempt < 20; attempt++) {
        result = await pipe.call('Runtime.evaluate', { expression, returnByValue: true }, sessionId);
        if (result.result?.value === true) break;
        if (result.exceptionDetails) throw new Error('字元雨無法在這個視窗載入');
        await delay(150);
    }
    if (result?.result?.value !== true) throw new Error('字元雨未取得視窗畫布');
    await pipe.call('Page.enable', {}, sessionId);
    await pipe.call('Page.addScriptToEvaluateOnNewDocument', {
        source: 'if (self===top && location.href.startsWith("app://-/index.html")) ' +
            'addEventListener("DOMContentLoaded", () => {' +
            'globalThis.__localMatrixSkipIntro=true;' + source + ';}, {once:true});'
    }, sessionId);
}

async function keepBackground(pipe) {
    const check = await pipe.call('Runtime.evaluate', {
        expression: `(() => {
            if (!location.href.startsWith('app://-/index.html')) return 'waiting';
            const layer = document.getElementById('local-codex-matrix');
            if (!layer) {
                globalThis.__localMatrixSkipIntro = true;
                ${source};
            }
            return document.getElementById('local-codex-matrix')?.dataset.phase || 'waiting';
        })()`,
        returnByValue: true
    });
    return check.result?.value;
}

async function runPreview(edge, directory) {
    const profile = await mkdtemp(join(tmpdir(), 'codex-matrix-preview-'));
    const fixture = join(profile, 'preview.html');
    await writeFile(fixture, `<!doctype html><meta charset="utf-8"><title>Codex Matrix</title>
      <style>body{margin:0;background:#030603;color:#A9EBBA;font:18px Consolas,sans-serif}
      main{margin:14vh auto;width:min(640px,78vw);padding:34px;border:1px solid #285337;border-radius:8px}
      h1{font-weight:normal}input{width:90%;background:#09140d;color:#A9EBBA;border:1px solid #376747;padding:14px}</style>
      <main><h1>Codex Matrix</h1><p>Digital rain · 字符雨</p><input aria-label="Type here · 输入测试" value="Type here · 输入测试"></main>`);
    const url = pathToFileURL(fixture).href;
    const pipe = createPipe(edge, ['--headless=new', '--disable-gpu', '--no-first-run',
        '--no-default-browser-check', '--window-size=1080,700', '--user-data-dir=' + profile, url]);
    try {
        const { sessionId } = await findPage(pipe, item => item.type === 'page' && item.url === url);
        await install(pipe, sessionId);
        async function capture(name) {
            const { data } = await pipe.call('Page.captureScreenshot', { format: 'png' }, sessionId);
            await writeFile(resolve(directory, name), Buffer.from(data, 'base64'));
        }
        await delay(240);
        await capture('startup-preview.png');
        await delay(1300);
        const check = await pipe.call('Runtime.evaluate', {
            expression: `(() => {
                const field = document.querySelector('input');
                field.focus();
                const rect = field.getBoundingClientRect();
                return document.activeElement === field &&
                    document.elementFromPoint(rect.x + 15, rect.y + 12) === field &&
                    getComputedStyle(document.querySelector('#local-codex-matrix')).pointerEvents === 'none';
            })()`,
            returnByValue: true
        }, sessionId);
        if (check.result?.value !== true) throw new Error('預覽輸入欄受到動畫遮擋');
        await capture('rain-preview.png');
        console.log('動畫、背景和輸入欄命中測試通過。');
    } finally {
        await pipe.call('Browser.close').catch(() => {});
        await Promise.race([pipe.exited, delay(3000)]);
        await removeTestProfile(profile, 'codex-matrix-preview-');
    }
}

async function launchCodex(executable, isolated = false) {
    if (!/^[a-z]:\\Program Files\\WindowsApps\\OpenAI\.Codex_[^\\]+\\app\\ChatGPT\.exe$/i.test(executable)) {
        throw new Error('找不到目前使用者的 Codex Store 版');
    }
    const profile = isolated ? await mkdtemp(join(tmpdir(), 'codex-matrix-isolated-')) : null;
    const env = profile ? {
        ...process.env, CODEX_HOME: join(profile, 'codex'), CODEX_ELECTRON_USER_DATA_PATH: join(profile, 'window')
    } : process.env;
    if (profile) await Promise.all([mkdir(env.CODEX_HOME), mkdir(env.CODEX_ELECTRON_USER_DATA_PATH)]);
    const args = profile ? ['--user-data-dir=' + env.CODEX_ELECTRON_USER_DATA_PATH] : [];
    const pipe = await startCodexConnection(executable, args, env);
    try {
        await pipe.connect();
        await install(pipe, undefined, true);
        if (isolated) {
            let state;
            let consecutive = 0;
            for (let attempt = 0; attempt < 16; attempt++) {
                await delay(400);
                state = await keepBackground(pipe);
                consecutive = state === 'background' ? consecutive+1 : 0;
                if (consecutive >= 3) break;
            }
            if (consecutive < 3) throw new Error('官方視窗未完成開場轉場（' + state + '）');
        }
        console.log('已套用 Matrix 外觀。');
        let failures = 0;
        while (!isolated && pipe.isRunning() && failures < 3) {
            await delay(1600);
            if (!pipe.isRunning()) break;
            try {
                if (await keepBackground(pipe) !== 'background') {
                    await pipe.connect();
                    await install(pipe, undefined, true);
                }
                failures = 0;
            } catch {
                try {
                    if (!pipe.isRunning()) break;
                    await pipe.connect();
                    await install(pipe, undefined, true);
                    failures = 0;
                } catch {
                    failures++;
                }
            }
        }
    } catch (error) {
        console.error(error.message + '。若程式已開啟，仍可正常操作。');
        process.exitCode = 1;
    } finally {
        if (profile) {
            pipe.disconnect();
            pipe.stop();
            await pipe.exited;
            await removeTestProfile(profile, 'codex-matrix-isolated-');
        }
    }
    await pipe.exited;
    pipe.disconnect();
}

if (process.argv[2] === '--preview') await runPreview(process.argv[3], process.argv[4]);
else if (process.argv[2] === '--test-codex') await launchCodex(process.argv[3], true);
else await launchCodex(process.argv[2] || '');


