# StreamVision PRO

PWA responsiva em estilo streaming, com player no topo, TV ao vivo, pesquisa de filmes de domínio público e importação de playlists/catálogos autorizados.

## Executar
Sirva esta pasta por HTTPS ou localhost (service worker exige contexto seguro). Exemplo:
`python -m http.server 8080`
Abra `http://localhost:8080`.

## Instalar no iPhone
Publique a pasta em um host HTTPS (por exemplo, GitHub Pages). No Safari, abra o endereço, toque em Compartilhar e escolha **Adicionar à Tela de Início**.

## Fontes e direitos
- A lista padrão usa o diretório comunitário IPTV-org para streams públicos; disponibilidade pode mudar e nem todos os streams são garantidos.
- Para canais por assinatura, use somente uma playlist/URL fornecida legitimamente pelo seu provedor e autorizada para seu uso. O app não desbloqueia canais, não fornece credenciais e não contorna DRM.
- Filmes pesquisados usam metadados e arquivos do Internet Archive; confira a licença e os direitos de cada item.
- Para catálogo próprio, importe JSON. Cada item pode conter `title`, `url`, `poster`, `year` e `description`. Séries podem conter `seasons` e `episodes`.

## APK Android
Este pacote é uma PWA. Pode ser instalado no Android pelo navegador; para gerar APK nativo, configure um wrapper Trusted Web Activity (TWA) com domínio HTTPS verificado.