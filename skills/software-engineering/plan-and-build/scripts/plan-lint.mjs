#!/usr/bin/env node
// Checks a plan-and-build plan file against references/plan-format.md.
// Node standard library only.
//
//   node plan-lint.mjs <plan.md>                     lint one plan
//   node plan-lint.mjs <plan.md> --check-resume <repo>  also compare ticked stages with git log
//   node plan-lint.mjs --self-test                    run the fixtures in ./fixtures
//
// Exit code 1 if there are errors, 0 otherwise (warnings don't fail).

import { readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export function lintPlan(text, { resumeLog = null } = {}) {
  const findings = []
  const error = (code, msg) => findings.push({ level: 'error', code, msg })
  const warn = (code, msg) => findings.push({ level: 'warning', code, msg })

  if (!/^##\s+Motivation\b/m.test(text)) error('missing-motivation', 'no "## Motivation" section')
  if (!/^##\s+Benefits\b/m.test(text)) error('missing-benefits', 'no "## Benefits" section')
  if (!/^##\s+Execution notes\b/m.test(text)) error('missing-execution-notes', 'no "## Execution notes" section (prerequisites, commands, commit policy)')
  if (!/^##\s+Review\b/m.test(text)) warn('not-reviewed', 'no "## Review" section yet: run the adversarial review before asking for approval')

  // Stage graph: a heading followed by a fenced block.
  const graphSection = text.match(/^##\s+Stage graph\s*\n+```(\w*)[^\n]*\n([\s\S]*?)\n```/m)
  if (!graphSection) error('missing-graph', 'no "## Stage graph" section with a fenced diagram under it')

  // Stage index.
  const indexBlock = text.match(/```json stage-index\n([\s\S]*?)\n```/)
  let stages = null
  if (!indexBlock) {
    error('missing-index', 'no ```json stage-index block')
  } else {
    try {
      const parsed = JSON.parse(indexBlock[1])
      stages = Array.isArray(parsed.stages) ? parsed.stages : null
      if (!stages) error('index-shape', 'stage index has no "stages" array')
    } catch (e) {
      error('index-parse', `stage index is not valid JSON: ${e.message}`)
    }
  }

  // Stage sections.
  const headingRe = /^##\s+Stage\s+([^\s:]+):\s*(.+)$/gm
  const headings = [...text.matchAll(headingRe)].map((m) => ({ id: m[1], start: m.index }))
  const nextH2 = (from) => {
    const rest = text.slice(from + 1).search(/^##\s/m)
    return rest === -1 ? text.length : from + 1 + rest
  }
  const sections = headings.map((h) => ({ id: h.id, body: text.slice(h.start, nextH2(h.start)) }))

  // Checklist items (checked for every stage section, index or not).
  const itemFiles = new Map()
  for (const s of sections) {
    const files = new Set()
    const items = s.body.split(/^(?=- \[[ xX]\] \*\*Action\*\*:)/m).slice(1)
    if (items.length === 0) warn('stage-no-items', `stage ${s.id} has no checklist items`)
    for (const item of items) {
      const label = item.split('\n')[0].replace(/^- \[[ xX]\] \*\*Action\*\*:\s*/, '').slice(0, 50)
      const filesLine = item.match(/^\s*- \*\*Files\*\*:\s*(.+)$/m)
      const verifyLine = item.match(/^\s*- (\*\*Verify(?: \(manual\))?\*\*:.*)$/m)
      if (!filesLine) error('item-missing-files', `${s.id} "${label}": no Files line`)
      else for (const f of filesLine[1].split(',')) { const p = f.trim().replace(/^`|`$/g, ''); if (p) files.add(p) }
      if (!verifyLine) { error('item-missing-verify', `${s.id} "${label}": no Verify line`); continue }
      const v = verifyLine[1]
      const command = /^\*\*Verify\*\*:\s*`[^`]+`\s*(→|->)\s*\S/.test(v)
      const manual = /^\*\*Verify \(manual\)\*\*:\s*\S/.test(v)
      if (!command && !manual) error('verify-form', `${s.id} "${label}": Verify must be \`command\` → expected, or "Verify (manual): ..."`)
    }
    itemFiles.set(s.id, files)
  }

  if (!stages) return findings

  // Ids: unique, 1:1 with headings.
  const ids = stages.map((s) => s.id)
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
  for (const d of new Set(dupes)) error('duplicate-id', `stage id ${d} appears more than once in the index`)
  const headingIds = new Set(headings.map((h) => h.id))
  for (const id of ids) if (!headingIds.has(id)) error('id-mismatch', `index stage ${id} has no "## Stage ${id}:" section`)
  for (const id of headingIds) if (!ids.includes(id)) error('id-mismatch', `section "## Stage ${id}:" is not in the index`)

  const byId = new Map(stages.map((s) => [s.id, s]))

  // Fields.
  for (const s of stages) {
    if (!s.name) error('missing-name', `stage ${s.id}: no name`)
    if (!Array.isArray(s.dependsOn)) error('missing-depends', `stage ${s.id}: dependsOn must be an array`)
    if (s.parallelism !== 'parallel' && s.parallelism !== 'sequential') error('parallelism-value', `stage ${s.id}: parallelism must be "parallel" or "sequential"`)
    if (!Array.isArray(s.files) || s.files.length === 0) error('missing-files', `stage ${s.id}: files must be a non-empty array`)
    if (typeof s.model !== 'string' || !s.model.trim()) error('missing-model', `stage ${s.id}: no model tier`)
    else if (/\d{8}|\d{4}-\d{2}-\d{2}|^claude-/i.test(s.model)) error('dated-model', `stage ${s.id}: model "${s.model}" looks like a dated model ID; use a tier name`)
    for (const d of s.dependsOn ?? []) if (!byId.has(d)) error('unknown-dependency', `stage ${s.id} depends on unknown stage ${d}`)
  }

  // Cycles, and ancestor sets for the overlap check.
  const ancestors = new Map()
  let cyclic = false
  const visiting = new Set()
  const ancestorsOf = (id, path = []) => {
    if (ancestors.has(id)) return ancestors.get(id)
    if (visiting.has(id)) { if (!cyclic) error('cycle', `dependency cycle: ${[...path, id].join(' → ')}`); cyclic = true; return new Set() }
    visiting.add(id)
    const acc = new Set()
    for (const d of byId.get(id)?.dependsOn ?? []) {
      if (!byId.has(d)) continue
      acc.add(d)
      for (const a of ancestorsOf(d, [...path, id])) acc.add(a)
    }
    visiting.delete(id)
    ancestors.set(id, acc)
    return acc
  }
  for (const s of stages) ancestorsOf(s.id)

  // Parallel stages that could run together must not share files.
  if (!cyclic) {
    const par = stages.filter((s) => s.parallelism === 'parallel')
    for (let i = 0; i < par.length; i++) {
      for (let j = i + 1; j < par.length; j++) {
        const a = par[i], b = par[j]
        if (ancestors.get(a.id).has(b.id) || ancestors.get(b.id).has(a.id)) continue
        const shared = (a.files ?? []).filter((f) => (b.files ?? []).includes(f))
        if (shared.length) error('parallel-overlap', `parallel stages ${a.id} and ${b.id} can run together but share: ${shared.join(', ')}`)
      }
    }
  }

  // Index files must equal the union of the stage's item files.
  for (const s of stages) {
    const fromItems = itemFiles.get(s.id)
    if (!fromItems) continue
    const declared = new Set(s.files ?? [])
    const extra = [...fromItems].filter((f) => !declared.has(f))
    const unused = [...declared].filter((f) => !fromItems.has(f))
    if (extra.length) error('files-mismatch', `stage ${s.id}: checklist touches files not in the index: ${extra.join(', ')}`)
    if (unused.length) error('files-mismatch', `stage ${s.id}: index lists files no checklist item touches: ${unused.join(', ')}`)
  }

  // Mermaid edges must match dependsOn.
  if (graphSection && graphSection[1] === 'mermaid') {
    const body = graphSection[2]
    if (!/^\s*(flowchart|graph)\s+TD\b/m.test(body)) warn('graph-direction', 'Mermaid graph should be "flowchart TD"')
    const edges = new Set()
    for (const line of body.split('\n')) {
      if (!line.includes('-->')) continue
      // "A[label] --> B[label] --> C": take the node id at the start of each segment.
      const parts = line.split('-->').map((p) => p.trim().replace(/^\|[^|]*\|\s*/, '').match(/^([A-Za-z][\w-]*)/)?.[1])
      for (let k = 0; k + 1 < parts.length; k++) {
        if (byId.has(parts[k]) && byId.has(parts[k + 1])) edges.add(`${parts[k]}->${parts[k + 1]}`)
      }
    }
    const expected = new Set(stages.flatMap((s) => (s.dependsOn ?? []).map((d) => `${d}->${s.id}`)))
    for (const e of expected) if (!edges.has(e)) error('graph-mismatch', `index says ${e.replace('->', ' → ')} but the Mermaid graph has no such edge`)
    for (const e of edges) if (!expected.has(e)) error('graph-mismatch', `Mermaid graph has ${e.replace('->', ' → ')} but the index has no such dependency`)
  } else if (graphSection) {
    warn('graph-not-checked', 'stage graph is not Mermaid, so its edges were not checked against the index')
  }

  // Resume check: ticked stages should have a commit, committed stages should be ticked.
  if (resumeLog !== null) {
    for (const s of sections) {
      const boxes = [...s.body.matchAll(/^- \[([ xX])\] \*\*Action\*\*/gm)].map((m) => m[1] !== ' ')
      if (!boxes.length) continue
      const inLog = new RegExp(`\\b${s.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(resumeLog)
      if (boxes.every(Boolean) && !inLog) warn('resume-ticked-uncommitted', `stage ${s.id} is ticked but no commit message mentions ${s.id}`)
      if (!boxes.some(Boolean) && inLog) warn('resume-committed-unticked', `a commit mentions ${s.id} but its boxes are unticked`)
      if (boxes.some(Boolean) && !boxes.every(Boolean)) warn('resume-partial', `stage ${s.id} is partly ticked; stages are ticked all at once on commit`)
    }
  }

  return findings
}

function report(findings) {
  for (const f of findings) console.log(`[${f.level.toUpperCase()}] ${f.code}: ${f.msg}`)
  const errors = findings.filter((f) => f.level === 'error').length
  console.log(`plan-lint: ${errors} error(s), ${findings.length - errors} warning(s)`)
  return errors
}

function selfTest() {
  // good*.md must have no errors; bad-<code>.md must report an error with that code.
  const dir = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')
  let failed = 0
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.md')).sort()) {
    const findings = lintPlan(readFileSync(join(dir, name), 'utf8'))
    const codes = findings.filter((f) => f.level === 'error').map((f) => f.code)
    const expected = name.match(/^bad-(.+)\.md$/)?.[1]
    const ok = expected ? codes.includes(expected) : codes.length === 0
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `  (errors: ${codes.join(', ') || 'none'})`}`)
    if (!ok) failed++
  }
  console.log(failed ? `${failed} fixture(s) failed` : 'all fixtures passed')
  return failed
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const args = process.argv.slice(2)
  if (args[0] === '--self-test') process.exit(selfTest() ? 1 : 0)
  const planPath = args[0]
  if (!planPath) { console.error('usage: plan-lint.mjs <plan.md> [--check-resume <repo>] | --self-test'); process.exit(2) }
  let text
  try { text = readFileSync(planPath, 'utf8') } catch (e) { console.error(`plan-lint: cannot read ${planPath}: ${e.message}`); process.exit(2) }
  const r = args.indexOf('--check-resume')
  let resumeLog = null
  if (r !== -1) {
    try { resumeLog = execFileSync('git', ['-C', args[r + 1] ?? '.', 'log', '--format=%s'], { encoding: 'utf8' }) }
    catch (e) { console.error(`plan-lint: git log failed: ${e.message}`); process.exit(2) }
  }
  process.exit(report(lintPlan(text, { resumeLog })) ? 1 : 0)
}
