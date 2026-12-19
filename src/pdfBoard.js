// The Sentenco player: lessons, PDFs and a whiteboard in one window, as tabs with one + button.
// Plain JavaScript on purpose: it draws on canvases and keeps lesson frames alive between tabs. PdfBoard.jsx mounts it.
// PDFs and writing are saved only in this browser (IndexedDB "sentenco-board"); nothing is uploaded.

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

const HTML = `<header>
  <img id="logo" src="/logo-sentenco.png" alt="Sentenco">
  <button id="home" title="Back to Homeroom" aria-label="Back to Homeroom"><i aria-hidden="true">home</i></button>
  <div id="tabs"></div>
  <button id="plus" title="Add a lesson or a PDF" aria-label="Add a lesson or a PDF" aria-haspopup="menu" aria-expanded="false"><i aria-hidden="true">add</i><span>Add</span></button>
  <div id="views" role="group" aria-label="What to show">
    <button data-v="pdf" title="Only the page" aria-label="Only the page"><b class="lay"></b><span>Page</span></button>
    <button data-v="side" title="Board beside the page" aria-label="Board beside the page"><b class="lay side"></b><span>Beside</span></button>
    <button data-v="down" title="Board below the page" aria-label="Board below the page"><b class="lay down"></b><span>Below</span></button>
    <button data-v="board" title="Only the board" aria-label="Only the board"><b class="lay board"></b><span>Board</span></button>
  </div>
  <button id="look" title="Themes" aria-label="Themes" aria-haspopup="true" aria-expanded="false"><i aria-hidden="true">palette</i></button>
  <input id="file" type="file" accept="application/pdf,.pdf" multiple hidden>
</header>
<div id="dock" role="toolbar" aria-label="Writing tools">
  <button data-t="hand" title="Move (V)" aria-label="Move"><i aria-hidden="true">pan_tool</i></button>
  <button data-t="pen" title="Pen (P)" aria-label="Pen"><i aria-hidden="true">edit</i></button>
  <button data-t="mark" title="Highlighter (H)" aria-label="Highlighter"><i aria-hidden="true">ink_highlighter</i></button>
  <button data-t="text" title="Text (T)" aria-label="Text"><i aria-hidden="true">title</i></button>
  <button data-t="erase" title="Eraser (E)" aria-label="Eraser"><i aria-hidden="true">ink_eraser</i></button>
  <hr><span id="cols" role="group" aria-label="Color"></span>
  <button id="size"><u></u><u></u><u></u></button><hr>
  <button id="undo" title="Undo" aria-label="Undo"><i aria-hidden="true">undo</i></button>
  <button id="redo" title="Redo" aria-label="Redo"><i aria-hidden="true">redo</i></button>
</div>
<main id="stage">
  <section class="pane" id="pd" aria-label="Page">
    <div class="scroll" id="ps"><div id="pages"></div></div>
    <div class="scroll off" id="ls"></div>
    <div id="empty"><h1>What are you teaching?</h1><div><button class="card" id="lessons2"><i aria-hidden="true">school</i><b>Sentenco lesson</b><small>Pick from your lessons</small></button><button class="card" id="open2"><i aria-hidden="true">description</i><b>PDF</b><small>Open it or drop it here</small></button></div><p>PDFs and writing stay on this computer.</p></div>
    <div class="bar" id="lbar" hidden>
      <button id="back" title="Choose another lesson" aria-label="Choose another lesson"><i aria-hidden="true">apps</i><span>Lessons</span></button>
      <hr><button id="lout" title="Zoom out" aria-label="Zoom out"><i aria-hidden="true">remove</i></button>
      <button id="lfit" title="Show the whole slide">100%</button>
      <button id="lin" title="Zoom in" aria-label="Zoom in"><i aria-hidden="true">add</i></button>
      <hr><button id="write" title="Write on the slide. Turn it off to click the lesson again" aria-label="Write on the slide"><i aria-hidden="true">draw</i><span class="a">Write on it</span><span class="b">Stop writing</span></button>
      <button id="lclear" title="Clear my writing on this slide" aria-label="Clear my writing on this slide"><i aria-hidden="true">delete_sweep</i><span>Clear</span></button>
    </div>
    <div class="bar" id="pbar" hidden>
      <button id="pprev" title="Previous page" aria-label="Previous page"><i aria-hidden="true">chevron_left</i></button>
      <input id="pnum" inputmode="numeric" aria-label="Page number"><span id="ptot"></span>
      <button id="pnext" title="Next page" aria-label="Next page"><i aria-hidden="true">chevron_right</i></button>
      <hr><button id="zout" title="Zoom out" aria-label="Zoom out"><i aria-hidden="true">remove</i></button>
      <button id="zfit" title="Show the whole page">100%</button>
      <button id="zin" title="Zoom in" aria-label="Zoom in"><i aria-hidden="true">add</i></button>
      <hr><button id="pclear" title="Clear my writing on this page" aria-label="Clear my writing on this page"><i aria-hidden="true">delete_sweep</i><span>Clear</span></button>
    </div>
  </section>
  <div id="grip" role="separator" aria-label="Drag to resize"></div>
  <section class="pane" id="bd" aria-label="Whiteboard">
    <div class="scroll" id="bs"><div class="sf" id="sheet"><canvas class="ink"></canvas></div></div>
    <div class="bar" id="bbar">
      <button id="sprev" title="Previous board" aria-label="Previous board"><i aria-hidden="true">chevron_left</i></button>
      <span id="snum"></span>
      <button id="snext" title="Next board" aria-label="Next board"><i aria-hidden="true">chevron_right</i></button>
      <hr><button id="snew" title="New board" aria-label="New board"><i aria-hidden="true">note_add</i></button>
      <button id="paper" title="Plain, lines or dots" aria-label="Change paper"><i aria-hidden="true">grid_on</i></button>
      <button id="sclear" title="Clear this board" aria-label="Clear this board"><i aria-hidden="true">delete_sweep</i></button>
      <button id="sdel" title="Delete this board" aria-label="Delete this board"><i aria-hidden="true">delete</i></button>
    </div>
  </section>
</main>
<div id="menu" class="pop" role="menu" aria-label="Add" hidden>
  <button role="menuitem" id="addLesson"><i aria-hidden="true">school</i><span><b>Sentenco lesson</b><small>Pick from your lessons</small></span></button>
  <button role="menuitem" id="addPdf"><i aria-hidden="true">description</i><span><b>PDF</b><small>Open a file from this computer</small></span></button>
  <button role="menuitem" id="addTr"><i aria-hidden="true">translate</i><span><b>Google Translate</b><small>Opens in a small window</small></span></button>
</div>
<section id="themes" class="pop" aria-label="Themes" hidden><h2>Choose your theme</h2><div role="radiogroup" aria-label="Themes" id="cards"></div></section>
<div id="tip" aria-hidden="true" hidden></div>
<div id="toast" role="status" hidden><span></span><button></button></div>`;

