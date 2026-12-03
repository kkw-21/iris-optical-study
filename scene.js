import { spillLobes, openingFits, transforms, glitchKeys, calibration, tagRecords, spokeFit, rodTracks, lightFit } from './poses.js';
import * as T from 'three';
export function makeScene(canvas, measurements) {
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:false});
 function displaySize(){
   return Math.min(1080, Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.35))));
 }
 let size=displaySize();
 renderer.setSize(size,size,false);
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,20);
 cam.position.z=5;
 const group=parent=>{const g=new T.Group();parent.add(g);return g};
 const eye=group(scene),wheel=group(scene),tower=group(scene),frame=group(scene),hud=group(scene);
 const tau=Math.PI*2;
 function smooth(a,b,x){const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v)}
 function keys(f,list){for(let j=1;j<list.length;j++){const [b,y]=list[j],[a,x]=list[j-1];if(f<=b)return x+(y-x)*smooth(a,b,f)}return list.at(-1)[1]}
 function mesh(parent,geo,mat){const o=new T.Mesh(geo,mat);parent.add(o);return o}
 const noise='float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}';
 const shader=(vs,fs,uniforms={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,side:T.DoubleSide});
 const U=v=>({value:v});
 // Closed annular surface: the radial parameter runs from pupil rim to outer housing.
 const eu={coeff:U(new Float32Array(40)),fit:U(0),hole:U(.36),radius:U(.54),dome:U(0),detail:U(0),turn:U(0),cyan:U(0)};
 const eyeMat=shader(`varying vec2 p;varying vec3 norm;uniform float hole,radius,dome;
 void main(){p=uv;float a=uv.x*6.2831853,r=mix(hole,radius,uv.y);
 float z=dome*(1.-uv.y*uv.y)+.022*sin(uv.y*3.14159);
 norm=normalize(normalMatrix*vec3(cos(a)*uv.y*2.*dome/(radius-hole),sin(a)*uv.y*2.*dome/(radius-hole),1.));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(r*cos(a),r*sin(a),z,1.);}`,
 `varying vec2 p;varying vec3 norm;uniform float detail,turn,cyan,fit;uniform float coeff[40];
 float band(int i,float a){int k=i*5;return coeff[k]+coeff[k+1]*cos(a)+coeff[k+2]*sin(a)+coeff[k+3]*cos(2.*a)+coeff[k+4]*sin(2.*a);}${noise}
 void main(){float a=p.x*6.2831853,r=p.y,t=p.x+turn;
 float rings=floor(r*19.),sector=floor(t*(46.+rings*2.));
 float grit=hash(vec2(sector,rings));
 float cuts=smoothstep(.025,.10,fract(t*(46.+rings*2.)))*smoothstep(.03,.15,fract(r*19.));
 float lambert=.25+.75*max(0.,dot(normalize(norm),normalize(vec3(-.8,.7,1.))));
 float light=.42+.58*pow(.5+.5*cos(a-2.9),.75);
 float metal=(.10+.65*grit)*cuts*lambert+pow(.5+.5*cos(a*2.-3.1+r*5.),8.)*.52;
 float ridges=.91*exp(-pow((r-.18)/.16,2.))+exp(-pow((r-.91)/.032,2.))+.42*exp(-pow((r-.43)/.025,2.));
 float engraving=.14*step(.77,fract(t*143.+r*.9))*step(.58,fract(r*7.));
 float simple=.045+1.08*exp(-pow((r-.66)/.235,2.));
 metal+=.45*exp(-pow((r-.61)/.022,2.))*step(.35,grit)-.19*step(.75,grit)*smoothstep(.25,.45,r);float glow=mix(simple,(metal+light*ridges+engraving)*(.64+.36*cos(a-2.75))+ .30*exp(-pow((r-.20)/.14,2.)),detail);
 float grooves=step(.64,fract(t*213.+.08*sin(r*90.)))*step(.46,fract(r*4.));
 glow+=detail*(.23*grooves+.44*pow(max(0.,cos(a-3.1)),5.)*step(.27,r));
 glow*=1.-detail*.45*step(.91,fract(r*7.));vec3 col=mix(vec3(.98,.974,.95),vec3(.12,.79,1.),cyan*step(.23,r)*step(r,.86));
 float b=r*7.;int j=int(floor(b));float radiance=mix(band(j,a),band(min(7,j+1),a),fract(b));
 float grooves2=(hash(vec2(floor(t*220.),floor(r*23.)))-.5)*.22+.28*(step(.78,fract(t*177.))-.22)+.16*(step(.85,fract(r*46.))-.15);
 glow=mix(glow,max(0.,radiance*.82+(grooves2*.70+.28*(grit-.5))*detail),fit);
 gl_FragColor=vec4(glow*col,1.);}`,eu);
 const shell=mesh(eye,new T.PlaneGeometry(1,1,200,32),eyeMat);shell.frustumCulled=false;

 // A stationary outer bearing keeps its silhouette while the inner mechanism yaws.
 const drum=group(scene); const housing=group(scene),hu=T.UniformsUtils.clone(eu),housingMat=eyeMat.clone();housingMat.uniforms=hu;
 const bezel=mesh(housing,shell.geometry,housingMat);bezel.frustumCulled=false;housing.position.z=-.17;
 // A slotted cylindrical insert turns inside the dark central bore.
 const drumMat=shader('varying vec2 p;varying vec3 n;void main(){p=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',`varying vec2 p;varying vec3 n;${noise}
 void main(){float cell=hash(floor(vec2(p.x*58.,p.y*25.)));float cut=step(.12,fract(p.y*27.))*step(.07,fract(p.x*63.));float rim=pow(max(0.,dot(n,normalize(vec3(-.5,.45,1.)))),2.);float lum=(.18+.77*cell)*cut*(.3+.86*rim);gl_FragColor=vec4(vec3(lum),1.);}`);
 const insert=mesh(drum,new T.CylinderGeometry(.161,.161,.12,96,1,false),drumMat);insert.rotation.x=Math.PI/2;
 const sleeveMat=shader('varying vec2 p;varying vec3 n;void main(){p=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',`varying vec2 p;varying vec3 n;${noise}void main(){float lum=.03+.24*pow(max(dot(n,normalize(vec3(-.8,.15,1.))),0.),2.);lum+=.08*hash(floor(p*vec2(250.,35.)));gl_FragColor=vec4(vec3(lum),1.);}`);
 const sleeve=mesh(eye,new T.CylinderGeometry(1,.89,1,128,1,true),sleeveMat);sleeve.rotation.x=Math.PI/2;
 // Etched sectors and fine timing marks on a physical annular bezel.
 const engraveGeo=new T.BufferGeometry(),marks=[];
 for(let j=0;j<192;j++){const a=j*tau/192;const r=.97-(j%8===0?.072:j%4===0?.041:.021);
 marks.push(Math.cos(a)*r,Math.sin(a)*r,.004,Math.cos(a)*.98,Math.sin(a)*.98,.004)}
 engraveGeo.setAttribute('position',new T.Float32BufferAttribute(marks,3));
 const etched=new T.LineSegments(engraveGeo,new T.LineBasicMaterial({color:0xb0b6b4,transparent:true,opacity:.55}));scene.add(etched);
 // Spokes are tapered metal blades with raised spines.
 const bearings=group(scene);
 const bearingMat=shader('varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}','varying vec3 n;void main(){float v=.135+.82*pow(max(dot(normalize(n),normalize(vec3(-.6,.68,1.))),0.),1.8)+.20*pow(1.-abs(n.z),4.);gl_FragColor=vec4(vec3(v),1.);}');
 for(const [r,w] of [[.99,.016],[.91,.032],[.795,.014]])mesh(bearings,new T.TorusGeometry(r,w,8,156),bearingMat);
 const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute([-.55,0,0, 0,1,.4, -.50,1,0, -.55,0,0, .55,0,0, 0,1,.4, .55,0,0,.50,1,0,0,1,.4],3));
 const bladeMat=shader('varying float s;varying float along;varying float tip; void main(){tip=abs(instanceMatrix[3].y);along=position.y;s=position.z;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}','varying float s;varying float along;varying float tip;uniform float flash;void main(){float hi=.51+.49*smoothstep(.05,.28,s)+.20*step(.96,along);gl_FragColor=vec4(mix(vec3(hi,hi*.99,hi*.96),vec3(.0,.88,.98),flash*smoothstep(.43,.67,tip)*smoothstep(.17,.97,along)),1.);}');
 bladeMat.uniforms.flash={value:0};const blades=new T.InstancedMesh(blade,bladeMat,300);wheel.add(blades);blades.frustumCulled=false;
 const dummy=new T.Object3D();
  
 // Layer sides, bevels and cut lines share one surface shader across square slabs.
 const tu={aqua:U(0),early:U(0)};
 const plateMat=shader('varying vec2 p;varying vec3 n;void main(){p=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',`varying vec2 p;varying vec3 n;uniform float aqua,early;
 void main(){float top=step(.65,n.y);float rim=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
 float edge=exp(-rim*128.);float band=exp(-pow((p.y-.76)/.245,2.));float thin=exp(-pow((p.y-.14)/.095,2.));
 float comb=.5+.5*cos(p.x*850.);float wall=.045+.94*band+.22*thin+.18*comb*smoothstep(.42,.91,p.y);
 float v=mix(wall*1.28,.055+.86*edge+.046*p.x,top)*(.87+.13*n.x);
 v+=.09*step(.53,comb)*step(.80,p.y)*(1.-top);vec3 c=mix(vec3(1.,.98,.92),vec3(.18,.84,.95),aqua);gl_FragColor=vec4(v*c+vec3(0,.06,.065)*edge+early*top*vec3(.04,.44,.55),1.);}`,tu);
 // Local up must be evaluated in object space; normals in view space provide side lighting.
 plateMat.vertexShader=plateMat.vertexShader.replace('n=normalMatrix*normal','n=vec3(normalize(normalMatrix*normal).x,normal.y,normal.z)');
 const slabGeo=new T.BoxGeometry(1,1,1),slabs=Array.from({length:9},()=>mesh(tower,slabGeo,plateMat));
 const tipMat=shader('varying vec3 n;varying vec3 v;void main(){v=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',`varying vec3 n;varying vec3 v;${noise}void main(){float x=.5+.5*sin(n.x*5.+v.y*3.+n.z*5.);vec3 c=mix(vec3(.04,.4,.54),vec3(.41,.10,.55),x);float e=pow(1.-abs(n.z),4.);gl_FragColor=vec4(c*(.55+.7*hash(floor(v.xy*160.)))+e*.32,1.);}`);
 const cap=mesh(tower,new T.ConeGeometry(1,1,4,1,false,Math.PI/4).toNonIndexed(),tipMat);
 cap.geometry.computeVertexNormals();const white=new T.MeshBasicMaterial({color:0xeef2e9}),teal=new T.MeshBasicMaterial({color:0x57b8bf});
 for(let i=0;i<3;i++){const w=.43-i*.04,h=.46-i*.04;for(const side of [-1,1]){
 let m=mesh(frame,slabGeo,i===1?teal:white);m.position.set(side*w*.5,0,0);m.scale.set(.017,h,.015);
 m=mesh(frame,slabGeo,i===1?teal:white);m.position.set(0,side*h*.5,0);m.scale.set(w,.019,.015)}}
 const frameTip=mesh(frame,new T.ConeGeometry(.16,.15,4),white);frameTip.position.y=.22;
 // Seeded dust follows the mechanical assembly in depth.
 let seed=12345;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const pts=[],intens=[];for(let i=0;i<18500;i++){const a=random()*tau,r=.50+(random()+random()+random()-1.5)*.19;pts.push(Math.cos(a)*r,Math.sin(a)*r,(random()-.5)*.07);intens.push(random()**3)}
 const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.Float32BufferAttribute(pts,3));dustGeo.setAttribute('strength',new T.Float32BufferAttribute(intens,1));
 const dustMat=shader('attribute float strength;varying float s;void main(){s=strength;gl_PointSize=.6+strength*1.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}','varying float s;void main(){gl_FragColor=vec4(vec3(.7,.78,.78),s*.86);}');dustMat.transparent=true;dustMat.depthWrite=false;
 const dust=new T.Points(dustGeo,dustMat);scene.add(dust);
 
 const overlayCanvas=document.createElement('canvas');overlayCanvas.width=overlayCanvas.height=1080;
 const ink=overlayCanvas.getContext('2d');const overlayMap=new T.CanvasTexture(overlayCanvas);overlayMap.generateMipmaps=false;
 let hadLabels=false;
 function paintSymbols(f,on){if(!on&&!hadLabels)return;hadLabels=on;ink.clearRect(0,0,1080,1080);if(on){if(f<12){ink.save();ink.globalAlpha=1.-smooth(7,12,f);
 const clusters=[[[-.70,-.70],[-.49,-.84],[-.55,-.99],[-.41,-.77]],[[-.26,-1.11],[.08,-1.12],[-.14,-.82],[-.29,-.90]], [[-1.07,-.05],[-.89,-.19],[-.94,.16],[-1.07,-.05]], [[-.42,.78],[-.40,.89],[-.25,.88],[-.09,1.02],[.16,.95]], [[.82,-.32],[.81,.08],[.76,.31]]];
 for(const [j,cluster] of clusters.entries()){ink.beginPath();const pts=cluster.map(([x,y],k)=>[540+385*x+7*Math.sin(f*.10+j),521+385*y+4*Math.sin(f*.11+k)]);pts.forEach(([x,y],k)=>{if(k===0)ink.moveTo(x,y);else ink.lineTo(x,y)});ink.strokeStyle='rgba(190,199,202,.66)';ink.lineWidth=1.2;ink.stroke();pts.forEach(([x,y],k)=>{const r=5+((j+k*3)%6)*2;ink.strokeRect(x-r,y-r,2*r,2*r);ink.fillStyle='#cad4d6';ink.fillRect(x-1,y-1,3,3)})}ink.restore();}for(const [name,x,y,w,h,coord] of tagRecords[f]){
 const size=18;const bottom=y+40;const width=Math.max(80,Math.min(170,w));ink.fillStyle='rgba(4,6,7,.49)';ink.fillRect(x-2,y-1,width+4,38);
 ink.save();ink.translate(x,y);ink.scale(width/(name.length*size*.6),1);ink.font=size+'px Menlo,monospace';ink.textBaseline='top';ink.fillStyle='#d2d4d3';ink.fillText(name,0,0);ink.restore();
 if(coord.length===2){ink.save();ink.translate(x,y+21);ink.scale(.80,1);ink.font='17px Menlo,monospace';ink.textBaseline='top';ink.fillStyle='#a7aaac';ink.fillText('X0.'+coord[0]+' Y0.'+coord[1],0,0);ink.restore();}
 ink.strokeStyle='rgba(231,234,232,.88)';ink.lineWidth=2;const bw=Math.min(104,width*.77),bh=40;
 for(const [dx,dy] of [[0,0],[1,0],[0,1],[1,1]]){let ax=x+dx*bw,ay=bottom+dy*bh;ink.beginPath();ink.moveTo(ax+(dx?-9:9),ay);ink.lineTo(ax,ay);ink.lineTo(ax,ay+(dy?-9:9));ink.stroke();}
 } }
 overlayMap.needsUpdate=true;}
 const linkGeo=new T.BufferGeometry(),linkBuf=new T.BufferAttribute(new Float32Array(9*3*14*3),3);linkGeo.setAttribute('position',linkBuf);
 const linkLines=new T.LineSegments(linkGeo,new T.LineBasicMaterial({color:0xa4a6a6,transparent:true,opacity:.55,depthTest:false}));linkLines.frustumCulled=false;scene.add(linkLines);const proj=new T.Vector3();
 function locators(f){let n=0;function seg(x,y,a,b){linkBuf.setXYZ(n++,x,y,1);linkBuf.setXYZ(n++,a,b,1)}
 const towerMode=f>=101;tower.updateMatrixWorld(true);
 for(let j=0;j<(towerMode?9:14);j++){if(towerMode&&!slabs[j].visible)continue;
 for(let k=0;k<(towerMode?3:1);k++){let x,y;if(towerMode){const o=slabs[j];proj.set(k===0?-.5:.5,.5,k===2?-.5:.5);o.localToWorld(proj);x=proj.x;y=proj.y}else{const a=j*2.40+f*.003;x=-.01+Math.cos(a)*(.27+.013*j);y=.03+Math.sin(a)*(.27+.013*j)}
 const r=.009+((j+k*3)%5)*.006;seg(x-r,y-r,x+r,y-r);seg(x+r,y-r,x+r,y+r);seg(x+r,y+r,x-r,y+r);seg(x-r,y+r,x-r,y-r);
 if(towerMode&&j>0&&slabs[j-1].visible){const prev=slabs[j-1];proj.set(k===0?-.5:.5,.5,k===2?-.5:.5);prev.localToWorld(proj);seg(x,y,proj.x,proj.y);}
 if(j>0&&!towerMode)seg(x,y,.94*x+.04,.94*y+.013);}}
 linkGeo.setDrawRange(0,n);linkBuf.needsUpdate=true;}
 const atlasCanvas=document.createElement('canvas');atlasCanvas.width=16*16;atlasCanvas.height=24;const glyph=atlasCanvas.getContext('2d');glyph.font='bold 17px Menlo,monospace';glyph.textAlign='center';glyph.textBaseline='middle';glyph.fillStyle='white';[...' .:=-+*o0Q%#8@MW'].forEach((ch,i)=>glyph.fillText(ch,i*16+8,12));const atlas=new T.CanvasTexture(atlasCanvas);
 const rt=new T.WebGLRenderTarget(size,size),blurA=new T.WebGLRenderTarget(200,200),blurB=blurA.clone();
 const flat=new T.Scene(),flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const vs='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const bu={img:U(rt.texture),dir:U(new T.Vector2())};
 const blur=shader(vs,`varying vec2 uv0;uniform sampler2D img;uniform vec2 dir;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float x=float(i);float k=exp(-x*x/13.);s+=texture2D(img,uv0+dir*x).rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,bu);
  const pu={atlas:U(atlas),overlay:U(overlayMap),tone:U(1),lift:U(1),img:U(rt.texture),bloom:U(blurB.texture),f:U(0),gain:U(1),glitch:U(0),wipe:U(-2),ghost:U(1),dark:U(0),aqua:U(0)};
 pu.shift=U(new Float32Array(64));const post=shader(vs,`varying vec2 uv0;uniform sampler2D img,bloom,atlas,overlay;uniform float shift[64];uniform float f,gain,glitch,wipe,ghost,dark,aqua,tone,lift;uniform vec2 correction;${noise}
 void main(){vec2 uv=uv0;float middle=step(.305,uv.y)*step(uv.y,.692);
 float yawBand=smoothstep(31.,37.,f)*(1.-smoothstep(43.,48.,f));
 uv.x+=middle*yawBand*.027;
 float row=floor(uv.y*32.);uv.x+=glitch*((hash(vec2(row,f))-.5)*step(.48,hash(vec2(row+11.,f)))+.28*sin(uv.y*172.+f));
 if(f>49.5&&f<51.5){uv.x=uv0.x+shift[int(clamp(floor(uv0.y*64.),0.,63.))];}vec4 obj=texture2D(img,uv);vec3 c=obj.rgb;
 float d=glitch*.095+.0008;c.r=texture2D(img,uv+vec2(d,0.)).r;c.b=texture2D(img,uv-vec2(d,0.)).b;
 if(f>49.5&&f<51.5){float grey=dot(c,vec3(.30,.59,.11));c=mix(c,vec3(grey*1.32),smoothstep(.0,.1,.23-abs(uv.y-.50))*.9);}
 float y=1.-uv.y;float bg=smoothstep(-.011,.011,wipe-y)*(1.-smoothstep(.778,.802,wipe-y));
 c=mix(c,vec3(1.)*(1.-obj.a)+c*.62,bg);
 float gap=step(.30,hash(vec2(floor(uv.x*110.),floor(uv.y*190.))))*step(.42,fract(uv.y*190.));
 vec3 halo=texture2D(bloom,uv).rgb;c+=halo*.58*ghost*(1.-bg)*(1.-.84*clamp(max(c.r,max(c.g,c.b)),0.,1.));
 c*=gain*(1.-dark*(.95-.56*gap));c=mix(c,vec3(dot(c,vec3(.30,.59,.11))),dark);
 if(aqua>.0){float line=.5+.5*sin(uv.y*530.+6.*sin(uv.x*57.+f)+2.5*cos(uv.x*81.+uv.y*20.));c=mix(c,c*vec3(.38,1.45,1.5)+obj.a*vec3(.24,.65,.69)*line,aqua);}
 c+=(hash(gl_FragCoord.xy+f)-.5)*.032*min(1.,dot(c,vec3(1.)));
 vec3 result=pow(clamp(c,0.,1.),vec3(tone))*lift;
 if(dark>.5){vec2 grid=vec2(134.,72.);vec2 cell=floor(uv0*grid);vec2 p=(cell+.5)/grid;float val=dot(texture2D(img,p).rgb,vec3(.299,.587,.114));float code=floor(clamp(pow(val,.55)*15.,0.,15.));float mark=texture2D(atlas,vec2((code+fract(uv0.x*grid.x))/16.,fract(uv0.y*grid.y))).a;result=vec3(mark*(.065+.60*sqrt(val)));}
 result=mix(result,vec3(1.),bg*(1.-obj.a));result=pow(clamp(result,0.,1.),vec3(correction.y))*correction.x;vec4 txt=texture2D(overlay,uv0);result=mix(result,txt.rgb,txt.a);gl_FragColor=vec4(result,1.);}`,pu);
  pu.correction=U(new T.Vector2(1,1));const quad=mesh(flat,new T.PlaneGeometry(2,2),post);
 // Thin, self-luminous annulus suspended in a fractured shell of glass.
 const opening=new T.Scene(),openingCam=new T.OrthographicCamera(-540,540,540,-540,.01,2000);openingCam.position.z=650;
 
 
 const op={lobes:U(new Float32Array(45)),inside:U(new Float32Array(7)),outside:U(new Float32Array(7)),time:U(0),spill:U(1),chips:U(1)};
 const openingGlass=shader(`varying vec2 xy;
 void main(){xy=position.xy;float r=length(xy);
 vec3 pos=vec3(xy,27.*exp(-pow((r-267.)/83.,2.)));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
 `varying vec2 xy;uniform float inside[7],outside[7],time,spill,chips;uniform float lobes[45];
 float lighting(int j,float a){int k=5*j;return lobes[k]+lobes[k+1]*cos(a)+lobes[k+2]*sin(a)+lobes[k+3]*cos(2.*a)+lobes[k+4]*sin(2.*a);}
 float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec2 randomPair(vec2 p){return vec2(rnd(p),rnd(p+vec2(43.,71.)));}
 float wrap(float a){return atan(sin(a),cos(a));}
 vec4 fracture(vec2 q){
   vec2 z=q/23.;z+=.19*vec2(sin(q.y*.089+sin(q.x*.031)),cos(q.x*.077+q.y*.026));
   vec2 cell=floor(z),v=fract(z),win=vec2(0.);
   float nearD=9.,nextD=9.;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 k=vec2(float(i),float(j)),d=k+.11+.78*randomPair(cell+k)-v;
    float d2=dot(d,d);if(d2<nearD){nextD=nearD;nearD=d2;win=cell+k;}else nextD=min(nextD,d2);
   }
   float edge=(sqrt(nextD)-sqrt(nearD))*12.;
   float h=rnd(win+5.2);
   float bevel=exp(-edge*edge/(.15+.46*h));
   float reflection=.08+.92*pow(.5+.5*cos(dot(q,vec2(.10,.047))+h*13.),2.);
   return vec4(bevel*reflection*smoothstep(.04,.44,h+.3*sin(q.y*.14+q.x*.047)),exp(-edge*1.4),h,edge);
 }
 // An illuminated bevel consists of two torn lips sharing a corner.
 // Each lip fades before reaching the next facet.
 float lip(vec2 v,float extent,float bend,float width,float tip){
   float u=clamp(v.x/extent,0.,1.);
   float curve=bend*(u*u*.72+u*.28)+sin(u*3.14)*tip;
   float away=length(vec2(v.x-u*extent,v.y-curve));
   float taper=1.-smoothstep(.36,1.,u);
   return exp(-away*away/max(.07,width*width*(.24+.76*taper)))*taper;
 }
 float splinters(vec2 pos,float depth,float frame){
   float clock=frame<1.?frame*.68:(frame<2.?.68+(frame-1.)*1.03:1.71+min(frame-2.,2.)*.15+max(frame-4.,0.)*.060);
   vec2 q=pos+vec2(5.1*sin(pos.y*.039),4.5*sin(pos.x*.035))+clock*vec2(.83*sin(pos.y*.029),.69*cos(pos.x*.016));
   vec2 grid=q/23.,base=floor(grid);float light=0.;
   float cluster=.5+.5*sin(pos.y*.038+1.9*cos(pos.x*.029)+pos.x*.031);
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec2 id=base+vec2(float(i),float(j));
     vec2 offset=(.08+.84*randomPair(id+17.)+id)*23.;
     float h=rnd(id+3.41), tilt=rnd(id+64.);
     vec2 dp=q-offset;float theta=6.283185*tilt+.35*sin(dot(offset,vec2(.013,.019)));
     vec2 n=vec2(cos(theta),sin(theta));vec2 v=vec2(dot(dp,n),dot(dp,vec2(-n.y,n.x)));
     float densityGate=smoothstep(.14,.38,cluster*.47+h*.72);
     float w=.38+.68*rnd(id+76.);
     float longSide=8.+26.*rnd(id+47.9);
     float e1=lip(v,longSide,(h-.43)*9.,w,(tilt-.5)*5.);
     float angle=1.10+1.36*rnd(id-22.);
     vec2 rot=vec2(cos(angle),sin(angle));
     vec2 other=vec2(dot(v,rot),dot(v,vec2(-rot.y,rot.x)));
     float e2=lip(other,4.+16.*tilt,(.52-h)*9.,w*.74,h*2.);
     float phase=(rnd(id+104.)-.50)*3.8+clock*(.48+.62*tilt);
     float flash=exp(-phase*phase/(.16+.35*h));
     float glancing=.15+.60*pow(rnd(id+34.),2.)+.95*flash;
     float fleck=exp(-dot(v,v)/max(.5,3.6*h))*flash;
     float reach=75.+41.*rnd(id+29.);
     light+=densityGate*(max(e1,e2*(.12+.78*tilt))*glancing+.53*fleck)*(1.-smoothstep(reach-16.,reach+5.,depth));
   }return light;
 }
 float innerSpill(float d){
   // A short edge shoulder, wider scattering in the glass, then a dark tail.
   float shoulder=.35*exp(-d/6.8);
   float broad=.57*exp(-d/55.)*(1.-smoothstep(57.,104.,d));
   return shoulder+broad+.048*exp(-d/30.)+.008;
 }

 vec3 fragments(vec2 q,float a,float r){
   // Each polar cell holds an independently oriented sliver. Dispersion separates its two tips.
   vec2 polar=vec2((a+3.141593)*64.,r/14.);
   vec2 base=floor(polar),v=fract(polar);vec3 total=vec3(0.);
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 k=vec2(float(i),float(j)),id=base+k;float h=rnd(id+51.);
    vec2 d=v-k-randomPair(id);d*=vec2(r/64.,14.);
    float axis=d.y+d.x*(h-.5)*1.1;float crosswise=d.x-(h-.5)*.7*d.y;
    float span=1.1+3.2*h;float side=.42+1.1*h;
    float transverse=exp(-crosswise*crosswise/(side*side));
    vec3 spark=exp(-pow(abs(vec3(axis)+vec3(1.64,.0,-2.45))/span,vec3(2.)))*transverse;
    total+=spark*step(.78,h)*(.32+1.05*h)*(.75+.25*sin(time*.14+h*19.));
   }return total;
 }
 void main(){
   float r=length(xy),a=atan(xy.y,xy.x);float ca=cos(a),sa=sin(a);
   float lo=inside[0]+inside[1]*ca+inside[2]*sa+inside[3]*cos(2.*a)+inside[4]*sin(2.*a)+inside[5]*cos(3.*a)+inside[6]*sin(3.*a);
   float hi=outside[0]+outside[1]*ca+outside[2]*sa+outside[3]*cos(2.*a)+outside[4]*sin(2.*a)+outside[5]*cos(3.*a)+outside[6]*sin(3.*a);
   float drift=time*.0045;vec2 q=mat2(cos(drift),-sin(drift),sin(drift),cos(drift))*xy;
   float relief=sin(a*39.+time*.07)*.65+sin(a*94.)*.24;lo+=relief;hi+=.65*relief;
   float dist=max(lo-r,r-hi),core=1.-smoothstep(-1.,2.8,dist);
   float gate=smoothstep(.72,.77,a)* (1.-smoothstep(1.56,1.61,a));
   float surface=(r-lo)/max(4.,hi-lo);
   float grill=gate*smoothstep(.41,.55,surface);
   float slit=smoothstep(.14,.28,fract(a*42.+time*.024))*smoothstep(.025,.10,fract(surface*1.45));
   float emission=core*(1.-grill*(.99-.54*slit));
   // Broad scattered light is weaker than the sharp emitting edge.
   float d=max(dist,0.);float fog=exp(-d/39.)*.31+exp(-d/6.)*.25;
   vec4 crack=fracture(q);float shell=smoothstep(133.,213.,r)*(1.-smoothstep(334.,386.,r+9.*sin(a*17.)));
   float exposure=.52+.48*max(0.,cos(a-2.45));
   float glint=chips*shell*(crack.x*1.23+crack.y*.19)*(.35+.65*exp(-d/72.))*(.67+.45*crack.z)*exposure;
   float bound=smoothstep(141.,185.,r)*(1.-smoothstep(343.,376.,r+sin(17.*a)*6.));
   float haze=(r<lo?.32:.275)*exp(-d/64.)*bound;
   float rough=.81+.28*crack.z+.10*cos(a-2.1)+.042*(rnd(floor(q))-.5);
   float innerLight=r<lo?(.91-.115*sa+.035*ca):.96;
   float field=spill*(fog+haze)*rough*innerLight;
   float spray=smoothstep(hi-12.,hi+40.,r);
   vec4 sliver=fracture(q*2.14+vec2(41.,-58.));
   glint+=chips*shell*spray*sliver.x*(.16+.50*crack.z)*step(.46,crack.z);
   glint*=.76+.35*smoothstep(-.55,.47,cos(q.y*.094+q.x*.041));
   float inGlass=1.-smoothstep(-2.,2.,r-lo);
   if(inGlass>0.){
      float edgeDepth=max(0.,lo-r);
      float uneven=.91+.09*cos(a+1.15)+.055*sin(2.*a-.65)+.030*sin(q.x*.033+1.8*sin(q.y*.031));
      float bodyMix=smoothstep(5.,24.,edgeDepth)*(1.-smoothstep(78.,109.,edgeDepth));
      float flecks=(crack.z-.5)*.36+.21*sin(q.x*.067+1.6*sin(q.y*.042))+.15*(rnd(floor(xy*1.34))-.5);
      float b=clamp(edgeDepth/6.,0.,1.)+clamp((edgeDepth-6.)/10.,0.,1.)+clamp((edgeDepth-16.)/14.,0.,1.)+clamp((edgeDepth-30.)/17.,0.,1.)+clamp((edgeDepth-47.)/17.,0.,1.)+clamp((edgeDepth-64.)/16.,0.,1.)+clamp((edgeDepth-80.)/18.,0.,1.)+clamp((edgeDepth-98.)/17.,0.,1.);
      int k=int(floor(b));float measured=mix(lighting(k,a),lighting(min(8,k+1),a),fract(b));
      float veil=mix(innerSpill(edgeDepth)*uneven,max(0.,measured),.91)*(1.+bodyMix*flecks*.55);
      veil+=bodyMix*.040*exp(-crack.w*.40)*smoothstep(.30,.80,crack.z);
      float spark=splinters(xy+vec2(time*.08,-time*.045),edgeDepth,time);
      field=mix(field,spill*veil,inGlass);
      glint=mix(glint,chips*spark*(.88+.19*cos(a-.62)),inGlass);
      core=1.-smoothstep(-3.6,2.6,dist);
      emission=core*(1.-grill*(.99-.54*slit));
   }
   vec3 c=vec3(field*.985,field,field*1.018)+glint*vec3(1.02,1.,.99);
   float gateShadow=gate*(.25+.75*grill);
   c*=1.-.65*gateShadow*core;c+=emission*vec3(1.,1.,1.);
   float chipped=exp(-pow(abs(wrap(a-.78))/.055,2.))*smoothstep(.56,.63,surface)*(1.-smoothstep(.76,.91,surface));
   c*=1.-chipped*.68;
   float skirt=smoothstep(hi+8.,hi+63.,r)*(1.-smoothstep(333.,445.,r+22.*sa*sa-14.*ca*ca+12.*sin(a*7.)));
   if(r>hi&&chips>.001)c+=fragments(q,atan(q.y,q.x),r)*skirt*.89;
   float ridgeR=354.+8.*sin(19.*a)+4.*sin(47.*a+.3);
   float broken=pow(max(0.,abs(sa)-.46)/.54,3.)*smoothstep(.25,.86,.5+.5*cos(a*91.+sin(a*13.)));
   c+=chips*exp(-pow(abs(r-ridgeR)/5.,2.))*broken*vec3(.71,.69,.65);
   gl_FragColor=vec4(min(c,1.),1.);
 }`,op);
 const glass=mesh(opening,new T.RingGeometry(105,465,256,8),openingGlass);glass.position.y=19;
 const openingTarget=new T.WebGLRenderTarget(size,size),ou={glass:U(openingTarget.texture),labels:U(overlayMap),weight:U(1)};
 const compositeOpening=shader(vs,'varying vec2 uv0;uniform sampler2D glass,labels;uniform float weight;void main(){vec3 c=texture2D(glass,uv0).rgb;vec4 t=texture2D(labels,uv0);gl_FragColor=vec4(mix(c,t.rgb,t.a),weight);}',ou);
 compositeOpening.transparent=true;compositeOpening.depthTest=false;compositeOpening.depthWrite=false;
 function openingPass(f,opts,w){
  const fit=openingFits[f];op.inside.value.set(fit[0]);op.outside.value.set(fit[1]);op.lobes.value.set(spillLobes[f]);op.time.value=f;op.chips.value=+opts.dust;op.spill.value=+opts.glow;
  renderer.setClearColor(0,1);renderer.setRenderTarget(openingTarget);renderer.render(opening,openingCam);
  ou.weight.value=w;quad.material=compositeOpening;renderer.setRenderTarget(null);
  renderer.autoClear=false;renderer.render(flat,flatCam);renderer.autoClear=true;
 }

 function render(f,opts){
 if(f<=7){paintSymbols(f,opts.labels);openingPass(f,opts,1);return;}
 const [sx,sy,dx,dy,gain,gamma]=transforms[f];cam.left=(-1-dx)/sx;cam.right=(1-dx)/sx;cam.bottom=(-1+dy)/sy;cam.top=(1+dy)/sy;cam.updateProjectionMatrix();pu.correction.value.set(gain,gamma);
 const m=measurements[f][1],rot=smooth(31,37,f)-smooth(38,44,f),radial=smooth(52,61,f);
 eye.visible=f<=100;wheel.visible=f>=53&&f<=92;tower.visible=f>=101;frame.visible=f>=87&&f<=100;
 const central=keys(f,[[0,.55],[7,.55],[15,.606],[31,.628],[37,.69],[44,.72],[53,.67],[61,.278],[67,.228],[86,.221],[92,.148]]);
 eu.radius.value=central;eu.hole.value=f<=31?m[3]/1080:keys(f,[[31,.151],[32,.038],[36,.256],[39,.28],[42,.24],[49,.21],[53,.19],[61,.064],[68,.044],[86,.064],[92,.07]]);
 const reflectance=lightFit[f]||lightFit[f<61?43:65];eu.coeff.value.set(reflectance);eu.fit.value=f<=47||f>=61?.94:.6;eu.detail.value=smooth(6,15,f);eu.dome.value=.02+.21*smooth(8,27,f)+.12*rot;eu.turn.value=f*.0009+.11*smooth(31,42,f);
 eu.cyan.value=(f>=44&&f<=51)?.93:(f>=86?.65:0);
 eye.position.set(-.009,.029,0);housing.position.x=-.009;housing.position.y=.029;
 sleeve.visible=f>=32&&f<=47;sleeve.scale.set(eu.hole.value,.22,eu.hole.value);sleeve.position.z=eu.dome.value-.11;
 drum.visible=f>=32&&f<=42;drum.position.set(-.009,.029,.46);drum.rotation.y=keys(f,[[32,0],[35,.14],[37,1.26],[40,1.43],[42,1.55]]);drum.scale.setScalar(keys(f,[[32,.42],[36,1.35],[40,1.35],[43,0]]));
 eye.rotation.set(.02*rot,.15*rot,.012*Math.sin(f*.15),'YXZ');
 housing.visible=f>=30&&f<59;hu.hole.value=central*.68;hu.radius.value=central*1.007;hu.dome.value=.105;hu.detail.value=1.;hu.turn.value=-f*.0011;hu.cyan.value=eu.cyan.value*.4;housing.rotation.z=f*.003;
 etched.visible=f>=8&&f<=86;etched.scale.setScalar(central);etched.position.z=.035;etched.rotation.z=f*.002;
 dust.visible=opts.dust&&f<60;dust.scale.setScalar(central/.535);dust.rotation.z=f*.0015;
 bearings.visible=f>=61&&f<=89;bearings.scale.setScalar(central);bearings.position.set(-.008,.031,.39);
 bladeMat.uniforms.flash.value=(1.-smooth(61,65,f))+smooth(84,88,f);
 if(wheel.visible){const rods=rodTracks[f]||[];blades.count=rods.length;
 for(let j=0;j<rods.length;j++){const [x1,y1,x2,y2,w]=rods[j];const dx=x2-x1,dy=y1-y2;
 dummy.position.set((x1-540)/540,(540-y1)/540,-.01);dummy.rotation.set(0,0,Math.atan2(-dx,dy));
 dummy.scale.set(w/540*1.02,Math.hypot(dx,dy)/540,.026);dummy.updateMatrix();blades.setMatrixAt(j,dummy.matrix)}blades.instanceMatrix.needsUpdate=true}
 frame.scale.setScalar(keys(f,[[87,.82],[90,1],[100,1.08]]));frame.rotation.z=.04*Math.sin(f*.22);
 const rise=smooth(102,114,f),stack=smooth(115,120,f),settle=smooth(130,137,f);
 if(tower.visible){const baseWidth=.58+.10*rise+.17*stack;const height=.105+.13*rise+.54*stack;
 tower.rotation.order='XYZ';tower.rotation.set(.33+.08*(1.-stack),keys(f,[[101,.65],[109,.8],[115,.8],[120,.04],[129,.04],[137,.785],[144,.785]]),.032*(1.-settle)*Math.sin(f*.15));
 tower.position.y=keys(f,[[101,-.05],[115,-.12],[121,-.33],[144,-.33]]);
 slabs.forEach((o,j)=>{const t=j/8,appear=j<2?1:smooth(114+j*.28,117+j*.28,f);o.visible=appear>.005;const w=baseWidth*(1.-t*.78);o.scale.set(w,.046+.021*stack,w);o.position.y=t*height*appear; if(j===1&&!stack){o.scale.x=o.scale.z=w*.7;o.position.y=.15;} if(j===0)o.position.y=0});
 if(f>=118){const mix=smooth(129,137,f);const tilt=.395;const widths=[.845,.81,.735,.675,.593,.505,.407,.339,.235];
 const finalY=[808,772,698,657,578,512,451,420,363],flatY=[763,718,677,647,589,527,481,465,445];
 tower.rotation.x=tilt;tower.position.set(-.009,0,0);
 const ry=tower.rotation.y;slabs.forEach((o,j)=>{const w=widths[j],dep=(Math.abs(Math.sin(ry))+Math.abs(Math.cos(ry)))*w*.5;
 let fy=flatY[j]+(finalY[j]-flatY[j])*mix + (1.-mix)*Math.max(0,129-f)*1.9;
 const thick=(j===1||j===2||j===7?.030:.065);o.scale.set(w,thick,w);o.position.y=((540-fy)/540+dep*Math.sin(tilt))/Math.cos(tilt)-thick*.24;
 o.visible=true;});cap.position.y=slabs[8].position.y+.11; }else{cap.position.y=Math.max(.235,height+.08);}cap.scale.set(.197,.145+.055*rise,.197);cap.rotation.y=.05*f*(1.-stack);if(f<=115){tower.rotation.x=.55;tower.position.y-=.05;cap.scale.x=cap.scale.z=.257;}tu.early.value=1.-smooth(115,120,f);tu.aqua.value=f>=130&&f<=139?.87:.06}
 linkLines.visible=opts.labels&&!(f>=48&&f<=60);if(linkLines.visible)locators(f);
 paintSymbols(f,opts.labels);
 pu.tone.value=calibration[f]?.[0]??1;pu.lift.value=calibration[f]?.[1]??1;pu.f.value=f;if(f===50||f===51)pu.shift.value.set(glitchKeys[f-50]);pu.ghost.value=opts.glow?1:0;pu.dark.value=((f>=48&&f<=49)||(f>=52&&f<=60))?1:0;
 const burst=(f>=44&&f<=53)||(f>=130&&f<=133);pu.glitch.value=burst?Math.min(.135,.035+m[2]*.005):0;
 pu.wipe.value=f>=66&&f<=92?(48+(f-67)*76.45)/1080:-2;
 pu.aqua.value=f>=130&&f<=133?1:0;
 pu.gain.value=pu.dark.value?Math.max(.7,m[0]/4.5):f>=66&&f<=92?1:Math.max(.81,Math.min(1.26,.85+m[1]*.033));
 renderer.setClearColor(0x000000,0);renderer.setRenderTarget(rt);renderer.render(scene,cam);
 quad.material=blur;bu.img.value=rt.texture;bu.dir.value.set(.0042,0);renderer.setRenderTarget(blurA);renderer.render(flat,flatCam);
 bu.img.value=blurA.texture;bu.dir.value.set(0,.0042);renderer.setRenderTarget(blurB);renderer.render(flat,flatCam);
 quad.material=post;renderer.setRenderTarget(null);renderer.render(flat,flatCam);if(f<11)openingPass(f,opts,1.-smooth(7,10.3,f));
 }
 const resize=new ResizeObserver(()=>{
   const next=displaySize();
   if(next===size)return;
   size=next;
   renderer.setSize(size,size,false);
   rt.setSize(size,size);
   openingTarget.setSize(size,size);
 });
 resize.observe(canvas);
 return render;
}
