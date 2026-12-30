// Genera salida/*.pdf (A5 real). Editar datos.json y correr: npm install && npm run build
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'datos.json'),'utf8'));
const font=(pkg,fam,w,st='normal')=>{const b=fs.readFileSync(path.join(__dirname,`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-${st}.woff2`)).toString('base64');
  return `@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${b})}`};
const FONTS=[font('italiana','Italiana',400),font('jost','Jost',400),font('jost','Jost',500),font('montserrat','Montserrat',400),font('montserrat','Montserrat',500),
  font('bodoni-moda','Bodoni',400),font('bodoni-moda','Bodoni',400,'italic'),font('dm-sans','DM',400),font('dm-sans','DM',500),font('fraunces','Fraunces',400),font('fraunces','Fraunces',400,'italic')].join('');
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

// ---- logo redibujado; ancho del texto ~ w mm
const logo=(x,y,w,ink,gold)=>{const s=w/85;const ray=(a,r1,r2)=>{const c=Math.cos(a),q=Math.sin(a),h=.45;return`<path d="M${n(r1*c-h*q)} ${n(r1*q+h*c)}L${n(r2*c)} ${n(r2*q)}L${n(r1*c+h*q)} ${n(r1*q-h*c)}Z"/>`};
  const R=[[-90,10,25],[-66,13,19],[-114,13,19],[-45,12,22],[-135,12,22],[-22,11,19],[-158,11,19],[0,11.5,22],[180,11.5,22],[29,12.5,18.5],[151,12.5,18.5]].map(([d,a,b])=>ray(d*Math.PI/180,a,b)).join('');
  return`<g transform="translate(${x} ${y}) scale(${n(s*100)/100})"><g transform="translate(0 25)" fill="${ink}">${R}
  <path d="M-23 15.5Q-12 7.5-2 10.4L-2.4 11.6Q-11 9.8-23 15.5Z"/><path d="M23 15.5Q12 7.5 2 10.4L2.4 11.6Q11 9.8 23 15.5Z"/>
  <path fill="${gold}" d="M0-9.5Q1.2-5.4 3-4L8.6.6 2.6.3Q2.6 7 0 12Q-2.6 7-2.6.3L-8.6.6-3-4Q-1.2-5.4 0-9.5Z"/></g>
  <text x="0" y="58" text-anchor="middle" font-family="Montserrat" font-weight="500" font-size="21.5" textLength="85" fill="${ink}">NATIGU</text></g>`};
const svg=(w,h,b)=>`<svg class="bg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm">${b}</svg>`;
const firmas=()=>`<div class="firmas">${D.firmas.map(f=>`<div>${f}</div>`).join('')}</div>`;

