const legacyVolumes = {
  silent: 0,
  low: 30,
  medium: 60,
  high: 100,
};

const soundPatterns = {
  bell: [
    { frequency: 880, duration: 0.16 },
    { frequency: 1174, duration: 0.2, offset: 0.2 },
  ],
  phone: [
    { frequency: 440, duration: 0.2 },
    { frequency: 554, duration: 0.2, offset: 0.28 },
    { frequency: 659, duration: 0.24, offset: 0.56 },
  ],
  siren: [
    { frequency: 740, duration: 0.13 },
    { frequency: 1046, duration: 0.13, offset: 0.13 },
    { frequency: 740, duration: 0.13, offset: 0.34 },
    { frequency: 1046, duration: 0.13, offset: 0.47 },
    { frequency: 740, duration: 0.13, offset: 0.68 },
    { frequency: 1046, duration: 0.13, offset: 0.81 },
  ],
};

let audioContext;

function getSettings(preferences) {
  if (typeof preferences === "string") {
    return {
      volume: legacyVolumes[preferences],
      sound: "bell",
      vibration: true,
    };
  }

  return {
    volume: Number(preferences?.notification_volume_percent ?? 100),
    sound: preferences?.notification_sound || "bell",
    vibration: preferences?.notification_vibration ?? true,
  };
}

export async function playCourierTaskAlert(preferences) {
  const { volume, sound, vibration } = getSettings(preferences);

  if (!Number.isFinite(volume) || volume < 0 || volume > 100) {
    throw new Error("Volume notifikasi harus berada antara 0 sampai 100.");
  }
  if (!soundPatterns[sound]) {
    throw new Error("Jenis nada notifikasi tidak valid.");
  }

  const vibrationPlayed = vibration
    && typeof navigator.vibrate === "function"
    && navigator.vibrate([120, 60, 120]) !== false;
  if (volume === 0) {
    return { audioPlayed: false, vibrationPlayed };
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    throw new Error("Perangkat ini tidak mendukung pemutaran suara.");
  }

  if (!audioContext || audioContext.state === "closed") {
    audioContext = new AudioContextConstructor();
  }
  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  const startAt = audioContext.currentTime;
  const amplitude = (volume / 100) * 0.72;
  soundPatterns[sound].forEach(({ frequency, duration, offset = 0 }) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const noteStart = startAt + offset;

    oscillator.type = sound === "phone" ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.001, noteStart);
    gain.gain.exponentialRampToValueAtTime(amplitude, noteStart + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, noteStart + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + duration + 0.01);
  });

  return { audioPlayed: true, vibrationPlayed };
}
