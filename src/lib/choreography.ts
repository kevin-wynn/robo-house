// Section progress follows native scroll. Artwork plays a short sequence on entry.
const clamp = (x:number, min=0, max=1) => Math.max(min,Math.min(max,x));

export function play() {
  const page = document.querySelector<HTMLElement>("#portfolio")!;
  const portrait = page.querySelector<HTMLElement>(".portrait")!;
  const about = page.querySelector<HTMLElement>("#about")!;
  const hobbies = page.querySelector<HTMLElement>("#hobbies")!;
  const stage = hobbies.querySelector<HTMLElement>(".hobby-stage")!;
  const scenes = [...stage.querySelectorAll<HTMLElement>("[data-hobby]")];
  const experience = page.querySelector<HTMLElement>("#experience")!;
  const career = page.querySelector<HTMLElement>(".career")!;
  const roles = career.querySelector<HTMLElement>(".roles")!;
  const jobs = [...roles.querySelectorAll<HTMLElement>("[data-job]")];
  const count = career.querySelector<HTMLElement>(".count b")!;
  const ticks = [...career.querySelectorAll<HTMLElement>(".timeline i")];
  const rows = [...page.querySelectorAll<HTMLElement>("[data-entry]")];
  const covers = [...page.querySelectorAll<HTMLElement>("[data-cover]")];
  const catalog = page.querySelector<HTMLElement>(".catalog")!;
  const posters = [...page.querySelectorAll<HTMLElement>("[data-print]")];
  const reduced = matchMedia("(prefers-reduced-motion:reduce), print");
  const events = new AbortController();
  const options = {signal:events.signal};
  let frame = 0;
  let previous = -1;
  let active = -1;
  let hobby = -1;
  let pinned = false;

  // A short, one-shot cutout animation for each print. Re-arm offscreen,
  // so pausing or scrolling backwards a few pixels won't restart the show.
  const visits = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) entry.target.classList.remove("in-view");
      else if (entry.intersectionRatio >= .25) entry.target.classList.add("in-view");
    }
  }, {threshold:[0,.25]});
  for (const item of [...posters,...rows]) visits.observe(item);

  function paint() {
    frame = 0;
    if (reduced.matches) return;
    const vh = innerHeight;
    const head = portrait.getBoundingClientRect();
    const track = experience.getBoundingClientRect();
    const distance = track.height - career.offsetHeight;
    const focus = vh * .5;
    const section = hobbies.getBoundingClientRect();
    const range = section.height - stage.offsetHeight;
    if (range > 0 && section.top < vh && section.bottom > 0) {
      const next = Math.round(clamp(-section.top / range) * (scenes.length - 1));
      if (next !== hobby) {
        scenes.forEach((scene,i) => scene.classList.toggle("selected", i === next));
        hobby = next;
      }
    }
    const prints = posters.map(item => item.getBoundingClientRect());
    const album = catalog.getBoundingClientRect();
    let current = -1;
    let nearest = Infinity;
    if (album.top < vh*.85 && album.bottom > vh*.15) rows.forEach((row,i) => {
      const rect = row.getBoundingClientRect();
      const d = Math.abs(rect.top + rect.height/2 - focus);
      if (d < nearest) {current = i; nearest = d;}
    });

    if (head.top < vh && head.bottom > 0) {
      // The portrait is lifted behind the final O. Let the paper strips
      // settle as the actual About section reaches the top of the viewport.
      const drift = (Math.max(about.getBoundingClientRect().top,head.top) + head.height/2 - focus) / vh;
      portrait.style.setProperty("--drift", String(clamp(drift,-1,1)));
    }
    if (pinned && distance > 0) {
      const where = clamp(-track.top/distance) * (jobs.length-1);
      const index = Math.round(where);
      if (index !== previous) {
        // Switch the entire job at once so a paused scroll is always legible.
        jobs.forEach((entry,i) => {
          entry.classList.toggle("reading", index === i);
          ticks[i].className = i < index ? "past" : i === index ? "now" : "";
        });
        count.textContent = String(index + 1).padStart(2,"0");
        previous = index;
      }
    }
    if (current !== active) {
      covers.forEach((cover,i) => cover.classList.toggle("current", i===current));
      rows.forEach((row,i) => row.classList.toggle("current", i===current));
      active = current;
    }
    prints.forEach((rect,i) => {
      if (rect.bottom<0 || rect.top>vh) return;
      const t = clamp((vh-rect.top)/(vh+rect.height));
      posters[i].style.setProperty("--move", String(t-.5));
    });
  }

  function schedule() { if(!frame) frame = requestAnimationFrame(paint); }
  function measure() {
    page.classList.toggle("has-motion", !reduced.matches);
    // Try tighter spacing before giving long text the full page to scroll.
    page.classList.remove("long-copy");
    experience.classList.remove("compact");
    hobbies.classList.remove("flow");
    scenes.forEach(scene => scene.classList.remove("compact"));
    // The color blocks intentionally bleed off the page. Only the text
    // and progress marks need to fit inside the pinned viewport.
    function crowded(scene: HTMLElement) {
      const bounds = (selector:string) => scene.querySelector(selector)!.getBoundingClientRect();
      const copy = bounds(".copy"), steps = bounds(".steps");
      return copy.top < bounds(".intro").bottom || copy.bottom + 16 > steps.top ||
        steps.bottom > scene.getBoundingClientRect().bottom;
    }
    if (getComputedStyle(stage).position === "sticky") {
      const tall = scenes.filter(crowded);
      tall.forEach(scene => scene.classList.add("compact"));
      if (tall.some(crowded)) hobbies.classList.add("flow");
    }
    pinned = getComputedStyle(career).position === "sticky";
    const tooTall = () => jobs.some(job => job.offsetHeight > roles.clientHeight);
    if (pinned && tooTall()) {
      experience.classList.add("compact");
      if (tooTall()) {
        experience.classList.remove("compact");
        page.classList.add("long-copy");
        pinned = false;
      }
    }
    if (pinned) { previous = -1; }
    schedule();
  }
  measure();
  window.addEventListener("scroll",schedule,{...options,passive:true});
  window.addEventListener("resize",measure,options);
  window.addEventListener("pageshow",measure,options);
  window.addEventListener("load",measure,options);
  document.fonts.addEventListener("loadingdone",measure,options);
  reduced.addEventListener("change",measure,options);
  // Resolve the initial fragment after applying the responsive career layout.
  if(location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  return () => {
    visits.disconnect();
    events.abort();
    cancelAnimationFrame(frame);
    page.classList.remove("has-motion","long-copy");
  };
}
