// Styles for the Sentenco player (src/pdfBoard.js). Everything sits under .pb so it can't touch other pages.
// The look: flat Sentenco colors, navy outlines, a thick edge under what you can press, and two windows with title bars.
export const PDF_BOARD_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700&family=Figtree:wght@500&display=swap');
/* only the icons the player uses, in A to Z order; a new icon has to be added here too */
@import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,500,0..1,0&icon_names=add,apps,chevron_left,chevron_right,close,delete,delete_sweep,description,draw,edit,grid_on,home,ink_eraser,ink_highlighter,note_add,pan_tool,redo,remove,school,title,translate,undo&display=block');
.pb,.pb *{box-sizing:border-box;min-width:0}
.pb{--navy:#1B2A4A;--coral:#FF6B4A;--gold:#FFD066;--blue:#B9CBEE;--pink:#FFC9BA;--bg:#FFE4DA;--cream:#FFF6EC;--line:0 0 0 2.5px var(--navy);--edge:0 0 0 2.5px var(--navy),0 6px 0 var(--navy);--duo:#FFB7A3;
color-scheme:light;position:fixed;inset:0;overflow:hidden;letter-spacing:0;text-align:left;display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr);background:var(--bg);color:var(--navy);font:600 16.5px/1.35 "Baloo 2",system-ui,sans-serif}
.pb [hidden]{display:none!important}
.pb button{font:inherit;color:inherit;background:none;border:0;border-radius:12px;min-height:40px;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;flex:none;isolation:isolate;transition:transform .12s,box-shadow .12s,background-color .12s}
.pb button:disabled{opacity:.38;cursor:default}
.pb :focus-visible{outline:3px solid #2E6BFF;outline-offset:3px}
.pb i{position:relative;isolation:isolate;font:500 22px/1 "Material Symbols Rounded";font-style:normal;width:22px;overflow:hidden;flex:none;font-feature-settings:"liga";user-select:none}
.pb i[data-i]::before{content:attr(data-i);position:absolute;inset:0;z-index:-1;color:var(--duo);font-variation-settings:"FILL" 1}

/* top: tabs, Add, what to show */
.pb header{display:flex;align-items:center;gap:12px;padding:13px 20px 15px;position:relative;z-index:3}
.pb #logo{height:32px;width:auto;flex:none;display:block}
.pb #home{width:44px;height:44px;padding:0;background:#fff;box-shadow:var(--line);border-radius:14px}
.pb #home:hover{background:var(--cream)}
.pb #tabs{display:flex;align-items:center;gap:11px;flex:0 1 auto;overflow-x:auto;scrollbar-width:none;padding:8px 6px 12px;margin:-8px -6px -12px}
.pb #tabs:empty{display:none}
.pb .tab{display:flex;align-items:center;flex:0 1 auto;min-width:108px;max-width:220px;height:43px;border-radius:14px;background:#fff;box-shadow:var(--line);transition:transform .12s}
.pb .tab:not(.on):hover{background:var(--cream)}
.pb .tab.on{background:var(--gold);font-weight:700;box-shadow:var(--edge);transform:translateY(-3px);--duo:#fff}
.pb .tab button:first-child{height:100%;min-height:0;padding:0 4px 0 12px;border-radius:inherit;justify-content:flex-start;flex:1 1 auto;min-width:0}
.pb .tab span{overflow:hidden;text-overflow:ellipsis}
.pb .tab button:last-child{min-height:0;width:30px;height:30px;margin-right:6px;padding:0;border-radius:99px;--duo:#0000}
.pb .tab button:last-child:hover{background:#1b2a4a21}
.pb .tab button:last-child i{font-size:18px;width:18px}
.pb #plus{height:43px;min-width:46px;padding:0 18px 0 11px;border-radius:14px;background:var(--coral);font-weight:700;box-shadow:var(--edge);transform:translateY(-3px);--duo:#0000}
.pb #plus:hover{background:#FF8266}
.pb #plus:is(:active,[aria-expanded=true]){transform:translateY(2px);box-shadow:0 0 0 2.5px var(--navy),0 1px 0 var(--navy)}
.pb #plus i{font-size:26px;width:26px}
.pb #views{margin-left:auto;display:flex;gap:3px;flex:none;padding:4px;background:#fff;border-radius:16px;box-shadow:var(--line)}
.pb #views button{min-height:36px;padding:0 11px}
.pb #views button:hover{background:var(--bg)}
.pb #views button[aria-pressed=true]{background:var(--navy);color:#fff;font-weight:700}
.pb .lay{width:24px;height:19px;border:2.5px solid currentColor;border-radius:6px;display:flex;flex:none}
.pb .lay::before{content:"";background:var(--coral);margin:1.5px;border-radius:1.5px;flex:1}
.pb .lay.side::before{flex:0 0 7px}
.pb .lay.down{align-items:flex-start}
.pb .lay.down::before{height:5px}
.pb .lay.board::before{background:none}

/* bottom: the writing tools */
.pb #dock{grid-row:3;justify-self:center;display:flex;align-items:center;gap:8px;margin:0 20px 19px;padding:9px 14px;background:#fff;border-radius:24px;box-shadow:var(--edge);z-index:5;max-width:calc(100% - 40px)}
.pb #dock button{position:relative;width:44px;height:46px;min-height:0;padding:0;border-radius:15px}
.pb #dock i{font-size:26px;width:26px}
.pb #dock [data-t]{width:48px;height:48px;--duo:#fff}
.pb #dock [data-t=hand]{background:#E4E9F5}
.pb #dock [data-t=pen]{background:#FF8A6F}
.pb #dock [data-t=mark]{background:var(--gold)}
.pb #dock [data-t=text]{background:var(--blue)}
.pb #dock [data-t=erase]{background:var(--pink)}
.pb #dock [data-t]:hover{transform:translateY(-3px)}
.pb #dock [data-t][aria-pressed=true]{transform:translateY(-13px);box-shadow:var(--edge)}
.pb #dock :is([data-t=pen],[data-t=mark],[data-t=text]) i{transform:translateY(-4px)}
.pb #dock :is([data-t=pen],[data-t=mark],[data-t=text])::after{content:"";position:absolute;left:50%;bottom:6px;width:22px;height:6px;translate:-50%;border-radius:9px;background:var(--pc);box-shadow:0 0 0 2px #fff}
.pb #cols{display:contents}
.pb #dock .c{width:34px}
.pb #dock .c::before{content:"";width:26px;height:26px;border-radius:50%;background:var(--c);transition:transform .12s}
.pb #dock .c:hover::before{transform:scale(1.14)}
.pb #dock .c[aria-pressed=true]::before{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--navy)}
.pb #dock hr{width:2.5px;height:28px;border:0;border-radius:9px;background:#1b2a4a24;flex:none;margin:0 2px}
.pb #dock :is(#size,#undo,#redo):hover:not(:disabled){background:var(--bg)}
.pb #dock :is(#undo,#redo){--duo:#0000;width:40px}
.pb #size{flex-direction:column;gap:4px}
.pb #size u{width:24px;height:2.5px;border-radius:9px;background:currentColor;opacity:.28}
.pb #size u:nth-child(2){height:4.5px}
.pb #size u:nth-child(3){height:7.5px}
.pb #size[data-n="0"] u:nth-child(1),.pb #size[data-n="1"] u:nth-child(2),.pb #size[data-n="2"] u:nth-child(3){opacity:1}

/* the two windows. The title bar is 52px high: BAR in pdfBoard.js */
.pb #stage{position:relative;margin:3px 20px 25px;z-index:1}
.pb .pane{container-type:size;position:absolute;border-radius:20px;background:var(--cream);box-shadow:0 0 0 2.5px var(--navy),0 8px 0 var(--navy)}
.pb #bd{background:var(--navy)}
.pb .pane.off{visibility:hidden;z-index:-1}
.pb .top{position:absolute;inset:0 0 auto;height:52px;display:flex;align-items:center;gap:8px;padding:0 8px 0 18px;border-radius:20px 20px 0 0;background:var(--coral);box-shadow:0 2.5px 0 var(--navy);z-index:3;--duo:#FFD9CE}
.pb .top>b{font-size:19px;font-weight:700;margin-right:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pb #bd .top{background:var(--navy);color:#fff;--duo:var(--coral)}
.pb .scroll{position:absolute;inset:52px 0 0;overflow:auto;overflow-anchor:none;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#1b2a4a40 #0000;border-radius:0 0 20px 20px}
.pb #bs{background:#fff}
.pb #pages{display:grid;padding:14px;width:max-content;min-width:100%;min-height:100%;place-content:center}
.pb.hand .scroll{cursor:grab}
.pb.hand .scroll:active{cursor:grabbing}
.pb .sf{position:relative;background:#fff}
.pb #pages .sf{box-shadow:0 0 0 2.5px var(--navy);border-radius:6px;overflow:hidden}
.pb .sf canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pb.draw .ink{touch-action:none;cursor:crosshair}
.pb.erase .ink{cursor:cell}
.pb.type .ink{cursor:text}
.pb.hand .ink{pointer-events:none}
.pb .sf textarea{position:absolute;border:0;margin:0;padding:0;background:#ffffffd9;outline:2px dashed #6C9BFF;outline-offset:4px;resize:none;overflow:hidden;white-space:pre;font-family:Figtree,system-ui,sans-serif;font-weight:500;line-height:1.3;z-index:2}
.pb .lines{background:linear-gradient(#0000 calc(100% - 1px),#CFDDF2 0) 0 0/100% calc(var(--w)*.04) #fff!important}
.pb .dots{background:radial-gradient(#B9C3D6 1.3px,#0000 1.6px) 0 0/calc(var(--w)*.03) calc(var(--w)*.03) #fff!important}
.pb #ls{display:grid;padding:14px;place-content:center}
.pb #ls.pick{padding:0;overflow:hidden}
.pb #ls.off{visibility:hidden;z-index:-1}
.pb #ls .sf{overflow:hidden;box-shadow:0 0 0 2.5px var(--navy);border-radius:14px;grid-area:1/1}
.pb #ls.pick .sf{border-radius:0;box-shadow:none}
.pb #ls .sf.away{position:absolute;left:-20000px;visibility:hidden}
.pb #ls iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#fff}
.pb #ls .ink{pointer-events:none}
.pb.write #ls .ink{pointer-events:auto}
.pb.hand #ls .ink{pointer-events:none}
.pb.drag iframe{pointer-events:none}

/* the buttons inside a title bar */
.pb .bar{display:flex;align-items:center;gap:2px;flex:0 0 auto;max-width:100%;font-size:15.5px}
.pb .bar button{min-height:38px;min-width:36px;padding:0 8px}
.pb .bar button:hover:not(:disabled){background:#ffffff59}
.pb #bbar button:hover:not(:disabled){background:#3A4E80}
.pb .bar span{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}
.pb .bar>span{padding:0 6px}
.pb .bar hr{border:0;width:2px;height:22px;margin:0 4px;border-radius:9px;background:currentColor;opacity:.25;flex:none}
.pb .bar input{flex:none;width:42px;height:34px;margin-left:4px;border:0;border-radius:10px;text-align:center;font:inherit;font-size:16px;color:var(--navy);background:#fff;box-shadow:0 0 0 2px var(--navy)}
.pb .bar :is(#pnext,#pprev,#snext,#sprev){width:36px;padding:0;--duo:#0000}
.pb .bar #pnext:not(:disabled){background:var(--navy);color:#fff}
.pb .bar #pnext:hover:not(:disabled){background:#2E4270}
.pb #bbar #snext:not(:disabled){background:var(--coral);color:var(--navy)}
.pb .bar :is(#lin,#lout,#zin,#zout){--duo:#0000}
.pb #write,.pb .bar #write:hover{background:#fff;box-shadow:0 0 0 2px var(--navy);font-weight:700;margin:0 4px;--duo:#FFB7A3}
.pb #write[aria-pressed=true],.pb .bar #write[aria-pressed=true]:hover{background:var(--gold);--duo:#fff}
.pb .bar #write[aria-pressed=true] .a,.pb .bar #write:not([aria-pressed=true]) .b{display:none}
@container(max-width:590px){
.pb .bar button span{display:none}
}
@container(max-width:440px){
.pb .top{padding:0 6px;justify-content:center}
.pb .top>b{padding-left:9px}
.pb #pd .top:has(.bar:not([hidden]))>b{display:none}
.pb .bar button{padding:0 6px}
.pb .bar hr{margin:0 1px}
}
@container(max-width:375px){
.pb #bd .top>b{display:none}
}
@container(max-width:340px){
.pb .bar{gap:0}
.pb .bar hr{display:none}
.pb .bar button{min-width:30px;padding:0 4px}
.pb .bar>span{padding:0 4px}
.pb .bar input{width:34px;margin-left:3px}
.pb .bar :is(#pnext,#pprev,#snext,#sprev){width:32px;min-height:34px;padding:0}
}

.pb #empty{position:absolute;inset:52px 0 0;margin:auto;height:max-content;max-height:calc(100% - 52px);overflow:auto;display:grid;justify-items:center;gap:15px;text-align:center;padding:16px 20px 22px}
.pb #empty h1{font:700 32px/1.1 "Baloo 2",system-ui,sans-serif;margin:0;color:var(--navy)}
.pb #empty p{margin:6px 0 0;font-size:15px}
.pb #empty div{display:flex;flex-wrap:wrap;gap:18px;justify-content:center}
.pb .card{display:grid;justify-items:center;gap:1px;width:190px;padding:18px 12px 15px;border-radius:20px;background:#fff;box-shadow:var(--edge);white-space:normal;--duo:#fff}
.pb .card:hover{transform:translateY(-3px);box-shadow:0 0 0 2.5px var(--navy),0 9px 0 var(--navy)}
.pb .card:active{transform:translateY(4px);box-shadow:0 0 0 2.5px var(--navy),0 2px 0 var(--navy)}
.pb .card i{width:60px;height:60px;display:grid;place-items:center;border-radius:18px;background:var(--coral);font-size:33px;margin-bottom:8px}
.pb .card i::before{display:grid;place-items:center}
.pb #open2 i{background:var(--gold)}
.pb .card b{font-size:18px;font-weight:700}
.pb .card small{font-size:14.5px}
.pb #grip{position:absolute;z-index:4;touch-action:none;display:grid;place-items:center;cursor:col-resize}
.pb #grip::after{content:"";width:10px;height:50px;border-radius:9px;background:#fff;box-shadow:var(--line)}
.pb #grip:hover::after,.pb.drag #grip::after{background:var(--coral)}
.pb .stack #grip{cursor:row-resize;margin-top:4px}
.pb .stack #grip::after{width:50px;height:8px}

.pb .pop{position:absolute;z-index:9;background:#fff;box-shadow:var(--edge);max-height:calc(100% - 84px);overflow:auto}
.pb #menu{width:min(312px,calc(100vw - 24px));border-radius:20px;padding:8px;display:grid;gap:3px;--duo:#fff}
.pb #menu button{justify-content:flex-start;text-align:left;padding:9px;border-radius:14px;gap:13px;white-space:normal}
.pb #menu button:is(:hover,:focus-visible){background:var(--bg)}
.pb #menu i{width:46px;height:46px;display:grid;place-items:center;border-radius:14px;background:var(--coral);font-size:26px}
.pb #menu i::before{display:grid;place-items:center}
.pb #addPdf i{background:var(--gold)}
.pb #addTr i{background:var(--blue)}
.pb #menu b{display:block;font-weight:700;font-size:17px;line-height:1.2}
.pb #menu small{font-size:14.5px}
.pb #tip{position:fixed;z-index:11;pointer-events:none;max-width:240px;padding:5px 12px;border-radius:11px;background:var(--navy);color:#fff;font-size:15px;line-height:1.3}
.pb #toast{position:fixed;left:50%;translate:-50%;bottom:116px;z-index:10;background:var(--navy);color:#fff;border-radius:16px;padding:6px 8px 6px 18px;display:flex;align-items:center;gap:8px;min-height:50px;max-width:calc(100vw - 24px)}
.pb #toast button{color:var(--gold);font-weight:700;text-decoration:underline;text-underline-offset:3px}
.pb #toast button:hover{background:#ffffff22}
.pb.drop #stage::after{content:"Drop your PDF here";position:absolute;inset:0;z-index:8;display:grid;place-items:center;border:3px dashed var(--navy);border-radius:20px;background:#fffffff0;font-size:28px;font-weight:700}

@container(max-width:400px) or (max-height:340px){
.pb #empty{gap:12px;padding:10px 12px 16px}
.pb #empty h1{font-size:25px}
.pb #empty div{gap:14px}
.pb .card{width:142px;padding:12px 6px 9px}
.pb .card i{width:46px;height:46px;border-radius:14px;font-size:27px;margin-bottom:4px}
.pb .card b{font-size:16px}
.pb .card small,.pb #empty p{display:none}
}
@media(max-width:1060px){
.pb #views span,.pb #plus span{display:none}
.pb #plus{padding:0}
.pb .tab button:first-child i{display:none}
}
@media(max-height:730px){
.pb header{padding:10px 20px 12px}
.pb #dock{padding:5px 14px;margin-bottom:15px}
.pb #dock [data-t][aria-pressed=true]{transform:translateY(-9px)}
}
@media(max-width:720px){
.pb #dock{gap:6px;padding-inline:11px}
}
@media(max-width:690px){
.pb #dock{overflow-x:auto;scrollbar-width:none;padding-block:15px 9px}
.pb #dock [data-t][aria-pressed=true]{transform:translateY(-5px)}
}
@media(max-width:560px){
.pb #logo{display:none}
.pb header{flex-wrap:wrap;gap:12px 10px;padding:12px 14px 13px}
.pb #tabs{max-width:calc(100% - 50px)}
.pb #views{margin-left:0}
.pb #stage{margin:3px 14px 23px}
.pb #dock{margin:0 14px 16px;max-width:calc(100% - 28px)}
}
@media(prefers-reduced-motion:reduce){.pb *{transition:none!important}}
`;
