import {
  CanvasTexture, Mesh, OrthographicCamera, PlaneGeometry,
  Scene, ShaderMaterial, Texture, WebGLRenderer,
} from "three";

async function source(name: string) {
  const image = new Image();
  image.src = "/art/" + name;
  await image.decode();
  return image;
}

// Red carries the lettering. Alpha also includes the chosen o's counter.
// Sampling both on the same quad keeps the cut and the zoom perfectly registered.
async function cut(prefix: string) {
  const [top, bottom, hole] = await Promise.all(
    ["robo", "house", "counter"].map(name => source(prefix + name + ".svg"))
  );
  const sheet = document.createElement("canvas");
  sheet.width = 3072;
  sheet.height = 1728;
  const ctx = sheet.getContext("2d")!;
  ctx.scale(sheet.width, sheet.height);
  const first = prefix ? [-.015, -.015, 1.03, .51] as const : [-23/1600, -20/900, 1646/1600, 468/900] as const;
  const last = prefix ? [-.015, .505, 1.03, .51] as const : [-26/1600, 461/900, 1652/1600, 465/900] as const;
  ctx.drawImage(top, ...first);
  ctx.drawImage(bottom, ...last);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 1, 1);
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(hole, ...first);
  return new CanvasTexture(sheet);
}

// These drawings include the black counter on the same plate as the white ink.
async function plate(name: string, width: number, height: number) {
  const drawing = await source(name + ".svg");
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  sheet.getContext("2d")!.drawImage(drawing, 0, 0, sheet.width, sheet.height);
  return new CanvasTexture(sheet);
}

// The color plates are authored in sRGB. Mix them in print space and pass
// directly to the display, like the CSS stills. No scene lighting or tone map.
const fragmentShader = `
  varying vec2 at;
  uniform sampler2D archivo, knewave, speedway, chromeInk, daybreak;
  uniform float drive, through, exitZoom, travel, aspect, fit, posterHeight;
  uniform bool phone;
  const vec3 black = vec3(17.,16.,14.) / 255.;
  const vec3 orange = vec3(255.,75.,12.) / 255.;

  // As the mask grows past a phone's crop, expand the sampling area to
  // fill the viewport too. Never pull edge pixels beyond the photograph.
  vec2 cover(vec2 p, float height) {
    float r = aspect / height / (16. / 9.);
    vec2 box = vec2(p.x, .5 + (p.y-.5) / height);
    return .5 + (box-.5) * min(vec2(r, 1./r), vec2(1.));
  }
  vec2 into(vec2 p, vec2 eye, float progress, float mag) {
    vec2 pivot = vec2(eye.x, .5 + (eye.y - .5)*fit);
    vec2 position = mix(pivot, vec2(.5), smoothstep(0., .87, progress));
    vec2 coord = (p - position) / exp2(progress * mag) + pivot;
    coord.y = (coord.y - .5) / fit + .5;
    return coord;
  }
  vec2 maskAt(sampler2D sheet, vec2 p) {
    if (p.y < 0. || p.y > 1.) return vec2(0.);
    vec4 rgba = texture2D(sheet, p);
    // Unpremultiplied pixels along the outside edge still carry white RGB.
    return vec2(rgba.r * rgba.a, (1.-rgba.r) * rgba.a);
  }
  // A strip of chequered flag, printed in the tilted block letters. The
  // cloth moves independently of the type, even during the hold between dives.
  vec3 raceInk(vec2 p) {
    vec3 paper = vec3(1., .933, .735);
    vec3 ink = vec3(.072, .064, .104);
    float run = (travel - 2.1);
    float x = p.x + run * .32;
    float y = p.y + .43 * (p.x-.5) - .5 + .115*sin(7.*x - 1.);
    vec2 tile = vec2(x,y) * (phone ? vec2(8.,16.) : vec2(13.,8.));
    tile.x += .9*sin(8.*y + 3.*x);
    vec2 grid = sin(3.14159 * tile);
    float check = grid.x * grid.y;
    float aa = max(fwidth(check) * .55, .0001);
    vec3 flag = mix(paper, ink, smoothstep(-aa, aa, check));
    float edge = abs(y);
    float width = max(fwidth(y), .0001);
    float stripe = smoothstep(.25-width, .25+width, edge);
    vec3 color = mix(flag, paper, stripe);
    color = mix(color, ink, smoothstep(.266-width, .266+width, edge));
    color = mix(color, vec3(1.,.69,.04), smoothstep(.29-width, .29+width, edge));
    color = mix(color, paper, smoothstep(.333-width, .333+width, edge));
    return color;
  }
  void main() {
    vec2 p = vec2(at.x, 1.-at.y);
    // The 800 x 1600 phone plates stack RO / BO / HO / USE. Dive through
    // the O in BO, then RO, then HO, using the center of each drawn counter.
    vec2 sheet = vec2(800.,1600.);
    vec2 bo = phone ? vec2(598.,657.) / sheet : vec2(.867,.3032);
    vec2 ro = phone ? vec2(605.,295.) / sheet : vec2(.3827,.3643);
    vec2 ho = phone ? vec2(607.,988.) / sheet : vec2(475.,682.) / vec2(1600.,900.);
    vec2 b = into(p, ro, through, 5.35);
    vec2 brush = maskAt(knewave, b);
    float dawnHeight = mix(1., fit, smoothstep(.79,1.,drive)) +
      (1.-fit)*smoothstep(0.,.17,through);
    vec2 inkB = .5 + (cover(p, dawnHeight)-.5)*.91 + vec2(.032,-.021)*(travel-1.32);
    vec3 dawn = texture2D(daybreak, inkB).rgb;
    // A silhouette enters the opening. One hard cut reverses the ink.
    float negative = step(.79, drive);
    vec3 layer = mix(black, dawn, mix(1.-brush.x, brush.x, negative));
    float alpha = 1.;
    if (through > 0.) {
      // On phones the portrait sits above the biography. Aim at the face.
      vec2 finalFrame = p;
      if (phone) finalFrame.y += .27 * smoothstep(0., .52, exitZoom);
      vec2 c = into(finalFrame, ho, exitZoom, 4.8);
      vec2 block = maskAt(speedway, c);
      vec3 red = vec3(1., .223, .077);
      float shadow = maskAt(speedway, c - (phone ? vec2(.012,.006) : vec2(.008,.015))).x;
      vec3 stock = mix(red, black, shadow);
      vec3 printInk = raceInk(vec2(p.x, (p.y-.5)/fit+.5));
      vec3 third = mix(stock, printInk, block.x);
      // Scuff the ink with the same halftone grain as the chrome print.
      float wear = texture2D(chromeInk, cover(p, 1.)).r;
      third *= .91 + .12 * wear;
      vec3 windowInk = mix(red, third, smoothstep(.13,.3,through));
      layer = mix(layer, windowInk, brush.y * smoothstep(.01,.12,through));
      float reveal = phone ? smoothstep(.24,.42,exitZoom) : smoothstep(.015,.17,exitZoom);
      alpha = 1. - block.y * reveal;
    }
    if (drive < 1.) {
      // Fit the first print above the toolbar, then use the full canvas.
      // Scrolling never resizes the drawing buffer or moves the About anchor.
      float height = mix(posterHeight, 1., smoothstep(0., .15, travel));
      vec2 a = into(vec2(p.x, p.y / height), bo, drive, 4.08);
      vec2 metal = maskAt(archivo, a);
      float archHeight = mix(fit, 1., smoothstep(0., .22, drive));
      vec2 inkA = cover(p, archHeight) * (1. - .14*drive) + vec2(.12,.04)*drive;
      vec3 chrome = mix(texture2D(chromeInk, inkA).rgb, vec3(.769,.937,.957), .39);
      vec3 base = mix(black, chrome, metal.x);
      vec3 hole = mix(black, orange, smoothstep(.05,.17,drive));
      hole = mix(hole, layer, smoothstep(.25,.34,drive));
      layer = mix(base, hole, metal.y);
      alpha = 1.;
    }
    gl_FragColor = vec4(layer, alpha);
  }`;

