const fs = require('fs');
const path = require('path');

const soundsDir = path.join(__dirname, 'public', 'sounds');
if (!fs.existsSync(soundsDir)) {
    fs.mkdirSync(soundsDir, { recursive: true });
}

function writeWav(filename, samples, sampleRate = 44100) {
    const numChannels = 1;
    const bitsPerSample = 16;
    const blockAlign = numChannels * (bitsPerSample / 8);
    const byteRate = sampleRate * blockAlign;
    const dataSize = samples.length * blockAlign;
    const buffer = Buffer.alloc(44 + dataSize);

    // RIFF chunk descriptor
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);

    // fmt sub-chunk
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(numChannels, 22);
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(byteRate, 28);
    buffer.writeUInt16LE(blockAlign, 32);
    buffer.writeUInt16LE(bitsPerSample, 34);

    // data sub-chunk
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    for (let i = 0; i < samples.length; i++) {
        const val = Math.max(-32768, Math.min(32767, Math.floor(samples[i] * 32767)));
        buffer.writeInt16LE(val, 44 + i * 2);
    }

    fs.writeFileSync(path.join(soundsDir, filename), buffer);
    console.log(`Generated ${filename}`);
}

// 1. click.wav (Short high-pitched pop)
const clickSamples = [];
for (let i = 0; i < 44100 * 0.05; i++) {
    const t = i / 44100;
    const env = Math.exp(-t * 100);
    clickSamples.push(Math.sin(2 * Math.PI * 1200 * t) * env * 0.5);
}
writeWav('click.wav', clickSamples);

// 2. wooden-tap.wav (Short dull thud)
const tapSamples = [];
for (let i = 0; i < 44100 * 0.15; i++) {
    const t = i / 44100;
    const env = Math.exp(-t * 40);
    const noise = Math.random() * 2 - 1;
    tapSamples.push((Math.sin(2 * Math.PI * 150 * t) * 0.6 + noise * 0.2) * env * 0.8);
}
writeWav('wooden-tap.wav', tapSamples);

// 3. capture.wav (Louder, lower thud)
const capSamples = [];
for (let i = 0; i < 44100 * 0.25; i++) {
    const t = i / 44100;
    const env = Math.exp(-t * 25);
    const noise = Math.random() * 2 - 1;
    capSamples.push((Math.sin(2 * Math.PI * 80 * t) * 0.8 + noise * 0.4) * env);
}
writeWav('capture.wav', capSamples);

// 4. dice-roll.wav (Multiple clacks)
const diceSamples = [];
for (let i = 0; i < 44100 * 0.5; i++) {
    const t = i / 44100;
    let val = 0;
    // simulating a few impacts
    [0, 0.1, 0.22, 0.3].forEach(impactT => {
        if (t > impactT) {
            const dt = t - impactT;
            const env = Math.exp(-dt * 45);
            const noise = Math.random() * 2 - 1;
            val += (Math.sin(2 * Math.PI * 500 * dt) * 0.2 + noise * 0.4) * env * 0.6;
        }
    });
    diceSamples.push(val);
}
writeWav('dice-roll.wav', diceSamples);

// 5. win.wav (Simple major arpeggio)
const winSamples = [];
const freqs = [440, 554.37, 659.25, 880]; // A4, C#5, E5, A5
for (let i = 0; i < 44100 * 1.5; i++) {
    const t = i / 44100;
    let val = 0;
    freqs.forEach((freq, idx) => {
        const startT = idx * 0.15;
        if (t > startT) {
            const dt = t - startT;
            const env = Math.exp(-dt * 4);
            val += Math.sin(2 * Math.PI * freq * dt) * env * 0.25;
        }
    });
    winSamples.push(val);
}
writeWav('win.wav', winSamples);
