import { spawn } from "node:child_process";
import { access, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const stash = path.join(root, ".preview-stash");
const moves = [
  ["src/app/api", "api"],
  ["src/app/admin", "admin"],
  ["src/app/my", "my"],
];

const patches = [
  ["src/app/page.tsx", "export const revalidate = 120;", 'export const dynamic = "force-static";'],
  [
    "src/app/events/[id]/page.tsx",
    'import { getEvent, getSettings, listAffiliateItems, listAttendees } from "@/lib/db";',
    'import { getEvent, getSettings, listAffiliateItems, listAttendees, listEvents } from "@/lib/db";',
  ],
  [
    "src/app/events/[id]/page.tsx",
    `export const revalidate = 120;
export const dynamicParams = true;

export async function generateStaticParams() {
  return [];
}`,
    `export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  const events = await listEvents();
  return events.map((event: { id: string }) => ({ id: event.id }));
}`,
  ],
];

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function aside() {
  await mkdir(stash, { recursive: true });
  for (const [from, name] of moves) {
    await rename(path.join(root, from), path.join(stash, name));
  }
  for (const [file, from, to] of patches) {
    const target = path.join(root, file);
    const source = await readFile(target, "utf8");
    if (!source.includes(from)) throw new Error(`patch target missing in ${file}`);
    await writeFile(target, source.replace(from, to));
  }
}

async function restore() {
  for (const [file, from, to] of patches) {
    const target = path.join(root, file);
    if (!(await exists(target))) continue;
    const source = await readFile(target, "utf8");
    if (source.includes(to)) await writeFile(target, source.replace(to, from));
  }
  for (const [from, name] of moves) {
    const source = path.join(stash, name);
    if (await exists(source)) await rename(source, path.join(root, from));
  }
  await rm(stash, { recursive: true, force: true });
  await rm(path.join(root, "public/calendar.ics"), { force: true });
}

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env, cwd: root });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(" ")} exited ${code}`));
    });
  });
}

const env = {
  ...process.env,
  STATIC_PREVIEW: "1",
  NEXT_PUBLIC_STATIC_PREVIEW: "1",
  NEXT_PUBLIC_BASE_PATH: "/aniclub",
  NEXT_PUBLIC_SITE_URL: "https://kkgkkei.github.io/aniclub",
};

try {
  await aside();
  await run("npx", ["tsx", "scripts/write-preview-ics.ts"], env);
  await run("npx", ["next", "build"], env);
  await writeFile(path.join(root, "out", ".nojekyll"), "");
  console.log("static preview written to out/");
} finally {
  await restore();
}
