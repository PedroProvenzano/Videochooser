// ========================================
// STATE MANAGEMENT
// ========================================

let videos = [];
let currentRotation = 0;
let player = null;
let isSpinning = false;

// ========================================
// DOM ELEMENTS
// ========================================

const inputSection = document.getElementById('input-section');
const rouletteSection = document.getElementById('roulette-section');
const playerSection = document.getElementById('player-section');

const videoInput = document.getElementById('video-input');
const addBtn = document.getElementById('add-btn');
const errorMessage = document.getElementById('error-message');
const videoList = document.getElementById('video-list');
const nextBtn = document.getElementById('next-btn');

const rouletteCanvas = document.getElementById('roulette-canvas');
const rollBtn = document.getElementById('roll-btn');
const backToInputBtn = document.getElementById('back-to-input-btn');

const spinAgainBtn = document.getElementById('spin-again-btn');
const resetBtn = document.getElementById('reset-btn');

// ========================================
// YOUTUBE URL PARSING
// ========================================

function extractVideoId(url) {
    // Support multiple YouTube URL formats
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
        /^([a-zA-Z0-9_-]{11})$/ // Direct video ID
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }
    
    return null;
}

function isValidYoutubeUrl(url) {
    return extractVideoId(url) !== null;
}

// ========================================
// VIDEO MANAGEMENT
// ========================================

function addVideo() {
    const url = videoInput.value.trim();
    
    if (!url) {
        showError('Please enter a YouTube URL');
        return;
    }
    
    const videoId = extractVideoId(url);
    
    if (!videoId) {
        showError('Invalid YouTube URL. Please try again.');
        return;
    }
    
    // Check for duplicates
    if (videos.some(v => v.id === videoId)) {
        showError('This video is already in your list!');
        return;
    }
    
    // Add video to array
    videos.push({
        id: videoId,
        url: url,
        thumbnail: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        title: `Video ${videos.length + 1}`
    });
    
    // Clear input and error
    videoInput.value = '';
    clearError();
    
    // Update UI
    renderVideoList();
    updateNextButton();
}

function removeVideo(index) {
    videos.splice(index, 1);
    renderVideoList();
    updateNextButton();
}

