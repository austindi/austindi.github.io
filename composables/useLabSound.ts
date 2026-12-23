// Sound for the lab, made in the browser with the Web Audio API so there are no audio files to load.
// It is off until the visitor turns it on, and the choice is remembered on their device.
const KEY = "lab-sound";

export function useLabSound() {
  const on = ref(false);
  let audio: AudioContext | null = null;
  let master: GainNode | null = null;
  let humming: { stop: () => void } | null = null;

  function context() {
    if (!audio) {
      const Maker = window.AudioContext ?? (window as any).webkitAudioContext;
      if (!Maker) return null;
      audio = new Maker();
      master = audio.createGain();
      master.gain.value = 0.9;
      master.connect(audio.destination);
    }
    // Resuming is refused until the visitor has clicked, and is abandoned if the page closes first.
    // Neither is an error worth reporting.
    if (audio.state === "suspended") audio.resume().catch(() => {});
    return audio;
  }

  // A burst of filtered noise: the body of a footstep or a click.
  function noise(seconds: number, cutoff: number, level: number) {
    const ctx = context();
    if (!ctx || !master) return;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index++) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length) ** 2;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = level;
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }

  // A short note that fades out, optionally sliding to another pitch.
  function tone(from: number, to: number, seconds: number, level: number, type: OscillatorType = "sine", delay = 0) {
    const ctx = context();
    if (!ctx || !master) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  // The steady hum of equipment: mains hum and its first overtone, very quiet.
  function startHum() {
    const ctx = context();
    if (!ctx || !master || humming) return;
    const gain = ctx.createGain();
    gain.gain.value = 0.014;
    gain.connect(master);
    const voices = [60, 120, 180].map((hertz, index) => {
      const oscillator = ctx.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.value = hertz;
      const level = ctx.createGain();
      level.gain.value = 1 / (index + 1);
      oscillator.connect(level).connect(gain);
      oscillator.start();
      return oscillator;
    });
    humming = {
      stop: () => {
        voices.forEach((voice) => voice.stop());
        gain.disconnect();
      },
    };
  }

  function set(value: boolean) {
    on.value = value;
    try {
      localStorage.setItem(KEY, value ? "on" : "off");
    } catch {
      // The choice simply is not remembered.
    }
    if (value) startHum();
    else {
      try {
        humming?.stop();
      } catch {
        // Already stopped.
      }
      humming = null;
    }
  }

  return {
    on,
    toggle: () => set(!on.value),
    // Browsers only allow sound after the visitor has clicked, so a remembered "on" starts at their first click.
    restore() {
      try {
        if (localStorage.getItem(KEY) === "on") {
          on.value = true;
          window.addEventListener("pointerdown", () => on.value && startHum(), { once: true });
        }
      } catch {
        // Sound stays off.
      }
    },
    step: () => on.value && noise(0.09, 420, 0.22),
    open: () => {
      if (!on.value) return;
      tone(520, 780, 0.12, 0.08, "triangle");
      tone(780, 1040, 0.14, 0.06, "triangle", 0.09);
    },
    close: () => on.value && tone(600, 320, 0.14, 0.06, "triangle"),
    door: () => {
      if (!on.value) return;
      tone(180, 90, 0.55, 0.05, "sawtooth");
      noise(0.12, 900, 0.18);
    },
    // Called when the page goes away. It can be called more than once, and after the browser has
    // already closed the audio itself, so every step is allowed to fail quietly.
    stop() {
      try {
        if (audio && audio.state !== "closed") {
          humming?.stop();
          audio.close().catch(() => {});
        }
      } catch {
        // Already stopped.
      }
      humming = null;
      audio = null;
    },
  };
}
