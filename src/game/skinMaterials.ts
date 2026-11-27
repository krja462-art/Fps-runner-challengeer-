import * as THREE from 'three';
import type { BoardSkinConfig, HandsSkinConfig, LegsSkinConfig } from './shopCatalog';

export interface HandsSkinBindings {
  sleeveMats: THREE.MeshStandardMaterial[];
  cuffMats: THREE.MeshStandardMaterial[];
  trimMats: THREE.MeshStandardMaterial[];
  ledMats: THREE.MeshStandardMaterial[];
}

export interface LegsSkinBindings {
  pantsMats: THREE.MeshStandardMaterial[];
  overlayMats: THREE.MeshStandardMaterial[];
  bootMats: THREE.MeshStandardMaterial[];
  soleMats: THREE.MeshStandardMaterial[];
  ledMats: THREE.MeshStandardMaterial[];
}

export interface BoardSkinBindings {
  deckMat: THREE.MeshStandardMaterial;
  gripMat: THREE.MeshStandardMaterial;
  railMat: THREE.MeshStandardMaterial;
  footpadMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshStandardMaterial;
  plasmaMat: THREE.MeshBasicMaterial;
}

export function applyHandsSkinToGroup(group: THREE.Group | null | undefined, skin: HandsSkinConfig): void {
  if (!group) return;
  const bindings = group.userData.handsSkinBindings as HandsSkinBindings | undefined;
  if (!bindings) return;

  for (const mat of bindings.sleeveMats) {
    mat.color.setHex(skin.sleeveHex);
    mat.roughness = skin.roughness;
    mat.metalness = skin.metalness;
  }
  for (const mat of bindings.cuffMats) {
    mat.color.setHex(skin.cuffHex);
  }
  for (const mat of bindings.trimMats) {
    mat.color.setHex(skin.trimHex);
  }
  for (const mat of bindings.ledMats) {
    mat.color.setHex(skin.ledHex);
    mat.emissive.setHex(skin.ledHex);
  }
}

export function applyLegsSkinToGroup(group: THREE.Group | null | undefined, skin: LegsSkinConfig): void {
  if (!group) return;
  const bindings = group.userData.legsSkinBindings as LegsSkinBindings | undefined;
  if (!bindings) return;

  for (const mat of bindings.pantsMats) {
    mat.color.setHex(skin.pantsHex);
  }
  for (const mat of bindings.overlayMats) {
    mat.color.setHex(skin.overlayHex);
  }
  for (const mat of bindings.bootMats) {
    mat.color.setHex(skin.bootHex);
  }
  for (const mat of bindings.soleMats) {
    mat.color.setHex(skin.soleHex);
  }
  for (const mat of bindings.ledMats) {
    mat.color.setHex(skin.ledHex);
    mat.emissive.setHex(skin.ledHex);
  }
}

export function applyBoardSkinToGroup(group: THREE.Group | null | undefined, skin: BoardSkinConfig): void {
  if (!group) return;
  const bindings = group.userData.boardSkinBindings as BoardSkinBindings | undefined;
  if (!bindings) return;

  bindings.deckMat.color.setHex(skin.deckHex);
  bindings.gripMat.color.setHex(skin.gripHex);
  bindings.railMat.color.setHex(skin.railHex);
  bindings.footpadMat.color.setHex(skin.footpadHex);
  bindings.glowMat.color.setHex(skin.primaryHex);
  bindings.glowMat.emissive.setHex(skin.primaryHex);
  bindings.plasmaMat.color.setHex(skin.primaryHex);
}
