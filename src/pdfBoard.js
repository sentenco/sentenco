// The Sentenco player: a small browser for class. Lessons, PDFs and the whiteboard are tabs, and + opens a new tab.
// Plain JavaScript on purpose: it draws on canvases and keeps lesson frames alive between tabs. PdfBoard.jsx mounts it.
// PDFs and writing are saved only in this browser (IndexedDB "sentenco-board"); nothing is uploaded,
// except the trial class PDFs: those are kept in the owner's account (trialStore.js).

import { folders, LANGS, SLIDES, slide, WHO } from "./trialClass";
import { PLAYER_START } from "./playerWindow";
import { lightPdf } from "./lightPdf";

const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
let lib;
// The PDF reader is loaded only when the first PDF is opened.
function pdfLib() {
  return (lib ??= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = PDFJS + "pdf.min.js";
    s.integrity = "sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e";
    s.crossOrigin = "anonymous";
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; ok(window.pdfjsLib); };
    s.onerror = () => { lib = null; s.remove(); no(new Error("library")); };
    document.head.append(s);
  }));
}

const THEMES = ["coral", "navy", "sky", "sage", "rose"];
const HTML = `<header>
  <img id="logo" src="/logo-sentenco.png" alt="Sentenco">
  <button id="home" title="Back to Homeroom" aria-label="Back to Homeroom"><i aria-hidden="true">home</i></button>
  <div id="tabs"></div>
  <button id="plus" title="New tab" aria-label="New tab"><i aria-hidden="true">add</i></button>
  <input id="file" type="file" accept="application/pdf,.pdf" multiple hidden>
  <input id="tfile" type="file" accept="application/pdf,.pdf" multiple hidden>
</header>
<div id="bars">
  <div class="bar" id="lbar" hidden>
    <button id="back" title="Choose another lesson" aria-label="Choose another lesson"><i aria-hidden="true">apps</i></button>
    <div class="field"><i aria-hidden="true">school</i><b id="lname"></b></div>
    <button id="lout" title="Zoom out" aria-label="Zoom out"><i aria-hidden="true">remove</i></button><button id="lfit" title="Show the whole slide">100%</button><button id="lin" title="Zoom in" aria-label="Zoom in"><i aria-hidden="true">add</i></button>
  </div>
  <div class="bar" id="pbar" hidden>
    <button id="pback" title="Choose another trial lesson" aria-label="Choose another trial lesson"><i aria-hidden="true">apps</i></button>
    <button id="pprev" title="Previous page" aria-label="Previous page"><i aria-hidden="true">chevron_left</i></button><button id="pnext" title="Next page" aria-label="Next page"><i aria-hidden="true">chevron_right</i></button>
    <label class="field"><i aria-hidden="true" id="picon">description</i><b id="pname"></b><input id="pnum" inputmode="numeric" aria-label="Page number"><span id="ptot"></span></label>
    <div class="langs" role="group" aria-label="Translation language"></div><button id="tr" aria-pressed="false"><i aria-hidden="true">translate</i><span>Translate</span></button>
    <button id="zout" title="Zoom out" aria-label="Zoom out"><i aria-hidden="true">remove</i></button><button id="zfit" title="Show the whole page">100%</button><button id="zin" title="Zoom in" aria-label="Zoom in"><i aria-hidden="true">add</i></button>
  </div>
  <div class="bar" id="bbar" hidden>
    <button id="sprev" title="Previous board" aria-label="Previous board"><i aria-hidden="true">chevron_left</i></button><button id="snext" title="Next board" aria-label="Next board"><i aria-hidden="true">chevron_right</i></button>
    <label class="field"><i aria-hidden="true">draw</i><b>Board</b><input id="snum" inputmode="numeric" aria-label="Board number"><span id="stot"></span></label>
    <button id="snew" title="New board" aria-label="New board"><i aria-hidden="true">note_add</i></button><button id="paper" title="Plain, lines or dots" aria-label="Plain, lines or dots"><i aria-hidden="true">grid_on</i></button><button id="sdel" title="Delete this board" aria-label="Delete this board"><i aria-hidden="true">delete</i></button>
  </div>
</div>
<main id="stage">
  <section class="pane" id="pd" aria-label="Page">
    <div class="scroll" id="ps"><div id="pages"></div></div>
    <div class="scroll off" id="ls"></div>
    <div id="empty">
      <div id="themes" role="group" aria-label="Theme">${THEMES.map(t=>`<button class="th" data-look="${t}"><u></u>${t[0].toUpperCase()+t.slice(1)}</button>`).join("")}</div>
      <h1 id="ask"></h1>
      <div id="cards">
        <button class="card" id="lessons2"><i aria-hidden="true">school</i><b>Sentenco lesson</b><small>Pick from your lessons</small></button>
        <button class="card" id="open2"><i aria-hidden="true">description</i><b>PDF</b><small>Open it or drop it here</small></button>
        <button class="card" id="trial" hidden><i aria-hidden="true">co_present</i><b>Trial class</b><small>Lesson and feedback</small></button>
        <button class="card" id="addTr" hidden><i aria-hidden="true">translate</i><b>Google Translate</b><small>Opens in a small window</small></button>
      </div>
    </div>
    <div id="recent" hidden>
      <div class="ftop"><div><button id="rback" title="Back" aria-label="Back"><i aria-hidden="true">chevron_left</i></button><h1></h1></div><button id="rnew"><i aria-hidden="true"></i><span></span></button></div>
      <div id="rlist"></div>
    </div>
    <div id="folder" hidden>
      <div class="ftop"><h1>Choose your trial lesson</h1><div class="seg" id="who" role="group" aria-label="Who the lesson is for">${WHO.map(([k,n])=>`<button data-who="${k}">${n.replace("&","&amp;")}</button>`).join("")}</div></div>
      <div id="trials"></div>
      <div class="ftop"><button id="tadd"><i aria-hidden="true">add</i>Add PDF</button><p id="tsave"><i aria-hidden="true">cloud_done</i><span aria-live="polite"></span></p><div class="langrow"><span>Translate to</span><div class="langs" role="group" aria-label="Translation language"></div></div></div>
    </div>
  </section>
  <section class="pane" id="bd" aria-label="Whiteboard">
    <div class="scroll" id="bs"><div class="sf" id="sheet"><canvas class="ink"></canvas></div></div>
  </section>
</main>
<div id="dock" role="toolbar" aria-label="Writing tools">
  <button data-t="hand" title="Select (V)" aria-label="Select"><i aria-hidden="true">arrow_selector_tool</i></button>
  <button data-t="text" title="Text (T)" aria-label="Text"><i aria-hidden="true">title</i></button>
  <button data-m="draw" class="mn" title="Draw (P)" aria-label="Draw"><i aria-hidden="true">edit</i><em class="car"></em></button>
  <button data-m="shape" class="mn" title="Shapes (S)" aria-label="Shapes"><i aria-hidden="true">arrow_right_alt</i><em class="car"></em></button>
  <button data-m="stamp" class="mn" title="Stamps" aria-label="Stamps"><i aria-hidden="true">check</i><em class="car"></em></button>
  <button data-m="point" class="mn" title="Pointer (L)" aria-label="Pointer"><i aria-hidden="true">flare</i><em class="car"></em></button>
  <button data-t="erase" title="Eraser (E)" aria-label="Eraser"><i aria-hidden="true">ink_eraser</i></button>
  <hr><button id="fmt" class="mn" title="Color and size" aria-label="Color and size"><em class="car"></em></button><hr>
  <button id="undo" title="Undo" aria-label="Undo"><i aria-hidden="true">undo</i></button><button id="redo" title="Redo" aria-label="Redo"><i aria-hidden="true">redo</i></button>
  <button id="clr" class="mn" title="Clear" aria-label="Clear"><i aria-hidden="true">delete_sweep</i><em class="car"></em></button>
</div>
<div id="menu" role="dialog" aria-label="Tool options" hidden></div>
<div id="selbar" role="toolbar" aria-label="What you chose" hidden>
  <span id="selcols"></span><hr>
  <button id="selw" title="Thinner or thicker" aria-label="Thinner or thicker"><i aria-hidden="true">line_weight</i></button>
  <button id="seldup" title="Copy (Ctrl D)" aria-label="Copy"><i aria-hidden="true">content_copy</i></button>
  <button id="selfront" title="Bring to front" aria-label="Bring to front"><i aria-hidden="true">flip_to_front</i></button>
  <button id="seldel" class="red" title="Delete" aria-label="Delete"><i aria-hidden="true">delete</i></button>
</div>
<div id="tip" aria-hidden="true" hidden></div>
<div id="toast" role="status" hidden><span></span><button></button></div>`;

export function mountPdfBoard(root, { onHome }) {
const stop=new AbortController(), signal=stop.signal;
root.innerHTML=HTML;
const $=i=>root.querySelector("#"+i), all=q=>root.querySelectorAll(q), U=1000, AIR=28, uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), DPR=()=>Math.min(2.5,window.devicePixelRatio||1);
const COLORS=[["Navy","#1B2A4A"],["Black","#000000"],["White","#FFFFFF"],["Gray","#8A8FA8"],["Red","#E0362C"],["Orange","#FF7A2F"],["Yellow","#FFD400"],["Green","#16803C"],["Teal","#14A3A3"],["Blue","#2563EB"],["Purple","#7C4DDB"],["Pink","#E0458F"]];
// Line widths are in thousandths of the page width. The slider in Color and size goes from the first to the second number.
const WIDTHS={pen:[1,20],mark:[8,60],shape:[1,20]}, STEPS={pen:[2.5,5,10],mark:[16,26,42],shape:[2,4,8],text:[24,34,52],stamp:[40,56,80]}, PAPERS=["","lines","dots"];
const DRAWS=[["pen","Pen","edit"],["mark","Highlighter","ink_highlighter"]];
const SHAPES=[["line","Line","horizontal_rule"],["arrow","Arrow","arrow_right_alt"],["arrow2","Double arrow","sync_alt"],["box","Box","crop_square"],["oval","Circle","circle"]];
const STAMPS=[["check","Check","check","#16803C"],["x","Cross","close","#E0362C"],["star","Star","star","#F5A700"],["heart","Heart","favorite","#E0362C"],["q","Question mark","question_mark","#1B2A4A"],["arrow","Arrow","arrow_forward","#2563EB"]];
const POINTERS=[["laser","Laser pointer","flare"],["spot","Spotlight","highlight"]];
// Stamps are drawn from the Material icon outlines (24 by 24), so they look the same whatever fonts have loaded.
const GLYPH={check:"M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",x:"M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  star:"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",heart:"M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
  q:"M11.07 12.85c.77-1.39 2.25-2.21 3.11-3.44.91-1.29.4-3.7-2.18-3.7-1.69 0-2.52 1.28-2.87 2.34L6.54 6.96C7.25 4.83 9.18 3 11.99 3c2.35 0 3.96 1.07 4.78 2.41.7 1.15 1.11 3.3.03 4.9-1.2 1.77-2.35 2.31-2.97 3.45-.25.46-.35.76-.35 2.24h-2.89c-.01-.78-.13-2.05.48-3.15zM14 20c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z",arrow:"M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"};
const STAMP=Object.fromEntries(STAMPS.map(([k,,n,c])=>[k,{n,c,d:new Path2D(GLYPH[k])}]));
// Everything that is saved. Drawings are measured in thousandths of the page width, so they fit any window size.
let S={view:"pdf",tool:"pen",color:{pen:"#1B2A4A",mark:"#FFD400",text:"#1B2A4A",shape:"#E0362C"},width:{pen:5,mark:26,shape:4},tsize:34,ssize:56,bold:false,fill:false,draw:"pen",shape:"arrow",stamp:"check",point:"laser",docs:[],cur:"",sheets:[{id:uid(),items:[]}],sheet:0,paper:"",theme:"coral",
  hold:{lesson:"hand",pdf:"pen",board:"pen",feedback:"text"},lang:"he",who:"kids",tr:false,win:null,before:"",more:false,list:""};

/* ---- saving in this browser ----
   Opening the board always starts clean. Only a refresh brings the work back, so an accident in class loses nothing.
   The writing is kept in the window's own storage (WORK): a refresh keeps it, closing the window clears it. Only writing
   too big for that goes next to the open PDFs, under the window's id (sid). What a closed window left there is deleted at
   the next opening.
   The theme, the translation language and the window size for teaching are the teacher's choice, so they are remembered. */
