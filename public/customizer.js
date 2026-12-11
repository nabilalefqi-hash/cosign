// CoSign customizer — slot-based composition (anchor layout), vanilla JS.
//
// The server renders one <img data-layer="<slotKey>"> per slot, already
// positioned by its anchor (left/top/width/height in %). This script therefore
// does not know any slot names: it just swaps the image, toggles visibility and
// re-exports exactly what the DOM shows.
(function () {
  const compose = document.getElementById("compose");
  if (!compose) return;

  /** Slot key of an element (new data-slot, legacy data-category). */
  const slotOf = (el) => el.getAttribute("data-slot") || el.getAttribute("data-category");

  const layerFor = (slot) => compose.querySelector(`[data-layer="${slot}"]`);

  // --- pick a variant → swap the layer image ---
  document.querySelectorAll(".part-thumb").forEach((btn) => {
    btn.addEventListener("click", () => {
      const slot = slotOf(btn);
      const src = btn.getAttribute("data-src");
      const layer = slot && layerFor(slot);
      if (!layer || !src) return;

      layer.src = src;
      // Each variant has its own position/size — apply it, otherwise the swap
      // would draw this variant in the previous variant's box.
      for (const prop of ["left", "top", "width", "height"]) {
        const value = btn.getAttribute(`data-${prop}`);
        if (value) layer.style[prop] = value;
      }
      layer.classList.remove("hidden");
      document
        .querySelectorAll(`.part-thumb[data-slot="${slot}"], .part-thumb[data-category="${slot}"]`)
        .forEach((other) => {
          const active = other === btn;
          other.classList.toggle("ring-2", active);
          other.classList.toggle("ring-indigo-500", active);
        });

      const toggle = document.querySelector(
        `.layer-toggle[data-slot="${slot}"], .layer-toggle[data-category="${slot}"]`
      );
      if (toggle) toggle.checked = true;
    });
  });

  // --- show/hide one layer ---
  document.querySelectorAll(".layer-toggle").forEach((cb) => {
    cb.addEventListener("change", () => {
      const layer = layerFor(slotOf(cb));
      if (!layer) return;
      layer.classList.toggle("hidden", !cb.checked);
    });
  });

  // --- export the composition as PNG (client-side canvas) ---
  const exportBtn = document.getElementById("export-png");
  if (exportBtn) {
    exportBtn.addEventListener("click", async () => {
      const canvasW = Number(compose.getAttribute("data-canvas-w")) || 900;
      const canvasH = Number(compose.getAttribute("data-canvas-h")) || 1200;
      const rect = compose.getBoundingClientRect();
      // Render at the authoring resolution, never above 2× the preview.
      const scale = (canvasW / (rect.width || canvasW)) | 0 || 1;

      const canvas = document.createElement("canvas");
      canvas.width = canvasW;
      canvas.height = canvasH;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(0, 0, canvasW, canvasH);

      // Paint in DOM order = z-index order.
      for (const img of compose.querySelectorAll("[data-layer]")) {
        if (img.classList.contains("hidden") || !img.getAttribute("src")) continue;
        if (!img.offsetWidth || !img.offsetHeight) continue;

        const loaded = await new Promise((resolve) => {
          const probe = new Image();
          probe.onload = () => resolve(probe);
          probe.onerror = () => resolve(null);
          probe.src = img.getAttribute("src");
        });
        if (!loaded) continue;

<<<<<<< HEAD
      // Saved-layout works: draw each positioned image from its stored transform.
      if (compose.getAttribute("data-layout") === "1") {
        for (const el of Array.from(compose.querySelectorAll("img"))) {
          const img = await load(el);
          if (!img) continue;
          const x = parseFloat(el.dataset.x) || 0;
          const y = parseFloat(el.dataset.y) || 0;
          const w = parseFloat(el.dataset.w) || 0;
          const h = parseFloat(el.dataset.h) || 0;
          const a = ((parseFloat(el.dataset.angle) || 0) * Math.PI) / 180;
          ctx.save();
          ctx.translate(x * W, y * H);
          ctx.rotate(a);
          ctx.drawImage(img, (-w * W) / 2, (-h * H) / 2, w * W, h * H);
          ctx.restore();
        }
        const link = document.createElement("a");
        link.download = "cosign-composition.png";
        link.href = canvas.toDataURL("image/png");
        link.click();
        return;
      }

      const [bg, body, head] = await Promise.all([
        load(layers.background),
        load(layers.body),
        load(layers.head),
      ]);

      // background: object-cover over the whole canvas
      if (bg && !layers.background.classList.contains("hidden")) {
        const scale = Math.max(W / bg.width, H / bg.height);
        const dw = bg.width * scale;
        const dh = bg.height * scale;
        ctx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
      // body: 60% width, centered, bottom aligned
      if (body && !layers.body.classList.contains("hidden")) {
        const dw = W * 0.6;
        const dh = dw * (body.height / body.width);
        ctx.drawImage(body, (W - dw) / 2, H - dh, dw, dh);
      }
      // head: 40% width, centered, top offset (matches top-4 on the preview)
      if (head && !layers.head.classList.contains("hidden")) {
        const dw = W * 0.4;
        const dh = dw * (head.height / head.width);
        ctx.drawImage(head, (W - dw) / 2, W * (16 / 448), dw, dh);
=======
        // The server already computed the exact box; reuse it instead of
        // re-deriving the anchor math in JS.
        ctx.drawImage(
          loaded,
          img.offsetLeft * scale,
          img.offsetTop * scale,
          img.offsetWidth * scale,
          img.offsetHeight * scale
        );
>>>>>>> origin/master
      }

      const link = document.createElement("a");
      link.download = "cosign-composition.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    });
  }
})();
