// Node and the installed Chrome only. Use private pipes, no debugging port.
import { spawn } from 'node:child_process';
import { once, EventEmitter } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

const executable = process.env.CHROME_PATH || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const quote = JSON.stringify;
export function launch(profile, url, errors) {
  const child = spawn(executable, ['--headless', '--no-first-run', '--disable-background-networking',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--disable-default-apps', '--disable-dev-shm-usage', '--remote-debugging-pipe', '--user-data-dir=' + profile],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const pending = new Map(), events = new EventEmitter();
  let id = 0, buffer = '';
  function send(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Chrome timed out during ' + method)), 15000);
      pending.set(++id, { resolve, reject, timer });
      child.stdio[3].write(quote({ id, method, params, sessionId }) + '\0');
    });
  }
  child.once('exit', () => {
    for (const task of pending.values()) task.reject(Error('Chrome exited before the check finished'));
  });
  child.stdio[4].setEncoding('utf8').on('data', chunk => {
    const messages = (buffer + chunk).split('\0');
    buffer = messages.pop();
    for (const line of messages) {
      const { id, error, result, method, sessionId, params } = JSON.parse(line);
      if (id) {
        const task = pending.get(id);
        pending.delete(id);
        clearTimeout(task.timer);
        if (error) task.reject(Error(error.message));
        else task.resolve(result);
      } else if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      else if (method === 'Network.requestWillBeSent' && params.request.url !== url) errors.push(params.request.url);
      else if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.push(params.entry.text);
      else events.emit(sessionId + method);
    }
  });

  async function newPage(width) {
    // A width starts an isolated return. Device tests intentionally share the profile.
    const context = width ? await send('Target.createBrowserContext') : {};
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', ...context });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    await Promise.all(['Page', 'Runtime', 'Network', 'Log'].map(domain => call(domain + '.enable')));
    await call('Emulation.setDeviceMetricsOverride', { width: width || 1280, height: 880, deviceScaleFactor: 1, mobile: false });
    await call('Emulation.setFocusEmulationEnabled', { enabled: true });
    async function navigate(method, params) {
      const loaded = once(events, sessionId + 'Page.loadEventFired', { signal: AbortSignal.timeout(10000) });
      await call(method, params);
      await loaded;
    }
    function checkControls() {
      const inspect = () => {
        const ids = new Set(), names = new Set();
        for (const n of document.querySelectorAll('[id],input[name],select[name],textarea[name]')) {
          if (n.id && ids.has(n.id)) throw Error('Duplicate ID '+n.id);
          ids.add(n.id);
          if (!n.name || !n.matches('input,select,textarea')) continue;
          const key = n.type==='radio' ? n.name+':'+n.value : n.name;
          if (names.has(key)) throw Error('Duplicate control '+key);
          names.add(key);
        }
      };
      // Check even intermediate keystrokes before the next driver action.
      document.addEventListener('input',inspect);
      new MutationObserver(inspect).observe(document,{childList:true,subtree:true});
    }
    await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+checkControls+')()'});
    await navigate('Page.navigate', { url });
    async function evaluate(fn, ...args) {
      const expression = '(' + fn + ')(...' + quote(args) + ')';
      const reply = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (reply.exceptionDetails) throw Error(reply.exceptionDetails.exception.description);
      return reply.result.value;
    }
    async function key(code) {
      const special = { Tab: 9, ArrowRight: 39, Space: 32, End: 35, Backspace: 8, '.': 190, ',': 188, '-': 189 };
      const key = code === 'Space' ? ' ' : code;
      const windowsVirtualKeyCode = special[code] ?? key.toUpperCase().charCodeAt(0);
      await call('Input.dispatchKeyEvent', { type: 'keyDown', key, windowsVirtualKeyCode, text: key.length === 1 ? key : '' });
      await call('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode });
    }
    const type = async text => { for (const character of text) await key(character); };
    function locator(selector, index = 0) {
      const all = fn => evaluate('s => (' + fn + ')(Array.from(document.querySelectorAll(s)))', selector);
      const read = fn => all('nodes => (' + fn + ')(nodes[' + index + '])');
      const count = () => all(nodes => nodes.length);
      const click = async () => {
        const point = await read(n => {
          if (!n || n.disabled) return;
          n.scrollIntoView({ block: 'center' });
          const b = n.getBoundingClientRect();
          if (b.width && b.height) return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        });
        if (!point) throw Error('Missing, hidden or disabled control ' + selector);
        for (const type of ['mousePressed', 'mouseReleased'])
          await call('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      };
      return {
        evaluate: read, evaluateAll: all, count, click,
        all: async () => Array.from({ length: await count() }, (_, i) => locator(selector, i)),
        innerText: () => read(n => n.innerText), textContent: () => read(n => n.textContent),
        getAttribute: name => read('n => n.getAttribute(' + quote(name) + ')'),
        inputValue: () => read(n => n.value), isChecked: () => read(n => n.checked),
        isDisabled: () => read(n => n.disabled),
        async fill(text) {
          await click();
          await read(n => n.select());
          if (text) await call('Input.insertText', { text });
          else await key('Backspace');
        },
        async selectOption(value) {
          await read(n => n.focus());
          await type(await locator(selector + ' option[value="' + value + '"]').textContent());
          if (await read(n => n.value) !== value) throw Error('Could not select ' + value + ' in ' + selector);
        },
        async waitFor() {
          for (let i = 0; i < 500; i++) { if (await count()) return; await delay(20); }
          throw Error('Missing ' + selector + ' on ' + await evaluate(() => document.title));
        },
      };
    }
    return {
      locator, evaluate, key, type,
      realFocus: () => call('Emulation.setFocusEmulationEnabled',{enabled:false}),
      foreground: () => call('Page.bringToFront'),
      reload: () => navigate('Page.reload'),
      async goBack() {
        const { currentIndex, entries } = await call('Page.getNavigationHistory');
        const navigated = once(events, sessionId + 'Page.navigatedWithinDocument', { signal: AbortSignal.timeout(8000) });
        await call('Page.navigateToHistoryEntry', { entryId: entries[currentIndex - 1].id });
        await navigated;
      },
      addInitScript: fn => call('Page.addScriptToEvaluateOnNewDocument', { source: '(' + fn + ')()' }),
      close: () => send('Target.closeTarget', { targetId }),
    };
  }
  return { newPage, async close() {
    const closed = once(child, 'exit');
    await send('Browser.close');
    await closed;
  } };
}
