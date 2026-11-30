import { useState, useMemo, useEffect } from "react";
import { authCall, subscribeNewsletter, getCurrentUser, watchAuth, signOut, isSupabaseConfigured, loadActiveProducts, loadUserFavorites, addFavorite, removeFavorite, trackStorefrontPresence } from "./lib/backend.js";

/* LURANIA — front React (mobile-first). Données de DÉMO ci-dessous : à remplacer par Supabase (tables products, articles, digital_products). */
const C = { cream: "#F5EFE8", sand: "#DCCBBC", choc: "#5A4037", cacao: "#8B6B5D", rose: "#E8CFCC", nude: "#C99F9A", white: "#FCFAF7" };

const PRODUCTS = [
  { id: 1, brand: "Partner brand", name: "Gentle milk cleanser", cat: "Skincare", price: 24, tone: [C.rose, C.nude], shape: "pump" },
  { id: 2, brand: "Partner brand", name: "Hydrating serum", cat: "Skincare", price: 38, tone: [C.sand, C.cacao], shape: "dropper" },
  { id: 3, brand: "Partner brand", name: "Curl defining cream", cat: "Haircare", price: 29, tone: [C.cream, C.sand], shape: "jar" },
  { id: 4, brand: "Partner brand", name: "Silk body oil", cat: "Bodycare", price: 32, tone: [C.rose, C.sand], shape: "dropper" },
  { id: 5, brand: "LURANIA Digital", name: "Glow-up Planner", cat: "Digital", price: 12, tone: [C.cream, C.rose], shape: "book" },
  { id: 6, brand: "LURANIA Digital", name: "Self-care Journal", cat: "Digital", price: 9, tone: [C.sand, C.rose], shape: "book" },
];
const ARTICLES = [
  { id: 1, cat: "Haircare", title: "Your perfect wash day, step by step", read: "6 min", tone: [C.cacao, C.choc], products: [3, 4], body: ["Start with a gentle cleanse, focusing on the scalp.", "Detangle with conditioner, from ends to roots.", "Seal in moisture with a leave-in cream, then a few drops of oil on the lengths."] },
  { id: 2, cat: "Skincare", title: "A gentle morning routine in four gestures", read: "4 min", tone: [C.nude, C.cacao], products: [1, 2], body: ["Cleanse with lukewarm water and a mild cleanser.", "Press a few drops of serum into damp skin.", "Finish with moisturizer, then sunscreen if you go outside."] },
  { id: 3, cat: "Self-care", title: "Five quiet minutes that change a day", read: "3 min", tone: [C.sand, C.nude], products: [6, 5], body: ["Pick a fixed moment: after coffee, before bed.", "Write three lines: how you feel, one win, one intention.", "Close the notebook and breathe slowly for one minute."] },
  { id: 4, cat: "Bodycare", title: "The slow body ritual", read: "5 min", tone: [C.rose, C.nude], products: [4], body: ["Exfoliate gently once a week.", "Apply oil on damp skin right after the shower.", "Massage upwards, slowly, as a moment for yourself."] },
];
const QUIZ = [
  { q: "What would you like to care for?", o: [["Skincare", "drop"], ["Haircare", "wave"], ["Bodycare", "leaf"], ["Self-care", "moon"]] },
  { q: "Your main goal", o: [["Hydration", "drop"], ["Radiance", "spark"], ["Simplicity", "leaf"], ["Calm", "moon"]] },
  { q: "How much time do you have?", o: [["5 minutes", "spark"], ["15 minutes", "moon"], ["A slow ritual", "heart"]] },
  { q: "Your budget", o: [["Under €40", "bag"], ["€40–80", "bag"], ["No limit", "box"]] },
];
const DETAILS = { Skincare: ["Dry", "Oily", "Combination", "Sensitive"], Haircare: ["Straight", "Wavy", "Curly", "Coily"] };

