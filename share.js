const dialog = document.querySelector('#sharing');
document.querySelector('#qr').onclick = () => dialog.showModal();
function pauseOthers(active) {
  document.querySelectorAll('.film video,audio').forEach(media => {
    if (media !== active) media.pause();
  });
  if (active !== audio) {
    dinnerActive = false;
    picture.pause();
  }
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
const dinner = document.querySelector('#dinner');
const picture = document.querySelector('#dinner-picture');
const credit = document.querySelector('#credit');
let dinnerActive = false;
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
const history = [];
let position = -1;
async function advance(back = false) {
  dinnerActive = true;
  await ready;
  if (!tracks.length || !dinnerActive) return;
  if (back === true) position = Math.max(0, position - 1);
  else {
    position++;
    if (position === history.length) {
      if (!queue.length) shuffle();
      history.push(queue.pop());
    }
  }
  const item = previous = history[position];
  document.querySelector('#prev').disabled = position === 0;
  const current = ++selection;
  if (stream) { stream.destroy(); stream = null; }
  audio.pause();
  credit.textContent = item.title + ' - ' + item.artist;
  track.textContent = item.title;
  document.querySelector('#artist').textContent = item.artist;
  next.disabled = false;
  const play = () => current === selection && dinnerActive && audio.play().catch(() => {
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
  else { dinnerActive = false; audio.pause(); picture.pause(); }
};
next.onclick = advance;
audio.onended = advance;
audio.onplay = () => { dinnerActive = true; pauseOthers(audio); picture.play().catch(() => { track.textContent = '사진 영상을 재생할 수 없습니다.'; }); wakeControls(); listen.textContent = '일시정지'; };
audio.onpause = () => { listen.textContent = '재생'; };
document.querySelector('#prev').onclick = () => advance(true);
const volume = document.querySelector('#volume');
const mute = document.querySelector('#mute');
const seek = document.querySelector('#seek');
const elapsed = document.querySelector('#elapsed');
const duration = document.querySelector('#duration');
audio.volume = Number(volume.value) / 100;
function syncVolume() {
  const silent = audio.muted || audio.volume === 0;
  volume.value = audio.muted ? 0 : Math.round(audio.volume * 100);
  document.querySelector('#level').value = volume.value + '%';
  mute.setAttribute('aria-pressed', String(silent));
  mute.textContent = silent ? '음소거 해제' : '음소거';
}
volume.oninput = () => {
  audio.volume = Number(volume.value) / 100;
  audio.muted = audio.volume === 0;
  syncVolume();
};
mute.onclick = () => {
  if (audio.volume === 0) {
    audio.volume = 0.75;
    audio.muted = false;
  } else audio.muted = !audio.muted;
  syncVolume();
};
audio.addEventListener('volumechange', syncVolume);
syncVolume();
function clock(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
function syncTime() {
  const end = Number.isFinite(audio.duration) ? audio.duration : 0;
  seek.disabled = !end;
  seek.max = end;
  seek.value = audio.currentTime;
  elapsed.textContent = clock(audio.currentTime);
  duration.textContent = clock(end);
  seek.setAttribute('aria-valuetext', elapsed.textContent + ' / ' + duration.textContent);
}
for (const event of ['timeupdate','durationchange','emptied']) audio.addEventListener(event, syncTime);
seek.oninput = () => { if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value); };
const full = document.querySelector('#fullscreen');
let idleTimer;
function expanded() {
  return document.fullscreenElement === dinner || dinner.classList.contains('expanded');
}
function wakeControls() {
  clearTimeout(idleTimer);
  dinner.classList.remove('idle');
  if (expanded()) idleTimer = setTimeout(() => {
    if (!audio.paused && !dinner.querySelector(':focus-visible')) dinner.classList.add('idle');
  }, 3000);
}
function syncFullscreen() {
  const on = expanded();
  full.textContent = on ? '전체화면 종료' : '전체화면';
  full.setAttribute('aria-pressed', String(on));
  document.body.classList.toggle('dinner-expanded', on);
  wakeControls();
}
full.onclick = async () => {
  if (document.fullscreenElement === dinner) await document.exitFullscreen();
  else if (dinner.classList.contains('expanded')) dinner.classList.remove('expanded');
  else {
    try { await dinner.requestFullscreen(); }
    catch { dinner.classList.add('expanded'); }
  }
  syncFullscreen();
};
document.addEventListener('fullscreenchange', syncFullscreen);
for (const event of ['pointermove','pointerdown','keydown','focusin','focusout']) dinner.addEventListener(event, wakeControls);
audio.addEventListener('pause', wakeControls);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && dinner.classList.contains('expanded')) {
    dinner.classList.remove('expanded');
    syncFullscreen();
  }
});

async function rotatePortraits() {
  const images = Array.from(document.querySelectorAll('.hero-image img'));
  const loaded = await Promise.allSettled(images.map(image => image.decode()));
  const portraits = images.filter((_, index) => loaded[index].status === 'fulfilled');
  if (portraits.length < 2) return;
  let index = 0;
  let timer;
  function schedule() {
    clearInterval(timer);
    if (document.hidden) return;
    timer = setInterval(() => {
      const previous = portraits[index];
      index = (index + 1) % portraits.length;
      portraits.forEach(image => image.classList.remove('entering','outgoing'));
      previous.classList.add('outgoing');
      portraits[index].classList.add('entering');
    }, 2000);
  }
  schedule();
  document.addEventListener('visibilitychange', schedule);
}
rotatePortraits();
