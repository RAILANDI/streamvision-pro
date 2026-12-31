const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const video=$("#video"); let hls=null, channels=[], vod=[], series=[], currentView="home";
const DEFAULT_PLAYLIST="https://iptv-org.github.io/iptv/countries/br.m3u";
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function go(view){currentView=view;["homeContent","liveView","moviesView","seriesView","settingsView"].forEach(id=>$("#"+id).classList.add("hidden"));$("#hero").classList.toggle("hidden",view!=="home");$("#nowSection").classList.toggle("hidden",view==="settings");const map={home:"homeContent",live:"liveView",movies:"moviesView",series:"seriesView",settings:"settingsView"};$("#"+map[view]).classList.remove("hidden");$$(".nav").forEach(b=>b.classList.toggle("active",b.dataset.view===view));window.scrollTo({top:0,behavior:"smooth"});}
$$("[data-view]").forEach(b=>b.onclick=()=>go(b.dataset.view));$$("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));$("#settingsBtn").onclick=()=>go("settings");
function setPlayerStatus(message){$("#playerStatus").textContent=message;}
video.addEventListener("playing",()=>setPlayerStatus("Ao vivo"));
video.addEventListener("waiting",()=>setPlayerStatus("Carregando transmissão…"));
video.addEventListener("error",()=>{const e=video.error;setPlayerStatus(e?({2:"Falha de rede ou URL indisponível",3:"Formato de vídeo incompatível",4:"Fonte não suportada ou bloqueada"}[e.code]||"Erro ao reproduzir"):"Erro ao reproduzir");});
async function play(item){
  if(!item||!item.url)return;
  if(hls){hls.destroy();hls=null;}
  video.pause();video.removeAttribute("src");video.load();
  $("#playerOverlay").classList.add("hidden");
  $("#playingTitle").textContent=item.name||item.title||"Conteúdo";
  $("#playingSubtitle").textContent=item.group||item.type||"StreamVision PRO";
  setPlayerStatus("Conectando…");
  const url=item.url.trim(),isHls=/\\.m3u8(?:$|[?#])/i.test(url);
  try{
    if(isHls&&window.Hls&&Hls.isSupported()){
      hls=new Hls({enableWorker:true,lowLatencyMode:true,manifestLoadingTimeOut:20000,fragLoadingTimeOut:30000});
      hls.on(Hls.Events.MANIFEST_PARSED,()=>video.play().catch(()=>setPlayerStatus("Toque em ▶ para iniciar")));
      hls.on(Hls.Events.ERROR,(_,data)=>{
        if(!data.fatal)return;
        if(data.type===Hls.ErrorTypes.NETWORK_ERROR){setPlayerStatus("Falha de rede — tentando reconectar…");hls.startLoad();}
        else if(data.type===Hls.ErrorTypes.MEDIA_ERROR){setPlayerStatus("Recuperando mídia…");hls.recoverMediaError();}
        else setPlayerStatus("Transmissão indisponível, bloqueada ou incompatível");
      });
      hls.loadSource(url);hls.attachMedia(video);
    }else{
      video.src=url;
      video.play().catch(()=>setPlayerStatus("Toque em ▶ para iniciar"));
    }
  }catch(error){setPlayerStatus("Não foi possível abrir esta fonte");console.error("StreamVision player:",error);}
  $("#nowSection").scrollIntoView({behavior:"smooth",block:"start"});
}
function parseM3U(txt){
  const lines=txt.replace(/^\\uFEFF/,"").split(/\\r?\\n/);let out=[],meta=null;
  const attr=(line,key)=>{
    const re=new RegExp("(?:^|\\\\s)"+key+"=(?:\\\"([^\\\"]*)\\\"|'([^']*)'|([^\\\\s]+))","i");
    const m=line.match(re);return m?(m[1]||m[2]||m[3]||""):"";
  };
  for(const raw of lines){
    const line=raw.trim();if(!line)continue;
    if(/^#EXTINF:/i.test(line)){
      const comma=line.indexOf(","),name=comma>=0?line.slice(comma+1).trim():"Canal";
      meta={name:name||attr(line,"tvg-name")||"Canal",group:attr(line,"group-title")||"Outros",logo:attr(line,"tvg-logo")};
    }else if(!line.startsWith("#")&&meta){out.push({...meta,url:line});meta=null;}
  }
  return out;
}
async function loadChannels(){
  const saved=localStorage.getItem("sv_playlist_url"),src=saved||DEFAULT_PLAYLIST;
  $("#channelGrid").innerHTML='<p class="note">Carregando canais públicos…</p>';
  try{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
    const r=await fetch(src,{signal:controller.signal,cache:"no-store"});clearTimeout(timer);
    if(!r.ok)throw Error("Servidor respondeu HTTP "+r.status);
    const body=await r.text();
    if(!body.trimStart().startsWith("#EXTM3U"))throw Error("A URL não retornou uma playlist M3U válida");
    channels=parseM3U(body);if(!channels.length)throw Error("A playlist não contém entradas de canais");
    renderChannels();renderFeatured();
    $("#channelNote").textContent=saved?"Playlist pessoal carregada. A disponibilidade depende do provedor.":"Lista comunitária de transmissões públicas carregada. Ela não fornece pacotes de TV por assinatura.";
  }catch(e){
    const reason=e.name==="AbortError"?"Tempo de conexão esgotado":e.message||"Falha de rede";
    $("#channelGrid").innerHTML='<p class="note">Não foi possível carregar a playlist: '+esc(reason)+'. Confira a URL, CORS e conexão, ou importe o arquivo M3U/M3U8 fornecido pelo seu provedor.</p>';
    $("#featuredChannels").innerHTML='<p class="note">Nenhuma transmissão carregada. Configure uma fonte válida em Configurações.</p>';
    setPlayerStatus("Aguardando uma fonte válida");
  }
}
function channelCard(c){return `<article class="media-card" data-channel="${esc(c.name)}"><div class="poster">${c.logo?`<img loading="lazy" src="${esc(c.logo)}" onerror="this.remove()">`:"▣"}<span class="live-tag">AO VIVO</span></div><div class="card-info"><b>${esc(c.name)}</b><small>${esc(c.group||"TV")}</small></div></article>`;}
function renderChannels(){const q=($("#channelSearch")?.value||"").toLowerCase(),g=$("#channelGroup")?.value||"";const list=channels.filter(c=>c.name.toLowerCase().includes(q)&&(!g||c.group===g));$("#channelGrid").innerHTML=list.slice(0,500).map(channelCard).join("")||'<p class="note">Nenhum canal encontrado.</p>';$$("[data-channel]").forEach(el=>el.onclick=()=>{const c=channels.find(x=>x.name===el.dataset.channel);play(c);});const groups=[...new Set(channels.map(c=>c.group).filter(Boolean))].sort();const select=$("#channelGroup"),old=select.value;select.innerHTML='<option value="">Todas as categorias</option>'+groups.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");select.value=old;}
$("#channelSearch").oninput=renderChannels;$("#channelGroup").onchange=renderChannels;$("#reloadChannels").onclick=loadChannels;
function renderFeatured(){const list=channels.slice(0,8);$("#featuredChannels").innerHTML=list.map(channelCard).join("")||'<p class="note">Carregando canais públicos…</p>';$$("[data-channel]").forEach(el=>el.onclick=()=>{go("live");const c=channels.find(x=>x.name===el.dataset.channel);if(c)play(c);});}
function renderVod(){const q=$("#movieSearch").value.toLowerCase();const items=vod.filter(x=>(x.title||x.name||"").toLowerCase().includes(q));$("#movieGrid").innerHTML=items.map(x=>`<article class="media-card" data-vod="${esc(x.title||x.name)}"><div class="poster">${x.poster?`<img src="${esc(x.poster)}" loading="lazy">`:"▣"}</div><div class="card-info"><b>${esc(x.title||x.name)}</b><small>${esc(x.year||"Filme")} · ${esc(x.description||"Catálogo importado").slice(0,65)}</small></div></article>`).join("")||'<p class="note">Nenhum título no catálogo. Pesquise no Internet Archive ou importe seu catálogo autorizado.</p>';$$("[data-vod]").forEach(el=>el.onclick=()=>{const x=vod.find(y=>(y.title||y.name)===el.dataset.vod);play({name:x.title||x.name,url:x.url,type:"Filme"});});}
async function searchArchive(){const q=$("#movieSearch").value.trim();if(!q)return;$("#movieGrid").innerHTML='<p class="note">Pesquisando no Internet Archive…</p>';try{const u="https://archive.org/advancedsearch.php?q="+encodeURIComponent(`mediatype:movies AND (${q})`)+"&fl[]=identifier,title,year,description&rows=30&page=1&output=json";const r=await fetch(u);const data=await r.json();const docs=data.response.docs;const results=await Promise.all(docs.map(async d=>{try{const m=await fetch(`https://archive.org/metadata/${encodeURIComponent(d.identifier)}`).then(x=>x.json());const f=(m.files||[]).find(f=>/\.(mp4|webm|ogv)$/i.test(f.name)&&!f.name.includes("_thumb"));if(!f)return null;return {title:d.title||d.identifier,year:d.year||"",description:d.description||"Internet Archive",poster:`https://archive.org/services/img/${d.identifier}`,url:`https://archive.org/download/${d.identifier}/${encodeURIComponent(f.name)}`};}catch{return null;}}));vod=results.filter(Boolean);renderVod();}catch(e){$("#movieGrid").innerHTML='<p class="note">A busca não respondeu. Tente novamente ou importe um JSON.</p>';}}
$("#searchMovies").onclick=searchArchive;$("#movieSearch").onkeydown=e=>{if(e.key==="Enter")searchArchive();};
function importFile(){const input=$("#fileInput");input.value="";input.click();}
$("#loadPlaylist").onclick=()=>{$("#fileInput").accept=".m3u,.m3u8,.txt";$("#fileInput").onchange=async e=>{const f=e.target.files[0];if(!f)return;channels=parseM3U(await f.text());renderChannels();renderFeatured();go("live");};importFile();};
function importVod(){const input=$("#fileInput");input.accept=".json";input.onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());vod=data.movies||data.films||data;series=data.series||[];renderVod();renderSeries();}catch{alert("JSON inválido.");}};importFile();}
$("#loadVod").onclick=importVod;$("#importVodSettings").onclick=importVod;$("#loadSeries").onclick=importVod;
function renderSeries(){$("#seriesGrid").innerHTML=series.map(s=>`<article class="media-card"><div class="poster">▤</div><div class="card-info"><b>${esc(s.title||s.name)}</b><small>${(s.seasons||[]).length} temporada(s)</small></div></article>`).join("")||'<p class="note">Nenhuma série importada ainda.</p>';}
$("#savePlaylist").onclick=()=>{const u=$("#playlistUrl").value.trim();if(!u)return alert("Informe a URL da playlist.");localStorage.setItem("sv_playlist_url",u);loadChannels();alert("Fonte salva.");};
$("#resetApp").onclick=()=>{localStorage.removeItem("sv_playlist_url");$("#playlistUrl").value="";loadChannels();};
$("#searchToggle").onclick=()=>$("#searchBar").classList.toggle("hidden");$("#searchClose").onclick=()=>$("#searchBar").classList.add("hidden");$("#searchInput").oninput=e=>{const q=e.target.value.toLowerCase();if(currentView==="live")$("#channelSearch").value=q,renderChannels();else $("#movieSearch").value=q,renderVod();};
$("#fullscreenBtn").onclick=()=>{const p=$(".player-wrap");if(p.requestFullscreen)p.requestFullscreen();};
if($("#playlistUrl"))$("#playlistUrl").value=localStorage.getItem("sv_playlist_url")||"";loadChannels();if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));