function renderVideoList() {
    if (videos.length === 0) {
        videoList.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--color-text-muted);">
                <p>No videos added yet. Start by adding a YouTube URL above! 🎥</p>
            </div>
        `;
        return;
    }
    
    videoList.innerHTML = videos.map((video, index) => `
        <div class="video-item">
            <img src="${video.thumbnail}" alt="Video thumbnail" class="video-thumbnail">
            <div class="video-info">
                <div class="video-title">${video.title}</div>
                <div class="video-id">${video.id}</div>
            </div>
            <button class="btn-remove" onclick="removeVideo(${index})">Remove</button>
        </div>
    `).join('');
}

function updateNextButton() {
    if (videos.length >= 2) {
        nextBtn.disabled = false;
    } else {
        nextBtn.disabled = true;
    }
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.opacity = '1';
}

function clearError() {
    errorMessage.textContent = '';
    errorMessage.style.opacity = '0';
}

// ========================================
// NAVIGATION
// ========================================

function showSection(section) {
    inputSection.classList.remove('active');
    rouletteSection.classList.remove('active');
    playerSection.classList.remove('active');
    
    section.classList.add('active');
}

function goToRoulette() {
    if (videos.length < 2) return;
    showSection(rouletteSection);
    drawRoulette();
}

function goBackToInput() {
    showSection(inputSection);
}

function goToPlayer(winnerVideo) {
    showSection(playerSection);
    playVideo(winnerVideo);
    createConfetti();
}

function resetApp() {
    videos = [];
    renderVideoList();
    updateNextButton();
    showSection(inputSection);
    if (player) {
        player.destroy();
        player = null;
    }
}

// ========================================
// ROULETTE DRAWING
// ========================================

function drawRoulette(rotation = 0) {
    const canvas = rouletteCanvas;
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2 - 20;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Save context
    ctx.save();
    
    // Rotate canvas
    ctx.translate(centerX, centerY);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.translate(-centerX, -centerY);
    
    const sliceAngle = (2 * Math.PI) / videos.length;
    
    // Color palette for slices
    const colors = [
        '#667eea', '#764ba2', '#f093fb', '#f5576c',
        '#4facfe', '#00f2fe', '#43e97b', '#38f9d7',
        '#fa709a', '#fee140', '#30cfd0', '#330867'
    ];
    
    // Draw slices
    videos.forEach((video, index) => {
        const startAngle = index * sliceAngle - Math.PI / 2;
        const endAngle = startAngle + sliceAngle;
        
        // Draw slice
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        
        // Gradient fill
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
        gradient.addColorStop(0, colors[index % colors.length]);
        gradient.addColorStop(1, adjustColor(colors[index % colors.length], -30));
        ctx.fillStyle = gradient;
        ctx.fill();
        
        // Border
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Text
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px Inter';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 4;
        ctx.fillText(`Video ${index + 1}`, radius / 1.5, 5);
        ctx.restore();
    });
    
    // Draw center circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, 30, 0, 2 * Math.PI);
    const centerGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 30);
    centerGradient.addColorStop(0, '#ffd700');
    centerGradient.addColorStop(1, '#ff8c00');
    ctx.fillStyle = centerGradient;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    ctx.restore();
}

function adjustColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
        (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
        (B < 255 ? B < 1 ? 0 : B : 255))
        .toString(16).slice(1);
}

// ========================================
// ROULETTE SPINNING
// ========================================

function spinRoulette() {
    if (isSpinning || videos.length < 2) return;
    
    isSpinning = true;
    rollBtn.disabled = true;
    rollBtn.textContent = '🎲 SPINNING...';
    
    // Random spins (3-5 full rotations + random offset)
    const spins = 3 + Math.random() * 2;
    const randomDegree = Math.random() * 360;
    const totalRotation = spins * 360 + randomDegree;
    
    // Animate rotation
    const duration = 4000; // 4 seconds
    const startTime = Date.now();
    const startRotation = currentRotation;
    
    function animate() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function (ease-out cubic)
        const eased = 1 - Math.pow(1 - progress, 3);
        
        currentRotation = startRotation + totalRotation * eased;
        drawRoulette(currentRotation);
        
        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            // Animation complete
            finishSpin();
        }
    }
    
    animate();
}

function finishSpin() {
    isSpinning = false;
    rollBtn.disabled = false;
    rollBtn.innerHTML = '<span class="roll-text">🎲 ROLL</span>';
    
    // Calculate winner
    const normalizedRotation = currentRotation % 360;
    const sliceAngle = 360 / videos.length;
    
    // Adjust for pointer at top (90 degrees offset)
    const adjustedRotation = (450 - normalizedRotation) % 360;
    const winnerIndex = Math.floor(adjustedRotation / sliceAngle) % videos.length;
    
    // Small delay before showing winner
    setTimeout(() => {
        goToPlayer(videos[winnerIndex]);
    }, 500);
}

// ========================================
// YOUTUBE PLAYER
// ========================================

function onYouTubeIframeAPIReady() {
    // API is ready
    console.log('YouTube API ready');
}

function playVideo(video) {
    const playerElement = document.getElementById('youtube-player');
    
    // Destroy existing player
    if (player) {
        player.destroy();
    }
    
    // Create new player
    player = new YT.Player('youtube-player', {
        height: '100%',
        width: '100%',
        videoId: video.id,
        playerVars: {
            autoplay: 1,
            rel: 0,
            modestbranding: 1
        }
    });
}

// ========================================
// CONFETTI EFFECT
// ========================================

function createConfetti() {
    const colors = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#ffd700'];
    const confettiCount = 50;
    
    for (let i = 0; i < confettiCount; i++) {
        setTimeout(() => {
            const confetti = document.createElement('div');
            confetti.className = 'confetti-piece';
            confetti.style.left = Math.random() * 100 + '%';
            confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDelay = Math.random() * 0.5 + 's';
            confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
            
            document.body.appendChild(confetti);
            
            setTimeout(() => confetti.remove(), 3000);
        }, i * 30);
    }
}

// ========================================
// EVENT LISTENERS
// ========================================

addBtn.addEventListener('click', addVideo);
videoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addVideo();
});

nextBtn.addEventListener('click', goToRoulette);
rollBtn.addEventListener('click', spinRoulette);
backToInputBtn.addEventListener('click', goBackToInput);

spinAgainBtn.addEventListener('click', () => {
    showSection(rouletteSection);
    drawRoulette(currentRotation);
});

resetBtn.addEventListener('click', resetApp);

// ========================================
// INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    renderVideoList();
    updateNextButton();
});

// Make removeVideo available globally for inline onclick
window.removeVideo = removeVideo;
