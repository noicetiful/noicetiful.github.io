import "@fontsource-variable/dm-sans/opsz.css";
import "./styles/tokens.css";
import "./styles/ds.css";
import "./styles/app.css";

/*
  Entry point. The 3D desk needs WebGL; without it (hardened browsers, blocked GPUs)
  the same overlays are shown as a plain scrolling page instead of a frozen loader.
  ?view=list opens that page on purpose ("View all work").
*/
function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Start the desk's biggest files now, alongside the desk script, instead of after it has loaded.
 * Only files every visit needs: the model and the light-off pictures (scene/Desk.ts). three.js loads
 * them with crossOrigin "anonymous", so the preloads say the same or the browser would fetch them twice.
 */
function preloadDesk() {
  const files: [string, string][] = [["desk.glb", "fetch"], ["room-off.webp", "image"], ["things-off.webp", "image"]];
  for (const [file, as] of files) {
    const link = Object.assign(document.createElement("link"), { rel: "preload", href: `${import.meta.env.BASE_URL}desk/${file}`, as });
    link.crossOrigin = "anonymous";
    document.head.append(link);
  }
}

async function start() {
  if (new URLSearchParams(location.search).get("view") === "list") {
    const { runFlat } = await import("./flat");
    return runFlat();
  }
  if (hasWebGL()) {
    preloadDesk();
    try {
      await import("./desk");
      return;
    } catch (err) {
      // The context test passed but three.js still could not start a renderer.
      const { runFlat } = await import("./flat");
      return runFlat(err);
    }
  }
  const { runFlat } = await import("./flat");
  runFlat("WebGL is not available");
}
void start();
