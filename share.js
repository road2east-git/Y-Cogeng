const dialog = document.querySelector('#sharing');
document.querySelector('#qr').onclick = () => dialog.showModal();
function pauseOthers(active) {
  document.querySelectorAll('video,audio').forEach(media => {
    if (media !== active) media.pause();
  });
}
for (const film of document.querySelectorAll('.film')) {
  const video = film.querySelector('video');
  const start = film.querySelector('.start');
  const sound = film.querySelector('.sound');
  const status = film.querySelector('.status');
  function enableSound() {
    video.muted = false;
    if (video.volume === 0) video.volume = 0.75;
  }
  start.onclick = async () => {
    try { enableSound(); await video.play(); }
    catch { start.hidden = true; status.textContent = '영상 아래의 재생 버튼을 눌러 주세요.'; }
  };
  sound.onclick = () => {
    if (video.muted || video.volume === 0) enableSound();
    else video.muted = true;
  };
  video.onvolumechange = () => {
    sound.textContent = video.muted || video.volume === 0 ? '소리 켜기' : '소리 끄기';
  };
  video.onplay = () => { pauseOthers(video); start.hidden = true; status.textContent = ''; };
  video.onerror = () => { start.hidden = true; status.textContent = '영상을 불러오지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.'; };
}
window.addEventListener('pagehide', () => pauseOthers(null));
const audio = document.querySelector('audio');
const listen = document.querySelector('#listen');
const next = document.querySelector('#next');
const track = document.querySelector('#track');
let tracks = [], queue = [], previous, stream, selection = 0;
const ready = fetch('music/list.json').then(r => r.json()).then(list => { tracks = list; }).catch(() => { track.textContent = '음악 목록을 불러오지 못했습니다.'; });
function shuffle() {
  queue = [...tracks];
  for (let i = queue.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  if (queue.length > 1 && queue.at(-1) === previous) [queue[0],queue[queue.length-1]] = [queue.at(-1),queue[0]];
}
async function advance() {
  await ready;
  if (!tracks.length) return;
  if (!queue.length) shuffle();
  const item = previous = queue.pop();
  const current = ++selection;
  if (stream) { stream.destroy(); stream = null; }
  audio.pause();
  track.textContent = item.title + ' - ' + item.artist;
  next.disabled = false;
  const play = () => audio.play().catch(() => {
    if (current === selection) listen.textContent = '재생';
  });
  if (audio.canPlayType('application/vnd.apple.mpegurl')) {
    audio.src = item.url;
    play();
  } else if (window.Hls && Hls.isSupported()) {
    stream = new Hls();
    stream.on(Hls.Events.ERROR, (_, data) => {
      if (data.fatal) track.textContent = '곡을 불러오지 못했습니다. 다음 곡을 선택해 주세요.';
    });
    stream.loadSource(item.url);
    stream.attachMedia(audio);
    stream.on(Hls.Events.MANIFEST_PARSED, play);
  } else { track.textContent = '이 브라우저에서 음악 스트리밍을 지원하지 않습니다.'; }
}
listen.onclick = () => {
  if (!previous) advance();
  else if (audio.paused) audio.play().catch(() => { track.textContent = '다음 곡을 선택해 주세요.'; });
  else audio.pause();
};
next.onclick = advance;
audio.onended = advance;
audio.onplay = () => { pauseOthers(audio); listen.textContent = '일시정지'; };
audio.onpause = () => { listen.textContent = '재생'; };
