// Genera salida/*.pdf (A5 real). Editar datos.json y correr: npm install && npm run build
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const D=JSON.parse(fs.readFileSync(path.join(__dirname,'datos.json'),'utf8'));
const font=(pkg,fam,w,st='normal')=>{const b=fs.readFileSync(path.join(__dirname,`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-${st}.woff2`)).toString('base64');
  return `@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${b})}`};
const FONTS=[font('dm-sans','DM',400),font('dm-sans','DM',500),font('fraunces','Fraunces',400),font('fraunces','Fraunces',400,'italic')].join('');
const ROJO='#9F2236';
const n=x=>(+x).toFixed(2);
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ---- formas (radio aprox. 1, centradas en 0,0)
const starPts=(k=5,inn=.42)=>[...Array(k*2)].map((_,i)=>{const r=i%2?inn:1,a=-Math.PI/2+i*Math.PI/k;return[r*Math.cos(a),r*Math.sin(a)]});
const heartPts=()=>[...Array(120)].map((_,i)=>{const t=i/120*2*Math.PI;return[16*Math.sin(t)**3/16.5,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/16.5]});
const PTS={estrella:starPts(),corazon:heartPts()};
const shape=(k,x,y,s,rot=0)=>{const c=Math.cos(rot),q=Math.sin(rot);return'M'+PTS[k].map(([a,b])=>n(x+s*(a*c-b*q))+' '+n(y+s*(a*q+b*c))).join('L')+'Z'};
// ---- logo real, vectorizado del vale 2025; (x,y)=centro superior, w=ancho en mm
const LG=JSON.parse(fs.readFileSync(path.join(__dirname,'logo.json'),'utf8'));
const logo=(x,y,w,ink)=>{const[a,b,c]=LG.box,s=w/(c-a);return`<path transform="translate(${x-w/2} ${y}) scale(${s.toFixed(5)}) translate(${-a} ${-b})" fill="${ink}" fill-rule="evenodd" d="${LG.d}"/>`};
const V=D.vale;
const svg=(w,h,b)=>`<svg class="bg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm">${b}</svg>`;
const firmas=()=>`<div class="firmas">${D.firmas.map(f=>`<div>${f}</div>`).join('')}</div>`;

