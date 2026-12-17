(function () {
  'use strict';
  var queries = [
    ['Lista de canais','apiadapter/tv/getChannelList','channelList','channelName'],
    ['Fontes de sinal','tv.channel/getChannelModeList','channelModeList','channelModeName'],
    ['Canal atual','tv.channel/getCurrentChannelId','channelId'],
    ['Sistema','tv.systemproperty/getSystemInfo','firmwareVersion',null,{keys:['firmwareVersion']}]
  ];
  var selected = 0, request = 0, bridge, rows = [], page = 0;
  var buttons = [], title = document.getElementById('title');
  var detail = document.getElementById('detail');
  function select(index) {
    selected = (index + queries.length) % queries.length;
    buttons.forEach(function (b,i) { b.className = selected === i ? 'selected' : ''; });
  }
  function showPage() {
    detail.textContent = rows.slice(page,page+7).join('\n');
    if (rows.length > 7) title.textContent = rows.length + ' canais　← →';
  }
  function channelLabel(item) {
    return item.channelNumber + '　 ' + item.channelName;
  }
  function read() {
    var q = queries[selected], id = ++request;
    rows = []; page = 0;
    document.getElementById('label').textContent = q[0].toUpperCase();
    title.textContent = 'A consultar…';
    detail.textContent = '';
    function finish(heading, message) {
      if (request !== id) return;
      request++;
      if (q[2] === 'channelList' && !rows.length) {
        rows = savedChannels.map(channelLabel);
        document.getElementById('label').textContent = 'CANAIS  /  CÓPIA LOCAL';
        showPage();
        return;
      }
      title.textContent = heading;
      detail.textContent = message;
    }
    try {
      bridge = new PalmServiceBridge();
      bridge.onservicecallback = function (raw) {
        if (request !== id) return;
        try {
          var data = JSON.parse(raw), value = data[q[2]];
          if (!data.returnValue || value == null) {
            finish('Consulta indisponível', (data.errorText || 'Resposta inesperada') + ' ' + (data.errorCode || '') + '\n' + q[1]);
          } else if (Array.isArray(value)) {
            rows = value.map(function (item) { if (item.channelNumber) return channelLabel(item); return item[q[3]] || item.channelId || 'Sem nome'; });
            finish(rows.length ? q[0] : 'Lista vazia','');
            showPage();
          } else if (q[2] === 'channelId') {
            var match = savedChannels.filter(function (c) { return c.channelId === value; })[0];
            finish(q[0],match ? channelLabel(match) : String(value));
          } else finish(q[0], String(value));
        } catch (e) { finish('Resposta inválida',q[1]); }
      };
      bridge.call('luna://com.webos.service.' + q[1],JSON.stringify(q[4] || {}));
      setTimeout(function () { finish('Sem resposta','Prima OK para repetir.'); },5000);
    } catch (e) { finish('Serviço indisponível','Abra a aplicação na televisão LG.'); }
  }
  queries.forEach(function (q,i) {
    var b = document.createElement('button');
    b.textContent = q[0];
    b.onmouseover = function () { select(i); };
    b.onclick = function () { select(i); read(); };
    document.querySelector('nav').appendChild(b);
    buttons.push(b);
  });
  document.onkeydown = function (e) {
    var k = e.keyCode;
    if (k === 461) window.close();
    else if (k === 13) read();
    else if (k === 38 || k === 40) select(selected + k - 39);
    else if (k === 37 || k === 39) {
      if (rows.length) {
        page = Math.max(0,Math.min(7*Math.floor((rows.length-1)/7),page + (k-38)*7));
        showPage();
      }
    } else return;
    e.preventDefault();
  };
  select(0);
  read();
}());
