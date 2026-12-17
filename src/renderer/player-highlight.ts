import { Ray } from "@babylonjs/core/Culling/ray";
import { Constants } from "@babylonjs/core/Engines/constants";
import { FresnelParameters } from "@babylonjs/core/Materials/fresnelParameters";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";

const wallMask = 1;

export function markWall(material: StandardMaterial) {
  // Only fragments that pass the normal depth test mark the stencil.
  material.stencil.enabled = true;
  material.stencil.funcRef = wallMask;
  material.stencil.opStencilDepthPass = Constants.REPLACE;
}

export function addPlayerHighlight(anchor: Mesh) {
  const scene = anchor.getScene();
  const engine = scene.getEngine();
  const pass = engine.createRenderPassId("occluded-player");
  scene.onDisposeObservable.add(() => engine.releaseRenderPassId(pass));

  const highlight = new StandardMaterial("player-highlight", scene);
  highlight.disableLighting = true;
  highlight.emissiveColor = Color3.White();
  highlight.emissiveFresnelParameters = new FresnelParameters({
    leftColor: new Color3(.42, 1, .95), rightColor: new Color3(.025, .54, .63), power: 1.5,
  });
  highlight.disableDepthWrite = true;
  highlight.depthFunction = Constants.GREATER;
  highlight.stencil.enabled = true;
  highlight.stencil.func = Constants.EQUAL;
  highlight.stencil.funcRef = wallMask;
  highlight.stencil.opStencilDepthPass = Constants.KEEP;

  let parts: Mesh[] = [];
  function bindModel() {
    parts = [anchor, ...anchor.getChildMeshes(false, node => node instanceof Mesh && node.name !== "aim")]
      .filter((part): part is Mesh => part instanceof Mesh && part.getTotalVertices() > 0);
    for (const part of parts) {
      // Visible armor clears the mask so overlapping limbs cannot highlight one another.
      if (part.material) {
        part.material.stencil.enabled = true;
        part.material.stencil.funcRef = 0;
        part.material.stencil.opStencilDepthPass = Constants.REPLACE;
      }
      part.setMaterialForRenderPass(pass, highlight);
    }
  }
  bindModel();

  // Orthographic sight lines are parallel. Skip the extra draw pass in open space.
  const towardCamera = Vector3.Backward();
  const sight = new Ray(anchor.position, Vector3.Zero());
  scene.onAfterDrawPhaseObservable.add(() => {
    const camera = scene.activeCamera;
    if (!camera) return;
    camera.getDirectionToRef(towardCamera, sight.direction);
    const active = scene.getActiveMeshes();
    for (let i = 0; i < active.length; i++) {
      const mesh = active.data[i];
      const stencil = mesh.material?.stencil;
      if (!stencil?.enabled || stencil.funcRef !== wallMask) continue;
      const box = mesh.getBoundingInfo().boundingBox;
      if (!sight.intersectsBoxMinMax(box.minimumWorld, box.maximumWorld, 1.35)) continue;
      for (const part of parts) {
        if (part.isVisible && part.isEnabled() && part.visibility > 0) part.renderWithRenderPassId(pass);
      }
      break;
    }
  });
  return bindModel;
}
