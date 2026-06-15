/**
 * Loop-5 copy pass:
 *  - Beat 4 thesis = "Write loops, / not prompts" (two lines so the full phrase
 *    fits the gutter), caption -> Motif's agents building it 24/7.
 *  - Beat 5 reveal is about the TOOL making the film, NOT the agent loop:
 *    drop "by the same loop" -> "every frame".
 */
import { readFileSync, writeFileSync } from 'fs';

const path = process.argv[2];
const s = JSON.parse(readFileSync(path, 'utf8'));
const ents = s.entities;
const find = (id) => ents.find((e) => e.id === id);

// Beat 4 headline line 1
const h = find('b4-headline');
h.text = 'Write loops,';
h.y = 448;

// Beat 4 headline line 2 — clone h (so it inherits the same fade/scale animation), retarget
const idx = ents.indexOf(h);
const h2 = JSON.parse(JSON.stringify(h));
h2.id = 'b4-headline-2';
h2.name = 'Beat 4 headline line 2';
h2.text = 'not prompts';
h2.y = 510;
ents.splice(idx + 1, 0, h2);

// Beat 4 caption
const c = find('b4-caption');
c.text = "Motif's agents, building 24/7";
c.y = 582;

// Beat 5 caption — the reveal is the TOOL made the film, not the loop
const b5 = find('b5-caption');
b5.text = 'every frame';

writeFileSync(path, JSON.stringify(s, null, 2));
console.log(`B4: "${h.text}" / "${h2.text}" | caption "${c.text}" | B5 caption "${b5.text}" | entities ${ents.length}`);
