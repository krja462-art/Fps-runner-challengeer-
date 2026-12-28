import * as THREE from 'three';
import { CITY_OUTER_LANE_X, CITY_ROAD_WORLD_Y } from './cityGlbLoader';

export type CityTrafficKind = 'sedan' | 'suv' | 'taxi' | 'bus';

export interface CityTrafficAgent {
  group: THREE.Group;
  kind: CityTrafficKind;
  laneIndex: number;
  laneX: number;
  directionZ: -1 | 1; // -1 moves ahead down -Z (right side), +1 oncoming along +Z (left side)
  speedMps: number;
  length: number;
  wheels: THREE.Mesh[];
  z: number;
}

export interface CityLaneTrafficRig {
  group: THREE.Group;
  agents: CityTrafficAgent[];
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  update: (refZ: number, dt: number, playerSpeedMps: number, timeOfDay: 'day' | 'dusk' | 'night') => void;
  dispose: () => void;
}

export function getOuterLaneDirection(laneX: number): -1 | 1 {
  return laneX >= 0 ? -1 : 1;
}

export function computeRecycledTrafficZ(
  currentZ: number,
  refZ: number,
  directionZ: -1 | 1,
  minAheadOffset: number = -260,
  behindCutoff: number = 28,
): number | null {
  if (currentZ > refZ + behindCutoff) {
    return refZ + minAheadOffset - Math.random() * 48;
  }
  if (currentZ < refZ + minAheadOffset - 85) {
    return refZ + minAheadOffset * 0.42 - Math.random() * 35;
  }
  return null;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 64, 6, 32, 64, 56);
    grad.addColorStop(0, 'rgba(0,0,0,0.72)');
    grad.addColorStop(0.62, 'rgba(0,0,0,0.36)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildWheels(
  parent: THREE.Group,
  wheelGeo: THREE.CylinderGeometry,
  rimGeo: THREE.CylinderGeometry,
  tireMat: THREE.MeshStandardMaterial,
  rimMat: THREE.MeshStandardMaterial,
  halfTrackX: number,
  zOffsets: number[],
  radius: number,
): THREE.Mesh[] {
  const wheels: THREE.Mesh[] = [];
  for (const zOff of zOffsets) {
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(side * halfTrackX, radius, zOff);
      wheel.castShadow = false;
      wheel.receiveShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(side * 0.085, 0, 0);
      wheel.add(rim);
      parent.add(wheel);
      wheels.push(wheel);
    }
  }
  return wheels;
}

