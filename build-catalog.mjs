import fs from 'node:fs';
const groups = [
 {category:'Purifiers',imageIndex:0,base:'AquaPure Wall RO',variants:['7 L Essential','8 L Mineral','9 L Plus','10 L Copper','12 L Pro'],prices:[7499,8499,9499,10999,12999],detail:'Wall-mounted multi-stage reverse osmosis water purifier.'},
 {category:'Purifiers',imageIndex:1,base:'AquaPure Counter RO',variants:['5 L Compact','6 L Elite','7 L Mineral','8 L Ultra','10 L Max'],prices:[7999,8999,9999,11499,13999],detail:'Compact countertop reverse osmosis purifier with accessible filter stages.'},
 {category:'Purifiers',imageIndex:2,base:'AquaPure Digital UV',variants:['12 W','16 W','20 W','25 W','30 W'],prices:[4299,4999,5799,6799,7999],detail:'Inline UV purification unit with a stainless-steel chamber.'},
 {category:'Dispensers',imageIndex:3,base:'AquaPure Floor Dispenser',variants:['Basic','Hot & Cold','Eco','Plus','Pro'],prices:[6299,7499,8499,9499,10999],detail:'Freestanding bottled water dispenser designed for homes and offices.'},
 {category:'Dispensers',imageIndex:4,base:'AquaPure Table Dispenser',variants:['Basic','Compact','Hot & Cold','Office','Premium'],prices:[2699,3499,4499,5299,6499],detail:'Space-saving top-load tabletop water dispenser.'},
 {category:'Pumps',imageIndex:5,base:'FlowMax Booster Pump',variants:['0.25 HP','0.5 HP','0.75 HP','1 HP','1.5 HP'],prices:[1599,2199,2899,3599,4999],detail:'Electric booster pump for increased water pressure.'},
 {category:'Pumps',imageIndex:6,base:'FlowMax Stainless Pump',variants:['0.5 HP','0.75 HP','1 HP','1.5 HP','2 HP'],prices:[3099,3899,4799,6399,7999],detail:'Horizontal stainless-steel pressure pump.'},
 {category:'Filters',imageIndex:7,base:'PureFlow Sediment Cartridge',variants:['1 Micron','5 Micron','10 Micron','20 Micron','50 Micron'],prices:[149,179,199,229,249],detail:'Replaceable wound sediment cartridge for water filtration.'},
 {category:'Filters',imageIndex:8,base:'PureFlow Carbon Cartridge',variants:['5 Micron','10 Micron','10-inch','12-inch','20-inch'],prices:[349,399,499,599,799],detail:'Activated-carbon filter cartridge for compatible filter housings.'},
 {category:'Filters',imageIndex:9,base:'PureFlow RO Membrane',variants:['50 GPD','75 GPD','80 GPD','100 GPD','150 GPD'],prices:[699,899,999,1299,1799],detail:'Replacement reverse-osmosis membrane cartridge.'},
 {category:'Spares',imageIndex:10,base:'PureFlow Clear Housing',variants:['5-inch','10-inch','12-inch','20-inch','Heavy Duty'],prices:[299,399,499,699,899],detail:'Transparent replaceable-filter housing with a sealed blue cap.'},
 {category:'Spares',imageIndex:11,base:'PureFlow RO Fittings Kit',variants:['3 Piece','5 Piece','8 Piece','10 Piece','Pro 15 Piece'],prices:[99,149,249,299,449],detail:'Quick-connect pipe fittings and valves for compatible RO units.'}
];
const catalog=groups.flatMap((g,gi)=>g.variants.map((variant,i)=>({
  id:'AP-'+String(gi+1).padStart(2,'0')+'-'+String(i+1).padStart(2,'0'),
  name:g.base+' · '+variant, category:g.category, variant, imageIndex:g.imageIndex,
  pricePaisa:g.prices[i]*100, wholesalePricePaisa:Math.round(g.prices[i]*.78)*100,
  description:g.detail+' Model specification: '+variant+'.', active:true
})));
for(const name of ['catalog.json','mobile/src/catalog.json','admin/server/catalog.json','automation/catalog.json']) fs.writeFileSync(name,JSON.stringify(catalog,null,2)+'\n');
console.log(catalog.length+' catalog items generated.');
