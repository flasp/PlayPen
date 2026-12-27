// The parts of three.js that wash.js uses, as one plain script. Run:
//   npm i --no-save three@0.188.0 esbuild && npx esbuild tools/three.mjs --bundle --minify --format=iife --global-name=THREE --legal-comments=inline --outfile=app/src/main/assets/three.js
export { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Points, BufferGeometry, BufferAttribute, BoxGeometry, SphereGeometry, CylinderGeometry, LatheGeometry, TorusGeometry, TubeGeometry,
  CatmullRomCurve3, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, DirectionalLight, PMREMGenerator, PCFShadowMap, NeutralToneMapping, Vector2, Vector3, Matrix4, Euler, Quaternion, Color, DoubleSide } from 'three';
export { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
