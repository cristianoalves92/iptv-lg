(function () {
  'use strict';
  var list = savedChannels, size = 9, index = 0, start = 0;
  var rows = [], pending = false, bridge, timer, watchdog;
  var status = document.querySelector('footer');
  var hint = '← → Página　 OK Ver　 Voltar Sair';
  try {
    var last = localStorage.getItem('lastChannel');
    list.forEach(function (c,i) { if (c.channelId === last) index = i; });
  } catch (e) {}
  function reset() {
    clearTimeout(timer);
    timer = setTimeout(function () { window.close(); }, 60000);
  }
  function draw() {
    start = Math.floor(index / size) * size;
    document.getElementById('count').textContent = (index + 1) + ' / ' + list.length;
    rows.forEach(function (row,i) {
      var channel = list[start+i];
      row.style.visibility = channel ? 'visible' : 'hidden';
      row.className = start+i === index ? 'active' : '';
      row.firstChild.textContent = channel ? channel.channelNumber : '';
      row.lastChild.textContent = channel ? channel.channelName : '';
    });
    status.textContent = hint;
    reset();
  }
  function tune() {
    if (pending) return;
    pending = true;
    var channel = list[index];
    status.textContent = 'A abrir ' + channel.channelName + '…';
    function fail() {
      pending = false;
      clearTimeout(watchdog);
      status.textContent = 'Não foi possível abrir. OK para repetir.';
    }
    try {
      var request = bridge = new PalmServiceBridge();
      request.onservicecallback = function (raw) {
        if (bridge !== request || !pending) return;
        try { if (!JSON.parse(raw).returnValue) return fail(); }
        catch (e) { return fail(); }
        clearTimeout(watchdog);
        try { localStorage.setItem('lastChannel',channel.channelId); } catch (e) {}
        window.close();
      };
      watchdog = setTimeout(fail,5000);
      request.call('luna://com.webos.applicationManager/launch', JSON.stringify({
        id:'com.webos.app.livetv', params:{id:'channelChange',channelId:channel.channelId}
      }));
    } catch (e) { fail(); }
  }
  function addRow(i) {
    var row = document.createElement('button');
    row.innerHTML = '<b></b><span></span>';
    row.onmousemove = function () {
      if (!pending && index !== start+i) { index = start+i; draw(); }
    };
    row.onclick = function () {
      if (!pending) { index = start+i; draw(); tune(); }
    };
    rows.push(row);
    document.querySelector('nav').appendChild(row);
  }
  for (var i=0;i<size;i++) addRow(i);
  document.onkeydown = function (e) {
    var k = e.keyCode;
    if (k === 461) { e.preventDefault(); window.close(); return; }
    if (pending) return;
    if (k === 13) { e.preventDefault(); tune(); return; }
    if (k === 38 || k === 40) index = (index + k-39 + list.length) % list.length;
    else if (k === 37 || k === 39) index = Math.max(0,Math.min(list.length-1,index+(k-38)*size));
    else return;
    e.preventDefault();
    draw();
  };
  draw();
}());
