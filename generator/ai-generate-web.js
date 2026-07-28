require("dotenv").config();
const http = require("http");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");

const featureName = process.argv[2];
const description = process.argv.slice(3).join(" ");

if (!featureName) {
  console.error("Usage: npm run ai-generate-web FeatureName \"description\"");
  process.exit(1);
}
if (!description) {
  console.error("Usage: npm run ai-generate-web FeatureName \"description\"");
  process.exit(1);
}

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey || apiKey === "your-gemini-api-key-here") {
  console.error("GEMINI_API_KEY is not set in your .env file.");
  process.exit(1);
}

const PORT = 3333;

// ── HTML UI served to the browser ──────────────────────────────────────────
const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>AI Generate · ${featureName}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', sans-serif; background: #1e1e2e; color: #cdd6f4; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .card { background: #313244; border-radius: 12px; padding: 32px; width: 560px; box-shadow: 0 8px 32px rgba(0,0,0,0.4); }
    h1 { font-size: 20px; color: #89b4fa; margin-bottom: 6px; }
    .desc { font-size: 13px; color: #a6adc8; margin-bottom: 24px; }
    button { width: 100%; padding: 12px; background: #89b4fa; color: #1e1e2e; border: none; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; transition: opacity 0.2s; }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    #log { margin-top: 20px; display: flex; flex-direction: column; gap: 6px; }
    .row { display: flex; align-items: center; gap: 10px; font-size: 14px; }
    .icon { font-size: 16px; width: 20px; text-align: center; }
    .pending { color: #6c7086; }
    .active  { color: #f9e2af; }
    .done    { color: #a6e3a1; }
    .error   { color: #f38ba8; }
    .spinner { display: inline-block; width: 14px; height: 14px; border: 2px solid #f9e2af; border-top-color: transparent; border-radius: 50%; animation: spin 0.7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
<div class="card">
  <h1>Generating · ${featureName}</h1>
  <p class="desc">${description.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>
  <button id="btn" onclick="run()">Generate with Gemini AI</button>
  <div id="log"></div>
</div>
<script>
  const API_KEY   = ${JSON.stringify(apiKey)};
  const FEATURE   = ${JSON.stringify(featureName)};
  const DESC      = ${JSON.stringify(description)};

  const steps = [
    { id: 'types',   label: 'TypeScript types' },
    { id: 'service', label: 'Service layer'     },
    { id: 'hook',    label: 'Custom hook'       },
    { id: 'page',    label: 'Page component'    },
    { id: 'test',    label: 'Tests'             },
    { id: 'save',    label: 'Writing files'     },
  ];

  function renderLog(states) {
    const log = document.getElementById('log');
    log.innerHTML = steps.map(s => {
      const state = states[s.id] || 'pending';
      let icon = state === 'done' ? '✔' : state === 'error' ? '✖' : state === 'active' ? '<span class="spinner"></span>' : '○';
      return \`<div class="row \${state}"><span class="icon">\${icon}</span><span>\${s.label}</span></div>\`;
    }).join('');
  }

  async function callGemini(prompt) {
    const url = \`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=\${API_KEY}\`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const data = await r.json();
    if (data.error) throw new Error(data.error.message);
    return data.candidates[0].content.parts[0].text;
  }

  function extractCode(text) {
    const m = text.match(/\`\`\`(?:tsx?|jsx?|typescript|javascript)?\\n([\\s\\S]*?)\`\`\`/);
    return m ? m[1].trim() : text.trim();
  }

  async function run() {
    document.getElementById('btn').disabled = true;
    const states = {};
    const set = (id, v) => { states[id] = v; renderLog(states); };

    try {
      set('types', 'active');
      const typesRaw = await callGemini(
        \`You are a senior TypeScript developer. Generate ONLY the TypeScript interfaces/types for a React feature called "\${FEATURE}". Description: "\${DESC}". Export a main interface \${FEATURE} with realistic typed fields. No imports unless from a local file. Return only raw TypeScript code, no markdown.\`
      );
      set('types', 'done');

      set('service', 'active');
      const serviceRaw = await callGemini(
        \`You are a senior TypeScript developer. Generate ONLY the service file for a React feature called "\${FEATURE}". Description: "\${DESC}". Import \${FEATURE} type from "../types/\${FEATURE}.types". Export async CRUD functions using fetch() with "/api/\${FEATURE.toLowerCase()}s" paths. Return typed data. Return only raw TypeScript code, no markdown.\`
      );
      set('service', 'done');

      set('hook', 'active');
      const hookRaw = await callGemini(
        \`You are a senior TypeScript developer. Generate ONLY a custom React hook file "use\${FEATURE}.ts" for a feature called "\${FEATURE}". Description: "\${DESC}". Import types from "../types/\${FEATURE}.types" and service from "../services/\${FEATURE}.service". Use useState and useEffect. Return data, loading, error and mutate functions. Return only raw TypeScript code, no markdown.\`
      );
      set('hook', 'done');

      set('page', 'active');
      const pageRaw = await callGemini(
        \`You are a senior TypeScript developer. Generate ONLY the main React page component "\${FEATURE}Page.tsx". Description: "\${DESC}". Import and use the hook from "../hooks/use\${FEATURE}". Show loading and error states. Use only inline styles or plain classNames (no CSS-in-JS). Export as default. Return only raw TSX code, no markdown.\`
      );
      set('page', 'done');

      set('test', 'active');
      const testRaw = await callGemini(
        \`You are a senior TypeScript developer. Generate ONLY Jest + React Testing Library tests for "\${FEATURE}Page" (import from "../pages/\${FEATURE}Page"). Mock the hook "../hooks/use\${FEATURE}". Include 3 tests: renders without crashing, shows loading state, renders data. Return only raw TypeScript test code, no markdown.\`
      );
      set('test', 'done');

      set('save', 'active');
      const payload = {
        types:   extractCode(typesRaw),
        service: extractCode(serviceRaw),
        hook:    extractCode(hookRaw),
        page:    extractCode(pageRaw),
        test:    extractCode(testRaw),
      };

      const res = await fetch('/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Server failed to write files');
      set('save', 'done');

      document.getElementById('btn').textContent = 'Done! You can close this tab.';

    } catch (err) {
      const active = Object.entries(states).find(([,v]) => v === 'active');
      if (active) set(active[0], 'error');
      const row = document.createElement('div');
      row.className = 'row error';
      row.style.marginTop = '8px';
      row.textContent = '✖  ' + err.message;
      document.getElementById('log').appendChild(row);
      document.getElementById('btn').disabled = false;
      document.getElementById('btn').textContent = 'Retry';
    }
  }
</script>
</body>
</html>`;

// ── HTTP server ─────────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(html);
    return;
  }

  if (req.method === "POST" && req.url === "/save") {
    let body = "";
    req.on("data", chunk => (body += chunk));
    req.on("end", () => {
      try {
        const files = JSON.parse(body);
        const base = path.join(process.cwd(), "src", "features", featureName);

        ["components", "services", "hooks", "types", "tests", "pages"].forEach(f =>
          fs.mkdirSync(path.join(base, f), { recursive: true })
        );

        fs.writeFileSync(path.join(base, "types",    `${featureName}.types.ts`),   files.types);
        fs.writeFileSync(path.join(base, "services", `${featureName}.service.ts`), files.service);
        fs.writeFileSync(path.join(base, "hooks",    `use${featureName}.ts`),      files.hook);
        fs.writeFileSync(path.join(base, "pages",    `${featureName}Page.tsx`),    files.page);
        fs.writeFileSync(path.join(base, "tests",    `${featureName}.test.tsx`),   files.test);

        console.log(`\n  ✔  src/features/${featureName}/types/${featureName}.types.ts`);
        console.log(`  ✔  src/features/${featureName}/services/${featureName}.service.ts`);
        console.log(`  ✔  src/features/${featureName}/hooks/use${featureName}.ts`);
        console.log(`  ✔  src/features/${featureName}/pages/${featureName}Page.tsx`);
        console.log(`  ✔  src/features/${featureName}/tests/${featureName}.test.tsx`);
        console.log(`\n"${featureName}" generated successfully!\n`);

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));

        setTimeout(() => server.close(), 1500);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(PORT, "127.0.0.1", () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\nGenerating "${featureName}" feature with Gemini AI...`);
  console.log(`Opening browser at ${url}\n`);
  exec(`start ${url}`);
});