export function mountPdfBoard(root, { onHome }) {
const stop=new AbortController(), signal=stop.signal;
root.innerHTML=HTML;
const $=i=>root.querySelector("#"+i), all=q=>root.querySelectorAll(q), U=1000, uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), DPR=()=>Math.min(2.5,window.devicePixelRatio||1);
const COLORS=[["Navy","#1B2A4A"],["Red","#E0362C"],["Blue","#2563EB"],["Green","#16803C"],["Yellow","#FFD400"]];
const SIZES={pen:[2.5,5,10],mark:[16,26,42],text:[24,34,52]}, PAPERS=["","lines","dots"];
// Everything that is saved. Drawings are measured in thousandths of the page width, so they fit any window size.
let S={view:"both",tool:"pen",color:{pen:"#1B2A4A",mark:"#FFD400",text:"#1B2A4A"},size:{pen:1,mark:1,text:1},look:"brand",docs:[],cur:"",sheets:[{id:uid(),items:[]}],sheet:0,paper:"",split:.5};

/* ---- saving in this browser ----
   Opening the board always starts clean. Only a refresh brings the work back, so an accident in class loses nothing.
   Each window saves under its own id (sid); what closed windows left behind is deleted the next time the board opens.
   The design and the arrangement are the teacher's setup, so those are remembered. */
const SID="sentenco-board", KEEP=["look","stack","split","splitV"];
let sid="", again=false, unlock;
try{sid=sessionStorage.getItem(SID)||"";again=!!sid&&performance.getEntriesByType("navigation")[0]?.type==="reload"}catch{/* private window: every opening starts clean */}
if(!again)sid=uid();
try{sessionStorage.setItem(SID,sid)}catch{/* private window */}
navigator.locks?.request("board:"+sid,()=>new Promise(ok=>unlock=ok));
async function tidy(){const open=new Set([sid]);for(const l of(await navigator.locks?.query())?.held||[])if(l.name.startsWith("board:"))open.add(l.name.slice(6));
  const old=(await kv("readonly",s=>s.getAllKeys())).filter(k=>k!=="setup"&&!open.has(k.split("/")[0]));if(old.length)await kv("readwrite",s=>{for(const k of old)s.delete(k);return s.count()})}
let dead=false, dbp, warned=false, timer=0;
const db=()=>dbp??=new Promise((ok,no)=>{const r=indexedDB.open("sentenco-board",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const kv=async(mode,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction("kv",mode),r=f(t.objectStore("kv"));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})};
const oops=()=>{if(!warned){warned=true;toast("This browser can't save your work. Keep this window open.")}};
const put=(k,v)=>kv("readwrite",s=>s.put(v,k)).catch(oops), del=k=>kv("readwrite",s=>s.delete(k)).catch(()=>{});
const flush=()=>{clearTimeout(timer);timer=0;put("setup",Object.fromEntries(KEEP.map(k=>[k,S[k]])));return put(sid+"/state",JSON.parse(JSON.stringify(S)))};
const save=()=>{clearTimeout(timer);timer=setTimeout(flush,300)};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&timer)flush()},{signal});
window.addEventListener("pagehide",()=>{if(timer)flush()},{signal});

let tt;
function toast(msg,act,fn){const t=$("toast"),[s,b]=t.children;s.textContent=msg;b.textContent=act||"OK";b.onclick=()=>{t.hidden=true;fn?.()};t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,7000)}

/* ---- drawing ---- */
const paths=new WeakMap(), font=s=>`500 ${s}px Figtree, system-ui, sans-serif`, meas=document.createElement("canvas").getContext("2d");
function path(it){let o=paths.get(it);if(o&&o.n===it.p.length)return o.d;const p=it.p,d=new Path2D();d.moveTo(p[0],p[1]);
  for(let i=2;i<p.length-2;i+=2)d.quadraticCurveTo(p[i],p[i+1],(p[i]+p[i+2])/2,(p[i+1]+p[i+3])/2);
  d.lineTo(p[p.length-2]+(p.length===2?.01:0),p[p.length-1]);paths.set(it,{n:p.length,d});return d}
