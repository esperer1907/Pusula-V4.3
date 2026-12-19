// Pusula v4.4 - Chrome YouTube Music Köprüsü (Manifest V3)
(function () {
  if (window.self === window.top) return;

  function notifyReady() {
    try {
      window.parent.postMessage({ type: 'YTM_BRIDGE_READY' }, '*');
    } catch (e) {}
  }

  function readTrackState() {
    let title = '';
    let artist = '';
    let artwork = '';
    let isPlaying = false;

    try {
      const ms = navigator.mediaSession;
      if (ms && ms.metadata) {
        title = ms.metadata.title || '';
        artist = ms.metadata.artist || '';
        if (ms.metadata.artwork && ms.metadata.artwork.length > 0) {
          artwork = ms.metadata.artwork[ms.metadata.artwork.length - 1].src || '';
        }
      }
      if (ms && ms.playbackState) {
        isPlaying = ms.playbackState === 'playing';
      }
    } catch (e) {}

    try {
      const bar = document.querySelector('ytmusic-player-bar');
      if (bar) {
        if (!title) {
          const tEl = bar.querySelector('.title.style-scope.ytmusic-player-bar, yt-formatted-string.title');
          if (tEl) title = (tEl.textContent || '').trim();
        }
        if (!artist) {
          const aEl = bar.querySelector('.byline.style-scope.ytmusic-player-bar, .subtitle yt-formatted-string');
          if (aEl) artist = (aEl.textContent || '').trim();
        }
        if (!artwork) {
          const img = bar.querySelector('img.image, img#img');
          if (img && img.src) artwork = img.src;
        }
        const ppBtn = bar.querySelector('#play-pause-button');
        if (ppBtn) {
          const label = (ppBtn.getAttribute('title') || ppBtn.getAttribute('aria-label') || '').toLowerCase();
          if (label.includes('duraklat') || label.includes('pause')) {
            isPlaying = true;
          } else if (label.includes('oynat') || label.includes('play')) {
            isPlaying = false;
          }
        }
      }
      const video = document.querySelector('video');
      if (video && !video.paused && !video.ended) {
        isPlaying = true;
      }
    } catch (e) {}

    return { title, artist, artwork, isPlaying };
  }

  let lastSentKey = '';
  function broadcastState(force) {
    const st = readTrackState();
    const key = JSON.stringify(st);
    if (force || key !== lastSentKey) {
      lastSentKey = key;
      try {
        window.parent.postMessage({
          type: 'YTM_STATE',
          title: st.title,
          artist: st.artist,
          artwork: st.artwork,
          isPlaying: st.isPlaying
        }, '*');
      } catch (e) {}
    }
  }

  window.addEventListener('message', (event) => {
    if (!event.data || event.data.type !== 'YTM_CMD') return;
    const cmd = event.data.cmd;
    try {
      if (cmd === 'playpause') {
        const btn = document.querySelector('ytmusic-player-bar #play-pause-button');
        if (btn) btn.click();
        else {
          const v = document.querySelector('video');
          if (v) (v.paused ? v.play() : v.pause());
        }
      } else if (cmd === 'next') {
        const btn = document.querySelector('ytmusic-player-bar .next-button');
        if (btn) btn.click();
      } else if (cmd === 'prev') {
        const btn = document.querySelector('ytmusic-player-bar .previous-button');
        if (btn) btn.click();
      }
      setTimeout(() => broadcastState(true), 250);
    } catch (e) {}
  });

  notifyReady();
  setTimeout(notifyReady, 1200);
  setInterval(() => broadcastState(false), 900);
})();
