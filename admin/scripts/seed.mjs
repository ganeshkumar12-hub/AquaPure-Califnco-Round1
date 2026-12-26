import fs from 'node:fs';
import {services} from '../server/firebase.mjs';
const catalog=JSON.parse(fs.readFileSync(new URL('../server/catalog.json',import.meta.url),'utf8'));
const {db}=services();
const batch=db.batch();
for(const p of catalog)batch.set(db.doc('products/'+p.id),p,{merge:true});
await batch.commit();
console.log('Seeded',catalog.length,'products into Firestore.');
