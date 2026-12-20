#!/usr/bin/env node
// Verifies a signed release of Miller's Authenticator (Node 18+, no dependencies).
//
//   node verify.mjs                  latest version: checks the signature, then downloads every listed
//                                    file from millers.com.br and compares its SHA-256
//   node verify.mjs 2.4.31           a specific version
//   node verify.mjs --file <path>    says whether a file you have (e.g. recovery-tool.html from the
//                                    Recovery Kit) belongs to a signed version
//   node verify.mjs --offline        only checks the signature of the release list
//
// Exit code 0 = everything matches; 1 = something does not match (do not trust that copy).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REL = path.join(HERE, 'releases');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const valueOf = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };

const publicKey = crypto.createPublicKey(fs.readFileSync(path.join(HERE, 'public-key.pem')));
const raw = Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url');
const fingerprint = crypto.createHash('sha256').update(raw).digest('hex').match(/.{4}/g).join(' ');
console.log(`Chave pública: ${fingerprint}`);
console.log('(confira com a impressão digital publicada em https://millers.com.br/authenticator/security)\n');

function loadRelease(version) {
    const body = fs.readFileSync(path.join(REL, `${version}.json`));
    const sig = Buffer.from(fs.readFileSync(path.join(REL, `${version}.json.sig`), 'utf8').trim(), 'base64');
    const ok = crypto.verify(null, body, publicKey, sig);
    return { ok, doc: JSON.parse(body.toString('utf8')) };
}

const versions = fs.readdirSync(REL).filter((f) => f.endsWith('.json') && !f.endsWith('.sig')).map((f) => f.slice(0, -5));
const byVersion = (a, b) => a.split('.').map(Number).reduce((r, n, i) => r || n - Number(b.split('.')[i] || 0), 0);
versions.sort(byVersion);

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

if (flag('--file')) {
    const file = valueOf('--file');
    const h = sha256(fs.readFileSync(file));
    const hits = [];
    for (const v of versions) {
        const { ok, doc } = loadRelease(v);
        if (!ok) continue;
        for (const [name, hash] of Object.entries(doc.files)) if (hash === h) hits.push(`${v}: ${name}`);
    }
    console.log(`SHA-256 de ${path.basename(file)}: ${h}`);
    if (hits.length) {
        console.log('Confere com versão assinada:\n  ' + hits.join('\n  '));
        process.exit(0);
    }
    console.log('NÃO confere com nenhuma versão assinada. Não use este arquivo.');
    process.exit(1);
}

const version = args.find((a) => /^\d+\.\d+\.\d+$/.test(a)) || versions.at(-1);
if (!versions.includes(version)) {
    console.log(`Versão ${version} não encontrada em releases/.`);
    process.exit(1);
}
const { ok, doc } = loadRelease(version);
console.log(`Versão ${version}: assinatura ${ok ? 'CONFERE' : 'NÃO CONFERE'}`);
if (!ok) process.exit(1);
if (flag('--offline')) process.exit(0);

let bad = 0;
for (const [name, want] of Object.entries(doc.files)) {
    const url = new URL(name, doc.base_url).href;
    try {
        const res = await fetch(url, { headers: { 'Cache-Control': 'no-cache' } });
        const got = sha256(Buffer.from(await res.arrayBuffer()));
        const same = res.ok && got === want;
        if (!same) bad++;
        console.log(`${same ? 'ok      ' : 'DIFERENTE'} ${name}${res.ok ? '' : ` (HTTP ${res.status})`}`);
    } catch (err) {
        bad++;
        console.log(`ERRO     ${name}: ${err.message}`);
    }
}
console.log(`\n${Object.keys(doc.files).length - bad} ok, ${bad} diferente(s).`);
if (bad) {
    console.log('Se o site já estiver numa versão mais nova, rode de novo depois de atualizar este repositório (git pull).');
}
process.exit(bad ? 1 : 0);
