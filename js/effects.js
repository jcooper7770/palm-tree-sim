'use strict';

// Pooled sawdust and synthesized audio. Assets are generated locally for offline play.
(() => {
  const { V, material, mesh, random } = PalmPruning;

  PalmPruning.createEffects = (scene) => {
    const chips = [];
    const chipMaterial = material(0xe2ad6e);
    for (let i = 0; i < 48; i++) {
      const piece = mesh(scene, new THREE.BoxGeometry(0.028, 0.017, 0.025), chipMaterial, 0, 0, 0, false);
      piece.visible = false;
      chips.push({ piece, life: 0, velocity: V() });
    }
    let nextChip = 0;
    // Reuse meshes on every stroke to keep the scene size constant.
    function sawdust(origin) {
      const chip = chips[nextChip];
      nextChip = (nextChip + 1) % chips.length;
      chip.piece.position.copy(origin);
      chip.piece.visible = true;
      chip.life = 0.44 + random() * 0.55;
      chip.velocity.set((random() - 0.5) * 1.4, random() * 0.6, (random() - 0.5) * 1.4);
    }

    let audio;
    let noise;
    let master;
    let muted = false;
    // Browsers require a user gesture before starting Web Audio.
    function wakeAudio() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!audio) {
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = muted ? 0 : 0.45;
        master.connect(audio.destination);
        noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const wind = audio.createBufferSource();
        const filter = audio.createBiquadFilter();
        const volume = audio.createGain();
        filter.type = 'lowpass';
        filter.frequency.value = 185;
        volume.gain.value = 0.12;
        wind.buffer = noise;
        wind.loop = true;
        wind.connect(filter).connect(volume).connect(master);
        wind.start();
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    }

    function sound(frequency, duration, volume, hiss = true) {
      if (!audio || audio.state !== 'running' || muted) return;
      const time = audio.currentTime;
      const envelope = audio.createGain();
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(frequency, time);
      filter.frequency.exponentialRampToValueAtTime(frequency * 0.39, time + duration);
      const source = hiss ? audio.createBufferSource() : audio.createOscillator();
      if (hiss) {
        source.buffer = noise;
      } else {
        source.type = 'triangle';
        source.frequency.setValueAtTime(frequency, time);
        source.frequency.exponentialRampToValueAtTime(frequency * 0.42, time + duration);
      }
      envelope.gain.setValueAtTime(volume, time);
      envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
      source.connect(filter).connect(envelope).connect(master);
      source.start();
      source.stop(time + duration);
    }

    function toggleMute() {
      wakeAudio();
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.45;
      return muted;
    }

    function clearParticles() {
      for (const chip of chips) {
        chip.life = 0;
        chip.piece.visible = false;
      }
    }

    function updateParticles(dt) {
      for (const chip of chips) {
        if (chip.life <= 0) continue;
        chip.life -= dt;
        chip.velocity.y -= 3.5 * dt;
        chip.piece.position.addScaledVector(chip.velocity, dt);
        chip.piece.rotation.x += dt * 4;
        chip.piece.visible = chip.life > 0;
      }
    }

    return { wakeAudio, sound, sawdust, toggleMute, clearParticles, updateParticles };
  };
})();
