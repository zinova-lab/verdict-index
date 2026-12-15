/*!
 * DUMERA  |  Eye → Space
 * 通常の script タグで読み込む。ライブラリも動画の再生も不要。
 * const eye = await DumeraEye.create({ container: document.querySelector('#intro') })
 * 既存の描画ループで eye.render(開始からの秒数) を呼ぶ。終了時は eye.destroy()。
 */
(function (root) {
  'use strict';

  // 変更点 1 ── 素材は別ファイル（intro/eye.webp, intro/nebula.webp）。create({assets}) で差し替えられる。
  const files = {eye:'intro/eye.webp', nebula:'intro/nebula.webp'};

  // 変更点 2 ── 既存のタイムラインに重ねる秒数。元のカードはこの間も進める。
  const FADE_AT = 1.80;
  const END_AT  = 2.16;
  const ease = (a,b,x) => {
    const f = Math.min(1, Math.max(0, (x-a)/(b-a)));
    return f*f*(3-2*f);
  };
  const reduced = () => !!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const loadImage = src => new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('DumeraEye: 画像を読み込めません。素材のパスを確認してください。'));
    image.src = src;
  });

  // 画像を差し替える場合は、この2組を変更する。画像左上が (0,0)、右下が (1,1)。
  const pupil = [622/1254, 594/1254];
  const opening = [612/1254, 624/1254];

  // カメラの距離と視線。動きはフレーム数に依存しない。
  function camera(t, width, height) {
    const span = Math.min(Math.max(1.05*width, 0.515*height), 1.28*height, 1.32*width);
    const focus = 1 / (1 + .115*t + .67*t**4);
    const pan = 1-ease(.0, 1.18, t);
    return {
      span, focus,
      x: width*.5 + span*.006*pan,
      y: height*(.492+.058*ease(1.22, 1.95, t)) + span*.01*pan,
      travel: .014*t+1.35*ease(.48,2.10,t),
      speed:  .014+5.0*ease(.48,2.10,t)*(1-ease(.48,2.10,t))
    };
  }

  // 一定の乱数列から星の3D座標と明るさを作る。毎回同じ軌道を通る。
  function makeStars(count) {
    let seed=15488;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const field = new Float32Array(4*count);
    for(let i=0; i<count; ++i){
      const z=.06+2.55*random(), a=6.283185*random();
      const r=1.52*Math.pow(random(),.68);
      field.set([Math.cos(a)*r*z, Math.sin(a)*r*z, z, random()],i*4);
    }
    return field;
  }

  // 変更点 3 ── 虹彩の繊維に沿って星雲を出し、黒い瞳孔を通過する。
  // 画像の座標を歪めず、撮影面と複数の深度のガス、粒子を別々に透視投影する。
  const mainVS = `
    attribute vec2 corner;
    varying vec2 uv;
    void main(){
      uv=vec2(.5+.5*corner.x,.5-.5*corner.y);
      gl_Position=vec4(corner,0.,1.);
    }`;
  const mainFS = `
    precision highp float;
    uniform sampler2D irisPhoto, gasPhoto;
    uniform vec2 res, center, pupil, hole;
    uniform float t, span, focus;
    varying vec2 uv;
    float sat(float x){return clamp(x,0.,1.);}
    float luma(vec3 c){return dot(c,vec3(.24,.66,.10));}
    float glow(vec2 p,float k){return exp(-k*dot(p,p));}

    // 黒い余白に四角いテクスチャの端を残さない
    float edge(vec2 p,vec2 start){
      vec2 m=1.-smoothstep(start,vec2(.499),abs(p-.5));
      return m.x*m.y;
    }
    vec3 dust(vec2 p){
      vec2 q=p+hole;
      return texture2D(gasPhoto,q).rgb*edge(q,vec2(.36));
    }
    void main(){
      vec2 ray=(uv*res-center)/span;
      vec2 eye=ray*focus;
      vec2 u=pupil+eye;
      vec2 rEye=eye*vec2(1.,.968);
      float radius=length(rEye);
      float rim=smoothstep(.10,.126,radius);
      vec3 rgb=texture2D(irisPhoto,u).rgb;
      // 暗部の青を残し、金色の部分は白飛びを防ぐ
      rgb=mix(vec3(luma(rgb)),rgb,.86)*vec3(.97,1.025,1.065);
      vec2 reflectedLight=(eye-vec2(.25-.015*t,-.163+.011*t))*vec2(.95,1.24);
      rgb+=vec3(.56,.83,.98)*(.14*glow(reflectedLight,120.)+.055*glow(reflectedLight,31.));
      float textureEdge=edge(u,vec2(.383,.302));
      float vignette=1.-.71*smoothstep(.28,.64,length(eye*vec2(.87,1.)));
      vec3 black=vec3(.006,.013,.024);
      vec3 front=mix(black,rgb*vignette,textureEdge);

      // 同じ光軸上にある別々の雲。カメラが近づくほど移動速度に差が開く
      vec2 q=ray*(focus+.009)*1.282;
      vec3 clouds=dust(q);
      vec3 distant=dust(mat2(.92,-.39,.39,.92)*ray*(focus+.088)*1.15);
      float lum=luma(clouds);
      clouds+=distant*vec3(.21,.30,.40)*(1.-sat(lum*1.8));
      clouds*=vec3(.95,1.01,1.10);
      // 瞳孔のすぐ外側から星雲を出す。明るい筋がわずかに先行する
      float wave=t-.42 - .77*radius + .18*lum + .12*luma(rgb);
      float reveal=smoothstep(.015,.52,wave);
      float filament=exp(-abs(wave-.23)*10.)*rim;
      vec3 gas=mix(black,clouds,smoothstep(.060,.124,radius));
      vec3 scene=mix(front,gas,reveal);
      scene+=filament*rgb*clouds*1.55;
      scene+=vec3(.015,.026,.031)*glow(eye,8.)*rim*filament;

      // 奥の光源は、元のカードのトンネルと同じ画面中央より少し下に置く
      float openSpace=smoothstep(1.26,1.95,t);
      vec2 v=(uv*res-center)/min(res.x,res.y);
      vec3 sky=vec3(.0196,.0275,.0353)+vec3(.016,.024,.026)*glow(v,1.85);
      sky+=vec3(.026,.046,.047)*glow(v,13.);
      sky+=vec3(.060,.094,.092)*glow(v,182.);
      sky+=vec3(.150,.200,.192)*glow(v,5500.);
      float aperture=1.-smoothstep(.074,.15,radius);
      float depth=smoothstep(1.57,1.92,t);
      scene=mix(scene,sky,max(aperture*openSpace,depth));
      vec2 view=uv-.5;
      scene*=1.-.25*smoothstep(.16,.54,dot(view,view));
      gl_FragColor=vec4(scene,1.);
    }`;

  // 実際の z 座標で各星を投影。近い星には移動方向へ短く露光した光跡を付ける
  const starsVS = `
    precision highp float;
    attribute vec4 star;
    uniform vec2 res,center;
    uniform float t,travel,speed,span,focus;
    varying mediump vec2 direction;
    varying mediump float energy,aspect,hue;
    void main(){
      float z=star.z-travel;
      vec2 xy=star.xy/max(.035,z);
      vec2 pt=center+xy*span;
      float d=length(xy);
      float k=pow(star.w,5.);
      float a=smoothstep(.33,1.00,t)*(1.-smoothstep(1.42,1.95,t)*.72);
      a*=smoothstep(.085,.24,z);
      a*=1.-smoothstep(.09,.16+.22*smoothstep(.41,1.2,t),d*focus);
      if(z<=.085 || a<.001){
        gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
      }
      float size=clamp(span/410.,.65,3.0)*(.78+1.9*k)*clamp(.84/z,.54,1.7);
      float streak=clamp(speed*d*.021*span/(z*size),0.,19.);
      aspect=1.+streak*.27;
      energy=a*(.47+1.0*k)/sqrt(aspect)*smoothstep(.13,.33,z);
      hue=fract(star.w*360.);
      direction=xy/max(.001,d);
      gl_PointSize=max(1.,size*5.*aspect);
      gl_Position=vec4((pt/res*2.-1.)*vec2(1.,-1.),0.,1.);
    }`;
  const starsFS = `
    precision mediump float;
    varying mediump vec2 direction;
    varying mediump float energy,aspect,hue;
    void main(){
      vec2 p=gl_PointCoord-.5;
      vec2 q=vec2(dot(direction,p), dot(vec2(-direction.y,direction.x),p)*aspect);
      float r=dot(q,q);
      float a=exp(-111.*r)+.175*exp(-18.*r);
      vec3 color=mix(vec3(.53,.81,1.),vec3(1.,.81,.52),smoothstep(.68,.95,hue));
      gl_FragColor=vec4(color*(energy*a),0.);
    }`;

  function webgl(canvas, frames, stars) {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if(!gl) throw new Error('WebGL unavailable');
    const buffers=[], programs=[], textures=[];
    function shader(type,source){
      const s=gl.createShader(type);
      gl.shaderSource(s,source);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function pipeline(vs,fs,name,arr,size){
      const v=shader(gl.VERTEX_SHADER,vs), f=shader(gl.FRAGMENT_SHADER,fs);
      const p=gl.createProgram();
      programs.push(p);
      gl.attachShader(p,v); gl.attachShader(p,f);
      gl.bindAttribLocation(p,0,name); gl.linkProgram(p);
      gl.deleteShader(v); gl.deleteShader(f);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const loc={};
      for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
        const key=gl.getActiveUniform(p,i).name;
        loc[key]=gl.getUniformLocation(p,key);
      }
      const b=gl.createBuffer();
      buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);
      return (t,c)=>{
        gl.useProgram(p);
        gl.bindBuffer(gl.ARRAY_BUFFER,b);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0,size,gl.FLOAT,false,0,0);
        gl.uniform2f(loc.res,canvas.width,canvas.height);
        gl.uniform2f(loc.center,c.x,c.y);
        gl.uniform1f(loc.span,c.span); gl.uniform1f(loc.focus,c.focus); gl.uniform1f(loc.t,t);
        return loc;
      };
    }
    const room=pipeline(mainVS,mainFS,'corner',new Float32Array([-1,-1,3,-1,-1,3]),2);
    const field=pipeline(starsVS,starsFS,'star',stars,4);
    frames.forEach((image,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      const texture=gl.createTexture(); textures.push(texture);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      for(const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]){
        gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE);
      }
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    });
    if(gl.getError()!==gl.NO_ERROR) throw new Error('Texture setup failed');
    return {
      kind:'webgl',
      render(t,c){
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.disable(gl.BLEND);
        const u=room(t,c);
        gl.uniform1i(u.irisPhoto,0); gl.uniform1i(u.gasPhoto,1);
        gl.uniform2fv(u.pupil,pupil); gl.uniform2fv(u.hole,opening);
        gl.drawArrays(gl.TRIANGLES,0,3);
        if(t>.33){
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE);
          const s=field(t,c);
          gl.uniform1f(s.travel,c.travel); gl.uniform1f(s.speed,c.speed);
          gl.drawArrays(gl.POINTS,0,stars.length/4);
        }
      },
      destroy(){
        buffers.forEach(b=>gl.deleteBuffer(b));
        textures.forEach(tex=>gl.deleteTexture(tex));
        programs.forEach(p=>gl.deleteProgram(p));
      }
    };
  }

  // WebGLが使えないブラウザ用。画像と同じカメラ情報で軽い合成を行う。
  function fallback(canvas, frames, stars){
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx) throw new Error('Canvas unavailable');
    const plates=frames.map(frame=>{
      const layer=document.createElement('canvas');
      layer.width=layer.height=frame.naturalWidth;
      const g=layer.getContext('2d'), w=layer.width;
      g.drawImage(frame,0,0,w,w);
      const shade=g.createRadialGradient(w*.5,w*.5,w*.31,w*.5,w*.5,w*.5);
      shade.addColorStop(0,'rgba(2,4,8,0)');
      shade.addColorStop(1,'#020408');
      g.fillStyle=shade; g.fillRect(0,0,w,w);
      return layer;
    });
    return {
      kind:'2d',
      render(t,c){
        const W=canvas.width,H=canvas.height;
        const {x,y,span,focus,travel}=c;
        ctx.globalAlpha=1;ctx.fillStyle='#020408';ctx.fillRect(0,0,W,H);
        const reveal=ease(.50,1.18,t);
        function plate(i,center,size,a){
          if(a<=0)return;
          ctx.globalAlpha=a;
          ctx.drawImage(plates[i],x-center[0]*size,y-center[1]*size,size,size);
        }
        plate(0,pupil,span/focus,1-reveal);
        plate(1,opening,span/((focus+.009)*1.282),reveal);
        if(t>1.28){
          const s=ctx.createRadialGradient(x,y,0,x,y,Math.min(W,H)*.92);
          s.addColorStop(0,'#5e7772');s.addColorStop(.08,'#16211f');
          s.addColorStop(.47,'#0b1012');s.addColorStop(1,'#050709');
          ctx.globalAlpha=ease(1.28,1.9,t);ctx.fillStyle=s;ctx.fillRect(0,0,W,H);
        }
        ctx.fillStyle='#cee7ff';
        const a=ease(.34,.99,t)*(1-.74*ease(1.43,1.97,t));
        for(let i=0;i<stars.length;i+=8){
          const z=stars[i+2]-travel;
          if(z<.1)continue;
          const dx=stars[i]/z,dy=stars[i+1]/z;
          if(Math.hypot(dx,dy)*focus>.135+.12*ease(.5,1.1,t))continue;
          const k=stars[i+3];
          ctx.globalAlpha=a*(.15+.8*k**3);
          const r=Math.min(4,span/490*(.33+k**5)/z);
          ctx.beginPath();ctx.arc(x+dx*span,y+dy*span,r,0,Math.PI*2);ctx.fill();
        }
        ctx.globalAlpha=1;
      },
      destroy(){plates.forEach(p=>{p.width=p.height=1;});}
    };
  }

  // 変更点 4 ── 既存の画面を変更しないよう、上に透明化できる専用canvasを1枚だけ置く。
  async function create(options={}){
    const parent=options.container || document.body;
    const off=reason=>({enabled:false,reason,kind:'off',render:()=>false,destroy:()=>{}});
    if(reduced() && !options.manual)return off('reduced-motion');
    if(!parent)return off('no-container');
    const images=options.assets || files;
    let timeout, renderer, frame;
    try{
      const loaded=await Promise.race([
        Promise.all([loadImage(images.eye),loadImage(images.nebula)]),
        new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Image timeout')),options.timeoutMs || 5000);})
      ]);
      if(options.signal?.aborted)return off('cancelled');
      const stars=makeStars(2400);
      frame=document.createElement('canvas');
      try{
        if(options.renderer==='2d') renderer=fallback(frame,loaded,stars);
        else renderer=webgl(frame,loaded,stars);
      }catch(err){
        frame=document.createElement('canvas');
        renderer=fallback(frame,loaded,stars);
      }
    }catch(err){
      console.warn('DumeraEye',err);
      return off('unavailable');
    }finally{clearTimeout(timeout);}

    const fullscreen=parent===document.body || parent===document.documentElement;
    frame.setAttribute('aria-hidden','true');
    frame.setAttribute('data-dumera-eye',renderer.kind);
    frame.style.cssText='display:block;inset:0;width:100%;height:100%;max-width:none;max-height:none;pointer-events:none;opacity:0;margin:0;padding:0;background:#020408;';
    frame.style.position=fullscreen?'fixed':'absolute';
    frame.style.zIndex=String(options.zIndex??100);
    parent.appendChild(frame);
    let alive=true, dirty=true;
    const invalidate=()=>{dirty=true;};
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(invalidate):null;
    observer?.observe(frame);
    root.addEventListener('resize',invalidate);
    const media=root.matchMedia?.('(prefers-reduced-motion: reduce)');
    function destroy(){
      if(!alive)return;
      alive=false;
      observer?.disconnect();
      root.removeEventListener('resize',invalidate);
      media?.removeEventListener?.('change',onMotion);
      options.signal?.removeEventListener('abort',destroy);
      frame.removeEventListener('webglcontextlost',destroy);
      frame.remove();
      renderer.destroy();
      frame.width=frame.height=1;
    }
    function onMotion(e){if(e.matches && !options.manual)destroy();}
    media?.addEventListener?.('change',onMotion);
    options.signal?.addEventListener('abort',destroy,{once:true});
    frame.addEventListener('webglcontextlost',destroy);
    function render(seconds){
      if(!alive)return false;
      if(!Number.isFinite(seconds)||seconds>=END_AT){
        if(options.keepAlive)frame.style.opacity='0';else destroy();
        return false;
      }
      const t=Math.max(0,seconds);
      if(dirty){
        const w=frame.clientWidth,h=frame.clientHeight;
        if(!w||!h)return true;
        const ratio=Math.min(root.devicePixelRatio||1,options.maxDpr||2,Math.sqrt(2450000/(w*h)));
        const W=Math.max(1,Math.round(w*ratio)),H=Math.max(1,Math.round(h*ratio));
        if(frame.width!==W || frame.height!==H){frame.width=W;frame.height=H;}
        dirty=false;
      }
      renderer.render(t,camera(t,frame.width,frame.height));
      frame.style.opacity=String(1-ease(FADE_AT,END_AT,t));
      return true;
    }
    return {kind:renderer.kind, get enabled(){return alive;},render,destroy};
  }

  // 独立して使う場合。既存の描画ループがあるときは create + render で同期する。
  async function play(options={}){
    const eye=await create({...options,keepAlive:false});
    if(options.signal?.aborted){eye.destroy();return;}
    if(!eye.enabled){
      options.onStart?.(END_AT,eye.reason);
      options.onFinish?.(eye.reason);
      return;
    }
    return new Promise((resolve,reject)=>{
      let start=null;
      function tick(now){
        try{
          if(start===null){
            start=now;
            if(!options.signal?.aborted)options.onStart?.(0,'ready');
          }
          if(eye.render((now-start)/1000)){root.requestAnimationFrame(tick);return;}
          if(!options.signal?.aborted)options.onFinish?.('done');
          resolve();
        }catch(e){eye.destroy();reject(e);}
      }
      root.requestAnimationFrame(tick);
    });
  }
  root.DumeraEye=Object.freeze({create,play,duration:END_AT,fadeAt:FADE_AT});
})(window);
