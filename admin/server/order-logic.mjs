export const ORDER_STATUSES=['Placed','Processing','Shipped','Delivered','Cancelled'];
export const safeError=(message,status=400)=>Object.assign(new Error(message),{status});
export function buildOrderItems(lines,products,role,dealerStatus){
  if(role==='Dealer'&&dealerStatus!=='approved') throw safeError('Dealer approval is required',403);
  if(!['Customer','Dealer'].includes(role)) throw safeError('Invalid ordering role',403);
  if(!Array.isArray(lines)||!lines.length||lines.length>60) throw safeError('A nonempty cart is required');
  const byId=new Map(products.map(p=>[p.id,p]));
  const used=new Set();
  return lines.map(({productId,quantity})=>{
    if(typeof productId!=='string'||used.has(productId)||!Number.isInteger(quantity)||quantity<1||quantity>100) throw safeError('Invalid cart item');
    if(role==='Dealer'&&quantity<5)throw safeError('Dealer orders require at least 5 units per product');
    used.add(productId);
    const p=byId.get(productId);
    if(!p||p.active!==true) throw safeError('Product is unavailable: '+productId);
    const unitPricePaisa=role==='Dealer'?p.wholesalePricePaisa:p.pricePaisa;
    if(!Number.isSafeInteger(unitPricePaisa)||unitPricePaisa<=0) throw safeError('Invalid catalog price');
    return {productId,name:p.name,imageIndex:p.imageIndex,quantity,unitPricePaisa,lineTotalPaisa:unitPricePaisa*quantity};
  });
}
export function normalizeAddress(a){
  if(!a||typeof a!=='object') throw safeError('Delivery address required');
  const out={line:String(a.line||'').trim(),city:String(a.city||'').trim(),pincode:String(a.pincode||'').trim(),phone:String(a.phone||'').trim(),lat:null,lng:null};
  if(out.line.length<8||out.line.length>250||out.city.length<2||out.city.length>80||!/^\d{6}$/.test(out.pincode)||!/^\+?[\d ]{10,16}$/.test(out.phone)) throw safeError('Enter complete address, valid six-digit PIN and phone');
  if(a.lat!=null&&a.lng!=null){if(!Number.isFinite(a.lat)||!Number.isFinite(a.lng)||Math.abs(a.lat)>90||Math.abs(a.lng)>180)throw safeError('Invalid map location');out.lat=a.lat;out.lng=a.lng;}
  return out;
}
export const totalFor=items=>items.reduce((sum,x)=>sum+x.lineTotalPaisa,0);
