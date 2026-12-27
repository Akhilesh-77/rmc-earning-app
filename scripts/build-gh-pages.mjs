import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

/**
 * Builds a static frontend preview into ./out for GitHub Pages.
 *
 * GitHub Pages cannot execute Next.js server-side API route handlers,
 * so this script temporarily moves src/app/api out of the way for the
 * static export and always restores it afterwards.
 */
const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const backupDir = path.join(root, ".api-gh-pages-backup");
const outDir = path.join(root, "out");

const hasApi = fs.existsSync(apiDir);

try {
  if (fs.existsSync(backupDir)) {
    throw new Error("Backup directory .api-gh-pages-backup already exists. Inspect before running.");
  }

  if (hasApi) {
    fs.renameSync(apiDir, backupDir);
  }

  const nextBin = path.join(
    root,
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );

  const result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "true",
    },
  });

  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
  } else {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
    // Ensure root index.html redirects cleanly to ./home/ on static hosts
    const redirectHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="refresh" content="0; url=./home/" />
    <title>RMC Earning App</title>
  </head>
  <body>
    <p>Redirecting to <a href="./home/">RMC Earning App</a>...</p>
  </body>
</html>
`;
    fs.writeFileSync(path.join(outDir, "index.html"), redirectHtml);
    console.log("GitHub Pages static export ready in ./out");
  }
} finally {
  if (fs.existsSync(backupDir) && !fs.existsSync(apiDir)) {
    fs.renameSync(backupDir, apiDir);
  }
}
