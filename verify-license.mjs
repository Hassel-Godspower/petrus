#!/usr/bin/env node
// Offline Ed25519 licence verification. Public key is customer-installation configuration.
import fs from 'node:fs';
import crypto from 'node:crypto';
const [file=process.env.PETRUS_LICENSE_FILE||'./license/license.json', publicKey=process.env.PETRUS_LICENSE_PUBLIC_KEY] = process.argv.slice(2);
if(!publicKey){console.error('Missing PETRUS_LICENSE_PUBLIC_KEY. Development mode must not be used as a production licence.');process.exit(2)}
const licence=JSON.parse(fs.readFileSync(file,'utf8'));
const {signature,...payload}=licence;
if(!signature)throw new Error('Licence signature missing');
const canonical=JSON.stringify(payload,Object.keys(payload).sort());
const ok=crypto.verify(null,Buffer.from(canonical),publicKey,Buffer.from(signature,'base64'));
if(!ok){console.error('INVALID licence signature');process.exit(1)}
if(payload.expiresAt && Date.parse(payload.expiresAt)<Date.now()){console.error('Licence expired');process.exit(1)}
console.log(JSON.stringify({valid:true,customer:payload.customer,installationId:payload.installationId,expiresAt:payload.expiresAt||null},null,2));
