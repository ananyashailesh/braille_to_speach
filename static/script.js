// File upload handling
const fileInput = document.getElementById('fileInput');
const fileName = document.getElementById('fileName');
const scanButton = document.getElementById('scanButton');
const resultMessage = document.getElementById('resultMessage');
const brailleInput = document.getElementById('brailleInput');
const imageUrl = document.getElementById('imageUrl');

let selectedFile = null;

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        selectedFile = e.target.files[0];
        fileName.textContent = selectedFile.name;
        imageUrl.value = ''; // Clear URL input
        resultMessage.textContent = '';
        resultMessage.className = 'result-message';
    }
});

imageUrl.addEventListener('input', () => {
    if (imageUrl.value.trim()) {
        selectedFile = null;
        fileName.textContent = 'No file chosen';
        fileInput.value = '';
    }
});

// Scan image
scanButton.addEventListener('click', async () => {
    const urlValue = imageUrl.value.trim();
    
    if (!selectedFile && !urlValue) {
        showMessage('Please select an image or enter a URL', 'error');
        return;
    }

    scanButton.disabled = true;
    scanButton.innerHTML = '<span>Scanning...</span>';
    
    try {
        let requestData = {};
        
        if (urlValue) {
            // Use URL
            requestData.url = urlValue;
            
            // Send to server
            const response = await fetch('/scan', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData)
            });

            const result = await response.json();
            
            if (result.success) {
                showMessage('Braille text detected successfully!', 'success');
                brailleInput.value = result.text;
            } else {
                showMessage(result.error || 'Failed to scan image', 'error');
            }
        } else {
            // Use uploaded file
            const reader = new FileReader();
            reader.onload = async (e) => {
                const imageData = e.target.result;
                requestData.image = imageData;
                
                // Send to server
                const response = await fetch('/scan', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(requestData)
                });

                const result = await response.json();
                
                if (result.success) {
                    showMessage('Braille text detected successfully!', 'success');
                    brailleInput.value = result.text;
                } else {
                    showMessage(result.error || 'Failed to scan image', 'error');
                }
            };
            
            reader.readAsDataURL(selectedFile);
        }
        
        scanButton.disabled = false;
        scanButton.innerHTML = `
            <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/>
            </svg>
            Scan Image
        `;
    } catch (error) {
        showMessage('Error scanning image: ' + error.message, 'error');
        scanButton.disabled = false;
        scanButton.innerHTML = `
            <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/>
            </svg>
            Scan Image
        `;
    }
});

function showMessage(message, type) {
    resultMessage.textContent = message;
    resultMessage.className = `result-message ${type}`;
}

// Braille keyboard
const brailleKeyboard = document.getElementById('brailleKeyboard');
brailleKeyboard.addEventListener('click', (e) => {
    if (e.target.classList.contains('braille-key')) {
        const brailleChar = e.target.dataset.braille;
        const textarea = brailleInput;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        
        textarea.value = text.substring(0, start) + brailleChar + text.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + brailleChar.length;
        textarea.focus();
        updateConvertedText();
    }
});

// Dot selector for building Braille characters
const dotButtons = document.querySelectorAll('.dot-button');
const addCharBtn = document.getElementById('addCharBtn');
const clearDotsBtn = document.getElementById('clearDotsBtn');
const currentCharSpan = document.getElementById('currentChar');
let activeDots = new Set();

// Braille dot patterns mapping to English letters
const brailleToEnglish = {
    '1': 'a', '12': 'b', '14': 'c', '145': 'd', '15': 'e', '124': 'f',
    '1245': 'g', '125': 'h', '24': 'i', '245': 'j', '13': 'k', '123': 'l',
    '134': 'm', '1345': 'n', '135': 'o', '1234': 'p', '12345': 'q', '1235': 'r',
    '234': 's', '2345': 't', '136': 'u', '1236': 'v', '2456': 'w', '1346': 'x',
    '13456': 'y', '1356': 'z', '3': ',', '2': '\'', '5': '"', '46': '.', 
    '256': '!', '236': '?', '25': ':', '23': ';', '36': '-'
};

// Braille dot patterns mapping to Braille Unicode
const braillePatterns = {
    '1': '⠁', '2': '⠂', '3': '⠄', '4': '⠈', '5': '⠐', '6': '⠠',
    '12': '⠃', '13': '⠅', '14': '⠉', '15': '⠑', '16': '⠡',
    '23': '⠆', '24': '⠊', '25': '⠒', '26': '⠢', '34': '⠌',
    '35': '⠔', '36': '⠤', '45': '⠘', '46': '⠨', '56': '⠰',
    '123': '⠇', '124': '⠋', '125': '⠓', '126': '⠣', '134': '⠍',
    '135': '⠕', '136': '⠥', '145': '⠙', '146': '⠩', '156': '⠱',
    '234': '⠎', '235': '⠖', '236': '⠦', '245': '⠚', '246': '⠪',
    '256': '⠲', '345': '⠜', '346': '⠬', '356': '⠴', '456': '⠸',
    '1234': '⠏', '1235': '⠗', '1236': '⠧', '1245': '⠛', '1246': '⠫',
    '1256': '⠳', '1345': '⠝', '1346': '⠭', '1356': '⠵', '1456': '⠹',
    '2345': '⠞', '2346': '⠮', '2356': '⠶', '2456': '⠺', '3456': '⠼',
    '12345': '⠟', '12346': '⠯', '12356': '⠷', '12456': '⠻', '13456': '⠽',
    '23456': '⠾', '123456': '⠿'
};

