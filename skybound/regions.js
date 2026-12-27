export function directory(value) {
    if (!Array.isArray(value))
        return [];
    const found = [];
    for (const item of value.slice(0, 8)) {
        if (typeof item?.prefix !== 'string' ||
            !/^[A-Z]$/.test(item.prefix) ||
            found.some((v) => v.prefix === item.prefix) ||
            typeof item.name !== 'string' ||
            !/^[A-Za-z0-9 -]{2,20}$/.test(item.name))
            continue;
        try {
            const u = new URL(item.url);
            const local = u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname);
            if ((u.protocol === 'https:' || local) && u.origin === item.url)
                found.push({ name: item.name, prefix: item.prefix, url: u.origin + '/api/chase' });
        }
        catch { }
    }
    return found;
}
export async function loadRegions(api) {
    try {
        const r = await fetch(api + '?regions', {
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.timeout(2400),
        });
        if (r.ok)
            return directory((await r.json()).regions);
    }
    catch { }
    return [];
}
export async function fastest(regions, probe = async (region) => {
    const signal = AbortSignal.timeout(2400);
    const timings = [];
    for (let i = 0; i < 4; i++) {
        const start = performance.now();
        const r = await fetch(region.url, { cache: 'no-store', redirect: 'error', signal });
        const health = await r.json();
        if (!r.ok || !health.ready || health.prefix !== region.prefix)
            throw Error();
        if (i)
            timings.push(performance.now() - start);
    }
    return timings.sort((a, b) => a - b)[1];
}) {
    const results = await Promise.all(regions.map(async (region) => {
        try {
            return { region, ms: await probe(region) };
        }
        catch {
            return { region, ms: Infinity };
        }
    }));
    return results.filter((r) => Number.isFinite(r.ms)).sort((a, b) => a.ms - b.ms)[0]?.region;
}
export function destination(regions, code) {
    if (code.length === 7)
        return;
    const region = regions.find((r) => r.prefix === code[0]);
    if (!region || !/^[A-Z][A-HJ-NP-Z2-9]{7}$/.test(code))
        throw Error('Region unavailable. Verify the invitation code and retry.');
    return region;
}
