// Geometry helpers for building products out of primitives.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { RoundedBoxGeometry, mergeGeometries };

/** A rounded rectangle centred on the origin. */
export function roundedRect(w, h, r, shape = new THREE.Shape()) {
  const x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** Same outline built from arcs, smoother at large radii. */
export function roundedRectArc(w, h, r, path = new THREE.Shape()) {
  const x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + w, y + h - r);
  path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + h);
  path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r);
  path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

/**
 * Extrudes a 2D shape upward (along +Y) with soft bevelled edges.
 * The result spans y = 0 .. depth (bevel included).
 */
export function extrudeUp(shape, depth, bevel = 0.1, { segments = 5, curveSegments = 24 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0001, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segments,
    curveSegments,
  });
  g.rotateX(-Math.PI / 2); // extrusion axis z -> y
  g.translate(0, bevel, 0);
  g.computeVertexNormals();
  return g;
}

/** A lathe from [radius, y] pairs, rounded corners interpolated by the caller. */
export function lathe(points, segments = 128) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  // LatheGeometry spaces v by point index; respace it by arc length so textures don't stretch
  const len = [0];
  for (let i = 1; i < points.length; i++) len.push(len[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = len[len.length - 1] || 1;
  const uv = g.attributes.uv;
  const rows = points.length;
  for (let i = 0; i < uv.count; i++) uv.setY(i, len[i % rows] / total);
  g.userData.profileLength = total;
  g.computeVertexNormals();
  return g;
}

/** Points along a quarter circle, for rounding lathe profiles. */
export function arcPoints(cx, cy, r, a0, a1, steps = 8) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

export function mesh(geometry, material, { cast = true } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = cast;
  return m;
}

/** Bake an object's transform into a cloned geometry, for merging. */
export function baked(geometry, { position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const g = geometry.clone();
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
    new THREE.Vector3(...scale),
  );
  g.applyMatrix4(m);
  return g;
}

/** Drop the uv2 / extra attributes so geometries of different origins can be merged. */
export function normalizeForMerge(g) {
  const keep = new Set(['position', 'normal', 'uv']);
  for (const name of Object.keys(g.attributes)) if (!keep.has(name)) g.deleteAttribute(name);
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  return g.index ? g.toNonIndexed() : g;
}

export function merge(geometries) {
  return mergeGeometries(geometries.map(normalizeForMerge), false);
}

/** Extrudes a shape drawn in the (z, y) plane along +X. The result spans x = 0 .. depth. */
export function extrudeX(shape, depth, bevel = 0.1, { segments = 5, curveSegments = 32 } = {}) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0001, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segments,
    curveSegments,
  });
  g.rotateY(-Math.PI / 2); // extrusion axis z -> x, shape x -> +z
  g.computeBoundingBox();
  g.translate(-g.boundingBox.min.x, 0, 0);
  g.computeVertexNormals();
  return g;
}

/** Sweeps a 2D profile (x = across the normal, y = along the binormal) along a 3D curve. */
export function sweep(profile, curve, steps = 200) {
  const g = new THREE.ExtrudeGeometry(profile, { steps, bevelEnabled: false, extrudePath: curve, curveSegments: 16 });
  g.computeVertexNormals();
  return g;
}