// Reverse mapping: Unicode Braille to English
const unicodeBrailleToEnglish = {
    '⠁': 'a', '⠃': 'b', '⠉': 'c', '⠙': 'd', '⠑': 'e', '⠋': 'f',
    '⠛': 'g', '⠓': 'h', '⠊': 'i', '⠚': 'j', '⠅': 'k', '⠇': 'l',
    '⠍': 'm', '⠝': 'n', '⠕': 'o', '⠏': 'p', '⠟': 'q', '⠗': 'r',
    '⠎': 's', '⠞': 't', '⠥': 'u', '⠧': 'v', '⠺': 'w', '⠭': 'x',
    '⠽': 'y', '⠵': 'z', '⠀': ' ', '⠄': ',', '⠂': '\'', '⠐': '"', 
    '⠨': '.', '⠲': '!', '⠦': '?', '⠒': ':', '⠆': ';', '⠤': '-'
};

// Function to convert Unicode Braille text to English
function convertBrailleToEnglish(text) {
    let result = '';
    for (let char of text) {
        if (unicodeBrailleToEnglish[char]) {
            result += unicodeBrailleToEnglish[char];
        } else if (char === ' ' || char === '\n' || char === '\t') {
            result += char;
        } else {
            // Keep unknown characters as is
            result += char;
        }
    }
    return result;
}

dotButtons.forEach(button => {
    button.addEventListener('click', () => {
        const dot = button.dataset.dot;
        if (activeDots.has(dot)) {
            activeDots.delete(dot);
            button.classList.remove('active');
        } else {
            activeDots.add(dot);
            button.classList.add('active');
        }
        updateCurrentChar();
    });
});

function updateCurrentChar() {
    if (activeDots.size === 0) {
        currentCharSpan.textContent = 'None';
        return;
    }
    
    const pattern = Array.from(activeDots).sort((a, b) => a - b).join('');
    const englishChar = brailleToEnglish[pattern] || '?';
    const brailleChar = braillePatterns[pattern] || '⠀';
    currentCharSpan.textContent = `${brailleChar} (${englishChar})`;
}

addCharBtn.addEventListener('click', () => {
    const pattern = Array.from(activeDots).sort((a, b) => a - b).join('');
    const englishChar = brailleToEnglish[pattern];
    
    if (englishChar) {
        const textarea = brailleInput;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        
        textarea.value = text.substring(0, start) + englishChar + text.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + englishChar.length;
        textarea.focus();
        
        // Clear dots after adding
        activeDots.clear();
        dotButtons.forEach(btn => btn.classList.remove('active'));
        currentCharSpan.textContent = 'None';
        updateConvertedText();
    } else if (activeDots.size === 0) {
        // Add space if no dots selected
        const textarea = brailleInput;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        
        textarea.value = text.substring(0, start) + ' ' + text.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + 1;
        textarea.focus();
        updateConvertedText();
    }
});

clearDotsBtn.addEventListener('click', () => {
    activeDots.clear();
    dotButtons.forEach(btn => btn.classList.remove('active'));
    currentCharSpan.textContent = 'None';
});

// Convert button with audio visualization
const convertButton = document.getElementById('convertButton');
const convertedTextDiv = document.getElementById('convertedText');
const audioCanvas = document.getElementById('audioCanvas');
const ctx = audioCanvas.getContext('2d');
let animationId;
let isPlaying = false;

// Set canvas size
audioCanvas.width = audioCanvas.offsetWidth;
audioCanvas.height = audioCanvas.offsetHeight;

// Resize canvas on window resize
window.addEventListener('resize', () => {
    audioCanvas.width = audioCanvas.offsetWidth;
    audioCanvas.height = audioCanvas.offsetHeight;
});

convertButton.addEventListener('click', () => {
    const text = brailleInput.value.trim();
    
    if (!text) {
        convertedTextDiv.textContent = 'Please enter some Braille text first...';
        return;
    }

    // Check if the text contains Unicode Braille characters and convert
    const hasBrailleChars = /[\u2800-\u28FF]/.test(text);
    let textToSpeak = text;
    
    if (hasBrailleChars) {
        textToSpeak = convertBrailleToEnglish(text);
        convertedTextDiv.textContent = textToSpeak;
    } else {
        convertedTextDiv.textContent = text;
    }
    
    // Speak the text
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 1;
        
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
        
        // Start visualization
        isPlaying = true;
        startVisualization();
        
        convertButton.style.background = 'linear-gradient(135deg, #00ff88, #00aaff)';
        
        utterance.onend = () => {
            convertButton.style.background = 'linear-gradient(135deg, #ff00ff, #8a2be2)';
            isPlaying = false;
            stopVisualization();
        };
    } else {
        convertedTextDiv.textContent = 'Speech synthesis is not supported in your browser';
    }
});

