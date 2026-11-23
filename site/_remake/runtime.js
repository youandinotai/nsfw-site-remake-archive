/* Remake runtime. Loaded first on every remade page.
   1. Answers the site's own API calls (fetch and XHR) from the responses recorded during the visit,
      so pages that load their content from an API still work from your copy.
   2. Sends links to pages that weren't remade back to the original site.
   3. Holds back form submissions until you wire them to your own email or tool. */
(function () {
  var CFG = {"origin":"http://127.0.0.1:4317","pages":["/"],"net":{"GET /.netlify/functions/selira-characters-fetch?limit=200&slugs=savannah-lopez-1780925220306%2Cabigail-thomas-1780925204505%2Cwillow-lopez-1780925196632%2Cemma-flores-1780925184830%2Cisabella-chen-1780925175757%2Cvictoria-allen-1780335494968%2Cgrace-harris-1782360718781%2Caurora-miller-1782360700778%2Csimone-daniels-1782360687462%2Cpenelope-martin-1782360641881%2Caurora-lopez-1780335485392%2Cjade-hernandez-1780335399950%2Cdaisy-li-1780335380438%2Camelia-anderson-1780335374381%2Camelia-singh-1780334013880%2Cemma-scott-1780334007622%2Csavannah-zhang-1780334005486%2Cava-torres-1780333932614%2Caria-rodriguez-1780333926420%2Csophia-martin-1780333920483%2Cruby-scott-1780333912799%2Ccharlotte-smith-1780323959468%2Colivia-kumar-1780323835168%2Cemma-li-1780923843428%2Cchloe-flores-1780923588682%2Cviolet-rodriguez-1780923567031%2Cava-jackson-1760126953363%2Cgrace-torres-1777369022535%2Cruby-davis-1769835494637%2Cruby-green-1777370560484%2Cvalentina-rossi%2Clily-davis-1777359023717%2Cnala-gustafsson%2Cbrooklyn-harris-1777358701549%2Claura-1759918822012%2Cgrace-baker-1777406160764%2Clily-garcia-1778585278489%2Csophia-martin-1759956996391%2Charper-park-1778588880521%2Cava-flores-1778586786052%2Cdaisy-torres-1778585894286%2Caddison-park-1777241481763%2Cnatalie-li-1777369032105%2Caria-king-1778584953375%2Caurora-torres-1778580725063%2Cemily-1760104739461%2Cmaya-jones-1777361164214%2Cvictoria-wilson-1777361015190%2Csavannah-wright-1777361034447%2Cmariana-chen%2Cjade-rodriguez-1778585726940%2Cluna-king-1778586767772%2Cwillow-moore-1778588563342%2Cxin-martinez%2Civy-king-1778580841191%2Csophia-baker-1778588997200%2Charper-king-1778588487877%2Cavery-mehta%2Cwillow-zhang-1778588601422%2Caria-wright-1778585882984%2Clily-young-1778590668763%2Csiya-moore%2Charper-kim-1778585810579%2Cgrace-hernandez-1778585692825%2Cbrooklyn-ramirez-1778584952988%2Cvictoria-yamamoto%2Cluna-smith-1777405374800%2Csophia-jackson-1777370513928%2Clily-yang%2Cmeera-ramirez%2Cmadison-davis-1778590718651%2Csavannah-sanchez-1778585275285%2Cisabella-chen-1778588521665%2Cmia-kumar-1759918399271%2Criley-baker-1777370056858%2Cmadison-sanchez-1778585888291%2Czoe-park-1777358896549%2Ccharlotte-brown-1778585313304%2Cava-zhang-1759915186958%2Cemma-lopez-1778588855198%2Cemma-torres-1778580798072%2Cviolet-moore-1778590766638%2Ckhadija-wu%2Chazel-rivera-1778585134248%2Chazel-williams-1778580793182%2Caria-ramirez-1778588862306%2Channah-ramirez-1760118196268%2Cmadison-taylor-1778585737233%2Cmia-green-1778587743618%2Cgrace-kim-1778588916393%2Crhea-hassan%2Charper-kumar-1778585308666%2Chazel-ramirez-1778585323701%2Cwillow-baker-1778585757704%2Cli-smith%2Cwillow-martin-1778580735206%2Cisabella-johnson-1778585943322%2Cisabella-thompson-1778580731852%2Cmara-1760100533925%2Charper-sanchez-1778588913567%2Csavannah-rivera-1778585951447%2Criley-liu-1778588537368%2Celisa-1759675687676%2Cvictoria-sanchez-1777361136528%2Charper-davis-1778590692144%2Cgrace-cruz-1777361026928%2Cfatima-perez%2Cevelyn-taylor-1778585949422%2Cmadison-hernandez-1778586778689%2Chazel-rodriguez-1778586730725%2Cevelyn-gonzalez-1759917123113%2Cdaisy-williams-1778588542349%2Cabigail-allen-1778590683979%2Cjamal-williams-1760036590304%2Cjun-liu-1760036174417%2Ckai-raven-1760036492262%2Cmin-azure-1760036112611%2Charuki-azure-1760036390000%2Cjamal-davis-1760035822892%2Cfaisal-khan-1760035885833%2Calejandro-rodriguez-1760034309367%2Craiden-storm-1760032516064%2Charuto-kobayashi-1760035920213%2Ctyler-brooks-1760032778985%2Cryan-brooks-1760033891919%2Ckenji-kobayashi-1760034364535%2Cbrandon-garcia-1760034345992%2Cjulian-davis-1764833858360%2Cshiro-frost-1760035993604%2Ckai-moonlight-1760036529811%2Czero-phoenix-1760033478524%2Cryuu-shadowblade-1760032997256%2Csora-aether-1760032924877%2Chiro-yamamoto-1760032869342%2Cakira-kurosawa-1760032833482%2Cjax-black-1760203579433%2Cblake-wolfe-1760205991615%2Cfinn-moon-1760272241113%2Czane-hunter-1760271765923%2Cdante-shadow-1760206562693%2Ckai-stone-1760206936263%2Cjax-savage-1760206101145%2Cblake-savage-1760206904905%2Cmr-taylor-1762562811871%2Cwolf-rogue-1760206624885%2Cliam-phoenix-1760273158757%2Cjax-frost-1760275158324%2Ccruz-sin-1760206233881%2Cfinn-grey-1760212071991%2Ccocky-athlete-river-1760212654976%2Ccruz-stone-1760204233841":{"file":"/_remake/net/9c98924b0617.json","status":200,"type":"application/json"},"GET /api/geo-check":{"file":"/_remake/net/e42002daaf8e.json","status":200,"type":"application/json"},"GET /.netlify/functions/supabase-config":{"file":"/_remake/net/79d6841e0bd1.json","status":200,"type":"application/json"},"GET /.netlify/functions/selira-characters?slug=sofia-ferrari-1782911263031":{"file":"/_remake/net/23f054be399d.json","status":200,"type":"application/json"},"GET /.netlify/functions/selira-characters?slug=addison-williams-1777974998062":{"file":"/_remake/net/ee46e4061738.json","status":200,"type":"application/json"},"GET /.netlify/functions/selira-characters-fetch?limit=300&is_curated=true":{"file":"/_remake/net/15a68ecddc22.json","status":200,"type":"application/json"},"GET /.netlify/functions/selira-characters?slug=layla-haddad-1790949992960":{"file":"/_remake/net/dd8ddd443c4a.json","status":200,"type":"application/json"},"GET /.netlify/functions/selira-characters?slug=mei-lin-1790950016827":{"file":"/_remake/net/94e372372262.json","status":200,"type":"application/json"},"GET /.netlify/functions/selira-characters?slug=hazel-ramirez-1778585323701":{"file":"/_remake/net/6a2ecb9207dd.json","status":200,"type":"application/json"},"GET /.netlify/functions/selira-characters?slug=valeria-cruz-1790798777180":{"file":"/_remake/net/645d9948b2db.json","status":200,"type":"application/json"}}};
  window.__REMAKE__ = CFG;

  function fnv(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16);
  }
  function pad(h) {
    while (h.length < 8) h = "0" + h;
    return h;
  }
  function original(url) {
    try {
      var u = new URL(url, location.href);
      if (u.origin === location.origin) return CFG.origin + u.pathname + u.search;
      return u.href;
    } catch (e) {
      return url;
    }
  }
  function lookup(method, url, body) {
    var key = (method || "GET").toUpperCase() + " " + original(url);
    if (body && typeof body === "string") {
      var withBody = CFG.net[key + " #" + pad(fnv(body))];
      if (withBody) return withBody;
    }
    return CFG.net[key] || null;
  }

  if (window.fetch) {
    var realFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        var url = typeof input === "string" ? input : input && input.url;
        var method = (init && init.method) || (input && input.method) || "GET";
        var body = init && typeof init.body === "string" ? init.body : "";
        var hit = url && lookup(method, url, body);
        if (hit) {
          return realFetch(hit.file).then(function (res) {
            return res.blob().then(function (blob) {
              return new Response(blob, { status: hit.status || 200, headers: { "content-type": hit.type || blob.type } });
            });
          });
        }
      } catch (e) {}
      return realFetch(input, init);
    };
  }

  var XHR = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  if (XHR) {
    var open = XHR.open;
    var send = XHR.send;
    XHR.open = function (method, url) {
      this.__remake = { method: method, url: url, args: arguments };
      return open.apply(this, arguments);
    };
    XHR.send = function (body) {
      var r = this.__remake;
      var hit = r && lookup(r.method, r.url, typeof body === "string" ? body : "");
      if (hit) {
        var args = Array.prototype.slice.call(r.args);
        args[0] = "GET";
        args[1] = hit.file;
        open.apply(this, args);
        return send.call(this);
      }
      return send.apply(this, arguments);
    };
  }

  try {
    if (navigator.serviceWorker) navigator.serviceWorker.register = function () { return Promise.reject(new Error("Service workers are off in a remake.")); };
    navigator.sendBeacon = function () { return true; };
  } catch (e) {}

  function remade(path) {
    var p = path.replace(/\/index\.html$/, "/").replace(/\/+$/, "") || "/";
    for (var i = 0; i < CFG.pages.length; i++) {
      var q = CFG.pages[i].split("?")[0].replace(/\/+$/, "") || "/";
      if (q === p) return true;
    }
    return /^\/_remake(\/|$)/.test(path);
  }

  document.addEventListener(
    "click",
    function (e) {
      var a = e.target && e.target.closest && e.target.closest("a[href]");
      if (!a || a.target === "_blank" || e.defaultPrevented) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(mailto|tel|javascript):/i.test(href)) return;
      var u;
      try { u = new URL(href, location.href); } catch (err) { return; }
      if (u.origin !== location.origin) return;
      if (/\.[a-z0-9]{2,5}$/i.test(u.pathname) && !/\.html?$/i.test(u.pathname)) return;
      if (!remade(u.pathname)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        location.href = CFG.origin + u.pathname + u.search + u.hash;
      }
    },
    true,
  );

  document.addEventListener(
    "submit",
    function (e) {
      var form = e.target;
      if (form && form.hasAttribute && form.hasAttribute("data-remake-live")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      var note = document.createElement("div");
      note.textContent = "This form isn't connected yet. Tell Claude where it should send messages.";
      note.setAttribute("style", "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;background:#15171b;color:#fff;font:500 14px/1.4 system-ui,sans-serif;padding:12px 16px;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.25)");
      document.body.appendChild(note);
      setTimeout(function () { note.remove(); }, 4000);
    },
    true,
  );
})();
