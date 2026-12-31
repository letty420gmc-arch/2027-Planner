// Renders every picture in assets/ from the shaders beside this file.  Usage: node art/render.js [name...]
const {chromium}=require('playwright'),fs=require('fs'),P=__dirname,O=P+'/../assets/';
const only=process.argv.slice(2),want=n=>!only.length||only.some(o=>n.startsWith(o));
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
p.on('console',m=>console.log(m.text()));
await p.setContent('<canvas></canvas>');
const shot=async(name,file,w,h,uni={},aa=1,type='image/webp',q=.9)=>{if(!want(name))return;
 const d=await p.evaluate(async({src,w,h,uni,aa,type,q})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('webgl',{premultipliedAlpha:true,preserveDrawingBuffer:true});
  const pr=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[g.FRAGMENT_SHADER,src]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))console.log(g.getShaderInfoLog(x));g.attachShader(pr,x);}
  g.linkProgram(pr);g.useProgram(pr);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(pr,0,'a');g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  g.viewport(0,0,w,h);const L=n=>g.getUniformLocation(pr,n);g.uniform2f(L('R'),w,h);for(const k in uni)g.uniform1f(L(k),uni[k]);
  const acc=new Float32Array(w*h*4),px=new Uint8Array(w*h*4);
  for(let i=0;i<aa*aa;i++){g.uniform2f(L('J'),(i%aa+.5)/aa-.5,(Math.floor(i/aa)+.5)/aa-.5);g.enable(g.SCISSOR_TEST);for(let y=0;y<h;y+=128){g.scissor(0,y,w,128);g.drawArrays(g.TRIANGLES,0,3);g.finish();}g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);for(let k=0;k<px.length;k++)acc[k]+=px[k];}
  const o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d'),im=x.createImageData(w,h);const N=aa*aa;
  for(let y=0;y<h;y++)for(let X=0;X<w;X++){const s=((h-1-y)*w+X)*4,t=(y*w+X)*4,a=acc[s+3]/N;for(let k=0;k<3;k++)im.data[t+k]=a?acc[s+k]/N*255/a:0;im.data[t+3]=a;}
  x.putImageData(im,0,0);return o.toDataURL(type,q);},{src:file==='sky'?fs.readFileSync(P+'/../js/sky-shader.js','utf8').split('`')[1]:fs.readFileSync(P+'/'+file+'.glsl','utf8'),w,h,uni,aa,type,q});
 const ext=type.split('/')[1].replace('jpeg','jpg');fs.writeFileSync(O+name+'.'+ext,Buffer.from(d.split(',')[1],'base64'));console.log(name,fs.statSync(O+name+'.'+ext).size);};
await shot('sky','sky',1280,800,{T:0},1,'image/jpeg',.86);
await shot('mountain','mountain',2400,1500,{},1,'image/webp',.82);
const g=['chest','shoulders','triceps','biceps','core','back','glutes','quads','hamstrings','calves','forearms'];
for(const[s,B]of[['front',0],['back',1]]){await shot('body-'+s,'body',520,1040,{BACK:B,G:-1},2);for(let i=0;i<g.length;i++)await shot(`body-${s}-${g[i]}`,'body',520,1040,{BACK:B,G:i+1},2,'image/webp',.8);}
const it=['scoop','softgel','goldcaps','whitecaps','capsule','tablet'];for(let i=0;i<it.length;i++)await shot('pill-'+it[i],'items',176,176,{K:i},3);
await b.close()})()