// ================= Marcos: diploma (A) y vale (B) van enmarcados por separado; el corte pasa entre ambos
const CAJA=[[5,5,142,138],[155,5,50,138]];
const panel=(C,rx)=>`<rect x="10.5" y="10.5" width="43.5" height="127" rx="${rx}" fill="${C.pan}"/>`;
const MARCO={
  // a · pespunte: borde redondeado con costura a mano
  pespunte:(k,C)=>panel(C,2.2)+CAJA.map(([x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="none" stroke="${C.th}" stroke-width=".3"/><rect x="${x+2.4}" y="${y+2.4}" width="${w-4.8}" height="${h-4.8}" rx="3.2" fill="none" stroke="${C.th}" stroke-width=".7" stroke-linecap="round" stroke-dasharray="3 1.9"/>`).join(''),
  // b · filete: doble línea con esquinas cóncavas y el emblema en cada esquina
  filete:(k,C)=>`<rect x="12" y="12" width="42" height="124" fill="${C.pan}"/>`+CAJA.map(([x,y,w,h])=>{const f=(d,q,sw)=>{const a=x+d,b=y+d,c=x+w-d,e=y+h-d;return`<path d="M${a+q} ${b}H${c-q}A${q} ${q} 0 0 0 ${c} ${b+q}V${e-q}A${q} ${q} 0 0 0 ${c-q} ${e}H${a+q}A${q} ${q} 0 0 0 ${a} ${e-q}V${b+q}A${q} ${q} 0 0 0 ${a+q} ${b}Z" fill="none" stroke="${C.th}" stroke-width="${sw}"/>`};
    return f(0,5.6,.6)+f(1.6,5,.2)+[[x+1.9,y+1.9],[x+w-1.9,y+1.9],[x+1.9,y+h-1.9],[x+w-1.9,y+h-1.9]].map(([a,b])=>`<path d="${shape(k,a,b,1.9)}" fill="${C.th}"/>`).join('')}).join(''),
  // c · encaje: banda con ondas y ojales
  encaje:(k,C)=>CAJA.map(([x,y,w,h],q)=>{const b=3,x0=x+(q?b:47),x1=x+w-b,y0=y+b,y1=y+h-b,R=2.1;let o='',e='';
    const run=(ax,ay,bx,by)=>{const L=Math.hypot(bx-ax,by-ay),m=Math.round(L/(2*R));for(let i=0;i<m;i++){const t=(i+.5)/m,cx=n(ax+(bx-ax)*t),cy=n(ay+(by-ay)*t);o+=`<circle cx="${cx}" cy="${cy}" r="${n(L/m/2)}"/>`;e+=`<circle cx="${cx}" cy="${cy}" r=".62"/>`}};
    run(x0,y0,x1,y0);run(x0,y1,x1,y1);run(x0,y0,x0,y1);run(x1,y0,x1,y1);
    return`<g fill="${C.pan}" stroke="${C.th}" stroke-width=".3">${o}</g><path fill-rule="evenodd" fill="${C.pan}" d="M${x} ${y}h${w}v${h}h${-w}ZM${x0} ${y0}V${y1}H${x1}V${y0}Z"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${C.th}" stroke-width=".3"/><g fill="#fff" stroke="${C.th}" stroke-width=".2">${e}</g>`}).join('')
};

// ================= BORDADO: horizontal, el hilo cose el diploma con el vale
const bordado=marco=>(k,p)=>{
  const C={estrella:{pan:'#F6ECD6',th:'#A87B2C',hi:'#D2AC62',tx:'#7D5815'},corazon:{pan:'#F6DDD8',th:'#9F2236',hi:'#CE6274',tx:'#9F2236'}}[k],ink='#2E2422',cx={encaje:28.5,filete:33}[marco]||32.2,cy=57,S=16,cut=151;
  const P=PTS[k].map(([a,b])=>[cx+S*a,cy+S*b]);seed=5;
  let st='';const ang=-.5,c=Math.cos(ang),q=Math.sin(ang);for(let d=-24;d<=24;d+=.46){const hits=[];for(let i=0;i<P.length;i++){const A=P[i],B=P[(i+1)%P.length],f=([x,y])=>-(x-cx)*q+(y-cy)*c-d,a=f(A),b=f(B);if(a*b<0){const t=a/(a-b),x=A[0]+t*(B[0]-A[0]),y=A[1]+t*(B[1]-A[1]);hits.push([(x-cx)*c+(y-cy)*q,x,y])}}
    hits.sort((a,b)=>a[0]-b[0]);for(let i=0;i+1<hits.length;i+=2){const j=()=>(rnd()-.5)*.4,[,x1,y1]=hits[i],[,x2,y2]=hits[i+1];st+=`<path d="M${n(x1+j())} ${n(y1+j()*.5)}L${n(x2+j())} ${n(y2+j()*.5)}" stroke="${rnd()<.3?C.hi:C.th}"/>`}}
  const [ex,ey]=k=='estrella'?[cx+S*.588,cy+S*.809]:[cx,cy+S*.86];
  const hilo=`M${n(ex)} ${n(ey)}C${k=='estrella'?'43 88 50 92 54 84C57 78 58 74 64 74':'33 91 46 92 51 84C55 77.6 57 74 64 74'}C90 74 125 75.4 181 73.7`;
  return{w:210,h:148,css:`body{font-family:DM;color:${ink}}
  .t{left:62mm;right:66mm;top:17mm;font:400 9.9mm/1.05 Fraunces;color:${C.tx}}.m{left:62mm;top:31mm;font-size:3.5mm}
  .a{left:62mm;top:51.5mm;font-size:3.4mm}.n{left:62mm;right:68mm;top:57mm;font:italic 400 9.4mm/1.25 Fraunces}
  .x{left:62mm;right:68mm;top:79.5mm;font-size:3.4mm;line-height:1.45}.f{left:62mm;top:${k=='corazon'?'112.5':'107'}mm;font-size:3.3mm}
  .firmas{top:127.5mm;left:62mm;right:92mm;font-size:3.1mm}
  .v{left:162mm;right:10.5mm;top:17mm;bottom:9mm;font-size:3.3mm;line-height:1.48}
  .v h3{position:absolute;top:14mm;white-space:nowrap;font:400 4.7mm/1.2 Fraunces;color:${C.tx}}.val{position:absolute;top:34.5mm;font:400 15mm/1.1 Fraunces;color:${C.tx}}.det{position:absolute;top:65mm;left:0;right:0}
  ${marco=='encaje'?'.x,.t,.m,.a,.n,.f,.firmas{left:60.5mm!important}.x{right:71mm!important;font-size:3.3mm!important}.n{right:70mm!important}.t{font-size:9.6mm!important}.v{left:163mm!important;right:11mm!important;font-size:3.1mm!important}.v h3{font-size:4.25mm!important}.val{font-size:14mm!important}':''}`,
  html:svg(210,148,`${MARCO[marco](k,C)}
   <path d="${shape(k,cx,cy,S*1.18)}" fill="none" stroke="${C.th}" stroke-width=".4" stroke-dasharray="1.7 1.15" stroke-linecap="round"/>
   <g stroke-width=".5" stroke-linecap="round">${st}</g>
   <path d="M${cut} 0V148" stroke="#8a8080" stroke-width=".25" stroke-dasharray="1.6 1.2"/>
   <path d="${hilo}" fill="none" stroke="${C.th}" stroke-width=".5" stroke-linecap="round"/>
   <g transform="translate(180.6 73.7) rotate(-3) scale(.88)"><path d="M0 0C0-.95 2-.95 4-.8L19 0 4 .8C2 .95 0 .95 0 0Z" fill="#8C8F98"/><path d="M1 0H3.6" stroke="#fff" stroke-width=".5" stroke-linecap="round"/></g>
   ${logo(cx,115,30,ROJO)}${marco=='encaje'?logo(174.5,19,23,ROJO):logo(174.5,19,25,ROJO)}`)+
   `<div class="t">${p.titulo}</div><div class="m">${p.motivo}, 2026</div><div class="a">Para</div><div class="n fit">${p.nombre}</div><div class="x">${p.texto}</div><div class="f">${D.fecha}</div>${firmas()}
   <div class="v"><h3>${V.titulo}</h3><div class="val">${V.valor}</div><div class="det">${p.titulo} 2026<br>${p.nombre}<br><br>${V.condicion}</div></div>`}}

const OPC={'3a-pespunte':bordado('pespunte'),'3b-filete':bordado('filete'),'3c-encaje':bordado('encaje')};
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
