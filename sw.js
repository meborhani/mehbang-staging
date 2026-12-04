/* offline cache for the game; the version stamp changes with every release.
   ASSETS is a separate, non-versioned cache for static media (assets/img,
   hub-assets, per-game assets folders): these files don't change when the
   app code is updated, so they must NOT be wiped on every deploy -- only
   the small CORE cache (app shell/html) is tied to VER and rotated. Bump
   ASSETS_VER by hand only if the image files themselves are replaced. */
var VER='20261204-bazargan-offline-14',CORE='datis-core-'+VER,RUN='datis-run';
var ASSETS_VER='v3',ASSETS='datis-assets-'+ASSETS_VER;
var ASSET_RE=/\/(assets|hub-assets|games\/zir-khaki\/design|games\/bazargan)\//;
var FILES=['./','index.html','manifest.webmanifest','peerjs.min.js','kahroba-power-save.js','mb-192.png','mb-512.png','mb-maskable.png','mb-apple.png',
  'games/azul/index.html',
  'games/hell-escape/index.html','games/hell-escape/app.js','games/hell-escape/engine.js','games/hell-escape/styles.css',
  'games/zir-khaki/index.html','games/zir-khaki/app.js','games/zir-khaki/styles.css','games/zir-khaki/lobby.html','games/zir-khaki/lobby.css',
  'bazargan-hub.js','bazargan-hub.css','games/bazargan/index.html','games/bazargan/app.js','games/bazargan/engine.js','games/bazargan/styles.css'];
/* every image/static-media file the app can need, so we can quietly warm the
   ASSETS cache in the background after install instead of paying the (slow,
   first-connection) network cost only once the player opens a game. */
