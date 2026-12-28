import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

/**
 * Builds a static frontend preview into ./out for GitHub Pages.
 *
 * GitHub Pages cannot execute Next.js server-side route handlers, so this
 * script temporarily moves src/app/api and src/app/auth/callback out of the
 * way during static export and always restores them in `finally`.
 */
const root = process.cwd();
const outDir = path.join(root, "out");
const dynamicDirs = [
  {
    src: path.join(root, "src", "app", "api"),
    bak: path.join(root, ".api-gh-pages-backup"),
  },
  {
    src: path.join(root, "src", "app", "auth", "callback"),
    bak: path.join(root, ".auth-callback-gh-pages-backup"),
  },
  {
    src: path.join(root, "src", "proxy.ts"),
    bak: path.join(root, ".proxy-gh-pages-backup.ts"),
  },
];

try {
  for (const item of dynamicDirs) {
    if (fs.existsSync(item.bak)) {
      throw new Error(`Backup directory already exists: ${item.bak}`);
    }
    if (fs.existsSync(item.src)) {
      fs.renameSync(item.src, item.bak);
    }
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
  for (const item of dynamicDirs) {
    if (fs.existsSync(item.bak) && !fs.existsSync(item.src)) {
      fs.renameSync(item.bak, item.src);
    }
  }
}