const SID="sentenco-board", WORK="sentenco-board-work", KEEP=["theme","win","lang"];
let sid="", again=false, unlock;
try{sid=sessionStorage.getItem(SID)||"";again=!!sid&&performance.getEntriesByType("navigation")[0]?.type==="reload"}catch{/* private window: every opening starts clean */}
if(!again)sid=uid();
try{sessionStorage.setItem(SID,sid)}catch{/* private window */}
navigator.locks?.request("board:"+sid,()=>new Promise(ok=>unlock=ok));
async function tidy(){const open=new Set([sid,"trial"]);for(const l of(await navigator.locks?.query())?.held||[])if(l.name.startsWith("board:"))open.add(l.name.slice(6));
  const old=(await kv("readonly",s=>s.getAllKeys())).filter(k=>k!=="setup"&&!/^(files:|lessons:|file\/)/.test(k)&&!open.has(k.split("/")[0]));const mine=new Set((await folder()).map(t=>"trial/"+t.id));old.push(...(await kv("readonly",s=>s.getAllKeys())).filter(k=>k.startsWith("trial/")&&!mine.has(k)));
  if(old.length)await kv("readwrite",s=>{for(const k of old)s.delete(k);return s.count()});
  // Saved PDFs that are in nobody's list any more.
  await kv("readwrite",s=>{const r=s.getAllKeys();r.onsuccess=()=>{const lists=r.result.filter(k=>k.startsWith("files:")),used=new Set();let left=lists.length;
    const done=()=>{for(const k of r.result)if(k.startsWith("file/")&&!used.has(k))s.delete(k)};if(!left)return done();
    for(const k of lists){const q=s.get(k);q.onsuccess=()=>{for(const t of q.result)used.add("file/"+t.id);if(!--left)done()}}};return r})}
let dead=false, dbp, warned=false, timer=0;
const db=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open("sentenco-board",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kv=async(mode,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction("kv",mode),r=f(t.objectStore("kv"));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})};
const oops=()=>{if(!warned){warned=true;toast("This browser can't save your work. Keep this window open.")}};
const put=(k,v)=>kv("readwrite",s=>s.put(v,k)).catch(oops), del=k=>kv("readwrite",s=>s.delete(k)).catch(()=>{});
let big=false;
const flush=()=>{clearTimeout(timer);timer=0;put("setup",Object.fromEntries(KEEP.map(k=>[k,S[k]])));const work=JSON.stringify(S);
  try{if(work.length>2e6)throw 0;sessionStorage.setItem(WORK,work);if(big)del(sid+"/state");big=false}
  catch{big=true;try{sessionStorage.removeItem(WORK)}catch{/* private window */}put(sid+"/state",JSON.parse(work))}};
function kept(){try{const w=sessionStorage.getItem(WORK);if(again&&w)return JSON.parse(w);sessionStorage.removeItem(WORK)}catch{/* private window */}return null}
const save=()=>{clearTimeout(timer);timer=setTimeout(flush,300)};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&timer)flush()},{signal});
window.addEventListener("pagehide",()=>{if(timer)flush()},{signal});

let tt;
function toast(msg,act,fn){const t=$("toast"),[s,b]=t.children;s.textContent=msg;b.textContent=act||"OK";b.onclick=()=>{t.hidden=true;fn?.()};t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,7000)}

/* ---- drawing ----
   On a page: pen and highlighter lines {k,c,w,p}, shapes {k:"shape",t,c,w,a:[x1,y1,x2,y2],f}, stamps {k:"stamp",t,s,x,y}
   and text {k,c,s,x,y,t,b}. Handwriting written in one go shares a g, so it moves as one piece. */
const paths=new WeakMap(), font=(s,b)=>`${b?700:500} ${s}px Figtree, system-ui, sans-serif`, meas=document.createElement("canvas").getContext("2d");
function path(it){let o=paths.get(it);if(o&&o.n===it.p.length)return o.d;const p=it.p,d=new Path2D();d.moveTo(p[0],p[1]);
  for(let i=2;i<p.length-2;i+=2)d.quadraticCurveTo(p[i],p[i+1],(p[i]+p[i+2])/2,(p[i+1]+p[i+3])/2);
  d.lineTo(p[p.length-2]+(p.length===2?.01:0),p[p.length-1]);paths.set(it,{n:p.length,d});return d}
function box(it){meas.font=font(it.s,it.b);const l=it.t.split("\n");return[it.x,it.y,Math.max(...l.map(t=>meas.measureText(t).width)),l.length*it.s*1.3]}
const arrowy=it=>it.k==="shape"&&/arrow/.test(it.t), head=it=>Math.max(it.w*3.2,12);
// The outline of anything on a page: [left, top, right, bottom].
function bb(it){if(it.k==="text"){const[a,b,w,h]=box(it);return[a,b,a+w,b+h]}
  if(it.k==="stamp")return[it.x-it.s/2,it.y-it.s/2,it.x+it.s/2,it.y+it.s/2];
  const p=it.k==="shape"?it.a:it.p,r=arrowy(it)?head(it):it.w/2;let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
  for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);c=Math.max(c,p[i]);b=Math.min(b,p[i+1]);d=Math.max(d,p[i+1])}return[a-r,b-r,c+r,d+r]}
function shapePath(it){const[a,b,c,d]=it.a,g=new Path2D();
  if(it.t==="box"){g.rect(Math.min(a,c),Math.min(b,d),Math.abs(c-a),Math.abs(d-b));return g}
  if(it.t==="oval"){g.ellipse((a+c)/2,(b+d)/2,Math.abs(c-a)/2,Math.abs(d-b)/2,0,0,Math.PI*2);return g}
  g.moveTo(a,b);g.lineTo(c,d);if(Math.hypot(c-a,d-b)<1)return g;const h=head(it),tip=(x,y,fx,fy)=>{const t=Math.atan2(y-fy,x-fx);for(const s of[-1,1]){g.moveTo(x,y);g.lineTo(x-h*Math.cos(t+s*.5),y-h*Math.sin(t+s*.5))}};
  if(it.t!=="line")tip(c,d,a,b);if(it.t==="arrow2")tip(a,b,c,d);return g}
function drawItem(x,it){
  if(it.k==="text"){x.fillStyle=it.c;x.font=font(it.s,it.b);it.t.split("\n").forEach((t,i)=>x.fillText(t,it.x,it.y+it.s*(1.3*i+1)));return}
  if(it.k==="stamp"){const s=STAMP[it.t];if(!s)return;const k=it.s/24;x.save();x.translate(it.x-it.s/2,it.y-it.s/2);x.scale(k,k);
    x.strokeStyle="#fff";x.lineWidth=2.2;x.lineJoin="round";x.stroke(s.d);x.fillStyle=it.c||s.c;x.fill(s.d);x.restore();return}
  if(it.k==="shape"){const g=shapePath(it);x.strokeStyle=it.c;x.lineWidth=it.w;if(it.f&&/box|oval/.test(it.t)){x.globalAlpha=.3;x.fillStyle=it.c;x.fill(g);x.globalAlpha=1}x.stroke(g);return}
  x.globalAlpha=it.k==="mark"?.38:1;x.strokeStyle=it.c;x.lineWidth=it.w;x.stroke(path(it));x.globalAlpha=1}
// Moves or resizes anything with f, a function from a point to its new place. k is how much bigger it gets.
function warp(it,f,k=1){const m=a=>{const o=[];for(let i=0;i<a.length;i+=2){const[x,y]=f(a[i],a[i+1]);o.push(+x.toFixed(1),+y.toFixed(1))}return o};
  if(it.k==="text"||it.k==="stamp"){const[x,y]=f(it.x,it.y);return{...it,x:+x.toFixed(1),y:+y.toFixed(1),s:Math.max(8,+(it.s*k).toFixed(1))}}
  return it.k==="shape"?{...it,a:m(it.a)}:{...it,p:m(it.p)}}
const shift=(it,dx,dy)=>warp(it,(x,y)=>[x+dx,y+dy]);
// A surface is one page you can write on: a PDF page or the board.
const sheetSf={el:$("sheet"),ink:$("sheet").firstElementChild,where:()=>({sheet:S.sheets[S.sheet].id})};
let pages=[];
const doc=()=>S.docs.find(d=>d.id===S.cur);
// An empty page always gives the same empty list, so "did anything change?" is answered correctly on the first click.
const NONE=Object.freeze([]);
function items(w){return(w.sheet?S.sheets.find(s=>s.id===w.sheet)?.items:S.docs.find(d=>d.id===w.doc)?.ink[w.page])||NONE}
function setItems(w,v){if(w.sheet){const s=S.sheets.find(x=>x.id===w.sheet);if(s)s.items=v}else{const d=S.docs.find(x=>x.id===w.doc);if(d)d.ink[w.page]=v}}
const setup=(x,k,off)=>{x.setTransform(k,0,0,k,0,-off*k);x.lineCap=x.lineJoin="round";x.textBaseline="alphabetic"};
// Each page keeps a picture of what is already on it (base), so while you write only the new line is drawn on top.
function paint(sf,live){const W=sf.el.clientWidth,H=sf.el.clientHeight,c=sf.ink;if(!W||sf.away)return;
  const r=Math.min(DPR(),4096/W,8192/H),w=Math.round(W*r),h=Math.round(H*r);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const k=w/U,off=sf.off||0,list=items(sf.where()),ed=editing?.sf===sf?editing.it:null,hide=sf.hide||null,key=[list,w,h,off,ed,hide];
  let b=sf.base;if(!b||!sf.made||sf.made.some((v,i)=>v!==key[i])){b??=sf.base=document.createElement("canvas");if(b.width!==w||b.height!==h){b.width=w;b.height=h}
    const y=b.getContext("2d");y.setTransform(1,0,0,1,0,0);y.clearRect(0,0,w,h);setup(y,k,off);for(const it of list)if(it!==ed&&!hide?.has(it))drawItem(y,it);sf.made=key}
  const x=c.getContext("2d");x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.drawImage(b,0,0);setup(x,k,off);
  if(live)for(const it of[].concat(live))drawItem(x,it);
  over(x,sf,k,off,live);if(sel?.sf===sf)placeSel()}
const queued=new Map();
function ask(sf,live){if(!queued.has(sf))requestAnimationFrame(()=>{const l=queued.get(sf);queued.delete(sf);if(!dead)paint(sf,l)});queued.set(sf,live)}
const paintAll=()=>{paint(sheetSf);pages.forEach(p=>paint(p));const f=frames.get(S.cur);if(f)paint(f)};
const surfaces=()=>[sheetSf,...pages,...frames.values()];

/* ---- choosing what is on a page (the Select tool) ---- */
let sel=null;
const chosen=sf=>sel?.sf===sf?items(sf.where()).filter(i=>sel.set.has(i)):[];
const union=l=>l.map(bb).reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]);
const pad=(r,p)=>[r[0]-p,r[1]-p,r[2]+p,r[3]+p], corners=r=>[[r[0],r[1]],[r[2],r[1]],[r[0],r[3]],[r[2],r[3]]];
const team=(l,it)=>it.g?l.filter(i=>i.g===it.g):[it];
const topAt=(l,x,y,r)=>{for(let i=l.length-1;i>=0;i--)if(hit(l[i],x,y,r))return l[i];return null};
const onePx=sf=>U/(sf.el.clientWidth||1);
function cornerAt(sf,x,y){const s=chosen(sf);if(!s.length||S.tool!=="hand")return -1;const px=onePx(sf);return corners(pad(union(s),6*px)).findIndex(([a,b])=>Math.abs(x-a)<10*px&&Math.abs(y-b)<10*px)}
function choose(sf,l){const was=sel?.sf;sel=l.length?{sf,set:new Set(l)}:null;if(was&&was!==sf)ask(was);ask(sf);if(!sel)$("selbar").hidden=true}
function unselect(){if(!sel)return;const s=sel.sf;sel=null;$("selbar").hidden=true;ask(s)}
// Changes everything chosen with f, in one step you can undo.
function editSel(f){const sf=sel?.sf;if(!sf)return;const w=sf.where(),m=new Map();const next=items(w).map(i=>{if(!sel.set.has(i))return i;const n=f(i);m.set(i,n);return n});
  if(!m.size)return unselect();change(w,next);sel={sf,set:new Set(m.values())};ask(sf)}
const recolor=c=>editSel(i=>({...i,c}));
function reweigh(){const l=chosen(sel?.sf);if(!l.length)return;const key=i=>i.k==="text"||i.k==="stamp"?"s":"w",f=l[0],st=STEPS[f.k],n=Math.max(0,st.findIndex(v=>v>f[key(f)]+.01));editSel(i=>({...i,[key(i)]:STEPS[i.k][n]}))}
function delSel(){const sf=sel?.sf;if(!sf)return;const w=sf.where();change(w,items(w).filter(i=>!sel.set.has(i)));unselect();ask(sf);toast("Deleted","Undo",undo)}
function dupSel(){const sf=sel?.sf;if(!sf)return;const w=sf.where(),g=new Map(),copies=chosen(sf).map(i=>shift({...i,g:i.g&&(g.get(i.g)||g.set(i.g,uid()).get(i.g))},20,20));
  change(w,[...items(w),...copies]);sel={sf,set:new Set(copies)};ask(sf)}
function frontSel(){const sf=sel?.sf;if(!sf)return;const w=sf.where(),l=items(w);change(w,[...l.filter(i=>!sel.set.has(i)),...l.filter(i=>sel.set.has(i))]);ask(sf)}
// The small bar over what you chose: color, size, copy, to the front, delete.
function placeSel(){const b=$("selbar");if(!sel||S.tool!=="hand"){b.hidden=true;return}const sf=sel.sf,l=chosen(sf),r=sf.ink.getBoundingClientRect();
  if(!l.length||sf.hide||!r.width||sf.away||sf.el.checkVisibility?.({visibilityProperty:true})===false){b.hidden=true;if(!l.length&&!sf.hide)sel=null;return}
  const q=r.width/U,[a,t,c,d]=union(l),off=sf.off||0;b.hidden=false;const bw=b.offsetWidth,bh=b.offsetHeight;
  let top=r.top+(t-off)*q-bh-16;if(top<8)top=Math.min(innerHeight-bh-8,r.top+(d-off)*q+16);
  b.style.left=clamp(r.left+(a+c)/2*q-bw/2,8,Math.max(8,innerWidth-bw-8))+"px";b.style.top=top+"px";
  const now=l[0].c||STAMP[l[0].t]?.c;for(const x of $("selcols").children)x.setAttribute("aria-pressed",x.dataset.c===now)}
