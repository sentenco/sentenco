// Styles for the slides and whiteboard tool (src/pdfBoard.js). Everything sits under .pb so it can't touch other pages.
// The four looks (data-look) are: gingham, soft, rooms, pin.
export const PDF_BOARD_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&family=DM+Sans:wght@500;600;700&family=Figtree:wght@400;500;600&family=Instrument+Sans:wght@500;600&family=Outfit:wght@400;500;600&family=Young+Serif&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0&display=block');
.pb{color-scheme:light;--ink:#1B2A4A;--soft:#5C667C;--line:#DEDBD5;--desk:#E8E4DE;--go:#CB3F26;--rail:60px}
.pb,.pb *{box-sizing:border-box;min-width:0}
.pb{position:fixed;inset:0;letter-spacing:0;text-align:left;display:grid;grid:auto minmax(0,1fr)/var(--rail) minmax(0,1fr);background:#fff;color:var(--ink);font:500 15px/1.4 Figtree,system-ui,sans-serif;overflow:hidden}
.pb button{font:inherit;color:inherit;background:none;border:0;border-radius:9px;min-height:40px;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;flex:none}
.pb button:hover{background:#F1EEE9}
.pb button:disabled{opacity:.35;cursor:default;background:none}
.pb button[aria-pressed=true],.pb button[aria-pressed=true]:hover{background:var(--ink);color:#fff}
.pb :focus-visible{outline:3px solid #6C9BFF;outline-offset:1px}
.pb i{font:400 22px/1 "Material Symbols Rounded";font-style:normal;width:22px;overflow:hidden;font-feature-settings:"liga";user-select:none}
.pb header{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:8px 10px;border-bottom:1px solid var(--line)}
.pb #open,.pb .big{background:var(--go);color:#fff;font-weight:600}
.pb #open:hover,.pb .big:hover{background:#B33319}
.pb #tabs{display:flex;gap:4px;flex:1;overflow-x:auto;scrollbar-width:none}
.pb .tab{display:flex;flex:0 1 190px;min-width:96px;border-radius:9px;background:#F4F1EC}
.pb .tab.on{background:#DFE6F5}
.pb .tab button:first-child{flex:1 1 auto;min-width:0;justify-content:flex-start;padding-right:2px}
.pb .tab button:first-child span{overflow:hidden;text-overflow:ellipsis}
.pb .tab button:last-child{padding:0 6px}
.pb .tab i{font-size:18px;width:18px}
.pb .seg{display:flex;background:#F4F1EC;border-radius:11px;padding:3px;gap:2px}
.pb .seg button{min-height:36px;font-weight:600}
.pb #rail{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 0;border-right:1px solid var(--line);overflow:auto;scrollbar-width:none}
.pb #rail>button{width:44px;padding:0}
.pb #rail hr{width:30px;border:0;border-top:1px solid var(--line);margin:4px 0;flex:none}
.pb #cols,.pb #sizes{display:grid;justify-items:center}
.pb #rail .c,.pb #rail .z{width:40px;min-height:30px;height:30px;padding:0}
.pb .c:hover,.pb .c[aria-pressed=true],.pb .c[aria-pressed=true]:hover{background:none}
.pb .c b{width:20px;height:20px;border-radius:50%;background:var(--c)}
.pb .c[aria-pressed=true] b{box-shadow:0 0 0 2px #fff,0 0 0 4.5px var(--c)}
.pb .z b{border-radius:9px;background:currentColor;width:24px;height:var(--s)}
.pb #stage{position:relative;overflow:hidden;background:var(--desk)}
.pb .pane{container-type:inline-size;position:absolute;overflow:hidden;background:var(--desk)}
.pb #bd{background:#fff}
.pb .pane.off{visibility:hidden;z-index:-1}
.pb .scroll{position:absolute;inset:0;overflow:auto;overflow-anchor:none;overscroll-behavior:contain}
.pb #pages{display:grid;padding:8px 8px 66px;width:max-content;min-width:100%;min-height:100%;place-content:center}
.pb.hand .scroll{cursor:grab}
.pb.hand .scroll:active{cursor:grabbing}
.pb .sf{position:relative;background:#fff}
.pb #pages .sf{box-shadow:0 1px 5px #0003}
.pb .sf canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pb.draw .ink{touch-action:none;cursor:crosshair}
.pb.erase .ink{cursor:cell}
.pb.type .ink{cursor:text}
.pb.hand .ink{pointer-events:none}
.pb .sf textarea{position:absolute;border:0;margin:0;padding:0;background:#ffffffd9;outline:2px dashed #6C9BFF;outline-offset:4px;resize:none;overflow:hidden;white-space:pre;font-family:Figtree,system-ui,sans-serif;font-weight:500;line-height:1.3;z-index:2}
.pb .lines{background:linear-gradient(#0000 calc(100% - 1px),#CFDDF2 0) 0 0/100% calc(var(--w)*.04) #fff!important}
.pb .dots{background:radial-gradient(#B9C3D6 1.3px,#0000 1.6px) 0 0/calc(var(--w)*.03) calc(var(--w)*.03) #fff!important}
.pb .bar{position:absolute;bottom:12px;left:50%;translate:-50%;display:flex;align-items:center;background:#fff;border:1px solid var(--line);border-radius:13px;padding:3px;box-shadow:0 3px 14px #1b2a4a26;z-index:3;max-width:calc(100% - 12px);overflow-x:auto;scrollbar-width:none}
.pb .bar button{padding:0 8px}
.pb .bar span{white-space:nowrap;padding:0 4px;font-variant-numeric:tabular-nums}
.pb .bar input{flex:none;width:44px;height:34px;border:1px solid var(--line);border-radius:8px;text-align:center;font:inherit;font-size:16px;color:inherit;background:#fff}
@container(max-width:430px){
.pb .bar button span{display:none}
.pb .bar button{padding:0 5px}
.pb .bar input{width:38px}
}
.pb #empty{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;text-align:center;padding:20px}
.pb #empty h1{font-size:28px;line-height:1.1;font-weight:600;margin:0}
.pb #empty p{margin:0;color:var(--soft);max-width:34ch}
.pb .big{min-height:48px;padding:0 22px;font-size:17px}
.pb #grip{position:absolute;z-index:4;background:#fff;border:solid var(--line);touch-action:none;display:grid;place-items:center;cursor:col-resize;border-width:0 1px}
.pb #grip::after{content:"";width:4px;height:34px;border-radius:4px;background:#A9A59D}
.pb .stack #grip{cursor:row-resize;border-width:1px 0}
.pb .stack #grip::after{width:34px;height:4px}
.pb #toast{position:fixed;left:50%;translate:-50%;bottom:76px;z-index:9;background:var(--ink);color:#fff;border-radius:11px;padding:6px 8px 6px 16px;display:flex;align-items:center;gap:8px;min-height:48px;max-width:calc(100vw - 24px)}
.pb #toast button{color:#fff;text-decoration:underline;text-underline-offset:3px}
.pb #toast button:hover{background:#ffffff22}
.pb.drop #stage::after{content:"Drop your PDF here";position:absolute;inset:10px;z-index:8;display:grid;place-items:center;border:3px dashed var(--go);border-radius:16px;background:#fffffff0;font-size:26px;font-weight:600}
.pb .scroll{scrollbar-width:thin;scrollbar-color:#1b2a4a33 #0000}
.pb{--rail:74px;--body:Figtree;--head:Figtree;--r:12px;--rb:9px;--card:#fff;--hov:#0000000d;--tab:#fff;--tabon:#fff;--sh:0 2px 10px #1b2a4a24;--pic:0 3px 16px #1b2a4a38}
.pb{background:var(--desk);font-family:var(--body),system-ui,sans-serif;font-weight:500}
.pb button{border-radius:var(--rb)}
.pb button:hover{background:var(--hov)}
.pb button[aria-pressed=true],.pb button[aria-pressed=true]:hover{background:var(--on,var(--ink));color:var(--onfg,#fff)}
.pb .seg,.pb .tab,.pb #empty h1,.pb .big,.pb #open{font-family:var(--head),system-ui,sans-serif}
.pb header{border:0;padding:10px 12px 6px;gap:12px}
.pb #open:hover,.pb .big:hover{background:var(--go2)}
.pb #open,.pb #lessons{min-height:46px;box-shadow:var(--sh)}
.pb #tabs{gap:8px;padding:4px;margin:-4px}
.pb .tab{background:var(--tab);border-radius:var(--rb);box-shadow:var(--sh);min-height:42px;align-items:center}
.pb .tab.on{background:var(--tabon)}
.pb .tab:not(.on) button:first-child{opacity:.65}
.pb .seg{background:var(--card);border-radius:calc(var(--rb) + 3px);box-shadow:var(--sh)}
.pb #full,.pb #look,.pb #turn,.pb #home{background:var(--card);box-shadow:var(--sh);min-height:42px;width:42px;padding:0}
.pb #rail{border:0;background:var(--card);margin:4px 2px 12px 12px;border-radius:var(--r);box-shadow:var(--sh);align-self:center;max-height:calc(100% - 16px)}
.pb #stage,.pb .pane,.pb #bd{background:none}
.pb #bs{inset:4px 12px 12px 4px;background:#fff;border-radius:var(--r);box-shadow:0 0 0 1px #1b2a4a14}
.pb #bbar{bottom:22px}
.pb .bar{border:0;border-radius:calc(var(--rb) + 4px);background:var(--card);box-shadow:var(--sh)}
.pb #pages .sf{box-shadow:var(--pic);border-radius:3px;overflow:hidden}
.pb #grip,.pb .stack #grip{background:none;border:0}
.pb #grip::after{background:#fff;width:6px;height:44px;box-shadow:0 0 0 1px #1b2a4a30}
.pb .stack #grip::after{width:44px;height:6px}
.pb .stack #bs{inset:4px 12px 12px}
.pb #empty{inset:0;margin:auto;width:min(340px,92%);height:max-content;background:var(--card);border-radius:var(--r);box-shadow:var(--sh);padding:32px 22px}
.pb[data-look=gingham]{--ink:#1F3A2E;--soft:#52685D;--line:#D5E0D9;--go:#C8402A;--go2:#AB3320;--on:#25573F;--head:"Young Serif";--r:10px;--rb:8px;
  --desk:linear-gradient(90deg,#2d6a4f52 50%,#0000 0) 0 0/52px 52px,linear-gradient(#2d6a4f52 50%,#0000 0) 0 0/52px 52px,#fff;--sh:0 1px 0 #1f3a2e26,0 2px 8px #1f3a2e2e}
.pb[data-look=gingham] :is(.seg,.tab,.big,#open){font-weight:400}
.pb[data-look=soft]{--ink:#33354F;--soft:#63657F;--line:#E3DDE9;--go:#B9502F;--go2:#9E4126;--on:#FFE0CF;--onfg:#33354F;--body:Outfit;--head:Outfit;--r:26px;--rb:99px;--card:#ffffffc9;--tab:#ffffff80;--tabon:#ffffffe6;
  --desk:radial-gradient(60% 75% at 8% 5%,#FFD3BC,#0000),radial-gradient(60% 80% at 95% 12%,#CFE0FB,#0000),radial-gradient(70% 70% at 80% 100%,#FBD9E6,#0000),radial-gradient(60% 70% at 10% 100%,#FFF0C9,#0000),#FBEFEE;--sh:0 6px 24px #6a4b7a1f;--pic:0 10px 34px #6a4b7a33}
.pb[data-look=soft] :is(#rail,.bar,.seg,.tab){backdrop-filter:blur(14px)}
.pb[data-look=soft] #pages .sf{border-radius:12px}
.pb[data-look=soft] #bs{box-shadow:none}
.pb[data-look=rooms]{--ink:#3A1D47;--soft:#6E5A78;--line:#E3D3DC;--go:#C2355D;--go2:#A32A4C;--on:#3A1D47;--body:"DM Sans";--head:"Bricolage Grotesque";--r:0px;--rb:12px;--desk:#FFCDB8;--sh:none;--pic:0 2px 0 #3a1d4726;--tab:#ffffff70;--rail:68px}
.pb[data-look=rooms] header{background:#E8D5FF;padding:10px 12px}
.pb[data-look=rooms] .seg,.pb[data-look=rooms] .tab,.pb[data-look=rooms] #open,.pb[data-look=rooms] .big{font-weight:700}
.pb[data-look=rooms] #rail{background:#B8E3D9;margin:0;align-self:stretch;max-height:none;padding-top:14px}
.pb[data-look=rooms] #rail hr{border-color:#3a1d472b}
.pb[data-look=rooms] #bs{inset:0;box-shadow:none}
.pb[data-look=rooms] .bar{box-shadow:0 0 0 2px #3A1D47}
.pb[data-look=rooms] #bbar{bottom:12px}
.pb[data-look=rooms] #grip{background:#3A1D47}
.pb[data-look=rooms] #grip::after{background:#FFCDB8;box-shadow:none}
.pb[data-look=rooms] #empty{border-radius:20px}
.pb[data-look=pin]{--ink:#1D3372;--soft:#57658F;--line:#CFDBF4;--go:#2F55B8;--go2:#24459A;--on:#F7CF52;--onfg:#1D3372;--body:"Instrument Sans";--head:"Instrument Sans";--r:18px;--rb:11px;--tabon:#FFF3C9;
  --desk:repeating-linear-gradient(90deg,#C3D3F5 0 12px,#EEF3FE 0 36px);--sh:0 2px 9px #1d337226}
.pb [hidden]{display:none!important}
@media(max-width:1000px){
.pb #open span,.pb #lessons span,.pb #full{display:none}
}
@media(max-height:700px){
.pb #rail>button{min-height:36px}
.pb #rail .c,.pb #rail .z{min-height:25px;height:25px}
.pb #rail hr{margin:1px 0}
}
@media(max-width:560px){
.pb{grid:auto minmax(0,1fr) auto/minmax(0,1fr)}
.pb #rail,.pb[data-look=rooms] #rail{align-self:auto;margin:0;border-radius:0;max-height:none}
.pb #bs,.pb .stack #bs{inset:4px 8px 8px}
.pb header{flex-wrap:wrap}
.pb #tabs{order:3;flex:1 0 100%}
.pb #tabs:empty{display:none}
.pb .seg{margin-left:auto}
.pb #rail{order:3;flex-direction:row;border:0;border-top:1px solid var(--line);padding:6px}
.pb #rail hr{width:0;height:26px;border:0;border-left:1px solid var(--line)}
.pb #cols,.pb #sizes{display:flex;flex:none}
}
.pb #lessons{background:var(--card);font-family:var(--head),system-ui,sans-serif;font-weight:600;box-shadow:var(--sh)}
.pb #empty div{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.pb #empty .alt{background:#fff;color:var(--ink);box-shadow:0 0 0 1.5px var(--line)}
.pb #empty .alt:hover{background:var(--hov)}
.pb #ls{display:grid;padding:8px 8px 66px;place-content:center}
.pb #ls.pick{padding:0;overflow:hidden}
.pb #ls.off{visibility:hidden;z-index:-1}
.pb #ls .sf{overflow:hidden;box-shadow:var(--pic);border-radius:6px;grid-area:1/1}
.pb #ls.pick .sf{border-radius:0;box-shadow:none}
.pb #ls .sf.away{position:absolute;left:-20000px;visibility:hidden}
.pb #ls iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#fff}
.pb #ls .ink{pointer-events:none}
.pb.write #ls .ink{pointer-events:auto}
.pb.hand #ls .ink{pointer-events:none}
.pb.drag iframe{pointer-events:none}
.pb .tab i{flex:none}
.pb #turn.side i{transform:rotate(90deg)}
@media(max-width:1000px){
.pb .tab{flex:0 0 auto;max-width:150px}
.pb .tab button:first-child i{display:none}
}
`;