function box(it){meas.font=font(it.s);const l=it.t.split("\n");return[it.x,it.y,Math.max(...l.map(t=>meas.measureText(t).width)),l.length*it.s*1.3]}
// A surface is one page you can write on: a PDF page or the board.
const sheetSf={el:$("sheet"),ink:$("sheet").firstElementChild,where:()=>({sheet:S.sheets[S.sheet].id})};
let pages=[];
const doc=()=>S.docs.find(d=>d.id===S.cur);
function items(w){return w.sheet?S.sheets.find(s=>s.id===w.sheet)?.items||[]:S.docs.find(d=>d.id===w.doc)?.ink[w.page]||[]}
function setItems(w,v){if(w.sheet){const s=S.sheets.find(x=>x.id===w.sheet);if(s)s.items=v}else{const d=S.docs.find(x=>x.id===w.doc);if(d)d.ink[w.page]=v}}
function paint(sf,live){const W=sf.el.clientWidth,H=sf.el.clientHeight,c=sf.ink;if(!W||sf.away)return;
  const r=Math.min(DPR(),4096/W,8192/H),w=Math.round(W*r),h=Math.round(H*r);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const x=c.getContext("2d"),k=w/U;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.setTransform(k,0,0,k,0,-(sf.off||0)*k);x.lineCap=x.lineJoin="round";x.textBaseline="alphabetic";
  for(const it of live?[...items(sf.where()),live]:items(sf.where())){if(it===editing?.it)continue;
    if(it.k==="text"){x.fillStyle=it.c;x.font=font(it.s);it.t.split("\n").forEach((t,i)=>x.fillText(t,it.x,it.y+it.s*(1.3*i+1)))}
    else{x.globalAlpha=it.k==="mark"?.38:1;x.strokeStyle=it.c;x.lineWidth=it.w;x.stroke(path(it));x.globalAlpha=1}}}
const queued=new Map();
function ask(sf,live){if(!queued.has(sf))requestAnimationFrame(()=>{const l=queued.get(sf);queued.delete(sf);if(!dead)paint(sf,l)});queued.set(sf,live)}
const paintAll=()=>{paint(sheetSf);pages.forEach(p=>paint(p));const f=frames.get(S.cur);if(f)paint(f)};

/* ---- undo ---- */
let past=[],future=[];
const did=op=>{past.push(op);if(past.length>300)past.shift();future=[];tools();save()};
function change(w,after){const before=items(w);setItems(w,after);did({w,undo:()=>setItems(w,before),redo:()=>setItems(w,after)})}
async function step(from,to,key){endText();const op=from.pop();if(!op)return;op[key]();to.push(op);
  if(op.w?.doc&&S.docs.some(d=>d.id===op.w.doc)){if(S.view==="board")setView("pdf");if(S.cur!==op.w.doc)await openDoc(op.w.doc);if(pages.length&&!onScreen(op.w.page))goPage(op.w.page)}
  if(op.w?.sheet){if(S.view==="pdf")setView("board");const i=S.sheets.findIndex(s=>s.id===op.w.sheet);if(i>=0)S.sheet=i}
  board();paintAll();tools();save()}
const undo=()=>step(past,future,"undo"), redo=()=>step(future,past,"redo");

/* ---- pen, highlighter, eraser, text ---- */
let editing=null, act="pdf";
const at=(sf,e)=>{const r=sf.ink.getBoundingClientRect();return[(e.clientX-r.left)/r.width*U,(e.clientY-r.top)/r.width*U+(sf.off||0)]};
function hit(it,x,y,r){if(it.k==="text"){const[a,b,w,h]=box(it);return x>a-r&&x<a+w+r&&y>b-r&&y<b+h+r}
  const p=it.p,R=r+it.w/2;for(let i=0;i<p.length;i+=2){const ax=p[i],ay=p[i+1],bx=p[i+2]??ax,by=p[i+3]??ay,dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(x-ax-t*dx,y-ay-t*dy)<R)return true}return false}
function listen(sf){sf.ink.addEventListener("pointerdown",e=>{
  if(e.button||S.tool==="hand"||!e.isPrimary)return;e.preventDefault();act=sf===sheetSf?"board":"pdf";
  if(editing){endText();if(S.tool==="text")return}
  document.activeElement?.blur?.();
  const w=sf.where(),c=sf.ink,start=items(w),[x,y]=at(sf,e);let live=null,moved=false;
  try{c.setPointerCapture(e.pointerId)}catch{/* not available in this browser */}
  const found=S.tool==="text"?start.findLast(i=>i.k==="text"&&hit(i,x,y,6)):null;
  if(S.tool==="pen"||S.tool==="mark"){live={k:S.tool,c:S.color[S.tool],w:SIZES[S.tool][S.size[S.tool]],p:[x,y]};ask(sf,live)}
  let last=[x,y];
  // Check the whole way from the last point, so a fast swipe doesn't jump over anything.
  const rub=(a,b)=>{const[u,v0]=last,n=Math.ceil(Math.hypot(a-u,b-v0)/8)||1;last=[a,b];const v=items(w),keep=v.filter(i=>{for(let k=0;k<=n;k++)if(hit(i,u+(a-u)*k/n,v0+(b-v0)*k/n,12))return false;return true});if(keep.length<v.length){setItems(w,keep);ask(sf)}};
  if(S.tool==="erase")rub(x,y);
  const move=ev=>{if(ev.pointerId!==e.pointerId)return;const l=ev.getCoalescedEvents?.();for(const q of l?.length?l:[ev]){const[a,b]=at(sf,q);
      if(live){const p=live.p;if(Math.hypot(a-p[p.length-2],b-p[p.length-1])>.8)p.push(+a.toFixed(1),+b.toFixed(1))}
      else if(S.tool==="erase")rub(a,b);
      else if(found&&(moved||Math.hypot(a-x,b-y)>5)){moved=true;setItems(w,start.map(i=>i===found?{...found,x:found.x+a-x,y:found.y+b-y}:i));ask(sf)}}
    if(live)ask(sf,live)};
  const up=ev=>{if(ev.pointerId!==e.pointerId)return;for(const[n,f]of[["pointermove",move],["pointerup",up],["pointercancel",up]])c.removeEventListener(n,f);
    const now=items(w);
    if(live)change(w,[...now,live]);
    else if(now!==start){setItems(w,start);change(w,now)}
    else if(S.tool==="text"&&ev.type==="pointerup")startText(sf,w,found,x,y);
    ask(sf)};
  c.addEventListener("pointermove",move);c.addEventListener("pointerup",up);c.addEventListener("pointercancel",up)})}
