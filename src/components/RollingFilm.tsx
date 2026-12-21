import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import '../assets/styles/RollingFilm.css';
import { createFrameStore } from './frameStore';

const BASE = import.meta.env.BASE_URL;
const FRAME_COUNT = 166;
const MAX_FPS = 60; // fastest the drone frames can play. Lower = slower
// Top playback speeds, as a share of the whole section per second. Lower = slower.
const MAX_SPEED = 0.35; // drone movement
const MAX_FILM_SPEED = 0.25; // while the frames play
const frameUrl = (i: number) => `${BASE}frames/${String(i + 1).padStart(4, '0')}.webp`;

// Edit your text here. from/to = when it shows (0 to 1 of the section)
const PANELS = [
  { from: -1, to: 0.11, title: 'Our eye in the sky', text: 'A drone shows your celebration the way no one on the ground can see it: the venue, the setting and everyone in it.' },
  { from: 0.13, to: 0.23, title: 'Made for moments', text: 'From the first walk to the last wave, aerial shots add scale and movement to your photos and film.' },
  { from: 0.25, to: 0.35, title: 'Ready for take-off', text: 'We plan the flight around your program, so the camera is in the air when it matters.' },
  { from: 0.77, to: 2, title: 'This is how we capture your moment', text: 'Planned shots, steady flight and careful editing, turned into memories you can watch again and again.' },
];

// scroll, angle, distance, height, look height, lift, side (1 = drone beside the text)
const SHOTS = [
  [0, 0.7, 1.9, 0.7, 0, 0, 1],
  [0.12, 1.1, 1.8, 0.6, 0, 0, 1],
  [0.24, 2.6, 1.8, 0.45, 0.05, 0, 1],
  [0.35, 5.2, 1.7, 0.35, 0.12, 0.14, 1],
  [0.44, 6.283, 1.5, 0.3, 0.12, 0.14, 0],
  [0.52, 6.283, 0.26, 0.08, 0.08, 0.14, 0],
  [1, 6.283, 0.26, 0.08, 0.08, 0.14, 0],
];
const HUBS = [[-0.215, -0.317], [-0.215, 0.322], [0.213, -0.317], [0.213, 0.322]];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Cuts the single fused mesh into a body and four spinning propellers
function split(mesh: THREE.Mesh, drone: THREE.Group, props: THREE.Group[]) {
  const g = mesh.geometry;
  const P = g.attributes.position;
  const I = g.index!.array;
  const parts: number[][] = [[], [], [], [], []];
  for (let t = 0; t < I.length; t += 3) {
    const tri = [I[t], I[t + 1], I[t + 2]];
    const x = (P.getX(tri[0]) + P.getX(tri[1]) + P.getX(tri[2])) / 3;
    const y = (P.getY(tri[0]) + P.getY(tri[1]) + P.getY(tri[2])) / 3;
    const z = (P.getZ(tri[0]) + P.getZ(tri[1]) + P.getZ(tri[2])) / 3;
    let k = 4;
    HUBS.forEach(([hx, hz], n) => {
      const dx = x - hx, dz = z - hz, r = Math.hypot(dx, dz);
      const ax = Math.sign(hx) * 0.07 - hx, az = Math.sign(hz) * 0.09 - hz;
      const arm = (dx * ax + dz * az) / (r * Math.hypot(ax, az) + 1e-9) > 0.92 && y < 0.03;
      const blade = (r > 0.036 && r < 0.27 && y > -0.022 && !arm) || (r <= 0.036 && y > 0.043);
      if (Math.abs(z) > 0.11 && blade) k = n;
    });
    parts[k].push(...tri);
  }
  parts.forEach((index, k) => {
    const geo = new THREE.BufferGeometry();
    for (const name in g.attributes) geo.setAttribute(name, g.attributes[name]);
    geo.setIndex(index);
    const part = new THREE.Mesh(geo, mesh.material);
    part.frustumCulled = false;
    if (k === 4) return void drone.add(part);
    const [hx, hz] = HUBS[k];
    const pivot = new THREE.Group();
    pivot.position.set(hx, 0, hz);
    part.position.set(-hx, 0, -hz);
    pivot.add(part);
    drone.add(pivot);
    props.push(pivot);
  });
}

