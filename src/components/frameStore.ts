// Downloads frames once, then decodes only those near the current one, off the main thread
export function createFrameStore(urls: string[], ahead: number) {
  const blobs: (Blob | undefined)[] = [];
  const bitmaps = new Map<number, ImageBitmap>();
  const busy = new Set<number>();
  const failed = new Set<number>();
  let at = 0;
  let alive = true;
  let version = 0; // goes up whenever a new picture is ready

  const decode = (i: number) => {
    const blob = blobs[i];
    // only a few at a time, nearest first, so decoding never piles up
    if (!blob || bitmaps.has(i) || busy.has(i) || busy.size >= 4) return;
    busy.add(i);
    createImageBitmap(blob).then((bitmap) => {
      busy.delete(i);
      if (alive && Math.abs(i - at) <= ahead * 2) { bitmaps.set(i, bitmap); version++; }
      else bitmap.close();
    }).catch(() => { busy.delete(i); failed.add(i); });
  };

  const want = (n: number) => {
    at = Math.round(n);
    for (let k = 0; k <= ahead; k++) {
      decode(at + k);
      decode(at - k);
    }
    bitmaps.forEach((bitmap, i) => {
      if (Math.abs(i - at) > ahead * 2) {
        bitmap.close();
        bitmaps.delete(i);
      }
    });
  };

  // every 8th frame first, so any scroll position has a picture nearby, then the rest
  const all = urls.map((_, i) => i);
  const order = [...all.filter((i) => i % 8 === 0 || i === urls.length - 1), ...all.filter((i) => i % 8 !== 0 && i !== urls.length - 1)];
  let next = 0;
  const download = async () => {
    while (alive && next < urls.length) {
      const i = order[next++];
      try {
        const res = await fetch(urls[i]);
        if (res.ok) blobs[i] = await res.blob();
        else failed.add(i);
      } catch { failed.add(i); /* a missing frame is skipped */ }
      if (Math.abs(i - at) <= ahead) decode(i);
    }
  };

  return {
    want,
    has: (i: number) => bitmaps.has(i) || failed.has(i),
    get version() { return version; },
    start() { for (let c = 0; c < 6; c++) download(); },
    // draws frame n (can be fractional: neighbouring frames are blended)
    draw(ctx: CanvasRenderingContext2D, n: number, W: number, H: number, alpha: number) {
      want(n);
      // while the exact frames are still downloading, use the closest one we have
      if (!blobs[at]) {
        for (let d = 1; d <= 8; d++) {
          if (blobs[at - d]) { decode(at - d); break; }
          if (blobs[at + d]) { decode(at + d); break; }
        }
      }
      let i = Math.floor(n);
      const blend = n - i;
      for (let d = 0; !bitmaps.has(i) && d <= ahead * 2; d++) {
        if (bitmaps.has(at - d)) i = at - d;
        else if (bitmaps.has(at + d)) i = at + d;
      }
      const paint = (img: ImageBitmap | undefined, a: number) => {
        if (!img || a <= 0) return;
        const s = Math.max(W / img.width, H / img.height);
        ctx.globalAlpha = a;
        ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
      };
      paint(bitmaps.get(i), alpha);
      if (i === Math.floor(n)) paint(bitmaps.get(i + 1), alpha * blend);
      ctx.globalAlpha = 1;
    },
    dispose() {
      alive = false;
      bitmaps.forEach((b) => b.close());
      bitmaps.clear();
    },
  };
}
