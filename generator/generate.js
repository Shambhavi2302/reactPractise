const fs = require("fs");
const path = require("path");

const featureName = process.argv[2];

if (!featureName) {
  console.log("Please provide feature name");
  console.log("Example:");
  console.log("npm run generate Customer");
  process.exit();
}

const baseFolder = path.join(
  process.cwd(),
  "src",
  "features",
  featureName
);

const folders = [
  "components",
  "services",
  "hooks",
  "types",
  "tests",
  "pages"
];

folders.forEach(folder => {
  fs.mkdirSync(
    path.join(baseFolder, folder),
    { recursive: true }
  );
});

const pageTemplate = `
import React from "react";

const ${featureName}Page = () => {
  return (
    <div>
      ${featureName} Page
    </div>
  );
};

export default ${featureName}Page;
`;

const serviceTemplate = `
export const get${featureName}s = async () => {
  return [];
};
`;

const typeTemplate = `
export interface ${featureName} {
  id: string;
}
`;

const testTemplate = `
describe("${featureName}", () => {
  test("should render", () => {});
});
`;

fs.writeFileSync(
  path.join(
    baseFolder,
    "pages",
    `${featureName}Page.tsx`
  ),
  pageTemplate
);

fs.writeFileSync(
  path.join(
    baseFolder,
    "services",
    `${featureName}.service.ts`
  ),
  serviceTemplate
);

fs.writeFileSync(
  path.join(
    baseFolder,
    "types",
    `${featureName}.types.ts`
  ),
  typeTemplate
);

fs.writeFileSync(
  path.join(
    baseFolder,
    "tests",
    `${featureName}.test.ts`
  ),
  testTemplate
);

console.log(
  `${featureName} feature generated successfully`
);