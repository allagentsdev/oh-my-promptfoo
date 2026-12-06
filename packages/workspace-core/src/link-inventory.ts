import { isAbsolute, sep } from "node:path";

interface LinkEntry {
  path: string;
  kind?: string;
  size?: number;
  target?: string;
}
const components = (target: string) =>
  (sep === "/" ? target : target.replaceAll(sep, "/")).split("/");

// Resolve only names in the hashed inventory. Never traverse a host link.
export function validateLinks(entries: readonly LinkEntry[], allowDangling = false): void {
  const index = new Map(entries.map((entry) => [entry.path, entry]));
  for (const entry of entries) {
    if (entry.target === undefined) continue;
    if (isAbsolute(entry.target)) throw new Error(`Absolute symlink: ${entry.path}`);
    const parent = entry.path.split("/").slice(0, -1);
    const pending = components(entry.target).reverse();
    let hops = 1;
    let current: LinkEntry | undefined;
    while (pending.length) {
      const part = pending.pop()!;
      if (
        current &&
        (current.kind === "file" || (current.kind === undefined && current.size !== undefined))
      )
        throw new Error(`Non-directory in local symlink: ${entry.path}`);
      if (!part || part === ".") continue;
      if (part === "..") {
        if (!parent.length) throw new Error(`Escaping local symlink: ${entry.path}`);
        parent.pop();
        current = undefined;
        continue;
      }
      current = index.get([...parent, part].join("/"));
      if (!current && !allowDangling)
        throw new Error(`Missing or excluded local symlink target: ${entry.path}`);
      if (current?.target !== undefined) {
        if (++hops > 40) throw new Error(`Unsafe local symlink chain: ${entry.path}`);
        pending.push(...components(current.target).reverse());
        current = undefined;
      } else parent.push(part);
    }
  }
}