export async function createPress(canvas: HTMLCanvasElement, phone: boolean) {
  const context = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false });
  if (!context) return null;
  const masks = phone
    ? ["archivo", "knewave", "speedway"].map(name => plate("phone-" + name, 1024, 2048))
    : [cut(""), cut("knewave-"), plate("speedway", 2048, 1152)];
  const [[archivo, knewave, speedway], archImage, dawnImage] = await Promise.all([
    Promise.all(masks), source("arch.webp"), source("dawn.webp"),
  ]);
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, premultipliedAlpha: false });
  const chromeInk = new Texture(archImage);
  const daybreak = new Texture(dawnImage);
  const plates = [archivo, knewave, speedway, chromeInk, daybreak];
  for (const texture of plates) {
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.flipY = false;
    texture.needsUpdate = true;
  }
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const scene = new Scene();
  const uniforms = {
    archivo: { value: archivo }, knewave: { value: knewave }, speedway: { value: speedway },
    chromeInk: { value: chromeInk }, daybreak: { value: daybreak },
    drive: { value: 0 }, through: { value: 0 }, exitZoom: { value: 0 }, travel: { value: 0 },
    aspect: { value: 1 }, fit: { value: 1 }, phone: { value: phone }, posterHeight: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms, fragmentShader, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 at;
      void main() {
        at = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
  });
  const geometry = new PlaneGeometry(2, 2);
  scene.add(new Mesh(geometry, material));
  return {
    resize(width: number, height: number, posterHeight: number) {
      const density = Math.min(2, window.devicePixelRatio, Math.sqrt(4500000 / (width * height)));
      renderer.setSize(Math.round(width * density), Math.round(height * density), false);
      uniforms.aspect.value = width / height;
      uniforms.posterHeight.value = posterHeight / height;
      uniforms.fit.value = !phone && width / height <= .8 ? .72 : 1;
    },
    paint(travel: number, drive: number, through: number, exitZoom: number) {
      uniforms.travel.value = travel;
      uniforms.drive.value = drive;
      uniforms.through.value = through;
      uniforms.exitZoom.value = exitZoom;
      renderer.render(scene, camera);
    },
    dispose() {
      [...plates, material, geometry, renderer].forEach(resource => resource.dispose());
    },
  };
}
