require("dotenv").config();
// Corporate SSL proxy fix — allows Node.js to reach external APIs through
// internal certificate authorities (e.g. Zscaler). Safe for local dev scripts only.
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const path = require("path");

const featureName = process.argv[2];
// Join all remaining args so npm's quote-stripping on Windows doesn't truncate the description
const description = process.argv.slice(3).join(" ");

if (!featureName) {
  console.error("Please provide a feature name and description.");
  console.error("Example:");
  console.error('npm run ai-generate UserProfile "A user profile page with name, email, and avatar fields."');
  process.exit(1);
}

if (!description) {
  console.error("Please provide a description for the feature.");
  console.error('Example:');
  console.error(`npm run ai-generate ${featureName} "Describe what this feature should do"`);
  process.exit(1);
}

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey || apiKey === "your-gemini-api-key-here") {
  console.error("GEMINI_API_KEY is not set. Create a .env file with your key:");
  console.error("GEMINI_API_KEY=your-actual-key");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

const baseFolder = path.join(process.cwd(), "src", "features", featureName);

const folders = ["components", "services", "hooks", "types", "tests", "pages"];
folders.forEach(folder => {
  fs.mkdirSync(path.join(baseFolder, folder), { recursive: true });
});

async function generate(prompt) {
  const result = await model.generateContent(prompt);
  return result.response.text();
}

function extractCode(text) {
  // Strip markdown code fences if present
  const match = text.match(/```(?:tsx?|jsx?|typescript|javascript)?\n([\s\S]*?)```/);
  return match ? match[1].trim() : text.trim();
}

async function main() {
  console.log(`\nGenerating "${featureName}" feature with Gemini AI...\n`);

  // ── 1. TypeScript types ────────────────────────────────────────────────────
  console.log("  Generating types...");
  const typesRaw = await generate(`
You are a senior TypeScript + React developer.
Generate ONLY the TypeScript interfaces/types file for a feature called "${featureName}".
Feature description: "${description}"

Rules:
- Export a main interface called ${featureName} with realistic, typed fields.
- Add extra helper types if needed.
- No import statements unless importing from another local file.
- Return only the raw TypeScript code, no markdown, no explanation.
`);

  // ── 2. Service ──────────────────────────────────────────────────────────────
  console.log("  Generating service...");
  const serviceRaw = await generate(`
You are a senior TypeScript + React developer.
Generate ONLY the service file for a feature called "${featureName}".
Feature description: "${description}"

Rules:
- Import the ${featureName} type from "../types/${featureName}.types".
- Export async functions for CRUD operations relevant to the description (e.g. get, create, update, delete).
- Use fetch() with realistic REST endpoint paths like "/api/${featureName.toLowerCase()}s".
- Return typed data.
- Return only the raw TypeScript code, no markdown, no explanation.
`);

  // ── 3. Custom Hook ─────────────────────────────────────────────────────────
  console.log("  Generating custom hook...");
  const hookRaw = await generate(`
You are a senior TypeScript + React developer.
Generate ONLY a custom React hook file called "use${featureName}.ts" for a feature called "${featureName}".
Feature description: "${description}"

Rules:
- Import types from "../types/${featureName}.types".
- Import service functions from "../services/${featureName}.service".
- Use useState and useEffect from React.
- Return an object with data, loading, error states and any mutate functions.
- Return only the raw TypeScript code, no markdown, no explanation.
`);

  // ── 4. Page component ──────────────────────────────────────────────────────
  console.log("  Generating page component...");
  const pageRaw = await generate(`
You are a senior TypeScript + React developer.
Generate ONLY the main page component for a feature called "${featureName}".
Feature description: "${description}"

Rules:
- File is a .tsx React functional component named ${featureName}Page.
- Import and use the custom hook from "../hooks/use${featureName}".
- Show loading and error states.
- Render the feature UI described above.
- Use only inline styles or plain className strings (no CSS-in-JS libraries).
- Export as default.
- Return only the raw TSX code, no markdown, no explanation.
`);

  // ── 5. Tests ───────────────────────────────────────────────────────────────
  console.log("  Generating tests...");
  const testRaw = await generate(`
You are a senior TypeScript + React developer.
Generate ONLY the Jest + React Testing Library test file for a feature called "${featureName}".
Feature description: "${description}"

Rules:
- Test the ${featureName}Page component (import from "../pages/${featureName}Page").
- Mock the custom hook "../hooks/use${featureName}".
- Include at least 3 meaningful test cases: renders without crashing, shows loading state, shows data.
- Return only the raw TypeScript test code, no markdown, no explanation.
`);

  // ── Write files ─────────────────────────────────────────────────────────────
  const files = [
    { folder: "types",    name: `${featureName}.types.ts`,   content: typesRaw   },
    { folder: "services", name: `${featureName}.service.ts`, content: serviceRaw },
    { folder: "hooks",    name: `use${featureName}.ts`,      content: hookRaw    },
    { folder: "pages",    name: `${featureName}Page.tsx`,    content: pageRaw    },
    { folder: "tests",    name: `${featureName}.test.tsx`,   content: testRaw    },
  ];

  files.forEach(({ folder, name, content }) => {
    fs.writeFileSync(
      path.join(baseFolder, folder, name),
      extractCode(content)
    );
    console.log(`  ✔  src/features/${featureName}/${folder}/${name}`);
  });

  console.log(`\n"${featureName}" feature generated successfully!\n`);
  console.log(`Run the app and import:`);
  console.log(`  import ${featureName}Page from "./features/${featureName}/pages/${featureName}Page";\n`);
}

main().catch(err => {
  console.error("\nAI generation failed:", err.message);
  if (err.message.includes("fetch failed") || err.message.includes("ECONNREFUSED") || err.message.includes("ENOTFOUND")) {
    console.error("\nNetwork issue detected. Try the following:");
    console.error("  1. Check you have internet access to https://generativelanguage.googleapis.com");
    console.error("  2. If behind a corporate proxy, set: set HTTPS_PROXY=http://your-proxy:port");
    console.error("  3. Test connectivity: curl https://generativelanguage.googleapis.com");
  }
  process.exit(1);
});
