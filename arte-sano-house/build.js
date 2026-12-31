// wraps each src/NN.html (first line = JSON meta) with the shared head, nav and footer
const fs=require('fs'),p=require('path'),S=p.join(__dirname,'src'),O=p.join(__dirname,'site');
for(const f of fs.readdirSync(S).filter(f=>/^\d\d\.html$/.test(f))){
 const raw=fs.readFileSync(p.join(S,f),'utf8'),i=raw.indexOf('\n'),m=JSON.parse(raw.slice(0,i));let b=raw.slice(i+1);
 const st=b.match(/<style>[\s\S]*?<\/style>/)[0];b=b.replace(st,'');const logo=m.logo||'crema';
 const nav=`<a class="skip" href="#carta">Ir a la carta</a>\n<nav class="nav" aria-label="Principal"><a class="brand" href="#top"><img src="img/logo-${logo}.svg" alt=""><span>Arte Sano House</span></a><div class="links">${m.nav.map(([t,h])=>`<a href="#${h}">${t}</a>`).join('')}</div><button class="btn navb" data-open-book="">Reservar</button></nav>`;
 const foot=`<footer class="foot"><div class="fg"><img src="img/logo-${m.flogo||logo}.svg" alt="Arte Sano House, desde 2024" class="fl" width="190" height="190"><div><h2>${m.bye}</h2><div class="fa"><button class="btn" data-open-book="">Reservar mesa</button><button class="btn alt" data-talk="">Hablar con Sana</button></div></div><div><ul data-places></ul><ul><li data-hours></li><li><a data-ig href="#">@artesano_house</a></li><li><a data-wa="Hola Arte Sano House" href="#">WhatsApp +591 62051059</a></li></ul></div></div><p class="fn">Maqueta de diseño. Fotos y videos del Instagram de la casa y de creadores invitados; platos y precios leídos de la carta del local. Lo que dice “a confirmar” no estaba publicado.</p></footer>`;
 b=b.replace('<!--nav-->',nav).replace('<!--foot-->',foot);
 fs.writeFileSync(p.join(O,f),`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${m.title}</title>
<meta name="claude:search" content="${m.search}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${m.theme}">
<link rel="icon" href="img/logo-negro.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${m.fonts.map(x=>'family='+x).join('&')}&display=swap">
<link rel="stylesheet" href="js/core.css">
<style>
.nav{position:fixed;z-index:50;left:0;right:0;top:0;display:flex;align-items:center;gap:28px;padding:max(14px,env(safe-area-inset-top)) max(20px,3vw) 14px}
.nav .links{margin-left:auto;display:flex;gap:26px}.nav .links a{text-decoration:none;font-weight:600;padding:12px 0}.nav .links a:hover{text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:2px}.nav .btn{min-height:46px;padding:0 22px}
.nav{transition:transform .35s cubic-bezier(.3,0,.1,1),background .25s}.nav.up:not(:focus-within){transform:translateY(-105%)}.nav.solid{background:var(--navbg,#141110)}
@media(max-width:820px){.nav .links{display:none}.nav .btn{margin-left:auto}}
.wrap{padding-inline:max(20px,5vw);max-width:1480px;margin-inline:auto}.sec{padding-block:clamp(72px,10vw,150px)}
.big{font-family:var(--fd);font-weight:var(--fw,800);line-height:.95;font-size:clamp(42px,7vw,112px);letter-spacing:var(--ls,-.01em)}
.foot{padding:clamp(56px,8vw,110px) max(20px,5vw) 110px;background:var(--fbg,var(--ink));color:var(--fink,var(--bg));--btn:var(--fink,var(--bg));--btnink:var(--fbg,var(--ink));position:relative}
.fg{display:grid;grid-template-columns:auto 1fr auto;gap:clamp(28px,5vw,80px);align-items:center;max-width:1380px;margin:auto}.foot h2{font-family:var(--fd);font-weight:var(--fw,800);font-size:clamp(34px,4.6vw,70px);line-height:1;letter-spacing:var(--ls,-.01em)}.fa{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}.foot li a,.foot li{line-height:2.5}.fn{max-width:1380px;margin:46px auto 0;font-size:14px;opacity:.78}
@media(max-width:900px){.fg{grid-template-columns:1fr}.fl{width:130px;height:130px}}
</style>
${st}
</head>
<body id="top">
<script src="lib/gsap.min.js"></script><script src="lib/ScrollTrigger.min.js"></script><script src="lib/Draggable.min.js"></script><script src="lib/lenis.min.js"></script>
${b.replace('<!--core-->','<script src="js/core.js"></script>')}
</body>
</html>`);console.log(f)}
