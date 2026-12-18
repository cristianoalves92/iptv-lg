function createThemes(onClose){
  'use strict';
  var names=['Cinema','Lagoon','Midnight','Forest','Orchid','OLED'];
  var panel=document.getElementById('themes'), rows=[], chosen=0, cursor=0;
  try{chosen=Math.max(0,names.indexOf(localStorage.getItem('theme')));}catch(e){}
  function preview(i){
    cursor=(i+names.length)%names.length;
    document.documentElement.setAttribute('data-theme',names[cursor]);
    rows.forEach(function(row,n){
      row.className=n===cursor?'preview':'';
      row.setAttribute('aria-pressed',String(n===chosen));
    });
  }
  function close(save){
    if(panel.hidden)return;
    if(save){
      try{localStorage.setItem('theme',names[cursor]);}
      catch(e){panel.querySelector('footer').textContent=tr('Could not save. Press Back to cancel.');return;}
      chosen=cursor;
    }
    preview(chosen);
    panel.hidden=true;
    document.body.classList.remove('choosing');
    onClose();
  }
  names.forEach(function(name,i){
    var row=document.createElement('button'), swatch=document.createElement('span');
    swatch.setAttribute('data-theme',name);
    row.appendChild(swatch);
    row.appendChild(document.createTextNode(name));
    row.onmouseenter=function(){preview(i);};
    row.onclick=function(e){e.stopPropagation();preview(i);close(true);};
    panel.querySelector('div').appendChild(row);
    rows.push(row);
  });
  preview(chosen);
  return {
    visible:function(){return !panel.hidden;},
    open:function(){
      rows.forEach(function(row,i){row.lastChild.nodeValue=tr(names[i]);});
      panel.querySelector('footer').textContent=tr('↑ ↓ Preview　 OK Save　 Back Cancel');
      document.body.classList.add('choosing');
      panel.hidden=false;
      preview(chosen);
    },
    cancel:function(){close(false);},
    key:function(k){
      if(k===38 || k===37)preview(cursor-1);
      else if(k===40 || k===39)preview(cursor+1);
      else if(k===13)close(true);
      else if(k===461 || k===403)close(false);
    }
  };
}