function makeTaperedCabinGeometry(
  botW: number,
  topW: number,
  height: number,
  botL: number,
  topL: number,
): THREE.BufferGeometry {
  const hbW = botW * 0.5;
  const htW = topW * 0.5;
  const hbL = botL * 0.5;
  const htL = topL * 0.5;
  const verts = new Float32Array([
    // bottom
    -hbW, 0, -hbL, hbW, 0, -hbL, hbW, 0, hbL, -hbW, 0, hbL,
    // top
    -htW, height, -htL, htW, height, -htL, htW, height, htL, -htW, height, htL,
  ]);
  const indices = [
    // front (-Z)
    0, 4, 5, 0, 5, 1,
    // back (+Z)
    2, 6, 7, 2, 7, 3,
    // left (-X)
    3, 7, 4, 3, 4, 0,
    // right (+X)
    1, 5, 6, 1, 6, 2,
    // top (+Y)
    4, 7, 6, 4, 6, 5,
    // bottom (-Y)
    0, 1, 2, 0, 2, 3,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function buildCityLaneTrafficRig(): CityLaneTrafficRig {
  const group = new THREE.Group();
  group.name = 'city-glb-outer-lane-traffic';

  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8d0da, roughness: 0.25, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0e1824,
    roughness: 0.1,
    metalness: 0.78,
    envMapIntensity: 1.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x191d24, roughness: 0.72, metalness: 0.22 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x101319, roughness: 0.55, metalness: 0.45 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xfff0c4,
    emissiveIntensity: 0.65,
    roughness: 0.18,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xd91c1c,
    emissive: 0xff2424,
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });
  const blinkerMat = new THREE.MeshStandardMaterial({
    color: 0xff9f1a,
    emissive: 0xff8c00,
    emissiveIntensity: 0.55,
    roughness: 0.28,
  });

  const carPaintPalette = [
    0x273549, // midnight navy metallic
    0x7c1d26, // crimson metallic
    0x2d323a, // gunmetal graphite
    0x8e99a6, // champagne silver
    0x1d4d42, // racing emerald
    0xd3d9e2, // satin pearl
  ];
  const paintMats = carPaintPalette.map(
    (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.24, metalness: 0.68 }),
  );
  const taxiMat = new THREE.MeshStandardMaterial({ color: 0xe8ab14, roughness: 0.28, metalness: 0.48 });
  const busLowerMats = [
    new THREE.MeshStandardMaterial({ color: 0x1d4d82, roughness: 0.34, metalness: 0.38 }),
    new THREE.MeshStandardMaterial({ color: 0x1e5c52, roughness: 0.34, metalness: 0.38 }),
  ];
  const busUpperMat = new THREE.MeshStandardMaterial({ color: 0x3b495c, roughness: 0.38, metalness: 0.32 });
  const busAccentMat = new THREE.MeshStandardMaterial({ color: 0xf0a828, roughness: 0.35, metalness: 0.3 });
  const busLedMat = new THREE.MeshStandardMaterial({
    color: 0xffbe55,
    emissive: 0xff9e1a,
    emissiveIntensity: 1.35,
    roughness: 0.26,
  });

  const carWheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 14);
  carWheelGeo.rotateZ(Math.PI / 2);
  const carRimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.13, 10);
  carRimGeo.rotateZ(Math.PI / 2);

  const busWheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 14);
  busWheelGeo.rotateZ(Math.PI / 2);
  const busRimGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.15, 10);
  busRimGeo.rotateZ(Math.PI / 2);

  const sharedGeos: THREE.BufferGeometry[] = [carWheelGeo, carRimGeo, busWheelGeo, busRimGeo];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    sharedGeos.push(g);
    return g;
  };

  // Sleek contoured sedan & SUV geometry
  const sedanBodyGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.46, 4.35));
  const sedanBumperGeo = trackGeo(new THREE.BoxGeometry(1.82, 0.20, 4.46));
  const sedanCabinGeo = trackGeo(makeTaperedCabinGeometry(1.58, 1.30, 0.50, 2.42, 1.56));
  const sedanRoofGeo = trackGeo(new THREE.BoxGeometry(1.28, 0.06, 1.52));
  const sedanMirrorGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.10, 0.14));

  const suvBodyGeo = trackGeo(new THREE.BoxGeometry(1.88, 0.62, 4.55));
  const suvBumperGeo = trackGeo(new THREE.BoxGeometry(1.92, 0.22, 4.66));
  const suvCabinGeo = trackGeo(makeTaperedCabinGeometry(1.72, 1.48, 0.58, 3.05, 2.42));
  const suvRoofGeo = trackGeo(new THREE.BoxGeometry(1.44, 0.07, 2.38));

  // Detailed realistic city transit bus
  const busChassisGeo = trackGeo(new THREE.BoxGeometry(2.26, 0.92, 10.4));
  const busStripeGeo = trackGeo(new THREE.BoxGeometry(2.30, 0.16, 10.44));
  const busGlassBandGeo = trackGeo(new THREE.BoxGeometry(2.28, 0.98, 10.12));
  const busUpperBandGeo = trackGeo(new THREE.BoxGeometry(2.26, 0.36, 10.36));
  const busRoofAcGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.26, 2.15));
  const busBumperGeo = trackGeo(new THREE.BoxGeometry(2.32, 0.28, 10.52));
  const busPillarGeo = trackGeo(new THREE.BoxGeometry(2.31, 0.98, 0.18));
  const busLedGeo = trackGeo(new THREE.BoxGeometry(1.42, 0.24, 0.08));

  const grilleGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.22, 0.08));
  const lampGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.08));
  const tailBarGeo = trackGeo(new THREE.BoxGeometry(1.48, 0.10, 0.08));
  const taxiSignGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.16, 0.22));
  const carShadowGeo = trackGeo(new THREE.PlaneGeometry(2.45, 5.25));
  carShadowGeo.rotateX(-Math.PI / 2);
  const busShadowGeo = trackGeo(new THREE.PlaneGeometry(2.95, 11.6));
  busShadowGeo.rotateX(-Math.PI / 2);

  const buildVehicle = (kind: CityTrafficKind, variant: number): { grp: THREE.Group; wheels: THREE.Mesh[]; length: number } => {
    const grp = new THREE.Group();
    let wheels: THREE.Mesh[] = [];
    let length = 4.5;

    if (kind === 'bus') {
      length = 10.6;
      const lowerMat = busLowerMats[variant % busLowerMats.length];

      const sh = new THREE.Mesh(busShadowGeo, shadowMat);
      sh.position.y = 0.015;
      grp.add(sh);

      const bumper = new THREE.Mesh(busBumperGeo, trimMat);
      bumper.position.y = 0.56;
      grp.add(bumper);

      const lower = new THREE.Mesh(busChassisGeo, lowerMat);
      lower.position.y = 1.06;
      lower.castShadow = true;
      lower.receiveShadow = true;
      grp.add(lower);

      const accent = new THREE.Mesh(busStripeGeo, busAccentMat);
      accent.position.y = 1.48;
      grp.add(accent);

      const glassBand = new THREE.Mesh(busGlassBandGeo, glassMat);
      glassBand.position.y = 2.02;
      grp.add(glassBand);

      // Realistic vertical window mullions along both sides of bus
      for (const pz of [-3.4, -1.7, 0, 1.7, 3.4]) {
        const pillar = new THREE.Mesh(busPillarGeo, lowerMat);
        pillar.position.set(0, 2.02, pz);
        grp.add(pillar);
      }

      const upper = new THREE.Mesh(busUpperBandGeo, busUpperMat);
      upper.position.y = 2.68;
      upper.castShadow = true;
      grp.add(upper);

      for (const az of [-2.2, 2.2]) {
        const ac = new THREE.Mesh(busRoofAcGeo, trimMat);
        ac.position.set(0, 2.98, az);
        grp.add(ac);
      }

      // Front destination LED sign & lamps (-Z forward)
      const led = new THREE.Mesh(busLedGeo, busLedMat);
      led.position.set(0, 2.68, -5.22);
      grp.add(led);

      const fGrille = new THREE.Mesh(grilleGeo, grilleMat);
      fGrille.position.set(0, 0.86, -5.24);
      grp.add(fGrille);

      for (const sx of [-0.78, 0.78]) {
        const hl = new THREE.Mesh(lampGeo, headlightMat);
        hl.position.set(sx, 0.84, -5.24);
        grp.add(hl);
        const bl = new THREE.Mesh(lampGeo, blinkerMat);
        bl.position.set(sx, 1.04, -5.24);
        grp.add(bl);
        const tl = new THREE.Mesh(lampGeo, taillightMat);
        tl.position.set(sx, 0.96, 5.24);
        grp.add(tl);
      }

      wheels = buildWheels(grp, busWheelGeo, busRimGeo, tireMat, rimMat, 1.05, [-3.35, 3.15], 0.46);
    } else {
      const isSuv = kind === 'suv';
      const bodyMat = kind === 'taxi' ? taxiMat : paintMats[variant % paintMats.length];
      length = isSuv ? 4.75 : 4.5;

      const sh = new THREE.Mesh(carShadowGeo, shadowMat);
      sh.position.y = 0.015;
      grp.add(sh);

      const bumper = new THREE.Mesh(isSuv ? suvBumperGeo : sedanBumperGeo, trimMat);
      bumper.position.y = isSuv ? 0.46 : 0.40;
      grp.add(bumper);

      const body = new THREE.Mesh(isSuv ? suvBodyGeo : sedanBodyGeo, bodyMat);
      body.position.y = isSuv ? 0.72 : 0.60;
      body.castShadow = true;
      body.receiveShadow = true;
      grp.add(body);

      const cabin = new THREE.Mesh(isSuv ? suvCabinGeo : sedanCabinGeo, glassMat);
      cabin.position.set(0, isSuv ? 1.02 : 0.82, isSuv ? 0.28 : 0.16);
      cabin.castShadow = true;
      grp.add(cabin);

      const roof = new THREE.Mesh(isSuv ? suvRoofGeo : sedanRoofGeo, bodyMat);
      roof.position.set(0, isSuv ? 1.62 : 1.33, isSuv ? 0.28 : 0.16);
      grp.add(roof);

      for (const sx of [-0.94, 0.94]) {
        const mir = new THREE.Mesh(sedanMirrorGeo, bodyMat);
        mir.position.set(sx, isSuv ? 1.06 : 0.88, -0.58);
        grp.add(mir);
      }

      if (kind === 'taxi') {
        const sign = new THREE.Mesh(taxiSignGeo, headlightMat);
        sign.position.set(0, 1.44, 0.16);
        grp.add(sign);
      }

      const halfLen = (isSuv ? 4.55 : 4.35) * 0.5 + 0.03;
      const lampY = isSuv ? 0.74 : 0.62;
      const fGrille = new THREE.Mesh(grilleGeo, grilleMat);
      fGrille.position.set(0, lampY - 0.05, -halfLen);
      grp.add(fGrille);

      for (const sx of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(lampGeo, headlightMat);
        hl.position.set(sx, lampY, -halfLen);
        grp.add(hl);
        const tl = new THREE.Mesh(lampGeo, taillightMat);
        tl.position.set(sx, lampY + 0.06, halfLen);
        grp.add(tl);
      }
      const tailBar = new THREE.Mesh(tailBarGeo, taillightMat);
      tailBar.position.set(0, lampY + 0.06, halfLen);
      grp.add(tailBar);

      wheels = buildWheels(grp, carWheelGeo, carRimGeo, tireMat, rimMat, isSuv ? 0.89 : 0.83, [-1.36, 1.36], 0.34);
    }

    return { grp, wheels, length };
  };

  // Staggered across all 4 painted outer lanes of City.glb so cars & buses are cleanly spaced & visible
  const layout: Array<{ laneIndex: number; kind: CityTrafficKind; zOffset: number; speedMps: number }> = [
    // Far left (-7.08, oncoming +Z)
    { laneIndex: 0, kind: 'bus', zOffset: -72, speedMps: 11.4 },
    { laneIndex: 0, kind: 'sedan', zOffset: -146, speedMps: 13.0 },
    { laneIndex: 0, kind: 'suv', zOffset: -218, speedMps: 12.2 },
    // Inner left (-4.25, oncoming +Z)
    { laneIndex: 1, kind: 'taxi', zOffset: -36, speedMps: 14.2 },
    { laneIndex: 1, kind: 'suv', zOffset: -108, speedMps: 15.0 },
    { laneIndex: 1, kind: 'sedan', zOffset: -178, speedMps: 14.0 },
    // Inner right (+4.25, forward -Z)
    { laneIndex: 2, kind: 'sedan', zOffset: -28, speedMps: 15.4 },
    { laneIndex: 2, kind: 'taxi', zOffset: -94, speedMps: 15.8 },
    { laneIndex: 2, kind: 'suv', zOffset: -162, speedMps: 14.8 },
    { laneIndex: 2, kind: 'sedan', zOffset: -228, speedMps: 15.2 },
    // Far right (+7.08, forward -Z)
    { laneIndex: 3, kind: 'bus', zOffset: -64, speedMps: 11.2 },
    { laneIndex: 3, kind: 'suv', zOffset: -136, speedMps: 12.8 },
    { laneIndex: 3, kind: 'sedan', zOffset: -206, speedMps: 12.4 },
  ];

  const agents: CityTrafficAgent[] = layout.map((spec, idx) => {
    const laneX = CITY_OUTER_LANE_X[spec.laneIndex];
    const directionZ = getOuterLaneDirection(laneX);
    const { grp, wheels, length } = buildVehicle(spec.kind, idx);
    grp.rotation.y = directionZ === 1 ? Math.PI : 0;
    grp.position.set(laneX, CITY_ROAD_WORLD_Y, spec.zOffset);
    group.add(grp);
    return {
      group: grp,
      kind: spec.kind,
      laneIndex: spec.laneIndex,
      laneX,
      directionZ,
      speedMps: spec.speedMps,
      length,
      wheels,
      z: spec.zOffset,
    };
  });

  const update = (
    refZ: number,
    dt: number,
    _playerSpeedMps: number,
    timeOfDay: 'day' | 'dusk' | 'night',
  ): void => {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    const headInt = timeOfDay === 'night' ? 2.8 : timeOfDay === 'dusk' ? 1.6 : 0.5;
    const tailInt = timeOfDay === 'night' ? 2.4 : timeOfDay === 'dusk' ? 1.4 : 0.78;
    headlightMat.emissiveIntensity = headInt;
    taillightMat.emissiveIntensity = tailInt;

    for (const a of agents) {
      a.z += a.directionZ * a.speedMps * safeDt;
      const recycledZ = computeRecycledTrafficZ(a.z, refZ, a.directionZ, -260, 26);
      if (recycledZ !== null) {
        a.z = recycledZ;
      }
      a.group.position.set(a.laneX, CITY_ROAD_WORLD_Y, a.z);
      const wheelRadius = a.kind === 'bus' ? 0.46 : 0.34;
      const spin = (a.speedMps * safeDt) / wheelRadius;
      for (const w of a.wheels) {
        w.rotation.x -= spin;
      }
    }
  };

  const dispose = (): void => {
    for (const g of sharedGeos) g.dispose();
    shadowTex.dispose();
    shadowMat.dispose();
    tireMat.dispose();
    rimMat.dispose();
    glassMat.dispose();
    trimMat.dispose();
    grilleMat.dispose();
    headlightMat.dispose();
    taillightMat.dispose();
    blinkerMat.dispose();
    taxiMat.dispose();
    for (const m of busLowerMats) m.dispose();
    busUpperMat.dispose();
    busAccentMat.dispose();
    busLedMat.dispose();
    for (const m of paintMats) m.dispose();
    group.clear();
  };

  return { group, agents, headlightMat, taillightMat, update, dispose };
}
