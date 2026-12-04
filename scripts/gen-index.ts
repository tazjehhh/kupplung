/** Erzeugt lib/species-data.ts mit statischen Imports aller data/species/*.json (Bundler-freundlich). */
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dir = join(import.meta.dirname, "..", "data", "species");
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
const id = (f: string) => "d_" + f.replace(/\W/g, "_");
writeFileSync(join(import.meta.dirname, "..", "lib", "species-data.ts"),
  `// Automatisch erzeugt von scripts/gen-index.ts – nicht von Hand bearbeiten.\nimport type { Species } from "@/lib/types";\n` +
  files.map((f) => `import ${id(f)} from "@/data/species/${f}";`).join("\n") +
  `\n\nexport const SPECIES_DATA = [\n${files.map((f) => `  ...(${id(f)} as unknown as Species[]),`).join("\n")}\n];\n`);
console.log(`${files.length} Dateien indiziert`);
