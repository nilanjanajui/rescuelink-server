// Builds src/services/requestParsing/data/gazetteer.json from the Bangladesh GeoCode dataset
// (https://github.com/nuhil/bangladesh-geocode, MIT; boundary data from BBS via UN OCHA COD-AB, CC BY-IGO).
// Run once with `npm run build:gazetteer` and commit the output; the server never downloads anything.
import { writeFile } from 'node:fs/promises';

const BASE = 'https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master';

async function table(name) {
    const res = await fetch(`${BASE}/${name}/${name}.json`);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    return (await res.json()).find((x) => x.type === 'table').data;
}

const [districts, upazilas] = await Promise.all([table('districts'), table('upazilas')]);
const byId = new Map(districts.map((d) => [d.id, d]));
const num = (v) => Number.parseFloat(v);

const places = [
    ...districts.map((d) => ({
        id: d.bbs_code, type: 'district', en: d.name, bn: d.bn_name,
        districtId: d.bbs_code, district: d.name, districtBn: d.bn_name, lat: num(d.lat), lng: num(d.lon),
    })),
    ...upazilas.map((u) => {
        const d = byId.get(u.district_id);
        return {
            id: u.bbs_code, type: 'upazila', en: u.name, bn: u.bn_name,
            districtId: d.bbs_code, district: d.name, districtBn: d.bn_name, lat: num(u.lat), lng: num(u.lon),
        };
    }),
];

const bad = places.filter((p) => !Number.isFinite(p.lat) || !Number.isFinite(p.lng) || !p.en || !p.bn);
if (bad.length) throw new Error(`Bad rows: ${bad.map((p) => p.id).join(', ')}`);

await writeFile(
    new URL('../src/services/requestParsing/data/gazetteer.json', import.meta.url),
    JSON.stringify(places) + '\n',
);
console.log(`Wrote ${places.length} places (${districts.length} districts, ${upazilas.length} upazilas)`);