// ================= 1 · EL VESTIDO: el diploma es la falda
function vestido(k,p){
  const C={estrella:{ln:'#B08A45',fill:'#FBF5E8',ink:'#1F2F4F',body:'#EBD9B2'},corazon:{ln:'#B9606C',fill:'#FDF1F0',ink:'#6B1F33',body:'#F0C4C4'}}[k];
  const W=148,cx=74,wy=57,hy=197;
  const side=(t)=>{const e=Math.abs(t);return`M${n(cx+7.5*t)} ${wy}C${n(cx+34*t)} ${n(wy+7+4*(1-e))} ${n(cx+61*t)} ${wy+44} ${n(cx+64*t)} ${n(hy-4*e*e)}`};
  let lines='';for(let i=-46;i<=46;i++){const t=Math.sign(i)*Math.pow(Math.abs(i)/46,.8);lines+=`<path d="${side(t)}" stroke-width="${n(i%4?.13:.26)}"/>`}
  let hem=`M10 ${hy-4}`;const N=16;for(let i=0;i<N;i++){const x0=10+128*i/N,x1=10+128*(i+1)/N,yy=x=>hy-4*((x-cx)/64)**2;hem+=`Q${n((x0+x1)/2)} ${n(yy((x0+x1)/2)+4.6)} ${n(x1)} ${n(yy(x1))}`}
  const outline=side(-1)+hem.replace(/^M[^Q]*/,'')+`C${cx+61} ${wy+44} ${cx+34} ${wy+7} ${cx+7.5} ${wy}Z`;
  // brillos: solo en bordes y ruedo, nunca sobre el texto
  seed=11;let sp='',placed=[];for(let g=0;g<4000&&placed.length<64;g++){const y=88+rnd()*105,x=12+rnd()*124,dx=Math.abs(x-cx);
    const q=Math.min(1,(y-wy)/90),half=64*Math.pow(q,.55)-4;if(dx>half)continue;if(dx<50&&y<187)continue;if(placed.some(([a,b])=>Math.hypot(a-x,b-y)<4.6))continue;placed.push([x,y]);
    sp+=`<path d="${shape(k,x,y,.7+rnd()*1.0,(rnd()-.5)*.7)}"/>`}
  const bod=`M${cx-7.5} ${wy}C${cx-9} ${wy-9} ${cx-13.5} ${wy-13} ${cx-13} ${wy-22}C${cx-10} ${wy-28.5} ${cx-3} ${wy-27} ${cx} ${wy-21.5}C${cx+3} ${wy-27} ${cx+10} ${wy-28.5} ${cx+13} ${wy-22}C${cx+13.5} ${wy-13} ${cx+9} ${wy-9} ${cx+7.5} ${wy}Q${cx} ${wy+2.4} ${cx-7.5} ${wy}Z`;
  let bon='';for(const t of[-.66,-.33,0,.33,.66])bon+=`<path d="M${n(cx+7.5*t)} ${wy+1}C${n(cx+9*t)} ${wy-9} ${n(cx+13.5*t)} ${wy-13} ${n(cx+12*t)} ${n(wy-(t?25.5:21.5))}"/>`;
  return{w:148,h:210,css:`body{font-family:Jost;color:${C.ink};text-align:center}
  .t{top:87mm;font:400 10.4mm/1 Italiana}.m{top:99.5mm;font-size:3.5mm;color:${C.ln};filter:brightness(.78)}
  .a{top:109mm;font-size:3.4mm}.n{top:115mm;left:27mm;right:27mm;font:400 10.5mm/1.2 Italiana}
  .x{top:133mm;left:33mm;right:33mm;font-size:3.75mm;line-height:1.5;text-wrap:balance}.f{top:160mm;font-size:3.4mm}
  .firmas{top:178mm;left:31mm;right:31mm;gap:12mm;font-size:3.1mm}`,
  html:svg(148,210,`<defs><radialGradient id="g"><stop offset="0" stop-color="#000"/><stop offset=".78" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><mask id="k" maskUnits="userSpaceOnUse" x="0" y="0" width="148" height="210"><rect width="148" height="210" fill="#fff"/><g fill="url(#g)"><ellipse cx="74" cy="133" rx="55" ry="58"/><ellipse cx="74" cy="92" rx="47" ry="13"/><ellipse cx="74" cy="176" rx="62" ry="15"/></g></mask></defs>
   <path d="${outline}" fill="${C.fill}"/><g mask="url(#k)" fill="none" stroke="${C.ln}">${lines}</g>
   <path d="${outline}" fill="none" stroke="${C.ln}" stroke-width=".35"/><g fill="${C.ln}">${sp}</g>
   <path d="${bod}" fill="${C.body}" stroke="${C.ln}" stroke-width=".35"/><g fill="none" stroke="${C.ln}" stroke-width=".2">${bon}</g>
   <path d="${shape(k,cx,wy,3.6)}" fill="${C.ink}"/>${logo(cx,8,20,C.ink,C.ln)}`)+
   `<div class="t">${p.titulo}</div><div class="m">${p.motivo}</div><div class="a">Reconocimiento 2026 para</div><div class="n fit">${p.nombre}</div><div class="x">${p.texto}</div><div class="f">${D.fecha}</div>${firmas()}`}}

// ================= 2 · DESTELLO: panel oscuro, rayos del logo con forma del premio
function destello(k,p){
  const C={estrella:{bg:'#14233F'},corazon:{bg:'#561427'}}[k],au='#E2C27F',iv='#FBF4E6',cx=74,cy=k=='estrella'?62:59;
  const N=150;let r='';for(let i=0;i<N;i++){const a=-Math.PI/2+i/N*2*Math.PI,e=edge(k,a)*17,long=i%6==0?1.0:i%2?.55:.72;
    const r1=e+(k=='corazon'&&i==0?6.5:3),r2=e*1.25+7+17*long*(.55+.45*e/17);r+=`<path d="M${n(cx+r1*Math.cos(a))} ${n(cy+r1*Math.sin(a))}L${n(cx+r2*Math.cos(a))} ${n(cy+r2*Math.sin(a))}" stroke-width="${i%6?.2:.38}"/>`}
  return{w:148,h:210,css:`body{font-family:Montserrat;color:${iv};text-align:center}
  .t{top:107mm;font:italic 400 12.4mm/1.1 Bodoni;color:${au}}.m{top:122.5mm;font-size:3.1mm}
  .n{top:132mm;left:17mm;right:17mm;font:400 9.6mm/1.2 Bodoni}.x{top:149mm;left:26mm;right:26mm;font-size:3.2mm;line-height:1.6;text-wrap:balance}
  .f{top:169.5mm;font-size:2.9mm}.firmas{top:195mm;color:${C.bg};left:24mm;right:24mm;gap:14mm;font-size:2.8mm}`,
  html:svg(148,210,`<rect x="6" y="6" width="136" height="173" fill="${C.bg}"/><g stroke="${au}" stroke-linecap="round">${r}</g><path d="${shape(k,cx,cy,17)}" fill="${au}"/>
   <text x="${cx}" y="${k=='estrella'?cy+1.9:cy+1.6}" text-anchor="middle" font-family="Bodoni" font-size="${k=='estrella'?4.6:6.2}" fill="${C.bg}">2026</text>
   <g transform="translate(17 0)">${logo(6,11,17,iv,au)}</g>`)+
   `<div class="t">${p.titulo}</div><div class="m">${p.motivo}</div><div class="n fit">${p.nombre}</div><div class="x">${p.texto}</div><div class="f">${D.fecha}</div>${firmas()}`}}

