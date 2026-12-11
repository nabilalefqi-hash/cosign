// CoSign 2D layout editor — Fabric.js canvas, saves the arrangement as JSON.
// The JSON is POSTed through the normal form (no JSON API): form → hidden input.
(function () {
  const el = document.getElementById("layout-canvas");
  if (!el) return;

  const status = document.getElementById("layout-status");
  const input = document.getElementById("layout-input");
  const form = document.getElementById("layout-form");
  const setStatus = (msg) => {
    if (status) status.textContent = msg;
  };

  if (!window.fabric) {
    setStatus("Editor failed to load — check your connection and reload.");
    return;
  }

  let cfg = { layout: null, parts: {} };
  try {
    cfg = JSON.parse(document.getElementById("layout-data").textContent || "{}");
  } catch {
    /* keep defaults */
  }
  cfg.parts = cfg.parts || {};

  const wrap = el.parentElement;
  const W = Math.max(200, Math.round(wrap.clientWidth));
  const H = Math.max(200, Math.round(wrap.clientHeight));
  const fc = new fabric.Canvas("layout-canvas", {
    width: W,
    height: H,
    preserveObjectStacking: true,
  });

  function addPart(partId, opts) {
    const src = cfg.parts[partId];
    if (!src) return Promise.resolve(null);
    return fabric.FabricImage.fromURL(src)
      .then((img) => {
        img.ckPartId = partId;
        img.set({ originX: "center", originY: "center" });
        const iw = img.width || W * 0.4;
        const ih = img.height || W * 0.4;
        if (opts) {
          img.set({ left: opts.x * W, top: opts.y * H, angle: opts.angle || 0 });
          img.scaleX = (opts.w * W) / iw;
          img.scaleY = (opts.h * H) / ih;
        } else {
          const s = (W * 0.4) / iw;
          img.set({ left: W / 2, top: H / 2, scaleX: s, scaleY: s });
        }
        fc.add(img);
        fc.setActiveObject(img);
        fc.requestRenderAll();
        return img;
      })
      .catch(() => {
        setStatus("Could not load that part.");
        return null;
      });
  }

  function serialize() {
    return JSON.stringify({
      v: 1,
      objects: fc
        .getObjects()
        .filter((o) => o.ckPartId)
        .map((o) => ({
          part_id: o.ckPartId,
          x: o.left / W,
          y: o.top / H,
          w: (o.width * o.scaleX) / W,
          h: (o.height * o.scaleY) / H,
          angle: o.angle || 0,
          visible: o.visible !== false,
        })),
    });
  }

  // Restore a saved layout (array order = stacking order, bottom → top).
  if (cfg.layout && Array.isArray(cfg.layout.objects)) {
    (async () => {
      for (const o of cfg.layout.objects) await addPart(o.part_id, o);
      fc.discardActiveObject();
      fc.requestRenderAll();
      setStatus(cfg.layout.objects.length + " object(s) loaded");
    })();
  }

  // Tray → canvas
  document.querySelectorAll(".add-part").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const img = await addPart(btn.getAttribute("data-part-id"));
      if (img) setStatus("Object added — drag to move, handles to resize/rotate");
    });
  });

  const active = () => fc.getActiveObject();

  document.getElementById("ly-del").addEventListener("click", () => {
    const o = active();
    if (!o) return;
    fc.remove(o);
    fc.discardActiveObject();
    fc.requestRenderAll();
    setStatus("Object deleted");
  });

  document.getElementById("ly-front").addEventListener("click", () => {
    const o = active();
    if (!o) return;
    fc.bringObjectToFront(o);
    fc.requestRenderAll();
  });

  document.getElementById("ly-back").addEventListener("click", () => {
    const o = active();
    if (!o) return;
    fc.sendObjectToBack(o);
    fc.requestRenderAll();
  });

  document.getElementById("ly-rot").addEventListener("click", () => {
    const o = active();
    if (!o) return;
    o.rotate(((o.angle || 0) + 90) % 360);
    fc.requestRenderAll();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Delete" && e.key !== "Backspace") return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const o = active();
    if (!o) return;
    e.preventDefault();
    fc.remove(o);
    fc.requestRenderAll();
  });

  fc.on("selection:created", () => setStatus("Drag to move · handles resize/rotate"));
  fc.on("selection:updated", () => setStatus("Drag to move · handles resize/rotate"));
  fc.on("selection:cleared", () => setStatus("Nothing selected"));

  // Save: dump the canvas into the hidden input, let the normal form POST run.
  if (form) {
    form.addEventListener("submit", () => {
      input.value = serialize();
    });
  }
})();
