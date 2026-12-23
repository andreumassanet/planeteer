/** Runs in the page: paints the layers of the title picture with the game's own brush. `scripts/build-title.sh` calls it. */
(() => {
  const g = window.game, { camera } = g.chase, children = [...g.scene.children], V = g.shared.uEye.value.constructor;
  let view = null;
  const follow = g.chase.update.bind(g.chase);
  g.chase.update = (...a) => {
    if (!view) { follow(...a); return; }
    camera.fov = view.fov; camera.position.set(...view.from); camera.up.set(0, 1, 0); camera.lookAt(new V(...view.to));
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
  const planet = [...g.planet.group.children], part = name => planet.find(c => c.name === name), air = ['sky', 'clouds', 'fog'].map(part);
  const paint = async (paper, shown) => {
    g.renderer.setClearColor(paper, 1);
    const own = g.planet.show; g.planet.show = (...a) => { own.apply(g.planet, a); planet.forEach(c => { c.visible = shown.includes(c); }); };
    children.forEach(c => { c.visible = c === g.planet.group || shown.includes(c); });
    const bitmap = await g.game.picture(view.wide, view.high); g.planet.show = own;
    const sheet = new OffscreenCanvas(view.wide, view.high).getContext('2d', { willReadFrequently: true }); sheet.drawImage(bitmap, 0, 0);
    return sheet;
  };
  const file = async (sheet, quality) => {
    const bytes = new Uint8Array(await (await sheet.canvas.convertToBlob({ type: 'image/webp', quality })).arrayBuffer());
    let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
  };
  /** Painted on black, on white, and the white alone: what differs between the papers is paper showing through. */
  const cut = async (shown, quality) => {
    const black = await paint(0x000000, shown), white = await paint(0xffffff, shown), bare = await paint(0xffffff, []), { width, height } = black.canvas;
    const [k, w, p] = [black, white, bare].map(s => s.getImageData(0, 0, width, height).data), out = black.createImageData(width, height), o = out.data;
    let floor = 255; for (let i = 0; i < k.length; i += 401 * 4) floor = Math.min(floor, k[i]);
    let left = width, right = 0, top = height, bottom = 0;
    for (let i = 0; i < k.length; i += 4) {
      const clear = (w[i] + w[i + 1] + w[i + 2] - k[i] - k[i + 1] - k[i + 2]) / Math.max(p[i] + p[i + 1] + p[i + 2] - floor * 3, 150), solid = Math.min(Math.max((0.96 - clear) / 0.92, 0), 1);
      for (let c = 0; c < 3; c++) o[i + c] = (k[i + c] - floor * (1 - solid)) / Math.max(solid, 0.02);
      o[i + 3] = solid * 255;
      if (solid > 0.05) { const x = (i / 4) % width, y = Math.floor(i / 4 / width); left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
    }
    const trim = view.trim ? [left, top, right - left + 1, bottom - top + 1] : [0, 0, width, height], sheet = new OffscreenCanvas(trim[2], trim[3]).getContext('2d');
    sheet.putImageData(out, -trim[0], -trim[1]);
    return file(sheet, quality);
  };
  window.title = {
    async far() { view = { from: [0, 8, -30], to: [-190, 52, 14], fov: 42, wide: 2560, high: 1440 }; g.hour(19.1); return file(await paint(0x000000, [...air, part('sea')]), 0.86); },
    async near() { view = { from: [0, 8, -30], to: [-190, 52, 14], fov: 42, wide: 2560, high: 1440 }; g.hour(19.1); return cut(planet.filter(c => !air.includes(c) && c.name !== 'life'), 0.74); },
    async plane() {
      const y = g.flight.y; view = { from: [-13.5, y - 2, 17], to: [0, y + 0.4, 0], fov: 36, wide: 1600, high: 1000, trim: true }; g.hour(17.2);
      g.flight.turn.setFromEuler(new (camera.rotation.constructor)(0.12, Math.PI + 0.1, 0.36, 'YXZ')); g.plane.lamplit = 0.6;
      return cut([g.plane.group], 0.9);
    },
  };
  return planet.map(c => c.name || c.type).join();
})()