// ================= 3 · BORDADO: horizontal, el hilo del emblema subraya el nombre
function bordado(k,p){
  const C={estrella:{pan:'#DDE5EE',th:'#1F3A68',hi:'#5D7FB0'},corazon:{pan:'#F6DDD8',th:'#A3243B',hi:'#D4687A'}}[k],ink='#26242B',cx=41,cy=66,S=24;
  const P=PTS[k].map(([a,b])=>[cx+S*a,cy+S*b]);seed=5;
  // puntada satinada: hebras paralelas recortadas por la forma
  let st='';const ang=-.5,c=Math.cos(ang),q=Math.sin(ang);for(let d=-30;d<=30;d+=.52){const hits=[];for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],f=([x,y])=>-(x-cx)*q+(y-cy)*c-d,a=f(A),b=f(B);if(a*b<0){const t=a/(a-b),x=A[0]+t*(B[0]-A[0]),y=A[1]+t*(B[1]-A[1]);hits.push([(x-cx)*c+(y-cy)*q,x,y])}}
    hits.sort((a,b)=>a[0]-b[0]);for(let i=0;i+1<hits.length;i+=2){const j=()=>(rnd()-.5)*.5,[,x1,y1]=hits[i],[,x2,y2]=hits[i+1];st+=`<path d="M${n(x1+j())} ${n(y1+j()*.5)}L${n(x2+j())} ${n(y2+j()*.5)}" stroke="${rnd()<.3?C.hi:C.th}"/>`}}
  const [ex,ey]=k=='estrella'?[cx+S*.588,cy+S*.809]:[cx,cy+S*.86];
  const hilo=`M${n(ex)} ${n(ey)}C${n(ex+3)} ${n(ey+16)} ${n(ex+(k=="estrella"?5:14))} 104 70 97C80 92 76 81 88 81C112 81 150 82.4 184 80.6`;
  return{w:210,h:148,css:`body{font-family:DM;color:${ink}}body>div{left:88mm;right:14mm}
  .t{top:22mm;font:400 12.4mm/1.05 Fraunces;color:${C.th}}.m{top:38.5mm;font-size:3.7mm}
  .a{top:56mm;font-size:3.5mm}.n{top:62mm;font:italic 400 10.6mm/1.25 Fraunces}
  .x{top:88mm;right:18mm!important;font-size:3.7mm;line-height:1.52}.f{top:112mm;font-size:3.4mm}
  .firmas{top:130mm;gap:12mm;font-size:3.1mm}`,
  html:svg(210,148,`<rect x="6" y="6" width="70" height="136" fill="${C.pan}"/>
   <path d="${shape(k,cx,cy,S*1.17)}" fill="none" stroke="${C.th}" stroke-width=".45" stroke-dasharray="2 1.3" stroke-linecap="round"/>
   <g stroke-width=".56" stroke-linecap="round">${st}</g>
   <path d="${hilo}" fill="none" stroke="${C.th}" stroke-width=".55" stroke-linecap="round"/>
   <g transform="translate(183.6 80.6) rotate(-4)"><path d="M0 0C0-.95 2-.95 4-.8L19 0 4 .8C2 .95 0 .95 0 0Z" fill="#8C8F98"/><path d="M1 0H3.6" stroke="#fff" stroke-width=".5" stroke-linecap="round"/></g>
   ${logo(41,112,24,ink,C.th)}`)+
   `<div class="t">${p.titulo}</div><div class="m">${p.motivo}, 2026</div><div class="a">Para</div><div class="n fit">${p.nombre}</div><div class="x">${p.texto}</div><div class="f">${D.fecha}</div>${firmas()}`}}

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
   .firmas{display:flex;text-align:center}.firmas div{flex:1;border-top:.25mm solid currentColor;padding-top:1.2mm}</style>${pages}</html>`);
  await pg.evaluate(async()=>{await document.fonts.ready;for(const e of document.querySelectorAll('.fit')){let s=parseFloat(getComputedStyle(e).fontSize);while(e.scrollWidth>e.clientWidth&&s>12)e.style.fontSize=(s-=.5)+'px'}});
  await pg.pdf({path:path.join(out,`opcion-${o}.pdf`),preferCSSPageSize:true,printBackground:true});}
 await b.close()})();
