// Genera salida/*.pdf (A5 real). Editar datos.json y correr: npm install && npm run build
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'datos.json'),'utf8'));
const font=(pkg,fam,w,st='normal')=>{const b=fs.readFileSync(path.join(__dirname,`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-${st}.woff2`)).toString('base64');
  return `@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${b})}`};
const FONTS=[font('italiana','Italiana',400),font('jost','Jost',400),font('jost','Jost',500),font('montserrat','Montserrat',400),font('montserrat','Montserrat',500),
  font('bodoni-moda','Bodoni',400),font('bodoni-moda','Bodoni',400,'italic'),font('dm-sans','DM',400),font('dm-sans','DM',500),font('fraunces','Fraunces',400),font('fraunces','Fraunces',400,'italic')].join('');
const ROJO='#9F2236';
const n=x=>(+x).toFixed(2);
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ---- formas (radio aprox. 1, centradas en 0,0)
const starPts=(k=5,inn=.42)=>[...Array(k*2)].map((_,i)=>{const r=i%2?inn:1,a=-Math.PI/2+i*Math.PI/k;return[r*Math.cos(a),r*Math.sin(a)]});
const heartPts=()=>[...Array(120)].map((_,i)=>{const t=i/120*2*Math.PI;return[16*Math.sin(t)**3/16.5,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/16.5]});
const PTS={estrella:starPts(),corazon:heartPts()};
const shape=(k,x,y,s,rot=0)=>{const c=Math.cos(rot),q=Math.sin(rot);return'M'+PTS[k].map(([a,b])=>n(x+s*(a*c-b*q))+' '+n(y+s*(a*q+b*c))).join('L')+'Z'};
// distancia del centro al borde en un ángulo
const edge=(k,a)=>{const P=PTS[k],dx=Math.cos(a),dy=Math.sin(a);let best=0;for(let i=0;i<P.length;i++){const[p,q]=P[i],[r,s]=P[(i+1)%P.length],ex=r-p,ey=s-q,den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;
  const t=(p*ey-q*ex)/den,u=(p*dy-q*dx)/den;if(t>0&&u>=-1e-6&&u<=1+1e-6)best=Math.max(best,t)}return best};

// ---- logo real, vectorizado del vale 2025; (x,y)=centro superior, w=ancho en mm
const LG=JSON.parse(fs.readFileSync(path.join(__dirname,'logo.json'),'utf8'));
const logo=(x,y,w,ink)=>{const[a,b,c]=LG.box,s=w/(c-a);return`<path transform="translate(${x-w/2} ${y}) scale(${s.toFixed(5)}) translate(${-a} ${-b})" fill="${ink}" fill-rule="evenodd" d="${LG.d}"/>`};
const V=D.vale, linea=(t,v)=>`<span class="ln">${t} ${v?`<b>${v}</b>`:'<i></i>'}</span>`;
const datosVale=()=>`<div class="ctl">${linea('N.º',V.numero)}${linea('Vence',V.vence)}</div>`;
const corteH=y=>`<path d="M0 ${y}H148" stroke="#8a8080" stroke-width=".25" stroke-dasharray="1.6 1.2"/>`;
const svg=(w,h,b)=>`<svg class="bg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm">${b}</svg>`;
const firmas=()=>`<div class="firmas">${D.firmas.map(f=>`<div>${f}</div>`).join('')}</div>`;

