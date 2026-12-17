function renderProgramme(panel, channel, expanded) {
  var now = Date.now(), shows = guide[channel.channelId] || [];
  var current, next = [];
  shows.forEach(function (item) {
    if (item[0] <= now && now < item[1]) current = item;
    else if (item[0] > now && next.length < (expanded ? 4 : 1)) next.push(item);
  });
  function clock(t) { return new Date(t).toTimeString().slice(0,5); }
  function line(tag, text) {
    var el = document.createElement(tag);
    el.textContent = text;
    panel.appendChild(el);
    return el;
  }
  panel.textContent = '';
  panel.className = expanded ? 'detail' : '';
  if (!expanded) {
    panel.className='cinema';
    var brand=line('section','');
    var logo=document.createElement('img');
    setLogo(logo,channel);
    brand.appendChild(logo);
    brand.appendChild(document.createTextNode(channel.channelNumber));
    line('time',clock(now));
    var info=line('article','');
    function part(parent,tag,value){
      var node=document.createElement(tag);
      node.textContent=value;
      parent.appendChild(node);
      return node;
    }
    var heading=part(info,'header','●  DIRETO　'+channel.channelName);
    part(heading,'em','');
    part(info,'h1',current ? current[2] : 'Sem programação atual');
    if(current){
      var progress=part(info,'progress','');
      progress.max=current[1]-current[0];
      progress.value=now-current[0];
      var times=part(info,'section','');
      part(times,'span',clock(current[0]));
      part(times,'span','Faltam '+Math.ceil((current[1]-now)/60000)+' min');
      part(times,'span',clock(current[1]));
    }
    if(next.length){
      var following=line('address','');
      part(following,'header','A SEGUIR　'+clock(next[0][0]));
      part(following,'strong',next[0][2]);
    }
    panel.hidden=false;
    return;
  }
  setLogo(line('img',''),channel);
  line('header',channel.channelNumber + '　' + channel.channelName + '　　 ' + clock(now));
  if (current) {
    line('h2',current[2]);
    line('div',clock(current[0])+' – '+clock(current[1])+'　·　Faltam '+Math.ceil((current[1]-now)/60000)+' min');
    var bar = line('progress','');
    bar.max = current[1]-current[0];
    bar.value = now-current[0];
    if (expanded && current[3]) line('p',current[3]);
  } else line('h2','Sem programação atual');
  if (expanded && next.length) line('label','A SEGUIR');
  next.forEach(function(item){
    var tomorrow = new Date(now).toDateString() !== new Date(item[0]).toDateString();
    line('div',(tomorrow ? 'Amanhã ' : '') + clock(item[0])+'　'+item[2]);
  });
  if (expanded && !channel.iptv && window.guideUpdated) {
    var updated = new Date(window.guideUpdated);
    line('small','Guia atualizado a ' + updated.getDate() + '/' + (updated.getMonth()+1) + ' às ' + clock(updated));
  }
  panel.hidden = false;
}
