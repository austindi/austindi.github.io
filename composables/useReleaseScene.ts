// Lets a closed 3D view be freed from memory.
//
// The pointer-events library that Tres uses keeps every scene it has seen in a map that is never
// emptied (its "void object" map, keyed by the scene). Each scene points at its Tres context through
// scene.__tres, and the context holds the renderer, the canvas and its WebGL context. So without
// this, every 3D view that is opened and closed stays in memory: about 150 KB each time.
//
// The scene itself cannot be taken out of that map from here, but it is tiny. This cuts its link to
// the context once the canvas has left the page, so everything else can be collected.
//
// Call it in the setup of a component that is rendered inside a <TresCanvas>.
import { useTres } from "@tresjs/core";

export function useReleaseScene() {
  const { scene, renderer } = useTres();
  onBeforeUnmount(() => {
    const closing = scene.value as any;
    const canvas = (renderer as any)?.instance?.domElement as HTMLCanvasElement | undefined;
    // Wait until Tres has finished taking the canvas down. If the canvas is still on the page, only
    // this component was replaced (as hot reloading does), and the scene is still in use.
    window.setTimeout(() => {
      if (canvas?.isConnected) return;
      closing?.clear?.();
      if (closing) closing.__tres = undefined;
    }, 0);
  });
}