// What is drawn on top and never saved: the chosen box, the selection rectangle, the laser and the spotlight.
function over(x,sf,k,off,live){const px=onePx(sf);
  const s=S.tool!=="hand"?[]:sf.hide?(live?[].concat(live):[]):chosen(sf);
  if(s.length){const r=pad(union(s),6*px);x.save();x.strokeStyle="#2563EB";x.lineWidth=1.5*px;x.setLineDash([5*px,4*px]);x.strokeRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);x.setLineDash([]);x.fillStyle="#fff";
    for(const[a,b]of corners(r)){x.beginPath();x.rect(a-5*px,b-5*px,10*px,10*px);x.fill();x.stroke()}x.restore()}
  if(sf.marq){const[a,b,c,d]=sf.marq;x.save();x.fillStyle="#2563EB14";x.strokeStyle="#2563EB";x.lineWidth=1.5*px;x.setLineDash([5*px,4*px]);x.fillRect(a,b,c-a,d-b);x.strokeRect(a,b,c-a,d-b);x.restore()}
  if(sf.trail?.length>1){const now=performance.now(),t=sf.trail;x.save();x.strokeStyle="#FF2D2D";
    for(let i=1;i<t.length;i++){x.globalAlpha=Math.max(0,1-(now-t[i].t)/LASER)*.7;x.lineWidth=(2+3*(i/t.length))*px;x.beginPath();x.moveTo(t[i-1].x,t[i-1].y);x.lineTo(t[i].x,t[i].y);x.stroke()}x.restore()}
  if(sf.laser&&sf.dot){const[a,b]=sf.dot;x.save();x.fillStyle="#FF2D2D";x.globalAlpha=.22;x.beginPath();x.arc(a,b,14*px,0,7);x.fill();x.globalAlpha=1;x.beginPath();x.arc(a,b,6.5*px,0,7);x.fill();x.restore()}
  if(sf.spot){const[a,b]=sf.spot,R=110*px*k,cx=a*k,cy=(b-off)*k,g=x.createRadialGradient(cx,cy,R*.82,cx,cy,R);x.save();x.setTransform(1,0,0,1,0,0);g.addColorStop(0,"rgba(15,22,40,0)");g.addColorStop(1,"rgba(15,22,40,.55)");x.fillStyle=g;x.fillRect(0,0,x.canvas.width,x.canvas.height);x.restore()}}
// The laser line fades out by itself.
const LASER=700, beams=new Set();
function beam(sf){if(!beams.size)requestAnimationFrame(tick);beams.add(sf)}
function tick(){const now=performance.now();for(const sf of beams){sf.trail=(sf.trail||[]).filter(p=>now-p.t<LASER);if(!sf.trail.length)beams.delete(sf);paint(sf)}if(beams.size&&!dead)requestAnimationFrame(tick)}

/* ---- undo ---- */
let past=[],future=[];
const did=op=>{past.push(op);if(past.length>300)past.shift();future=[];tools();save()};
function change(w,after){const before=items(w);setItems(w,after);did({w,undo:()=>setItems(w,before),redo:()=>setItems(w,after)})}
async function step(from,to,key){endText();const op=from.pop();if(!op)return;op[key]();to.push(op);
  if(op.w?.doc&&S.docs.some(d=>d.id===op.w.doc)){await visit(op.w.doc);if(pages.length&&!onScreen(op.w.page))goPage(op.w.page)}
  if(op.w?.sheet){setView("board");const i=S.sheets.findIndex(s=>s.id===op.w.sheet);if(i>=0)S.sheet=i}
  board();paintAll();tools();save()}
const undo=()=>step(past,future,"undo"), redo=()=>step(future,past,"redo");

/* ---- pen, highlighter, shapes, stamps, pointer, eraser, text ---- */
let editing=null, lastInk=null;
const at=(sf,e)=>{const r=sf.ink.getBoundingClientRect();return[(e.clientX-r.left)/r.width*U,(e.clientY-r.top)/r.width*U+(sf.off||0)]};
const segNear=(x,y,ax,ay,bx,by,R)=>{const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-ax-t*dx,y-ay-t*dy)<R};
function hit(it,x,y,r){if(it.k==="text"||it.k==="stamp"){const[a,b,c,d]=bb(it);return x>a-r&&x<c+r&&y>b-r&&y<d+r}
  const R=r+it.w/2;
  if(it.k==="shape"){const[a,b,c,d]=it.a,l=Math.min(a,c),t=Math.min(b,d),R2=Math.max(a,c),B=Math.max(b,d);
    if(it.t==="box")return it.f&&x>l&&x<R2&&y>t&&y<B||segNear(x,y,l,t,R2,t,R)||segNear(x,y,R2,t,R2,B,R)||segNear(x,y,R2,B,l,B,R)||segNear(x,y,l,B,l,t,R);
    if(it.t==="oval"){const rx=(R2-l)/2||1,ry=(B-t)/2||1,q=Math.hypot((x-l-rx)/rx,(y-t-ry)/ry);return it.f&&q<1||Math.abs(q-1)*Math.min(rx,ry)<R}
    return segNear(x,y,a,b,c,d,R+(arrowy(it)?4:0))}
  const p=it.p;for(let i=0;i<p.length;i+=2)if(segNear(x,y,p[i],p[i+1],p[i+2]??p[i],p[i+3]??p[i+1],R))return true;return false}
const meets=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1], inBox=(r,x,y)=>x>r[0]&&x<r[2]&&y>r[1]&&y<r[3];
// Follows one press until it lets go. conv turns an event into a point on this page's screen (lessons sit in a frame).
function track(e,src,conv,sf,move,up){const id=e.pointerId,mv=ev=>{if(ev.pointerId!==id)return;const l=ev.getCoalescedEvents?.();for(const q of l?.length?l:[ev]){const[a,b]=at(sf,conv(q));move(a,b,q)}},
  end=ev=>{if(ev.pointerId!==id)return;for(const[n,f]of L)src.removeEventListener(n,f,true);up(ev)},L=[["pointermove",mv],["pointerup",end],["pointercancel",end]];
  for(const[n,f]of L)src.addEventListener(n,f,true)}
// Lines written one right after the other, close together, are one piece: a word moves as a word.
function groupOf(w,live,t){const key=JSON.stringify(w),l=lastInk;lastInk={key,t:performance.now()};
  if(l&&l.key===key&&t-l.t<1200){const mates=items(w).filter(i=>i.g===l.g&&i.k===live.k);if(mates.length&&meets(pad(union(mates),45),bb(live))){lastInk.g=l.g;return l.g}}
  return lastInk.g=uid()}
// Shift keeps lines straight (every 45 degrees) and boxes and circles even.
function bend(it,x,y,a,b,even){if(!even)return[a,b];if(/box|oval/.test(it.t)){const d=Math.max(Math.abs(a-x),Math.abs(b-y));return[x+Math.sign(a-x||1)*d,y+Math.sign(b-y||1)*d]}
  const r=Math.hypot(a-x,b-y),t=Math.round(Math.atan2(b-y,a-x)/(Math.PI/4))*Math.PI/4;return[x+r*Math.cos(t),y+r*Math.sin(t)]}
const fix=v=>+v.toFixed(1);
function listen(sf){const c=sf.ink;
  c.addEventListener("pointerdown",e=>{
  if(e.button||S.tool==="hand"||!e.isPrimary)return;e.preventDefault();closeMenu();
  if(editing){endText();if(S.tool==="text")return}
  document.activeElement?.blur?.();
  const t=S.tool,w=sf.where(),start=items(w),[x,y]=at(sf,e),down=performance.now(),me=ev=>ev;let live=null,moved=false;
  try{c.setPointerCapture(e.pointerId)}catch{/* not available in this browser */}
  if(t==="laser"||t==="spot")return;
  if(t==="stamp"){change(w,[...start,{k:"stamp",t:S.stamp,s:S.ssize,x:fix(x),y:fix(y)}]);ask(sf);return}
  const found=t==="text"?start.findLast(i=>i.k==="text"&&hit(i,x,y,6)):null;
  if(t==="pen"||t==="mark"){live={k:t,c:S.color[t],w:S.width[t],p:[fix(x),fix(y)]};ask(sf,live)}
  if(t==="shape"){live={k:"shape",t:S.shape,c:S.color.shape,w:S.width.shape,a:[fix(x),fix(y),fix(x),fix(y)]};if(S.fill&&/box|oval/.test(S.shape))live.f=1}
  let last=[x,y];
  // Check the whole way from the last point, so a fast swipe doesn't jump over anything.
  const rub=(a,b)=>{const[u,v0]=last,n=Math.ceil(Math.hypot(a-u,b-v0)/8)||1;last=[a,b];const v=items(w),keep=v.filter(i=>{for(let k=0;k<=n;k++)if(hit(i,u+(a-u)*k/n,v0+(b-v0)*k/n,12))return false;return true});if(keep.length<v.length){setItems(w,keep);ask(sf)}};
  if(t==="erase")rub(x,y);
  track(e,c,me,sf,(a,b,q)=>{
      if(live?.p){const p=live.p;if(Math.hypot(a-p[p.length-2],b-p[p.length-1])>.6)p.push(fix(a),fix(b))}
      else if(live){const[m,n]=bend(live,x,y,a,b,q.shiftKey);live.a=[live.a[0],live.a[1],fix(m),fix(n)]}
      else if(t==="erase")rub(a,b);
      else if(found&&(moved||Math.hypot(a-x,b-y)>5)){moved=true;setItems(w,start.map(i=>i===found?{...found,x:fix(found.x+a-x),y:fix(found.y+b-y)}:i));ask(sf)}
      if(live)ask(sf,live)},
    ev=>{const now=items(w);
      if(live?.p){live.g=groupOf(w,live,down);change(w,[...now,live])}
      else if(live){const[a,b,m,n]=live.a;if(Math.hypot(m-a,n-b)>3)change(w,[...now,live])}
      else if(now!==start){setItems(w,start);change(w,now)}
      else if(t==="text"&&ev.type==="pointerup")startText(sf,w,found,x,y);
      ask(sf)})});
  // The laser and the spotlight follow the mouse without a click.
  c.addEventListener("pointermove",e=>{if(S.tool!=="laser"&&S.tool!=="spot"||e.pointerType==="touch"&&!e.buttons)return;const l=e.getCoalescedEvents?.(),now=performance.now();
    if(S.tool==="spot"){sf.spot=at(sf,e);ask(sf);return}
    sf.laser=true;sf.trail||=[];for(const q of l?.length?l:[e]){const[a,b]=at(sf,q);sf.trail.push({x:a,y:b,t:now});sf.dot=[a,b]}beam(sf)});
  c.addEventListener("pointerleave",()=>{if(sf.spot||sf.laser){sf.spot=null;sf.laser=false;sf.trail=[];ask(sf)}})}
function startText(sf,w,it,x,y){const s=it?.s??S.tsize,c=it?.c??S.color.text,b=it?it.b:S.bold,a=document.createElement("textarea");unselect();
  x=it?.x??x;y=it?.y??y-s*.65;editing={sf,w,it,a,x,y,s,c,b};a.setAttribute("aria-label","Type here");a.value=it?.t||"";
  a.oninput=fitText;a.onblur=endText;a.onkeydown=e=>{if(e.key==="Escape")endText()};sf.el.append(a);fitText();a.focus();ask(sf)}
function fitText(){const{sf,a,x,y,s,c,b}=editing,k=sf.el.clientWidth/U,[,,w,h]=box({x,y,s,b,t:a.value||"Type"});
  Object.assign(a.style,{left:x*k+"px",top:(y-(sf.off||0))*k+"px",fontSize:s*k+"px",fontWeight:b?700:500,color:c,width:w*k+s*k+"px",height:h*k+2+"px"})}
function endText(){if(!editing)return;const{sf,w,it,a,x,y,s,c,b}=editing,t=a.value.trimEnd();editing=null;a.onblur=null;a.remove();
  const v=items(w),n=t.trim()?{...it,k:"text",c,s,x:fix(x),y:fix(y),t,b:b?1:undefined}:null;
  if(it?it.t!==t:n)change(w,it?v.flatMap(i=>i===it?(n?[n]:[]):[i]):[...v,n]);ask(sf)}

/* ---- the Select tool ----
   Press on anything you wrote to choose it, then drag it, or drag a corner to make it bigger or smaller.
   Press on an empty spot and drag to choose everything in a box. Shift adds to what is chosen; Alt takes one line of a word. */
