import { Store } from "./store.js";
import { GUEST_HINT } from "./config.js";

const COLS=4,GAP=14,RU=40,NARROW=700;
const NETS={linkedin:["in","LinkedIn"],instagram:["ig","Instagram"],facebook:["f","Facebook"],x:["X","X"],youtube:["▶","YouTube"],tiktok:["♪","TikTok"],github:["<>","GitHub"],mail:["@","E-mail"],tel:["✆","Téléphone"],site:["↗","Site web"]};
const TYPES={
  hero:{n:"En-tête profil",f:[["photo","image","Photo"],["heading","text","Nom"],["body","area","Sous-titre"],["chips","list","Étiquettes",["text"]]]},
  texte:{n:"Texte",f:[["heading","text","Titre"],["body","area","Texte"]]},
  image:{n:"Image",f:[["photo","image","Photo"],["heading","text","Titre"],["caption","text","Légende"]]},
  galerie:{n:"Galerie",f:[["heading","text","Titre"],["images","images","Photos"]]},
  competence:{n:"Compétence",f:[["heading","text","Compétence"],["lvlTxt","text","Niveau"],["level","range","Progression"],["traces","list","Traces",["text"]]]},
  chiffres:{n:"Chiffres clés",f:[["heading","text","Titre"],["items","list","Chiffres",["value","label"]]]},
  timeline:{n:"Parcours",f:[["heading","text","Titre"],["items","list","Étapes",["date","title","text"]]]},
  reseaux:{n:"Réseaux",f:[["heading","text","Titre"],["items","list","Liens",["net","url"]]]},
  citation:{n:"Citation",f:[["body","area","Citation"],["author","text","Auteur"]]},
  lien:{n:"Bouton lien",f:[["label","text","Texte du bouton"],["url","text","Adresse"]]},
  video:{n:"Vidéo",f:[["heading","text","Titre"],["url","text","Lien YouTube"]]},
  sep:{n:"Séparateur",f:[]}
};
const AMB=[["Bleu","#8fb4ff","#ffb3d1","#a8f0d8"],["Sable","#ffd9a8","#ffc2b0","#e8d5ff"],["Menthe","#a8f0d8","#a8d8ff","#d9ffb3"],["Prune","#c9a8ff","#ff9ec4","#9ec4ff"],["Acier","#c3ccdb","#aab6c9","#dfe5ee"],["Corail","#ffb59e","#ffd6a5","#ffa8c4"]];
const D={theme:{mode:"light",accent:"#3a6ff7",c1:"#8fb4ff",c2:"#ffb3d1",c3:"#a8f0d8",blur:28,radius:22,tint:55,fs:100},brand:"Portfolio",foot:"",socials:[],pages:[{id:"p1",name:"Accueil",mods:[]}],subs:{}};
let S=structuredClone(D),cur=S.pages[0].id,role=null,stack=[];

function save(){Store.save(S)}
function uid(){return Math.random().toString(36).slice(2,9)}
function esc(s){return(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function nl(s){return esc(s).replace(/\n/g,"<br>")}
function toast(m){const t=document.createElement("div");t.className="toast";t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2400)}
function dlgOpen(inner){const d=document.getElementById("dlg");d.querySelector(".dlgbox").innerHTML=inner;d.classList.add("on");return d}
function dlgClose(){document.getElementById("dlg").classList.remove("on")}
function ask(msg,okLabel){
  return new Promise(res=>{
    const d=dlgOpen(`<p>${esc(msg)}</p><div class="two"><button class="mini" id="no">Annuler</button><button class="btn" id="yes">${esc(okLabel||"Supprimer")}</button></div>`);
    d.querySelector("#no").onclick=()=>{dlgClose();res(false)};
    d.querySelector("#yes").onclick=()=>{dlgClose();res(true)};
  });
}
function askText(msg,def){
  return new Promise(res=>{
    const d=dlgOpen(`<p>${esc(msg)}</p><input id="dv" value="${esc(def||"")}"><div class="two" style="margin-top:12px"><button class="mini" id="no">Annuler</button><button class="btn" id="yes">Valider</button></div>`);
    const i=d.querySelector("#dv");
    setTimeout(()=>i.focus(),60);
    i.onkeydown=e=>{if(e.key==="Enter")d.querySelector("#yes").click()};
    d.querySelector("#no").onclick=()=>{dlgClose();res(null)};
    d.querySelector("#yes").onclick=()=>{dlgClose();res(i.value.trim())};
  });
}
const editing=()=>document.body.classList.contains("edit");
const narrow=()=>innerWidth<=NARROW;
const page=()=>S.pages.find(p=>p.id===cur);
const top_=()=>stack.length?S.subs[stack[stack.length-1].id]:null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

document.addEventListener("pointerdown",e=>{
  const b=e.target.closest("button,.lnk,.soc");if(!b||b.classList.contains("grip")||b.classList.contains("rsz"))return;
  const r=b.getBoundingClientRect(),d=document.createElement("span"),s=Math.max(r.width,r.height);
  d.className="ripple";
  d.style.cssText=`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`;
  b.appendChild(d);setTimeout(()=>d.remove(),560);
});
addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(sheet.classList.contains("on"))close_();else if(stack.length)closeSub()});

function applyTheme(){
  const t=S.theme,d=document.documentElement;
  d.dataset.mode=t.mode;
  d.style.setProperty("--accent",t.accent);
  d.style.setProperty("--blur",t.blur+"px");
  d.style.setProperty("--r",t.radius+"px");
  d.style.setProperty("--tint",t.tint/100);
  d.style.setProperty("--fs",t.fs/100);
  d.style.setProperty("--c1",t.c1);d.style.setProperty("--c2",t.c2);d.style.setProperty("--c3",t.c3);
  document.getElementById("initial").textContent=(S.brand||"P").trim()[0].toUpperCase();
  document.getElementById("ltitle").textContent=S.brand||"Portfolio";
}
function applyPageBg(){
  const p=page(),el=document.getElementById("pbg");
  el.classList.toggle("on",!!p.img);
  el.style.backgroundImage=p.img?`url(${p.img})`:"none";
  el.style.filter=p.blur?`blur(${p.blur}px)`:"none";
  el.style.transform=p.blur?"scale(1.08)":"none";
  el.style.setProperty("--pdim",(p.dim||0)/100);
}

