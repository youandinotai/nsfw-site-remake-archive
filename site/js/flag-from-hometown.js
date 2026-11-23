/**
 * window.flagFromHometown(hometown) -> flag emoji (or '') derived from a companion's
 * Hometown string ("San Diego, California" -> 🇺🇸, "Seoul, South Korea" -> 🇰🇷).
 * Parses the country / US-state / CA-province part. Shared by the index cards and
 * the chat header.
 */
(function () {
  function iso2ToFlag(cc) {
    if (!cc || cc.length !== 2) return '';
    cc = cc.toUpperCase();
    return String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65);
  }
  var US = new Set(['alabama','alaska','arizona','arkansas','california','colorado','connecticut','delaware','florida','georgia','hawaii','idaho','illinois','indiana','iowa','kansas','kentucky','louisiana','maine','maryland','massachusetts','michigan','minnesota','mississippi','missouri','montana','nebraska','nevada','new hampshire','new jersey','new mexico','new york','north carolina','north dakota','ohio','oklahoma','oregon','pennsylvania','rhode island','south carolina','south dakota','tennessee','texas','utah','vermont','virginia','washington','west virginia','wisconsin','wyoming','dc','d.c.']);
  var CA = new Set(['ontario','quebec','québec','british columbia','alberta','manitoba','saskatchewan','nova scotia','new brunswick','newfoundland','prince edward island']);
  var COUNTRY = {'united states':'US','usa':'US','u.s.a.':'US','u.s.':'US','america':'US','canada':'CA','united kingdom':'GB','uk':'GB','england':'GB','scotland':'GB','wales':'GB','great britain':'GB','ireland':'IE','germany':'DE','france':'FR','italy':'IT','spain':'ES','portugal':'PT','netherlands':'NL','holland':'NL','belgium':'BE','switzerland':'CH','austria':'AT','sweden':'SE','norway':'NO','denmark':'DK','finland':'FI','iceland':'IS','poland':'PL','czech republic':'CZ','czechia':'CZ','slovakia':'SK','hungary':'HU','romania':'RO','bulgaria':'BG','croatia':'HR','serbia':'RS','greece':'GR','ukraine':'UA','russia':'RU','turkey':'TR','türkiye':'TR','turkiye':'TR','japan':'JP','south korea':'KR','korea':'KR','north korea':'KP','china':'CN','taiwan':'TW','hong kong':'HK','thailand':'TH','vietnam':'VN','philippines':'PH','indonesia':'ID','malaysia':'MY','singapore':'SG','india':'IN','pakistan':'PK','bangladesh':'BD','sri lanka':'LK','nepal':'NP','israel':'IL','lebanon':'LB','egypt':'EG','saudi arabia':'SA','uae':'AE','united arab emirates':'AE','qatar':'QA','iran':'IR','iraq':'IQ','jordan':'JO','syria':'SY','morocco':'MA','tunisia':'TN','algeria':'DZ','nigeria':'NG','ethiopia':'ET','kenya':'KE','ghana':'GH','south africa':'ZA','jamaica':'JM','trinidad':'TT','cuba':'CU','mexico':'MX','brazil':'BR','argentina':'AR','colombia':'CO','chile':'CL','peru':'PE','venezuela':'VE','ecuador':'EC','bolivia':'BO','uruguay':'UY','paraguay':'PY','puerto rico':'PR','dominican republic':'DO','australia':'AU','new zealand':'NZ'};
  window.flagFromHometown = function (hometown) {
    if (!hometown || typeof hometown !== 'string') return '';
    var parts = hometown.split(',').map(function (s) { return s.trim().toLowerCase(); });
    // Prefer the last segment (usually the country/state), then scan the rest.
    var order = [parts[parts.length - 1]].concat(parts.slice(0, -1).reverse());
    for (var i = 0; i < order.length; i++) {
      var p = order[i];
      if (!p) continue;
      if (US.has(p)) return iso2ToFlag('US');
      if (CA.has(p)) return iso2ToFlag('CA');
      if (COUNTRY[p]) return iso2ToFlag(COUNTRY[p]);
    }
    return '';
  };
})();