function startText(sf,w,it,x,y){const s=it?.s??SIZES.text[S.size.text],c=it?.c??S.color.text,a=document.createElement("textarea");
  x=it?.x??x;y=it?.y??y-s*.65;editing={sf,w,it,a,x,y,s,c};a.setAttribute("aria-label","Type here");a.value=it?.t||"";
  a.oninput=fitText;a.onblur=endText;a.onkeydown=e=>{if(e.key==="Escape")endText()};sf.el.append(a);fitText();a.focus();ask(sf)}
function fitText(){const{sf,a,x,y,s,c}=editing,k=sf.el.clientWidth/U,[,,w,h]=box({x,y,s,t:a.value||"Type"});
  Object.assign(a.style,{left:x*k+"px",top:(y-(sf.off||0))*k+"px",fontSize:s*k+"px",color:c,width:w*k+s*k+"px",height:h*k+2+"px"})}
function endText(){if(!editing)return;const{sf,w,it,a,x,y,s,c}=editing,t=a.value.trimEnd();editing=null;a.onblur=null;a.remove();
  const v=items(w),n=t.trim()?{k:"text",c,s,x,y,t}:null;
  if(it?it.t!==t:n)change(w,it?v.flatMap(i=>i===it?(n?[n]:[]):[i]):[...v,n]);ask(sf)}

/* ---- PDF ---- */
let pdf=null, job=0;
const size=p=>{const s=$("ps");p.w=Math.max(80,Math.floor(Math.min(s.offsetWidth-16,(s.offsetHeight-74)/p.ratio)*doc().zoom));p.el.style.width=p.w+"px";p.el.style.height=Math.floor(p.w*p.ratio)+"px"};
async function draw(p){if(p.away||!p.page)return;const W=p.w;if(!W||p.done===W)return;p.task?.cancel();
  const v1=p.page.getViewport({scale:1}),r=Math.min(DPR(),5000/W,5000/(W*p.ratio)),v=p.page.getViewport({scale:W*r/v1.width}),c=document.createElement("canvas");
  c.width=Math.round(v.width);c.height=Math.round(v.height);const t=p.task=p.page.render({canvasContext:c.getContext("2d"),viewport:v});
  try{await t.promise;if(p.task!==t)return;p.task=null;p.done=W;p.pic?.remove();p.pic=c;p.el.prepend(c)}catch(e){if(e?.name!=="RenderingCancelledException")console.error(e)}}
function drop(p){p.away=true;p.task?.cancel();p.task=null;p.done=0;p.pic?.remove();p.pic=null;p.ink.width=p.ink.height=1}
async function openDoc(id){endText();const me=++job;pages.forEach(drop);pages=[];$("pages").replaceChildren();const old=pdf;pdf=null;old?.destroy();
  S.cur=id;save();tabs();const d=doc();$("empty").hidden=!!d;$("pbar").hidden=true;showLesson();if(!d||d.lesson)return;
  let buf=fresh.get(id);
  try{buf??=await kv("readonly",s=>s.get(sid+"/pdf:"+id));if(!buf)throw Error("missing");
    const LIB=await pdfLib();const got=await LIB.getDocument({data:new Uint8Array(buf.slice(0)),isEvalSupported:false}).promise;if(me!==job)return got.destroy();
    const all=await Promise.all(Array.from({length:got.numPages},(_,i)=>got.getPage(i+1)));if(me!==job)return got.destroy();pdf=got;
    pages=all.map((page,i)=>{const v=page.getViewport({scale:1}),el=document.createElement("div"),ink=document.createElement("canvas");el.className="sf";ink.className="ink";el.append(ink);
      const p={el,ink,page,ratio:v.height/v.width,away:true,where:()=>({doc:id,page:i})};listen(p);size(p);return p});
    $("pages").replaceChildren(...pages.map(p=>p.el));$("pbar").hidden=false;layout();show();
  }catch(e){if(me!==job)return;console.warn(e);if(e?.message==="library")return toast("The PDF reader didn't load. Check your internet, then click the PDF again.","Try again",()=>openDoc(id));S.docs=S.docs.filter(x=>x.id!==id);del(sid+"/pdf:"+id);fresh.delete(id);
    toast(e?.name==="PasswordException"?`${d.name} has a password, so it can't open here.`:`${d.name} couldn't be opened.`);await openDoc(S.docs.at(-1)?.id||"")}}
const fresh=new Map();
async function add(files){let last="";for(const f of files){if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name)){toast("Please choose a PDF file.");continue}
    const id=uid(),buf=await f.arrayBuffer();fresh.set(id,buf);put(sid+"/pdf:"+id,buf);S.docs.push({id,name:f.name.replace(/\.pdf$/i,""),ink:{},zoom:1,pos:[0,0]});last=id}
  if(last){if(S.view==="board")setView("pdf");await openDoc(last)}}
function closeDoc(id){if(S.docs.find(d=>d.id===id)?.lesson)return closeLesson(id);const i=S.docs.findIndex(d=>d.id===id),d=S.docs[i],kept=fresh.get(id);
  (kept?Promise.resolve(kept):kv("readonly",s=>s.get(sid+"/pdf:"+id)).catch(()=>null)).then(buf=>{
    S.docs.splice(S.docs.indexOf(d),1);del(sid+"/pdf:"+id);fresh.delete(id);save();if(S.cur===id)openDoc((S.docs[i]||S.docs[i-1])?.id||"");else tabs();
    toast(`Closed ${d.name}`,"Undo",()=>{if(!buf)return;fresh.set(id,buf);put(sid+"/pdf:"+id,buf);S.docs.splice(i,0,d);openDoc(id)})})}
