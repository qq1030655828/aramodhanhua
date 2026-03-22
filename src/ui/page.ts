export function renderUiPage(port: number) {
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ASA Localization Tool UI</title>
    <style>
      :root { color-scheme: light dark; }
      body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 0; padding: 24px; }
      h1 { margin: 0 0 12px; }
      .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
      .card { border: 1px solid #6664; border-radius: 10px; padding: 16px; }
      .row { display: grid; gap: 8px; margin-bottom: 10px; }
      label { font-size: 12px; opacity: .8; }
      input, select, button, textarea { width: 100%; box-sizing: border-box; padding: 8px; border-radius: 8px; border: 1px solid #6666; background: transparent; }
      button { cursor: pointer; font-weight: 600; }
      textarea { min-height: 120px; white-space: pre; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      .ok { color: #0a8a2a; }
      .err { color: #b3261e; }
    </style>
  </head>
  <body>
    <h1>ASA Localization Tool UI</h1>
    <p>本地地址: <code>http://127.0.0.1:${port}</code></p>

    <div class="grid">
      <section class="card">
        <h2>Doctor</h2>
        <button id="doctorBtn">运行诊断</button>
        <textarea id="doctorOut" readonly></textarea>
      </section>

      <section class="card">
        <h2>Export Strings</h2>
        <div class="row"><label>target</label><input id="exportTarget" placeholder="D:/.../ShooterGame.locres" /></div>
        <div class="row"><label>out</label><input id="exportOut" placeholder="D:/.../translations.json" /></div>
        <button id="exportBtn">执行 export-strings</button>
        <textarea id="exportOutArea" readonly></textarea>
      </section>

      <section class="card">
        <h2>Import Strings</h2>
        <div class="row"><label>input</label><input id="importInput" placeholder="D:/.../translations.json" /></div>
        <div class="row"><label>target</label><input id="importTarget" placeholder="D:/.../ShooterGame.locres" /></div>
        <div class="row"><label>locres version</label><select id="importVersion"><option>0</option><option>1</option><option>2</option><option selected>3</option></select></div>
        <button id="importBtn">执行 import-strings</button>
        <textarea id="importOutArea" readonly></textarea>
      </section>

      <section class="card">
        <h2>Merge Strings</h2>
        <div class="row"><label>base</label><input id="mergeBase" placeholder="D:/.../old.json" /></div>
        <div class="row"><label>latest</label><input id="mergeLatest" placeholder="D:/.../new.json" /></div>
        <div class="row"><label>out</label><input id="mergeOut" placeholder="D:/.../merged.json" /></div>
        <button id="mergeBtn">执行 merge-strings</button>
        <textarea id="mergeOutArea" readonly></textarea>
      </section>

      <section class="card">
        <h2>Pack / Unpack</h2>
        <div class="row"><label>unpack source</label><input id="unpackSource" placeholder="D:/.../ShooterGame-Windows_2.pak" /></div>
        <div class="row"><label>unpack dest</label><input id="unpackDest" placeholder="D:/.../workspace" /></div>
        <button id="unpackBtn">执行 unpack</button>
        <div class="row"><label>pack source</label><input id="packSource" placeholder="D:/.../workspace" /></div>
        <div class="row"><label>pack out</label><input id="packOut" placeholder="D:/.../ShooterGame-Windows_zh_Mod.pak" /></div>
        <button id="packBtn">执行 pack</button>
        <textarea id="pakOutArea" readonly></textarea>
      </section>
    </div>

    <script>
      async function call(endpoint, payload) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload || {})
        });
        return res.json();
      }

      function print(area, result) {
        area.value = JSON.stringify(result, null, 2);
      }

      doctorBtn.onclick = async () => print(doctorOut, await call('/api/doctor'));

      exportBtn.onclick = async () => print(exportOutArea, await call('/api/export-strings', {
        target: exportTarget.value,
        out: exportOut.value
      }));

      importBtn.onclick = async () => print(importOutArea, await call('/api/import-strings', {
        input: importInput.value,
        target: importTarget.value,
        locresVersion: importVersion.value
      }));

      mergeBtn.onclick = async () => print(mergeOutArea, await call('/api/merge-strings', {
        base: mergeBase.value,
        latest: mergeLatest.value,
        out: mergeOut.value
      }));

      unpackBtn.onclick = async () => print(pakOutArea, await call('/api/unpack', {
        source: unpackSource.value,
        dest: unpackDest.value
      }));

      packBtn.onclick = async () => print(pakOutArea, await call('/api/pack', {
        source: packSource.value,
        out: packOut.value
      }));
    </script>
  </body>
</html>`
}