// ================= 1 · EL VESTIDO: la falda es el diploma y su volante es el vale
function vestido(k,p){
  const C={estrella:{ln:'#B08A45',fill:'#FBF5E8',ink:'#4A3029',body:'#EBD9B2',mot:'#7A5C22'},corazon:{ln:'#B9606C',fill:'#FDF1F0',ink:'#7A1A2B',body:'#F0C4C4',mot:'#8F3F4C'}}[k];
  const cx=74,wy=46,hy=202,cut=160;
  const side=(t)=>{const e=Math.abs(t);return`M${n(cx+7*t)} ${wy}C${n(cx+36*t)} ${n(wy+6+4*(1-e))} ${n(cx+62*t)} ${wy+42} ${n(cx+64*t)} ${n(hy-4*e*e)}`};
  let lines='';for(let i=-46;i<=46;i++){const t=Math.sign(i)*Math.pow(Math.abs(i)/46,.8);lines+=`<path d="${side(t)}" stroke-width="${n(i%4?.13:.26)}"/>`}
  let hem='';const N=16;for(let i=0;i<N;i++){const x0=10+128*i/N,x1=10+128*(i+1)/N,yy=x=>hy-4*((x-cx)/64)**2;hem+=`Q${n((x0+x1)/2)} ${n(yy((x0+x1)/2)+4.6)} ${n(x1)} ${n(yy(x1))}`}
  const outline=side(-1)+hem+`C${cx+62} ${wy+42} ${cx+36} ${wy+6} ${cx+7} ${wy}Z`;
  seed=11;let sp='',placed=[];for(let g=0;g<6000&&placed.length<60;g++){const y=84+rnd()*114,x=12+rnd()*124,dx=Math.abs(x-cx),half=64*Math.pow(Math.min(1,(y-wy)/90),.55)-4;
    if(dx>half||(dx<52&&y<194)||Math.abs(y-cut)<3||(y>cut&&dx<56&&y<194))continue;if(placed.some(([a,b])=>Math.hypot(a-x,b-y)<4.6))continue;placed.push([x,y]);sp+=`<path d="${shape(k,x,y,.7+rnd()*.9,(rnd()-.5)*.7)}"/>`}
  const bod=`M${cx-7} ${wy}C${cx-8.5} ${wy-8} ${cx-12} ${wy-11} ${cx-11.5} ${wy-18}C${cx-9} ${wy-24} ${cx-3} ${wy-22.5} ${cx} ${wy-17.8}C${cx+3} ${wy-22.5} ${cx+9} ${wy-24} ${cx+11.5} ${wy-18}C${cx+12} ${wy-11} ${cx+8.5} ${wy-8} ${cx+7} ${wy}Q${cx} ${wy+2.2} ${cx-7} ${wy}Z`;
  let bon='';for(const t of[-.66,-.33,0,.33,.66])bon+=`<path d="M${n(cx+7*t)} ${wy+1}C${n(cx+8.5*t)} ${wy-8} ${n(cx+12*t)} ${wy-11} ${n(cx+10.6*t)} ${n(wy-(t?21:17.8))}"/>`;
  return{w:148,h:210,css:`body{font-family:Jost;color:${C.ink};text-align:center}
  .t{top:74mm;font:400 10.2mm/1 Italiana}.m{top:85.5mm;font-size:3.4mm;color:${C.mot}}
  .a{top:92.8mm;font-size:3.3mm}.n{top:98.5mm;left:27mm;right:27mm;font:400 10mm/1.2 Italiana}
  .x{top:${k=='corazon'?'112':'113'}mm;left:${k=='corazon'?'25':'27'}mm;right:${k=='corazon'?'25':'27'}mm;font-size:3.55mm;line-height:1.42;text-wrap:balance}.f{top:${k=='corazon'?'138.5':'135.5'}mm;font-size:3.3mm}
  .firmas{top:150mm;left:48mm;right:48mm;font-size:3.1mm}
  .v{top:164mm;left:21mm;right:21mm;display:flex;align-items:center;gap:5mm;height:29mm;text-align:left}
  .val{font:400 15.5mm/1 Jost;letter-spacing:-.4mm;color:${C.ink};white-space:nowrap;padding-top:7mm}.det{flex:1;font-size:3.15mm;line-height:1.4}.det h3{font:500 4.1mm/1.25 Jost}`,
  html:svg(148,210,`<defs><radialGradient id="g"><stop offset="0" stop-color="#000"/><stop offset=".78" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><mask id="k" maskUnits="userSpaceOnUse" x="0" y="0" width="148" height="210"><rect width="148" height="210" fill="#fff"/><g fill="url(#g)"><ellipse cx="74" cy="118" rx="56" ry="50"/><ellipse cx="74" cy="79" rx="47" ry="13"/><ellipse cx="74" cy="146" rx="58" ry="17"/><ellipse cx="74" cy="178" rx="72" ry="21"/><ellipse cx="74" cy="178" rx="68" ry="20"/></g></mask></defs>
   <path d="${outline}" fill="${C.fill}"/><g mask="url(#k)" fill="none" stroke="${C.ln}">${lines}</g>
   <path d="${outline}" fill="none" stroke="${C.ln}" stroke-width=".35"/><g fill="${C.ln}">${sp}</g>
   <path d="${bod}" fill="${C.body}" stroke="${C.ln}" stroke-width=".35"/><g fill="none" stroke="${C.ln}" stroke-width=".2">${bon}</g>
   <path d="${shape(k,cx,wy,3.4)}" fill="${C.ink}"/>${logo(cx,9,27,ROJO)}${logo(37.5,168,21,ROJO)}${corteH(cut)}`)+
   `<div class="t">${p.titulo}</div><div class="m">${p.motivo}</div><div class="a">Reconocimiento 2026 para</div><div class="n fit">${p.nombre}</div><div class="x">${p.texto}</div><div class="f">${D.fecha}</div>${firmas()}
   <div class="v"><div class="val">${V.valor}</div><div class="det"><h3>${V.titulo}</h3>${p.titulo} 2026: ${p.nombre}<br>${V.condicion}${datosVale()}</div></div>`}}

