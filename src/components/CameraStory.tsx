import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '../assets/styles/RollingFilm.css';

const BASE = import.meta.env.BASE_URL;
const VIDEO_SRC = `${BASE}wedding.mp4`;

// The camera's back screen, in model units
const SCREEN = { x: -0.23, y: -0.56, w: 0.96, h: 0.54 };
const MODEL_SCALE = 2;
const INTRO_SCREENS = 5; // scrolling for the camera spin and zoom
const HOLD_SCREENS = 1; // extra room, so the section stays put while the video plays
const MAX_SPEED = 0.2; // fastest the intro can play (share of the intro per second)

// Edit your text here. from/to = when it shows (0 to 1 of the intro)
const PANELS = [
  { from: -1, to: 0.15, title: 'Every detail, up close', text: 'While the drone takes in the whole scene, our cameras stay close to the faces, the hands and the little things.' },
  { from: 0.18, to: 0.33, title: 'Ready for the moment', text: 'The first look, the vows, the laugh nobody planned. We stay ready, so these are not missed.' },
];
const FINAL = { title: 'Your story, frame by frame', text: 'Every shot is chosen and graded with care, so your day looks the way it felt.' };

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function CameraStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const finalRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Loading the camera…');
  const [playing, setPlaying] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [muted, setMuted] = useState(true);
  const controls = useRef({ skip: () => {}, tap: () => {}, sound: () => {} });

  useEffect(() => {
    const section = sectionRef.current!;
    const canvas = glRef.current!;
    const video = videoRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setStatus('Your browser could not start 3D graphics.');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment()).texture;
    const view = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
    const rig = new THREE.Group(); // rotating this spins the camera around its own centre
    scene.add(rig, new THREE.HemisphereLight(0xffffff, 0x222222, 1));
    for (const [x, y, z, power] of [[3, 3, 2, 2], [-3, 2, -3, 3]]) {
      const light = new THREE.DirectionalLight(0xffffff, power);
      light.position.set(x, y, z);
      scene.add(light);
    }

    const centre = new THREE.Vector3();
    const screenAt = new THREE.Vector3();
    let W = 1, H = 1, p = 0, last = 0, started = false, alive = true;
    let state: 'idle' | 'playing' | 'done' = 'idle';
    let watchdog = 0;

    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      renderer.setSize(W, H, false);
      view.aspect = W / H;
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    resize();

    // ---- scroll lock while the video plays ----
    const stop = (e: Event) => e.preventDefault();
    const stopKeys = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLButtonElement) return;
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) e.preventDefault();
    };
    let locked = false;
    let lockY = 0;
    let savedOverflow = '';
    const lock = () => {
      locked = true;
      lockY = window.scrollY;
      savedOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden'; // no scrollbar dragging either
      window.addEventListener('wheel', stop, { passive: false });
      window.addEventListener('touchmove', stop, { passive: false });
      window.addEventListener('keydown', stopKeys);
    };
    const unlock = () => {
      if (locked) document.documentElement.style.overflow = savedOverflow;
      locked = false;
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchmove', stop);
      window.removeEventListener('keydown', stopKeys);
    };

    const goNext = () => {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const bottom = window.scrollY + section.getBoundingClientRect().bottom;
      window.scrollTo({ top: bottom, behavior: calm ? 'auto' : 'smooth' });
    };

    const finish = () => {
      window.clearTimeout(watchdog);
      unlock();
      state = 'done';
      setPlaying(false);
      setNeedsTap(false);
      goNext();
    };

    const start = () => {
      state = 'playing';
      setPlaying(true);
      lock();
      video.currentTime = 0;
      // browsers only allow sound after the visitor has clicked or tapped something on the site
      const canHearIt = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
      video.muted = !canHearIt;
      setMuted(video.muted);
      // if the video can't start (some phones block it), give the scroll back
      watchdog = window.setTimeout(() => {
        if (video.currentTime < 0.1 && state === 'playing') {
          unlock();
          setNeedsTap(true);
        }
      }, 3500);
      video.play().catch(() => {
        // blocked with sound: try again muted
        video.muted = true;
        setMuted(true);
        video.play().catch(() => {
          unlock();
          setNeedsTap(true);
        });
      });
    };
    video.addEventListener('ended', finish);
    video.addEventListener('error', () => { window.clearTimeout(watchdog); unlock(); setPlaying(false); setNeedsTap(false); state = 'done'; });
    controls.current = {
      skip: () => { video.pause(); finish(); },
      tap: () => { setNeedsTap(false); lock(); video.muted = false; setMuted(false); video.play().catch(() => unlock()); },
      sound: () => { video.muted = !video.muted; setMuted(video.muted); },
    };

    // ---- 3D camera ----
    const load = () => {
      new GLTFLoader().load(
        `${BASE}camera2-web.glb`,
        (gltf) => {
          if (!alive) return;
          gltf.scene.rotation.y = Math.PI / 2; // lens away, back towards the viewer
          gltf.scene.scale.setScalar(MODEL_SCALE);
          const model = new THREE.Group();
          model.add(gltf.scene);
          model.updateMatrixWorld(true);
          new THREE.Box3().setFromObject(model).getCenter(centre);

          // find the surface of the back screen and put the video on it
          const ray = new THREE.Raycaster(new THREE.Vector3(SCREEN.x, SCREEN.y, 5), new THREE.Vector3(0, 0, -1));
          const hit = ray.intersectObject(model, true)[0];
          const z = (hit ? hit.point.z : 1) + 0.012;
          screenAt.set(SCREEN.x, SCREEN.y, z).sub(centre);
          const texture = new THREE.VideoTexture(video);
          texture.colorSpace = THREE.SRGBColorSpace;
          const fit = () => {
            const crop = SCREEN.w / SCREEN.h / (video.videoWidth / video.videoHeight);
            if (crop < 1) { texture.repeat.set(crop, 1); texture.offset.set((1 - crop) / 2, 0); }
            else { texture.repeat.set(1, 1 / crop); texture.offset.set(0, (1 - 1 / crop) / 2); }
          };
          if (video.videoWidth) fit(); else video.addEventListener('loadedmetadata', fit, { once: true });
          // A paused video gives the page no picture, so the first frame is copied to a still
          const still = document.createElement('canvas');
          const stillTexture = new THREE.CanvasTexture(still);
          stillTexture.colorSpace = THREE.SRGBColorSpace;
          const paintStill = () => {
            if (!video.videoWidth || !video.paused) return;
            still.width = 960;
            still.height = Math.round((960 * SCREEN.h) / SCREEN.w);
            const k = Math.max(still.width / video.videoWidth, still.height / video.videoHeight);
            const w = video.videoWidth * k, h = video.videoHeight * k;
            still.getContext('2d')!.drawImage(video, (still.width - w) / 2, (still.height - h) / 2, w, h);
            stillTexture.needsUpdate = true;
          };
          video.addEventListener('seeked', paintStill);
          const grabFirstFrame = () => { video.currentTime = 0.05; };
          if (video.readyState >= 2) grabFirstFrame();
          else video.addEventListener('loadeddata', grabFirstFrame, { once: true });
          const screenMaterial = new THREE.MeshBasicMaterial({ map: stillTexture, toneMapped: false });
          video.addEventListener('playing', () => { screenMaterial.map = texture; screenMaterial.needsUpdate = true; });
          const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), screenMaterial);
          screen.position.set(SCREEN.x, SCREEN.y, z);
          model.add(screen);
          const bezel = new THREE.Mesh(
            new THREE.PlaneGeometry(SCREEN.w + 0.07, SCREEN.h + 0.07),
            new THREE.MeshBasicMaterial({ color: 0x050505 }),
          );
          bezel.position.set(SCREEN.x, SCREEN.y, z - 0.004);
          model.add(bezel);

          model.position.sub(centre);
          rig.add(model);
          renderer.compile(scene, view); // prepare shaders before it appears
          setStatus('');
        },
        undefined,
        (error) => {
          console.error('Camera load failed:', error);
          if (alive) setStatus('The camera could not load.');
        },
      );
    };

    const ease = (a: number, b: number) => {
      const t = clamp((p - a) / (b - a));
      return t * t * (3 - 2 * t);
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
      const seconds = Math.min(time - last, 50) / 1000;
      const paused = time - last > 500; // just came back on screen: don't replay
      last = time;
      const box = section.getBoundingClientRect();
      place();
      if (box.top > H || box.bottom < 0) return; // not on screen: draw nothing

      const scrolled = -box.top / H; // in screen heights
      const goal = clamp(scrolled / INTRO_SCREENS) * 0.6;
      const limit = MAX_SPEED * 0.6 * seconds;
      const move = (goal - p) * (1 - Math.exp(-seconds / 0.11));
      p = paused ? goal : p + Math.max(-limit, Math.min(limit, move));

      if (state === 'idle' && p > 0.595) start();

      const travel = ease(0.16, 0.44); // spin from the side to the middle
      const zoom = ease(0.44, 0.58); // push into the screen
      const tall = view.aspect < 0.9;
      rig.rotation.set(mix(0.18, 0, travel), mix(Math.PI - 0.7, Math.PI * 4, travel), 0);
      const tan = Math.tan(THREE.MathUtils.degToRad(view.fov / 2));
      const wide = mix(6, 5, travel) * Math.max(1, (tall ? 0.9 : 1.6) / view.aspect);
      const near = Math.min(SCREEN.h, SCREEN.w / view.aspect) / (2 * tan); // screen fills the view
      view.position.set(screenAt.x * zoom, screenAt.y * zoom, mix(wide, screenAt.z + near, zoom));
      view.lookAt(view.position.x, view.position.y, 0);
      const side = 1 - travel;
      view.setViewOffset(W, H, tall ? 0 : -side * W * 0.22, tall ? mix(H * 0.14, 0, zoom) : 0, W, H);
      view.updateProjectionMatrix();
      renderer.render(scene, view);

      const seen = ease(0.57, 0.6);
      video.style.opacity = String(seen);
      PANELS.forEach((panel, n) => {
        const el = panelRefs.current[n];
        if (el) el.style.opacity = String(ease(panel.from - 0.02, panel.from) * (1 - ease(panel.to, panel.to + 0.02)));
      });
      if (finalRef.current) {
        const done = video.duration ? video.currentTime / video.duration : 0;
        const shown = state === 'done' ? 1 : clamp((done - 0.7) / 0.08);
        finalRef.current.style.opacity = String(shown * seen);
      }
    };

    // The video can't be scrolled past: until it has played (or is skipped), the page stops
    // at the end of the intro. Menu links that jump far away are let through.
    let lastY = window.scrollY;
    const guard = () => {
      const y = window.scrollY;
      const jump = y - lastY;
      lastY = y;
      if (state === 'done') return;
      const rect = section.getBoundingClientRect();
      const maxY = y + rect.top + INTRO_SCREENS * H;
      if (rect.bottom <= 0 || jump > H * 1.5) { // far past it, or a menu link
        if (y > maxY) {
          if (state === 'playing') { video.pause(); window.clearTimeout(watchdog); unlock(); setPlaying(false); setNeedsTap(false); }
          state = 'done';
        }
        return;
      }
      if (locked) {
        if (y !== lockY) window.scrollTo(0, lockY); // inertia and scrollbar drags snap back
      } else if (y > maxY) {
        window.scrollTo(0, maxY);
      }
    };
    window.addEventListener('scroll', place, { passive: true, capture: true });
    window.addEventListener('scroll', guard, { passive: true });
    place();

    // load the camera early, but only draw while the section is near
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started) {
        started = true;
        load();
        video.preload = 'auto';
        video.load();
      }
      renderer.setAnimationLoop(entry.isIntersecting ? frame : null);
    }, { rootMargin: '400% 0px' });
    watcher.observe(section);

    return () => {
      alive = false;
      window.removeEventListener('scroll', place, { capture: true });
      window.removeEventListener('scroll', guard);
      window.clearTimeout(watchdog);
      unlock();
      video.pause();
      watcher.disconnect();
      sizes.disconnect();
      renderer.setAnimationLoop(null);
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="drone-story camera-story"
      aria-label="Our cameras"
      style={{ height: `${(INTRO_SCREENS + HOLD_SCREENS + 1) * 100}vh` }}
    >
      <div className="drone-stage">
        <canvas ref={glRef} aria-hidden="true" />
        <video ref={videoRef} className="camera-video" src={VIDEO_SRC} muted playsInline preload="none" aria-label="Wedding highlight video" />
        {PANELS.map((panel, n) => (
          <div key={panel.title} className="drone-panel" ref={(el) => { panelRefs.current[n] = el; }}>
            <h2>{panel.title}</h2>
            <p>{panel.text}</p>
          </div>
        ))}
        <div className="drone-panel drone-panel-final" ref={finalRef}>
          <h2>{FINAL.title}</h2>
          <p>{FINAL.text}</p>
        </div>
      
        {playing && (
          <button type="button" className="drone-skip" onClick={() => controls.current.skip()}>Skip video</button>
        )}
        {needsTap && (
          <button type="button" className="drone-skip drone-tap" onClick={() => controls.current.tap()}>▶ Play video</button>
        )}
        {status && <p className="drone-status">{status}</p>}
      </div>
    </section>
  );
}

export default CameraStory;
