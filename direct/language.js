var portuguese={
  "Green · Send titles to Cinemeta for posters":"Verde · Enviar títulos ao Cinemeta para cartazes",
  "On":"Ativo",
  "Off":"Inativo",
  "Today":"Hoje",
  "Tomorrow":"Amanhã",
  "Live":"Em direto",
  "Program":"Programa",
  "Source":"Fonte",
  "List":"Lista",
  "Favorite":"Favorito",
  "Now":"Agora",
  "OK Watch":"OK Ver",
  "Red · Themes":"Vermelho · Temas",
  "Color themes":"Temas de cores",
  "Lagoon":"Lagoa",
  "Midnight":"Meia-noite",
  "Forest":"Floresta",
  "Orchid":"Orquídea",
  "↑ ↓ Preview　 OK Save　 Back Cancel":"↑ ↓ Pré-visualizar　 OK Guardar　 Voltar Cancelar",
  "Could not save. Press Back to cancel.":"Não foi possível guardar. Voltar para cancelar.",
  "← → Page　 OK Watch　 Green · Audio and subtitles": "← → Página　 OK Ver　 Verde · Áudio e legendas",
  "Channel ": "Canal ",
  " unavailable": " indisponível",
  "No signal. Press OK to retry or Yellow to select a source.": "Sem emissão. OK para repetir ou amarelo para escolher a fonte.",
  "　 Connecting…": "　 A ligar…",
  "No information": "Sem informação",
  "OK Watch　 ← → Page": "OK Ver　 ← → Página",
  "●  LIVE　": "●  DIRETO　",
  "No current listing": "Sem programação atual",
  " min left": " min restantes",
  "UP NEXT　": "A SEGUIR　",
  "UP NEXT": "A SEGUIR",
  "Tomorrow ": "Amanhã ",
  "Guide updated on ": "Guia atualizado a ",
  " at ": " às ",
  "No listings for this time": "Sem programação para esta hora",
  "Press Green in the guide to add favorites": "Usa a tecla verde no guia para adicionar favoritos",
  "No channels available": "Sem canais disponíveis",
  "0 channels": "0 canais",
  "OK  Watch live　　 ← →  30 min　　 Green · Favorite　　 Yellow · Source　　 Blue · List　　 ": "OK  Ver em direto　　 ← →  30 min　　 Verde · Favorito　　 Amarelo · Fonte　　 Azul · Lista　　 ",
  "CH ±  Reorder": "CH ±  Reordenar",
  "Back  Exit": "Voltar  Sair",
  "TV guide": "Guia TV",
  "Favorites": "Favoritos",
  "Recent": "Recentes",
  "Applying…": "A aplicar…",
  "The TV rejected the selection. Try again.": "A TV recusou a seleção. Tenta novamente.",
  "Audio and subtitles": "Áudio e legendas",
  "AUDIO LANGUAGE": "IDIOMA DO ÁUDIO",
  "Track ": "Faixa ",
  " · Audio description": " · Audiodescrição",
  "Audio unavailable": "Áudio indisponível",
  "SUBTITLES": "LEGENDAS",
  "Could not load subtitles.": "Não foi possível consultar as legendas.",
  "No selectable subtitles on this broadcast.": "Esta emissão não anuncia legendas selecionáveis.",
  "Off": "Desativadas",
  "Subtitles": "Legendas",
  " · Teletext": " · Teletexto",
  " · Hearing impaired": " · Acessibilidade",
  "This changes the TV subtitle setting.": "A seleção altera a definição de legendas da TV.",
  "↑ ↓ Select　 OK Apply　 Back Close": "↑ ↓ Escolher　 OK Aplicar　 Voltar Fechar",
  "Waiting for the TV to confirm.": "A TV ainda não confirmou a seleção.",
  "Checking broadcast…": "A consultar a emissão…",
  "Channel source": "Fonte de emissão",
  "DVB　 Antenna / cable": "DVB　 Antena / cabo",
  "Primary source · ": "Fonte principal · ",
  "↑ ↓ Select　 OK Watch　 Back Close": "↑ ↓ Escolher　 OK Ver　 Voltar Fechar",
  "Connection unavailable or expired. Check your network and reopen this menu.": "Ligação indisponível ou expirada. Verifica a rede e reabre este menu.",
  "Lineup saved. Applying…": "Grelha guardada. A aplicar…",
  "Sources saved. Updating channels…": "Fontes guardadas. A atualizar a grelha…",
  "Open this address in a browser on the same network.": "No PC ligado à mesma rede, abre este endereço no navegador.",
  "Pairing code · ": "Código de ligação · ",
  "Checking channels and listings…": "A validar os canais e a programação…",
  "Connected. Organize channels or set up sources in your browser.": "PC ligado. Organiza os canais ou configura as fontes.",
  "Keep this menu open until you finish.": "Mantém este menu aberto até terminar.",
  "No response. Close this menu and try again.": "Sem resposta. Fecha o menu e tenta novamente.",
  "Starting local setup…": "A abrir a ligação local…",
  "Guide unavailable": "Guia indisponível",
  "Set up your channels": "Configurar canais",
  "No broadcast channels found. Scan for channels in LG settings and reopen TV, or connect an IPTV source.": "Não foram encontrados canais de antena ou cabo. Faz uma pesquisa nas definições da LG e reabre a app TV ou adiciona uma fonte IPTV.",
  "OK　 Set up IPTV": "OK　 Configurar IPTV",
  "Back　 Exit": "Voltar　 Sair",
  "Channels and IPTV": "Canais e IPTV",
  "Unencrypted HTTP · Use a trusted network only.": "HTTP sem cifragem · Usa apenas uma rede de confiança.",
  "Back　 ·　 Disconnect": "Voltar　 ·　 Fechar ligação",
  "0　 Set up": "0　 Configurar",
  "Channels": "Canais",
  "Yellow · Source": "Amarelo · Fonte",
  "Blue · Language": "Azul · Idioma",
  "Sports": "Desporto",
  "Kids": "Infantis",
  "Other": "Outros",
  "General and news": "Generalistas e notícias",
  "Movies and series": "Cinema e séries",
  "World news": "Notícias internacionais",
  "Music": "Música",
  "Documentaries and lifestyle": "Documentários e lazer",
  "International": "Internacionais"
};
var language=/^pt/i.test(navigator.language||'')?'pt-PT':'en';
try{
  var preferredLanguage=localStorage.getItem('language');
  if(preferredLanguage==='pt-PT'||preferredLanguage==='en')language=preferredLanguage;
}catch(e){}
function tr(key){
  return language==='pt-PT' && Object.prototype.hasOwnProperty.call(portuguese,key)?portuguese[key]:key;
}
function applyLanguage(){
  document.documentElement.lang=language;
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'),function(node){
    if(!node.dataset.i18n)node.dataset.i18n=node.textContent;
    node.textContent=tr(node.dataset.i18n);
  });
  document.getElementById('language').textContent=tr('Blue · Language')+'　'+(language==='pt-PT'?'PT':'EN');
}
function toggleLanguage(){
  language=language==='en'?'pt-PT':'en';
  try{localStorage.setItem('language',language);}catch(e){}
  applyLanguage();
  document.dispatchEvent(new Event('languagechanged'));
}
document.getElementById('language').onclick=function(e){e.stopPropagation();toggleLanguage();};
applyLanguage();
