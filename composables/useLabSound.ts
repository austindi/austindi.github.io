// Sound for the lab, made in the browser with the Web Audio API so there are no audio files to load.
// It is off until the visitor turns it on, and the choice is remembered on their device.
const KEY = "lab-sound";

export function useLabSound() {
  const on = ref(false);
  let audio: AudioContext | null = null;
  let master: GainNode | null = null;
  let background: { stop: () => void } | null = null;
  let whichRoom: () => number = () => 0;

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

  // A burst of filtered noise: the body of a footstep or a click. delay is in seconds from now.
  function noise(seconds: number, cutoff: number, level: number, delay = 0) {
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
    source.start(ctx.currentTime + delay);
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

  // The room's background, all of it very quiet: the air from the ventilation (noise with no pitch),
  // a faint equipment hum underneath it, and every so often one small sound that belongs to the room.
  function startBackground() {
    const ctx = context();
    if (!ctx || !master || background) return;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
    out.connect(master);

    // Air: two seconds of noise, looped, with the hiss and the rumble filtered off.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
    const air = ctx.createBufferSource();
    air.buffer = buffer;
    air.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 420;
    band.Q.value = 0.5;
    const airLevel = ctx.createGain();
    airLevel.gain.value = 0.02;
    air.connect(band).connect(airLevel).connect(out);
    air.start();

    // Hum: a third of the level it had before, and only its two lowest tones, so it sits under the air.
    const voices = [60, 120].map((hertz, index) => {
      const oscillator = ctx.createOscillator();
      oscillator.frequency.value = hertz;
      const level = ctx.createGain();
      level.gain.value = 0.0045 / (index + 1);
      oscillator.connect(level).connect(out);
      oscillator.start();
      return oscillator;
    });

    // Now and then, one small sound from somewhere in the room the scientist is in.
    let timer = 0;
    const now = () => {
      const room = whichRoom();
      const pick = Math.random();
      if (room < 0) {
        // Office: a few keys, or a drive in the rack.
        if (pick < 0.6) for (let key = 0; key < 4; key++) noise(0.03, 2600, 0.05, key * (0.09 + Math.random() * 0.06));
        else tone(1900, 1700, 0.08, 0.012, "sine");
      } else if (room > 0) {
        // Classroom: a pencil on paper, or a chair shifting.
        if (pick < 0.6) noise(0.35, 3200, 0.03);
        else tone(140, 110, 0.18, 0.02, "triangle");
      } else {
        // Lab: an instrument beep, a relay, or a pump tick.
        if (pick < 0.4) tone(1320, 1320, 0.09, 0.014, "sine");
        else if (pick < 0.7) noise(0.03, 1800, 0.06);
        else for (let tick = 0; tick < 3; tick++) noise(0.04, 600, 0.05, tick * 0.22);
      }
      timer = window.setTimeout(now, 9000 + Math.random() * 11000);
    };
    timer = window.setTimeout(now, 6000 + Math.random() * 6000);

    background = {
      stop: () => {
        window.clearTimeout(timer);
        air.stop();
        voices.forEach((voice) => voice.stop());
        out.disconnect();
      },
    };
  }
  function stopBackground() {
    try {
      background?.stop();
    } catch {
      // Already stopped.
    }
    background = null;
  }

  // The sound of using one object, played as its view opens.
  const papery = ["papers", "teaching", "tutoring", "mentoring", "posters", "shelf", "badges"];
  function use(id: string) {
    if (!on.value) return;
    if (id === "fridge") {
      // The seal lets go, then the compressor is heard.
      noise(0.1, 500, 0.3);
      tone(95, 80, 0.7, 0.03, "sine", 0.1);
    } else if (id === "photos") {
      // A metal drawer rolling out to its stop.
      noise(0.45, 1400, 0.16);
      noise(0.05, 700, 0.3, 0.42);
    } else if (id.startsWith("phone")) {
      // The handset leaves its cradle, then the dial tone.
      noise(0.04, 1500, 0.25);
      tone(440, 440, 0.5, 0.02, "sine", 0.15);
    } else if (papery.includes(id)) {
      // Paper lifted and turned.
      noise(0.22, 5000, 0.09);
      noise(0.16, 4200, 0.07, 0.25);
    } else if (id === "computer" || id === "research" || id === "rack") {
      for (let key = 0; key < 5; key++) noise(0.03, 2600, 0.12, 0.1 + key * 0.08);
    } else if (id === "stm" || id === "afm") {
      // A relay closes and the instrument confirms.
      noise(0.03, 1800, 0.2);
      tone(1320, 1320, 0.1, 0.03, "sine", 0.12);
    }
  }

  function set(value: boolean) {
    on.value = value;
    try {
      localStorage.setItem(KEY, value ? "on" : "off");
    } catch {
      // The choice simply is not remembered.
    }
    if (value) startBackground();
    else stopBackground();
  }

  return {
    on,
    toggle: () => set(!on.value),
    // A remembered "on" comes back.
    restore() {
      try {
        if (localStorage.getItem(KEY) === "on") {
          on.value = true;
          // Browsers only allow sound after the visitor has clicked, so the background starts then.
          window.addEventListener("pointerdown", () => on.value && startBackground(), { once: true });
        }
      } catch {
        // Sound stays off.
      }
    },
    use,
    // Pages being flipped through: a quick run of soft paper sounds, a little different each time.
    ruffle() {
      if (!on.value) return;
      for (let page = 0; page < 5; page++) noise(0.07 + Math.random() * 0.05, 3800 + Math.random() * 2400, 0.07 + Math.random() * 0.04, page * 0.055);
      noise(0.18, 2600, 0.06, 0.3);
    },
    // Tells the background which room the scientist is in: a function returning -1, 0 or 1.
    follow(room: () => number) {
      whichRoom = room;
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
      stopBackground();
      try {
        if (audio && audio.state !== "closed") audio.close().catch(() => {});
      } catch {
        // Already stopped.
      }
      audio = null;
    },
  };
}