// One page at a time. The pages before and after are drawn ahead, so turning is instant.
const pg=()=>clamp(doc()?.pos[0]||0,0,Math.max(0,pages.length-1)), onScreen=i=>i===pg();
function show(){if(!pages.length)return;const n=pg();pages.forEach((p,i)=>{p.el.hidden=i!==n;if(Math.abs(i-n)>1){if(!p.away)drop(p)}else{p.away=false;size(p)}});
  paint(pages[n]);draw(pages[n]).then(()=>{for(const i of[n+1,n-1])if(pages[i])draw(pages[i])});where()}
function where(){const i=pg();if(document.activeElement!==$("pnum"))$("pnum").value=i+1;$("ptot").textContent="of "+pages.length;$("pprev").disabled=i<=0;$("pnext").disabled=i>=pages.length-1;$("zfit").textContent=Math.round(doc().zoom*100)+"%"}
function goPage(i){if(!pages.length)return;endText();act="pdf";doc().pos=[clamp(i,0,pages.length-1),0];show();$("ps").scrollTop=0;save()}
let sharp;
function fitPdf(){if(doc()?.lesson)return fitLesson();if(!doc()||!pages.length)return;if(editing&&editing.sf!==sheetSf)endText();const s=$("ps"),x=(s.scrollLeft+s.clientWidth/2)/s.scrollWidth,y=(s.scrollTop+s.clientHeight/2)/s.scrollHeight;
  for(const p of pages)if(!p.away)size(p);s.scrollLeft=x*s.scrollWidth-s.clientWidth/2;s.scrollTop=y*s.scrollHeight-s.clientHeight/2;paint(pages[pg()]);where();clearTimeout(sharp);sharp=setTimeout(()=>{if(!dead)show()},120)}
function zoom(z){const d=doc();if(!d)return;d.zoom=clamp(Math.round(z*100)/100,.5,5);fitPdf();save()}
// The move tool drags a zoomed page around.
for(const id of["ps","bs","ls"])$(id).addEventListener("pointerdown",e=>{if(S.tool!=="hand"||e.button||e.pointerType==="touch")return;const s=$(id),x=e.clientX+s.scrollLeft,y=e.clientY+s.scrollTop;try{s.setPointerCapture(e.pointerId)}catch{/* not available in this browser */}
  s.onpointermove=m=>{s.scrollLeft=x-m.clientX;s.scrollTop=y-m.clientY};s.onpointerup=s.onpointercancel=()=>{s.onpointermove=null}});

/* ---- Sentenco lessons ----
   Sentenco itself opens inside the pane. A lesson that would open in its own window opens here instead, at the
   size it was made for, and is scaled to fit. Each lesson tab keeps its own frame, so the lesson stays on its slide. */
