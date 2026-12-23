// Music and sound effects, generated in the browser
const sound = (() => {
  let ac, master, muted = false;
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  function tone(freq, at, length, volume) {
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + .01);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + length);
  }

  // "Jingle Bells" as [note, beats]
  const start = [[76,1],[76,1],[76,2], [76,1],[76,1],[76,2], [76,1],[79,1],[72,1.5],[74,.5], [76,4],
                 [77,1],[77,1],[77,1.5],[77,.5], [77,1],[76,1],[76,1],[76,.5],[76,.5]];
  const melody = [...start, [76,1],[74,1],[74,1],[76,1], [74,2],[79,2],
                  ...start, [79,1],[79,1],[77,1],[74,1], [72,4]];
  const bass = [48,48,48,48,53,48,50,55, 48,48,48,48,53,48,55,48];
  const beat = .5;
  let note = 0, count = 0, next = 0;

  function schedule() {
    while (next < ac.currentTime + .3) {
      const [midi, beats] = melody[note];
      if (count % 4 === 0) tone(hz(bass[(count / 4) % bass.length]), next, 1.6, .08);
      tone(hz(midi), next, 1.2, .12);
      tone(hz(midi + 12), next, .5, .03); // music box shimmer
      next += beats * beat;
      count += beats;
      note = (note + 1) % melody.length;
      if (!note) count = 0;
    }
  }

  return {
    start() {
      if (!ac) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
        ac = new Context();
        master = ac.createGain();
        master.connect(ac.destination);
        next = ac.currentTime + .1;
        setInterval(schedule, 100);
        document.querySelector('#mute').hidden = false;
      }
      if (!document.hidden) ac.resume();
    },
    bell() {
      if (!ac) return;
      for (let i = 0; i < 3; i++)
        for (const f of [2100, 2950, 4200]) tone(f * (1 + Math.random() * .03), ac.currentTime + i * .045, .18, .05);
    },
    right() {
      if (ac) [72, 76, 79, 84, 88].forEach((m, i) => tone(hz(m), ac.currentTime + i * .09, .9, .2));
    },
    wrong() {
      if (ac) [67, 63].forEach((m, i) => tone(hz(m), ac.currentTime + i * .18, .4, .2));
    },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 1;
      return muted;
    },
    pause() { ac?.suspend(); },
    resume() { ac?.resume(); }
  };
})();

// Browsers only allow sound after a tap or key press
['click', 'pointerup', 'touchend', 'keydown'].forEach(type => addEventListener(type, () => sound.start()));
document.addEventListener('visibilitychange', () => document.hidden ? sound.pause() : sound.resume());
document.querySelector('#mute').addEventListener('click', e => {
  const off = sound.toggle();
  e.currentTarget.textContent = off ? 'Lyd fra' : 'Lyd til';
  e.currentTarget.setAttribute('aria-pressed', off);
});