document.getElementById("go").onclick=auth;
document.getElementById("pw").onkeydown=e=>{if(e.key==="Enter")auth()};
const MSG={"auth/invalid-credential":"Adresse ou mot de passe incorrect.","auth/invalid-email":"Adresse e-mail invalide.","auth/too-many-requests":"Trop de tentatives. Réessayez dans quelques minutes.","auth/network-request-failed":"Pas de connexion au serveur."};
async function auth(){
  const em=document.getElementById("em").value,pw=document.getElementById("pw").value;
  const err=document.getElementById("err"),btn=document.getElementById("go");
  if(!em||!pw){err.textContent="Renseignez les deux champs.";return}
  btn.disabled=true;btn.textContent="Connexion…";err.textContent="";
  try{
    role=await Store.signIn(em,pw);
    S=await Store.load(D);
    S.subs=S.subs||{};S.socials=S.socials||[];
    if(!S.pages||!S.pages.length)S.pages=structuredClone(D.pages);
    cur=S.pages[0].id;
    document.getElementById("login").style.display="none";
    document.getElementById("app").style.display="block";
    document.getElementById("tEdit").style.display=role==="admin"?"flex":"none";
    render(true);
  }catch(e){
    err.textContent=MSG[e.code]||"Connexion impossible.";
    document.getElementById("pw").value="";
  }finally{btn.disabled=false;btn.textContent="Se connecter"}
}

/* ---------- grille ---------- */
function norm(arr){
  arr.forEach(m=>{m.w=clamp(m.w||4,1,COLS);m.h=Math.max(1,m.h||2);m.x=clamp(m.x||0,0,COLS-m.w);m.y=Math.max(0,m.y||0)});
  arr.sort((a,b)=>(a.y-b.y)||(a.x-b.x));
  const put=[];
  arr.forEach(m=>{
    let y=m.y;
    while(put.some(o=>o.x<m.x+m.w&&m.x<o.x+o.w&&o.y<y+m.h&&y<o.y+o.h))y++;
    m.y=y;put.push({x:m.x,y,w:m.w,h:m.h});
  });
  arr.sort((a,b)=>(a.y-b.y)||(a.x-b.x));
}
function rows(arr){return arr.reduce((n,m)=>Math.max(n,m.y+m.h),0)}
function setRows(box,arr){
  box.style.gridTemplateRows=`repeat(${Math.max(rows(arr)+(editing()?4:0),4)},var(--ru))`;
}
function place(el,m){el.style.gridColumn=`${m.x+1}/span ${m.w}`;el.style.gridRow=`${m.y+1}/span ${m.h}`}

function autoFit(box,arr){
  if(narrow())return;
  let changed=false;
  box.querySelectorAll(".mod").forEach(el=>{
    const m=arr.find(x=>x.id===el.dataset.id);if(!m)return;
    el.style.height="auto";
    const need=Math.max(1,Math.ceil((el.offsetHeight+GAP)/(RU+GAP)));
    el.style.height="";
    if(need>m.h||(!m.man&&need<m.h)){m.h=need;place(el,m);changed=true}
  });
  if(changed){norm(arr);box.querySelectorAll(".mod").forEach(el=>{const m=arr.find(x=>x.id===el.dataset.id);if(m)place(el,m)});setRows(box,arr);save()}
}

function render(intro){
  applyTheme();applyPageBg();
  document.getElementById("brand").textContent=S.brand||"Portfolio";
  const f=document.getElementById("foot");
  f.innerHTML=(S.socials.length?`<div class="socs mini">${S.socials.map(socHtml).join("")}</div>`:"")+esc(S.foot||"");
  const tabs=document.getElementById("tabs");tabs.innerHTML="";
  S.pages.forEach(p=>{
    const b=document.createElement("button");
    b.className="tab"+(p.id===cur?" on":"");b.textContent=p.name;
    b.onclick=()=>{if(editing()&&p.id===cur)return pageMenu(p);cur=p.id;render(true)};
    tabs.appendChild(b);
  });
  paint(page().mods,document.getElementById("page"),intro);
  document.getElementById("addPage").style.display=editing()?"block":"none";
  if(stack.length)paint(top_().mods,document.getElementById("dpage"),false);
}
function refresh(){render(false);if(stack.length)paintSub(false)}

function paint(arr,box,intro){
  norm(arr);
  box.innerHTML="";
  box.classList.toggle("intro",!!intro);
  if(!arr.length)box.innerHTML='<div class="empty">'+(role==="admin"?"Rien ici. Ajoutez un module.":"Rien à afficher.")+"</div>";
  arr.forEach(m=>box.appendChild(draw(m,arr)));
  setRows(box,arr);
  requestAnimationFrame(()=>{
    box.querySelectorAll(".bar i").forEach(b=>b.style.width=b.dataset.w+"%");
    autoFit(box,arr);
  });
  if(intro)setTimeout(()=>box.classList.remove("intro"),1300);
}

function socHtml(s){
  const n=NETS[s.net]||NETS.site;
  let u=s.url||"#";
  if(s.net==="mail"&&!/^mailto:/.test(u))u="mailto:"+u;
  if(s.net==="tel"&&!/^tel:/.test(u))u="tel:"+u.replace(/\s/g,"");
  else if(s.net!=="mail"&&!/^(https?:|mailto:|tel:)/.test(u))u="https://"+u;
  return `<a class="soc" href="${esc(u)}" target="_blank" rel="noopener"><b>${n[0]}</b><span>${n[1]}</span></a>`;
}

