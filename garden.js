const canvas = document.getElementById("garden-canvas");
const card = document.getElementById("garden-card");
const wrap = document.getElementById("garden-wrap");

function showFallback() {
  card.classList.add("scene-fallback");
}

async function buildGarden() {
  try {
    const THREE = await import("three");
    const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#b5e5e7", 20, 43);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    camera.position.set(12.4, 10.5, 15.3);
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 0.45, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 14;
    controls.maxDistance = 23;
    controls.minPolarAngle = 0.62;
    controls.maxPolarAngle = 1.39;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.27;

    scene.add(new THREE.HemisphereLight("#f6ffff", "#446b50", 2.15));
    const sun = new THREE.DirectionalLight("#fff5d8", 3.2);
    sun.position.set(-7, 12, 8);
    scene.add(sun);
    const rim = new THREE.DirectionalLight("#b6c1ff", 1.35);
    rim.position.set(8, 5, -9);
    scene.add(rim);

    const mat = (color, roughness = 0.86, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    const grassMat = mat("#7eca88");
    const earthMat = mat("#b67a56");
    const rockMat = mat("#835e72");
    const pathMat = mat("#ffe6b9");
    const pondMat = mat("#3ab8bf", 0.24, { metalness: 0.1, transparent: true, opacity: 0.94 });
    const trunkMat = mat("#795344");
    const leafMats = [mat("#258b6a"), mat("#49ad74"), mat("#91ca68"), mat("#287d76"), mat("#628cbe")];
    const flowerMats = [mat("#ff967c", 0.5), mat("#ffd66d", 0.5), mat("#d8b7ff", 0.5), mat("#f4f0da", 0.5)];
    const unitSphere = new THREE.SphereGeometry(1, 11, 9);
    const trunkGeo = new THREE.CylinderGeometry(0.095, 0.16, 1, 7);
    const coneGeo = new THREE.ConeGeometry(0.53, 0.88, 7);
    const leafGeo = new THREE.IcosahedronGeometry(0.56, 0);
    const stemGeo = new THREE.CylinderGeometry(0.022, 0.035, 0.34, 5);
    const flowerGeo = new THREE.SphereGeometry(0.12, 8, 6);
    const island = new THREE.Group();
    scene.add(island);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.15, 4.5, 0.9, 12, 1), earthMat);
    base.position.y = -0.61;
    base.rotation.y = 0.12;
    island.add(base);
    const top = new THREE.Mesh(new THREE.CircleGeometry(5.14, 12), grassMat);
    top.rotation.x = -Math.PI / 2;
    top.position.y = -0.145;
    island.add(top);
    const rimLine = new THREE.Mesh(new THREE.TorusGeometry(4.82, 0.045, 5, 48), mat("#ecd3a4", 0.6));
    rimLine.rotation.x = Math.PI / 2;
    rimLine.position.y = -0.99;
    island.add(rimLine);

    const rand = (seed) => {
      let n = seed >>> 0;
      return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
    };
    const random = rand(9562579);

    // A curved, cream footpath winds through the garden.
    const pathPoints = [
      new THREE.Vector3(-4.2, -0.115, 2.1), new THREE.Vector3(-2.8, -0.105, 1.45),
      new THREE.Vector3(-1.3, -0.1, 1.7), new THREE.Vector3(0.1, -0.095, 0.65),
      new THREE.Vector3(1.85, -0.09, 0.15), new THREE.Vector3(3.1, -0.085, -1.0),
      new THREE.Vector3(4.0, -0.08, -1.65)
    ];
    const pathCurve = new THREE.CatmullRomCurve3(pathPoints);
    island.add(new THREE.Mesh(new THREE.TubeGeometry(pathCurve, 70, 0.24, 7, false), pathMat));

    // A quiet pond and a few concentric rings make a cool counterpoint to the foliage.
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.07, 28), pondMat);
    pond.position.set(-1.78, -0.085, 1.16);
    island.add(pond);
    const pondRim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.06, 7, 30), mat("#efe2bc", 0.6));
    pondRim.rotation.x = Math.PI / 2;
    pondRim.position.set(-1.78, -0.04, 1.16);
    island.add(pondRim);
    const rippleMat = new THREE.MeshBasicMaterial({ color: "#d5fff0", transparent: true, opacity: 0.55 });
    const ripples = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2 + i * 0.14, 0.012, 5, 32), rippleMat.clone());
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-1.78 + (i - 1) * 0.16, -0.035 + i * 0.002, 1.16);
      island.add(ring);
      ripples.push(ring);
    }

    // A low-poly tree is made from shared geometry; each crown gently sways on its own.
    const swayGroups = [];
    function addTree(x, z, kind, scale, seed) {
      const tree = new THREE.Group();
      tree.position.set(x, -0.13, z);
      tree.scale.setScalar(scale);
      island.add(tree);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.43;
      tree.add(trunk);
      const crown = new THREE.Group();
      crown.position.y = 0.79;
      tree.add(crown);
      const colorOffset = seed % leafMats.length;
      if (kind === "pine") {
        for (let layer = 0; layer < 3; layer++) {
          const cone = new THREE.Mesh(coneGeo, leafMats[(colorOffset + layer) % leafMats.length]);
          cone.scale.set(1 - layer * 0.12, 1, 1 - layer * 0.12);
          cone.position.y = 0.28 + layer * 0.43;
          crown.add(cone);
        }
      } else {
        const centers = [[0, 0.28, 0], [-0.35, 0.06, 0.02], [0.34, 0.08, 0.01], [0.02, 0.09, -0.34]];
        centers.forEach((point, index) => {
          const puff = new THREE.Mesh(leafGeo, leafMats[(colorOffset + index) % leafMats.length]);
          puff.position.set(point[0], point[1], point[2]);
          puff.scale.set(0.88 + random() * 0.18, 0.8 + random() * 0.25, 0.84 + random() * 0.18);
          crown.add(puff);
        });
      }
      crown.userData.phase = seed * 0.83;
      swayGroups.push(crown);
      return tree;
    }
    const treeLocations = [
      [-3.75, -1.35, "round", 1.06], [-3.15, 2.55, "pine", 0.92], [-1.35, -3.22, "round", 1.12],
      [0.0, 3.72, "pine", 1.08], [1.82, -3.1, "pine", 0.96], [3.52, 1.72, "round", 1.12],
      [3.55, -2.35, "round", 0.91], [-0.7, -0.35, "round", 0.72], [2.1, 2.8, "pine", 0.78]
    ];
    treeLocations.forEach((entry, index) => addTree(entry[0], entry[1], entry[2], entry[3], index + 1));

    // Flowers and tufts make the ground feel planted without covering the path.
    const flowers = [];
    for (let i = 0; i < 46; i++) {
      const angle = random() * Math.PI * 2;
      const radius = 1.7 + random() * 2.8;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (Math.abs(x + 1.78) < 1.05 && Math.abs(z - 1.16) < 1.05) continue;
      if (pathCurve.getPoints(18).some((point) => point.distanceTo(new THREE.Vector3(x, -0.12, z)) < 0.3)) continue;
      const flower = new THREE.Group();
      flower.position.set(x, -0.125, z);
      const stem = new THREE.Mesh(stemGeo, mat("#40855f"));
      stem.position.y = 0.16;
      flower.add(stem);
      const bloom = new THREE.Mesh(flowerGeo, flowerMats[Math.floor(random() * flowerMats.length)]);
      bloom.position.y = 0.34;
      bloom.scale.set(1, 0.72, 1);
      flower.add(bloom);
      island.add(flower);
      bloom.userData.phase = random() * 6;
      flowers.push(bloom);
    }

    // Soft cloud puffs sit behind the floating island.
    const cloudMat = new THREE.MeshStandardMaterial({ color: "#fbffff", roughness: 0.92, transparent: true, opacity: 0.78 });
    const cloudGeo = new THREE.SphereGeometry(0.5, 10, 8);
    const clouds = [];
    [[-6, 3.7, -4.3, 1], [4.8, 4.2, -5.8, 0.8], [7.2, 2.9, 1.3, 0.72]].forEach((set, i) => {
      const group = new THREE.Group();
      group.position.set(set[0], set[1], set[2]);
      group.scale.setScalar(set[3]);
      for (let j = 0; j < 4; j++) {
        const puff = new THREE.Mesh(cloudGeo, cloudMat);
        puff.position.set((j - 1.5) * 0.45, Math.sin(j * 2) * 0.1, Math.cos(j * 3) * 0.1);
        puff.scale.set(1.05, 0.55 + (j % 2) * 0.2, 0.72);
        group.add(puff);
      }
      group.userData.phase = i * 2.2;
      scene.add(group);
      clouds.push(group);
    });

    // Leaves drift through the air, mostly around the outer edge of the tree line.
    const leafParticleGeo = new THREE.SphereGeometry(0.09, 6, 5);
    const leafParticleMats = [mat("#c4e86e", 0.5), mat("#ffae8a", 0.5), mat("#f3df9a", 0.5)];
    const leaves = [];
    for (let i = 0; i < 17; i++) {
      const leaf = new THREE.Mesh(leafParticleGeo, leafParticleMats[i % leafParticleMats.length]);
      const angle = random() * Math.PI * 2;
      const radius = 3.3 + random() * 3.0;
      leaf.position.set(Math.cos(angle) * radius, 0.15 + random() * 3.4, Math.sin(angle) * radius);
      leaf.scale.set(1.5, 0.45, 0.72);
      leaf.userData = { phase: random() * 6, radius, angle, height: leaf.position.y, speed: 0.12 + random() * 0.16 };
      scene.add(leaf);
      leaves.push(leaf);
    }

    const resize = () => {
      const width = Math.max(1, wrap.clientWidth);
      const height = Math.max(1, wrap.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(wrap);
    resize();

    let inView = true;
    let paused = Boolean(window.portfolioMotionPaused);
    let frame = 0;
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !paused && !frame) frame = requestAnimationFrame(animate);
      if (!inView && frame) { cancelAnimationFrame(frame); frame = 0; }
      if (!inView) { renderer.render(scene, camera); }
    }, { threshold: 0.01 });
    visibility.observe(card);
    window.addEventListener("portfolio-motion-change", (event) => {
      paused = event.detail.paused;
      controls.autoRotate = !paused;
      if (paused && frame) { cancelAnimationFrame(frame); frame = 0; }
      if (paused || inView) renderer.render(scene, camera);
      if (!paused && inView && !frame) frame = requestAnimationFrame(animate);
    });

    const clock = new THREE.Clock();
    function animate() {
      frame = 0;
      if (paused || !inView) return;
      const time = clock.getElapsedTime();
      swayGroups.forEach((crown) => {
        crown.rotation.z = Math.sin(time * 0.72 + crown.userData.phase) * 0.055;
        crown.rotation.x = Math.cos(time * 0.58 + crown.userData.phase) * 0.04;
      });
      flowers.forEach((bloom) => {
        bloom.rotation.y = Math.sin(time * 1.1 + bloom.userData.phase) * 0.3;
        bloom.scale.y = 0.72 + Math.sin(time * 1.3 + bloom.userData.phase) * 0.06;
      });
      clouds.forEach((cloud) => {
        cloud.position.x += Math.sin(time * 0.12 + cloud.userData.phase) * 0.0018;
        cloud.position.y += Math.sin(time * 0.5 + cloud.userData.phase) * 0.001;
      });
      leaves.forEach((leaf) => {
        const data = leaf.userData;
        data.angle += data.speed * 0.003;
        leaf.position.x = Math.cos(data.angle) * data.radius + Math.sin(time + data.phase) * 0.28;
        leaf.position.z = Math.sin(data.angle) * data.radius;
        leaf.position.y = data.height + Math.sin(time * 0.7 + data.phase) * 0.4;
        leaf.rotation.z += 0.006;
      });
      ripples.forEach((ring, index) => {
        const pulse = 0.82 + Math.sin(time * 1.4 + index * 1.7) * 0.12;
        ring.scale.setScalar(pulse);
        ring.material.opacity = 0.32 + Math.sin(time * 1.4 + index * 1.7) * 0.13;
      });
      island.rotation.y = Math.sin(time * 0.18) * 0.018;
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    }

    controls.update();
    renderer.render(scene, camera);
    if (!paused) frame = requestAnimationFrame(animate);
  } catch (error) {
    console.error("The 3D garden could not start.", error);
    showFallback();
  }
}

buildGarden();
