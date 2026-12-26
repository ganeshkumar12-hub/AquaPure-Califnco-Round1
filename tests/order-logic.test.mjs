import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildOrderItems,normalizeAddress,totalFor} from '../admin/server/order-logic.mjs';
const catalog=JSON.parse(readFileSync(new URL('../catalog.json',import.meta.url),'utf8'));
const p=catalog[0],items=[{productId:p.id,quantity:2}];
test('60 products with unique IDs, categories and wholesale discounts',()=>{
 assert.equal(catalog.length,60);assert.equal(new Set(catalog.map(p=>p.id)).size,60);
 assert.deepEqual(new Set(catalog.map(x=>x.category)),new Set(['Purifiers','Dispensers','Pumps','Filters','Spares']));
 for(const x of catalog){assert.ok(x.wholesalePricePaisa<x.pricePaisa);assert.ok(x.imageIndex>=0&&x.imageIndex<12);assert.ok(x.active);}
});
test('retail pricing and totals use only trusted product data',()=>{
 const lines=buildOrderItems([{...items[0],unitPricePaisa:1}],catalog,'Customer','not_applicable');
 assert.equal(lines[0].unitPricePaisa,p.pricePaisa);assert.equal(totalFor(lines),p.pricePaisa*2);
});
test('approved dealer gets lower wholesale price and can order bulk',()=>{
 const lines=buildOrderItems([{productId:p.id,quantity:5}],catalog,'Dealer','approved');
 assert.equal(totalFor(lines),p.wholesalePricePaisa*5);
});
test('pending or rejected dealer cannot order',()=>{
 for(const status of ['pending','rejected'])assert.throws(()=>buildOrderItems(items,catalog,'Dealer',status),/approval/);
});
test('dealer minimum quantity enforced on server',()=>assert.throws(()=>buildOrderItems(items,catalog,'Dealer','approved'),/at least 5/));
test('invalid cart quantities, duplicate ids and unknown products rejected',()=>{
 for(const bad of [[{productId:p.id,quantity:0}],[{productId:p.id,quantity:2.5}], [items[0],items[0]], [{productId:'fake',quantity:1}],[{productId:p.id,quantity:101}]]){
   assert.throws(()=>buildOrderItems(bad,catalog,'Customer','not_applicable'));
 }
});
test('disabled products cannot be bought',()=>assert.throws(()=>buildOrderItems(items,[{...p,active:false}],'Customer','not_applicable'),/unavailable/));
test('address validation preserves map coordinates',()=>{
 const result=normalizeAddress({line:'18 Example Street',city:'Chennai',pincode:'600015',phone:'9876543210',lat:13.02,lng:80.22});
 assert.equal(result.lat,13.02);assert.equal(result.lng,80.22);
});
test('incomplete address and impossible coordinates rejected',()=>{
 assert.throws(()=>normalizeAddress({line:'',city:'Chennai',pincode:'123',phone:'1'}));
 assert.throws(()=>normalizeAddress({line:'18 Example Street',city:'Chennai',pincode:'600015',phone:'9876543210',lat:100,lng:80.22}));
});
test('catalog copies match',()=>{
 for(const file of ['../mobile/src/catalog.json','../admin/server/catalog.json','../automation/catalog.json'])assert.deepEqual(JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8')),catalog);
});
