// Styles for the Sentenco player (src/pdfBoard.js). Everything sits under .pb so it can't touch other pages.
// The look: a small, calm browser. Tabs joined to one bar, nothing around the page, five themes.
export const PDF_BOARD_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@700&family=Figtree:wght@500&family=Quicksand:wght@600;700&family=Rubik:wght@500;700&display=swap');
/* only the icons the player uses, in A to Z order; a new icon has to be added here too */
@import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=add,add_circle,apps,arrow_forward,arrow_right_alt,arrow_selector_tool,assignment,calendar_month,check,chevron_left,chevron_right,circle,close,cloud_done,co_present,content_copy,crop_square,delete,delete_forever,delete_sweep,description,draw,edit,favorite,flare,flip_to_front,folder_open,format_bold,forum,grid_on,highlight,home,horizontal_rule,ink_eraser,ink_highlighter,layers_clear,line_weight,note_add,question_mark,redo,remove,reviews,schedule,school,star,sync_alt,title,translate,undo&display=block');
/* themes: the strip behind the tabs, the page, the bar's field, the tool in your hand */
:is(.pb,.th)[data-look=coral]{--strip:linear-gradient(100deg,#FF8466,#FFB391);--on:#1B2A4A;--page:#FFF9F5;--field:#FCEBE2;--acc:linear-gradient(130deg,#FF6B4A,#FF9A62);--accink:#1B2A4A;--icon:#D4451F;--pan:#FF9576;--panink:#1B2A4A;--l1:#FFE3D8;--l2:#FFCDBA;--l3:#FFB197;--l4:#FF9576;--i4:#1B2A4A}
:is(.pb,.th)[data-look=navy]{--strip:linear-gradient(100deg,#1B2A4A,#344C86);--on:#fff;--page:#F7F9FD;--field:#E8EDF7;--acc:linear-gradient(130deg,#FF6B4A,#FF9A62);--accink:#1B2A4A;--icon:#2F4A8A;--pan:#24386A;--panink:#fff;--l1:#DDE5F5;--l2:#BCC8E5;--l3:#97A9D2;--l4:#24386A;--i4:#fff}
:is(.pb,.th)[data-look=sky]{--strip:linear-gradient(100deg,#BBD3FB,#DCD2FA);--on:#1F2F5C;--page:#F9FBFF;--field:#E9F0FD;--acc:linear-gradient(130deg,#3E62D8,#6D66DC);--accink:#fff;--icon:#3E5FCB;--pan:#BBD3FB;--panink:#1F2F5C;--l1:#E3EDFE;--l2:#CADDFD;--l3:#AAC8F9;--l4:#8DB2F5;--i4:#1B2A4A}
:is(.pb,.th)[data-look=sage]{--strip:linear-gradient(100deg,#B7DCC4,#E0EBBD);--on:#1F4433;--page:#FAFDF8;--field:#E7F2E7;--acc:linear-gradient(130deg,#23704F,#47875A);--accink:#fff;--icon:#23704F;--pan:#B5DBC2;--panink:#1F4433;--l1:#DFF0E2;--l2:#C6E4CF;--l3:#A6D3B5;--l4:#84C19C;--i4:#1B2A4A}
:is(.pb,.th)[data-look=rose]{--strip:linear-gradient(100deg,#FBC1D3,#FFDCC4);--on:#5B1F3A;--page:#FFFAFB;--field:#FDEAF0;--acc:linear-gradient(130deg,#C2376C,#D65A68);--accink:#fff;--icon:#B93164;--pan:#FABACE;--panink:#5B1F3A;--l1:#FDE3EB;--l2:#FBCBDA;--l3:#F6AEC5;--l4:#F08FAF;--i4:#1B2A4A}
.pb,.pb *{box-sizing:border-box;min-width:0}
.pb{--navy:#1B2A4A;--soft:#46557C;--sh:0 1px 2px #1b2a4a14,0 8px 24px #1b2a4a17;color-scheme:light;position:fixed;inset:0;overflow:hidden;letter-spacing:0;text-align:left;display:grid;grid-template:auto auto minmax(0,1fr) auto/minmax(0,1fr);background:var(--page,#fff);color:var(--navy);font:600 15px/1.4 Quicksand,system-ui,sans-serif}
.pb [hidden]{display:none!important}
.pb button{font:inherit;color:inherit;background:none;border:0;border-radius:99px;padding:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;flex:none;transition:background-color .15s,transform .15s}
.pb button:disabled{opacity:.35;cursor:default}
.pb :focus-visible{outline:2.5px solid #4C7DF0;outline-offset:1px}
.pb i{font:400 22px/1 "Material Symbols Rounded";font-style:normal;width:22px;overflow:hidden;flex:none;font-feature-settings:"liga";user-select:none}

/* tabs */
.pb header{display:flex;align-items:flex-end;gap:6px;padding:9px 14px 0 18px;background:var(--strip);color:var(--on)}
.pb #logo{height:26px;width:auto;flex:none;align-self:center;margin:0 4px 7px 0;display:block}
.pb:is([data-look=coral],[data-look=navy]) #logo{background:#fff;border-radius:9px;padding:4px 6px;height:31px;margin-bottom:6px}
.pb :is(#home,#plus){width:34px;height:34px;margin-bottom:4px}
.pb :is(#home,#plus):hover{background:#ffffff47}
.pb #tabs{display:flex;align-items:flex-end;flex:0 1 auto;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:0 12px}
.pb .tab{position:relative;display:flex;align-items:center;flex:0 1 206px;width:206px;min-width:112px;height:41px;border-radius:13px 13px 0 0}
.pb .moving .tab{transition:transform .16s}
.pb .moving .tab::before{opacity:0!important}
.pb .moving .tab.on::before{opacity:1!important}
.pb .moving .tab button{cursor:grabbing}
.pb #tabs .tab.drag{transition:none;z-index:3}
.pb .tab.drag:not(.on){background:var(--page);color:var(--navy);box-shadow:0 2px 10px #1b2a4a2e}
.pb .tab.pin{flex:none;width:auto}
.pb .tab>button:first-child{flex:1;justify-content:flex-start;height:100%;padding:0 6px 0 14px;border-radius:13px;outline-offset:-4px}
.pb .tab.pin>button:first-child{padding-right:17px}
.pb .tab span{overflow:hidden;text-overflow:ellipsis}
.pb .tab i{font-size:20px;width:20px}
.pb .tab:not(.on):hover{background:#ffffff38}
.pb .tab:not(.on)+.tab:not(.on)::before{content:"";position:absolute;left:0;top:12px;height:17px;width:1.5px;border-radius:9px;background:currentColor;opacity:.3}
.pb .tab.on{background:var(--page);color:var(--navy);font-weight:700;z-index:1}
.pb .tab.on>button:first-child i{color:var(--icon);font-variation-settings:"FILL" 1}
.pb .tab.on::before,.pb .tab.on::after{content:"";position:absolute;bottom:0;width:12px;height:12px;pointer-events:none}
.pb .tab.on::before{left:-12px;background:radial-gradient(circle at 0 0,#0000 11.5px,var(--page) 12px)}
.pb .tab.on::after{right:-12px;background:radial-gradient(circle at 100% 0,#0000 11.5px,var(--page) 12px)}
.pb .x{width:26px;height:26px;margin-right:8px}
.pb .x i{font-size:17px;width:17px}
.pb .x:hover{background:#80808040}

/* the bar of the open tab */
.pb .bar{display:flex;align-items:center;gap:4px;padding:9px 18px 5px;color:var(--soft)}
.pb .bar button{height:38px;min-width:38px;padding:0 8px}
.pb .bar button:hover:not(:disabled){background:var(--field);color:var(--navy)}
.pb .bar :is(#lfit,#zfit){min-width:54px;font-variant-numeric:tabular-nums}
.pb .field{flex:1 1 0;display:flex;align-items:center;gap:8px;height:38px;border-radius:99px;background:var(--field);padding:0 15px 0 12px;margin:0 6px}
.pb .field i{color:var(--icon);font-size:20px;width:20px}
.pb .field b{color:var(--navy);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-right:auto}
.pb .field input{flex:none;width:42px;height:28px;border:0;border-radius:9px;text-align:center;font:inherit;font-size:16px;color:var(--navy);background:#fff}
.pb .field span{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}
.pb label.field{cursor:text}

/* the page */
.pb #stage{grid-row:3;position:relative}
.pb .pane{position:absolute;inset:0}
.pb #bd{inset:5px 18px 14px;border-radius:16px;box-shadow:var(--sh)}
.pb .pane.off{visibility:hidden;z-index:-1}
.pb .scroll{position:absolute;inset:0;overflow:auto;overflow-anchor:none;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#1b2a4a33 #0000}
.pb #bs{background:#fff;border-radius:16px}
.pb #pages{display:grid;padding:6px 14px 20px;width:max-content;min-width:100%;min-height:100%;place-content:center}
.pb .sf{position:relative;background:#fff}
.pb #pages .sf{box-shadow:var(--sh);border-radius:6px;overflow:hidden}
.pb .sf canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.pb.draw .ink{touch-action:none;cursor:crosshair}
.pb.erase .ink{cursor:cell}
.pb.type .ink{cursor:text}
.pb.hand .ink{pointer-events:none}
.pb .sf textarea{position:absolute;border:0;margin:0;padding:0;background:#ffffffd9;outline:2px dashed #6C9BFF;outline-offset:4px;resize:none;overflow:hidden;white-space:pre;font-family:Figtree,system-ui,sans-serif;font-weight:500;line-height:1.3;z-index:2}
.pb .lines{background:linear-gradient(#0000 calc(100% - 1px),#CFDDF2 0) 0 0/100% calc(var(--w)*.04) #fff!important}
.pb .dots{background:radial-gradient(#B9C3D6 1.3px,#0000 1.6px) 0 0/calc(var(--w)*.03) calc(var(--w)*.03) #fff!important}
.pb #ls{display:grid;padding:6px 14px 20px;place-content:center}
.pb #ls.pick{padding:0;overflow:hidden}
.pb #ls.bare{padding:0}
.pb #ls .sf.bare,.pb #ls .bare iframe{background:none;box-shadow:none;border-radius:0}
.pb #ls.off{visibility:hidden;z-index:-1}
.pb #ls .sf{overflow:hidden;box-shadow:var(--sh);border-radius:16px;grid-area:1/1}
.pb #ls.pick .sf{border-radius:0;box-shadow:none}
.pb #ls .sf.away{position:absolute;left:-20000px;visibility:hidden}
.pb #ls iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#fff}
.pb #ls .ink{pointer-events:none}
.pb.write #ls .ink{pointer-events:auto}

/* the start page */
.pb #empty{position:absolute;inset:0;margin:auto;height:max-content;max-height:100%;overflow:auto;display:grid;justify-items:center;text-align:center;padding:18px 16px}
.pb #themes{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-bottom:38px}
.pb .th{flex-direction:column;gap:5px;padding:8px 9px 5px;border-radius:15px;font-size:14px;color:var(--soft)}
.pb .th:hover{background:var(--field)}
.pb .th u{position:relative;width:62px;height:42px;border-radius:10px;background:var(--strip);box-shadow:0 0 0 1px #1b2a4a1f;overflow:hidden}
.pb .th u::before{content:"";position:absolute;inset:15px 0 0;background:var(--page)}
.pb .th u::after{content:"";position:absolute;left:9px;top:6px;width:24px;height:10px;border-radius:5px 5px 0 0;background:var(--page)}
.pb .th[aria-pressed=true]{color:var(--navy);font-weight:700}
.pb .th[aria-pressed=true] u{box-shadow:0 0 0 2.5px #fff,0 0 0 5px var(--icon)}
.pb #empty h1{font:700 36px/1.1 "Baloo 2",system-ui,sans-serif;margin:0 0 24px;color:var(--navy)}
.pb #cards{display:flex;flex-wrap:wrap;gap:16px;justify-content:center}
.pb .card{display:grid;justify-items:center;gap:2px;width:176px;padding:22px 8px 19px;border-radius:22px;background:#fff;box-shadow:var(--sh);white-space:normal}
.pb .card:hover{transform:translateY(-3px)}
.pb .card i{font-size:34px;width:34px;margin-bottom:8px;color:var(--icon)}
.pb .card b{font-size:16px;font-weight:700}
.pb .card small{font-size:13.5px;color:var(--soft)}

.pb #cards.four{gap:14px}
.pb .four .card{width:158px}

/* trial class: the folders of lessons, with pictures peeking out */
.pb :is(#folder,#recent){position:absolute;inset:0;overflow:auto;display:grid;grid-template-rows:auto 1fr auto;gap:18px;width:100%;max-width:1120px;margin:0 auto;padding:20px 24px 18px;scrollbar-width:thin}
.pb .ftop{display:flex;flex-wrap:wrap;gap:12px 22px;align-items:center;justify-content:space-between}
.pb :is(#folder,#recent) :is(h1,h2){font-family:"Baloo 2",system-ui,sans-serif;font-weight:700;margin:0;color:var(--navy)}
.pb :is(#folder,#recent) h1{font-size:34px;line-height:1.1}
.pb #tsave{display:flex;align-items:center;gap:7px;margin:0;font-size:14px;color:var(--soft)}
.pb #tsave i{font-size:19px;width:19px;color:var(--icon)}
.pb :is(#tadd,#rnew){height:42px;padding:0 19px 0 13px;gap:7px;font-weight:700;background:var(--field);color:var(--navy)}
.pb :is(#tadd,#rnew) i{color:var(--icon)}
.pb :is(#tadd,#rnew):hover{box-shadow:inset 0 0 0 2px var(--icon)}
.pb #trials{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:20px;align-content:center;padding:0 4px}
.pb .lvl{position:relative;container-type:inline-size;display:grid;grid-template-rows:1fr;padding-top:118px;--c:var(--l1);--k:var(--navy);--a:-10deg;--b:5deg;--d:11deg;--y1:30px;--y2:0px;--y3:22px}
.pb .lvl:nth-child(2){--c:var(--l2);--a:-5deg;--b:-7deg;--d:13deg;--y1:20px;--y2:2px;--y3:31px}
.pb .lvl:nth-child(3){--c:var(--l3);--a:-13deg;--b:8deg;--d:4deg;--y1:24px;--y2:0px;--y3:33px}
.pb .lvl:nth-child(4){--c:var(--l4);--k:var(--i4);--a:-7deg;--b:-3deg;--d:12deg;--y1:32px;--y2:1px;--y3:19px}
.pb .lvl:nth-child(n+5){--a:-9deg}
.pb .pics{position:absolute;inset:0 0 auto;height:150px;display:flex;justify-content:center}
.pb .pics img{flex:none;width:min(40cqi,124px);height:min(46cqi,134px);margin:var(--y1) -6cqi 0;border:5px solid #fff;border-radius:13px;background:#fff;object-fit:cover;box-shadow:0 1px 3px #1b2a4a33,0 5px 14px #1b2a4a24;rotate:var(--a);transition:translate .2s;z-index:1}
.pb .pics img:nth-child(2){margin-top:var(--y2);rotate:var(--b);z-index:0}
.pb .pics img:nth-child(3){margin-top:var(--y3);rotate:var(--d);z-index:2}
.pb .lvl:hover .pics img{translate:0 -6px}
.pb .lvl:hover .pics img:nth-child(2){translate:0 -11px}
.pb .front{position:relative;z-index:3;background:var(--c);color:var(--k);border-radius:8px 22px 22px 22px;padding:14px 9px 9px;display:flex;flex-direction:column;gap:7px;box-shadow:0 -2px 10px #1b2a4a17}
.pb .front::before{content:"";position:absolute;left:0;top:-23px;width:min(226px,100% - 14px);height:32px;background:var(--c);border-radius:14px 0 0;clip-path:polygon(0 0,calc(100% - 24px) 0,100% 76%,100% 100%,0 100%)}
.pb #folder h2{position:relative;color:inherit;font-size:clamp(17px,8.4cqi,24px);line-height:1.1;padding:0 7px 4px;margin-top:-23px;white-space:nowrap}
.pb .none{margin:4px 7px 8px;font-size:14px}
.pb .slot{position:relative}
.pb .go{width:100%;min-height:50px;height:auto;padding:7px 38px 7px 14px;border-radius:14px;background:#fff;color:var(--navy);display:grid;justify-content:stretch;justify-items:start;align-content:center;gap:1px;text-align:start;white-space:normal;line-height:1.2}
.pb .go b{font-size:16px;font-weight:700;overflow-wrap:anywhere}
.pb .go small{font-size:13px;color:var(--soft)}
.pb .go::after{content:"arrow_forward";font:400 19px/1 "Material Symbols Rounded";font-feature-settings:"liga";position:absolute;right:12px;top:calc(50% - 9.5px);width:19px;overflow:hidden;color:var(--icon);transition:translate .15s}
.pb .go:hover::after{translate:3px 0}
.pb .slot .x{position:absolute;right:-5px;top:-7px;margin:0;background:#fff;color:var(--soft);box-shadow:0 1px 4px #1b2a4a40;opacity:0}
.pb .slot .x:hover{background:var(--field);color:var(--navy)}
.pb .slot:hover .x,.pb .slot .x:focus-visible{opacity:1}
@media(hover:none){.pb .slot .x{opacity:1}}
@container(max-width:205px){.pb .go{padding:7px 10px 7px 12px}.pb .go b{font-size:15px}.pb .go::after{content:none}}

/* recent PDFs and lessons */
.pb #recent{grid-template-rows:auto 1fr;max-width:1000px}
.pb #recent .ftop>div{display:flex;align-items:center;gap:4px;margin-left:-10px}
.pb #rback{width:40px;height:40px;padding:0}
.pb #rback i{font-size:30px;width:30px}
.pb #rlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:12px;align-content:start;padding:2px 2px 12px}
.pb #rlist .go{min-height:68px;padding:10px 50px 10px 58px;border-radius:18px;box-shadow:var(--sh)}
.pb #rlist .go:hover{background:var(--field)}
.pb #rlist .go::after{content:none}
.pb #rlist .go i{position:absolute;left:19px;top:calc(50% - 13px);font-size:26px;width:26px;color:var(--icon)}
.pb #rlist .go b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.pb #rlist .x{right:12px;top:calc(50% - 16px);width:32px;min-width:32px;height:32px;opacity:1;background:none;box-shadow:none}
.pb #rlist .x:hover{background:#fff}
.pb #rlist .none{font-size:16px;color:var(--soft)}
.pb .langrow{display:flex;align-items:center;gap:10px;color:var(--soft)}
.pb :is(.langs,.seg){display:flex;flex:none;background:var(--field);border-radius:99px;padding:3px}
.pb :is(.langs,.seg) button{height:32px;min-width:0;padding:0 13px;font-size:14px;color:var(--soft)}
.pb :is(.langs,.seg) button:hover{color:var(--navy)}
.pb :is(.langs,.seg) button[aria-pressed=true]{background:#fff;color:var(--navy);font-weight:700;box-shadow:0 1px 3px #1b2a4a26}
.pb .seg button{height:38px;padding:0 18px;font-size:15px}
.pb .langs em{display:none;font-style:normal}

/* trial class: the Feedback slides, measured in hundredths of the slide's width */
.pb .slide{position:absolute;inset:0;font-size:calc(var(--w)/100);display:grid;grid-template-columns:35em minmax(0,1fr);color:var(--navy)}
.pb #pages .sf:has(.slide){border-radius:16px}
.pb .slide :is(h1,h2,h3){font-family:"Baloo 2",system-ui,sans-serif;font-weight:700;line-height:1.14;margin:0;text-wrap:balance;color:inherit}
/* the translation: next to the English or under it, in the theme's color */
.pb .tr{display:block;font:700 2.3em/1.3 Quicksand,system-ui,sans-serif;color:var(--icon);text-wrap:balance}
.pb .tr:lang(he){font-family:Rubik,"Arial Hebrew",Arial,sans-serif;font-weight:500}
.pb .slide aside{background:var(--pan);color:var(--panink);padding:4.5em 3.6em 0;display:flex;flex-direction:column;min-height:0}
.pb aside h2{font-size:4.5em}
.pb aside:has(.score) h2{font-size:3.5em}
.pb aside .tr{color:inherit;margin-top:.4em}
.pb .arch{width:25em;height:24em;flex:none;margin:auto auto 0;border-radius:12.5em 12.5em 0 0;background:#fff;overflow:hidden}
.pb .arch img{width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block}
.pb .score{color:var(--navy);display:grid;place-items:center;font:700 14em/1 "Baloo 2",system-ui,sans-serif;width:1.786em;height:1.714em;border-radius:.893em .893em 0 0;padding-top:.1em}
.pb .two .score{font-size:10em}
.pb .slide .body{padding:4em 4.2em;display:flex;flex-direction:column;justify-content:center;text-align:center;min-width:0}
.pb .slide .box{flex:1;background:var(--field);border-radius:2.2em;text-align:start}
.pb .box h3{display:flex;justify-content:space-between;align-items:center;gap:1em;font-size:2.7em;padding:.6em 1em 0;white-space:nowrap}
.pb .box+.box{margin-top:2em}
.pb .body:has(.box+.box) h3{font-size:2.3em}
.pb .box .tr{font-size:.82em;line-height:1}
.pb .slide h1{font-size:9em}
.pb .slide p{font-size:2.6em;margin:.5em 0 0;color:var(--soft)}
.pb .body>.tr{margin-top:.5em}
.pb .rate{display:grid;grid-template-columns:repeat(5,1fr);gap:1.6em;margin-bottom:1em}
.pb .rate button{position:relative;z-index:1;width:100%;height:auto;aspect-ratio:1;border-radius:50%;background:var(--field);padding:0;font-size:0;color:var(--navy);overflow:hidden}
.pb .rate button::before{content:attr(data-rate);font:700 calc(var(--w)*.04)/1 "Baloo 2",system-ui,sans-serif;padding-top:.1em}
.pb .rate button:hover{transform:translateY(-3px)}
.pb .rate button[aria-pressed=true]{background:var(--acc);color:var(--accink)}
.pb .info{display:grid;gap:2.4em;text-align:start}
.pb .info>div{display:grid;grid-template-columns:7em minmax(0,1fr);gap:2em;align-items:center}
.pb .two .info>div{grid-template-columns:7em minmax(0,1fr) minmax(0,1fr)}
.pb .info i{font-size:3.8em;width:1.85em;height:1.85em;border-radius:50%;background:var(--field);color:var(--icon);display:grid;place-items:center;font-variation-settings:"FILL" 1}
.pb .info .tr{font-size:1em}
.pb .info :is(b,span){display:block}
.pb .info b{font-size:3em;line-height:1.25;font-weight:700}
.pb .info span{font-size:2.2em;line-height:1.35}
.pb .two .info b{font-size:2.3em}
.pb .two .info span{font-size:1.75em}
.pb #tr{padding:0 14px 0 10px;gap:6px;font-weight:700;background:var(--field);color:var(--navy)}
.pb #tr i{color:var(--icon);font-size:20px;width:20px}
.pb #tr[aria-pressed=true]{background:var(--acc);color:var(--accink)}
.pb #tr[aria-pressed=true] i{color:inherit}

/* the writing tools */
.pb #dock{grid-row:4;justify-self:center;display:flex;align-items:center;gap:3px;margin:0 16px 15px;padding:6px 10px;background:#fff;border-radius:99px;box-shadow:0 1px 2px #1b2a4a14,0 8px 28px #1b2a4a21;max-width:calc(100% - 32px);overflow-x:auto;scrollbar-width:none;z-index:2}
.pb #dock button{width:42px;height:42px;position:relative;flex:none}
.pb #dock button:hover:not(:disabled){background:var(--field)}
.pb #dock :is([data-t],[data-m])[aria-pressed=true]{background:var(--acc);color:var(--accink)}
.pb #dock :is([data-t],[data-m])[aria-pressed=true] i{font-variation-settings:"FILL" 1}
.pb #dock hr{width:1px;height:22px;border:0;background:#1b2a4a24;margin:0 6px;flex:none}
.pb #dock .car{position:absolute;right:6px;bottom:6px;width:0;height:0;border-style:solid;border-width:0 0 5px 5px;border-color:transparent transparent currentColor;opacity:.45}
.pb #dock [aria-expanded=true]{background:var(--field)}
.pb #fmt::before{content:"";width:22px;height:22px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1.5px #1b2a4a33}
.pb i.fill{font-variation-settings:"FILL" 1!important}
.pb .c::before{content:"";width:19px;height:19px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px #1b2a4a26}
.pb .c[aria-pressed=true]::before{box-shadow:0 0 0 2.5px #fff,0 0 0 4.5px var(--c),0 0 0 5.5px #1b2a4a22}
.pb.point .ink{cursor:none}
/* the menus over the tools */
.pb #menu{position:fixed;z-index:9;display:grid;gap:2px;padding:8px;background:#fff;border-radius:18px;box-shadow:0 1px 2px #1b2a4a14,0 12px 36px #1b2a4a2e;color:var(--navy);min-width:200px;max-width:calc(100vw - 16px)}
.pb #menu[data-m=fmt]{width:252px;padding:6px 14px 14px}
.pb #menu .row{justify-content:flex-start;gap:12px;height:42px;padding:0 16px 0 10px;border-radius:12px;font-size:15px;font-weight:600;width:100%}
.pb #menu .row i{font-size:22px;color:var(--icon)}
.pb #menu :is(.row,.tile):hover{background:var(--field)}
.pb #menu :is(.row,.tile)[aria-pressed=true]{background:var(--field);box-shadow:inset 0 0 0 1.5px var(--icon)}
.pb #menu .row.red,.pb #menu .row.red i{color:#C8321F}
.pb #menu .tiles{display:flex;gap:2px}
.pb #menu .tile{width:44px;height:44px;border-radius:12px}
.pb #menu .tile i{font-size:26px}
.pb #menu hr{border:0;height:1px;background:#1b2a4a1a;margin:4px 2px}
.pb #menu h4{margin:10px 2px 8px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--soft)}
.pb #menu .cols{display:grid;grid-template-columns:repeat(6,1fr);gap:4px 2px;justify-items:center}
.pb #menu .c{width:34px;height:34px}
.pb #menu .c::before{width:24px;height:24px}
.pb #menu .thick{display:flex;align-items:center;gap:12px}
.pb #menu input[type=range]{flex:1;accent-color:var(--icon);margin:0;height:28px}
.pb #menu .thick u{width:28px;display:grid;place-items:center}
.pb #menu .thick u::before{content:"";width:min(28px,calc(var(--w)*.7px + 2px));height:min(28px,calc(var(--w)*.7px + 2px));border-radius:50%;background:var(--navy)}
.pb #menu .seg{display:flex;background:var(--field);border-radius:12px;padding:3px;gap:2px;margin-bottom:6px}
.pb #menu .seg button{flex:1;height:34px;border-radius:9px;font-size:14px;font-weight:600}
.pb #menu .seg [aria-pressed=true]{background:#fff;box-shadow:0 1px 3px #1b2a4a26}
/* the small bar over what you chose */
.pb #selbar{position:fixed;z-index:9;display:flex;align-items:center;gap:1px;padding:4px 6px;background:#fff;border-radius:99px;box-shadow:0 1px 2px #1b2a4a14,0 8px 24px #1b2a4a2a;color:var(--navy)}
.pb #selbar button{width:36px;height:36px}
.pb #selbar button:hover{background:var(--field)}
.pb #selbar i{font-size:21px}
.pb #selbar .c{width:30px}
.pb #selbar hr{width:1px;height:20px;border:0;background:#1b2a4a24;margin:0 4px}
.pb #selbar .red{color:#C8321F}

.pb #tip{position:fixed;z-index:11;pointer-events:none;max-width:240px;padding:5px 12px;border-radius:10px;background:var(--navy);color:#fff;font-size:14px;line-height:1.35}
.pb #toast{position:fixed;left:50%;translate:-50%;bottom:86px;z-index:10;background:var(--navy);color:#fff;border-radius:16px;padding:6px 8px 6px 18px;display:flex;align-items:center;gap:8px;min-height:48px;max-width:calc(100vw - 24px)}
.pb #toast button{font-weight:700;color:#FFD066;min-height:36px;padding:0 12px}
.pb #toast button:hover{background:#ffffff22}
.pb.drop #stage::after{content:"Drop your PDF here";position:absolute;inset:8px 18px 14px;z-index:8;display:grid;place-items:center;border:2.5px dashed var(--icon);border-radius:18px;background:#fffffff0;font-size:26px;font-weight:700}

@media(max-height:620px){
.pb #themes{margin-bottom:18px}
.pb #empty h1{margin-bottom:16px;font-size:30px}
.pb :is(#folder,#recent){gap:12px;padding-block:14px 12px}
.pb :is(#folder,#recent) h1{font-size:30px}
.pb .lvl{padding-top:92px}
}
@media(max-width:800px){
.pb #pbar .langs span{display:none}
.pb #pbar .langs em{display:inline}
.pb #pbar .langs button{padding:0 10px}
}
@media(max-width:600px){
.pb header{padding:8px 8px 0 6px;gap:2px}
.pb #logo{display:none}
.pb .tab:not(.pin){flex:none;width:142px}
.pb .bar{padding:8px 10px 4px;gap:0}
.pb .bar button{min-width:35px;padding:0 5px}
.pb .bar :is(#lin,#lout,#zin,#zout,#lfit,#zfit){display:none}
.pb #bd{inset:4px 12px 12px}
.pb #themes{gap:0;margin-bottom:28px}
.pb .th{padding:7px 5px 4px}
.pb .th u{width:52px;height:38px}
.pb #empty h1{font-size:28px}
.pb #cards{gap:12px}
.pb .card{width:142px;padding:16px 6px}
.pb .card small{display:none}
.pb .four .card{width:142px}
.pb :is(#folder,#recent){padding:16px 16px 20px}
.pb :is(#folder,#recent) h1{font-size:28px}
.pb #trials{grid-auto-flow:row;gap:14px}
.pb .lvl{padding-top:118px}
.pb #pbar .langs button{padding:0 7px;height:30px}
.pb #pbar:has(#tr:not([hidden])) #pname{display:none}
.pb #tr{padding:0 8px}
.pb #tr span{display:none}
}
@media(prefers-reduced-motion:reduce){.pb *{transition:none!important}}
`;
