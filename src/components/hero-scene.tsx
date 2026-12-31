"use client";

import { useEffect, useRef } from "react";

const VERTEX = `attribute vec2 at; varying vec2 uv; void main(){ uv = at * .5 + .5; gl_Position = vec4(at, 0., 1.); }`;

// The scene was rendered in 3D as two layers: moonlight, and the light of the red sheet.
// Keeping them apart lets the red light pulse on the papers around it. The rest moves the
// picture itself: water ripples, sheets flutter, and near things shift more than far ones.
const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform sampler2D moonMap, redMap, maskMap;
uniform vec2 size, pointer;
uniform float time;

const float HORIZON = .483;
const float STACK = .75;
const float IMAGE = 16. / 9.;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float waves(vec2 p){
  return noise(p + vec2(time * .32, time * .12)) * .6
       + noise(p * 2.1 + vec2(-time * .38, time * .26)) * .3
       + noise(p * 4.3 + vec2(time * .5, -time * .3)) * .1;
}
vec3 light(sampler2D map, vec2 p, float peak){ return pow(texture2D(map, p).rgb, vec3(2.2)) * peak; }

void main(){
  // Fill the frame like CSS "cover", keeping the stack in view on narrow screens.
  float frame = size.x / size.y;
  vec2 p = vec2(uv.x, 1. - uv.y);
  vec2 shown = frame > IMAGE ? vec2(1., IMAGE / frame) : vec2(frame / IMAGE, 1.);
  p = (p - .5) * shown * .965 + vec2(min(STACK, 1. - shown.x * .4825), .5);

  vec3 mask = texture2D(maskMap, p).rgb;
  float near = max(mask.g, mask.b * smoothstep(HORIZON, 1., p.y));
  p += pointer * vec2(.0025, .0015) * (near - .35);

  // Wind: gusts travel up the stack. The free edges of the paper move most.
  float gust = .35 + .65 * smoothstep(.35, .8, noise(vec2(time * .45, p.y * 2.)));
  float edge = smoothstep(.07, .135, abs(p.x - .75));
  float tip = smoothstep(.645, .59, p.x) * smoothstep(.04, .0, abs(p.y - .455));
  float shake = sin(p.y * 300. + time * 5.1) * .6 + sin(p.y * 140. - time * 7.3) * .4;
  float flap = sin(p.x * 44. - time * 8.5 + p.y * 85.) * .7 + sin(p.x * 95. + time * 12.7) * .3;
  vec2 wind = vec2(shake * .0015 * (.4 + edge), flap * (.0017 * edge + .0052 * tip)) * gust * mask.r;

  // Water: ripples get bigger towards the viewer.
  float depth = max(p.y - HORIZON, 0.);
  vec2 sea = vec2((p.x - .5) / (depth + .06), 1. / (depth + .06)) * vec2(2.6, 1.5);
  float w = waves(sea);
  vec2 slope = vec2(waves(sea + vec2(.12, 0.)) - w, waves(sea + vec2(0., .12)) - w);
  float water = mask.b * (1. - mask.g) * smoothstep(0., .1, depth);
  vec2 ripple = slope * vec2(.10, .085) * water * smoothstep(-.02, .5, depth);

  vec2 at = p + wind + ripple;
  vec3 moon = light(moonMap, at, 1.);
  vec3 red = light(redMap, at, 1.2);

  moon *= 1. + water * slope.y * 4.5;                          // crests catch the moonlight
  moon += water * pow(max(slope.y * 5.5, 0.), 3.) * .10 * vec3(.92, .96, 1.);

  float pulse = 1. + .30 * sin(time * 1.35) + .09 * sin(time * 3.7);
  float around = 1. - smoothstep(.55, 1., red.r);              // the glow swells more than the sheet itself
  vec3 color = moon + red * mix(1.35, 1.7 * pulse, around) * (1. + water * 3.5);

  // A reflection of the red sheet, broken up by the waves.
  float path = exp(-pow((p.x - .645 + slope.x * .5) / .06, 2.)) * smoothstep(.02, .2, depth) * smoothstep(.62, .25, depth);
  color.r += water * path * pulse * (.035 + pow(max(slope.y * 6. + .25, 0.), 2.) * .22);

  color *= 1.35;
  color = color * (1. + color / 9.) / (1. + color);
  color = pow(clamp(color, 0., 1.), vec3(1. / 2.2));
  color = clamp((color - .12) / .86, 0., 1.);
  color = mix(color, color * color * (3. - 2. * color), .45);
  vec2 v = p - vec2(.62, .45);
  color *= 1. - .32 * clamp(dot(v, v) * 1.6, 0., 1.);
  color += (hash(gl_FragCoord.xy + fract(time) * 60.) - .5) * .022;
  gl_FragColor = vec4(color, 1.);
}`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

// Draws the moving scene over the still picture. If anything is missing (no WebGL, reduced motion,
// a failed download), the still picture simply stays.
export function HeroScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) return;

    let stopped = false;
    let request = 0;
    let visible = true;
    const pointer = { x: 0, y: 0, toX: 0, toY: 0 };
    const cleanups: (() => void)[] = [];

    async function start(gl: WebGLRenderingContext, canvas: HTMLCanvasElement) {
      const images = await Promise.all(["moon", "red", "masks"].map((name) => loadImage(`/hero/${name}.webp`)));
      if (stopped) return;

      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);

      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one big triangle
      const at = gl.getAttribLocation(program, "at");
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

      images.forEach((image, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        gl.uniform1i(gl.getUniformLocation(program, ["moonMap", "redMap", "maskMap"][i]), i);
      });
      const uniform = (name: string) => gl.getUniformLocation(program, name);
      const [size, time, point] = [uniform("size"), uniform("time"), uniform("pointer")];

      const resize = () => {
        const scale = Math.min(devicePixelRatio, 1.5);
        canvas.width = Math.min(Math.round(canvas.clientWidth * scale), 2200);
        canvas.height = Math.round((canvas.width * canvas.clientHeight) / Math.max(canvas.clientWidth, 1));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(size, canvas.width, canvas.height);
      };
      const sizes = new ResizeObserver(resize);
      sizes.observe(canvas);
      resize();

      const began = performance.now();
      const draw = () => {
        pointer.x += (pointer.toX - pointer.x) * 0.025;
        pointer.y += (pointer.toY - pointer.y) * 0.04;
        gl.uniform1f(time, (performance.now() - began) / 1000 + 1.2);
        gl.uniform2f(point, pointer.x, pointer.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.style.opacity = "1";
        request = visible ? requestAnimationFrame(draw) : 0;
      };
      // Rest while the scene is scrolled out of view. Browsers already pause hidden tabs.
      const watcher = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !request) request = requestAnimationFrame(draw);
      });
      watcher.observe(canvas);

      const move = (e: PointerEvent) => {
        pointer.toX = (e.clientX / innerWidth) * 2 - 1;
        pointer.toY = (e.clientY / innerHeight) * 2 - 1;
      };
      const lost = () => { visible = false; canvas.style.opacity = "0"; };
      addEventListener("pointermove", move, { passive: true });
      canvas.addEventListener("webglcontextlost", lost);
      cleanups.push(() => sizes.disconnect(), () => watcher.disconnect(),
        () => removeEventListener("pointermove", move), () => canvas.removeEventListener("webglcontextlost", lost));
    }

    start(gl, canvas).catch(() => {}); // the still picture stays
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
      cleanups.forEach((clean) => clean());
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full opacity-0 transition-opacity duration-700" />;
}
