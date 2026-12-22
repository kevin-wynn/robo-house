// Stop-motion exposure sheet. One snap when the print comes into view,
// hold the punchline, rewind only once the whole print has left the screen.
const poses = [
  // frame, rod angle, float x/y, swing of the fish
  [0,    0, 1123, 745,   0],
  [3,    1, 1125, 760,   0],
  [5,    0, 1123, 742,   0],
  [8,    3, 1132, 793,   0],
  [9,    2, 1125, 763,   0],
  [11,  -8, 1105, 420, -12],
  [13, -17, 1032, 208, -23],
  [15, -13,  967, 252, -29],
  [18, -10,  982, 289,   6],
  [21, -12, 1052, 259,  17],
  [24, -12, 1057, 268,  -9],
  [28, -11, 1012, 273, -15],
  [32, -12, 1024, 268,   3],
  [37, -12, 1034, 268,  -7],
  [42, -12, 1028, 268,  -5],
];
const radians = Math.PI / 180;
function pose(frame: number) {
  const end = poses.findIndex(p => p[0] >= frame);
  if (end < 0) return poses[poses.length - 1];
  if (!end) return poses[0];
  const a = poses[end-1], b = poses[end];
  const t = (frame - a[0]) / (b[0] - a[0]);
  return a.map((value, i) => value + (b[i] - value) * t);
}

export function cast(scene: SVGSVGElement) {
  const part = (name: string) => scene.querySelector<SVGElement>("#" + name)!;
  const rod = part("lift"), float = part("float"), line = part("leader");
  const bones = part("bones"), splash = part("splash"), ring = part("ring"), drip = part("drip");
  const spray = [...scene.querySelectorAll<SVGPathElement>("[data-angle]")];
  const still = matchMedia("(prefers-reduced-motion: reduce), print");

  function expose(frame: number) {
    const [, tilt, x, y, swing] = pose(frame);
    // The rod pivots in his hand. Keep the line tied to its tip through every pose.
    const cos = Math.cos(tilt * radians), sin = Math.sin(tilt * radians);
    const tipX = 702 + 338*cos + 220*sin, tipY = 442 + 338*sin - 220*cos;
    rod.setAttribute("transform", `rotate(${tilt} 702 442)`);
    line.setAttribute("x1", String(tipX));
    line.setAttribute("y1", String(tipY));
    line.setAttribute("x2", String(x));
    line.setAttribute("y2", String(y));
    const angle = Math.atan2(tipX - x, y - tipY) / radians;
    float.setAttribute("transform", `translate(${x} ${y}) rotate(${angle})`);
    bones.setAttribute("transform", `rotate(${swing - angle} 0 68)`);

    const t = Math.max(0, Math.min(1, (frame - 9) / 10));
    const scale = Math.max(0, 1 - Math.abs(frame - 11) / 3);
    splash.setAttribute("transform", `translate(1106 761) scale(${scale})`);
    spray.forEach((drop,i) => {
      const angle = Number(drop.dataset.angle);
      const distance = t * (435 - 29 * (i % 3));
      const dx = distance * Math.sin(angle*radians) * .48;
      const dy = distance * (t - 1) * (1.85 - Math.abs(angle)/110);
      drop.setAttribute("transform", `translate(${1100+dx} ${760+dy}) rotate(${angle + t * 88}) scale(${Math.sin(t*Math.PI) * .85})`);
    });
    const ripple = Math.max(0, (frame-9)/18);
    ring.setAttribute("rx", String(54 + 137*ripple));
    ring.setAttribute("ry", String(14 + 36*ripple));
    ring.style.opacity = String(ripple > 0 ? Math.max(0,1-ripple) : 0);
    // One last drop from the left fork of the tail.
    const fall = (frame - 37) / 6;
    drip.setAttribute("transform", `translate(1035 ${690 + 81*fall*fall}) scale(.61)`);
    drip.style.opacity = fall >= 0 && fall < 1 ? "1" : "0";

  }

  let timer = 0, started = false;
  function reset() {
    clearTimeout(timer);
    started = false;
    expose(0);
  }
  function start() {
    if (started) return;
    started = true;
    let frame = 0;
    function tick() {
      expose(frame++);
      if (frame <= 43) timer = window.setTimeout(tick, 1000/14);
    }
    if (still.matches) expose(43);
    else tick();
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) reset();
    else if (entry.intersectionRatio >= .5) start();
  }, {threshold:[0,.5]});
  function observe() {
    reset();
    observer.disconnect();
    observer.observe(scene.parentElement!.parentElement!);
  }
  observe();
  still.addEventListener("change", observe);
  return () => {
    still.removeEventListener("change", observe);
    observer.disconnect();
    reset();
  };
}