const css = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,500;1,300&family=Jost:wght@300;400;500&display=swap');
.lu{min-height:100vh;width:100%;max-width:100%;overflow-x:clip;background:${C.white};color:${C.choc};font-family:Jost,system-ui,sans-serif;font-weight:300;padding-bottom:150px}
.lu *{box-sizing:border-box}.lu button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}
.serif{font-family:'Cormorant Garamond',Georgia,serif}
.top{position:sticky;top:0;z-index:30;display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:rgba(252,250,247,.82);backdrop-filter:blur(18px);border-bottom:1px solid ${C.cream}}
.logo{font-size:24px;letter-spacing:.42em;font-weight:500;margin-right:-.42em}
.ib{width:44px;height:44px;border-radius:16px;background:${C.cream};display:grid;place-items:center;position:relative}
.dot{position:absolute;top:6px;right:6px;min-width:18px;height:18px;border-radius:9px;background:${C.choc};color:${C.white};font-size:11px;display:grid;place-items:center;padding:0 4px}
.pad{padding:0 18px;max-width:560px;margin:0 auto}
.hero{margin-top:18px;border-radius:220px 220px 32px 32px;height:440px;position:relative;overflow:hidden;background:${C.choc};color:${C.white};display:flex;flex-direction:column;justify-content:flex-end;padding:34px 26px}
.glow{position:absolute;inset:-40%;background:conic-gradient(from 0deg,${C.nude},${C.choc} 30%,${C.rose} 55%,${C.cacao} 80%,${C.nude});filter:blur(60px);opacity:.75;animation:spin 18s linear infinite}
.moon{position:absolute;top:64px;left:50%;width:150px;height:150px;margin-left:-75px;border-radius:50%;background:radial-gradient(circle at 35% 35%,${C.white},${C.rose} 60%,transparent 72%);box-shadow:0 0 90px ${C.rose}}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.glow{animation:none}}
.product-modal{position:fixed;inset:0;z-index:75;background:rgba(50,35,30,.24);backdrop-filter:blur(12px);display:flex;align-items:flex-end;justify-content:center}.product-sheet{width:100%;max-width:720px;max-height:94vh;overflow:auto;background:#FCFAF7;border-radius:36px 36px 0 0;box-shadow:0 -30px 90px -40px rgba(50,35,30,.65);animation:productUp .5s cubic-bezier(.2,.8,.2,1)}@keyframes productUp{from{opacity:0;transform:translateY(70px) scale(.98)}to{opacity:1;transform:none}}.product-visual{height:330px;margin:12px;border-radius:28px;position:relative;display:grid;place-items:center;overflow:hidden;transform-style:preserve-3d}.product-visual:after{content:"";position:absolute;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.22);filter:blur(30px);animation:float 5s ease-in-out infinite}.product-body{padding:8px 24px 34px}.product-brand{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#8B6B5D}.product-title{font-size:42px;line-height:.98;font-weight:300;margin:6px 0 10px}.product-price{font-size:22px;font-weight:500}.product-description{color:#8B6B5D;line-height:1.65;font-size:14px;margin:18px 0}.product-actions{display:grid;grid-template-columns:52px 1fr;gap:10px;margin-top:20px}.qty{display:grid;grid-template-columns:1fr 1fr;align-items:center;border:1px solid #DCCBBC;border-radius:18px;overflow:hidden;background:#fff}.qty button{height:100%;font-size:18px}.qty span{grid-column:1/-1;grid-row:1;text-align:center;pointer-events:none}.product-close{position:absolute;top:20px;right:20px;width:42px;height:42px;border-radius:15px;background:rgba(252,250,247,.9);z-index:2}
.checkout{position:fixed;inset:0;z-index:76;background:#FCFAF7;overflow:auto;animation:fadein .3s ease}.checkout-wrap{width:min(1100px,100%);margin:0 auto;padding:18px 18px 150px}.checkout-top{display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:2;padding:10px 0 16px;background:rgba(252,250,247,.88);backdrop-filter:blur(16px)}.checkout-brand{font-family:'Cormorant Garamond',Georgia,serif;font-size:25px;letter-spacing:.25em}.checkout-grid{display:grid;grid-template-columns:1.2fr .8fr;gap:22px;margin-top:12px}.checkout-card{background:#fff;border:1px solid rgba(220,203,187,.7);border-radius:28px;padding:22px;box-shadow:0 18px 45px -34px rgba(90,64,55,.45)}.checkout-card h2{font-size:28px;font-weight:300;margin:0 0 16px}.checkout-step{display:flex;gap:12px;align-items:center;margin:18px 0 10px}.checkout-step b{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#5A4037;color:#fff;font-size:12px}.checkout-step span{font-size:17px}.checkout-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}.checkout-field{display:flex;flex-direction:column;gap:6px}.checkout-field.full{grid-column:1/-1}.checkout-field label{font-size:12px;color:#8B6B5D}.checkout-field input,.checkout-field select{width:100%;padding:14px 15px;border:1px solid #DCCBBC;border-radius:16px;background:#FCFAF7;font:inherit;color:#5A4037;outline:none}.checkout-field input:focus,.checkout-field select:focus{border-color:#C99F9A}.delivery-option{display:flex;align-items:center;gap:12px;width:100%;padding:14px;border:1px solid #DCCBBC;border-radius:18px;margin-top:9px;text-align:left}.delivery-option.on{border-color:#5A4037;background:#F5EFE8}.delivery-option i{width:20px;height:20px;border-radius:50%;border:1px solid #C99F9A;display:grid;place-items:center;font-style:normal}.delivery-option.on i{background:#5A4037;border-color:#5A4037;color:#fff}.checkout-items{display:flex;flex-direction:column;gap:10px}.checkout-item{display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #F5EFE8}.checkout-thumb{width:58px;height:58px;border-radius:16px;display:grid;place-items:center;overflow:hidden;flex:0 0 auto}.checkout-thumb img{width:100%;height:100%;object-fit:contain}.checkout-total{display:flex;justify-content:space-between;padding:10px 0}.checkout-total.final{font-size:20px;border-top:1px solid #DCCBBC;margin-top:8px;padding-top:16px}.secure{display:flex;gap:10px;align-items:center;margin-top:14px;padding:12px;border-radius:16px;background:#F5EFE8;font-size:12px;color:#8B6B5D}
.signout{position:fixed;inset:0;z-index:90;background:#5A4037;color:#FCFAF7;display:grid;place-items:center;overflow:hidden;animation:fadein .35s ease}.signout-orb{position:absolute;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff,#E8CFCC 32%,#C99F9A 58%,transparent 70%);filter:blur(1px);opacity:.8;box-shadow:0 0 120px #E8CFCC;animation:float 6s ease-in-out infinite}.signout-content{position:relative;width:min(430px,calc(100% - 40px));text-align:center}.signout-logo{font-family:'Cormorant Garamond',Georgia,serif;font-size:38px;letter-spacing:.32em;margin-right:-.32em}.signout-content h2{font-size:40px;font-weight:300;line-height:1;margin:24px 0 10px}.signout-content p{opacity:.78;line-height:1.6;margin:0 auto 24px;max-width:330px}.signout-actions{display:grid;gap:10px}.signout-actions .btn{width:100%}
@media (max-width:760px){.checkout-grid{grid-template-columns:1fr}.checkout-wrap{padding-bottom:130px}.product-title{font-size:36px}.checkout-card{padding:18px}.checkout-fields{grid-template-columns:1fr}.checkout-field.full{grid-column:auto}}
.hero h1{position:relative;font-size:46px;line-height:1;font-weight:300;margin:0 0 12px}
.hero p{position:relative;margin:0 0 22px;opacity:.85}
.row{display:flex;gap:10px;position:relative;min-width:0}.hero .row{flex-wrap:wrap}.hero .row .btn{flex:1 1 150px;min-width:0}
.btn{padding:15px 22px;border-radius:999px;background:${C.white};color:${C.choc};font-weight:500;font-size:15px}
.btn.alt{background:rgba(252,250,247,.14);color:${C.white};border:1px solid rgba(252,250,247,.35)}
.btn.dark{background:${C.choc};color:${C.white}}
.h2{display:flex;justify-content:space-between;align-items:baseline;margin:40px 0 14px}
.h2 h2{font-size:32px;font-weight:300;margin:0}.h2 small{color:${C.cacao}}
.scroll{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -18px;padding:4px 18px 18px;scrollbar-width:none}
.scroll::-webkit-scrollbar{display:none}
.pc{flex:0 0 200px;min-width:0;scroll-snap-align:start;background:#fff;border-radius:26px;padding:10px;box-shadow:0 14px 34px -18px rgba(90,64,55,.35);overflow:hidden}
.pimg{height:200px;min-height:0;border-radius:20px;display:grid;place-items:end center;padding-bottom:22px;position:relative;overflow:hidden}.pimg img{display:block;max-width:78%;max-height:78%;width:auto!important;height:auto!important;object-fit:contain}
.fav{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;background:rgba(252,250,247,.9);display:grid;place-items:center;transition:transform .2s}
.fav:active{transform:scale(.85)}
.pc .b{padding:12px 6px 4px;min-width:0}.brand{font-size:13px;color:${C.cacao}}.pname{font-weight:400;margin:2px 0 8px;line-height:1.3;overflow-wrap:anywhere;word-break:break-word}
.pfoot{display:flex;justify-content:space-between;align-items:center}.price{font-weight:500;font-size:17px}
.add{width:38px;height:38px;border-radius:14px;background:${C.choc};color:${C.white};font-size:20px}
.chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;min-width:0;padding-bottom:2px}
.chip{padding:10px 16px;border-radius:999px;background:${C.cream};white-space:nowrap;font-size:14px}.chip.on{background:${C.choc};color:${C.white}}
.ac{flex:0 0 260px;scroll-snap-align:start;height:320px;border-radius:28px;padding:22px;color:${C.white};display:flex;flex-direction:column;justify-content:flex-end}
.ac h3{font-size:26px;font-weight:300;line-height:1.1;margin:6px 0 0}
.rc{background:${C.cream};border-radius:30px;padding:26px}
.opt{display:block;width:100%;text-align:left;padding:18px 20px;border-radius:20px;background:${C.white};margin-top:10px;transition:background .2s}
.opt:hover{background:${C.rose}}
.bar{height:4px;border-radius:2px;background:${C.sand};margin:14px 0 6px;overflow:hidden}.bar i{display:block;height:100%;background:${C.choc};transition:width .4s}
.step{display:flex;gap:14px;padding:16px 0;border-top:1px solid ${C.sand}}.step b{font-weight:500}
.nav{position:fixed;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);width:calc(100% - 28px);max-width:520px;z-index:40;display:flex;justify-content:space-between;padding:8px;border-radius:32px;background:rgba(245,239,232,.92);backdrop-filter:blur(20px);box-shadow:0 18px 40px -16px rgba(90,64,55,.45);border:1px solid rgba(255,255,255,.6)}
.tab{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 4px;border-radius:24px;font-size:11px;color:${C.cacao};transition:all .25s}
.tab.on{background:#fff;color:${C.choc};font-weight:500;box-shadow:0 8px 18px -10px rgba(90,64,55,.5)}
.tab svg{transition:transform .3s}.tab.on svg{transform:translateY(-2px) scale(1.12)}
.tile3d{width:58px;height:58px;border-radius:20px;display:grid;place-items:center;box-shadow:inset 0 1px 0 #fff,0 10px 22px -12px rgba(90,64,55,.45)}
.cats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:26px}
.cats button{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:13px}
.feat{height:380px;border-radius:32px;padding:26px;color:${C.white};display:flex;flex-direction:column;justify-content:flex-end;position:relative;overflow:hidden}
.feat h3{font-size:34px;font-weight:300;line-height:1.05;margin:8px 0 0;position:relative}
.li{display:flex;gap:14px;align-items:center;padding:14px;border-radius:24px;background:#fff;margin-top:10px;box-shadow:0 10px 26px -20px rgba(90,64,55,.5);width:100%;text-align:left}
.th{width:76px;height:76px;border-radius:18px;flex:0 0 auto}
.banner{border-radius:30px;padding:24px;background:${C.choc};color:${C.white};position:relative;overflow:hidden;margin-bottom:18px}
.prof{display:flex;align-items:center;gap:16px;padding:22px;border-radius:30px;background:linear-gradient(150deg,${C.cream},${C.rose})}
.av{width:64px;height:64px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#fff,${C.nude} 60%,${C.cacao});box-shadow:0 10px 20px -8px rgba(90,64,55,.5)}
.sheet{position:fixed;inset:0;z-index:50;background:rgba(90,64,55,.35);display:flex;align-items:flex-end;justify-content:center}
.sheet>div{width:100%;max-width:560px;background:${C.white};border-radius:32px 32px 0 0;padding:26px 22px 40px;animation:up .35s ease}
@keyframes up{from{transform:translateY(100%)}}
.toast{position:fixed;top:84px;left:50%;transform:translateX(-50%);z-index:60;background:${C.choc};color:${C.white};padding:12px 20px;border-radius:999px;font-size:14px}
.lg{display:flex;align-items:center;gap:10px;transition:all .4s}
.lg .mono{width:30px;height:38px;border-radius:15px 15px 4px 4px;border:1.5px solid ${C.choc};display:grid;place-items:center;font-size:20px;transition:all .5s}
.lg .word{display:flex;overflow:hidden;transition:max-width .5s,opacity .4s;max-width:240px}
.lg .word span{display:inline-block;animation:drop .7s cubic-bezier(.2,.8,.2,1) both;background:linear-gradient(110deg,${C.choc} 40%,${C.nude} 50%,${C.choc} 60%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent}
.lg:hover .word span{animation:drop .7s both,shine 1.4s ease}
@keyframes drop{from{opacity:0;transform:translateY(-14px) rotate(-8deg)}}
@keyframes shine{from{background-position:100% 0}to{background-position:0 0}}
.top.mini{padding:8px 18px}.top.mini .word{max-width:0;opacity:0}.top.mini .mono{transform:scale(1.15);background:${C.rose}}
.top.mini .ib{transform:scale(.85)}.ib{transition:transform .3s}
.qo{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:12px 14px;border-radius:22px;background:#fff;margin-top:10px;border:1.5px solid transparent;transition:all .25s;font-size:17px}
.qo:hover{border-color:${C.nude};transform:translateX(4px)}
.qg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}.qg button{padding:14px;border-radius:18px;background:#fff;border:1.5px solid ${C.sand}}.qg button.on{background:${C.choc};color:${C.white};border-color:${C.choc}}
.nl{margin-top:40px;border-radius:34px;padding:30px 24px;background:${C.choc};color:${C.white};position:relative;overflow:hidden}
.nl input[type=email]{width:100%;padding:16px 18px;border-radius:999px;border:1px solid rgba(252,250,247,.35);background:rgba(252,250,247,.1);color:${C.white};font:inherit;margin:16px 0 10px}
.nl input::placeholder{color:rgba(252,250,247,.6)}.nl label{display:flex;gap:10px;font-size:13px;opacity:.85;align-items:flex-start;margin-bottom:16px}
.auth{position:fixed;inset:0;z-index:70;background:${C.white};overflow-y:auto;animation:fadein .35s ease}
@keyframes fadein{from{opacity:0;transform:scale(.98)}}
.ahero{height:250px;border-radius:0 0 50% 50% / 0 0 70px 70px;background:${C.choc};position:relative;overflow:hidden;display:grid;place-items:center;color:${C.white}}
.seg{position:relative;display:grid;grid-template-columns:1fr 1fr;background:${C.cream};border-radius:999px;padding:5px;margin:-28px auto 0;max-width:340px;box-shadow:0 14px 30px -16px rgba(90,64,55,.5)}
.seg i{position:absolute;top:5px;bottom:5px;width:calc(50% - 5px);border-radius:999px;background:#fff;transition:left .35s cubic-bezier(.3,.8,.3,1)}
.seg button{position:relative;padding:12px;font-size:15px;font-weight:400}
.fl{position:relative;margin-top:14px}.fl input{width:100%;padding:24px 18px 10px;border-radius:20px;border:1.5px solid ${C.sand};background:#fff;font:inherit;color:${C.choc};outline:none;transition:border-color .2s}
.fl input:focus{border-color:${C.nude}}.fl span{position:absolute;left:19px;top:17px;font-size:16px;color:${C.cacao};pointer-events:none;transition:all .2s}
.fl input:focus+span,.fl input:not(:placeholder-shown)+span{top:8px;font-size:12px}
.eye{position:absolute;right:16px;top:17px;font-size:13px;color:${C.cacao}}
.meter{display:flex;gap:6px;margin-top:10px}.meter b{flex:1;height:4px;border-radius:2px;background:${C.sand};transition:background .3s}
.soc{display:grid;grid-template-columns:1fr 1fr;gap:10px}.soc button{padding:14px;border-radius:18px;border:1.5px solid ${C.sand};background:#fff;font-weight:400}
.err{color:#9A4B45;font-size:14px;margin:10px 0 0}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:14px}
.cal span{aspect-ratio:3/4;border-radius:40px 40px 6px 6px;background:${C.white};display:grid;place-items:end center;font-size:11px;padding-bottom:4px;color:${C.cacao}}
.cal span.today{outline:1.5px solid ${C.choc}}
.chk{display:flex;align-items:center;gap:12px;width:100%;padding:14px;border-radius:18px;background:#fff;margin-top:8px;text-align:left;transition:all .25s}
.chk i{width:24px;height:24px;border-radius:50%;border:1.5px solid ${C.nude};display:grid;place-items:center;font-style:normal;font-size:13px;transition:all .25s}
.chk.on{background:${C.rose}}.chk.on i{background:${C.choc};border-color:${C.choc};color:#fff}
.w{display:inline-block;animation:word .9s cubic-bezier(.2,.8,.2,1) both;filter:blur(0)}
@keyframes word{from{opacity:0;transform:translateY(24px);filter:blur(8px)}}
.spk{position:absolute;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 8px #fff;animation:tw 2.6s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
.shim{position:relative;overflow:hidden}.shim::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(232,207,204,.7) 50%,transparent 65%);transform:translateX(-100%);animation:sh 3.2s ease-in-out infinite}
@keyframes sh{60%,100%{transform:translateX(100%)}}
.mq{overflow:hidden;margin:34px -18px 0;-webkit-mask:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.menu-trigger{position:relative}.menu-trigger:after{content:"";position:absolute;inset:5px;border:1px solid rgba(90,64,55,.08);border-radius:14px;pointer-events:none}
.menu-lines{width:20px;height:14px;display:flex;flex-direction:column;justify-content:space-between}.menu-lines i{display:block;height:1.5px;border-radius:2px;background:#5A4037;transition:transform .3s,opacity .2s}.menu-trigger.open .menu-lines i:first-child{transform:translateY(6px) rotate(45deg)}.menu-trigger.open .menu-lines i:nth-child(2){opacity:0}.menu-trigger.open .menu-lines i:last-child{transform:translateY(-6px) rotate(-45deg)}
.menu-backdrop{position:fixed;inset:0;z-index:80;background:rgba(50,35,30,.22);backdrop-filter:blur(8px);animation:fadein .22s ease}.menu-panel{position:absolute;top:10px;left:10px;width:min(390px,calc(100% - 20px));max-height:calc(100vh - 20px);overflow:auto;border-radius:30px;background:rgba(252,250,247,.97);box-shadow:0 30px 80px -30px rgba(50,35,30,.5);padding:18px;animation:menuIn .42s cubic-bezier(.2,.8,.2,1)}@keyframes menuIn{from{opacity:0;transform:translateY(-18px) scale(.96)}to{opacity:1;transform:none}}
.menu-head{display:flex;align-items:center;justify-content:space-between;padding:4px 2px 16px}.menu-brand{font-family:'Cormorant Garamond',Georgia,serif;font-size:30px;letter-spacing:.18em}.menu-search{display:flex;align-items:center;gap:10px;padding:14px 16px;border-radius:18px;background:#F5EFE8;margin-bottom:12px}.menu-search input{border:0;outline:0;background:transparent;width:100%;font:inherit;color:#5A4037}.menu-section{margin:18px 0 8px;color:#8B6B5D;font-size:11px;letter-spacing:.12em;text-transform:uppercase}.menu-link{display:flex;align-items:center;gap:13px;width:100%;padding:14px;border-radius:18px;text-align:left;transition:transform .22s,background .22s}.menu-link:hover{background:#F5EFE8;transform:translateX(4px)}.menu-link .mi{width:42px;height:42px;border-radius:15px;background:#F5EFE8;display:grid;place-items:center;flex:0 0 auto}.menu-link strong{font-weight:400}.menu-link small{display:block;color:#8B6B5D;margin-top:2px}.menu-close{width:40px;height:40px;border-radius:14px;background:#F5EFE8;display:grid;place-items:center}
.menu-hero{margin:8px 0 18px;padding:20px;border-radius:24px;position:relative;overflow:hidden;background:#5A4037;color:#FCFAF7;min-height:140px}.menu-hero .orb{position:absolute;width:120px;height:120px;border-radius:50%;right:-20px;top:-25px;background:radial-gradient(circle at 30% 30%,#fff,#E8CFCC 45%,#C99F9A 70%,transparent 72%);filter:blur(1px);box-shadow:0 0 70px #E8CFCC;animation:float 5s ease-in-out infinite}.menu-hero h3{position:relative;font-size:25px;font-weight:300;margin:0 0 6px}.menu-hero p{position:relative;margin:0;max-width:230px;opacity:.8;font-size:13px}
.reveal{opacity:0;transform:translateY(28px) scale(.985);transition:opacity .8s cubic-bezier(.2,.8,.2,1),transform .8s cubic-bezier(.2,.8,.2,1)}.reveal.in{opacity:1;transform:none}.reveal[data-delay="1"]{transition-delay:.08s}.reveal[data-delay="2"]{transition-delay:.16s}.reveal[data-delay="3"]{transition-delay:.24s}
.bento{display:grid;grid-template-columns:1.15fr .85fr;gap:12px;margin-top:12px}.bento-card{min-height:180px;border-radius:30px;padding:22px;position:relative;overflow:hidden;background:#F5EFE8;transform-style:preserve-3d;box-shadow:0 18px 40px -28px rgba(90,64,55,.45)}.bento-card.tall{grid-row:span 2;min-height:372px;background:#5A4037;color:#FCFAF7}.bento-card h3{font-size:28px;font-weight:300;line-height:1.05;margin:8px 0}.bento-card p{font-size:13px;line-height:1.5;color:#8B6B5D;max-width:230px}.bento-card.tall p{color:rgba(252,250,247,.72)}.bento-art{position:absolute;right:-24px;bottom:-28px;width:150px;height:150px;border-radius:38px;background:linear-gradient(145deg,#E8CFCC,#C99F9A);transform:rotate(14deg) translateZ(30px);box-shadow:0 24px 40px -24px rgba(90,64,55,.55)}.bento-art:before{content:"";position:absolute;inset:18px;border-radius:28px;border:1px solid rgba(255,255,255,.6);box-shadow:inset 0 1px 0 #fff}.bento-orbit{position:absolute;right:20px;bottom:22px;width:170px;height:170px;border:1px solid rgba(255,255,255,.2);border-radius:50%;transform:rotateX(62deg);animation:orbit 9s linear infinite}.bento-orbit:after{content:"";position:absolute;width:18px;height:18px;border-radius:50%;background:#E8CFCC;box-shadow:0 0 30px #E8CFCC;top:8px;left:50%;margin-left:-9px}@keyframes orbit{to{transform:rotateX(62deg) rotateZ(360deg)}}.float-card{animation:float 5s ease-in-out infinite}.float-card.delay{animation-delay:-2s}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
.depth-stack{position:relative;height:250px;margin:8px 0 20px;perspective:1000px}.depth-stack .layer{position:absolute;inset:0;border-radius:30px;transform-style:preserve-3d}.depth-stack .layer:nth-child(1){transform:translateZ(-30px) translateY(18px) scale(.92);background:#DCCBBC;opacity:.55}.depth-stack .layer:nth-child(2){transform:translateZ(-15px) translateY(9px) scale(.96);background:#E8CFCC;opacity:.75}.depth-stack .layer:nth-child(3){display:flex;align-items:flex-end;padding:24px;background:linear-gradient(145deg,#5A4037,#8B6B5D);color:#FCFAF7;box-shadow:0 28px 50px -28px rgba(50,35,30,.65)}.depth-stack .layer:nth-child(3) .depth-orb{position:absolute;width:115px;height:115px;border-radius:50%;right:24px;top:28px;background:radial-gradient(circle at 30% 25%,#fff,#E8CFCC 35%,#C99F9A 65%,#5A4037);box-shadow:0 0 70px rgba(232,207,204,.45);animation:float 4.5s ease-in-out infinite}.depth-stack .layer:nth-child(3) h3{position:relative;font-size:30px;font-weight:300;max-width:210px;margin:0;line-height:1.05}.depth-stack .layer:nth-child(3) small{position:relative;opacity:.75}
.mq{perspective:800px}.mq div{transform-style:preserve-3d}.mq span{box-shadow:0 8px 22px -18px rgba(90,64,55,.5);transition:transform .25s}.mq span:hover{transform:translateY(-3px) rotateX(6deg)}
@media (max-width:600px){.bento{grid-template-columns:1fr 1fr}.bento-card.tall{grid-column:1 / -1;grid-row:auto;min-height:260px}.bento-card{min-height:170px;padding:18px}.bento-card h3{font-size:23px}.menu-panel{width:calc(100% - 20px)}}@media (prefers-reduced-motion:reduce){.reveal{opacity:1;transform:none;transition:none}.float-card,.bento-orbit,.menu-hero .orb{animation:none}}

.mq div{display:flex;gap:12px;width:max-content;animation:mq 28s linear infinite}
.mq span{display:flex;align-items:center;gap:10px;padding:10px 18px 10px 10px;border-radius:999px;background:${C.cream};white-space:nowrap;font-size:14px}
@keyframes mq{to{transform:translateX(-50%)}}
.tilt{transition:transform .15s ease-out;transform-style:preserve-3d;will-change:transform}
.tilt .gl{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(circle at var(--x,50%) var(--y,50%),rgba(255,255,255,.55),transparent 55%);opacity:0;transition:opacity .2s}
.tilt:hover .gl{opacity:1}
.beam{position:absolute;inset:0;border-radius:inherit;padding:1.5px;background:conic-gradient(from var(--a),transparent 70%,${C.rose} 85%,#fff 90%,transparent);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:beam 5s linear infinite;pointer-events:none}
@property --a{syntax:"<angle>";initial-value:0deg;inherits:false}
@keyframes beam{to{--a:360deg}}
@media (prefers-reduced-motion:reduce){.w,.spk,.shim::after,.mq div,.beam{animation:none}}
.stat{background:${C.cream};border-radius:26px;padding:20px}.stat .n{font-size:40px;font-weight:300}

/* LURANIA editorial homepage refresh */
.home-redesign{padding:0 0 30px;overflow:hidden}
.home-redesign .section-kicker,.home-redesign .eyebrow{font-size:9px;letter-spacing:.22em;text-transform:uppercase;color:${C.cacao};font-weight:500}
.home-hero-v2{position:relative;min-height:590px;margin:10px 0 68px;padding:62px 34px 46px;border-radius:34px;background:linear-gradient(135deg,#f1e5dc 0%,#e9d6d0 48%,#d9b9b0 100%);display:grid;grid-template-columns:1.05fr .95fr;align-items:center;gap:12px;isolation:isolate;overflow:hidden}
.home-hero-v2:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 72% 45%,rgba(255,255,255,.52),transparent 35%),linear-gradient(120deg,transparent 50%,rgba(255,255,255,.15));z-index:-1}
.home-hero-copy{position:relative;z-index:2;max-width:470px}.home-hero-copy h1{font-size:clamp(64px,10vw,112px);font-weight:300;line-height:.82;letter-spacing:-.045em;margin:28px 0 24px}.home-hero-copy h1 em,.home-section-heading h2 em,.ritual-panel-copy h2 em,.home-newsletter-wrap h2 em{font-weight:300;color:${C.cacao}}
.home-hero-copy>p{font-size:14px;line-height:1.8;max-width:350px;color:${C.choc};opacity:.82}.home-hero-actions{align-items:center;gap:22px;margin-top:28px}.home-hero-actions .btn{display:flex;align-items:center;gap:12px}.text-link{font-size:11px;letter-spacing:.04em;color:${C.choc};border-bottom:1px solid ${C.cacao}!important;padding:8px 0!important}.text-link span{margin-left:10px}.home-proof{display:flex;align-items:center;gap:10px;margin-top:52px;color:${C.cacao}}.home-proof>span{font-size:22px}.home-proof small{font-size:9px;letter-spacing:.07em}
.home-hero-art{position:relative;height:430px;max-width:440px;width:100%;justify-self:center;display:grid;place-items:center;transform-style:preserve-3d}.hero-art-glow{position:absolute;width:76%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.9),rgba(201,159,154,.2) 58%,transparent 70%);filter:blur(8px);animation:homePulse 6s ease-in-out infinite}.hero-art-disc{width:58%;aspect-ratio:1;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 32% 25%,#fffaf4,#e3c6bd 48%,#b9877f 100%);box-shadow:inset -18px -20px 38px rgba(90,64,55,.16),0 35px 65px rgba(90,64,55,.2);transform:translateZ(45px);animation:homeFloat 7s ease-in-out infinite}.hero-art-disc span{font-size:150px;line-height:1;color:rgba(90,64,55,.65);font-style:italic}.hero-art-orbit{position:absolute;width:83%;height:34%;border:1px solid rgba(255,255,255,.8);border-radius:50%;transform:rotate(-28deg) translateZ(60px)}.orbit-two{width:95%;height:45%;transform:rotate(54deg);border-color:rgba(139,107,93,.3)}.hero-art-caption{position:absolute;bottom:22px;right:2%;display:flex;flex-direction:column;text-align:right;gap:3px}.hero-art-caption small{font-size:8px;letter-spacing:.2em}.hero-art-caption strong{font-size:32px;font-weight:400}.hero-star{position:absolute;font-style:normal;color:#fff;font-size:24px;animation:homeTwinkle 3s ease-in-out infinite}.star-a{top:16%;right:20%}.star-b{top:37%;left:4%;animation-delay:1s}.star-c{bottom:22%;right:13%;animation-delay:1.7s}.home-scroll-note{position:absolute;bottom:20px;left:36px;font-size:8px;letter-spacing:.2em;display:flex;align-items:center;gap:10px}.home-scroll-note span{height:1px;width:28px;background:${C.cacao}}
.home-category-section,.home-edit-section,.home-world-section{padding:0 22px;margin:0 auto 76px;max-width:1120px}.home-section-heading{margin:14px 0 28px}.home-section-heading h2{font-size:clamp(38px,6vw,62px);font-weight:300;line-height:1;margin:10px 0}.home-section-heading>p{font-size:12px;line-height:1.7;color:${C.cacao};max-width:420px}.home-category-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.home-category{position:relative;min-height:190px;border-radius:22px;padding:18px;text-align:left;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;transition:transform .35s,box-shadow .35s}.home-category:hover{transform:translateY(-6px);box-shadow:0 18px 36px rgba(90,64,55,.12)}.home-cat-skin{background:#ead6d1}.home-cat-hair{background:#e5d8c8}.home-cat-body{background:#e9e6dc}.home-cat-digital{background:#e3d2d1}.home-cat-number{font-size:9px;letter-spacing:.16em;opacity:.6}.home-cat-icon{position:absolute;right:14px;top:30px;transform:scale(1.25);filter:drop-shadow(0 8px 12px rgba(90,64,55,.12))}.home-cat-text{display:flex;flex-direction:column;gap:3px}.home-cat-text strong{font-size:25px;font-weight:400}.home-cat-text small{font-size:10px;opacity:.7}.home-cat-arrow{position:absolute;right:18px;bottom:20px;font-size:17px}
.home-section-heading.inline{display:flex;justify-content:space-between;align-items:end;gap:18px}.home-section-heading.inline .text-link{white-space:nowrap;margin-bottom:30px}.home-product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.home-ritual-panel{max-width:1080px;margin:0 auto 82px;padding:36px 54px;min-height:390px;border-radius:32px;background:#e9ddd2;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:36px;overflow:hidden}.ritual-panel-art{height:300px;position:relative;display:grid;place-items:center;transform-style:preserve-3d}.ritual-ring{position:absolute;width:78%;height:45%;border:1px solid rgba(139,107,93,.35);border-radius:50%;transform:rotate(-35deg)}.ring-b{width:88%;height:60%;transform:rotate(52deg);border-color:rgba(255,255,255,.9)}.ritual-stone{width:170px;height:170px;border-radius:44% 56% 63% 37% / 43% 42% 58% 57%;display:grid;place-items:center;background:radial-gradient(circle at 30% 24%,#fff,#d7b8ac 55%,#aa7d72);box-shadow:inset -15px -18px 25px rgba(90,64,55,.18),0 30px 45px rgba(90,64,55,.18);animation:homeFloat 8s ease-in-out infinite;transform:translateZ(50px)}.ritual-stone span{font-size:90px;color:rgba(90,64,55,.55);font-style:italic}.ritual-float{position:absolute;top:10%;right:20%;font-size:34px;color:#fff}.ritual-panel-copy h2{font-size:clamp(44px,6vw,66px);line-height:.92;font-weight:300;margin:18px 0}.ritual-panel-copy p{font-size:12px;line-height:1.8;max-width:390px;color:${C.cacao};margin-bottom:24px}
.home-world-grid{display:grid;grid-template-columns:1.15fr 1fr 1fr;gap:14px}.world-card{position:relative;text-align:left;min-height:360px;border-radius:24px;padding:18px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;transform-style:preserve-3d}.world-story{background:#d8c0b6}.world-digital{background:#e7d9ce}.world-glow{background:#d8d2c8}.world-card-tag{font-size:8px;letter-spacing:.2em;z-index:1}.world-card-art{flex:1;position:relative;display:grid;place-items:center;min-height:210px}.story-art{background:radial-gradient(ellipse at 50% 60%,rgba(255,255,255,.55),transparent 65%)}.story-art i{position:absolute;top:12%;right:16%;font-size:35px;color:#fff}.story-art b{font-size:44px;line-height:.9;text-align:center;font-weight:300}.digital-sheet{width:140px;height:185px;background:#fbf8f2;box-shadow:16px 20px 30px rgba(90,64,55,.18);padding:18px;display:flex;flex-direction:column;justify-content:space-between;transform:rotate(-7deg) translateZ(35px)}.digital-sheet small{font-size:7px;letter-spacing:.2em}.digital-sheet b{font-size:28px;line-height:.9;font-weight:400}.digital-sheet i{font-size:20px;text-align:right}.glow-orb{width:155px;height:155px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 30% 25%,#fff,#dfc6b8 55%,#aa8276);box-shadow:inset -14px -16px 25px rgba(90,64,55,.16),0 25px 35px rgba(90,64,55,.15);font:italic 85px 'Cormorant Garamond';color:rgba(90,64,55,.55);animation:homeFloat 7s ease-in-out infinite}.glow-art>i{position:absolute;right:16%;top:18%;font-size:30px;color:#fff}.world-card-bottom{display:flex;flex-direction:column;gap:7px;z-index:1}.world-card-bottom strong{font-size:24px;font-weight:400}.world-card-bottom small{font-size:9px;letter-spacing:.08em}
.home-quote{position:relative;margin:0 22px 76px;padding:70px 20px;text-align:center;border-radius:30px;background:linear-gradient(130deg,#eee4db,#e5d0ca);overflow:hidden}.quote-mark{font-size:100px;line-height:.6;color:${C.nude};display:block}.home-quote p{font-size:clamp(28px,5vw,46px);line-height:1.15;font-weight:300;margin:16px auto 20px;position:relative;z-index:1}.home-quote p em{color:${C.cacao}}.home-quote small{font-size:8px;letter-spacing:.22em}.quote-orbit{position:absolute;width:320px;height:100px;border:1px solid rgba(139,107,93,.18);border-radius:50%;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-20deg)}
.home-newsletter-wrap{max-width:720px;margin:0 auto 50px;padding:55px 30px;text-align:center;background:#f4eee8;border-radius:30px}.home-newsletter-wrap h2{font-size:58px;line-height:.9;font-weight:300;margin:16px 0}.home-newsletter-wrap>p{font-size:12px;line-height:1.7;color:${C.cacao};max-width:380px;margin:0 auto 20px}
@keyframes homeFloat{0%,100%{transform:translateY(0) translateZ(35px) rotate(-4deg)}50%{transform:translateY(-14px) translateZ(55px) rotate(3deg)}}@keyframes homePulse{0%,100%{transform:scale(.92);opacity:.65}50%{transform:scale(1.08);opacity:1}}@keyframes homeTwinkle{0%,100%{opacity:.45;transform:scale(.8) rotate(0)}50%{opacity:1;transform:scale(1.2) rotate(20deg)}}
@media(min-width:900px){.home-redesign{padding:0 24px}.home-hero-v2{max-width:1120px;margin:16px auto 86px;padding:70px 70px}.home-category-section,.home-edit-section,.home-world-section{padding:0 8px}.home-quote{max-width:1080px;margin-left:auto;margin-right:auto}}
@media(max-width:700px){.home-hero-v2{min-height:0;margin:8px 0 54px;padding:42px 24px 48px;grid-template-columns:1fr;gap:0;border-radius:28px}.home-hero-copy h1{font-size:76px;margin:22px 0 18px}.home-hero-copy>p{font-size:12px;max-width:290px}.home-proof{margin-top:30px}.home-hero-art{height:290px;margin-top:8px;max-width:340px}.hero-art-disc{width:54%}.hero-art-disc span{font-size:105px}.hero-art-caption strong{font-size:26px}.home-scroll-note{left:24px;bottom:17px}.home-category-section,.home-edit-section,.home-world-section{padding:0 4px;margin-bottom:58px}.home-category-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.home-category{min-height:158px;padding:14px;border-radius:18px}.home-cat-text strong{font-size:22px}.home-product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.home-section-heading.inline{align-items:start}.home-section-heading.inline .text-link{font-size:9px;margin-top:12px}.home-ritual-panel{margin:0 2px 60px;padding:26px 22px;grid-template-columns:1fr;gap:12px}.ritual-panel-art{height:220px;order:2}.ritual-panel-copy h2{font-size:52px}.home-world-grid{grid-template-columns:1fr 1fr;gap:10px}.world-card{min-height:300px;padding:14px;border-radius:19px}.world-story{grid-column:span 2;min-height:330px}.world-card-bottom strong{font-size:21px}.digital-sheet{width:120px;height:160px}.digital-sheet b{font-size:24px}.glow-orb{width:125px;height:125px}.home-quote{margin:0 2px 58px;padding:55px 16px}.home-newsletter-wrap{padding:42px 18px;margin:0 2px 35px}.home-newsletter-wrap h2{font-size:48px}}
@media(prefers-reduced-motion:reduce){.hero-art-glow,.hero-art-disc,.hero-star,.ritual-stone,.glow-orb{animation:none}}
`;

const Ico = ({ d, s = 22 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const I = {
  home: "M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z",
  book: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6",
  bag: "M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  heart: "M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z",
};

/* Icônes 3D : glyphes pleins en dégradé + reflet brillant + ombre portée */
const G = {
  home: { d: "M12 2.8l9 7.4V20a1.2 1.2 0 01-1.2 1.2h-5.3v-6h-5v6H4.2A1.2 1.2 0 013 20v-9.8z", g: [C.rose, C.nude, C.choc] },
  book: { d: "M5 3.5A1.5 1.5 0 016.5 2H18a2 2 0 012 2v17H7a2 2 0 01-2-2z", g: [C.sand, C.cacao, C.choc] },
  spark: { d: "M12 1.5c1.1 5.6 3.1 7.7 9 9-5.9 1.3-7.9 3.4-9 11-1.1-7.6-3.1-9.7-9-11 5.9-1.3 7.9-3.4 9-9z", g: [C.white, C.rose, C.nude] },
  bag: { d: "M4.5 8h15l-1.3 12.4a1.5 1.5 0 01-1.5 1.3H7.3a1.5 1.5 0 01-1.5-1.3zM8.5 8V6.5a3.5 3.5 0 017 0V8h-2V6.5a1.5 1.5 0 00-3 0V8z", g: [C.rose, C.cacao, C.choc] },
  user: { d: "M12 12.5a5 5 0 100-10 5 5 0 000 10zM3 21.5c0-4.6 4-7.5 9-7.5s9 2.9 9 7.5z", g: [C.sand, C.nude, C.cacao] },
  heart: { d: "M12 21s-9-5.3-9-12a5 5 0 019-3 5 5 0 019 3c0 6.7-9 12-9 12z", g: [C.rose, C.nude, "#A8706B"] },
  drop: { d: "M12 2c4.5 5.6 7 9 7 12.5a7 7 0 01-14 0C5 11 7.5 7.6 12 2z", g: [C.white, C.rose, C.nude] },
  leaf: { d: "M4 20C4 9.5 10.5 3.5 21 3.5 21 14 15 20 4 20z", g: [C.sand, C.cacao, C.choc] },
  moon: { d: "M15 2.5A9.5 9.5 0 1021.5 15 7.5 7.5 0 0115 2.5z", g: [C.white, C.sand, C.cacao] },
  wave: { d: "M3 9c3-4 6 3 9-1s6 3 9-1v5c-3 4-6-3-9 1s-6-3-9 1zM3 17c3-4 6 3 9-1s6 3 9-1v4H3z", g: [C.rose, C.nude, C.choc] },
  box: { d: "M12 2l9 4.5v11L12 22l-9-4.5v-11zM12 11.5L3.8 7.2M12 11.5l8.2-4.3M12 11.5V21", g: [C.sand, C.cacao, C.choc] },
  arrow: { d: "M5 12h14M13 6l6 6-6 6", g: [C.rose, C.nude, C.choc] },
};
function Ico3D({ k, s = 26 }) {
  const icon = G[k] || G.spark;
  const { d, g } = icon;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" style={{ filter: `drop-shadow(0 3px 3px rgba(90,64,55,.35))`, overflow: "visible" }} aria-hidden="true">
      <defs>
        <linearGradient id={`b-${k}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={g[0]} /><stop offset=".55" stopColor={g[1]} /><stop offset="1" stopColor={g[2]} /></linearGradient>
        <linearGradient id={`h-${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <path d={d} fill={`url(#b-${k})`} fillRule="evenodd" stroke={g[2]} strokeOpacity=".25" strokeWidth=".6" />
      <path d={d} fill={`url(#h-${k})`} fillRule="evenodd" />
    </svg>
  );
}
const Tile = ({ k, bg = C.cream, s = 30 }) => (
  <span className="tile3d" style={{ background: `linear-gradient(150deg,#fff,${bg})` }}><Ico3D k={k} s={s} /></span>
);

function Bottle({ shape, tone }) {
  const body = { pump: [54, 96, 14], dropper: [50, 70, 12], jar: [86, 52, 12], book: [80, 104, 6] }[shape];
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      {shape !== "book" && <div style={{ width: shape === "jar" ? 92 : 22, height: shape === "jar" ? 18 : 22, background: C.choc, borderRadius: shape === "dropper" ? "11px 11px 3px 3px" : 4 }} />}
      <div className="serif" style={{ width: body[0], height: body[1], borderRadius: body[2], background: `linear-gradient(160deg,${C.white},${tone[0]})`, boxShadow: "inset -6px 0 12px rgba(90,64,55,.12)", display: "grid", placeItems: "center", fontSize: 22, color: C.choc }}>L</div>
    </div>
  );
}


function Auth({ onClose }) {
  const [mode, setMode] = useState("in");
  const [f, setF] = useState({ name: "", email: "", pw: "", agree: false });
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const strength = [/.{8,}/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((x) => x.test(f.pw)).length;
  const run = async (kind) => {
    setMsg("");
    if (kind !== "google" && kind !== "apple" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return setMsg("Enter a valid email address.");
    if (kind === "in" && !f.pw) return setMsg("Enter your password.");
    if (kind === "up" && (!f.name.trim() || strength < 3)) return setMsg(!f.name.trim() ? "Add your first name." : "Use 8+ characters with a capital letter and a number.");
    if (kind === "up" && !f.agree) return setMsg("Accept the terms and privacy policy to create your account.");
    setBusy(true);
    try { await authCall(kind, f); onClose(); }
    catch (error) { setMsg(error?.message || "We could not complete this request. Please try again."); }
    setBusy(false);
  };
  const up = mode === "up";
  return (
    <div className="auth" role="dialog" aria-label="Sign in to LURANIA">
      <div className="ahero">
        <div className="glow" style={{ opacity: 0.55 }} /><div className="moon" style={{ top: 40, width: 110, height: 110, marginLeft: -55 }} />
        <button onClick={onClose} aria-label="Close" style={{ position: "absolute", top: 18, left: 18, color: C.white, fontSize: 22 }}>✕</button>
        <div style={{ position: "relative", textAlign: "center", marginTop: 90 }}>
          <div className="serif" style={{ fontSize: 30, letterSpacing: ".42em", marginRight: "-.42em" }}>LURANIA</div>
          <small style={{ opacity: 0.85 }}>{up ? "Begin your ritual" : "Welcome back"}</small>
        </div>
      </div>
      <div className="seg"><i style={{ left: up ? "50%" : "5px" }} />
        <button onClick={() => { setMode("in"); setMsg(""); }}>Sign in</button><button onClick={() => { setMode("up"); setMsg(""); }}>Create account</button></div>
      <form className="pad" style={{ paddingTop: 18, paddingBottom: 40 }} onSubmit={(e) => { e.preventDefault(); run(mode); }} noValidate>
        {up && <label className="fl"><input placeholder=" " value={f.name} onChange={set("name")} autoComplete="given-name" /><span>First name</span></label>}
        <label className="fl"><input type="email" placeholder=" " value={f.email} onChange={set("email")} autoComplete="email" /><span>Email</span></label>
        <label className="fl"><input type={show ? "text" : "password"} placeholder=" " value={f.pw} onChange={set("pw")} autoComplete={up ? "new-password" : "current-password"} /><span>Password</span>
          <button type="button" className="eye" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></label>
        {up && <div className="meter" aria-label={`Password strength ${strength} of 4`}>{[0, 1, 2, 3].map((i) => <b key={i} style={{ background: i < strength ? [C.nude, C.nude, C.cacao, C.choc][strength - 1] : undefined }} />)}</div>}
        {!up && <div style={{ textAlign: "right", marginTop: 10 }}><button type="button" style={{ fontSize: 14, color: C.cacao }} onClick={() => run("reset")}>Forgot password?</button></div>}
        {up && <label style={{ display: "flex", gap: 10, fontSize: 13, marginTop: 14, color: C.cacao }}><input type="checkbox" checked={f.agree} onChange={set("agree")} />I accept the Terms and the Privacy Policy.</label>}
        {msg && <p className="err" role="alert">{msg}</p>}
        <button className="btn dark" style={{ width: "100%", marginTop: 18 }} disabled={busy}>{busy ? "Please wait…" : up ? "Create my account" : "Sign in"}</button>
        {!up && <button type="button" className="btn" style={{ width: "100%", marginTop: 10, border: `1px solid ${C.sand}` }} onClick={() => run("magic")}>Email me a sign-in link</button>}
        <p style={{ textAlign: "center", fontSize: 13, color: C.cacao, margin: "22px 0 12px" }}>or continue with</p>
        <div className="soc"><button type="button" onClick={() => run("google")}>Google</button><button type="button" onClick={() => run("apple")}>Apple</button></div>
      </form>
    </div>
  );
}

/* Glow Diary : état local. À brancher sur la table routine_logs (Supabase). */
const dkey = (d) => d.toISOString().slice(0, 10);
function Diary({ steps, log, setLog }) {
  const today = new Date(), k = dkey(today), done = log[k] || [];
  const toggle = (st) => setLog({ ...log, [k]: done.includes(st) ? done.filter((x) => x !== st) : [...done, st] });
  let streak = 0; for (let d = new Date(today); (log[dkey(d)] || []).length >= steps.length; d.setDate(d.getDate() - 1)) streak++;
  const y = today.getFullYear(), m = today.getMonth(), first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  return (
    <div className="rc" style={{ marginTop: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}><Tile k="moon" bg={C.rose} />
        <div style={{ flex: 1 }}><div className="serif" style={{ fontSize: 26 }}>Glow diary</div><small style={{ color: C.cacao }}>{done.length}/{steps.length} steps today</small></div>
        <div style={{ textAlign: "center" }}><div className="serif" style={{ fontSize: 34, lineHeight: 1 }}>{streak}</div><small>day streak</small></div></div>
      {steps.map((st) => <button key={st} className={`chk ${done.includes(st) ? "on" : ""}`} onClick={() => toggle(st)}><i>{done.includes(st) ? "✓" : ""}</i>{st}</button>)}
      <div className="cal">{Array.from({ length: first }, (_, i) => <b key={"e" + i} />)}
        {Array.from({ length: days }, (_, i) => { const dk = dkey(new Date(Date.UTC(y, m, i + 1))), r = Math.min(1, (log[dk] || []).length / steps.length);
          return <span key={i} className={i + 1 === today.getDate() ? "today" : ""} style={{ background: r ? `linear-gradient(to top,${C.nude} ${r * 100}%,${C.white} ${r * 100}%)` : undefined, color: r === 1 ? C.white : undefined }}>{i + 1}</span>; })}</div>
    </div>
  );
}

/* Partage : génère une image story 1080×1920 de la routine. */
async function shareRitual(title, lines) {
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1080, 1920); g.addColorStop(0, C.rose); g.addColorStop(0.5, C.nude); g.addColorStop(1, C.choc); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
  x.fillStyle = "rgba(252,250,247,.92)"; x.beginPath(); x.moveTo(140, 1700); x.lineTo(140, 640); x.arc(540, 640, 400, Math.PI, 0); x.lineTo(940, 1700); x.closePath(); x.fill();
  x.fillStyle = C.choc; x.textAlign = "center"; x.font = "500 64px Georgia"; x.fillText("L U R A N I A", 540, 160);
  x.font = "italic 300 74px Georgia"; x.fillText(title, 540, 700);
  x.font = "300 44px sans-serif"; lines.forEach((l, i) => x.fillText(`${i + 1}. ${l}`, 540, 860 + i * 90));
  x.font = "300 38px sans-serif"; x.fillText("Your skin. Your ritual. Your glow.", 540, 1600);
  const blob = await new Promise((res) => c.toBlob(res, "image/png")); const file = new File([blob], "my-lurania-ritual.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "My LURANIA ritual" }); return "shared"; }
  const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = file.name; a.click(); URL.revokeObjectURL(u); return "downloaded";
}

/* Shop the article */
function Reader({ a, onClose, add, addAll, toRoutine }) {
  const items = PRODUCTS.filter((p) => a.products.includes(p.id)), sum = items.reduce((t, p) => t + p.price, 0);
  return (
    <div className="auth" role="dialog" aria-label={a.title}>
      <div className="feat" style={{ borderRadius: "0 0 40px 40px", height: 360, background: `linear-gradient(200deg,${a.tone[0]},${a.tone[1]})` }}>
        <div className="glow" style={{ opacity: 0.3 }} />
        <button onClick={onClose} aria-label="Close" style={{ position: "absolute", top: 18, left: 18, color: C.white, fontSize: 22 }}>✕</button>
        <small style={{ position: "relative", opacity: 0.85 }}>{a.cat}, {a.read}</small><h3 className="serif">{a.title}</h3></div>
      <div className="pad" style={{ paddingBottom: 60 }}>
        {a.body.map((t, i) => <div className="step" key={i} style={i ? null : { borderTop: 0, marginTop: 14 }}><b className="serif" style={{ fontSize: 24 }}>{i + 1}</b><p style={{ margin: 0, fontSize: 18, lineHeight: 1.55 }}>{t}</p></div>)}
        <div className="h2"><h2 className="serif" style={{ fontSize: 28 }}>Shop the article</h2><small>{items.length} products</small></div>
        {items.map((p) => <div className="li" key={p.id}><span className="th" style={{ background: `linear-gradient(170deg,${p.tone[0]},${p.tone[1]})` }} />
          <div style={{ flex: 1 }}><small style={{ color: C.cacao }}>{p.brand}</small><div>{p.name}</div><b>€{p.price}</b></div><button className="add" onClick={(e) => { e.stopPropagation(); add(p); }}>+</button></div>)}
        <button className="btn dark" style={{ width: "100%", marginTop: 16 }} onClick={() => addAll(items)}>Add all to bag, €{sum}</button>
        <button className="btn" style={{ width: "100%", marginTop: 10, border: `1px solid ${C.sand}` }} onClick={toRoutine}>Make it my routine</button>
      </div>
    </div>
  );
}

/* Inspirés de Magic UI (Number Ticker), Aceternity (3D Card), React Bits (Split Text) — réécrits sans dépendance. */
function Ticker({ n }) {
  const [v, setV] = useState(0);
  useEffect(() => { let raf, t0; const from = v; const step = (t) => { t0 ??= t; const p = Math.min(1, (t - t0) / 700); setV(Math.round(from + (n - from) * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf); }, [n]);
  return <>{v}</>;
}
const tilt = {
  onPointerMove: (e) => { const el = e.currentTarget, b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    el.style.transform = `perspective(700px) rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 12}deg) scale(1.02)`; el.style.setProperty("--x", x * 100 + "%"); el.style.setProperty("--y", y * 100 + "%"); },
  onPointerLeave: (e) => { e.currentTarget.style.transform = ""; },
};
const PROMISES = [["drop", "Rituals for every skin and hair texture"], ["box", "Partner brands, clearly labelled"], ["book", "Digital guides and planners"], ["spark", "Routines built from real product data"], ["bag", "Delivery zones shown before checkout"]];

/* PWA : installation + notifications */
let installEvt = null;
if (typeof window !== "undefined") window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; });
function AppCard({ flash }) {
  const can = typeof Notification !== "undefined";
  const [perm, setPerm] = useState(can ? Notification.permission : "unsupported");
  const ios = /iphone|ipad/i.test(navigator.userAgent), standalone = typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches;
  const install = async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; flash(r.outcome === "accepted" ? "LURANIA installed" : "Installation cancelled"); }
    else flash(ios ? "Tap Share, then Add to Home Screen" : "Use your browser menu: Install app");
  };
  const notify = async () => {
    if (!can) return flash(ios && !standalone ? "Add LURANIA to your Home Screen first" : "Notifications aren't supported here");
    const p = await Notification.requestPermission(); setPerm(p);
    if (p !== "granted") return flash("Notifications blocked. You can allow them in your browser settings.");
    const reg = await navigator.serviceWorker?.getRegistration();
    const opts = { body: "Notifications are on. We'll remind you of your ritual.", icon: "/icon-192.png" };
    reg ? reg.showNotification("LURANIA", opts) : new Notification("LURANIA", opts);
  };
  return (
    <div className="rc" style={{ marginTop: 14 }}>
      {[["box", "Install the app", standalone ? "Installed on this device" : "Open LURANIA from your home screen", install, standalone],
        ["spark", "Ritual reminders", perm === "granted" ? "On for this device" : "Get a gentle nudge for your routine", notify, perm === "granted"]].map(([k, t, d, fn, ok]) => (
        <button key={t} className="li" onClick={fn} disabled={ok} style={{ marginTop: 0, marginBottom: 10 }}>
          <Tile k={k} bg={C.rose} s={26} /><span style={{ flex: 1 }}>{t}<br /><small style={{ color: C.cacao }}>{d}</small></span><span style={{ color: C.cacao }}>{ok ? "✓" : "›"}</span></button>))}
    </div>
  );
}

function createVisitorId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch {}
  return "xxxxxxxxyxxx4xxxyxxxxxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 3 | 8)).toString(16);
  });
}

export default function LuraniaApp() {
  const [tab, setTab] = useState("home");
  const [favs, setFavs] = useState(new Set());
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [cat, setCat] = useState("All");
  const [ans, setAns] = useState([]);
  const [detail, setDetail] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [art, setArt] = useState(null);
  const [log, setLog] = useState({});
  const [mini, setMini] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [user, setUser] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({ name: "", email: "", address: "", city: "", country: "Benin", phone: "" });
  const [delivery, setDelivery] = useState("standard");
  const [productQty, setProductQty] = useState(1);
  const [catalogue, setCatalogue] = useState(PRODUCTS);
  const [locationChoice, setLocationChoice] = useState(() => { try { return sessionStorage.getItem("lurania-location-consent") === "yes"; } catch { return false; } });
  const [visitorId] = useState(() => {
    try {
      let id = sessionStorage.getItem("lurania-visitor-id");
      if (!id) { id = createVisitorId(); sessionStorage.setItem("lurania-visitor-id", id); }
      return id;
    } catch { return createVisitorId(); }
  });

  useEffect(() => { const on = () => setMini(window.scrollY > 60); window.addEventListener("scroll", on, { passive: true }); return () => window.removeEventListener("scroll", on); }, []);
  useEffect(() => { const onKey = (e) => e.key === "Escape" && setMenuOpen(false); window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, []);
  useEffect(() => {
    const elements = document.querySelectorAll(".reveal");
    if (typeof IntersectionObserver === "undefined") {
      elements.forEach((el) => el.classList.add("in"));
      return;
    }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add("in"); }), { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [tab, catalogue.length]);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    loadActiveProducts().then((rows) => { if (active && rows.length) setCatalogue(rows); }).catch((error) => console.warn("LURANIA catalogue unavailable:", error.message));
    getCurrentUser().then((current) => { if (active) setUser(current); }).catch(() => {});
    const { data: { subscription } } = watchAuth((current) => { if (active) setUser(current); });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true, timer;
    const send = async () => {
      let location = { location_consent: false };
      if (locationChoice && navigator.geolocation) {
        try {
          const pos = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 5000, maximumAge: 300000 }));
          const lat = Math.round(pos.coords.latitude * 100) / 100, lng = Math.round(pos.coords.longitude * 100) / 100;
          location = { location_consent: true, latitude: lat, longitude: lng };
        } catch { location = { location_consent: false }; }
      }
      if (!active) return;
      try { await trackStorefrontPresence({ visitor_id: visitorId, current_page: window.location.pathname + "#" + tab, ...location }); }
      catch (error) { console.warn("Live analytics unavailable:", error.message); }
    };
    send(); timer = window.setInterval(send, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [locationChoice, visitorId, tab]);
  useEffect(() => {
    if (!user || !isSupabaseConfigured) { setFavs(new Set()); return; }
    let active = true;
    loadUserFavorites().then((ids) => { if (active) setFavs(new Set(ids)); }).catch((error) => console.warn("LURANIA favourites unavailable:", error.message));
    return () => { active = false; };
  }, [user?.id]);

  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 1800); };
  const add = (p) => { setCart((c) => [...c, p]); flash(`${p.name} added to your bag`); };
  const toggleFav = async (id) => {
    const wasSaved = favs.has(id);
    setFavs((current) => { const next = new Set(current); wasSaved ? next.delete(id) : next.add(id); return next; });
    if (!user || typeof id !== "string") return;
    try { if (wasSaved) await removeFavorite(id); else await addFavorite(id, user.id); }
    catch (error) {
      setFavs((current) => { const next = new Set(current); wasSaved ? next.add(id) : next.delete(id); return next; });
      flash(error?.message || "Could not sync this favourite.");
    }
  };
  const diarySteps = ans.length >= QUIZ.length && catalogue.some((p) => p.cat === ans[0]) ? catalogue.filter((p) => p.cat === ans[0]).map((p) => p.name) : ["Cleanse", "Treat", "Moisturize", "Five quiet minutes"];
  const total = cart.reduce((s, p) => s + p.price, 0);
  const shown = useMemo(() => catalogue.filter((p) => (cat === "All" || p.cat === cat) && (!searchTerm.trim() || `${p.name} ${p.brand} ${p.cat}`.toLowerCase().includes(searchTerm.trim().toLowerCase()))), [cat, catalogue, searchTerm]);

  const Card = ({ p }) => (
    <div className="pc tilt" {...tilt} style={{ position: "relative", cursor: "pointer" }} onClick={() => { setSelectedProduct(p); setProductQty(1); }}>
      <span className="gl" />
      <div className="pimg" style={{ background: `linear-gradient(170deg,${p.tone[0]},${p.tone[1]}55)` }}>
        <button className="fav" aria-label="Save to favorites" onClick={(e) => { e.stopPropagation(); toggleFav(p.id); }} style={{ color: favs.has(p.id) ? C.nude : C.cacao }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={favs.has(p.id) ? C.nude : "none"} stroke="currentColor" strokeWidth="1.6"><path d={I.heart} /></svg>
        </button>
        {p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" style={{ width: "78%", height: "78%", objectFit: "contain", borderRadius: 14 }} /> : <Bottle shape={p.shape} tone={p.tone} />}
      </div>
      <div className="b">
        <div className="brand">{p.brand}</div>
        <div className="pname">{p.name}</div>
        <div className="pfoot"><span className="price">€{p.price}</span><button className="add" aria-label={`Add ${p.name} to bag`} onClick={() => add(p)}>+</button></div>
      </div>
    </div>
  );

  const Articles = () => (
    <div className="scroll">
      {ARTICLES.map((a) => (
        <button key={a.id} className="ac" onClick={() => setArt(a)} style={{ textAlign: "left", background: `linear-gradient(200deg,${a.tone[0]},${a.tone[1]})` }}>
          <small style={{ opacity: 0.8 }}>{a.cat}, {a.read}</small>
          <h3 className="serif">{a.title}</h3>
        </button>
      ))}
    </div>
  );

  const Routine = () => {
    const step = ans.length, done = step >= QUIZ.length;
    const picks = catalogue.filter((p) => p.cat === ans[0]);
    const sum = picks.reduce((t, p) => t + p.price, 0);
    const download = () => {
      const txt = `LURANIA — My ritual\n${ans.join(", ")}${detail ? ", " + detail : ""}\n\n` + picks.map((p, i) => `${i + 1}. ${p.name} (${p.brand}) €${p.price}`).join("\n");
      const u = URL.createObjectURL(new Blob([txt], { type: "text/plain" })); const l = document.createElement("a"); l.href = u; l.download = "lurania-ritual.txt"; l.click(); URL.revokeObjectURL(u);
    };
    return (
      <div className="rc">
        {!done ? (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <small style={{ color: C.cacao }}>Step {step + 1} of {QUIZ.length}</small>
              {step > 0 && <button onClick={() => setAns(ans.slice(0, -1))} style={{ color: C.cacao, fontSize: 14 }}>‹ Back</button>}
            </div>
            <div className="bar"><i style={{ width: `${((step + 1) / QUIZ.length) * 100}%` }} /></div>
            <h3 className="serif" style={{ fontSize: 30, fontWeight: 300, margin: "14px 0 4px" }}>{QUIZ[step].q}</h3>
            {QUIZ[step].o.map(([o, k]) => <button key={o} className="qo" onClick={() => setAns([...ans, o])}><Tile k={k} bg={C.rose} s={24} />{o}</button>)}
            {step === 1 && DETAILS[ans[0]] && (
              <><p style={{ margin: "18px 0 0", fontSize: 14, color: C.cacao }}>Optional: your {ans[0] === "Skincare" ? "skin type" : "hair texture"}</p>
                <div className="qg">{DETAILS[ans[0]].map((d) => <button key={d} className={detail === d ? "on" : ""} onClick={() => setDetail(detail === d ? "" : d)}>{d}</button>)}</div></>
            )}
          </>
        ) : (
          <>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}><Tile k="spark" bg={C.rose} />
              <div><h3 className="serif" style={{ fontSize: 30, fontWeight: 300, margin: 0 }}>Your {ans[1].toLowerCase()} ritual</h3>
                <small style={{ color: C.cacao }}>{[...ans, detail].filter(Boolean).join(", ")}</small></div></div>
            {picks.map((p, i) => (
              <div className="step" key={p.id}><b>{i + 1}</b><div style={{ flex: 1 }}>{p.name}<br /><small style={{ color: C.cacao }}>{p.brand}, €{p.price}</small></div><button className="add" onClick={() => add(p)}>+</button></div>
            ))}
            {picks.length === 0 ? <p>No product matches this category in the catalogue yet.</p> : <div className="step"><b style={{ flex: 1 }}>Estimated total</b><b>€{sum}</b></div>}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16 }}>
              <button className="btn dark" disabled={!picks.length} onClick={() => { setCart((c) => [...c, ...picks]); flash("Ritual added to your bag"); }}>Add all to bag</button>
              <button className="btn" style={{ border: `1px solid ${C.choc}` }} onClick={download}>Download</button>
              <button className="btn" style={{ gridColumn: "1 / -1", background: C.rose }} onClick={() => shareRitual(`My ${ans[1].toLowerCase()} ritual`, picks.map((p) => p.name)).then((r) => flash(r === "shared" ? "Ritual shared" : "Story image downloaded")).catch(() => {})}>Share as a story</button>
              <button className="btn" style={{ border: `1px solid ${C.sand}` }} onClick={() => setAuthOpen(true)}>Save ritual</button>
              <button className="btn" style={{ border: `1px solid ${C.sand}` }} onClick={() => { setAns([]); setDetail(""); }}>Start again</button>
            </div>
          </>
        )}
      </div>
    );
  };

  const Newsletter = () => {
    const [email, setEmail] = useState(""), [ok, setOk] = useState(false), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
    const submit = async (e) => {
      e.preventDefault();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setMsg("Enter a valid email address, like name@example.com.");
      if (!ok) return setMsg("Tick the box to agree to receive our emails.");
      setBusy(true); setMsg("");
      try { await subscribeNewsletter(email); setMsg("Subscribed. Check your inbox to confirm."); setEmail(""); }
      catch (error) { setMsg(error?.message || "We could not save your subscription. Please try again."); }
      setBusy(false);
    };
    return (
      <form className="nl" onSubmit={submit} noValidate>
        <span className="beam" />
        <div className="glow" style={{ opacity: 0.3 }} />
        <div style={{ position: "relative" }}>
          <Tile k="spark" bg={C.rose} />
          <h3 className="serif" style={{ fontSize: 32, fontWeight: 300, margin: "16px 0 6px" }}>A little glow in your inbox.</h3>
          <p style={{ margin: 0, opacity: 0.85 }}>One letter a week: new rituals, stories and first access to the LURANIA collection.</p>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" aria-label="Email address" />
          <label><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />I agree to receive LURANIA emails. Unsubscribe anytime.</label>
          <button className="btn" style={{ width: "100%" }} disabled={busy}>{busy ? "Subscribing…" : "Subscribe"}</button>
          {msg && <p role="status" style={{ fontSize: 14, margin: "12px 0 0" }}>{msg}</p>}
        </div>
      </form>
    );
  };

  const tabs = [["home", "Home", "home"], ["discover", "Discover", "book"], ["routine", "Routine", "spark"], ["shop", "Shop", "bag"], ["glow", "My glow", "user"]];

  return (
    <div className="lu">
      <style>{css}</style>
      <header className={`top ${mini ? "mini" : ""}`}>
        <button className={`ib menu-trigger ${menuOpen ? "open" : ""}`} aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
          <span className="menu-lines"><i /><i /><i /></span>
        </button>
        <button className="lg serif" aria-label="LURANIA home" onClick={() => { setMenuOpen(false); setTab("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <span className="mono">L</span>
          <span className="word logo">{"URANIA".split("").map((c, i) => <span key={i} style={{ animationDelay: `${0.15 + i * 0.07}s` }}>{c}</span>)}</span>
        </button>
        <button className="ib" aria-label="Open bag" onClick={() => setCartOpen(true)}><Ico3D k="bag" />{cart.length > 0 && <span className="dot">{cart.length}</span>}</button>
      </header>

      {menuOpen && (
        <div className="menu-backdrop" onClick={() => setMenuOpen(false)}>
          <aside className="menu-panel" onClick={(e) => e.stopPropagation()} aria-label="LURANIA menu">
            <div className="menu-head"><div className="menu-brand">LURANIA</div><button className="menu-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">✕</button></div>
            <div className="menu-hero"><div className="orb" /><h3>Your ritual, redesigned.</h3><p>Discover products, build routines and keep your glow in one place.</p></div>
            <label className="menu-search"><span>⌕</span><input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { setMenuOpen(false); setTab("shop"); window.scrollTo({ top: 0, behavior: "smooth" }); } }} placeholder="Search products…" /></label>
            <div className="menu-section">Explore</div>
            {[["home","Home","Start with LURANIA"],["discover","Discover","Stories, guides & inspiration"],["shop","Shop","The LURANIA selection"],["routine","Routine","Build your ritual"],["glow","My glow","Profile, favourites & settings"]].map(([k,l,d]) => (
              <button key={k} className="menu-link" onClick={() => { setMenuOpen(false); setTab(k); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                <span className="mi"><Ico3D k={k === "discover" ? "book" : k === "routine" ? "spark" : k === "shop" ? "bag" : k === "glow" ? "user" : "home"} s={24} /></span><span><strong>{l}</strong><small>{d}</small></span><span style={{ marginLeft: "auto", color: C.cacao }}>›</span>
              </button>
            ))}
            <div className="menu-section">Quick access</div>
            <button className="menu-link" onClick={() => { setMenuOpen(false); setTab("glow"); window.scrollTo({ top: 0, behavior: "smooth" }); }}><span className="mi"><Ico3D k="heart" s={24} /></span><span><strong>Saved favourites</strong><small>{favs.size} saved product{favs.size === 1 ? "" : "s"}</small></span><span style={{ marginLeft: "auto", color: C.cacao }}>›</span></button>
            <button className="menu-link" onClick={() => { setMenuOpen(false); setCartOpen(true); }}><span className="mi"><Ico3D k="bag" s={24} /></span><span><strong>Your bag</strong><small>{cart.length} item{cart.length === 1 ? "" : "s"}</small></span><span style={{ marginLeft: "auto", color: C.cacao }}>›</span></button>
          </aside>
        </div>
      )}

      <main className="pad">
        {tab === "home" && (
          <div className="home-redesign">
            <section className="home-hero-v2 reveal">
              <div className="home-hero-copy">
                <span className="eyebrow">THE ART OF EVERYDAY GLOW</span>
                <h1 className="serif">Beauty is a<br/><em>feeling.</em></h1>
                <p>A considered space for beauty, rituals and the little things that make you feel like you.</p>
                <div className="row home-hero-actions">
                  <button className="btn shim" onClick={() => setTab("shop")}>Explore the shop <Ico3D k="arrow" s={16}/></button>
                  <button className="text-link" onClick={() => setTab("routine")}>Build your ritual <span>↗</span></button>
                </div>
                <div className="home-proof"><span>✳</span><small>Curated beauty · Personal rituals · Digital essentials</small></div>
              </div>
              <div className="home-hero-art tilt" {...tilt}>
                <div className="hero-art-glow" />
                <div className="hero-art-orbit orbit-one" /><div className="hero-art-orbit orbit-two" />
                <div className="hero-art-disc"><span className="serif">L</span></div>
                <div className="hero-art-caption"><small>YOUR SPACE TO</small><strong className="serif">Bloom softly.</strong></div>
                <i className="hero-star star-a">✳</i><i className="hero-star star-b">✧</i><i className="hero-star star-c">✦</i>
              </div>
              <div className="home-scroll-note"><span/> SCROLL TO EXPLORE</div>
            </section>

            <section className="home-category-section reveal">
              <div className="section-kicker">A WORLD OF LITTLE RITUALS</div>
              <div className="home-section-heading"><h2 className="serif">Find your <em>feeling.</em></h2><p>Explore the categories that make your everyday feel a little more special.</p></div>
              <div className="home-category-grid">
                {[
                  {name:"Skincare",sub:"Care for your skin",icon:"drop",bg:"skin"},
                  {name:"Haircare",sub:"Love every texture",icon:"wave",bg:"hair"},
                  {name:"Bodycare",sub:"Slow down & soften",icon:"leaf",bg:"body"},
                  {name:"Digital",sub:"Plan your next chapter",icon:"book",bg:"digital"}
                ].map((item,i)=><button className={"home-category home-cat-"+item.bg} key={item.name} onClick={()=>{setCat(item.name);setTab("shop");}}>
                  <span className="home-cat-number">0{i+1}</span><span className="home-cat-icon"><Tile k={item.icon} bg={C.white} s={25}/></span>
                  <span className="home-cat-text"><strong className="serif">{item.name}</strong><small>{item.sub}</small></span><span className="home-cat-arrow">↗</span>
                </button>)}
              </div>
            </section>

            <section className="home-edit-section reveal">
              <div className="home-section-heading inline"><div><div className="section-kicker">THE LURANIA EDIT</div><h2 className="serif">A few <em>favourites.</em></h2></div><button className="text-link" onClick={()=>setTab("shop")}>View all products <span>↗</span></button></div>
              <div className="home-product-grid">{catalogue.slice(0,4).map(p=><Card key={p.id} p={p}/>)}</div>
            </section>

            <section className="home-ritual-panel reveal">
              <div className="ritual-panel-art tilt" {...tilt}><div className="ritual-ring ring-a"/><div className="ritual-ring ring-b"/><div className="ritual-stone"><span className="serif">R</span></div><span className="ritual-float">✧</span></div>
              <div className="ritual-panel-copy"><div className="section-kicker">MAKE SPACE FOR YOU</div><h2 className="serif">Your routine.<br/><em>Your rhythm.</em></h2><p>Build a routine that feels personal. Keep your rituals close, track your little wins and make room for yourself.</p><button className="btn shim" onClick={()=>setTab("routine")}>Create my routine <span>↗</span></button></div>
            </section>

            <section className="home-world-section reveal">
              <div className="home-section-heading"><div className="section-kicker">MORE THAN A STORE</div><h2 className="serif">A softer kind of <em>everyday.</em></h2><p>Discover thoughtful reads, digital tools and inspiration for your own version of a glow-up.</p></div>
              <div className="home-world-grid">
                <button className="world-card world-story tilt" {...tilt} onClick={()=>setTab("discover")}><span className="world-card-tag">THE JOURNAL</span><span className="world-card-art story-art"><i>✳</i><b className="serif">The little<br/>things matter.</b></span><span className="world-card-bottom"><strong className="serif">Stories to come back to.</strong><small>Explore the journal ↗</small></span></button>
                <button className="world-card world-digital tilt" {...tilt} onClick={()=>{setCat("Digital");setTab("shop");}}><span className="world-card-tag">DIGITAL CORNER</span><span className="world-card-art digital-art"><span className="digital-sheet"><small>LURANIA</small><b className="serif">Plan it.<br/>Feel it.<br/>Live it.</b><i>✧</i></span></span><span className="world-card-bottom"><strong className="serif">Make your next chapter yours.</strong><small>Discover digital essentials ↗</small></span></button>
                <button className="world-card world-glow tilt" {...tilt} onClick={()=>setTab("glow")}><span className="world-card-tag">MY GLOW</span><span className="world-card-art glow-art"><span className="glow-orb">L</span><i>✦</i></span><span className="world-card-bottom"><strong className="serif">Your personal space.</strong><small>Save your favourites ↗</small></span></button>
              </div>
            </section>

            <section className="home-quote reveal"><span className="quote-mark serif">“</span><p className="serif">You don't have to become someone else.<br/><em>You get to become more you.</em></p><small>THE LURANIA NOTE</small><div className="quote-orbit"/></section>
            <section className="home-newsletter-wrap reveal"><div className="section-kicker">A NOTE FROM LURANIA</div><h2 className="serif">A little glow<br/><em>in your inbox.</em></h2><p>Fresh inspiration, thoughtful edits and little reminders to make time for you.</p><Newsletter/></section>
          </div>
        )}
        {tab === "discover" && (
          <>
            <div className="h2"><h2 className="serif">Discover</h2></div>
            <div className="feat" style={{ background: `linear-gradient(200deg,${C.nude},${C.choc})` }}>
              <div className="glow" style={{ opacity: 0.35 }} />
              <small style={{ position: "relative", opacity: 0.85 }}>Haircare, 6 min</small>
              <h3 className="serif">{ARTICLES[0].title}</h3>
              <div className="row" style={{ marginTop: 18 }}><button className="btn" onClick={() => setArt(ARTICLES[0])}>Read and shop</button></div>
            </div>
            <div className="h2"><h2 className="serif" style={{ fontSize: 26 }}>Latest stories</h2></div>
            {ARTICLES.slice(1).map((a) => (
              <div className="li" key={a.id}><span className="th" style={{ background: `linear-gradient(200deg,${a.tone[0]},${a.tone[1]})` }} />
                <div style={{ flex: 1, cursor: "pointer" }} onClick={() => setArt(a)}><small style={{ color: C.cacao }}>{a.cat}, {a.read}</small><div className="serif" style={{ fontSize: 21, lineHeight: 1.15 }}>{a.title}</div></div>
                <button aria-label="Save story" onClick={() => flash("Story saved")}><Ico3D k="heart" s={22} /></button></div>
            ))}
            <Newsletter />
          </>
        )}
        {tab === "routine" && (<><div className="h2"><h2 className="serif">My routine</h2></div><Routine /><Diary steps={diarySteps} log={log} setLog={setLog} /></>)}
        {tab === "shop" && (
          <div>
            <div className="h2"><h2 className="serif">Shop</h2></div>
            <div className="banner"><div className="glow" style={{ opacity: 0.45 }} />
              <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 16 }}><Tile k="box" bg={C.rose} />
                <div><div className="serif" style={{ fontSize: 26, lineHeight: 1.1 }}>The LURANIA Selection</div><small style={{ opacity: 0.85 }}>Partner brands, chosen with care</small></div></div></div>
            <div className="chips">{["All", "Skincare", "Haircare", "Bodycare", "Digital"].map((c) => <button key={c} className={`chip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>)}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 14, marginTop: 18 }} className="reveal">{shown.map((p) => <Card key={p.id} p={p} />)}</div>
            {searchTerm.trim() && !shown.length && <div className="rc reveal"><p style={{ margin: 0 }}>No products found for “{searchTerm}”.</p><button className="btn dark" style={{ marginTop: 12 }} onClick={() => setSearchTerm("")}>Clear search</button></div>}
          </div>
        )}
        {tab === "glow" && (
          <>
            <div className="h2"><h2 className="serif">My glow</h2></div>
            <div className="prof"><span className="av" /><div style={{ flex: 1 }}><div className="serif" style={{ fontSize: 26 }}>{user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Welcome"}</div><small style={{ color: C.cacao }}>{user ? user.email : "Sign in to save your rituals"}</small></div>
              {user ? <button className="btn dark" onClick={() => setSignOutOpen(true)}>Sign out</button> : <button className="btn dark" onClick={() => setAuthOpen(true)}>Sign in</button>}</div>
            <Diary steps={diarySteps} log={log} setLog={setLog} />
            <AppCard flash={flash} />
            <div className="rc" style={{ marginTop: 14 }}>
              <b className="serif" style={{ fontSize: 23 }}>Live store activity</b>
              <p style={{ color: C.cacao, fontSize: 13, lineHeight: 1.5, margin: "6px 0 12px" }}>
                LURANIA counts active store sessions to power its live view. Approximate location is off by default and is only shared if you enable it here.
              </p>
              <button className="btn" style={{ width: "100%", border: "1px solid " + C.sand }} onClick={() => {
                if (locationChoice) {
                  try { sessionStorage.removeItem("lurania-location-consent"); } catch {}
                  setLocationChoice(false);
                  flash("Approximate location sharing turned off");
                  return;
                }
                if (!navigator.geolocation) { flash("Location is not available on this device"); return; }
                navigator.geolocation.getCurrentPosition(
                  () => {
                    try { sessionStorage.setItem("lurania-location-consent", "yes"); } catch {}
                    setLocationChoice(true);
                    flash("Approximate location sharing enabled");
                  },
                  () => flash("Location permission was not granted"),
                  { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
                );
              }}>{locationChoice ? "Stop sharing approximate location" : "Share approximate location (optional)"}</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
              <div className="stat"><Tile k="heart" bg={C.rose} s={26} /><div className="n serif"><Ticker n={favs.size} /></div><small>Favorites</small></div>
              <div className="stat"><Tile k="bag" bg={C.sand} s={26} /><div className="n serif"><Ticker n={cart.length} /></div><small>In my bag</small></div>
            </div>
            {[["spark", "My routines", C.rose], ["box", "My orders", C.sand], ["book", "Digital library", C.cream], ["user", "Preferences", C.rose]].map(([k, l, bg]) => (
              <button className="li" key={l} onClick={() => (l === "My routines" ? setTab("routine") : setAuthOpen(true))}>
                <Tile k={k} bg={bg} s={26} /><span style={{ flex: 1, fontSize: 17 }}>{l}</span><span style={{ color: C.cacao, fontSize: 22 }}>›</span></button>
            ))}
            {favs.size > 0 && <><div className="h2"><h2 className="serif" style={{ fontSize: 26 }}>Saved products</h2></div>
              <div className="scroll">{catalogue.filter((p) => favs.has(p.id)).map((p) => <Card key={p.id} p={p} />)}</div></>}
          </>
        )}
      </main>

      <nav className="nav">
        {tabs.map(([k, l, d]) => (
          <button key={k} className={`tab ${tab === k ? "on" : ""}`} onClick={() => { setTab(k); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Ico3D k={d} />{l}</button>
        ))}
      </nav>

      {cartOpen && (
        <div className="sheet" onClick={() => setCartOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: 30, fontWeight: 300, margin: 0 }}>Your bag</h3>
            {cart.length === 0 ? <p>Your bag is empty. Add a product to start your ritual.</p> : cart.map((p, i) => (
              <div className="step" key={i}><div style={{ flex: 1 }}>{p.name}<br /><small style={{ color: C.cacao }}>{p.brand}</small></div><span>€{p.price}</span><button onClick={() => setCart(cart.filter((_, j) => j !== i))} aria-label="Remove">✕</button></div>
            ))}
            <div className="step"><b style={{ flex: 1 }}>Subtotal</b><b>€{total}</b></div>
            <button className="btn dark" style={{ width: "100%" }} disabled={!cart.length} onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>Checkout</button>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div className="product-modal" onClick={() => setSelectedProduct(null)}>
          <div className="product-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="product-visual" style={{ background: `linear-gradient(145deg,${selectedProduct.tone[0]},${selectedProduct.tone[1]}88)` }}>
              <span className="gl" /><button className="product-close" onClick={() => setSelectedProduct(null)} aria-label="Close product">✕</button>
              {selectedProduct.image_url ? <img src={selectedProduct.image_url} alt={selectedProduct.name} style={{ width: "72%", height: "82%", objectFit: "contain", position: "relative", zIndex: 1 }} /> : <Bottle shape={selectedProduct.shape} tone={selectedProduct.tone} />}
            </div>
            <div className="product-body">
              <div className="product-brand">{selectedProduct.brand}</div><h1 className="serif product-title">{selectedProduct.name}</h1><div className="product-price">€{selectedProduct.price}</div>
              <p className="product-description">{selectedProduct.description || "A carefully selected LURANIA piece, presented as part of our beauty and self-care collection."}</p>
              <div className="chips"><span className="chip on">{selectedProduct.cat}</span>{selectedProduct.product_type === "digital" && <span className="chip">Digital</span>}<span className="chip">LURANIA selection</span></div>
              <div className="product-actions"><div className="qty"><button onClick={() => setProductQty(Math.max(1, productQty - 1))}>−</button><span>{productQty}</span><button onClick={() => setProductQty(productQty + 1)}>+</button></div>
                <button className="btn dark" onClick={() => { for (let i = 0; i < productQty; i++) add(selectedProduct); setSelectedProduct(null); }}>Add to bag · €{(selectedProduct.price * productQty).toFixed(2)}</button></div>
              <button className="btn" style={{ width: "100%", marginTop: 10, border: `1px solid ${C.sand}` }} onClick={() => toggleFav(selectedProduct.id)}>{favs.has(selectedProduct.id) ? "Saved to favourites" : "Save to favourites"}</button>
            </div>
          </div>
        </div>
      )}

      {checkoutOpen && (
        <div className="checkout">
          <div className="checkout-wrap">
            <div className="checkout-top"><button className="ib" onClick={() => setCheckoutOpen(false)} aria-label="Back to bag">‹</button><div className="checkout-brand">LURANIA</div><div style={{ width: 44 }} /></div>
            <div className="checkout-grid">
              <section><div className="checkout-card">
                <div className="checkout-step"><b>1</b><span>Contact & delivery</span></div>
                <div className="checkout-fields">
                  {[["name","Full name"],["email","Email"],["phone","Phone"]].map(([k,l]) => <div className="checkout-field" key={k}><label>{l}</label><input value={checkoutForm[k]} onChange={(e) => setCheckoutForm({ ...checkoutForm, [k]: e.target.value })} /></div>)}
                  <div className="checkout-field"><label>Country</label><select value={checkoutForm.country} onChange={(e) => setCheckoutForm({ ...checkoutForm, country: e.target.value })}><option>Benin</option><option>Togo</option><option>Côte d’Ivoire</option><option>Ghana</option><option>France</option></select></div>
                  <div className="checkout-field full"><label>Address</label><input value={checkoutForm.address} onChange={(e) => setCheckoutForm({ ...checkoutForm, address: e.target.value })} placeholder="Street, district, building…" /></div>
                  <div className="checkout-field"><label>City</label><input value={checkoutForm.city} onChange={(e) => setCheckoutForm({ ...checkoutForm, city: e.target.value })} /></div>
                </div>
                <div className="checkout-step"><b>2</b><span>Delivery</span></div>
                <button className={`delivery-option ${delivery === "standard" ? "on" : ""}`} onClick={() => setDelivery("standard")}><i>{delivery === "standard" ? "✓" : ""}</i><span style={{ flex: 1, textAlign: "left" }}><strong>Standard delivery</strong><small style={{ display: "block", color: C.cacao }}>Delivery time and fee confirmed before payment</small></span><b>—</b></button>
                <button className={`delivery-option ${delivery === "pickup" ? "on" : ""}`} onClick={() => setDelivery("pickup")}><i>{delivery === "pickup" ? "✓" : ""}</i><span style={{ flex: 1, textAlign: "left" }}><strong>Pickup</strong><small style={{ display: "block", color: C.cacao }}>Availability confirmed before payment</small></span><b>—</b></button>
                <div className="checkout-step"><b>3</b><span>Payment</span></div>
                <div className="rc" style={{ marginTop: 0 }}><b>Secure payment</b><p style={{ color: C.cacao, fontSize: 13, lineHeight: 1.5, margin: "6px 0 0" }}>Payment provider connection is not active yet. Your order is not charged from this page.</p></div>
              </div></section>
              <aside><div className="checkout-card"><h2 className="serif">Your order</h2><div className="checkout-items">{cart.map((p,i) => <div className="checkout-item" key={i}><div className="checkout-thumb" style={{ background: `linear-gradient(145deg,${p.tone[0]},${p.tone[1]}55)` }}>{p.image_url ? <img src={p.image_url} alt="" /> : <Bottle shape={p.shape} tone={p.tone} />}</div><div style={{ flex: 1, minWidth: 0 }}><div style={{ overflowWrap: "anywhere" }}>{p.name}</div><small style={{ color: C.cacao }}>{p.brand}</small></div><b>€{p.price}</b></div>)}</div><div className="checkout-total"><span>Subtotal</span><b>€{total.toFixed(2)}</b></div><div className="checkout-total"><span>Delivery</span><b>—</b></div><div className="checkout-total final"><span>Total</span><b>€{total.toFixed(2)}</b></div><div className="secure"><span>✦</span><span>Your details stay on this checkout screen until a real order/payment flow is connected.</span></div><button className="btn dark" style={{ width: "100%", marginTop: 14 }} onClick={() => flash("Payment isn't connected yet — no order was placed.")}>Continue to secure payment</button></div></aside>
            </div>
          </div>
        </div>
      )}

      {signOutOpen && (
        <div className="signout"><div className="signout-orb" /><div className="signout-content"><div className="signout-logo">LURANIA</div><h2 className="serif">Leaving your glow?</h2><p>Your saved favourites and account will stay safe. You can come back whenever you want.</p><div className="signout-actions"><button className="btn" onClick={() => setSignOutOpen(false)}>Stay with me</button><button className="btn alt" onClick={async () => { try { await signOut(); setSignOutOpen(false); setTab("home"); window.scrollTo({ top: 0, behavior: "smooth" }); flash("You’re signed out"); } catch (e) { flash(e.message || "Could not sign out"); } }}>Sign out</button></div></div></div>
      )}

      {toast && <div className="toast">{toast}</div>}
      {art && <Reader a={art} onClose={() => setArt(null)} add={add} addAll={(it) => { setCart((c) => [...c, ...it]); flash("Article products added to your bag"); }} toRoutine={() => { setArt(null); setAns([]); setTab("routine"); }} />}
      {authOpen && <Auth onClose={() => setAuthOpen(false)} />}
    </div>
  );
}
