# Sintoniza

Aplicação para LG webOS com canais DVB e IPTV, guia de programação e seleção de fonte pelo comando. A versão principal está em `direct/` e o serviço IPTV em `iptv-service/`.

## Preparação local

Com Node.js, webOS CLI e acesso SSH root à TV, configura o perfil `tv` no webOS CLI e verifica a chave SSH da TV. Na raiz do projeto, executa `scripts/sync` para atualizar as listas de canais e inicializar os ficheiros locais em falta. A configuração IPTV pode ser feita pelo browser através do endereço mostrado na aplicação.

Para instalar a aplicação na TV, executa `scripts/install-direct`. Os pacotes IPK, a configuração IPTV, as listas sintonizadas e a programação gerada ficam fora do Git.