function startVisualization() {
    const barCount = 64;
    let phase = 0;
    
    function draw() {
        if (!isPlaying) {
            stopVisualization();
            return;
        }
        
        animationId = requestAnimationFrame(draw);
        
        // Clear canvas with fade effect
        ctx.fillStyle = 'rgba(15, 5, 25, 0.3)';
        ctx.fillRect(0, 0, audioCanvas.width, audioCanvas.height);
        
        const barWidth = audioCanvas.width / barCount;
        
        for (let i = 0; i < barCount; i++) {
            // Create wave pattern based on sine waves
            const angle1 = (i / barCount) * Math.PI * 4 + phase;
            const angle2 = (i / barCount) * Math.PI * 2 - phase * 0.5;
            const angle3 = (i / barCount) * Math.PI * 6 + phase * 1.5;
            
            // Combine multiple sine waves for complex pattern
            const wave1 = Math.sin(angle1) * 0.3;
            const wave2 = Math.sin(angle2) * 0.5;
            const wave3 = Math.sin(angle3) * 0.2;
            
            const combinedWave = (wave1 + wave2 + wave3 + 1) / 2; // Normalize to 0-1
            
            // Add some randomness for more dynamic feel
            const randomFactor = Math.random() * 0.2 + 0.9;
            const barHeight = combinedWave * audioCanvas.height * 0.8 * randomFactor;
            
            const x = i * barWidth;
            const y = audioCanvas.height - barHeight;
            
            // Create gradient for each bar
            const gradient = ctx.createLinearGradient(x, y, x, audioCanvas.height);
            
            // Color based on position and height
            const hue = (i / barCount) * 60 + 280; // Purple to pink range
            const saturation = 80 + (combinedWave * 20);
            const lightness = 50 + (combinedWave * 20);
            
            gradient.addColorStop(0, `hsl(${hue}, ${saturation}%, ${lightness}%)`);
            gradient.addColorStop(1, `hsl(${hue}, ${saturation - 20}%, ${lightness - 20}%)`);
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth - 2, barHeight);
            
            // Add glow effect on taller bars
            if (barHeight > audioCanvas.height * 0.5) {
                ctx.shadowBlur = 15;
                ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
            } else {
                ctx.shadowBlur = 0;
            }
        }
        
        // Increment phase for animation
        phase += 0.08;
    }
    
    draw();
}

function stopVisualization() {
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    // Clear canvas
    ctx.fillStyle = 'rgba(15, 5, 25, 1)';
    ctx.fillRect(0, 0, audioCanvas.width, audioCanvas.height);
}

function updateConvertedText() {
    const text = brailleInput.value.trim();
    if (text) {
        // Check if the text contains Unicode Braille characters
        const hasBrailleChars = /[\u2800-\u28FF]/.test(text);
        if (hasBrailleChars) {
            // Convert Braille to English
            const englishText = convertBrailleToEnglish(text);
            convertedTextDiv.textContent = englishText;
        } else {
            convertedTextDiv.textContent = text;
        }
    }
}

// Audio control buttons
const playBtn = document.getElementById('playBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');

playBtn.addEventListener('click', () => {
    const text = brailleInput.value.trim();
    if (text && 'speechSynthesis' in window) {
        if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
            isPlaying = true;
            startVisualization();
        } else if (!window.speechSynthesis.speaking) {
            // Check if the text contains Unicode Braille characters and convert
            const hasBrailleChars = /[\u2800-\u28FF]/.test(text);
            let textToSpeak = text;
            
            if (hasBrailleChars) {
                textToSpeak = convertBrailleToEnglish(text);
                convertedTextDiv.textContent = textToSpeak;
            } else {
                convertedTextDiv.textContent = text;
            }
            
            const utterance = new SpeechSynthesisUtterance(textToSpeak);
            utterance.rate = 0.9;
            window.speechSynthesis.speak(utterance);
            isPlaying = true;
            startVisualization();
            utterance.onend = () => {
                isPlaying = false;
                stopVisualization();
            };
        }
    }
});

pauseBtn.addEventListener('click', () => {
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        isPlaying = false;
        stopVisualization();
    }
});

stopBtn.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    isPlaying = false;
    stopVisualization();
});

// Clear button
clearButton.addEventListener('click', () => {
    brailleInput.value = '';
    convertedTextDiv.textContent = 'Your converted text will appear here...';
    window.speechSynthesis.cancel();
    stopVisualization();
    brailleInput.focus();
});

// Allow direct typing in the textarea
brailleInput.addEventListener('input', () => {
    updateConvertedText();
});
