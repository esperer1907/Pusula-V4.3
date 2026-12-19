(() => {
  // Sadece Kişisel Merkez içindeki iframe'de çalış (normal sekmeleri etkileme)
  if (window.self === window.top) return;

  function postToHub(payload) {
    try {
      window.top.postMessage(payload, '*');
    } catch (e) {}
  }

  function readTrackState() {
    let title = '';
    let artist = '';
    let artwork = '';
    let isPlaying = false;

    const titleEl = document.querySelector('ytmusic-player-bar .title.ytmusic-player-bar, ytmusic-player-bar .title');
    if (titleEl && titleEl.textContent) {
      title = titleEl.textContent.trim();
    }

    const bylineEl = document.querySelector('ytmusic-player-bar .byline.ytmusic-player-bar, ytmusic-player-bar .byline');
    if (bylineEl && bylineEl.textContent) {
      const raw = bylineEl.textContent.replace(/\s+/g, ' ').trim();
      artist = raw.split('•')[0].trim();
    }

    const imgEl = document.querySelector('ytmusic-player-bar img.image');
    if (imgEl && imgEl.src) {
      artwork = imgEl.src;
    }

    // MediaSession fallback
    if (navigator.mediaSession && navigator.mediaSession.metadata) {
      const meta = navigator.mediaSession.metadata;
      if (!title && meta.title) title = meta.title;
      if (!artist && meta.artist) artist = meta.artist;
      if (!artwork && meta.artwork && meta.artwork.length > 0) {
        artwork = meta.artwork[0].src;
      }
    }

    const video = document.querySelector('video');
    if (video) {
      isPlaying = !video.paused && !video.ended && video.readyState > 1;
    } else {
      const playBtn = document.querySelector('#play-pause-button');
      if (playBtn) {
        const lbl = (playBtn.getAttribute('title') || playBtn.getAttribute('aria-label') || '').toLowerCase();
        isPlaying = lbl.includes('duraklat') || lbl.includes('pause');
      }
    }

    return { title, artist, artwork, isPlaying };
  }

  let lastSig = '';
  function emitState(force = false) {
    const st = readTrackState();
    const sig = `${st.title}|${st.artist}|${st.isPlaying}|${st.artwork}`;
    if (force || sig !== lastSig) {
      lastSig = sig;
      postToHub({ type: 'YTM_STATE', ...st });
    }
  }

  // Ana hub'dan gelen kontrol komutlarını uygula
  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || !data.type) return;

    if (data.type === 'YTM_PING') {
      postToHub({ type: 'YTM_BRIDGE_READY' });
      emitState(true);
      return;
    }

    if (data.type === 'YTM_CMD') {
      const cmd = data.cmd;
      if (cmd === 'playpause') {
        const btn = document.querySelector('#play-pause-button');
        if (btn) btn.click();
        else {
          const v = document.querySelector('video');
          if (v) v.paused ? v.play() : v.pause();
        }
      } else if (cmd === 'next') {
        const btn = document.querySelector('.next-button');
        if (btn) btn.click();
      } else if (cmd === 'prev') {
        const btn = document.querySelector('.previous-button');
        if (btn) btn.click();
      }
      setTimeout(() => emitState(true), 250);
    }
  });

  // İlk bağlantı sinyali ve periyodik senkronizasyon
  postToHub({ type: 'YTM_BRIDGE_READY' });
  setTimeout(() => emitState(true), 1000);
  setInterval(() => emitState(false), 900);
})();