let clicked=null;
function selDown(sf,e,src,conv,canBox){const[x,y]=at(sf,conv(e)),w=sf.where(),l=items(w),px=onePx(sf),cn=cornerAt(sf,x,y),s=chosen(sf);let mode="";
  if(cn>=0)mode="size";
  else{const it=topAt(l,x,y,6*px);
    if(it){if(!sel?.set.has(it)){const t=e.altKey?[it]:team(l,it);choose(sf,e.shiftKey?[...s,...t]:t)}mode="move"}
    else if(s.length&&inBox(pad(union(s),6*px),x,y))mode="move";
    else if(canBox&&l.length){mode="box";if(!e.shiftKey)unselect()}
    else return false}
  e.preventDefault();e.stopPropagation();endText();closeMenu();
  const from=chosen(sf),r0=from.length?union(from):null,keep=e.shiftKey?new Set(from):null;let out=null,moved=false;
  try{src.setPointerCapture(e.pointerId)}catch{/* not available in this browser */}
  track(e,src,conv,sf,(a,b)=>{if(!moved&&Math.hypot(a-x,b-y)<3*px)return;moved=true;
      if(mode==="box"){sf.marq=[Math.min(x,a),Math.min(y,b),Math.max(x,a),Math.max(y,b)];ask(sf);return}
      sf.hide=new Set(from);$("selbar").hidden=true;
      if(mode==="move")out=from.map(i=>shift(i,a-x,b-y));
      else{const[ox,oy]=corners(r0)[3-cn],[cx,cy]=corners(r0)[cn],k=Math.max(.08,((a-ox)*(cx-ox)+(b-oy)*(cy-oy))/((cx-ox)**2+(cy-oy)**2||1));out=from.map(i=>warp(i,(p,q)=>[ox+(p-ox)*k,oy+(q-oy)*k],k))}
      ask(sf,out)},
    ()=>{sf.hide=null;
      if(mode==="box"){const m=sf.marq;sf.marq=null;if(m){const l2=items(w),got=l2.filter(i=>meets(bb(i),m)).flatMap(i=>team(l2,i));choose(sf,[...new Set([...(keep||[]),...got])])}else ask(sf);return}
      if(moved&&out){const m=new Map(from.map((i,n)=>[i,out[n]]));change(w,items(w).map(i=>m.get(i)||i));sel={sf,set:new Set(out)};clicked=null}
      else if(mode==="move"&&from.length===1&&from[0].k==="text"){if(clicked?.it===from[0]&&performance.now()-clicked.t<450){clicked=null;startText(sf,w,from[0])}else clicked={it:from[0],t:performance.now()}}
      ask(sf)});
  return true}
const surfaceAt=(id,e)=>(id==="bs"?[sheetSf]:pages.filter(p=>!p.away)).find(p=>inBox((r=>[r.left,r.top,r.right,r.bottom])(p.ink.getBoundingClientRect()),e.clientX,e.clientY));
// Over a lesson the Select tool still clicks the lesson's buttons. Only a press on your own writing is taken.
function lessonDown(f,e){if(S.tool!=="hand"||e.button||!e.isPrimary||e.pointerType==="touch"||!items(f.where()).length&&!sel)return;
  const conv=q=>{const r=f.ink.getBoundingClientRect(),k=r.width/parseFloat(f.frame.style.width);return{clientX:r.left+q.clientX*k,clientY:r.top+q.clientY*k}};
  const win=f.frame.contentWindow,d=win.document.documentElement;if(!selDown(f,e,d,conv,false))return unselect();
  // Letting go also counts as a click; that click must not reach the lesson.
  const no=c=>{c.stopPropagation();c.preventDefault()};win.addEventListener("click",no,true);win.addEventListener("pointerup",()=>setTimeout(()=>win.removeEventListener("click",no,true)),{capture:true,once:true})}

/* ---- the menus over the tools ---- */
let menuFor="";
function closeMenu(){if(!menuFor)return;menuFor="";$("menu").hidden=true;for(const b of all("#dock .mn"))b.setAttribute("aria-expanded","false")}
const row=(pick,icon,name,on,cls="")=>`<button class="row ${cls}" data-pick="${pick}" aria-pressed="${!!on}"><i aria-hidden="true" class="${/star|favorite/.test(icon)?"fill":""}">${icon}</i><span>${name}</span></button>`;
const tile=(pick,icon,name,on,c)=>`<button class="tile" data-pick="${pick}" aria-pressed="${!!on}" title="${name}" aria-label="${name}"${c?` style="color:${c}"`:""}><i aria-hidden="true" class="${/star|favorite/.test(icon)?"fill":""}">${icon}</i></button>`;
const fkind=()=>["pen","mark","text","shape","stamp"].includes(S.tool)?S.tool:S.draw;
function menuHTML(m){const k=kind(),pg2=k==="board"?["this board","all boards"]:k==="lesson"||k==="feedback"?["this slide","all slides"]:["this page","all pages"];
  if(m==="draw")return DRAWS.map(([t,n,i])=>row("tool:"+t,i,n,S.tool===t)).join("");
  if(m==="shape")return`<div class="tiles">${SHAPES.map(([t,n,i])=>tile("shape:"+t,i,n,S.tool==="shape"&&S.shape===t)).join("")}</div><hr>${row("fill","crop_square","Filled shapes",S.fill)}`;
  if(m==="stamp")return`<div class="tiles">${STAMPS.map(([t,n,i,c])=>tile("stamp:"+t,i,n,S.tool==="stamp"&&S.stamp===t,c)).join("")}</div>`;
  if(m==="point")return POINTERS.map(([t,n,i])=>row("tool:"+t,i,n,S.tool===t)).join("");
  if(m==="clr")return row("wipe:page","delete_sweep",(k==="board"?"Clear ":"Clear my writing on ")+pg2[0])+row("wipe:doc","layers_clear",(k==="board"?"Clear ":"Clear my writing on ")+pg2[1])+row("wipe:all","delete_forever","Clear everything","","red");
  const f=fkind(),s=sel&&S.tool==="hand"?chosen(sel.sf):[],now=s.length?s[0].c||STAMP[s[0].t]?.c:f==="stamp"?"":S.color[f],seg=(key,vals,cur)=>`<div class="seg">${["Small","Medium","Big"].map((n,i)=>`<button data-pick="${key}:${vals[i]}" aria-pressed="${cur===vals[i]}">${n}</button>`).join("")}</div>`;
  let h="";
  if(s.length||f!=="stamp")h+=`<h4>Color</h4><div class="cols">${COLORS.map(([n,c])=>`<button class="c" style="--c:${c}" data-pick="color:${c}" title="${n}" aria-label="${n}" aria-pressed="${now===c}"></button>`).join("")}</div>`;
  if(s.length)return h;
  if(WIDTHS[f])h+=`<h4>Thickness</h4><div class="thick"><input type="range" min="${WIDTHS[f][0]}" max="${WIDTHS[f][1]}" step=".5" value="${S.width[f]}" aria-label="Thickness"><u style="--w:${S.width[f]}"></u></div>`;
  if(f==="text")h+=`<h4>Text size</h4>${seg("tsize",STEPS.text,S.tsize)}${row("bold","format_bold","Bold",S.bold)}`;
  if(f==="stamp")h+=`<h4>Stamp size</h4>${seg("ssize",STEPS.stamp,S.ssize)}`;
  return h}
function openMenu(m,b){if(menuFor===m)return closeMenu();menuFor=m;const el=$("menu");el.dataset.m=m;el.innerHTML=menuHTML(m);el.hidden=false;
  for(const x of all("#dock .mn"))x.setAttribute("aria-expanded",x===b);placeMenu(b)}
function placeMenu(b){const el=$("menu"),a=b.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;el.style.left=clamp(a.left+a.width/2-w/2,8,Math.max(8,innerWidth-w-8))+"px";el.style.top=Math.max(8,a.top-h-10)+"px"}
const redraw=()=>{if(!menuFor)return;const b=menuFor==="fmt"?$("fmt"):menuFor==="clr"?$("clr"):root.querySelector(`[data-m="${menuFor}"]`);$("menu").innerHTML=menuHTML(menuFor);placeMenu(b)};
$("menu").addEventListener("click",e=>{const b=e.target.closest("[data-pick]");if(!b)return;const[k,v]=b.dataset.pick.split(":");
  if(k==="tool"){tool(v);return closeMenu()}
  if(k==="shape"){S.shape=v;tool("shape");return closeMenu()}
  if(k==="stamp"){S.stamp=v;tool("stamp");return closeMenu()}
  if(k==="fill"){S.fill=!S.fill;if(S.tool!=="shape")tool("shape")}
  if(k==="wipe"){closeMenu();return wipe(v)}
  if(k==="color"){if(sel&&S.tool==="hand"&&chosen(sel.sf).length)recolor(v);else{const f=fkind();if(S.tool!==f)tool(f);S.color[f]=v}}
  if(k==="tsize"||k==="ssize")S[k]=+v;
  if(k==="bold")S.bold=!S.bold;
  tools();save();redraw()});
$("menu").addEventListener("input",e=>{if(e.target.type!=="range")return;const f=fkind(),v=+e.target.value;S.width[f]=v;e.target.nextElementSibling.style.setProperty("--w",v);if(S.tool!==f)tool(f);save()});
root.addEventListener("pointerdown",e=>{if(menuFor&&!e.target.closest("#menu,#dock .mn"))closeMenu()},{signal,capture:true});
window.addEventListener("blur",closeMenu,{signal});
// Clear: this page, every page of this tab, or everything. One Undo brings it all back.
function wipe(v){endText();unselect();const k=kind(),d=doc(),keys=x=>Object.keys(x.ink||{}).map(p=>({doc:x.id,page:p}));
  const here=k==="board"?sheetSf.where():k==="lesson"?frameOf(d).where():{doc:S.cur,page:pg()};
  const l=v==="page"?[here]:v==="doc"?(k==="board"?S.sheets.map(s=>({sheet:s.id})):keys(d)):[...S.sheets.map(s=>({sheet:s.id})),...S.docs.flatMap(keys)];
  const before=l.map(items);if(!before.some(x=>x.length))return toast("There is nothing to clear.");
  const redo=()=>l.forEach(w=>setItems(w,[])),back=()=>l.forEach((w,i)=>setItems(w,before[i]));redo();did({w:here,undo:back,redo});paintAll();toast("Cleared","Undo",undo)}

/* ---- PDF ---- */
let pdf=null, job=0;
const size=p=>{const s=$("ps");p.w=Math.max(80,Math.floor(Math.min(s.offsetWidth-AIR,(s.offsetHeight-AIR)/p.ratio)*doc().zoom));p.el.style.width=p.w+"px";p.el.style.height=Math.floor(p.w*p.ratio)+"px";p.el.style.setProperty("--w",p.w+"px")};
async function draw(p){if(p.away||!p.page)return;const W=p.w;if(!W||p.done===W)return;p.task?.cancel();
  const v1=p.page.getViewport({scale:1}),r=Math.min(DPR(),5000/W,5000/(W*p.ratio)),v=p.page.getViewport({scale:W*r/v1.width}),c=document.createElement("canvas");
  c.width=Math.round(v.width);c.height=Math.round(v.height);const t=p.task=p.page.render({canvasContext:c.getContext("2d"),viewport:v});
  try{await t.promise;if(p.task!==t)return;p.task=null;p.done=W;p.pic?.remove();p.pic=c;p.el.prepend(c)}catch(e){if(e?.name!=="RenderingCancelledException")console.error(e)}}
function drop(p){p.away=true;p.base=null;p.made=null;p.task?.cancel();p.task=null;p.done=0;p.pic?.remove();p.pic=null;p.ink.width=p.ink.height=1}
async function openDoc(id){endText();const me=++job;pages.forEach(drop);pages=[];$("pages").replaceChildren();const old=pdf;pdf=null;old?.destroy();
  S.cur=id;if(id){S.more=false;S.list=""}save();tabs();const d=doc();$("ptot").textContent="";showLesson();if(!d||d.lesson||d.folder)return;if(d.feedback)return feedback(d);
  let buf=fresh.get(id);
  try{buf??=await kv("readonly",s=>s.get(sid+"/pdf:"+id));if(!buf)throw Error("missing");
    const LIB=await pdfLib();const got=await LIB.getDocument({data:new Uint8Array(buf.slice(0)),isEvalSupported:false}).promise;if(me!==job)return got.destroy();
    const all=await Promise.all(Array.from({length:got.numPages},(_,i)=>got.getPage(i+1)));if(me!==job)return got.destroy();pdf=got;
    pages=all.map((page,i)=>{const v=page.getViewport({scale:1}),el=document.createElement("div"),ink=document.createElement("canvas");el.className="sf";ink.className="ink";el.append(ink);
      const p={el,ink,page,ratio:v.height/v.width,away:true,where:()=>({doc:id,page:i})};listen(p);size(p);return p});
    $("pages").replaceChildren(...pages.map(p=>p.el));show();
  }catch(e){if(me!==job)return;console.warn(e);if(e?.message==="library")return toast("The PDF reader didn't load. Check your internet, then click the PDF again.","Try again",()=>openDoc(id));S.docs=S.docs.filter(x=>x.id!==id);del(sid+"/pdf:"+id);fresh.delete(id);
    toast(e?.name==="PasswordException"?`${d.name} has a password, so it can't open here.`:`${d.name} couldn't be opened.`);await openDoc(S.docs.at(-1)?.id||"")}}
