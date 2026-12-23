const audioInput = document.getElementById("audioInput");
const trackListEl = document.getElementById("trackList");
const emptyStateEl = document.getElementById("emptyState");
const playerBarEl = document.getElementById("playerBar");
const audioPlayer = document.getElementById("audioPlayer");

const nowTitleEl = document.getElementById("nowTitle");
const nowStatusEl = document.getElementById("nowStatus");
const playPauseBtn = document.getElementById("playPauseBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const seekBar = document.getElementById("seekBar");
const currentTimeEl = document.getElementById("currentTime");
const durationTimeEl = document.getElementById("durationTime");

let tracks = [];
let currentIndex = -1;
let isSeeking = false;

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function cleanTrackName(filename) {
  return filename.replace(/\.[^/.]+$/, "");
}

function renderTracks() {
  trackListEl.innerHTML = "";
  emptyStateEl.classList.toggle("hidden", tracks.length > 0);
  if (tracks.length === 0) {
    emptyStateEl.style.display = "block";
    return;
  }
  emptyStateEl.style.display = "none";

  tracks.forEach((track, index) => {
    const li = document.createElement("li");
    li.className = `track-item${index === currentIndex ? " active" : ""}`;
    li.innerHTML = `
      <div>
        <div class="track-title">${track.title}</div>
        <div class="track-sub">${track.sizeLabel}</div>
      </div>
      <span>${index === currentIndex && !audioPlayer.paused ? "Playing" : "Play"}</span>
    `;
    li.addEventListener("click", () => playTrack(index));
    trackListEl.appendChild(li);
  });
}

function updateMediaSession(track) {
  if (!("mediaSession" in navigator) || !track) return;

  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: "Local Downloads",
    album: "PulseStream"
  });

  navigator.mediaSession.setActionHandler("play", () => audioPlayer.play());
  navigator.mediaSession.setActionHandler("pause", () => audioPlayer.pause());
  navigator.mediaSession.setActionHandler("previoustrack", () => playPrevious());
  navigator.mediaSession.setActionHandler("nexttrack", () => playNext());
  navigator.mediaSession.setActionHandler("seekto", (details) => {
    if (typeof details.seekTime === "number") {
      audioPlayer.currentTime = details.seekTime;
    }
  });
}

async function playTrack(index) {
  if (index < 0 || index >= tracks.length) return;
  currentIndex = index;
  const track = tracks[currentIndex];

  audioPlayer.src = track.url;
  nowTitleEl.textContent = track.title;
  nowStatusEl.textContent = "Playing in background";
  playerBarEl.classList.remove("hidden");

  updateMediaSession(track);
  renderTracks();

  try {
    await audioPlayer.play();
  } catch (err) {
    nowStatusEl.textContent = "Tap Play to resume";
  }
}

function playNext() {
  if (tracks.length === 0) return;
  const nextIdx = (currentIndex + 1) % tracks.length;
  playTrack(nextIdx);
}

function playPrevious() {
  if (tracks.length === 0) return;
  const prevIdx = (currentIndex - 1 + tracks.length) % tracks.length;
  playTrack(prevIdx);
}

audioInput.addEventListener("change", (event) => {
  const files = Array.from(event.target.files || []);
  if (files.length === 0) return;

  const newTracks = files.map((file) => ({
    title: cleanTrackName(file.name),
    url: URL.createObjectURL(file),
    sizeLabel: `${(file.size / (1024 * 1024)).toFixed(1)} MB`
  }));

  const startIndex = tracks.length === 0 ? 0 : null;
  tracks = tracks.concat(newTracks);
  renderTracks();

  if (startIndex !== null) {
    playTrack(startIndex);
  }
  event.target.value = "";
});

playPauseBtn.addEventListener("click", () => {
  if (currentIndex === -1 && tracks.length > 0) {
    playTrack(0);
    return;
  }
  if (audioPlayer.paused) {
    audioPlayer.play();
  } else {
    audioPlayer.pause();
  }
});

prevBtn.addEventListener("click", playPrevious);
nextBtn.addEventListener("click", playNext);

audioPlayer.addEventListener("play", () => {
  playPauseBtn.textContent = "Pause";
  nowStatusEl.textContent = document.hidden ? "Playing (tab/screen in background)" : "Playing";
  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = "playing";
  }
  renderTracks();
});

audioPlayer.addEventListener("pause", () => {
  playPauseBtn.textContent = "Play";
  nowStatusEl.textContent = "Paused";
  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = "paused";
  }
  renderTracks();
});

audioPlayer.addEventListener("ended", () => {
  playNext();
});

audioPlayer.addEventListener("loadedmetadata", () => {
  seekBar.max = Number.isFinite(audioPlayer.duration) ? audioPlayer.duration : 100;
  durationTimeEl.textContent = formatTime(audioPlayer.duration);
});

audioPlayer.addEventListener("timeupdate", () => {
  if (!isSeeking) {
    seekBar.value = audioPlayer.currentTime || 0;
  }
  currentTimeEl.textContent = formatTime(audioPlayer.currentTime);
  durationTimeEl.textContent = formatTime(audioPlayer.duration);
});

seekBar.addEventListener("input", () => {
  isSeeking = true;
  currentTimeEl.textContent = formatTime(Number(seekBar.value));
});

seekBar.addEventListener("change", () => {
  audioPlayer.currentTime = Number(seekBar.value);
  isSeeking = false;
});

document.addEventListener("visibilitychange", () => {
  if (!audioPlayer.paused) {
    nowStatusEl.textContent = document.hidden
      ? "Playing (tab/screen in background)"
      : "Playing";
  }
});