// ================= 2 · DESTELLO: panel oscuro con rayos; talón con bloque de valor
function destello(k,p){
  const C={estrella:{bg:'#38272A'},corazon:{bg:'#7E1828'}}[k],au='#E8CB8C',iv='#FDF7EA',cx=74,cy=k=='estrella'?46:43,S=12.5,cut=161;
  const N=150;let r='';for(let i=0;i<N;i++){const a=-Math.PI/2+i/N*2*Math.PI,e=edge(k,a)*S,long=i%6==0?1.0:i%2?.55:.72;
    const r1=e+(k=='corazon'&&i==0?5:2.3),r2=e*1.25+5+12.5*long*(.55+.45*e/S);r+=`<path d="M${n(cx+r1*Math.cos(a))} ${n(cy+r1*Math.sin(a))}L${n(cx+r2*Math.cos(a))} ${n(cy+r2*Math.sin(a))}" stroke-width="${i%6?.18:.34}"/>`}
  return{w:148,h:210,css:`body{font-family:Montserrat;color:${iv};text-align:center}
  .t{top:77mm;font:italic 400 11.4mm/1.1 Bodoni;color:${au}}.m{top:91mm;font-size:3.1mm}
  .n{top:98mm;left:17mm;right:17mm;font:400 9mm/1.2 Bodoni}.x{top:${k=='corazon'?'111.5':'112.5'}mm;left:${k=='corazon'?'16':'24'}mm;right:${k=='corazon'?'16':'24'}mm;font-size:3.1mm;line-height:1.5;text-wrap:balance}
  .f{top:${k=='corazon'?'133':'130.5'}mm;font-size:2.9mm}.firmas{top:151mm;left:48mm;right:48mm;font-size:2.9mm;color:${C.bg}}
  .v{top:167mm;left:6mm;right:6mm;height:37mm;display:flex;color:${C.bg};text-align:left;border:.35mm solid ${C.bg}}
  .val{width:58mm;background:${C.bg};color:${au};font:400 16mm/1 Bodoni;display:flex;flex-direction:column;gap:2mm;align-items:center;justify-content:center}
  .det{flex:1;padding:0 6mm;font-size:2.85mm;line-height:1.5;display:flex;flex-direction:column;justify-content:center}.det h3{font:italic 400 5.4mm/1.35 Bodoni}`,
  html:svg(148,210,`<rect x="6" y="6" width="136" height="${k=='corazon'?'134':'131'}" fill="${C.bg}"/><g stroke="${au}" stroke-linecap="round">${r}</g><path d="${shape(k,cx,cy,S)}" fill="${au}"/>
   <text x="${cx}" y="${cy+1.3}" text-anchor="middle" font-family="Bodoni" font-size="${k=='estrella'?3.5:4.6}" fill="${C.bg}">2026</text>${logo(24,12,24,iv)}${corteH(cut)}`)+
   `<div class="t">${p.titulo}</div><div class="m">${p.motivo}</div><div class="n fit">${p.nombre}</div><div class="x">${p.texto}</div><div class="f">${D.fecha}</div>${firmas()}
   <div class="v"><div class="val"><svg viewBox="0 0 24 6" style="width:24mm;height:6mm">${logo(12,0,24,iv)}</svg>${V.valor}</div><div class="det"><h3>${V.titulo}</h3><div>${p.titulo} 2026<br>${p.nombre}<br>${V.condicion}</div>${datosVale()}</div></div>`}}