const fresh=new Map();
async function add(files){let last="";for(const f of files){if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name)){toast("Please choose a PDF file.");continue}
    const id=uid(),buf=await f.arrayBuffer();fresh.set(id,buf);put(sid+"/pdf:"+id,buf);S.docs.push({id,file:keepFile(f),name:f.name.replace(/\.pdf$/i,""),ink:{},zoom:1,pos:[0,0]});last=id}
  if(last)await visit(last)}
/* ---- recent PDFs and lessons ----
   Each teacher has a list in this browser: "files:<user>" and "lessons:<user>". The PDFs themselves are under "file/".
   Clicking PDF or Sentenco lesson shows the list, newest first. Writing is never part of it. */
const RECENT={files:{title:"Your PDFs",icon:"description",add:"add",more:"Open another PDF",none:"No PDFs here yet."},lessons:{title:"Recent lessons",icon:"school",add:"apps",more:"All lessons",none:"No lessons here yet."}};
let me="", mine={files:[],lessons:[]}, opening=0;
async function load(){const who=me,get=async k=>who?await kv("readonly",s=>s.get(k+":"+who))||[]:[],[files,lessons]=await Promise.all([get("files"),get("lessons")]);if(who===me&&!dead)mine={files,lessons}}
// Changes a list in one step, so two windows can't undo each other's changes.
const edit=(k,f,also)=>{const at=k+":"+me;return kv("readwrite",s=>{const r=s.get(at);r.onsuccess=()=>s.put(f(r.result||[]),at);also?.(s);return r}).then(load)};
const first=t=>l=>[t,...l.filter(x=>x.id!==t.id)];
function keepFile(f){if(!me)return"";const name=f.name.replace(/\.pdf$/i,""),t={id:mine.files.find(x=>x.name===name&&x.size===f.size)?.id||uid(),name,size:f.size,at:Date.now()};
  edit("files",first(t),s=>s.put(new Blob([f],{type:"application/pdf"}),"file/"+t.id)).then(()=>navigator.storage?.persist?.()).catch(()=>toast(`${name} is open, but it couldn't be saved. This browser may be out of space.`));return t.id}
async function openFile(t){const open=S.docs.find(d=>d.file===t.id),turn=++opening;edit("files",first({...t,at:Date.now()})).catch(()=>{});if(open)return visit(open.id);
  let buf;try{buf=await(await kv("readonly",s=>s.get("file/"+t.id))).arrayBuffer()}catch{return toast(`${t.name} couldn't be opened. Open the PDF again from your computer.`)}
  if(dead||turn!==opening)return;const id=uid();fresh.set(id,buf);put(sid+"/pdf:"+id,buf);S.docs.push({id,file:t.id,name:t.name,ink:{},zoom:1,pos:[0,0]});await visit(id)}
const plain=p=>p.split("#")[0];
// "/library/curriculum/a1/unit/2/lesson/4" is A1 Kids, Unit 2, Lesson 4. Other lessons say which part of Sentenco they are from.
function place(path){const m=/\/curriculum\/(?:(teens|adults)\/)?([abc][12])\/unit\/(\w+)\/lesson\/(\w+)/i.exec(path),cap=t=>t[0].toUpperCase()+t.slice(1);if(m)return`${m[2].toUpperCase()} ${cap(m[1]||"kids")}, Unit ${m[3]}, Lesson ${m[4]}`;
  const part=plain(path).split("?")[0].split("/").filter(x=>x&&x!=="library")[0]||"lesson";return{"customized-lessons":"Custom Lessons",storybook:"Story Book",spark:"Spark Class"}[part]||cap(part.replace(/-/g," "))}
function keepLesson(d,f){const now=d.path+"|"+f.named;if(!me||f.kept===now)return;f.kept=now;const id=plain(d.path),old=mine.lessons.find(x=>x.id===id);
  edit("lessons",l=>first({id,path:d.path,from:d.from||HOME,size:d.size,name:f.named?d.name:old?.name||place(d.path),at:Date.now()})(l).slice(0,30)).catch(()=>{})}
function openLesson(t){const open=S.docs.find(d=>d.lesson&&plain(d.path)===t.id);if(open)return visit(open.id);
  const d={id:uid(),lesson:true,name:t.name,path:t.path,from:t.from,size:t.size,ink:{},zoom:1};S.docs.push(d);visit(d.id)}
function list(k){S.list=k;layout();tabs();save()}
function day(at){const a=new Date(at),n=Math.round((new Date().setHours(0,0,0,0)-new Date(at).setHours(0,0,0,0))/864e5);return n<1?"Today":n<2?"Yesterday":a.toLocaleDateString("en-GB",{day:"numeric",month:"short",...(a.getFullYear()===new Date().getFullYear()?{}:{year:"numeric"})})}
async function showRecent(){await load().catch(()=>{});const k=S.list,r=RECENT[k];if(dead||!r)return;const el=(tag,cls,text="")=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
  $("recent").querySelector("h1").textContent=r.title;$("rnew").firstChild.textContent=r.add;$("rnew").lastChild.textContent=r.more;
  $("rlist").replaceChildren(...mine[k].map(t=>{const w=el("div","slot"),b=el("button","go"),i=el("i","",r.icon),x=el("button","x"),c=el("i","","close");i.ariaHidden=c.ariaHidden="true";b.title=t.name;
    b.append(i,el("b","",t.name),el("small","",(k==="lessons"&&place(t.path)!==t.name?place(t.path)+" · ":"")+day(t.at)));b.onclick=()=>k==="files"?openFile(t):openLesson(t);
    x.append(c);x.title="Remove from the list";x.setAttribute("aria-label",`Remove ${t.name}`);x.onclick=()=>forget(k,t);w.append(b,x);return w}));
  if(!mine[k].length)$("rlist").append(el("p","none",r.none))}
// The PDF itself is deleted a little later, so Undo can bring it back.
async function forget(k,t){const i=mine[k].findIndex(x=>x.id===t.id);if(i<0)return;try{await edit(k,l=>l.filter(x=>x.id!==t.id))}catch{return oops()}showRecent();
  if(k==="files")setTimeout(()=>{if(!dead)edit("files",l=>l,s=>{const r=s.get("files:"+me);r.onsuccess=()=>{if(!r.result?.some(x=>x.id===t.id))s.delete("file/"+t.id)}}).catch(()=>{})},UNDO);
  toast(`Removed ${t.name}`,"Undo",()=>edit(k,l=>l.some(x=>x.id===t.id)?l:[...l.slice(0,i),t,...l.slice(i)]).then(showRecent,oops))}
function setUser(id){me=id||"";load().then(()=>{if(!dead&&S.list)showRecent()},()=>{})}
// Go to a tab, also when the board is in front.
async function visit(id){if(S.view==="board")setView("pdf");if(S.cur!==id)await openDoc(id)}
function closeDoc(id){if(S.docs.find(d=>d.id===id)?.lesson)return closeLesson(id);const i=S.docs.findIndex(d=>d.id===id),d=S.docs[i],kept=fresh.get(id);
  (kept?Promise.resolve(kept):kv("readonly",s=>s.get(sid+"/pdf:"+id)).catch(()=>null)).then(buf=>{
    const was=leaving(S.docs.indexOf(d));S.docs.splice(S.docs.indexOf(d),1);del(sid+"/pdf:"+id);fresh.delete(id);save();if(S.cur===id)openDoc((S.docs[i]||S.docs[i-1])?.id||"");else tabs();
    toast(`Closed ${d.name}`,"Undo",()=>{if(buf){fresh.set(id,buf);put(sid+"/pdf:"+id,buf)}else if(!d.folder&&!d.feedback)return;if(was)S.before=id;S.docs.splice(i,0,d);visit(id)})})}
// One page at a time. The pages before and after are drawn ahead, so turning is instant.
const pg=()=>clamp(doc()?.pos[0]||0,0,Math.max(0,pages.length-1)), onScreen=i=>i===pg();
function show(){if(!pages.length)return;const n=pg();pages.forEach((p,i)=>{p.el.hidden=i!==n;if(Math.abs(i-n)>1){if(!p.away)drop(p)}else{p.away=false;size(p)}});
  paint(pages[n]);draw(pages[n]).then(()=>{for(const i of[n+1,n-1])if(pages[i])draw(pages[i])});where()}
function where(){const i=pg();if(document.activeElement!==$("pnum"))$("pnum").value=i+1;$("ptot").textContent="of "+pages.length;$("pprev").disabled=i<=0;$("pnext").disabled=i>=pages.length-1;$("zfit").textContent=Math.round(doc().zoom*100)+"%"}
function goPage(i){if(!pages.length)return;endText();doc().pos=[clamp(i,0,pages.length-1),0];show();$("ps").scrollTop=0;save()}
let sharp;
function fitPdf(){if(doc()?.lesson)return fitLesson();if(!doc()||!pages.length)return;if(editing&&editing.sf!==sheetSf)endText();const s=$("ps"),x=(s.scrollLeft+s.clientWidth/2)/s.scrollWidth,y=(s.scrollTop+s.clientHeight/2)/s.scrollHeight;
  for(const p of pages)if(!p.away)size(p);s.scrollLeft=x*s.scrollWidth-s.clientWidth/2;s.scrollTop=y*s.scrollHeight-s.clientHeight/2;paint(pages[pg()]);where();clearTimeout(sharp);sharp=setTimeout(()=>{if(!dead)show()},120)}
function zoom(z){const d=doc();if(!d)return;d.zoom=clamp(Math.round(z*100)/100,.5,5);fitPdf();save()}
// The Select tool takes what you wrote. Anywhere else it drags a zoomed page around, like the hand.
let space=false;
window.addEventListener("keydown",e=>{if(e.key===" "&&!/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)){space=true;if(S.tool==="hand")e.preventDefault()}},{signal});
window.addEventListener("keyup",e=>{if(e.key===" ")space=false},{signal});
for(const id of["ps","bs","ls"]){const s=$(id);
  s.addEventListener("pointerdown",e=>{if(S.tool!=="hand"||e.pointerType==="touch"||e.button>1)return;
    if(!e.button&&!space&&id!=="ls"){const sf=surfaceAt(id,e);if(sf&&selDown(sf,e,s,q=>q,!e.target.closest("button,a,input,textarea,select")))return}
    if(!e.button){unselect();if(e.target.closest("button"))return}
    e.preventDefault();const x=e.clientX+s.scrollLeft,y=e.clientY+s.scrollTop;try{s.setPointerCapture(e.pointerId)}catch{/* not available in this browser */}s.style.cursor="grabbing";
    s.onpointermove=m=>{s.scrollLeft=x-m.clientX;s.scrollTop=y-m.clientY};s.onpointerup=s.onpointercancel=()=>{s.onpointermove=null;s.style.cursor=""}});
  // The pointer shows what a press would do: move, resize or nothing.
  let hov=0;s.addEventListener("pointermove",e=>{if(S.tool!=="hand"||e.buttons||hov||id==="ls")return;hov=requestAnimationFrame(()=>{hov=0;const sf=surfaceAt(id,e);let c="";
    if(sf){const[x,y]=at(sf,e),n=cornerAt(sf,x,y),s2=chosen(sf);c=n>=0?(n===0||n===3?"nwse-resize":"nesw-resize"):topAt(items(sf.where()),x,y,6*onePx(sf))||s2.length&&inBox(pad(union(s2),6*onePx(sf)),x,y)?"move":""}
    s.style.cursor=c})});
  s.addEventListener("scroll",()=>{if(sel)placeSel()},{passive:true})}

/* ---- trial class ----
   Only for the site owner. One click opens two tabs next to the board: the folder of trial PDFs and the Feedback slides.
   The PDFs are kept in the owner's account (store), with a copy in this browser under "trial/" so they open at once.
   In the browser's list, "up" means it is in the account, and "gone" is when it was removed: it is hidden, and deleted
   from the account a little later, so Undo can bring it back.
   A heavy PDF is made smaller first (lightPdf.js), because the account takes files up to 50 MB. */
let store=null, syncing=null, saved="", gone=0, pickAt=0;
const UNDO=8000, HEAVY=20e6;
// The level used to be saved as "Adults, Beginner". Who it is for is kept apart now, because the card shows only the title and the level.
const split=l=>(l||[]).map(t=>{const m=/^(Kids|Teens|Adults), (.+)$/.exec(t.level);return m?{...t,who:m[1],level:m[2]}:t});
const folder=async()=>split(await kv("readonly",s=>s.get("trial")));
// Changes the list in one step, so two windows can't undo each other's changes.
const relist=f=>kv("readwrite",s=>{const r=s.get("trial");r.onsuccess=()=>s.put(f(split(r.result)),"trial");return r});
const SAVED={ok:"Saved in your account",no:"Not in your account yet. They still open on this computer."};
function showSaved(is){if(is!==undefined)saved=is;$("tsave").lastChild.textContent=SAVED[saved]||saved;$("tsave").firstChild.hidden=saved!=="ok"}
// Brings this browser and the account in step: new PDFs go up, removed ones are deleted, and the rest is listed here.
function sync(){const to=store;if(!to||dead)return;syncing??=(async()=>{const run=()=>syncNow(to);await(navigator.locks?navigator.locks.request("trial-sync",run):run())})()
    .catch(()=>{if(!dead)showSaved("no")}).finally(()=>{syncing=null;if(!dead&&store!==to)sync()});return syncing}
