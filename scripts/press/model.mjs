import * as T from "three"
import { WebGLPathTracer, GradientEquirectTexture } from "three-gpu-pathtracer"
// Units: the page is 7.4 wide. x right, y up, z to the viewer. Lid's top is y=0.
window.make = async ({ W, H, samples, light }) => {
  const r = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  })
  r.setPixelRatio(1)
  r.setSize(W, H)
  r.toneMapping = T.ACESFilmicToneMapping
  r.toneMappingExposure = 1
  document.body.append(r.domElement)
  const s = new T.Scene()
  const round = (w, d, rad) => {
    const p = new T.Shape(),
      x = w / 2,
      y = d / 2
    p.moveTo(-x + rad, -y)
      .lineTo(x - rad, -y)
      .absarc(x - rad, -y + rad, rad, -Math.PI / 2, 0)
      .lineTo(x, y - rad)
      .absarc(x - rad, y - rad, rad, 0, Math.PI / 2)
      .lineTo(-x + rad, y)
      .absarc(-x + rad, y - rad, rad, Math.PI / 2, Math.PI)
      .lineTo(-x, -y + rad)
      .absarc(-x + rad, -y + rad, rad, Math.PI, Math.PI * 1.5)
    return p
  }
  const body = new T.MeshPhysicalMaterial({
    color: 0x8c8c90,
    metalness: 1,
    roughness: 0.47,
  })
  const steel = new T.MeshPhysicalMaterial({
    color: 0xd0d0d2,
    metalness: 1,
    roughness: 0.12,
  })
  const block = (w, d, rad, top, h, bev, hole) => {
    const sh = round(w - 2 * bev, d - 2 * bev, rad - bev)
    if (hole) {
      const [hw, hd, hz] = hole,
        q = new T.Path(),
        x = hw / 2 + bev,
        y = hd / 2 + bev
      q.moveTo(-x, hz - y)
        .lineTo(-x, hz + y)
        .lineTo(x, hz + y)
        .lineTo(x, hz - y)
        .lineTo(-x, hz - y)
      sh.holes.push(q)
    }
    const g = new T.ExtrudeGeometry(sh, {
      depth: h - 2 * bev,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 10,
      curveSegments: 64,
    })
    g.rotateX(Math.PI / 2)
    const m = new T.Mesh(g, body)
    m.position.y = top - bev
    s.add(m)
    return m
  }
  const w = 12.4,
    d = 5.6,
    slotZ = 0.7
  block(w, d, 1.5, 0, 0.95, 0.16, [8.1, 0.95, slotZ])
  block(w, d, 1.5, -1.0, 7, 0.03)
  const roller = (z, y, rad, len) => {
    const g = new T.CapsuleGeometry(rad, len - 2 * rad, 32, 96)
    g.rotateZ(Math.PI / 2)
    const m = new T.Mesh(g, steel)
    m.position.set(0, y, z)
    s.add(m)
  }
  roller(slotZ - 0.25, 0.11, 0.23, 8.9)
  roller(slotZ + 0.25, 0.11, 0.23, 8.9)
  const core = new T.Mesh(
    new T.BoxGeometry(w - 1.4, 0.5, d - 1.4),
    new T.MeshStandardMaterial({ color: 0x020202, roughness: 1 })
  )
  core.position.y = -0.98
  s.add(core)
  const ring = block(w - 0.5, d - 0.5, 1.25, -0.8, 0.4, 0.02)
  ring.material = core.material
  // The page itself, so the metal picks up its light.
  const page = new T.Mesh(
    new T.BoxGeometry(7.3, 12, 0.012),
    new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
  )
  page.position.set(0, 5.4, slotZ)
  s.add(page)
  const lamp = (x, y, z, lw, lh, power, tint = 0xffffff, at = [0, 0, 0]) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(lw, lh),
      new T.MeshStandardMaterial({
        color: 0,
        emissive: tint,
        emissiveIntensity: power,
        side: T.DoubleSide,
      })
    )
    m.position.set(x, y, z)
    m.lookAt(...at)
    s.add(m)
  }
  if (light) {
    body.color.set(0xe4e4e7)
    body.roughness = 0.45
    steel.color.set(0x3a3a3e)
    steel.roughness = 0.16
    const env = new GradientEquirectTexture()
    env.topColor.set(0xffffff)
    env.bottomColor.set(0x9a9aa0)
    env.exponent = 1.2
    env.update()
    s.environment = env
    s.environmentIntensity = 0.55
    lamp(-5, 13, 9, 11, 4, 3, 0xffffff, [0, 2, 0])
    lamp(-12, 1.5, 9, 2.4, 10, 3, 0xffffff, [-5, -2, 2])
    lamp(-12, -3, 20, 7, 10, 1.9)
    // Dark cards out of shot: they draw the edges that a white room washes out.
    lamp(11, 0.5, 9, 2.2, 12, 0, 0xffffff, [5, -2, 2])
    lamp(13, -4, 18, 10, 12, 0.1)
    lamp(-4, 5.5, -22, 26, 5, 1.5)
  } else {
    lamp(-5, 13, 9, 9, 3, 7, 0xffffff, [0, 2, 0])
    lamp(-12, 1.5, 9, 1.6, 9, 16, 0xffffff, [-5, -2, 2])
    lamp(13, 0.5, 8, 1.1, 9, 11, 0xffffff, [5, -2, 2])
    lamp(-3, 5.5, -22, 20, 4, 3.2)
    lamp(-13, -3, 20, 5, 9, 6.5)
    lamp(15, -4, 20, 3, 8, 3)
  }
  const cam = new T.PerspectiveCamera(24, W / H, 0.1, 200)
  const D = 34,
    half = D * Math.tan(T.MathUtils.degToRad(12))
  cam.position.set(0, 6.4, D + slotZ)
  cam.lookAt(0, 6.4, 0)
  // A shifted lens: looks straight ahead, so the page stays a true rectangle.
  const vw = 14,
    vh = (vw * H) / W,
    top = 1.0,
    px = H / vh,
    full = 2 * half * px
  cam.aspect = 1
  cam.setViewOffset(
    full,
    full,
    full / 2 - W / 2,
    full / 2 + (6.4 - top) * px,
    W,
    H
  )
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  const pt = new WebGLPathTracer(r)
  pt.bounces = 6
  pt.filterGlossyFactor = 0.5
  pt.tiles.set(2, 2)
  pt.renderToCanvas = true
  pt.rasterizeScene = false
  s.background = null
  pt.setScene(s, cam)
  while (pt.samples < samples) {
    pt.renderSample()
    await new Promise((f) => setTimeout(f))
  }
  return { data: r.domElement.toDataURL("image/png"), topUnits: top, px }
}