// ================= 3 · BORDADO: horizontal, el hilo cose el diploma con el vale
function bordado(k,p){
  const C={estrella:{pan:'#F6ECD6',th:'#A87B2C',hi:'#D2AC62',tx:'#7D5815'},corazon:{pan:'#F6DDD8',th:'#9F2236',hi:'#CE6274',tx:'#9F2236'}}[k],ink='#2E2422',cx=31,cy=58,S=17.5,cut=151;
  const P=PTS[k].map(([a,b])=>[cx+S*a,cy+S*b]);seed=5;
  let st='';const ang=-.5,c=Math.cos(ang),q=Math.sin(ang);for(let d=-24;d<=24;d+=.46){const hits=[];for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],f=([x,y])=>-(x-cx)*q+(y-cy)*c-d,a=f(A),b=f(B);if(a*b<0){const t=a/(a-b),x=A[0]+t*(B[0]-A[0]),y=A[1]+t*(B[1]-A[1]);hits.push([(x-cx)*c+(y-cy)*q,x,y])}}
    hits.sort((a,b)=>a[0]-b[0]);for(let i=0;i+1<hits.length;i+=2){const j=()=>(rnd()-.5)*.4,[,x1,y1]=hits[i],[,x2,y2]=hits[i+1];st+=`<path d="M${n(x1+j())} ${n(y1+j()*.5)}L${n(x2+j())} ${n(y2+j()*.5)}" stroke="${rnd()<.3?C.hi:C.th}"/>`}}
  const [ex,ey]=k=='estrella'?[cx+S*.588,cy+S*.809]:[cx,cy+S*.86];
  const hilo=`M${n(ex)} ${n(ey)}C${k=='estrella'?'43 88 50 92 54 84C57 78 58 74 64 74':'33 91 46 92 51 84C55 77.6 57 74 64 74'}C90 74 125 75.4 187 73.6`;
  return{w:210,h:148,css:`body{font-family:DM;color:${ink}}
  .t{left:64mm;right:62mm;top:17mm;font:400 10.4mm/1.05 Fraunces;color:${C.tx}}.m{left:64mm;top:31mm;font-size:3.5mm}
  .a{left:64mm;top:51.5mm;font-size:3.4mm}.n{left:64mm;right:63mm;top:57mm;font:italic 400 9.4mm/1.25 Fraunces}
  .x{left:64mm;right:64mm;top:80.5mm;font-size:3.45mm;line-height:1.48}.f{left:64mm;top:${k=='corazon'?'116':'109'}mm;font-size:3.3mm}
  .firmas{top:131mm;left:64mm;right:92mm;font-size:3.1mm}
  .v{left:157mm;right:7mm;top:17mm;bottom:9mm;font-size:3.1mm;line-height:1.45}
  .v h3{position:absolute;top:13.5mm;font:400 5.4mm/1.2 Fraunces;color:${C.tx}}.val{position:absolute;top:33mm;font:400 17mm/1.1 Fraunces;color:${C.tx}}.det{position:absolute;top:65mm;left:0;right:0}.ctl{flex-direction:column;gap:3.5mm!important;margin-top:6mm!important}`,
  html:svg(210,148,`<rect x="6" y="6" width="50" height="136" fill="${C.pan}"/>
   <path d="${shape(k,cx,cy,S*1.18)}" fill="none" stroke="${C.th}" stroke-width=".4" stroke-dasharray="1.7 1.15" stroke-linecap="round"/>
   <g stroke-width=".5" stroke-linecap="round">${st}</g>
   <path d="M${cut} 0V148" stroke="#8a8080" stroke-width=".25" stroke-dasharray="1.6 1.2"/>
   <path d="${hilo}" fill="none" stroke="${C.th}" stroke-width=".5" stroke-linecap="round"/>
   <g transform="translate(186.6 73.6) rotate(-3) scale(.88)"><path d="M0 0C0-.95 2-.95 4-.8L19 0 4 .8C2 .95 0 .95 0 0Z" fill="#8C8F98"/><path d="M1 0H3.6" stroke="#fff" stroke-width=".5" stroke-linecap="round"/></g>
   ${logo(cx,119,32,ROJO)}${logo(170,18,26,ROJO)}`)+
   `<div class="t">${p.titulo}</div><div class="m">${p.motivo}, 2026</div><div class="a">Para</div><div class="n fit">${p.nombre}</div><div class="x">${p.texto}</div><div class="f">${D.fecha}</div>${firmas()}
   <div class="v"><h3>${V.titulo}</h3><div class="val">${V.valor}</div><div class="det">${p.titulo} 2026<br>${p.nombre}<br><br>${V.condicion}${datosVale()}</div></div>`}}

