// Styles for the Sentenco player (src/pdfBoard.js). Everything sits under .pb so it can't touch other pages.
// brand is the look in use, in the same colors as the rest of Sentenco. The other themes (data-look) wait behind THEMES in pdfBoard.js.
// data-dock says where the writing tools sit: left or foot.
export const PDF_BOARD_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Albert+Sans:wght@500;600;700&family=Figtree:wght@500;600;700&family=Gabarito:wght@500;600&family=Hanken+Grotesk:wght@500;600;700&family=Onest:wght@500;600;700&family=Quicksand:wght@600;700&display=swap');
/* only the icons the player uses, in A to Z order; a new icon has to be added here too */
@import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=add,apps,chevron_left,chevron_right,close,delete,delete_sweep,description,draw,edit,grid_on,home,ink_eraser,ink_highlighter,note_add,palette,pan_tool,redo,remove,school,title,translate,undo&display=block');
.pb,.pb *{box-sizing:border-box;min-width:0}
.pb{color-scheme:light;position:fixed;inset:0;overflow:hidden;letter-spacing:0;text-align:left;display:grid;background:var(--bg);color:var(--ink);font:500 15px/1.4 var(--font),system-ui,sans-serif}
.pb [hidden]{display:none!important}
.pb button{font:inherit;color:inherit;background:none;border:0;border-radius:10px;min-height:40px;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;flex:none}
.pb button:hover{background:#0000000d}
.pb button:disabled{opacity:.35;cursor:default;background:none}
.pb button[aria-pressed=true],.pb button[aria-pressed=true]:hover{background:var(--tabon);color:var(--tabonink)}
.pb :focus-visible{outline:3px solid #6C9BFF;outline-offset:2px}
.pb i{font:400 22px/1 "Material Symbols Rounded";font-style:normal;width:22px;overflow:hidden;flex:none;font-feature-settings:"liga";user-select:none}

.pb header{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding:10px 12px;position:relative;z-index:3}
.pb #tabs{display:flex;align-items:center;gap:6px;flex:0 1 auto;overflow-x:auto;scrollbar-width:none;padding:3px;margin:-3px}
.pb #tabs:empty{display:none}
.pb .tab{display:flex;align-items:center;flex:0 1 auto;min-width:104px;max-width:215px;height:42px;border-radius:var(--rt);background:var(--tab);color:var(--tabink)}
.pb .tab button:first-child{height:100%;min-height:0;padding:0 4px 0 12px;border-radius:inherit;justify-content:flex-start;flex:1 1 auto;min-width:0}
.pb .tab button:first-child:hover{background:none}
.pb .tab span{overflow:hidden;text-overflow:ellipsis}
.pb .tab button:last-child{min-height:0;width:30px;height:30px;margin-right:6px;padding:0;border-radius:99px;opacity:.75}
.pb .tab button:last-child:hover{opacity:1;background:#80808038}
.pb .tab button:last-child i{font-size:17px;width:17px}
.pb .tab.on{background:var(--tabon);color:var(--tabonink);font-weight:600}
.pb #plus,.pb #plus:hover{height:42px;min-width:42px;padding:0 14px 0 10px;border-radius:var(--rt);background:var(--acc);color:var(--accink);font-weight:600}
.pb #home,.pb #look{width:42px;height:42px;padding:0;border-radius:var(--rt);background:var(--tab);color:var(--tabink)}
.pb #look[aria-expanded=true]{background:var(--tabon);color:var(--tabonink)}
.pb #views{margin-left:auto;display:flex;gap:2px;flex:none;padding:3px;background:var(--tab);border-radius:var(--rt)}
.pb #views button{min-height:36px;padding:0 10px;border-radius:calc(var(--rt) - 3px);color:var(--tabink)}
.pb #views button[aria-pressed=true]{color:var(--tabonink);font-weight:600}
.pb .lay{width:20px;height:16px;border:2px solid currentColor;border-radius:4px;display:flex;flex:none}
.pb .lay::before{content:"";background:currentColor;margin:1px;border-radius:1px;flex:1}
.pb .lay.side::before{flex:0 0 5px}
.pb .lay.down{align-items:flex-start}
.pb .lay.down::before{height:4px}
.pb .lay.board::before{background:none}

.pb #dock{display:flex;align-items:center;gap:3px;background:var(--dock);color:var(--dockink);padding:7px;border-radius:var(--rd);box-shadow:var(--sh);z-index:2;scrollbar-width:none}
.pb #dock button{width:42px;height:42px;min-height:0;padding:0;border-radius:calc(var(--rd) - 6px)}
.pb #dock button:hover{background:var(--hov)}
.pb #dock [data-t][aria-pressed=true]{background:var(--dockon);color:var(--dockonink)}
.pb #dock .c,.pb #dock .c:hover{width:32px;background:none}
.pb #dock .c::before{content:"";width:21px;height:21px;border-radius:50%;background:var(--c);box-shadow:0 0 0 1.5px #fff9}
.pb #dock .c[aria-pressed=true]::before{box-shadow:0 0 0 2.5px var(--dock),0 0 0 5px var(--c)}
.pb #dock hr{border:0;background:currentColor;opacity:.2;flex:none;margin:0}
.pb #cols{display:contents}
.pb #size{flex-direction:column;gap:4px}
.pb #size u{width:22px;height:2px;border-radius:9px;background:currentColor;opacity:.28}
.pb #size u:nth-child(2){height:4px}
.pb #size u:nth-child(3){height:7px}
.pb #size[data-n="0"] u:nth-child(1),.pb #size[data-n="1"] u:nth-child(2),.pb #size[data-n="2"] u:nth-child(3){opacity:1}
.pb[data-dock=left]{grid-template:auto minmax(0,1fr)/auto minmax(0,1fr)}
.pb[data-dock=left] #dock{flex-direction:column;grid-row:2;align-self:center;margin:0 0 12px 12px;max-height:calc(100% - 12px);overflow:auto}
.pb[data-dock=left] #dock hr{width:24px;height:1.5px;margin:4px 0}
.pb[data-dock=left] #dock .c{width:42px;height:31px}
.pb[data-dock=foot]{grid-template:auto minmax(0,1fr) auto/minmax(0,1fr)}
.pb[data-dock=foot] #dock{grid-row:3;justify-self:center;margin:0 12px 12px;max-width:calc(100% - 24px);overflow-x:auto}
.pb[data-dock=foot] #dock hr{width:1.5px;height:24px;margin:0 5px}

.pb #stage{position:relative;margin:2px 12px 12px;z-index:1}
.pb .pane{container-type:inline-size;position:absolute}
.pb #pd{overflow:hidden;border-radius:var(--rp)}
.pb .pane.off{visibility:hidden;z-index:-1}
.pb .scroll{position:absolute;inset:0;overflow:auto;overflow-anchor:none;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#1b2a4a33 #0000}
.pb #bs{background:#fff;border-radius:var(--rp);box-shadow:var(--sh)}
.pb #pages{display:grid;padding:8px 8px 66px;width:max-content;min-width:100%;min-height:100%;place-content:center}
.pb.hand .scroll{cursor:grab}
.pb.hand .scroll:active{cursor:grabbing}
.pb .sf{position:relative;background:#fff}
.pb #pages .sf{box-shadow:0 1px 7px #0000002b;border-radius:4px;overflow:hidden}
.pb .sf canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pb.draw .ink{touch-action:none;cursor:crosshair}
.pb.erase .ink{cursor:cell}
.pb.type .ink{cursor:text}
.pb.hand .ink{pointer-events:none}
.pb .sf textarea{position:absolute;border:0;margin:0;padding:0;background:#ffffffd9;outline:2px dashed #6C9BFF;outline-offset:4px;resize:none;overflow:hidden;white-space:pre;font-family:Figtree,system-ui,sans-serif;font-weight:500;line-height:1.3;z-index:2}
.pb .lines{background:linear-gradient(#0000 calc(100% - 1px),#CFDDF2 0) 0 0/100% calc(var(--w)*.04) #fff!important}
.pb .dots{background:radial-gradient(#B9C3D6 1.3px,#0000 1.6px) 0 0/calc(var(--w)*.03) calc(var(--w)*.03) #fff!important}
.pb #ls{display:grid;padding:8px 8px 66px;place-content:center}
.pb #ls.pick{padding:0;overflow:hidden}
.pb #ls.off{visibility:hidden;z-index:-1}
.pb #ls .sf{overflow:hidden;box-shadow:0 1px 7px #0000002b;border-radius:8px;grid-area:1/1}
.pb #ls.pick .sf{border-radius:0;box-shadow:none}
.pb #ls .sf.away{position:absolute;left:-20000px;visibility:hidden}
.pb #ls iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#fff}
.pb #ls .ink{pointer-events:none}
.pb.write #ls .ink{pointer-events:auto}
.pb.hand #ls .ink{pointer-events:none}
.pb.drag iframe{pointer-events:none}

.pb .bar{position:absolute;bottom:10px;left:50%;translate:-50%;display:flex;align-items:center;background:#fff;color:var(--ink);border-radius:99px;padding:3px;box-shadow:0 1px 8px #0000002e;z-index:3;max-width:calc(100% - 12px);overflow-x:auto;scrollbar-width:none;font-size:14.5px;font-weight:600}
.pb .bar button{padding:0 9px;border-radius:99px}
.pb .bar span{flex:none;white-space:nowrap;padding:0 4px;font-variant-numeric:tabular-nums}
.pb .bar input{flex:none;width:44px;height:34px;border:1.5px solid #0000002e;border-radius:9px;text-align:center;font:inherit;font-size:16px;color:inherit;background:#fff}
.pb .bar hr{border:0;width:1.5px;height:22px;margin:0 4px;background:currentColor;opacity:.16;flex:none}
.pb .bar #write[aria-pressed=true] .a,.pb .bar #write:not([aria-pressed=true]) .b{display:none}
.pb #bbar{bottom:auto;top:10px;left:auto;right:12px;translate:none}
@container(max-width:470px){
.pb .bar button span{display:none}
.pb .bar button{padding:0 6px}
.pb .bar hr{margin:0 1px}
.pb .bar input{width:38px}
}
.pb #empty{position:absolute;inset:0;margin:auto;height:max-content;max-height:100%;overflow:auto;display:grid;justify-items:center;gap:12px;text-align:center;padding:20px}
.pb #empty h1{font:700 30px/1.1 var(--font),system-ui,sans-serif;margin:0;color:var(--ink)}
.pb #empty p{margin:0;max-width:34ch}
.pb #empty div{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.pb .card,.pb .card:hover{display:grid;justify-items:center;gap:3px;width:196px;padding:20px 12px 18px;border-radius:22px;background:#fff;color:var(--ink);box-shadow:var(--sh);white-space:normal}
.pb .card i{width:58px;height:58px;display:grid;place-items:center;border-radius:18px;background:var(--pick);font-size:30px;margin-bottom:7px}
.pb .card b{font-size:17px;font-weight:700}
.pb .card small{font-size:14px;opacity:.85}
.pb #grip{position:absolute;z-index:4;touch-action:none;display:grid;place-items:center;cursor:col-resize}
.pb #grip::after{content:"";width:6px;height:44px;border-radius:9px;background:#fff;box-shadow:0 0 0 1.5px var(--ink);opacity:.55}
.pb #grip:hover::after{opacity:1}
.pb .stack #grip{cursor:row-resize}
.pb .stack #grip::after{width:44px;height:6px}

.pb .pop{position:absolute;z-index:9;background:#fff;color:var(--ink);box-shadow:0 12px 44px #0003;max-height:calc(100% - 84px);overflow:auto}
.pb #menu{width:min(318px,calc(100vw - 24px));border-radius:20px;padding:8px;display:grid;gap:2px}
.pb #menu button{justify-content:flex-start;text-align:left;padding:10px;border-radius:13px;gap:12px;white-space:normal}
.pb #menu button:hover,.pb #menu button:focus-visible{background:var(--pick)}
.pb #menu i{width:44px;height:44px;display:grid;place-items:center;border-radius:12px;background:var(--pick);font-size:24px}
.pb #menu b{display:block;font-weight:600;font-size:16px}
.pb #menu small{font-size:13.5px;opacity:.85}
.pb #themes{right:12px;width:min(384px,calc(100vw - 24px));border-radius:22px;padding:16px}
.pb #themes h2{margin:0 0 12px;font:700 20px/1.1 var(--font),system-ui,sans-serif;color:var(--ink)}
.pb #themes div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.pb #themes button{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;font-size:14px;line-height:1.2;font-weight:600;text-align:center;align-content:start;padding:4px 4px 6px;border-radius:15px;white-space:normal}
.pb #themes button[aria-checked=true]{box-shadow:0 0 0 3px var(--ink)}
.pb .mini{display:grid;grid-template:12px 1fr/1fr 1fr;gap:5px;height:66px;width:100%;border-radius:11px;padding:8px;background:var(--a)}
.pb .mini u{border-radius:4px;background:#fff}
.pb .mini u:nth-child(1){background:var(--b)}
.pb .mini u:nth-child(2){background:var(--c);width:12px}
.pb #logo{height:30px;width:auto;margin:0 4px 0 2px;flex:none;display:block}
.pb #tip{position:fixed;z-index:11;pointer-events:none;max-width:240px;padding:6px 11px;border-radius:10px;background:var(--ink);color:#fff;font-size:14px;font-weight:600;line-height:1.3;box-shadow:0 4px 14px #0003}
.pb #toast{position:fixed;left:50%;translate:-50%;bottom:80px;z-index:10;background:#22252F;color:#fff;border-radius:14px;padding:6px 8px 6px 16px;display:flex;align-items:center;gap:8px;min-height:48px;max-width:calc(100vw - 24px)}
.pb #toast button{color:#fff;text-decoration:underline;text-underline-offset:3px}
.pb #toast button:hover{background:#ffffff22}
.pb.drop #stage::after{content:"Drop your PDF here";position:absolute;inset:0;z-index:8;display:grid;place-items:center;border:3px dashed var(--ink);border-radius:20px;background:#fffffff0;font-size:26px;font-weight:600}

/* Sentenco: navy for where you are, coral for what is in your hand or what to press, white tools on warm cream */
.pb[data-look=brand]{--font:Quicksand;--navy:#1B2A4A;--soft:#51618A;--coral:#FF6B4A;--deep:#E0502F;--pale:#FDECE5;--line:#F0E2D3;--bg:#FFF6EC;--ink:var(--navy);--acc:var(--coral);--accink:var(--navy);--tab:#FFF3E8;--tabink:var(--soft);--tabon:var(--navy);--tabonink:#fff;--dock:#fff;--dockink:var(--navy);--dockon:var(--coral);--dockonink:var(--navy);--hov:#FFF1E6;--pick:var(--pale);--rt:14px;--rd:22px;--rp:18px;--sh:0 0 0 1.5px var(--line),0 6px 20px #8a5a3014;font-weight:600}
.pb[data-look=brand] button{transition:background-color .14s,color .14s,box-shadow .14s,transform .14s}
.pb[data-look=brand] header{background:#fff;margin-bottom:12px;box-shadow:0 1.5px 0 var(--line)}
.pb[data-look=brand] :is(.tab,#views button,#home):hover{color:var(--navy)}
.pb[data-look=brand] .tab:not(.on):hover{background:#FFE9DA}
.pb[data-look=brand] .tab.on,.pb[data-look=brand] .tab.on:hover{color:#fff;font-weight:700}
.pb[data-look=brand] .tab.on button:first-child i{color:#FF9A80}
.pb[data-look=brand] #views button:hover{background:#FFE4D3}
.pb[data-look=brand] #views button[aria-pressed=true]{background:var(--navy);color:#fff;font-weight:700}
.pb[data-look=brand] #plus{font-weight:700;box-shadow:0 3px 0 var(--deep);transform:translateY(-1.5px)}
.pb[data-look=brand] #plus:hover{background:#FF7D60}
.pb[data-look=brand] #plus:is(:active,[aria-expanded=true]){transform:translateY(1.5px);box-shadow:0 0 0 var(--deep)}
.pb[data-look=brand] #plus i{font-size:24px;width:24px}
.pb[data-look=brand] #dock{gap:4px;padding:8px}
.pb[data-look=brand] #dock button{position:relative}
.pb[data-look=brand] #dock button:active:not(:disabled){transform:scale(.93)}
.pb[data-look=brand] #dock [data-t][aria-pressed=true]{background:var(--coral);box-shadow:inset 0 -3px 0 var(--deep)}
.pb[data-look=brand] [aria-pressed=true]>i{font-variation-settings:"FILL" 1}
.pb[data-look=brand] #dock :is([data-t=pen],[data-t=mark],[data-t=text]) i{transform:translateY(-3px)}
.pb[data-look=brand] #dock :is([data-t=pen],[data-t=mark],[data-t=text])::after{content:"";position:absolute;left:50%;bottom:6px;width:18px;height:5px;translate:-50%;border-radius:9px;background:var(--pc);box-shadow:0 0 0 1.5px #fff}
.pb[data-look=brand] #dock .c::before{width:22px;height:22px;box-shadow:inset 0 0 0 1.5px #1b2a4a1f;transition:box-shadow .14s}
.pb[data-look=brand] #dock .c:hover::before{box-shadow:0 0 0 3px var(--line)}
.pb[data-look=brand] #dock .c[aria-pressed=true]::before{box-shadow:0 0 0 2.5px #fff,0 0 0 5px var(--navy)}
.pb[data-look=brand] .bar{padding:4px;box-shadow:var(--sh)}
.pb[data-look=brand] .bar button:hover{background:var(--hov)}
.pb[data-look=brand] .bar button:active:not(:disabled){transform:scale(.95)}
.pb[data-look=brand] .bar :is(#pprev,#pnext,#sprev,#snext){width:40px;padding:0;background:var(--pale)}
.pb[data-look=brand] .bar :is(#pnext,#snext):not(:disabled){background:var(--navy);color:#fff}
.pb[data-look=brand] .bar :is(#pprev,#pnext,#sprev,#snext):disabled{background:none}
.pb[data-look=brand] .scroll{scrollbar-color:#e3d0bd #0000}
.pb[data-look=brand] .bar :is(#ptot,#snum){padding:0 8px 0 4px}
.pb[data-look=brand] .bar #snum{padding-left:8px}
.pb[data-look=brand] .bar input{border-color:var(--line);margin:0 4px 0 6px}
.pb[data-look=brand] .bar input:hover{border-color:var(--coral)}
.pb[data-look=brand] #write,.pb[data-look=brand] #write:hover{background:var(--pale);font-weight:700}
.pb[data-look=brand] #write[aria-pressed=true]{background:var(--coral);color:var(--navy)}
.pb[data-look=brand] .card{transition:transform .14s,box-shadow .14s}
.pb[data-look=brand] .card:hover{transform:translateY(-3px);box-shadow:0 0 0 2.5px var(--coral),0 10px 26px #8a5a3024}
.pb[data-look=brand] #lessons2 i{background:var(--coral)}
.pb[data-look=brand] :is(#pages,#ls) .sf{box-shadow:0 0 0 1.5px var(--line),0 4px 14px #8a5a301a}
.pb[data-look=brand] #grip::after{background:var(--navy);box-shadow:0 0 0 3px #fff;opacity:.45}
.pb[data-look=brand] #grip:hover::after{background:var(--coral);opacity:1}
@container(max-width:340px){
.pb[data-look=brand] .bar hr{display:none}
.pb[data-look=brand] .bar button{padding:0 3px}
.pb[data-look=brand] .bar input{width:32px;margin:0 2px 0 4px}
.pb[data-look=brand] .bar :is(#ptot,#snum){padding:0 5px 0 2px}
.pb[data-look=brand] .bar :is(#pprev,#pnext,#sprev,#snext){width:36px;min-height:36px;padding:0}
}
@media(prefers-reduced-motion:reduce){.pb[data-look=brand] button{transition:none}}

.pb[data-look=pistachio]{--font:"Albert Sans";--bg:#CFE0B4;--ink:#21402B;--acc:#F08C86;--accink:#3B1412;--tab:#BCD19C;--tabink:#21402B;--tabon:#F7F9EC;--tabonink:#21402B;--dock:#2B5138;--dockink:#EAF3DA;--dockon:#F8E58C;--dockonink:#21402B;--hov:#ffffff1f;--pick:#EEF4DF;--rt:14px;--rd:24px;--rp:16px;--sh:0 0 0 1.5px #D5DEBF}
.pb[data-look=pistachio] header{align-items:flex-end;padding:12px 18px 0}
.pb[data-look=pistachio] #tabs{align-items:flex-end;gap:4px;padding:0;margin:0 0 0 8px}
.pb[data-look=pistachio] .tab{border-radius:14px 14px 0 0;height:44px}
.pb[data-look=pistachio] .tab.on{height:50px}
.pb[data-look=pistachio] :is(#plus,#views,#look,#home){margin-bottom:7px}
.pb[data-look=pistachio] #stage{margin:0 10px 12px}
.pb[data-look=pistachio] #stage::before{content:"";position:absolute;inset:0;background:#F7F9EC;border-radius:22px;z-index:-2}
.pb[data-look=pistachio] #bs{inset:12px}
.pb[data-look=pistachio] #bbar{top:20px;right:22px}
.pb[data-look=pistachio] button[aria-pressed=true]{background:#DCE8C4}
.pb[data-look=pistachio] #views button[aria-pressed=true]{background:#F7F9EC}
.pb[data-look=pistachio] #pd{border-radius:22px}

.pb[data-look=lilac]{--font:Figtree;--bg:radial-gradient(60vmax 44vmax at 96% 104%,#FBF6AE 0 38%,#0000 38.2%),radial-gradient(34vmax 30vmax at 0 0,#BDB7EF 0 60%,#0000 60.2%),#CDC9F4;--ink:#2C2560;--acc:#F5EE76;--accink:#2C2560;--tab:#E1DEFA;--tabink:#2C2560;--tabon:#fff;--tabonink:#2C2560;--dock:#fff;--dockink:#2C2560;--dockon:#F5EE76;--dockonink:#2C2560;--hov:#F0EEFD;--pick:#F0EEFD;--rt:21px;--rd:28px;--rp:26px;--sh:0 4px 18px #2c256022}
.pb[data-look=lilac] .bar button[aria-pressed=true]{background:#F5EE76}

.pb[data-look=cherry]{--font:Gabarito;--bg:#BFDDF5;--ink:#3A1020;--acc:#C81E45;--accink:#fff;--tab:#FCE4E9;--tabink:#6B1530;--tabon:#C81E45;--tabonink:#fff;--dock:#fff;--dockink:#6B1530;--dockon:#C81E45;--dockonink:#fff;--hov:#FDEEF1;--pick:#FDEEF1;--rt:13px;--rd:20px;--rp:18px;--sh:0 3px 14px #1d4d7830}
.pb[data-look=cherry] header{background:#fff;margin-bottom:16px}
.pb[data-look=cherry] header::after{content:"";position:absolute;left:0;right:0;top:100%;height:12px;background:radial-gradient(circle at 12px 0,#fff 11.5px,#0000 12px) 0 0/24px 12px repeat-x}

.pb[data-look=olive]{--font:"Hanken Grotesk";--bg:#FBE9EA;--ink:#39421C;--acc:#59672B;--accink:#fff;--tab:#fff;--tabink:#39421C;--tabon:#59672B;--tabonink:#fff;--dock:#59672B;--dockink:#FBF1EC;--dockon:#F7C6CC;--dockonink:#39421C;--hov:#ffffff24;--pick:#FBECEC;--rt:99px;--rd:30px;--rp:20px;--sh:0 3px 16px #59672b2b}
.pb[data-look=olive] header{background:repeating-linear-gradient(90deg,#F4B9C1 0 34px,#FDF4F1 34px 68px);padding-block:12px;margin-bottom:10px}
.pb[data-look=olive] :is(.tab,#views,#plus,#look,#home){box-shadow:0 2px 8px #39421c2b}

.pb[data-look=butter]{--font:Onest;--bg:conic-gradient(#FFE48A 25%,#FFECAB 0 50%,#FFE48A 0 75%,#FFECAB 0) 0 0/112px 112px;--ink:#17318F;--acc:#F2552C;--accink:#2B0C02;--tab:#FFF6D6;--tabink:#17318F;--tabon:#2447C4;--tabonink:#fff;--dock:#fff;--dockink:#17318F;--dockon:#2447C4;--dockonink:#fff;--hov:#EAF0FF;--pick:#FFF4CC;--rt:12px;--rd:18px;--rp:14px;--sh:0 0 0 2px #17318F}
.pb[data-look=butter] :is(.tab,#plus,#views,#look,#home,.bar){box-shadow:0 0 0 2px #17318F}
.pb[data-look=butter] #tabs{gap:9px}
.pb[data-look=butter] header{gap:11px}

@media(max-width:1060px){
.pb #views span,.pb #plus span{display:none}
.pb #plus,.pb #plus:hover{padding:0}
.pb .tab button:first-child i{display:none}
}
@media(max-height:730px){
.pb[data-dock=left] #dock button{height:36px}
.pb[data-dock=left] #dock .c{height:26px}
.pb[data-dock=left] #dock hr{margin:1px 0}
}
@media(max-width:560px){
.pb #logo{display:none}
.pb header{flex-wrap:wrap;padding-inline:8px}
.pb #tabs{max-width:calc(100% - 46px)}
.pb #views{margin-left:0}
.pb #stage{margin:2px 8px 8px}
.pb[data-dock=left]{grid-template:auto minmax(0,1fr) auto/minmax(0,1fr)}
.pb[data-dock=left] #dock{flex-direction:row;grid-row:3;justify-self:center;margin:0 8px 8px;max-width:calc(100% - 16px);overflow-x:auto}
.pb[data-dock=left] #dock hr{width:1.5px;height:24px;margin:0 5px}
.pb[data-dock=left] #dock .c{width:32px;height:42px}
.pb[data-dock=left] #dock button:not(.c){height:42px}
}
`;