var ASSET_FILES=["assets/img/avnew_1.webp","assets/img/avnew_10.webp","assets/img/avnew_2.webp","assets/img/avnew_3.webp","assets/img/avnew_4.webp","assets/img/avnew_5.webp","assets/img/avnew_6.webp","assets/img/avnew_7.webp","assets/img/avnew_8.webp","assets/img/avnew_9.webp","assets/img/css_1.webp","assets/img/css_10.webp","assets/img/css_11.webp","assets/img/css_12.webp","assets/img/css_13.webp","assets/img/css_14.webp","assets/img/css_15.webp","assets/img/css_16.webp","assets/img/css_17.webp","assets/img/css_18.webp","assets/img/css_19.webp","assets/img/css_2.webp","assets/img/css_20.webp","assets/img/css_21.webp","assets/img/css_22.webp","assets/img/css_23.webp","assets/img/css_3.webp","assets/img/css_4.webp","assets/img/css_5.webp","assets/img/css_6.webp","assets/img/css_7.webp","assets/img/css_8.webp","assets/img/css_9.webp","assets/img/hub_img_1.webp","assets/img/hub_img_2.webp","assets/img/hub_img_3.webp","assets/img/hub_img_4.webp","assets/img/hub_img_5.webp","assets/img/jzimg_10.webp","assets/img/jzimg_11.webp","assets/img/jzimg_12.webp","assets/img/jzimg_13.webp","assets/img/jzimg_14.webp","assets/img/jzimg_15.webp","assets/img/jzimg_16.webp","assets/img/jzimg_17.webp","assets/img/jzimg_18.webp","assets/img/jzimg_6.webp","assets/img/jzimg_7.webp","assets/img/jzimg_8.webp","assets/img/jzimg_9.webp","assets/img/kbimg_1.webp","assets/img/kbimg_10.webp","assets/img/kbimg_100.webp","assets/img/kbimg_101.webp","assets/img/kbimg_102.webp","assets/img/kbimg_103.webp","assets/img/kbimg_104.webp","assets/img/kbimg_105.webp","assets/img/kbimg_106.webp","assets/img/kbimg_11.webp","assets/img/kbimg_12.webp","assets/img/kbimg_13.webp","assets/img/kbimg_14.webp","assets/img/kbimg_15.webp","assets/img/kbimg_16.webp","assets/img/kbimg_17.webp","assets/img/kbimg_18.webp","assets/img/kbimg_19.webp","assets/img/kbimg_2.webp","assets/img/kbimg_20.webp","assets/img/kbimg_21.webp","assets/img/kbimg_22.webp","assets/img/kbimg_23.webp","assets/img/kbimg_24.webp","assets/img/kbimg_25.webp","assets/img/kbimg_26.webp","assets/img/kbimg_27.webp","assets/img/kbimg_28.webp","assets/img/kbimg_29.webp","assets/img/kbimg_3.webp","assets/img/kbimg_30.webp","assets/img/kbimg_31.webp","assets/img/kbimg_32.webp","assets/img/kbimg_33.webp","assets/img/kbimg_34.webp","assets/img/kbimg_35.webp","assets/img/kbimg_36.webp","assets/img/kbimg_37.webp","assets/img/kbimg_38.webp","assets/img/kbimg_39.webp","assets/img/kbimg_4.webp","assets/img/kbimg_40.webp","assets/img/kbimg_41.webp","assets/img/kbimg_42.webp","assets/img/kbimg_43.webp","assets/img/kbimg_44.webp","assets/img/kbimg_45.webp","assets/img/kbimg_46.webp","assets/img/kbimg_47.webp","assets/img/kbimg_48.webp","assets/img/kbimg_49.webp","assets/img/kbimg_5.webp","assets/img/kbimg_50.webp","assets/img/kbimg_51.webp","assets/img/kbimg_52.webp","assets/img/kbimg_53.webp","assets/img/kbimg_54.webp","assets/img/kbimg_55.webp","assets/img/kbimg_56.webp","assets/img/kbimg_57.webp","assets/img/kbimg_58.webp","assets/img/kbimg_59.webp","assets/img/kbimg_6.webp","assets/img/kbimg_60.webp","assets/img/kbimg_61.webp","assets/img/kbimg_62.webp","assets/img/kbimg_63.webp","assets/img/kbimg_64.webp","assets/img/kbimg_65.webp","assets/img/kbimg_66.webp","assets/img/kbimg_67.webp","assets/img/kbimg_68.webp","assets/img/kbimg_69.webp","assets/img/kbimg_7.webp","assets/img/kbimg_70.webp","assets/img/kbimg_71.webp","assets/img/kbimg_72.webp","assets/img/kbimg_73.webp","assets/img/kbimg_74.webp","assets/img/kbimg_75.webp","assets/img/kbimg_76.webp","assets/img/kbimg_77.webp","assets/img/kbimg_78.webp","assets/img/kbimg_79.webp","assets/img/kbimg_8.webp","assets/img/kbimg_80.webp","assets/img/kbimg_81.webp","assets/img/kbimg_82.webp","assets/img/kbimg_83.webp","assets/img/kbimg_84.webp","assets/img/kbimg_85.webp","assets/img/kbimg_86.webp","assets/img/kbimg_87.webp","assets/img/kbimg_88.webp","assets/img/kbimg_89.webp","assets/img/kbimg_9.webp","assets/img/kbimg_90.webp","assets/img/kbimg_91.webp","assets/img/kbimg_92.webp","assets/img/kbimg_93.webp","assets/img/kbimg_94.webp","assets/img/kbimg_95.webp","assets/img/kbimg_96.webp","assets/img/kbimg_97.webp","assets/img/kbimg_98.webp","assets/img/kbimg_99.webp","assets/img/kxa_1.webp","assets/img/kxa_10.webp","assets/img/kxa_11.webp","assets/img/kxa_12.webp","assets/img/kxa_13.webp","assets/img/kxa_14.webp","assets/img/kxa_15.webp","assets/img/kxa_16.webp","assets/img/kxa_17.webp","assets/img/kxa_18.webp","assets/img/kxa_19.webp","assets/img/kxa_2.webp","assets/img/kxa_20.webp","assets/img/kxa_21.webp","assets/img/kxa_22.webp","assets/img/kxa_23.webp","assets/img/kxa_24.webp","assets/img/kxa_25.webp","assets/img/kxa_26.webp","assets/img/kxa_3.webp","assets/img/kxa_4.webp","assets/img/kxa_5.webp","assets/img/kxa_6.webp","assets/img/kxa_7.webp","assets/img/kxa_8.webp","assets/img/kxa_9.webp","assets/img/kxgn_1.webp","assets/img/kxgn_2.webp","assets/img/kxgn_3.webp","assets/img/kxgn_4.webp","assets/img/kxgn_5.webp","assets/img/pkimg_0.webp","assets/img/pkimg_1.webp","assets/img/pkimg_10.webp","assets/img/pkimg_11.webp","assets/img/pkimg_12.webp","assets/img/pkimg_13.webp","assets/img/pkimg_14.webp","assets/img/pkimg_15.webp","assets/img/pkimg_16.webp","assets/img/pkimg_17.webp","assets/img/pkimg_18.webp","assets/img/pkimg_19.webp","assets/img/pkimg_2.webp","assets/img/pkimg_20.webp","assets/img/pkimg_21.webp","assets/img/pkimg_22.webp","assets/img/pkimg_23.webp","assets/img/pkimg_24.webp","assets/img/pkimg_25.webp","assets/img/pkimg_26.webp","assets/img/pkimg_27.webp","assets/img/pkimg_28.webp","assets/img/pkimg_29.webp","assets/img/pkimg_3.webp","assets/img/pkimg_30.webp","assets/img/pkimg_31.webp","assets/img/pkimg_32.webp","assets/img/pkimg_33.webp","assets/img/pkimg_34.webp","assets/img/pkimg_35.webp","assets/img/pkimg_36.webp","assets/img/pkimg_37.webp","assets/img/pkimg_38.webp","assets/img/pkimg_39.webp","assets/img/pkimg_4.webp","assets/img/pkimg_40.webp","assets/img/pkimg_41.webp","assets/img/pkimg_42.webp","assets/img/pkimg_43.webp","assets/img/pkimg_44.webp","assets/img/pkimg_45.webp","assets/img/pkimg_46.webp","assets/img/pkimg_47.webp","assets/img/pkimg_48.webp","assets/img/pkimg_49.webp","assets/img/pkimg_5.webp","assets/img/pkimg_50.webp","assets/img/pkimg_51.webp","assets/img/pkimg_6.webp","assets/img/pkimg_7.webp","assets/img/pkimg_8.webp","assets/img/pkimg_9.webp","games/azul/assets/action-button.webp","games/azul/assets/avatar_ali.webp","games/azul/assets/avatar_male2.webp","games/azul/assets/avatar_maryam.webp","games/azul/assets/avatar_sara.webp","games/azul/assets/azul-home-card.webp","games/azul/assets/back-button.webp","games/azul/assets/background.webp","games/azul/assets/cell-empty.webp","games/azul/assets/cell-flower.webp","games/azul/assets/center.webp","games/azul/assets/factory-number-frame.webp","games/azul/assets/factory.webp","games/azul/assets/help-button.webp","games/azul/assets/menu-button.webp","games/azul/assets/opponent-score-frame.webp","games/azul/assets/patterns/lapis_mobile_1080x2400.svg","games/azul/assets/patterns/lapis_mobile_1080x2640.svg","games/azul/assets/patterns/lapis_mobile_1440x3200.svg","games/azul/assets/penalty-token-frame.webp","games/azul/assets/player-info-frame.webp","games/azul/assets/player-panel-reference.webp","games/azul/assets/reference-opponent-frame.webp","games/azul/assets/reference-player-frame.webp","games/azul/assets/score-wreath.webp","games/azul/assets/tile-black.webp","games/azul/assets/tile-blue.webp","games/azul/assets/tile-red.webp","games/azul/assets/tile-turquoise.webp","games/azul/assets/tile-yellow.webp","games/azul/assets/top-header.webp","games/hell-escape/assets/avatars/avatar_ali.webp","games/hell-escape/assets/avatars/avatar_male2.webp","games/hell-escape/assets/avatars/avatar_maryam.webp","games/hell-escape/assets/avatars/avatar_sara.webp","games/hell-escape/assets/bg-lava.webp","games/hell-escape/assets/board-art.webp","games/hell-escape/assets/board.svg","games/hell-escape/assets/chip-10.svg","games/hell-escape/assets/chip-100.svg","games/hell-escape/assets/chip-1000.svg","games/hell-escape/assets/chip-20.svg","games/hell-escape/assets/chip-200.svg","games/hell-escape/assets/chip-50.svg","games/hell-escape/assets/chip-500.svg","games/hell-escape/assets/coal.svg","games/hell-escape/assets/devil-coal.svg","games/hell-escape/assets/devil.svg","games/hell-escape/assets/flame.svg","games/hell-escape/assets/pact-badge.png","games/hell-escape/assets/pawn-cyan.svg","games/hell-escape/assets/pawn-gold.svg","games/hell-escape/assets/pawn-green.svg","games/hell-escape/assets/pawn-red.svg","games/hell-escape/assets/pawn.svg","games/hell-escape/assets/vazirmatn-arabic.woff2","hub-assets/azul-card.webp","hub-assets/azul-mark.webp","hub-assets/azul.webp","hub-assets/catan.webp","hub-assets/hell-escape.webp","hub-assets/jaliz.webp","hub-assets/kahroba.webp","hub-assets/poker.webp","games/mr-jack/assets/whitechapel.webp","games/mr-jack/assets/characters/bert.webp","games/mr-jack/assets/characters/goodley.webp","games/mr-jack/assets/characters/gull.webp","games/mr-jack/assets/characters/holmes.webp","games/mr-jack/assets/characters/lestrade.webp","games/mr-jack/assets/characters/smith.webp","games/mr-jack/assets/characters/stealthy.webp","games/mr-jack/assets/characters/watson.webp"];
ASSET_FILES.push(
  "games/zir-khaki/assets/treasure-deck-v2.webp","games/zir-khaki/assets/burn-deck-v2.webp",
  "games/zir-khaki/assets/title-simple.webp","games/zir-khaki/assets/title-advanced.webp",
  "games/zir-khaki/assets/cards/astrolabe.webp","games/zir-khaki/assets/cards/pistol.webp","games/zir-khaki/assets/cards/dagger.webp","games/zir-khaki/assets/cards/carpet.webp","games/zir-khaki/assets/cards/snake.webp",
  "games/zir-khaki/assets/cards/horseshoe.webp","games/zir-khaki/assets/cards/coin.webp","games/zir-khaki/assets/cards/chest.webp","games/zir-khaki/assets/cards/map.webp","games/zir-khaki/assets/cards/key.webp",
  "games/zir-khaki/design/zirekhaki-mobile.webp","games/zir-khaki/design/zirekhaki-desktop.webp"
);
ASSET_FILES.push(
  "hub-assets/bazargan.webp",
  "hub-assets/bazargan-mark.svg",
  "games/bazargan/design/background-mobile.webp","games/bazargan/design/background-desktop.webp",
  "games/bazargan/design/board-map.webp","games/bazargan/design/board-mobile.webp","games/bazargan/design/board-desktop.webp",
  "games/bazargan/design/place-tiles.webp","games/bazargan/design/card-system.webp","games/bazargan/design/cards-mobile.webp",
  "games/bazargan/design/gems-and-tokens.webp","games/bazargan/design/gems-mobile.webp","games/bazargan/design/supporting-components.webp",
  "games/bazargan/design/places/place-01.webp","games/bazargan/design/places/place-02.webp","games/bazargan/design/places/place-03.webp","games/bazargan/design/places/place-04.webp",
  "games/bazargan/design/places/place-05.webp","games/bazargan/design/places/place-06.webp","games/bazargan/design/places/place-07.webp","games/bazargan/design/places/place-08.webp",
  "games/bazargan/design/places/place-09.webp","games/bazargan/design/places/place-10.webp","games/bazargan/design/places/place-11.webp","games/bazargan/design/places/place-12.webp",
  "games/bazargan/design/places/place-13.webp","games/bazargan/design/places/place-14.webp","games/bazargan/design/places/place-15.webp","games/bazargan/design/places/place-16.webp"
);
var ZK_CRITICAL_ASSETS=[
  "games/zir-khaki/design/gameplay-background.webp",
  "games/zir-khaki/assets/title-simple.webp","games/zir-khaki/assets/title-advanced.webp",
  "games/zir-khaki/assets/treasure-deck-v2.webp","games/zir-khaki/assets/burn-deck-v2.webp",
  "games/zir-khaki/assets/cards/astrolabe.webp","games/zir-khaki/assets/cards/pistol.webp","games/zir-khaki/assets/cards/dagger.webp","games/zir-khaki/assets/cards/carpet.webp","games/zir-khaki/assets/cards/snake.webp",
  "games/zir-khaki/assets/cards/horseshoe.webp","games/zir-khaki/assets/cards/coin.webp","games/zir-khaki/assets/cards/chest.webp","games/zir-khaki/assets/cards/map.webp","games/zir-khaki/assets/cards/key.webp"
];
ASSET_FILES=ZK_CRITICAL_ASSETS.concat(ASSET_FILES.filter(function(f){return ZK_CRITICAL_ASSETS.indexOf(f)<0;}));
function warmAssetList(c,list,conc){
  var i=0;
  function next(){
    if(i>=list.length)return Promise.resolve();
    var f=list[i++];
    return c.match(f).then(function(m){
      if(m)return next();
      return fetch(f).then(function(res){if(res&&res.ok)c.put(f,res.clone());}).catch(function(){}).then(next);
    });
  }
  return Promise.all(Array.from({length:conc},next));
}
function warmAssets(){
  return caches.open(ASSETS).then(function(c){
    /* Fetch the media visible on the game table first. The unrelated app
       gallery contains hundreds of images and must not delay these files. */
    return warmAssetList(c,ZK_CRITICAL_ASSETS,5).then(function(){
      var rest=ASSET_FILES.filter(function(f){return ZK_CRITICAL_ASSETS.indexOf(f)<0;});
      return warmAssetList(c,rest,3);
    });
  });
}
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CORE).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return (k.indexOf('datis-core-')===0&&k!==CORE)||(k.indexOf('datis-assets-')===0&&k!==ASSETS);}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}).then(function(){warmAssets();}));
});
self.addEventListener('fetch',function(e){
  var r=e.request;
  if(r.method!=='GET')return;
  var u=new URL(r.url);
  if(u.origin===location.origin){
    if(r.mode==='navigate' && /\/games\/(azul|bazargan)\/(?:index\.html)?$/.test(u.pathname)){
      var gameName=/\/games\/(azul|bazargan)\//.exec(u.pathname)[1];
      var gamePage=new URL('games/'+gameName+'/index.html',self.registration.scope).href;
      e.respondWith(caches.open(CORE).then(function(c){
        return fetch(r,{cache:'no-store'}).then(function(res){
          if(res.ok){
            var copy=res.clone();
            return c.put(gamePage,copy).catch(function(){}).then(function(){return res;});
          }
          return res;
        }).catch(function(){
          return c.match(gamePage).then(function(saved){return saved||Response.error();});
        });
      }));
      return;
    }
    /* page: try the network first so updates arrive, fall back to the saved copy offline */
    if(r.mode==='navigate'){
      e.respondWith(fetch(r.url,{cache:'no-cache',credentials:'same-origin'}).then(function(res){var cp=res.clone();caches.open(CORE).then(function(c){c.put('index.html',cp);});return res;}).catch(function(){return caches.match('index.html').then(function(m){return m||caches.match('./');});}));
      return;
    }
    if(/\/(jaliz\.json|sb-config\.js)$/.test(u.pathname)){e.respondWith(fetch(r,{cache:'no-cache'}).then(function(res){var cp=res.clone();caches.open(CORE).then(function(c){c.put(r,cp);});return res;}).catch(function(){return caches.match(r);}));return;}
    /* static media: cache-first in the version-independent ASSETS cache, so it survives app deploys */
    if(ASSET_RE.test(u.pathname)){
      e.respondWith(caches.open(ASSETS).then(function(c){return c.match(r).then(function(m){return m||fetch(r).then(function(res){if(res&&res.ok)c.put(r,res.clone());return res;});});}));
      return;
    }
    e.respondWith(caches.match(r).then(function(m){return m||fetch(r).then(function(res){var cp=res.clone();caches.open(CORE).then(function(c){c.put(r,cp);});return res;});}));
    return;
  }
  /* fonts and other third-party files: show the saved copy at once and refresh it quietly */
  if(/fonts\.(googleapis|gstatic)\.com$|unpkg\.com$|jsdelivr\.net$/.test(u.hostname)){
    e.respondWith(caches.open(RUN).then(function(c){return c.match(r).then(function(m){
      var net=fetch(r).then(function(res){if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res;}).catch(function(){return m;});
      return m||net;
    });}));
  }
});
