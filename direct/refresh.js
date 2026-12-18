(function(){
  'use strict';
  var loaded = 0;
  function refresh() {
    if (document.hidden) return;
    var request = new XMLHttpRequest();
    request.open('GET','live.json?t='+Date.now());
    request.onload = function(){
      try {
        var result = JSON.parse(request.responseText);
        if (!result.channels || !(result.updated > loaded)) return;
        Object.keys(result.channels).forEach(function(id){
          var entries = result.channels[id];
          if (Array.isArray(entries) && entries.length) guide[id] = entries;
        });
        loaded = window.guideUpdated = result.updated;
        document.dispatchEvent(new Event('guideupdated'));
      } catch(e) { console.warn(tr('Guide unavailable')); }
    };
    request.send();
  }
  refresh();
  setInterval(refresh,300000);
  document.addEventListener('visibilitychange',refresh);
}());