// Swaps a heavy PDF for its light copy. If that doesn't work or doesn't help, the PDF stays as it is.
async function lighter(t,file,nth){if(file.size<=HEAVY)return file;
  try{const light=await lightPdf(await pdfLib(),file,(i,all)=>{if(dead)return false;showSaved(`Making ${t.name} smaller${nth}: page ${i} of ${all}…`)});if(!light||light.size>file.size*.8)return file;
    // Only if it is still in the folder: it may have been removed in the meantime.
    await kv("readwrite",s=>{const k="trial/"+t.id,r=s.getKey(k);r.onsuccess=()=>{if(r.result)s.put(light,k)};return r});return light}catch(e){console.warn(e);return file}}
async function syncNow(to){let l=await folder(),big="",n=0;const failed=[],there=await to.list(),has=new Set(there.map(t=>t.id)),news=l.filter(t=>!t.up&&!t.gone);
  for(const t of news){if(dead)return;try{if(!has.has(t.id)){n++;const file=await kv("readonly",s=>s.get("trial/"+t.id));if(!file)continue;const light=await lighter(t,file,news.length>1?` (${n} of ${news.length})`:"");if(dead)return;
    if((await folder()).find(x=>x.id===t.id)?.gone)continue;showSaved(`Saving to your account, ${n} of ${news.length}…`);await to.add(t,light);has.add(t.id);there.push(t)}await relist(l=>l.map(x=>x.id===t.id?{...x,up:true}:x))}catch(e){failed.push(t);if(/maximum allowed size|too large/i.test(e?.message))big=t.name}}
  // A PDF that was replaced is only deleted once the new one is safe in the account.
  for(const t of l.filter(t=>t.gone&&Date.now()-t.gone>=UNDO&&!failed.some(f=>f.name===t.name))){const now=(await folder()).find(x=>x.id===t.id);if(!now?.gone)continue;if(has.has(t.id))await to.remove(there.find(x=>x.id===t.id));has.delete(t.id);await relist(l=>l.filter(x=>x.id!==t.id))}
  await relist(l=>{const here=new Set(l.map(t=>t.id));return[...l.filter(t=>!t.up||has.has(t.id)),...there.filter(t=>has.has(t.id)&&!here.has(t.id)).map(t=>({...t,up:true}))]});
  l=(await folder()).filter(t=>!t.gone);if(dead)return;showSaved(big?`${big} is too big for your account. It still opens on this computer.`:failed.length?"no":l.length?"ok":"");if(!$("folder").hidden)showFolder()}
function openTrial(){let d=S.docs.find(x=>x.trial);const f=S.docs.find(x=>x.feedback);
  if(!d){d={id:uid(),trial:true,folder:true,name:"Trial class",ink:{},zoom:1,pos:[0,0]};S.docs.push(d)}
  if(!f)S.docs.splice(S.docs.indexOf(d)+1,0,{id:uid(),feedback:true,name:"Feedback",ink:{},zoom:1,pos:[0,0]});
  S.who="kids";visit(d.id);save();sync()}
// The title and the level come from the file name: "(Beginner) I-Fal Adult's Trial Class Lesson_ Travel.pdf" is Travel, Beginner.
function label(file){const LEVEL=/\b(?:(?:pre|upper|lower|high|low)[- ]?)?(?:beginner|elementary|intermediate|advanced)\b|\b[ABC][12]\b/i;
  const n=file.replace(/\.pdf$/i,"").replace(/_/g," ").replace(/(\s*\(\d+\))+\s*$/,"").trim(),who=/\b(kid|teen|adult)/i.exec(n)?.[1],inside=LEVEL.exec((n.match(/\([^)]*\)/g)||[]).join(" "))?.[0];
  let t=n.replace(/\([^)]*\)/g," ").replace(/\bI-?Fal\b/gi," ").replace(/(?:\b(?:kid|teen|adult)(?:['’]?s)?['’]?\s+)?\btrial (?:class|lesson)(?: lesson)?\b/gi," ");
  const level=inside||LEVEL.exec(t)?.[0]||"";if(!inside&&level)t=t.replace(level," ");
  t=t.replace(/\s+/g," ").replace(/^[\s,:-]+|[\s,:-]+$/g,"");return{name:t||n,level:level&&level[0].toUpperCase()+level.slice(1),who:who?who[0].toUpperCase()+who.slice(1).toLowerCase()+"s":""}}
async function addTrial(files){let n=0;const who=new Set();for(const f of files){if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name)){toast("Please choose a PDF file.");continue}
    const t={id:uid(),...label(f.name)},same=x=>!x.gone&&x.name===t.name&&x.level===t.level&&(x.who||"")===t.who;
    try{const file=new Blob([f],{type:"application/pdf"});await kv("readwrite",s=>s.put(file,"trial/"+t.id));await relist(l=>{const i=l.findIndex(same);return i<0?[...l,t]:[...l.with(i,t),{...l[i],gone:1}]});n++;who.add(t.who==="Adults"?"adults":t.who?"kids":S.who)}catch{toast(`${t.name} couldn't be saved. This browser may be out of space.`)}}
  if(n)navigator.storage?.persist?.().catch(()=>{});if(!dead){if(who.size===1){S.who=[...who][0];save()}showFolder();if(n)(syncing||Promise.resolve()).then(sync)}}
async function showFolder(){const l=(await folder().catch(()=>[])).filter(t=>!t.gone);if(dead)return;showSaved();
  for(const b of $("who").children)b.setAttribute("aria-pressed",b.dataset.who===S.who);
  const el=(tag,cls,text="")=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
  $("trials").replaceChildren(...folders(l,S.who).map(f=>{const box=el("section","lvl"),pics=el("div","pics"),front=el("div","front");
    pics.append(...f.pics.map(src=>{const p=new Image();p.alt="";p.draggable=false;p.src=src;return p}));front.append(el("h2","",f.name));
    front.append(...f.list.map(t=>{const w=el("div","slot"),b=el("button","go"),x=el("button","x");b.append(el("b","",t.name));if(t.level!==f.name)b.append(el("small","",t.level));b.onclick=()=>pickTrial(t);
      x.title="Remove from the folder";x.setAttribute("aria-label",`Remove ${t.name}`);x.innerHTML='<i aria-hidden="true">close</i>';
      // The file itself is only deleted a little later, so Undo can bring it back.
      x.onclick=async()=>{const set=at=>relist(l=>l.map(y=>{if(y.id!==t.id)return y;const z={...y};delete z.gone;return at?{...z,gone:at}:z})).then(showFolder,oops);await set(Date.now());toast(`Removed ${t.name}`,"Undo",()=>set(0));clearTimeout(gone);gone=setTimeout(()=>(syncing||Promise.resolve()).then(sync),UNDO+500)};
      w.append(b,x);return w}));
    if(!f.list.length)front.append(el("p","none","No lessons yet"));box.append(pics,front);return box}))}
for(const b of $("who").children)b.onclick=()=>{S.who=b.dataset.who;showFolder();save()};
$("tadd").onclick=()=>$("tfile").click();
async function pickTrial(t){const d=doc(),me=++pickAt;if(!d?.folder)return;let buf;try{let file=await kv("readonly",s=>s.get("trial/"+t.id));
      if(!file&&store){toast(`Getting ${t.name} from your account…`);file=await store.open(t);await kv("readwrite",s=>s.put(file,"trial/"+t.id)).catch(()=>{});$("toast").hidden=true}buf=await file.arrayBuffer()}
    catch{return toast(t.up?`${t.name} couldn't be opened. Check your internet and try again.`:`${t.name} couldn't be opened. Add the PDF again.`)}
  if(dead||doc()!==d||!d.folder||me!==pickAt)return;fresh.set(d.id,buf);put(sid+"/pdf:"+d.id,buf);if(d.pick!==t.id){d.ink={};d.pos=[0,0];d.zoom=1;d.pick=t.id}d.name=t.name;d.folder=false;await openDoc(d.id)}
function backToFolder(){const d=doc();d.folder=true;d.name="Trial class";openDoc(d.id)}
/* the Feedback slides */
function feedback(d){pages=Array.from({length:SLIDES},(_,i)=>{const el=document.createElement("div"),s=document.createElement("div"),ink=document.createElement("canvas");el.className="sf";ink.className="ink";el.append(s,ink);
    const p={el,ink,slide:s,ratio:9/16,away:true,where:()=>({doc:d.id,page:i})};listen(p);size(p);return p});
  words();$("pages").replaceChildren(...pages.map(p=>p.el));show()}
// The slides are always in English. Translate adds the chosen language, and Hide takes it away again.
function words(){const d=doc(),f=!!d?.feedback,b=$("tr");for(const x of all("[data-lang]"))x.setAttribute("aria-pressed",x.dataset.lang===S.lang);
  b.hidden=!f;b.setAttribute("aria-pressed",S.tr);b.setAttribute("aria-label",S.tr?"Hide the translation":"Show the translation");b.lastChild.textContent=S.tr?"Hide":"Translate";$("pbar").querySelector(".langs").hidden=!f||!S.tr;
  if(f)pages.forEach((p,i)=>{p.slide.className="slide"+(S.tr?" two":"");p.slide.innerHTML=slide(i,S.tr?S.lang:"",d.rate)})}
$("pages").addEventListener("click",e=>{const b=e.target.closest("[data-rate]"),d=doc();if(!b||!d?.feedback)return;const n=+b.dataset.rate;d.rate=d.rate===n?0:n;for(const x of all("[data-rate]"))x.setAttribute("aria-pressed",+x.dataset.rate===d.rate);for(const x of all("[data-score]"))x.textContent=d.rate||"?";save()});
function setTrial(to){store=to||null;$("trial").hidden=!to;question();sync()}
// The first page asks what you teach. Google Translate is a tool, so it only shows on the page the + button opens.
function question(){$("ask").textContent=S.more?"What do you want to open?":"What are you teaching?";$("addTr").hidden=!S.more;$("cards").classList.toggle("four",S.more&&!!store)}
for(const g of all(".langs")){g.innerHTML=LANGS.map(([k,n,s])=>`<button data-lang="${k}" aria-label="${n}"><span>${n}</span><em>${s}</em></button>`).join("");for(const b of g.children)b.onclick=()=>{endText();S.lang=b.dataset.lang;words();save()}}

/* ---- Sentenco lessons ----
   Sentenco itself opens inside the pane. A lesson that would open in its own window opens here instead, at the
   size it was made for, and is scaled to fit. Each lesson tab keeps its own frame, so the lesson stays on its slide. */
