// The properties of every `*Settings` setter, read from the declarations in src/types with the TypeScript compiler.
// test/unit/core/option-check.test.mjs checks them against SETTINGS_OPTIONS in src/core/option-check.js.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ts = createRequire(import.meta.url)('typescript')
const TYPES = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/types')

/** @returns {Record<string, string[]>} setting name (e.g. 'flowSettings') to the names of its properties */
export function typedSettings() {
    const files = fs
        .readdirSync(TYPES, { recursive: true })
        .filter((f) => String(f).endsWith('.d.ts'))
        .map((f) => path.join(TYPES, String(f)))
    const program = ts.createProgram(files, { strict: true, noEmit: true })
    const checker = program.getTypeChecker()
    const out = {}

    const add = (name, type, depth = 0) => {
        for (const t of type.isUnion() ? type.types : [type]) {
            if (!(t.flags & ts.TypeFlags.Object) && !t.isIntersection()) continue
            if (checker.isArrayType(t) || checker.isTupleType(t) || t.getCallSignatures().length) continue
            for (const property of checker.getPropertiesOfType(t)) {
                ;(out[name] = out[name] || new Set()).add(property.name)
                // settings objects inside settings objects, e.g. flowSettings.bundleSettings
                if (/Settings$/.test(property.name) && depth < 2) add(property.name, checker.getTypeOfSymbol(property), depth + 1)
            }
        }
    }

    const visit = (node) => {
        if ((ts.isMethodSignature(node) || ts.isPropertySignature(node)) && /Settings$/.test(node.name.getText())) {
            if (ts.isPropertySignature(node) && node.type) add(node.name.getText(), checker.getTypeFromTypeNode(node.type))
            else node.parameters?.forEach((p) => p.type && add(node.name.getText(), checker.getTypeFromTypeNode(p.type)))
        }
        ts.forEachChild(node, visit)
    }
    program.getSourceFiles().filter((s) => path.resolve(s.fileName).startsWith(path.resolve(TYPES))).forEach(visit)

    return Object.fromEntries(Object.entries(out).sort().map(([k, v]) => [k, [...v].sort()]))
}
