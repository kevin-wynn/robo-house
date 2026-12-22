import { useEffect, useRef } from "react";

export default function ScrollPrint() {
  const film = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = film.current!;
    const cover = canvas.closest<HTMLElement>(".cover")!;
    const poster = cover.querySelector<HTMLElement>(".type-box")!;
    const opening = cover.parentElement!;
    const stamp = cover.querySelector<HTMLAnchorElement>(".stamp")!;
    const about = document.getElementById("about")!;
    const icon = document.querySelector<HTMLLinkElement>("link[data-eye]")!;
    const original = icon.href;
    const still = matchMedia("(prefers-reduced-motion: reduce), print");
    const phone = matchMedia("(max-width: 700px) and (orientation: portrait)");
    let release: (() => void) | undefined;
    let version = 0;
    function stop() {
      ++version;
      release?.();
      release = undefined;
      opening.classList.add("static");
    }
    async function start() {
      stop();
      if (still.matches) return;
      opening.classList.remove("static");
      const id = version;
      try {
        const { createPress } = await import("../lib/letterpress");
        if (id !== version) return;
        const press = await createPress(canvas, phone.matches);
        if (!press) {
          if (id === version) opening.classList.add("static");
          return;
        }
        if (id !== version) return press.dispose();
        let frame = 0;
        let travel = 1;
        let gaze = 0;
        function look(next: number) {
          if (next === gaze) return;
          gaze = next;
          icon.type = gaze ? "image/png" : "image/svg+xml";
          icon.href = gaze === 1 ? "/art/eye-left.png" : gaze === 2 ? "/art/eye-down.png" : original;
        }
        const smooth = (t:number) => {
          t = Math.max(0, Math.min(1, t));
          return t*t*(3-2*t);
        };
        function paint() {
          frame = 0;
          const t = Math.max(0, window.scrollY / travel);
          if (canvas.hidden && t >= 1) return;
          look(t < .22 ? 0 : t < .57 ? 1 : 2);
          // Pull the portrait up behind the opening before the O becomes
          // transparent. Keep the #about anchor at the end of the scroll.
          const lift = Math.min(0, Math.max(t - 1, -.25) * travel);
          about.style.setProperty("--lift", lift + "px");
          stamp.style.opacity = String(1 - smooth(t * 12));
          stamp.style.pointerEvents = t > .08 ? "none" : "auto";
          canvas.hidden = t >= 1;
          // Leave a beat to read each new print before its own O takes over.
          if (!canvas.hidden) press!.paint(
            t*3.45, smooth(t/.3), smooth((t-.395)/.26), smooth((t-.755)/.245)
          );
        }
        const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
        function resize() {
          travel = opening.offsetHeight - cover.offsetHeight;
          press!.resize(cover.offsetWidth, cover.offsetHeight, poster.offsetHeight);
          paint();
        }
        opening.classList.add("playing");
        const observer = new ResizeObserver(resize);
        observer.observe(cover);
        release = () => {
          cancelAnimationFrame(frame);
          window.removeEventListener("scroll",schedule);
          observer.disconnect();
          opening.classList.remove("playing");
          about.style.removeProperty("--lift");
          look(0);
          stamp.removeAttribute("style");
          canvas.hidden = false;
          press.dispose();
        };
        resize();
        window.addEventListener("scroll",schedule,{passive:true});
      } catch(error) {
        if (id !== version) return;
        stop();
        console.warn("Using the static cover.",error);
      }
    }
    const events = new AbortController();
    const options = {signal:events.signal};
    still.addEventListener("change",start,options);
    phone.addEventListener("change",start,options);
    canvas.addEventListener("webglcontextlost",e=>{ e.preventDefault(); stop(); },options);
    canvas.addEventListener("webglcontextrestored",start,options);
    start();
    return () => { events.abort(); stop(); };
  }, []);
  return <canvas ref={film} className="ink-film" aria-hidden="true" />;
}
