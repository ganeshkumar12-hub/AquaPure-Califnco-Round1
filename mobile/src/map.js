export const mapHtml=(point)=>`<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><style>html,body,#map{height:100%;margin:0}#hint{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:999;background:white;border-radius:8px;padding:9px;font:14px system-ui;white-space:nowrap;box-shadow:0 2px 8px #6664}</style></head><body><div id="hint">Tap the map to select location</div><div id="map"></div><script>
const defaultPoint=[${Number.isFinite(point?.lat)?point.lat:13.0827},${Number.isFinite(point?.lng)?point.lng:80.2707}];
const map=L.map('map').setView(defaultPoint,13);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
let marker=L.marker(defaultPoint).addTo(map);map.on('click',e=>{marker.setLatLng(e.latlng);window.ReactNativeWebView.postMessage(JSON.stringify({lat:e.latlng.lat,lng:e.latlng.lng}));});
</script></body></html>`;
