// Neon Music App Logic

let player;
let isPlaying = false;
let currentSongIndex = -1;
let playlist = [];
let progressInterval;

// Load playlist from localStorage
function init() {
    const savedPlaylist = localStorage.getItem('neon_music_playlist');
    if (savedPlaylist) {
        playlist = JSON.parse(savedPlaylist);
        renderPlaylist();
    }
}

// YouTube Iframe API setup
function onYouTubeIframeAPIReady() {
    player = new YT.Player('youtube-player-container', {
        height: '0',
        width: '0',
        videoId: '',
        playerVars: {
            'playsinline': 1,
            'controls': 0,
            'disablekb': 1,
            'fs': 0,
            'rel': 0
        },
        events: {
            'onReady': onPlayerReady,
            'onStateChange': onPlayerStateChange,
            'onError': onPlayerError
        }
    });
}

function onPlayerReady(event) {
    console.log("YouTube Player Ready");
    updateUIForCurrentTrack();
}

function onPlayerStateChange(event) {
    if (event.data == YT.PlayerState.PLAYING) {
        isPlaying = true;
        updatePlayPauseButton();
        startProgressTracking();
    } else if (event.data == YT.PlayerState.PAUSED || event.data == YT.PlayerState.ENDED) {
        isPlaying = false;
        updatePlayPauseButton();
        stopProgressTracking();
        
        if (event.data == YT.PlayerState.ENDED) {
            nextTrack();
        }
    }
}

function onPlayerError(e) {
    console.error("YT Player Error:", e);
    // Auto skip on error
    nextTrack();
}

// Logic functions
function addSong() {
    const urlInput = document.getElementById('music-url');
    const url = urlInput.value.trim();
    
    if (!url) return;

    const videoId = extractVideoId(url);
    if (!videoId) {
        alert("Link inválido do YouTube!");
        return;
    }

    // Check if duplicate
    if (playlist.some(song => song.id === videoId)) {
        alert("Esta música já está na sua biblioteca!");
        return;
    }

    // Create song object
    const newSong = {
        id: videoId,
        title: "Carregando...",
        thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        url: url
    };

    // Add to playlist
    playlist.push(newSong);
    savePlaylist();
    renderPlaylist();
    urlInput.value = "";

    // Fetch video title (mocking for now as we'd need OEmbed or specialized scrapers without API key)
    // Note: In a real app we'd use YouTube Data API or OEmbed.
    fetchVideoTitle(newSong);
}

function extractVideoId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length == 11) ? match[2] : null;
}

function fetchVideoTitle(song) {
    // Using YouTube OEmbed to get title without API key
    fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${song.id}&format=json`)
        .then(response => response.json())
        .then(data => {
            song.title = data.title;
            song.artist = data.author_name;
            savePlaylist();
            renderPlaylist();
        })
        .catch(() => {
            song.title = "Vídeo do YouTube";
            song.artist = "Desconhecido";
            savePlaylist();
            renderPlaylist();
        });
}

function savePlaylist() {
    localStorage.setItem('neon_music_playlist', JSON.stringify(playlist));
}

function renderPlaylist() {
    const grid = document.getElementById('songs-grid');
    grid.innerHTML = "";

    playlist.forEach((song, index) => {
        const card = document.createElement('div');
        card.className = "song-card";
        card.onclick = () => playSong(index);
        
        card.innerHTML = `
            <img class="song-thumb" src="${song.thumbnail}" alt="${song.title}">
            <div class="song-title">${song.title}</div>
            <div class="song-artist">${song.artist || "YouTube"}</div>
            <div class="play-hover">
                <i class="fas fa-play"></i>
            </div>
        `;
        grid.appendChild(card);
    });
}

function playSong(index) {
    if (index < 0 || index >= playlist.length) return;
    
    currentSongIndex = index;
    const song = playlist[index];
    
    player.loadVideoById(song.id);
    isPlaying = true;
    updateUIForCurrentTrack();
}

function togglePlay() {
    if (!player) return;
    
    if (currentSongIndex === -1 && playlist.length > 0) {
        playSong(0);
        return;
    }

    if (isPlaying) {
        player.pauseVideo();
    } else {
        player.playVideo();
    }
}

function nextTrack() {
    if (playlist.length === 0) return;
    let nextIndex = currentSongIndex + 1;
    if (nextIndex >= playlist.length) nextIndex = 0;
    playSong(nextIndex);
}

function prevTrack() {
    if (playlist.length === 0) return;
    let prevIndex = currentSongIndex - 1;
    if (prevIndex < 0) prevIndex = playlist.length - 1;
    playSong(prevIndex);
}

function updateUIForCurrentTrack() {
    if (currentSongIndex === -1) return;
    
    const song = playlist[currentSongIndex];
    document.getElementById('p-title').textContent = song.title;
    document.getElementById('p-artist').textContent = song.artist || "YouTube";
    document.getElementById('p-thumb').src = song.thumbnail;
    
    // Highlight active card in grid
    document.querySelectorAll('.song-card').forEach((card, idx) => {
        if (idx === currentSongIndex) {
            card.style.borderColor = "var(--neon-blue)";
            card.style.boxShadow = "0 0 15px var(--neon-blue-glow)";
        } else {
            card.style.borderColor = "var(--glass-border)";
            card.style.boxShadow = "none";
        }
    });
}

function updatePlayPauseButton() {
    const btn = document.getElementById('play-btn-icon');
    btn.className = isPlaying ? "fas fa-pause" : "fas fa-play";
}

function startProgressTracking() {
    progressInterval = setInterval(() => {
        if (player && player.getCurrentTime) {
            const current = player.getCurrentTime();
            const total = player.getDuration();
            if (total > 0) {
                const percent = (current / total) * 100;
                document.getElementById('progress-fill').style.width = percent + "%";
                document.getElementById('current-time').textContent = formatTime(current);
                document.getElementById('total-time').textContent = formatTime(total);
            }
        }
    }, 500);
}

function stopProgressTracking() {
    clearInterval(progressInterval);
}

function formatTime(seconds) {
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${sec.toString().padStart(2, '0')}`;
}

function handleProgressClick(e) {
    const wrap = e.currentTarget;
    const rect = wrap.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const total = player.getDuration();
    if (total > 0) {
        player.seekTo(percent * total);
    }
}

// Global Event Listeners
document.addEventListener('DOMContentLoaded', init);
document.getElementById('add-btn').addEventListener('click', addSong);
document.getElementById('music-url').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addSong();
});
document.getElementById('play-btn').addEventListener('click', togglePlay);
document.getElementById('next-btn').addEventListener('click', nextTrack);
document.getElementById('prev-btn').addEventListener('click', prevTrack);
document.getElementById('progress-wrap').addEventListener('click', handleProgressClick);
