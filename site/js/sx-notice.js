// Trolly: Trolly cross-promo disabled (no external redirects).
(function(){ 'use strict';
  window.sxShowSecretsNotice = function(){};
  window.sxText = function(k){ return k; };
  window.sxBlockPurchase = function(){ return false; };
  window.sxGateCheck = async function(){};
  window.sxPreImageGate = async function(){ return false; };
  window.sxCompanion = { open: function(){}, redirect: function(){}, url: function(){ return '#'; } };
})();
