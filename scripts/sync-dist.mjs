// 把 Next 的静态导出（.next-export）同步到 dist/。
//
// 下一步构建会先把导出写到 .next-export，再逐项同步到 dist：
// 删除陈旧文件用 unlink，不 rmdir dist 本身，这样即使某个进程
// 正把 dist 当作工作目录（Windows 上 rmdir 会 EBUSY），构建照样成立。
// 平台只认最终的 dist/。

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const src = ".next-export";
const dest = "dist";

if (!existsSync(src)) {
  console.error(`sync-dist: ${src} 不存在，导出没有生成`);
  process.exit(1);
}

const out = [];

function walk(dir, prefix = "") {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = prefix ? join(prefix, name) : name;
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, rel);
    else out.push(rel);
  }
}

function removeStale(dir, prefix = "") {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    const full = join(dir, name);
    const rel = prefix ? join(prefix, name) : name;
    const stat = statSync(full);
    if (stat.isDirectory()) {
      removeStale(full, rel);
      if (!kept.has(rel) && !keptPrefixes.has(rel)) {
        try {
          rmSync(full, { recursive: false });
        } catch {
          /* 目录删不掉就留着，下次再说 */
        }
      }
    } else if (!kept.has(rel)) {
      try {
        rmSync(full, { force: true });
      } catch {
        /* 被占用的旧文件删不掉，不阻断构建 */
      }
    }
  }
}

const out = [];
walk(src);
const kept = new Set(out);
const keptPrefixes = new Set();
for (const rel of out) {
  const parts = rel.split(/[\\/]/);
  for (let i = 1; i < parts.length; i += 1) keptPrefixes.add(join(...parts.slice(0, i)));
}

mkdirSync(dest, { recursive: true });
removeStale(dest);
for (const rel of out) {
  const from = join(src, rel);
  const to = join(dest, rel);
  mkdirSync(join(to, ".."), { recursive: true });
  cpSync(from, to);
}
console.log(`sync-dist: ${out.length} files → ${dest}`);