// Moves the playhead towards the target one frame at a time, so none are skipped
function stepFrame(head: number, target: number, maxMove: number, has: (i: number) => boolean) {
  const limit = Math.min(1, maxMove);
  const next = head + Math.max(-limit, Math.min(limit, target - head));
  const needed = next > head ? Math.ceil(next) : Math.floor(next);
  return has(needed) ? next : head; // wait for the picture to be ready
}

function RollingFilm() {
  const sectionRef = useRef<HTMLElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const filmRef = useRef<HTMLCanvasElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [status, setStatus] = useState('Loading the drone…');

  useEffect(() => {
    const section = sectionRef.current!;
    const canvas = glRef.current!;
    const film = filmRef.current!;
    const ctx = film.getContext('2d')!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setStatus('Your browser could not start 3D graphics.');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.005, 50);
    const drone = new THREE.Group();
    const props: THREE.Group[] = [];
    scene.add(drone, new THREE.HemisphereLight(0xffffff, 0x667077, 2.5));
    for (const [x, y, z, power] of [[2, 3, 1, 2], [-2, 1, -2, 1.5]]) {
      const light = new THREE.DirectionalLight(0xffffff, power);
      light.position.set(x, y, z);
      scene.add(light);
    }

    const step = 1; // every frame, on phones too
    const urls = Array.from({ length: Math.ceil(FRAME_COUNT / step) }, (_, i) => frameUrl(i * step));
    const frames = createFrameStore(urls, window.innerWidth < 768 ? 10 : 14);
    let drawn = '';
    let W = 1, H = 1, p = 0, spin = 0, last = 0, started = false, alive = true;

    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      film.width = W;
      film.height = H;
      drawn = '';
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    resize();

    const load = () => {
      frames.start();
      new GLTFLoader().load(
        `${BASE}drone-web.glb`,
        (gltf) => {
          if (!alive) return;
          gltf.scene.updateMatrixWorld(true);
          const meshes: THREE.Mesh[] = [];
          gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
          meshes.forEach((m) => {
            const material = m.material as THREE.MeshStandardMaterial;
            material.metalness = Math.min(material.metalness, 0.3);
            material.metalnessMap = null;
            split(m, drone, props);
          });
          setStatus('');
        },
        undefined,
        (error) => {
          console.error('Drone load failed:', error);
          if (alive) setStatus('The drone could not load.');
        },
      );
    };

    const ease = (a: number, b: number) => {
      const t = clamp((p - a) / (b - a));
      return t * t * (3 - 2 * t);
    };

    let head = 0; // the frame being shown
    let elapsed = 0;
    const drawFilm = () => {
      const open = ease(0.49, 0.54);
      if (!open) {
        head = 0;
        if (drawn) ctx.clearRect(0, 0, W, H);
        drawn = '';
        if (p > 0.4) frames.draw(ctx, 0, W, H, 0); // decode the first frames early
        return;
      }
      // most frames play quickly, the aerial ending plays slowly
      const n = p < 0.7
        ? mix(0, 135, clamp((p - 0.53) / 0.17))
        : mix(135, FRAME_COUNT - 1, clamp((p - 0.7) / 0.26));
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.beginPath(); // the view opens out from the lens
      ctx.arc(W / 2, H / 2, open * Math.hypot(W, H) / 2, 0, Math.PI * 2);
      ctx.clip();
      head = stepFrame(head, n, MAX_FPS * elapsed, frames.has);
      frames.draw(ctx, head, W, H, 1);
      ctx.fillStyle = '#fff';
      ctx.font = '600 15px Inter, sans-serif';
      ctx.fillText('● REC', 24, 36);
      ctx.restore();
      drawn = 'film';
    };

    // pin with position: fixed. Runs on every scroll, even when the animation is paused
    const place = () => {
      const rect = section.getBoundingClientRect();
      const stage = canvas.parentElement!;
      const after = rect.bottom < H;
      stage.style.position = rect.top > 0 || after ? 'absolute' : 'fixed';
      stage.style.top = after ? `${rect.height - H}px` : '0px';
    };

    const frame = (time: number) => {
      const box = section.getBoundingClientRect();
      place();
      if (box.bottom <= H && document.querySelector('.camera-story')) return; // hidden under the camera section
      const goal = clamp(-box.top / ((box.height - H) * 0.8));
      const seconds = Math.min(time - last, 50) / 1000;
      const limit = (p > 0.52 ? MAX_FILM_SPEED : MAX_SPEED) * seconds;
      // ease towards the scroll position, but never faster than the limit
      const move = (goal - p) * (1 - Math.exp(-seconds / 0.11));
      elapsed = seconds;
      p = time - last > 500 ? goal : p + Math.max(-limit, Math.min(limit, move));
      spin += Math.min(time - last, 50) * 0.035 * ease(0.02, 0.2);
      last = time;

      let i = 0;
      while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++;
      const A = SHOTS[i], B = SHOTS[i + 1], t = ease(A[0], B[0]);
      const [, angle, dist, height, lookY, lift, side] = A.map((v, k) => mix(v, B[k], t));

      const tall = camera.aspect < 0.9;
      // smaller screens: move the camera back so the whole drone fits
      const close = ease(0.44, 0.52);
      const fit = mix(Math.max(1, (tall ? 1.1 : 1.9) / camera.aspect), 1, close);
      drone.position.y = lift + Math.sin(time / 400) * 0.008 * ease(0.25, 0.35);
      props.forEach((r, n) => (r.rotation.y = (n % 3 ? -1 : 1) * spin));
      camera.position.set(Math.cos(angle) * dist * fit, height * fit, Math.sin(angle) * dist * fit);
      camera.lookAt(close * 0.2, lookY, 0);
      camera.setViewOffset(W, H, tall ? 0 : side * W * 0.22, tall ? side * H * 0.14 : 0, W, H);
      if (ease(0.49, 0.54) < 1) renderer.render(scene, camera); // hidden once the film covers it
      drawFilm();

      PANELS.forEach((panel, n) => {
        const el = panelRefs.current[n];
        if (el) el.style.opacity = String(ease(panel.from - 0.02, panel.from) * (1 - ease(panel.to, panel.to + 0.02)));
      });
    };

    window.addEventListener('scroll', place, { passive: true, capture: true });
    place();

    // load when the section is near, and animate only while it is
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started) {
        started = true;
        load();
      }
      renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
    }, { rootMargin: '50% 0px' });
    watcher.observe(section);

    return () => {
      alive = false;
      window.removeEventListener('scroll', place, { capture: true });
      watcher.disconnect();
      sizes.disconnect();
      renderer.setAnimationLoop(null);
      renderer.dispose();
      frames.dispose();
    };
  }, []);

  return (
    <section ref={sectionRef} className="drone-story" aria-label="How we capture your moment" style={{ height: '1500vh' }}>
      <div className="drone-stage">
        <canvas ref={glRef} aria-hidden="true" />
        <canvas ref={filmRef} aria-hidden="true" />
        {PANELS.map((panel, n) => (
          <div key={panel.title} className={panel.to > 1 ? 'drone-panel drone-panel-final' : 'drone-panel'} ref={(el) => { panelRefs.current[n] = el; }}>
            <h2>{panel.title}</h2>
            <p>{panel.text}</p>
          </div>
        ))}
        {status && <p className="drone-status">{status}</p>}
      </div>
    </section>
  );
}

export default RollingFilm;
