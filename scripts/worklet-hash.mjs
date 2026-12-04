#!/usr/bin/env node
/**
 * Print the SHA-256 of the exact worklet shipped in public/.
 * The app also computes this at runtime and stores it in every session
 * record, so exported data can be tied to the DSP that produced it.
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../public/atis-processor.js', import.meta.url));
const bytes = await readFile(file);
console.log(createHash('sha256').update(bytes).digest('hex'));