const OPC={'1-vestido':vestido,'2-destello':destello,'3-bordado':bordado};
(async()=>{const out=path.join(__dirname,'salida');fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(),pg=await b.newPage();
 for(const[o,fn]of Object.entries(OPC)){let pages='',dim;
  // un PDF por opción, una página por premio (iframes no: se generan y se unen como secciones)
  for(const[k,p]of Object.entries(D.premios)){const r=fn(k,p);dim=r;const scope=`.${k}`;
    const css=r.css.replace(/body>div/g,'&>div').replace(/body\{/g,'&{');
    pages+=`<style>${scope}{${css}}</style><section class="${k}">${r.html.replace(/id="(g|k)"/g,`id="$1${k}"`).replace(/url\(#(g|k)\)/g,`url(#$1${k})`)}</section>`}
  await pg.setContent(`<!doctype html><html lang="es"><meta charset="utf-8"><style>${FONTS}@page{size:${dim.w}mm ${dim.h}mm;margin:0}*{box-sizing:border-box;margin:0}body{margin:0;-webkit-print-color-adjust:exact}
   section{position:relative;width:${dim.w}mm;height:${dim.h}mm;overflow:hidden;break-after:page}section:last-child{break-after:auto}
   section>div{position:absolute;left:14mm;right:14mm}.bg{position:absolute;inset:0;display:block}.fit{white-space:nowrap}
   .ctl{display:flex;gap:4mm;margin-top:2.6mm}.ln{display:flex;align-items:flex-end;flex:1;gap:1mm;white-space:nowrap}.ln i{flex:1;border-bottom:.2mm solid currentColor}.ln b{font-weight:500}
   .firmas{display:flex;text-align:center}.firmas div{flex:1;border-top:.25mm solid currentColor;padding-top:1.2mm}</style>${pages}</html>`);
  await pg.evaluate(async()=>{await document.fonts.ready;for(const e of document.querySelectorAll('.fit')){let s=parseFloat(getComputedStyle(e).fontSize);while(e.scrollWidth>e.clientWidth&&s>12)e.style.fontSize=(s-=.5)+'px'}});
  await pg.pdf({path:path.join(out,`opcion-${o}.pdf`),preferCSSPageSize:true,printBackground:true});}
 await b.close()})();
