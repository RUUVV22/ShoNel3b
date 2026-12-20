import {preferences} from './partyPreferences';
import * as Haptics from 'expo-haptics';

class SoundService {
  constructor() {
    this.muted = false;
    this.players = new Map();
  }

  setMuted(value) {
    this.muted = Boolean(value);
    if(this.muted)for(const player of this.players.values())player.pause?.();
  }

  register(name, player) {
    this.players.set(name, player);
  }

  unregister(name, player) {
    if (this.players.get(name) === player) this.players.delete(name);
  }

  async play(name) {
    if (this.muted || this.mafia) return;
    const player = this.players.get(name);
    if (player) {
      try {
        player.volume=preferences().volume;
        // A redundant seek before the first play can stall short WAVs on WebKit.
        if (player.currentTime !== 0) await player.seekTo?.(0);
        if (!this.muted && !this.mafia) await player.play?.();
      } catch {
        // Audio may be blocked until the first browser interaction; haptics still run on native.
      }
    }

    if (this.mafia || !preferences().haptics || name === 'tap' || name === 'menuPress' || name === 'menuCard') return;
    const feedback = ['victory', 'correct'].includes(name)
      ? Haptics.NotificationFeedbackType.Success
      : ['defeat', 'assassin', 'wrong'].includes(name)
        ? Haptics.NotificationFeedbackType.Error
        : null;
    if (feedback) {
      await Haptics.notificationAsync(feedback).catch(() => {});
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }
}

export const soundService = new SoundService();
