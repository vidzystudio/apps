/** Le point visé par un combattant, ramené à la portée max. */
export const versPoint = (f, max) => { const dx = f.point.x - f.p.x, dz = f.point.z - f.p.z, l = Math.hypot(dx, dz) || 1, k = Math.min(1, max / l); return { x: f.p.x + dx * k, z: f.p.z + dz * k }; };