const HOME="/library/curriculum", PLAYS=/\/(lesson|player|play|present|board)(\/|$)|^\/library\/(storybook|articles\/|wheel|notebook\/)|^\/lesson-player\//;
const frames=new Map(), picking=d=>!!d?.lesson&&!d.size&&!PLAYS.test(d.path.split(/[?#]/)[0]);
function newLesson(){if(S.view==="board")setView("pdf");const open=S.docs.find(picking);if(open)return openDoc(open.id);
  const d={id:uid(),lesson:true,name:"Choose a lesson",path:HOME,from:HOME,size:null,ink:{},zoom:1};S.docs.push(d);openDoc(d.id)}
function frameOf(d){let f=frames.get(d.id);if(f)return f;
  const el=document.createElement("div"),frame=document.createElement("iframe"),ink=document.createElement("canvas");el.className="sf";ink.className="ink";frame.title="Sentenco lesson";frame.allow="autoplay; fullscreen; microphone; clipboard-write";el.append(frame,ink);
  f={el,frame,ink,id:d.id,key:"",write:false,going:true,where:()=>({doc:d.id,page:f.key})};frames.set(d.id,f);listen(f);ink.addEventListener("wheel",e=>wheel(f,e),{passive:false});frame.addEventListener("load",()=>hook(d,f));frame.src=d.path;$("ls").append(el);return f}
function hook(d,f){const w=f.frame.contentWindow;f.seen?.disconnect();let page;try{page=w.document.documentElement;if(w.location.href==="about:blank")return}catch{return}
  f.named=false;f.going=false;f.sc=null;
  const look=w.document.createElement("style");look.textContent="html{scrollbar-width:none}";if(d.size)w.document.head.append(look);
  w.document.addEventListener("scroll",e=>{const t=e.target===w.document?w.document.scrollingElement:e.target;if(t.clientHeight>w.innerHeight/2){f.sc=t;follow(f)}},{capture:true,passive:true});
  w.open=(url,name,set="")=>{const u=new URL(url||"about:blank",w.location.href),W=+(/width=(\d+)/.exec(set)?.[1]||0),H=+(/height=(\d+)/.exec(set)?.[1]||0);
    // Teacher guides, scripts and other sites keep their own window, so students never see them here.
    if(u.origin!==location.origin||!W||!H||/guide/i.test(u.pathname)||u.hash==="#script")return window.open(u.href,name,set);
    setTimeout(()=>{if(!dead)startLesson(d,f,u,W,H)});return{closed:false,focus(){},blur(){},close(){},resizeTo(){},moveTo(){}}};
  w.close=()=>{if(!dead)pickLesson(d)};
  f.seen=new w.MutationObserver(()=>{f.wait||=setTimeout(()=>{f.wait=0;read(d,f)},120)});f.seen.observe(page,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class","style","aria-current"]});read(d,f)}
// Writing stays on its spot when the lesson itself scrolls.
function follow(f){const w=f.frame.contentWindow;if(!f.sc?.isConnected)f.sc=w.document.scrollingElement;const off=(f.sc?.scrollTop||0)/(parseFloat(f.frame.style.width)||1)*U;if(Math.abs(off-(f.off||0))<.5)return;if(editing?.sf===f)endText();f.off=off;paint(f)}
// While you write, the wheel still scrolls the lesson underneath.
function wheel(f,e){if(e.ctrlKey||f.going)return;const w=f.frame.contentWindow,r=f.ink.getBoundingClientRect(),k=r.width/parseFloat(f.frame.style.width),root=w.document.scrollingElement;
  let t=w.document.elementFromPoint((e.clientX-r.left)/k,(e.clientY-r.top)/k);while(t&&t!==root&&!(t.scrollHeight>t.clientHeight+2&&/auto|scroll/.test(w.getComputedStyle(t).overflowY)))t=t.parentElement;
  t||=root;const was=t.scrollTop;t.scrollTop+=e.deltaY;if(t.scrollTop!==was)e.preventDefault()}
// Until the next page has loaded, changes on the old one are ignored.
function go(d,f,url){endText();f.seen?.disconnect();f.going=true;f.write=false;f.key="";f.frame.contentWindow.location.replace(url);if(S.cur===d.id)showLesson();tabs();save()}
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
  if(key!==f.key){if(editing?.sf===f)endText();f.key=key;paint(f)}
  follow(f);
  if(was!==picking(d))showLesson()}
function showLesson(){const d=doc(),on=!!d?.lesson;if(on)frameOf(d);$("ls").classList.toggle("off",!on);for(const[id,f]of frames)f.el.classList.toggle("away",!on||id!==d.id);
  root.classList.toggle("write",on&&frameOf(d).write);$("lbar").hidden=!on||picking(d);$("ls").classList.toggle("pick",on&&picking(d));layout();
  if(on){const f=frameOf(d);$("write").setAttribute("aria-pressed",f.write);fitLesson();read(d,f)}}
function fitLesson(){const d=doc(),f=frames.get(d.id);if(!f)return;if(editing?.sf===f)endText();const W=$("pd").clientWidth,H=$("pd").clientHeight;if(!W||!H)return;let w,h,k;
  if(picking(d)){w=Math.max(W,390);k=W/w;h=H/k}
  else if(d.size){[w,h]=d.size;k=Math.min((W-16)/w,(H-74)/h)*d.zoom}
  else{w=Math.max(W-16,720);k=(W-16)/w*d.zoom;h=(H-74)/((W-16)/w)}
  f.el.style.width=Math.floor(w*k)+"px";f.el.style.height=Math.floor(h*k)+"px";Object.assign(f.frame.style,{width:w+"px",height:h+"px",transform:`scale(${k})`});$("lfit").textContent=Math.round(d.zoom*100)+"%";paint(f)}
function closeLesson(id){endText();const i=S.docs.findIndex(d=>d.id===id),d=S.docs[i],f=frames.get(id);f?.seen?.disconnect();f?.el.remove();frames.delete(id);S.docs.splice(i,1);save();
  if(S.cur===id)openDoc((S.docs[i]||S.docs[i-1])?.id||"");else tabs();toast(`Closed ${d.name}`,"Undo",()=>{S.docs.splice(i,0,d);openDoc(id)})}

/* ---- board ---- */
function board(){S.sheet=clamp(S.sheet,0,S.sheets.length-1);const s=$("bs"),el=$("sheet"),W=s.clientWidth;if(!W)return;
  el.style.height=Math.max(s.clientHeight,W*1.4)+"px";el.style.setProperty("--w",W+"px");el.className="sf "+S.paper;
  $("snum").textContent=`${S.sheet+1} of ${S.sheets.length}`;$("sprev").disabled=!S.sheet;$("snext").disabled=S.sheet===S.sheets.length-1;$("sdel").hidden=S.sheets.length<2;paint(sheetSf)}
function goSheet(i){endText();S.sheet=clamp(i,0,S.sheets.length-1);$("bs").scrollTop=0;act="board";board();save()}
function newSheet(){endText();const s={id:uid(),items:[]},i=S.sheet+1;S.sheets.splice(i,0,s);goSheet(i);did({undo(){S.sheets=S.sheets.filter(x=>x!==s);S.sheet=i-1},redo(){S.sheets.splice(i,0,s);S.sheet=i}})}
function delSheet(){endText();const i=S.sheet,s=S.sheets[i];S.sheets.splice(i,1);goSheet(Math.min(i,S.sheets.length-1));did({w:{sheet:s.id},undo(){S.sheets.splice(i,0,s)},redo(){S.sheets=S.sheets.filter(x=>x!==s);S.sheet=Math.max(0,i-1)}});toast("Board deleted","Undo",undo)}

/* ---- layout ----
   S.stack is the teacher's choice: true = board below, false = board beside. Until they choose, the bigger slide wins.
   Phones are always stacked. Each arrangement remembers its own divider position. */
function layout(){const st=$("stage"),W=st.clientWidth,H=st.clientHeight,cd=doc(),both=S.view==="both"&&!picking(cd),q=cd?.lesson?cd.size&&cd.size[1]/cd.size[0]:pages[0]?.ratio,fit=(w,h)=>Math.min(w-16,(h-74)/q),stack=W<520||(S.stack??(W<740&&(!q||fit(W,H/2)>=fit(W/2,H)))),L=stack?H:W,a=Math.round(clamp((stack?S.splitV??.5:S.split)*L,Math.min(200,L*.3),L-Math.min(200,L*.3))),g=14;
  st.classList.toggle("stack",stack);const set=(e,x,y,w,h)=>Object.assign(e.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"});
  if(!both){set($("pd"),0,0,W,H);set($("bd"),0,0,W,H)}
  else if(stack){set($("pd"),0,0,W,a-g/2);set($("bd"),0,a+g/2,W,H-a-g/2);set($("grip"),0,a-g/2,W,g)}
  else{set($("pd"),0,0,a-g/2,H);set($("bd"),a+g/2,0,W-a-g/2,H);set($("grip"),a-g/2,0,g,H)}
  $("pd").classList.toggle("off",S.view==="board");$("bd").classList.toggle("off",!both&&S.view!=="board");$("grip").hidden=!both;
  for(const b of all("[data-v]"))b.setAttribute("aria-pressed",b.dataset.v===(S.view==="both"?(stack?"down":"side"):S.view));
  all("[data-v=side]")[0].hidden=W<520}
function setView(v){endText();S.view=v;if(v!=="both")act=v;layout();save()}
const flip=()=>setView(S.view==="board"||(S.view==="both"&&act==="board")?"pdf":"board");
const ro=new ResizeObserver(l=>{for(const e of l)if(e.target===$("stage"))layout();else if(e.target===$("pd"))fitPdf();else{if(editing?.sf===sheetSf)endText();board()}});
$("grip").onpointerdown=e=>{const g=$("grip");e.preventDefault();root.classList.add("drag");try{g.setPointerCapture(e.pointerId)}catch{/* not available in this browser */}g.onpointermove=m=>{const r=$("stage").getBoundingClientRect();const down=$("stage").classList.contains("stack");S[down?"splitV":"split"]=clamp(down?(m.clientY-r.top)/r.height:(m.clientX-r.left)/r.width,.15,.85);layout()};g.onpointerup=g.onpointercancel=()=>{g.onpointermove=null;root.classList.remove("drag");save()}};

/* ---- toolbar ---- */
function tools(){const k=S.tool,o=SIZES[k]?k:"pen",off=!SIZES[k];
  root.classList.remove("hand","draw","type","erase");root.classList.add(...(k==="hand"?["hand"]:k==="text"?["draw","type"]:k==="erase"?["draw","erase"]:["draw"]));
  for(const b of all("[data-t]")){b.setAttribute("aria-pressed",b.dataset.t===k);if(S.color[b.dataset.t])b.style.setProperty("--pc",S.color[b.dataset.t])}
  [...$("cols").children].forEach((b,i)=>b.setAttribute("aria-pressed",!off&&S.color[o]===COLORS[i][1]));
  const n=["thin","medium","thick"][S.size[o]],z=$("size");z.disabled=off;z.title="Thickness: "+n;z.setAttribute("aria-label",z.title);z.dataset.n=S.size[o];
  $("undo").disabled=!past.length;$("redo").disabled=!future.length}
function tabs(){$("tabs").replaceChildren(...S.docs.map(d=>{const t=document.createElement("div"),a=document.createElement("button"),n=document.createElement("span"),x=document.createElement("button"),i=document.createElement("i");
  t.className="tab"+(d.id===S.cur?" on":"");n.textContent=d.name;a.title=d.name;const q=document.createElement("i");q.textContent=d.lesson?"school":"description";q.ariaHidden="true";a.append(q,n);a.onclick=async()=>{if(S.view==="board")setView("pdf");if(S.cur!==d.id)await openDoc(d.id)};
  i.textContent="close";i.ariaHidden="true";x.append(i);x.title="Close";x.setAttribute("aria-label","Close "+d.name);x.onclick=()=>closeDoc(d.id);t.append(a,x);return t}));
  $("tabs").querySelector(".on")?.scrollIntoView({block:"nearest",inline:"nearest"})}
const tool=t=>{endText();S.tool=t;tools();save()};
$("cols").innerHTML=COLORS.map(([n,c])=>`<button class="c" style="--c:${c}" title="${n}" aria-label="${n}"></button>`).join("");
[...$("cols").children].forEach((b,i)=>b.onclick=()=>{endText();if(!SIZES[S.tool])S.tool="pen";S.color[S.tool]=COLORS[i][1];tools();save()});
for(const b of all("[data-t]"))b.onclick=()=>tool(b.dataset.t);
for(const b of all("[data-v]"))b.onclick=()=>{const v=b.dataset.v;if(v==="side"||v==="down"){S.stack=v==="down";setView("both")}else setView(v)};
const clear=w=>{endText();if(items(w).length){change(w,[]);paintAll();toast("Cleared","Undo",undo)}};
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
/* ---- the + menu and the themes ---- */
const shut=()=>{for(const[p,b]of[["menu","plus"],["themes","look"]]){$(p).hidden=true;$(b).setAttribute("aria-expanded","false")}};
function toggle(p,b){const open=$(p).hidden;shut();if(!open)return false;$(p).hidden=false;$(b).setAttribute("aria-expanded","true");$(p).style.top=$(b).getBoundingClientRect().bottom+8+"px";return true}
window.addEventListener("pointerdown",e=>{if(!e.target.closest?.("#menu,#themes,#plus,#look"))shut()},{signal});
// A click inside a lesson never reaches this page, but the lesson taking the focus does.
window.addEventListener("blur",()=>{shut();noTip()},{signal});
// Google doesn't let other sites show Translate inside them, so it gets a small window at the player's right edge.
function translate(){const w=480,h=Math.min(680,screen.availHeight-80),left=Math.max(0,Math.min(window.screenX+window.outerWidth-w-24,screen.availLeft+screen.availWidth-w));
  const t=window.open("https://translate.google.com/","sentencoTranslate",`width=${w},height=${h},left=${left},top=${window.screenY+90}`);if(t)t.focus();else toast("Your browser blocked the Google Translate window. Allow pop-ups for Sentenco, then try again.")}
const on={undo,redo,pprev:()=>goPage(pg()-1),pnext:()=>goPage(pg()+1),zin:()=>zoom(doc().zoom*1.2),zout:()=>zoom(doc().zoom/1.2),zfit:()=>zoom(1),pclear:()=>clear({doc:S.cur,page:pg()}),
  sprev:()=>goSheet(S.sheet-1),snext:()=>goSheet(S.sheet+1),snew:newSheet,sdel:delSheet,sclear:()=>clear(sheetSf.where()),paper(){S.paper=PAPERS[(PAPERS.indexOf(S.paper)+1)%3];board();save()},
  open2:()=>$("file").click(),lessons2:newLesson,addPdf(){shut();$("file").click()},addLesson(){shut();newLesson()},addTr(){shut();translate()},home:onHome,size(){S.size[S.tool]=(S.size[S.tool]+1)%3;tools();save()},
  back:()=>pickLesson(doc()),lin:()=>zoomL(1.2),lout:()=>zoomL(1/1.2),lfit:()=>zoomL(0),lclear:()=>clear(frameOf(doc()).where()),
  write(){endText();const f=frameOf(doc());f.write=!f.write;if(f.write&&S.tool==="hand")tool("pen");root.classList.toggle("write",f.write);$("write").setAttribute("aria-pressed",f.write)},
  plus(){if(toggle("menu","plus")){const m=$("menu");m.style.left=clamp($("plus").getBoundingClientRect().left,12,Math.max(12,root.clientWidth-m.offsetWidth-12))+"px";m.querySelector("button").focus({preventScroll:true})}},
  look(){toggle("themes","look")}};
for(const k in on)$(k).onclick=on[k];
// The player has its own window. The home button is only for when it opened as a normal page.
$("home").hidden=window.name==="sentencoPlayer";
$("file").onchange=e=>{const f=[...e.target.files];e.target.value="";add(f)};
$("pnum").onchange=e=>{const n=parseInt(e.target.value,10);e.target.blur();if(n)goPage(n-1);where()};$("pnum").onfocus=e=>e.target.select();
window.addEventListener("dragover",e=>{e.preventDefault();root.classList.add("drop")},{signal});
window.addEventListener("dragleave",e=>{if(!e.relatedTarget)root.classList.remove("drop")},{signal});
window.addEventListener("drop",e=>{e.preventDefault();root.classList.remove("drop");add([...e.dataTransfer.files])},{signal});
window.addEventListener("keydown",e=>{if(e.key==="Escape"){const b=!$("menu").hidden?"plus":!$("themes").hidden?"look":"";if(b){shut();$(b).focus();return}}
  const cmd=e.metaKey||e.ctrlKey;if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(cmd&&e.key.toLowerCase()==="z"){e.preventDefault();return e.shiftKey?redo():undo()}
  if(cmd||e.altKey)return;const k=e.key.toLowerCase(),t={v:"hand",p:"pen",h:"mark",t:"text",e:"erase"}[k];
  if(t){e.preventDefault();return tool(t)}if(k==="b")return flip();
  const m={arrowright:1,pagedown:1,arrowleft:-1,pageup:-1}[k];if(m){e.preventDefault();if(S.view==="board"||(S.view==="both"&&act==="board"))goSheet(S.sheet+m);else if(pages.length)goPage(pg()+m)}},{signal});
listen(sheetSf);
// The other themes are finished but wait until we pick a set. Set THEMES to true to bring back the palette button.
const THEMES=false;$("look").hidden=!THEMES;
// name, where the tools sit, and the three colors of its little preview
const LOOKS={brand:["Sentenco","left","#E4E8F2","#1B2A4A","#F4623E"],pistachio:["Pistachio","foot","#CFE0B4","#2B5138","#F08C86"],lilac:["Lilac and lemon","left","#CDC9F4","#2C2560","#F5EE76"],cherry:["Cherry and sky","foot","#BFDDF5","#C81E45","#FCE4E9"],olive:["Rose and olive","left","repeating-linear-gradient(90deg,#F4B9C1 0 11px,#FDF4F1 11px 22px)","#59672B","#59672B"],butter:["Butter and cobalt","foot","conic-gradient(#FFDD70 25%,#FFECAB 0 50%,#FFDD70 0 75%,#FFECAB 0) 0 0/22px 22px","#2447C4","#F2552C"]};
$("cards").innerHTML=Object.entries(LOOKS).map(([k,[n,,a,b,c]])=>`<button role="radio" data-k="${k}"><b class="mini" style="--a:${a};--b:${b};--c:${c}"><u></u><u></u><u></u><u></u></b>${n}</button>`).join("");
for(const b of $("cards").children)b.onclick=()=>{S.look=b.dataset.k;look();layout();save();$("themes").style.top=$("look").getBoundingClientRect().bottom+8+"px"};
function look(){if(!THEMES||!LOOKS[S.look])S.look="brand";root.dataset.look=S.look;root.dataset.dock=LOOKS[S.look][1];for(const b of $("cards").children)b.setAttribute("aria-checked",b.dataset.k===S.look)}

(async()=>{try{const setup=await kv("readonly",s=>s.get("setup")),old=again&&await kv("readonly",s=>s.get(sid+"/state"));S={...S,...setup};if(old?.sheets?.length)S={...S,...old};tidy().catch(()=>{})}catch{oops()}
  if(dead)return;look();
  layout();tools();tabs();board();for(const e of["stage","pd","bs"])ro.observe($(e));
  document.fonts?.ready.then(()=>{if(!dead)paintAll()});
  if(S.cur&&doc())await openDoc(S.cur)})();
return()=>{endText();dead=true;stop.abort();ro.disconnect();if(timer)flush();try{sessionStorage.removeItem(SID)}catch{/* private window */}unlock?.();clearTimeout(tt);clearTimeout(tipAt);clearTimeout(sharp);for(const f of frames.values()){f.seen?.disconnect();clearTimeout(f.wait)}job++;pdf?.destroy();root.replaceChildren()};
}