const HOME="/library/curriculum", PLAYS=/\/(lesson|player|play|present|board)(\/|$)|^\/library\/(storybook|articles\/|wheel|notebook\/)|^\/lesson-player\//;
const frames=new Map(), picking=d=>!!d?.lesson&&!d.size&&!PLAYS.test(d.path.split(/[?#]/)[0]);
function newLesson(){const open=S.docs.find(picking);if(open)return visit(open.id);
  const d={id:uid(),lesson:true,name:"Choose a lesson",path:HOME,from:HOME,size:null,ink:{},zoom:1};S.docs.push(d);visit(d.id)}
function frameOf(d){let f=frames.get(d.id);if(f)return f;
  const el=document.createElement("div"),frame=document.createElement("iframe"),ink=document.createElement("canvas");el.className="sf";ink.className="ink";frame.title="Sentenco lesson";frame.allow="autoplay; fullscreen; microphone; clipboard-write";el.append(frame,ink);
  f={el,frame,ink,id:d.id,key:"",going:true,where:()=>({doc:d.id,page:f.key})};frames.set(d.id,f);listen(f);ink.addEventListener("wheel",e=>wheel(f,e),{passive:false});frame.addEventListener("load",()=>hook(d,f));frame.src=d.path;$("ls").append(el);return f}
function hook(d,f){const w=f.frame.contentWindow;f.seen?.disconnect();let page;try{page=w.document.documentElement;if(w.location.href==="about:blank")return}catch{return}
  f.named=false;f.going=false;f.sc=null;
  const look=w.document.createElement("style");look.textContent="html{scrollbar-width:none}[data-clear]{background:none!important;box-shadow:none!important}[data-slide]{box-shadow:0 1px 2px #1b2a4a14,0 5px 16px #1b2a4a1f!important}";f.el.classList.remove("bare");if(d.size)w.document.head.append(look);
  w.document.addEventListener("scroll",e=>{const t=e.target===w.document?w.document.scrollingElement:e.target;if(t.clientHeight>w.innerHeight/2){f.sc=t;follow(f)}},{capture:true,passive:true});
  w.open=(url,name,set="")=>{const u=new URL(url||"about:blank",w.location.href),W=+(/width=(\d+)/.exec(set)?.[1]||0),H=+(/height=(\d+)/.exec(set)?.[1]||0);
    // Teacher guides, scripts and other sites keep their own window, so students never see them here.
    if(u.origin!==location.origin||!W||!H||/guide/i.test(u.pathname)||u.hash==="#script")return window.open(u.href,name,set);
    setTimeout(()=>{if(!dead)startLesson(d,f,u,W,H)});return{closed:false,focus(){},blur(){},close(){},resizeTo(){},moveTo(){}}};
  w.close=()=>{if(!dead)pickLesson(d)};
  w.document.addEventListener("pointerdown",e=>lessonDown(f,e),{capture:true});w.document.addEventListener("keydown",e=>{if(sel?.sf===f)keys(e)});
  f.seen=new w.MutationObserver(()=>{f.wait||=setTimeout(()=>{f.wait=0;read(d,f)},120)});f.seen.observe(page,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class","style","aria-current"]});read(d,f)}
// Writing stays on its spot when the lesson itself scrolls.
function follow(f){const w=f.frame.contentWindow;if(!f.sc?.isConnected)f.sc=w.document.scrollingElement;const off=(f.sc?.scrollTop||0)/(parseFloat(f.frame.style.width)||1)*U;if(Math.abs(off-(f.off||0))<.5)return;if(editing?.sf===f)endText();f.off=off;paint(f)}
// While you write, the wheel still scrolls the lesson underneath.
function wheel(f,e){if(e.ctrlKey||f.going)return;const w=f.frame.contentWindow,r=f.ink.getBoundingClientRect(),k=r.width/parseFloat(f.frame.style.width),root=w.document.scrollingElement;
  let t=w.document.elementFromPoint((e.clientX-r.left)/k,(e.clientY-r.top)/k);while(t&&t!==root&&!(t.scrollHeight>t.clientHeight+2&&/auto|scroll/.test(w.getComputedStyle(t).overflowY)))t=t.parentElement;
  t||=root;const was=t.scrollTop;t.scrollTop+=e.deltaY;if(t.scrollTop!==was)e.preventDefault()}
// Until the next page has loaded, changes on the old one are ignored.
function go(d,f,url){endText();f.seen?.disconnect();f.going=true;f.key="";S.hold.lesson="hand";f.frame.contentWindow.location.replace(url);if(S.cur===d.id)showLesson();tabs();save()}
function startLesson(d,f,u,W,H){d.from=d.path;d.size=[W,H];d.path=u.pathname+u.search+u.hash;d.name="Lesson";d.zoom=1;go(d,f,u.href)}
function pickLesson(d){d.size=null;d.path=d.from||HOME;d.name="Choose a lesson";go(d,frameOf(d),d.path)}
// Which slide is showing? Lessons have no shared page number, so use the headings, counters and progress bar.
// Writing is kept for each slide and comes back when you return to it.
function read(d,f){if(dead||f.going||S.cur!==d.id)return;const w=f.frame.contentWindow,dc=w?.document;if(!dc?.body)return;
  const was=picking(d),path=w.location.pathname+w.location.search+w.location.hash;
  if(path!==d.path){d.path=path;if(d.size&&/^\/(library(\/curriculum)?)?\/?$/.test(w.location.pathname))d.size=null;f.named=false;save()}
  const heads=[...dc.querySelectorAll("h1,h2,h3,.slide-h")].map(e=>e.textContent.trim()).filter(Boolean);if(heads[0]==="One moment")return;
  let sig=w.location.pathname+"|"+heads.slice(0,3).join("|");
  for(const e of dc.querySelectorAll("span,div,p,small,b"))if(!e.childElementCount&&e.textContent.length<24){const m=/(\d+)\s*(?:\/|of)\s*(\d+)/.exec(e.textContent);if(m){sig+="|"+m[0];break}}
  const bar=dc.querySelector("[class*=prog][style*=width],[class*=prog] [style*=width]");if(bar)sig+="|"+bar.style.width;
  const on=dc.querySelector("[aria-current]");if(on?.parentElement)sig+="|"+[...on.parentElement.children].indexOf(on);
  let n=5381;for(let i=0;i<sig.length;i++)n=(n*33^sig.charCodeAt(i))>>>0;const key="s"+n.toString(36);
  if(picking(d)){if(d.name!=="Choose a lesson"){d.name="Choose a lesson";tabs()}}
  else if(!f.named&&(heads[0]||/just-talk/.test(path))){f.named=true;const t=(heads[0]||"Just Talk").replace(/\s+/g," ").slice(0,48);if(t!==d.name){d.name=t;tabs();save()}}
  if(!picking(d))keepLesson(d,f);
  if(key!==f.key){if(editing?.sf===f)endText();f.key=key;paint(f)}
  follow(f);clean(d,f);
  if(was!==picking(d))showLesson()}
// Most lessons put their slide on a plain backdrop. In here that looks like a frame inside a frame, so the backdrop is cleared.
function clean(d,f){if(!d.size)return;const w=f.frame.contentWindow,W=w.innerWidth,H=w.innerHeight;let e=w.document.elementFromPoint(W/2,H/2),slide=null;
  for(;e;e=e.parentElement){const b=e.getBoundingClientRect(),c=w.getComputedStyle(e);if(b.width<=W-16&&b.width*b.height>W*H/2&&(c.backgroundImage!=="none"||!/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor)))slide=e}
  if(!slide)return;
  // A dark backdrop stays: light text may be sitting on it.
  for(e=slide.parentElement;e;e=e.parentElement){const[a,b,c,o=1]=(w.getComputedStyle(e).backgroundColor.match(/[\d.]+/g)||[]).map(Number);if(o>.5&&a+b+c<480)return}
  slide.dataset.slide="";for(e=slide.parentElement;e;e=e.parentElement)if(!("clear"in e.dataset))e.dataset.clear="";
  if(!f.el.classList.contains("bare")){f.el.classList.add("bare");if(S.cur===d.id)fitLesson()}}
function showLesson(){const d=doc(),on=!!d?.lesson;if(on)frameOf(d);$("ls").classList.toggle("off",!on);for(const[id,f]of frames)f.el.classList.toggle("away",!on||id!==d.id);
  $("ls").classList.toggle("pick",on&&picking(d));layout();if(on){fitLesson();read(d,frameOf(d))}}
function fitLesson(){const d=doc(),f=frames.get(d.id);if(!f)return;if(editing?.sf===f)endText();const W=$("pd").clientWidth,H=$("pd").clientHeight;if(!W||H<=AIR)return;let w,h,k;const air=f.el.classList.contains("bare")?0:AIR;$("ls").classList.toggle("bare",!air&&!picking(d));
  if(picking(d)){w=Math.max(W,390);k=W/w;h=H/k}
  else if(d.size){[w,h]=d.size;k=Math.min((W-air)/w,(H-air)/h)*d.zoom}
  else{w=Math.max(W-AIR,720);k=(W-AIR)/w*d.zoom;h=(H-AIR)/((W-AIR)/w)}
  f.el.style.width=Math.floor(w*k)+"px";f.el.style.height=Math.floor(h*k)+"px";Object.assign(f.frame.style,{width:w+"px",height:h+"px",transform:`scale(${k})`});$("lfit").textContent=Math.round(d.zoom*100)+"%";paint(f)}
function closeLesson(id){endText();const i=S.docs.findIndex(d=>d.id===id),d=S.docs[i],f=frames.get(id);f?.seen?.disconnect();f?.el.remove();frames.delete(id);const was=leaving(i);S.docs.splice(i,1);save();
  if(S.cur===id)openDoc((S.docs[i]||S.docs[i-1])?.id||"");else tabs();toast(`Closed ${d.name}`,"Undo",()=>{if(was)S.before=id;S.docs.splice(i,0,d);visit(id)})}

/* ---- board ---- */
function board(){S.sheet=clamp(S.sheet,0,S.sheets.length-1);const s=$("bs"),el=$("sheet"),W=s.clientWidth;if(!W)return;
  el.style.height=Math.max(s.clientHeight,W*1.4)+"px";el.style.setProperty("--w",W+"px");el.className="sf "+S.paper;
  if(document.activeElement!==$("snum"))$("snum").value=S.sheet+1;$("stot").textContent="of "+S.sheets.length;$("sprev").disabled=!S.sheet;$("snext").disabled=S.sheet===S.sheets.length-1;$("sdel").hidden=S.sheets.length<2;paint(sheetSf)}
function goSheet(i){endText();S.sheet=clamp(i,0,S.sheets.length-1);$("bs").scrollTop=0;board();save()}
function newSheet(){endText();const s={id:uid(),items:[]},i=S.sheet+1;S.sheets.splice(i,0,s);goSheet(i);did({undo(){S.sheets=S.sheets.filter(x=>x!==s);S.sheet=i-1},redo(){S.sheets.splice(i,0,s);S.sheet=i}})}
function delSheet(){endText();const i=S.sheet,s=S.sheets[i];S.sheets.splice(i,1);goSheet(Math.min(i,S.sheets.length-1));did({w:{sheet:s.id},undo(){S.sheets.splice(i,0,s)},redo(){S.sheets=S.sheets.filter(x=>x!==s);S.sheet=Math.max(0,i-1)}});toast("Board deleted","Undo",undo)}

/* ---- the window ----
   In its own window the player is small while you choose, and grows when there is something to teach with. After that the
   size is yours: change it and the player opens lessons at that size next time too. */
const OWN=window.name==="sentencoPlayer", SMALL=SID+"-small";
let small=false;try{small=OWN&&(!again||!!sessionStorage.getItem(SMALL))}catch{/* private window */}
const setSmall=v=>{small=v;try{if(v)sessionStorage.setItem(SMALL,1);else sessionStorage.removeItem(SMALL)}catch{/* private window */}};
function sizeTo(w,h,up){const s=window.screen;w=Math.min(w,s.availWidth);h=Math.min(h,s.availHeight);window.resizeTo(w,h);window.moveTo(Math.round((s.availLeft||0)+(s.availWidth-w)/2),Math.round((s.availTop||0)+(s.availHeight-h)/up))}
function shrink(){const[w,h]=PLAYER_START;setSmall(true);if(window.innerWidth>w+60||window.innerHeight>h+60)sizeTo(w+window.outerWidth-window.innerWidth,h+window.outerHeight-window.innerHeight,3)}
function grow(){if(!small)return;setSmall(false);const s=window.screen,[w,h]=S.win||[1280,s.availHeight];if(window.outerWidth<w-8||window.outerHeight<h-8)sizeTo(Math.max(w,window.outerWidth),Math.max(h,window.outerHeight),2)}
if(OWN&&!again)shrink();
window.addEventListener("resize",()=>{if(OWN&&!small&&window.innerWidth>320){S.win=[window.outerWidth,window.outerHeight];save()}},{signal});
const kind=()=>{const d=doc();return S.view==="board"?"board":d?.lesson?"lesson":d?.feedback?"feedback":"pdf"};
/* ---- layout ----
   One thing at a time: the start page, a lesson, a PDF or the board. Each has its own bar under the tabs.
   Every kind keeps its own tool. Lessons start with the pointer, so their buttons work; any other tool writes on them. */
function layout(){const d=doc(),b=S.view==="board",start=!b&&(!d||picking(d)||!!d.folder);unselect();closeMenu();
  S.tool=S.hold[kind()];
  $("pd").classList.toggle("off",b);$("bd").classList.toggle("off",!b);$("empty").hidden=b||!!d||!!S.list;question();$("recent").hidden=b||!!d||!S.list;if(!$("recent").hidden)showRecent();$("folder").hidden=b||!d?.folder;if(!$("folder").hidden)showFolder();
  $("pback").hidden=!d?.trial;words();$("picon").textContent=d?.feedback?"reviews":"description";
  if(!start)grow();$("bars").hidden=$("dock").hidden=start;$("bbar").hidden=!b;$("lbar").hidden=b||!d?.lesson;$("pbar").hidden=b||!d||!!d.lesson;tools()}
function setView(v){if(S.view===v)return;endText();S.view=v;layout();tabs();save()}
const ro=new ResizeObserver(l=>{for(const e of l)if(e.target===$("pd"))fitPdf();else{if(editing?.sf===sheetSf)endText();board()}});
function theme(t){S.theme=THEMES.includes(t)?t:THEMES[0];root.dataset.look=S.theme;for(const b of all(".th"))b.setAttribute("aria-pressed",b.dataset.look===S.theme)}

/* ---- toolbar ---- */
const iconOf=(l,k)=>(l.find(x=>x[0]===k)||l[0])[2];
function tools(){const k=S.tool,d=doc();root.classList.toggle("write",!!d?.lesson&&!picking(d)&&k!=="hand");
  root.classList.remove("hand","draw","type","erase","point");root.classList.add(...(k==="hand"?["hand"]:k==="text"?["draw","type"]:k==="erase"?["draw","erase"]:k==="laser"||k==="spot"?["draw","point"]:["draw"]));
  if(k!=="hand")unselect();for(const sf of surfaces())if(sf.spot&&k!=="spot"||sf.laser&&k!=="laser"){sf.spot=null;sf.laser=false;sf.trail=[];ask(sf)}
  for(const b of all("[data-t]"))b.setAttribute("aria-pressed",b.dataset.t===k);
  const on={draw:k==="pen"||k==="mark",shape:k==="shape",stamp:k==="stamp",point:k==="laser"||k==="spot"},ic={draw:iconOf(DRAWS,S.draw),shape:iconOf(SHAPES,S.shape),stamp:iconOf(STAMPS,S.stamp),point:iconOf(POINTERS,S.point)};
  for(const b of all("[data-m]")){const m=b.dataset.m,i=b.firstElementChild;b.setAttribute("aria-pressed",on[m]);i.textContent=ic[m];i.classList.toggle("fill",/star|favorite/.test(ic[m]))}
  const f=fkind();$("fmt").style.setProperty("--c",f==="stamp"?STAMP[S.stamp].c:S.color[f]);
  if(k!=="hand")for(const id of["ps","bs"])$(id).style.cursor="";
  $("undo").disabled=!past.length;$("redo").disabled=!future.length}
/* ---- the tabs ----
   Drag a tab to move it. The Board moves too: S.before is the tab on its left, empty when it comes first. */
let drag=null;
const boardAt=()=>S.docs.findIndex(d=>d.id===S.before)+1;
function grab(e){if(e.button||!e.isPrimary||e.pointerType==="touch"||e.target.closest(".x")||drag)return;
  const t=e.currentTarget,box=$("tabs"),l=[...box.children].filter(x=>x.onpointerdown),i=l.indexOf(t),R=l.map(x=>({a:x.offsetLeft,w:x.offsetWidth})),X=e.clientX,from=box.scrollLeft,me=R[i],last=R.at(-1);let to=i;
  const move=m=>{if(m.pointerId!==e.pointerId)return;if(!drag){if(Math.abs(m.clientX-X)<6)return;drag=t;box.classList.add("moving");t.classList.add("drag");try{t.setPointerCapture(e.pointerId)}catch{/* not available in this browser */}}
    const b=box.getBoundingClientRect();if(m.clientX<b.left+30)box.scrollLeft-=12;else if(m.clientX>b.right-30)box.scrollLeft+=12;
    const dx=clamp(m.clientX-X+box.scrollLeft-from,R[0].a-me.a,last.a+last.w-me.a-me.w),a=me.a+dx;to=i;
    l.forEach((x,j)=>{if(j===i)return;const mid=R[j].a+R[j].w/2,by=j>i&&a+me.w>mid?-1:j<i&&a<mid?1:0;to-=by;x.style.transform=by?`translateX(${by*me.w}px)`:""});t.style.transform=`translateX(${dx}px)`};
  const end=u=>{if(u.type!=="keydown"&&u.pointerId!==e.pointerId||u.type==="keydown"&&u.key!=="Escape")return;for(const[n,f]of[["pointermove",move],["pointerup",end],["pointercancel",end],["keydown",end]])window.removeEventListener(n,f,true);
    if(!drag)return;drag=null;box.classList.remove("moving");
    // Letting go also counts as a click; that click must not open the tab.
    const no=c=>{c.stopPropagation();c.preventDefault()};window.addEventListener("click",no,{capture:true,once:true});setTimeout(()=>window.removeEventListener("click",no,true));
    if(u.type==="pointerup"&&to!==i){const o=[...S.docs];o.splice(boardAt(),0,null);o.splice(to,0,...o.splice(i,1));const k=o.indexOf(null);S.before=o[k-1]?.id||"";S.docs=o.filter(Boolean);save()}
    tabs()};
  for(const[n,f]of[["pointermove",move],["pointerup",end],["pointercancel",end],["keydown",end]])window.addEventListener(n,f,{capture:true,signal})}
// When the tab on the Board's left closes, the Board stays where it is.
// The answer is kept for Undo, so the tab comes back on the same side.
const leaving=i=>{const id=S.docs[i]?.id,was=!!id&&id===S.before;if(was)S.before=S.docs[i-1]?.id||"";return was};
function tabs(){if(drag)return;const b=S.view==="board",make=(name,icon,on,go,close)=>{const t=document.createElement("div"),a=document.createElement("button"),n=document.createElement("span"),q=document.createElement("i");
    t.className="tab"+(on?" on":"");n.textContent=name;a.title=name;q.textContent=icon;q.ariaHidden="true";a.append(q,n);a.onclick=go;if(on)a.setAttribute("aria-current","page");t.append(a);
    if(close){const x=document.createElement("button"),i=document.createElement("i");i.textContent="close";i.ariaHidden="true";x.className="x";x.append(i);x.title="Close";x.setAttribute("aria-label","Close "+name);x.onclick=close;t.append(x)}return t};
  const l=S.docs.map(d=>make(d.name,d.lesson?"school":d.folder?"folder_open":d.feedback?"reviews":"description",!b&&d.id===S.cur,()=>visit(d.id),()=>closeDoc(d.id))), bt=make("Board","draw",b,()=>setView("board"));bt.classList.add("pin");l.splice(boardAt(),0,bt);for(const t of l)t.onpointerdown=grab;
  if(!doc())l.push(make(RECENT[S.list]?.title||"New tab",RECENT[S.list]?.icon||"add_circle",!b,()=>visit(""),S.docs.length?()=>visit(S.docs.at(-1).id):null));
  $("tabs").replaceChildren(...l);$("lname").textContent=$("pname").textContent=doc()?.name||"";$("tabs").querySelector(".on")?.scrollIntoView({block:"nearest",inline:"nearest"})}
const tool=t=>{endText();S.tool=S.hold[kind()]=t;if(t==="pen"||t==="mark")S.draw=t;if(t==="laser"||t==="spot")S.point=t;tools();save()};
for(const b of all("[data-t]"))b.onclick=()=>{closeMenu();tool(b.dataset.t)};
// Draw, Shapes, Stamps and Pointer pick their tool and show its choices.
for(const b of all("[data-m]"))b.onclick=()=>{const m=b.dataset.m,t={draw:S.draw,shape:"shape",stamp:"stamp",point:S.point}[m];if(menuFor!==m)tool(t);openMenu(m,b)};
$("fmt").onclick=()=>openMenu("fmt",$("fmt"));$("clr").onclick=()=>openMenu("clr",$("clr"));
for(const id of["selcols"])$(id).innerHTML=COLORS.filter(c=>/Navy|Red|Yellow|Green|Blue/.test(c[0])).map(([n,c])=>`<button class="c" style="--c:${c}" data-c="${c}" title="${n}" aria-label="${n}"></button>`).join("");
for(const b of $("selcols").children)b.onclick=()=>recolor(b.dataset.c);
$("selw").onclick=reweigh;$("seldup").onclick=dupSel;$("selfront").onclick=frontSel;$("seldel").onclick=delSel;
for(const b of all(".th"))b.onclick=()=>{theme(b.dataset.look);save()};
const zoomL=k=>{const d=doc();d.zoom=k?clamp(Math.round(d.zoom*k*100)/100,.5,4):1;fitLesson();save()};
/* ---- button names ---- */
// Each button says its name after a short pause, instead of the browser's slow grey label.
let tipAt;const noTip=()=>{clearTimeout(tipAt);$("tip").hidden=true};
root.addEventListener("pointerover",e=>{const b=e.target.closest?.("button");noTip();if(!b||e.pointerType==="touch")return;
  if(b.title){b.dataset.tip=b.title;b.removeAttribute("title")}
  if(b.dataset.tip)tipAt=setTimeout(()=>{if(!b.isConnected)return;const t=$("tip"),a=b.getBoundingClientRect();t.textContent=b.dataset.tip;t.hidden=false;
    const w=t.offsetWidth,h=t.offsetHeight,side=b.closest("#dock")&&$("dock").offsetHeight>$("dock").offsetWidth;
    t.style.left=clamp(side?a.right+12:a.left+(a.width-w)/2,8,Math.max(8,innerWidth-w-8))+"px";
    t.style.top=(side?a.top+(a.height-h)/2:a.bottom+h+16>innerHeight?a.top-h-8:a.bottom+8)+"px"},350)},{signal});
root.addEventListener("pointerleave",noTip,{signal});root.addEventListener("pointerdown",noTip,{signal,capture:true});
// A click inside a lesson never reaches this page, but the lesson taking the focus does.
window.addEventListener("blur",noTip,{signal});
// Google doesn't let other sites show Translate inside them, so it gets a small window at the player's right edge.
function translate(){const w=480,h=Math.min(680,screen.availHeight-80),left=Math.max(0,Math.min(window.screenX+window.outerWidth-w-24,screen.availLeft+screen.availWidth-w));
  const t=window.open("https://translate.google.com/","sentencoTranslate",`width=${w},height=${h},left=${left},top=${window.screenY+90}`);if(t)t.focus();else toast("Your browser blocked the Google Translate window. Allow pop-ups for Sentenco, then try again.")}
const on={undo,redo,pprev:()=>goPage(pg()-1),pnext:()=>goPage(pg()+1),zin:()=>zoom(doc().zoom*1.2),zout:()=>zoom(doc().zoom/1.2),zfit:()=>zoom(1),
  sprev:()=>goSheet(S.sheet-1),snext:()=>goSheet(S.sheet+1),snew:newSheet,sdel:delSheet,paper(){S.paper=PAPERS[(PAPERS.indexOf(S.paper)+1)%3];board();save()},
  open2:()=>mine.files.length?list("files"):$("file").click(),lessons2:()=>mine.lessons.length&&!S.docs.some(picking)?list("lessons"):newLesson(),rback:()=>list(""),rnew:()=>S.list==="files"?$("file").click():newLesson(),addTr:translate,plus(){S.more=true;S.list="";visit("");layout();tabs();save()},home:onHome,trial:openTrial,pback:backToFolder,tr(){endText();S.tr=!S.tr;words();save()},
  back:()=>pickLesson(doc()),lin:()=>zoomL(1.2),lout:()=>zoomL(1/1.2),lfit:()=>zoomL(0)};
for(const k in on)$(k).onclick=on[k];
// The player has its own window. The home button is only for when it opened as a normal page.
$("home").hidden=window.name==="sentencoPlayer";
$("tfile").onchange=e=>{const f=[...e.target.files];e.target.value="";addTrial(f)};
$("file").onchange=e=>{const f=[...e.target.files];e.target.value="";add(f)};
$("pnum").onchange=e=>{const n=parseInt(e.target.value,10);e.target.blur();if(n)goPage(n-1);where()};
$("snum").onchange=e=>{const n=parseInt(e.target.value,10);e.target.blur();if(n)goSheet(n-1);else board()};$("pnum").onfocus=$("snum").onfocus=e=>e.target.select();
window.addEventListener("dragover",e=>{e.preventDefault();root.classList.add("drop")},{signal});
window.addEventListener("dragleave",e=>{if(!e.relatedTarget)root.classList.remove("drop")},{signal});
window.addEventListener("drop",e=>{e.preventDefault();root.classList.remove("drop");const f=[...e.dataTransfer.files];if(S.view!=="board"&&doc()?.folder)addTrial(f);else add(f)},{signal});
function keys(e){const cmd=e.metaKey||e.ctrlKey;if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(cmd&&e.key.toLowerCase()==="z"){e.preventDefault();return e.shiftKey?redo():undo()}
  if(e.key==="Escape"){if(menuFor)return closeMenu();return unselect()}
  if(sel&&S.tool==="hand"){if(e.key==="Delete"||e.key==="Backspace"){e.preventDefault();return delSel()}
    if(cmd&&e.key.toLowerCase()==="d"){e.preventDefault();return dupSel()}
    const n={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[e.key.toLowerCase()];if(n&&!cmd){e.preventDefault();const s=e.shiftKey?10:2;return editSel(i=>shift(i,n[0]*s,n[1]*s))}}
  if(cmd||e.altKey)return;const k=e.key.toLowerCase(),t={v:"hand",p:"pen",h:"mark",t:"text",e:"erase",s:"shape",l:"laser"}[k];
  if(t){e.preventDefault();closeMenu();return tool(t)}if(k==="b")return setView(S.view==="board"?"pdf":"board");
  const m={arrowright:1,pagedown:1,arrowleft:-1,pageup:-1}[k];if(m){e.preventDefault();if(S.view==="board")goSheet(S.sheet+m);else if(pages.length)goPage(pg()+m)}}
window.addEventListener("keydown",keys,{signal});
listen(sheetSf);

(async()=>{const work=kept();try{const setup=await kv("readonly",s=>s.get("setup")),old=work||again&&await kv("readonly",s=>s.get(sid+"/state"));S={...S,...Object.fromEntries(KEEP.map(k=>[k,setup?.[k]]))};if(old?.sheets?.length)S={...S,...old,hold:{...S.hold,...old.hold},color:{...S.color,...old.color},width:{...S.width,...old.width}};if(S.view!=="board")S.view="pdf";tidy().catch(()=>{})}catch{oops()}
  if(dead)return;
  theme(S.theme);if(!LANGS.some(l=>l[0]===S.lang))S.lang=LANGS[0][0];if(!WHO.some(w=>w[0]===S.who))S.who="kids";words();layout();tabs();board();for(const e of["pd","bs"])ro.observe($(e));
  document.fonts?.ready.then(()=>{if(dead)return;for(const s of surfaces())s.made=null;paintAll()});
  if(S.cur&&doc())await openDoc(S.cur)})();
const unmount=()=>{endText();dead=true;stop.abort();ro.disconnect();if(timer)flush();del(sid+"/state");try{sessionStorage.removeItem(SID);sessionStorage.removeItem(WORK)}catch{/* private window */}unlock?.();clearTimeout(tt);clearTimeout(gone);clearTimeout(tipAt);clearTimeout(sharp);for(const f of frames.values()){f.seen?.disconnect();clearTimeout(f.wait)}job++;pdf?.destroy();root.replaceChildren()};
return{unmount,setTrial,setUser};
}