function draw(m,arr){
  const el=document.createElement("section");
  el.className="mod "+(m.bg||"glass")+" a-"+(m.align||"left")+" s-"+(m.size||"m")+" v-"+(m.v||"start")+(m.bgImg?" hasbg "+(m.txt||"light"):"");
  el.dataset.id=m.id;
  place(el,m);
  if(m.accent)el.style.setProperty("--accent",m.accent);
  const h=m.heading?`<h3 class="h-${m.size||"m"}">${esc(m.heading)}</h3>`:"";
  let c="";
  if(m.bgImg)c=`<div class="mclip"><div class="mbg" style="background-image:url(${m.bgImg});filter:blur(${m.bgBlur||0}px)"></div><div class="mdim" style="opacity:${(m.bgDim||0)/100}"></div></div>`;
  if(m.t==="hero")c+=`<div class="hero">${m.photo?`<img class="pp" src="${m.photo}" alt="">`:""}<div style="flex:1;min-width:140px">
      ${m.heading?`<h3 class="h-l" style="margin-bottom:4px">${esc(m.heading)}</h3>`:""}
      ${m.body?`<p>${nl(m.body)}</p>`:""}
      <div class="chips">${(m.chips||[]).map(x=>`<span class="chip">${esc(x.text)}</span>`).join("")}</div></div></div>`;
  else if(m.t==="texte")c+=h+(m.body?`<p>${nl(m.body)}</p>`:"");
  else if(m.t==="image")c+=h+(m.photo?`<img class="photo" src="${m.photo}" alt="">`:"")+(m.caption?`<p class="cap">${esc(m.caption)}</p>`:"");
  else if(m.t==="galerie")c+=h+`<div class="gal">${(m.images||[]).map(s=>`<img src="${s}" alt="">`).join("")}</div>`;
  else if(m.t==="competence")c+=`<div class="row"><h3 class="h-${m.size||"m"}" style="margin:0">${esc(m.heading)}</h3><span class="lvl">${esc(m.lvlTxt)}</span></div>
      <div class="bar"><i data-w="${m.level||0}"></i></div>
      ${(m.traces||[]).map(x=>`<div class="trace">${esc(x.text)}</div>`).join("")}`;
  else if(m.t==="chiffres")c+=h+`<div class="stats">${(m.items||[]).map(x=>`<div class="stat"><b>${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join("")}</div>`;
  else if(m.t==="timeline")c+=h+`<div class="tl">${(m.items||[]).map(x=>`<div class="tli"><span class="d">${esc(x.date)}</span><h4>${esc(x.title)}</h4><p>${nl(x.text)}</p></div>`).join("")}</div>`;
  else if(m.t==="reseaux")c+=h+`<div class="socs">${(m.items||[]).map(socHtml).join("")}</div>`;
  else if(m.t==="citation")c+=`<blockquote>${nl(m.body)}</blockquote>${m.author?`<div class="by">${esc(m.author)}</div>`:""}`;
  else if(m.t==="lien")c+=`<a class="lnk" href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.label||"Ouvrir")}</a>`;
  else if(m.t==="video"){const id=(m.url||"").match(/(?:v=|be\/|embed\/|shorts\/)([\w-]{11})/);c+=h+(id?`<div class="vid"><iframe src="https://www.youtube.com/embed/${id[1]}" allowfullscreen></iframe></div>`:"");}
  else if(m.t==="sep")c+='<div class="sep"></div>';

  el.innerHTML=c+`<div class="tools">
    <button class="grip" title="Déplacer">⠿</button>
    <button data-a="up" title="Monter">↑</button><button data-a="dn" title="Descendre">↓</button>
    ${m.sub?'<button data-a="op" title="Ouvrir">›</button>':""}
    <button data-a="ed" title="Modifier">✎</button><button data-a="rm" title="Supprimer">✕</button></div>
    <div class="rsz" title="Redimensionner">⤡</div>`;

  if(m.sub){
    el.classList.add("clk");
    el.onclick=e=>{if(editing()||e.target.closest(".tools,.rsz,a,button"))return;openSub(m.sub,el)};
  }
  el.querySelectorAll(".tools button[data-a]").forEach(b=>b.onclick=e=>{
    e.stopPropagation();const a=b.dataset.a,i=arr.indexOf(m);
    if(a==="rm"){ask("Supprimer ce module ?").then(ok=>{
      if(!ok)return;
      if(m.sub)delete S.subs[m.sub];
      const j=arr.indexOf(m);if(j>-1)arr.splice(j,1);
      save();refresh();
    });return}
    if(a==="ed")return inspector(m,arr);
    if(a==="op")return openSub(m.sub,el);
    const o=arr[a==="up"?i-1:i+1];if(!o)return;
    const t={x:m.x,y:m.y};m.x=o.x;m.y=o.y;o.x=t.x;o.y=t.y;
    save();refresh();
  });
  el.querySelector(".grip").addEventListener("pointerdown",e=>startDrag(e,el,m,arr));
  el.querySelector(".rsz").addEventListener("pointerdown",e=>startResize(e,el,m,arr));
  return el;
}

/* ---------- déplacement et redimensionnement ---------- */
let dr=null;
function metrics(box){
  const br=box.getBoundingClientRect();
  return {br,cw:(br.width-GAP*(COLS-1))/COLS+GAP,ch:RU+GAP};
}
function startDrag(e,el,m,arr){
  if(!editing())return;
  e.preventDefault();e.stopPropagation();
  if(narrow())return toast("Déplacement libre sur écran large. Utilisez les flèches ici.");
  const box=el.parentElement,r=el.getBoundingClientRect();
  const fly=el.cloneNode(true);
  fly.classList.add("flying");
  fly.querySelectorAll(".tools,.rsz").forEach(t=>t.remove());
  fly.style.left=r.left+"px";fly.style.top=r.top+"px";fly.style.width=r.width+"px";fly.style.height=r.height+"px";
  document.body.appendChild(fly);
  const pv=document.createElement("div");pv.className="gpv";box.appendChild(pv);
  pv.style.gridColumn=`${m.x+1}/span ${m.w}`;pv.style.gridRow=`${m.y+1}/span ${m.h}`;
  el.classList.add("ghost");document.body.classList.add("dragging");
  dr={mode:"move",el,fly,pv,m,arr,box,dx:e.clientX-r.left,dy:e.clientY-r.top};
  bind();
}
function startResize(e,el,m,arr){
  if(!editing()||narrow())return;
  e.preventDefault();e.stopPropagation();
  const box=el.parentElement;
  const pv=document.createElement("div");pv.className="gpv";box.appendChild(pv);
  pv.style.gridColumn=`${m.x+1}/span ${m.w}`;pv.style.gridRow=`${m.y+1}/span ${m.h}`;
  document.body.classList.add("dragging");
  dr={mode:"size",el,pv,m,arr,box};
  bind();
}
function bind(){
  addEventListener("pointermove",onMove,{passive:false});
  addEventListener("pointerup",onUp);addEventListener("pointercancel",onUp);
}
function onMove(e){
  if(!dr)return;e.preventDefault();
  const {br,cw,ch}=metrics(dr.box),m=dr.m;
  if(e.clientY<90)scrollBox().scrollBy(0,-16);else if(e.clientY>innerHeight-90)scrollBox().scrollBy(0,16);
  if(dr.mode==="move"){
    dr.fly.style.left=(e.clientX-dr.dx)+"px";dr.fly.style.top=(e.clientY-dr.dy)+"px";
    const nx=clamp(Math.round((e.clientX-dr.dx-br.left)/cw),0,COLS-m.w);
    const ny=Math.max(0,Math.round((e.clientY-dr.dy-br.top)/ch));
    dr.nx=nx;dr.ny=ny;
    dr.pv.style.gridColumn=`${nx+1}/span ${m.w}`;dr.pv.style.gridRow=`${ny+1}/span ${m.h}`;
    dr.box.style.gridTemplateRows=`repeat(${Math.max(rows(dr.arr),ny+m.h)+4},var(--ru))`;
  }else{
    const nw=clamp(Math.round((e.clientX-br.left)/cw+.4)-m.x,1,COLS-m.x);
    const nh=Math.max(1,Math.round((e.clientY-br.top)/ch+.4)-m.y);
    dr.nw=nw;dr.nh=nh;
    dr.pv.style.gridColumn=`${m.x+1}/span ${nw}`;dr.pv.style.gridRow=`${m.y+1}/span ${nh}`;
    dr.box.style.gridTemplateRows=`repeat(${Math.max(rows(dr.arr),m.y+nh)+4},var(--ru))`;
  }
}
function scrollBox(){return document.querySelector("#detail.on .dscroll")||document.scrollingElement}
function onUp(){
  if(!dr)return;
  const {m,arr,mode}=dr;
  if(mode==="move"&&dr.nx!=null){m.x=dr.nx;m.y=dr.ny}
  if(mode==="size"&&dr.nw!=null){m.w=dr.nw;m.h=dr.nh;m.man=true}
  if(dr.fly){dr.fly.style.transition="opacity .2s";dr.fly.style.opacity="0";setTimeout(()=>dr.fly.remove(),220)}
  dr.pv.remove();dr.el.classList.remove("ghost");
  document.body.classList.remove("dragging");
  removeEventListener("pointermove",onMove);removeEventListener("pointerup",onUp);removeEventListener("pointercancel",onUp);
  dr=null;save();refresh();
}

/* ---------- sous-page ---------- */
const detail=document.getElementById("detail"),dbg=document.getElementById("dbg");
function openSub(id,srcEl){
  const sub=S.subs[id];if(!sub)return;
  const r=srcEl.getBoundingClientRect();
  stack.push({id,rect:{x:r.left,y:r.top,w:r.width,h:r.height},el:srcEl});
  paintSub(true);
  srcEl.classList.add("zoomed");
  document.body.classList.add("lock");
  detail.classList.add("on");
  detail.style.transition="none";detail.style.transformOrigin="0 0";
  detail.style.transform=`translate(${r.left}px,${r.top}px) scale(${r.width/innerWidth},${r.height/innerHeight})`;
  detail.style.borderRadius=S.theme.radius+"px";detail.style.opacity="0";
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    detail.style.transition="transform .5s cubic-bezier(.22,.85,.25,1),opacity .28s ease-out,border-radius .5s";
    detail.style.transform="translate(0,0) scale(1,1)";
    detail.style.borderRadius="0";detail.style.opacity="1";
  }));
  const inner=detail.querySelector(".dinner");
  inner.classList.remove("fadein");void inner.offsetWidth;inner.classList.add("fadein");
  detail.querySelector(".dscroll").scrollTop=0;
}
function closeSub(){
  const t=stack.pop();if(!t)return;
  const r=t.rect;
  detail.style.transition="transform .42s cubic-bezier(.4,0,.3,1),opacity .3s ease-in,border-radius .42s";
  detail.style.transform=`translate(${r.x}px,${r.y}px) scale(${r.w/innerWidth},${r.h/innerHeight})`;
  detail.style.borderRadius=S.theme.radius+"px";detail.style.opacity="0";
  setTimeout(()=>{
    if(stack.length){paintSub(true);detail.style.transition="none";detail.style.transform="none";detail.style.borderRadius="0";detail.style.opacity="1"}
    else{detail.classList.remove("on");document.body.classList.remove("lock")}
    if(t.el)t.el.classList.remove("zoomed");
  },420);
}
function paintSub(intro){
  const sub=top_();if(!sub)return;
  document.getElementById("dTitle").textContent=sub.name||"";
  dbg.style.backgroundImage=sub.img?`url(${sub.img})`:"none";
  dbg.style.filter=sub.blur?`blur(${sub.blur}px)`:"none";
  dbg.style.setProperty("--dim",(sub.dim||0)/100);
  detail.classList.toggle("tl-light",sub.txt==="light"&&!!sub.img);
  paint(sub.mods,document.getElementById("dpage"),intro);
}
document.getElementById("dBack").onclick=closeSub;
document.getElementById("dAdd").onclick=()=>addTo(top_().mods);
document.getElementById("dAmb").onclick=()=>{
  if(!editing())return toast("Activez d'abord le mode édition");
  ambiance(top_());
};

/* ---------- panneaux ---------- */
const scrim=document.getElementById("scrim"),sheet=document.getElementById("sheet");
scrim.onclick=close_;
function close_(){sheet.classList.remove("on");scrim.classList.remove("on");sheet.innerHTML=""}
function open_(html){sheet.innerHTML='<div class="grab"></div>'+html;sheet.classList.add("on");scrim.classList.add("on");sheet.scrollTop=0}

document.getElementById("tEdit").onclick=e=>{
  document.body.classList.toggle("edit");
  e.currentTarget.classList.toggle("act",editing());
  document.getElementById("addPage").style.display=editing()?"block":"none";
  refresh();
  if(editing())toast(narrow()?"Édition activée. Grille libre sur écran large.":"Grille active. Poignée pour déplacer, coin bas droit pour agrandir.");
};
document.getElementById("addMod").onclick=()=>addTo(page().mods);
function addTo(arr){
  if(!editing())return;
  open_(`<h2>Ajouter un module</h2><div class="picker">${Object.entries(TYPES).map(([k,v])=>`<button data-t="${k}">${v.n}</button>`).join("")}</div>`);
  sheet.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{
    const m={id:uid(),t:b.dataset.t,bg:"glass",align:"left",size:"m",v:"start",x:0,y:rows(arr),w:4,h:2,level:60};
    arr.push(m);save();close_();refresh();inspector(m,arr);
  });
}
document.getElementById("addPage").onclick=()=>askText("Nom de la nouvelle page","").then(n=>{
  if(!n)return;
  const p={id:uid(),name:n,mods:[]};S.pages.push(p);cur=p.id;save();render(true);
});
function pageMenu(p){
  open_(`<h2>Page</h2>
  <div class="f"><label>Nom</label><input id="pn" value="${esc(p.name)}"></div>
  <div class="card-f"><label>Image de fond de la page</label>
    ${p.img?`<img class="prev" src="${p.img}">`:""}
    <input type="file" accept="image/*" id="pim">
    ${p.img?`<div class="f" style="margin-top:10px"><label>Assombrissement</label><input type="range" id="pdim" min="0" max="85" value="${p.dim||0}"></div>
      <div class="f"><label>Flou</label><input type="range" id="pbl" min="0" max="24" value="${p.blur||0}"></div>
      <button class="mini" id="pdel">Retirer l'image</button>`:""}</div>
  ${S.pages.length>1?'<button class="mini" id="prm" style="margin-bottom:10px">Supprimer cette page</button>':""}
  <button class="btn ghost" id="done">Terminé</button>`);
  sheet.querySelector("#pn").oninput=e=>{p.name=e.target.value;save();render(false)};
  sheet.querySelector("#pim").onchange=async e=>{if(e.target.files[0]){p.img=await shrink(e.target.files[0],1600);save();applyPageBg();pageMenu(p)}};
  const d=sheet.querySelector("#pdel");if(d)d.onclick=()=>{delete p.img;save();applyPageBg();pageMenu(p)};
  const dm=sheet.querySelector("#pdim");if(dm)dm.oninput=e=>{p.dim=+e.target.value;save();applyPageBg()};
  const bl=sheet.querySelector("#pbl");if(bl)bl.oninput=e=>{p.blur=+e.target.value;save();applyPageBg()};
  const rm=sheet.querySelector("#prm");
  if(rm)rm.onclick=()=>ask("Supprimer la page et son contenu ?").then(ok=>{
    if(!ok)return;S.pages=S.pages.filter(x=>x!==p);cur=S.pages[0].id;save();close_();render(true);
  });
  sheet.querySelector("#done").onclick=close_;
}

function listField(k,items,sub){
  return `<div>${(items||[]).map((it,j)=>`<div class="listrow">${sub.map(f=>
    f==="net"
      ?`<select data-li="${k}" data-j="${j}" data-f="net">${Object.entries(NETS).map(([v,n])=>`<option value="${v}"${it.net===v?" selected":""}>${n[1]}</option>`).join("")}</select>`
      :`<input data-li="${k}" data-j="${j}" data-f="${f}" placeholder="${f==="url"?"adresse":f}" value="${esc(it[f]||"")}">`
  ).join("")}<button class="mini" data-del="${k}" data-j="${j}">Retirer</button></div>`).join("")}</div>
  <button class="mini" data-add="${k}">+ Ajouter</button>`;
}

function inspector(m,arr){
  const T=TYPES[m.t];let h=`<h2>${T.n}</h2>`;
  T.f.forEach(([k,type,label,sub])=>{
    h+=`<div class="f"><label>${label}</label>`;
    if(type==="text")h+=`<input data-k="${k}" value="${esc(m[k]||"")}">`;
    else if(type==="area")h+=`<textarea data-k="${k}">${esc(m[k]||"")}</textarea>`;
    else if(type==="range")h+=`<input type="range" min="0" max="100" step="5" data-k="${k}" value="${m[k]||60}">`;
    else if(type==="image")h+=`${m[k]?`<img class="prev" src="${m[k]}">`:""}<input type="file" accept="image/*" data-img="${k}">${m[k]?`<button class="mini" id="tobg" style="margin-top:8px">Utiliser en fond du module</button>`:""}`;
    else if(type==="images")h+=`<div class="thumbs" data-th="${k}">${(m[k]||[]).map((s,j)=>`<div><img src="${s}"><button data-rm="${j}">✕</button></div>`).join("")}</div><input type="file" accept="image/*" multiple data-imgs="${k}">`;
    else if(type==="list")h+=listField(k,m[k],sub);
    h+=`</div>`;
  });
  h+=`<div class="card-f"><label>Fond image du module</label>
    ${m.bgImg?`<img class="prev" src="${m.bgImg}">`:""}
    <input type="file" accept="image/*" id="mbgf">
    ${m.bgImg?`<div class="f" style="margin-top:10px"><label>Assombrissement</label><input type="range" data-k="bgDim" min="0" max="85" value="${m.bgDim||0}"></div>
      <div class="f"><label>Flou</label><input type="range" data-k="bgBlur" min="0" max="20" value="${m.bgBlur||0}"></div>
      <div class="f"><label>Couleur du texte</label><div class="seg" data-seg="txt">
        <button data-v="light">Clair</button><button data-v="dark">Sombre</button></div></div>
      <button class="mini" id="mbgdel">Retirer le fond</button>`:""}
  </div>
  <div class="card-f"><label>Au clic sur ce module</label>
    ${m.sub?`<input id="subname" value="${esc((S.subs[m.sub]||{}).name||"")}" placeholder="Titre de la sous-page" style="margin-bottom:8px">
      <div class="two"><button class="mini" id="subopen">Ouvrir</button><button class="mini" id="subdel">Retirer</button></div>`
    :`<button class="mini" id="submake">Créer une sous-page</button>`}
  </div>
  <div class="f"><label>Largeur</label><div class="seg" data-num="w">
    <button data-v="1">1/4</button><button data-v="2">1/2</button><button data-v="3">3/4</button><button data-v="4">1/1</button></div></div>
  <div class="f"><label>Position dans la ligne</label><div class="seg" id="pos">
    <button data-v="l">Gauche</button><button data-v="c">Centre</button><button data-v="r">Droite</button></div>
    <p class="note">Placement libre au doigt sur écran large, avec la poignée du module.</p></div>
  <div class="f"><label>Hauteur</label><div class="two">
    <button class="mini" id="hm">Moins</button><button class="mini" id="hp">Plus</button></div>
    <p class="note">Hauteur actuelle : <span id="hv">${m.h}</span> lignes. Le coin bas droit du module fait la même chose au doigt.</p></div>
  <div class="f"><label>Contenu vertical</label><div class="seg" data-seg="v">
    <button data-v="start">Haut</button><button data-v="center">Centre</button><button data-v="end">Bas</button></div></div>
  <div class="f"><label>Fond</label><div class="seg" data-seg="bg">
    <button data-v="glass">Verre</button><button data-v="solid">Plein</button><button data-v="plain">Sans fond</button></div>
    <p class="note">Sans fond pose le texte directement sur le fond du site. Le cadre en pointillés visible ici disparaît hors du mode édition.</p></div>
  <div class="f"><label>Alignement du texte</label><div class="seg" data-seg="align">
    <button data-v="left">Gauche</button><button data-v="center">Centre</button><button data-v="right">Droite</button></div></div>
  <div class="f"><label>Taille du texte</label><div class="seg" data-seg="size">
    <button data-v="s">S</button><button data-v="m">M</button><button data-v="l">L</button><button data-v="xl">XL</button></div></div>
  <div class="f"><label>Couleur du module</label><div class="two">
    <input type="color" data-k="accent" value="${m.accent||S.theme.accent}">
    <button class="mini" data-reset="accent">Couleur globale</button></div></div>
  <div class="two" style="margin-top:6px"><button class="mini" id="dup">Dupliquer</button><button class="mini" id="del">Supprimer</button></div>
  <button class="btn ghost" id="done">Terminé</button>`;
  open_(h);
  const up=()=>{save();refresh()};
  sheet.querySelectorAll("[data-k]").forEach(i=>i.oninput=()=>{m[i.dataset.k]=i.type==="range"?+i.value:i.value;up()});
  sheet.querySelectorAll("[data-seg]").forEach(g=>{
    const key=g.dataset.seg,def={txt:"light",bg:"glass",align:"left",size:"m",v:"start"}[key];
    g.querySelectorAll("button").forEach(b=>{
      if((m[key]||def)===b.dataset.v)b.classList.add("on");
      b.onclick=()=>{m[key]=b.dataset.v;g.querySelectorAll("button").forEach(x=>x.classList.remove("on"));b.classList.add("on");up()};
    });
  });
  const wg=sheet.querySelector("[data-num=w]");
  wg.querySelectorAll("button").forEach(b=>{
    if(m.w==+b.dataset.v)b.classList.add("on");
    b.onclick=()=>{m.w=+b.dataset.v;m.x=clamp(m.x,0,COLS-m.w);m.man=true;
      wg.querySelectorAll("button").forEach(x=>x.classList.remove("on"));b.classList.add("on");up()};
  });
  sheet.querySelectorAll("#pos button").forEach(b=>{
    const v=b.dataset.v,tx=v==="l"?0:v==="c"?Math.floor((COLS-m.w)/2):COLS-m.w;
    if(m.x===tx)b.classList.add("on");
    b.onclick=()=>{m.x=v==="l"?0:v==="c"?Math.floor((COLS-m.w)/2):COLS-m.w;
      sheet.querySelectorAll("#pos button").forEach(x=>x.classList.remove("on"));b.classList.add("on");up()};
  });
  sheet.querySelector("#hp").onclick=()=>{m.h++;m.man=true;sheet.querySelector("#hv").textContent=m.h;up()};
  sheet.querySelector("#hm").onclick=()=>{if(m.h>1){m.h--;m.man=true;sheet.querySelector("#hv").textContent=m.h;up()}};
  sheet.querySelector("[data-reset]").onclick=()=>{delete m.accent;up();inspector(m,arr)};
  sheet.querySelectorAll("[data-img]").forEach(i=>i.onchange=async()=>{if(i.files[0]){m[i.dataset.img]=await shrink(i.files[0],1200);up();inspector(m,arr)}});
  sheet.querySelectorAll("[data-imgs]").forEach(i=>i.onchange=async()=>{
    const k=i.dataset.imgs;m[k]=m[k]||[];
    for(const f of i.files)m[k].push(await shrink(f,1200));
    up();inspector(m,arr);
  });
  sheet.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{m[b.closest("[data-th]").dataset.th].splice(+b.dataset.rm,1);up();inspector(m,arr)});
  sheet.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const k=b.dataset.add;m[k]=m[k]||[];m[k].push(k==="items"&&m.t==="reseaux"?{net:"linkedin",url:""}:{});up();inspector(m,arr)});
  sheet.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{m[b.dataset.del].splice(+b.dataset.j,1);up();inspector(m,arr)});
  sheet.querySelectorAll("[data-li]").forEach(i=>{
    const ev=i.tagName==="SELECT"?"onchange":"oninput";
    i[ev]=()=>{m[i.dataset.li][+i.dataset.j][i.dataset.f]=i.value;up()};
  });

  const tb=sheet.querySelector("#tobg");
  if(tb)tb.onclick=()=>{m.bgImg=m.photo;delete m.photo;m.txt=m.txt||"light";if(m.bgDim==null)m.bgDim=35;up();inspector(m,arr)};
  sheet.querySelector("#mbgf").onchange=async e=>{
    if(!e.target.files[0])return;
    m.bgImg=await shrink(e.target.files[0],1600);m.txt=m.txt||"light";if(m.bgDim==null)m.bgDim=35;up();inspector(m,arr);
  };
  const bd=sheet.querySelector("#mbgdel");
  if(bd)bd.onclick=()=>{delete m.bgImg;delete m.txt;up();inspector(m,arr)};
  const mk=sheet.querySelector("#submake");
  if(mk)mk.onclick=()=>{const id=uid();S.subs[id]={name:m.heading||"Sous-page",mods:[],img:"",dim:25,blur:0,txt:"light"};m.sub=id;up();inspector(m,arr)};
  const sn=sheet.querySelector("#subname");
  if(sn)sn.oninput=()=>{S.subs[m.sub].name=sn.value;save();if(stack.length)document.getElementById("dTitle").textContent=sn.value};
  const so=sheet.querySelector("#subopen");
  if(so)so.onclick=()=>{const el=document.querySelector(`.mod[data-id="${m.id}"]`);close_();if(el)openSub(m.sub,el)};
  const sd=sheet.querySelector("#subdel");
  if(sd)sd.onclick=()=>ask("Retirer la sous-page et son contenu ?","Retirer").then(ok=>{
    if(!ok)return;delete S.subs[m.sub];delete m.sub;up();inspector(m,arr);
  });
  sheet.querySelector("#dup").onclick=()=>{const cp=structuredClone(m);cp.id=uid();delete cp.sub;cp.y=m.y+m.h;arr.push(cp);up();close_()};
  sheet.querySelector("#del").onclick=()=>ask("Supprimer ce module ?").then(ok=>{
    if(!ok)return;
    if(m.sub)delete S.subs[m.sub];
    const j=arr.indexOf(m);if(j>-1)arr.splice(j,1);
    up();close_();
  });
  sheet.querySelector("#done").onclick=close_;
}

function ambiance(sub){
  open_(`<h2>Ambiance de la page</h2>
  <div class="f"><label>Titre</label><input id="snm" value="${esc(sub.name||"")}"></div>
  <div class="card-f"><label>Image de fond</label>
    ${sub.img?`<img class="prev" src="${sub.img}">`:""}
    <input type="file" accept="image/*" id="sim">
    ${sub.img?'<button class="mini" id="sdel" style="margin-top:8px">Retirer l\'image</button>':""}</div>
  <div class="f"><label>Assombrissement</label><input type="range" id="sdim" min="0" max="85" value="${sub.dim||0}"></div>
  <div class="f"><label>Flou du fond</label><input type="range" id="sbl" min="0" max="24" value="${sub.blur||0}"></div>
  <div class="f"><label>Couleur du texte</label><div class="seg" id="stx">
    <button data-v="light">Clair</button><button data-v="dark">Sombre</button></div></div>
  <button class="btn ghost" id="done">Terminé</button>`);
  sheet.querySelector("#snm").oninput=e=>{sub.name=e.target.value;save();document.getElementById("dTitle").textContent=e.target.value};
  sheet.querySelector("#sim").onchange=async e=>{if(e.target.files[0]){sub.img=await shrink(e.target.files[0],1600);save();paintSub(false);ambiance(sub)}};
  const d=sheet.querySelector("#sdel");if(d)d.onclick=()=>{sub.img="";save();paintSub(false);ambiance(sub)};
  sheet.querySelector("#sdim").oninput=e=>{sub.dim=+e.target.value;save();dbg.style.setProperty("--dim",e.target.value/100)};
  sheet.querySelector("#sbl").oninput=e=>{sub.blur=+e.target.value;save();dbg.style.filter=`blur(${e.target.value}px)`};
  sheet.querySelectorAll("#stx button").forEach(b=>{
    if((sub.txt||"light")===b.dataset.v)b.classList.add("on");
    b.onclick=()=>{sub.txt=b.dataset.v;sheet.querySelectorAll("#stx button").forEach(x=>x.classList.remove("on"));b.classList.add("on");save();paintSub(false)};
  });
  sheet.querySelector("#done").onclick=close_;
}

function shrink(file,max){
  return new Promise(res=>{
    const r=new FileReader();
    r.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        const s=Math.min(1,max/Math.max(img.width,img.height));
        const c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        let q=.72,out=c.toDataURL("image/jpeg",q);
        while(out.length>820000&&q>.35){q-=.08;out=c.toDataURL("image/jpeg",q)}
        res(out);
      };img.src=r.result;
    };r.readAsDataURL(file);
  });
}

document.getElementById("tTheme").onclick=()=>{
  const t=S.theme;
  open_(`<h2>Réglages</h2>
  <div class="f"><label>Mode</label><div class="seg" id="sm">
    <button data-v="light">Clair</button><button data-v="dark">Sombre</button></div></div>
  <div class="f"><label>Ambiance</label><div class="amb" id="amb">${AMB.map((a,i)=>`<button data-i="${i}" style="background:linear-gradient(135deg,${a[1]},${a[2]},${a[3]})" title="${a[0]}"></button>`).join("")}</div></div>
  <div class="f"><label>Couleurs personnalisées</label><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
    <input type="color" id="c1" value="${t.c1}"><input type="color" id="c2" value="${t.c2}"><input type="color" id="c3" value="${t.c3}"></div></div>
  <div class="f"><label>Couleur d'accent</label><input type="color" id="ac" value="${t.accent}"></div>
  <div class="f"><label>Intensité des couleurs</label><input type="range" id="tint" min="0" max="100" value="${t.tint}"></div>
  <div class="f"><label>Flou du verre</label><input type="range" id="blur" min="0" max="60" value="${t.blur}"></div>
  <div class="f"><label>Arrondi des coins</label><input type="range" id="rad" min="0" max="34" value="${t.radius}"></div>
  <div class="f"><label>Taille du texte</label><input type="range" id="fs" min="85" max="125" value="${t.fs}"></div>
  <div class="card-f"><label>Mes réseaux, affichés en pied de page</label>
    ${listField("socials",S.socials,["net","url"])}</div>
  <div class="f"><label>Titre du site</label><input id="bn" value="${esc(S.brand)}"></div>
  <div class="f"><label>Pied de page</label><input id="ft" value="${esc(S.foot)}"></div>
  <div class="two"><button class="mini" id="exp">Exporter</button><button class="mini" id="imp">Importer</button></div>
  <button class="btn ghost" id="done">Terminé</button>
  <p class="dl">Sauvegarde locale sur cet appareil</p>`);
  const u=()=>{save();applyTheme()},reopen=()=>{const y=sheet.scrollTop;document.getElementById("tTheme").onclick();sheet.scrollTop=y};
  sheet.querySelectorAll("#sm button").forEach(b=>{
    if(t.mode===b.dataset.v)b.classList.add("on");
    b.onclick=()=>{t.mode=b.dataset.v;sheet.querySelectorAll("#sm button").forEach(x=>x.classList.remove("on"));b.classList.add("on");u()};
  });
  sheet.querySelectorAll("#amb button").forEach(b=>b.onclick=()=>{
    const a=AMB[+b.dataset.i];t.c1=a[1];t.c2=a[2];t.c3=a[3];u();
    sheet.querySelector("#c1").value=a[1];sheet.querySelector("#c2").value=a[2];sheet.querySelector("#c3").value=a[3];
  });
  ["c1","c2","c3"].forEach(k=>sheet.querySelector("#"+k).oninput=e=>{t[k]=e.target.value;u()});
  sheet.querySelector("#ac").oninput=e=>{t.accent=e.target.value;u()};
  [["tint","tint"],["blur","blur"],["rad","radius"],["fs","fs"]].forEach(([id,k])=>sheet.querySelector("#"+id).oninput=e=>{t[k]=+e.target.value;u()});
  sheet.querySelectorAll("[data-li]").forEach(i=>{
    const ev=i.tagName==="SELECT"?"onchange":"oninput";
    i[ev]=()=>{S.socials[+i.dataset.j][i.dataset.f]=i.value;save();render(false)};
  });
  sheet.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{S.socials.push({net:"linkedin",url:""});save();render(false);reopen()});
  sheet.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{S.socials.splice(+b.dataset.j,1);save();render(false);reopen()});
  sheet.querySelector("#bn").oninput=e=>{S.brand=e.target.value;save();document.getElementById("brand").textContent=e.target.value};
  sheet.querySelector("#ft").oninput=e=>{S.foot=e.target.value;save();render(false)};
  sheet.querySelector("#exp").onclick=()=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:"application/json"}));
    a.download="portfolio.json";a.click();toast("Fichier exporté");
  };
  sheet.querySelector("#imp").onclick=()=>{
    const i=document.createElement("input");i.type="file";i.accept=".json";
    i.onchange=()=>{const r=new FileReader();r.onload=()=>{try{S=JSON.parse(r.result);S.subs=S.subs||{};S.socials=S.socials||[];cur=S.pages[0].id;stack=[];detail.classList.remove("on");document.body.classList.remove("lock");save();close_();render(true);toast("Importé")}catch(e){toast("Fichier invalide")}};r.readAsText(i.files[0])};
    i.click();
  };
  sheet.querySelector("#done").onclick=close_;
};
document.getElementById("tOut").onclick=()=>ask("Se déconnecter ?","Se déconnecter").then(ok=>{if(ok)Store.signOut()});
if(GUEST_HINT)document.getElementById("ghint").textContent="Accès invité : "+GUEST_HINT;
addEventListener("store:error",e=>toast("Enregistrement impossible. "+e.detail));

let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>refresh(),250)});
applyTheme();
