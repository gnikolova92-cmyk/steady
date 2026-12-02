import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect } from 'react';
import { Platform } from 'react-native';

const native = Platform.OS === 'ios' || Platform.OS === 'android';

/** Light tap for selections (ratings, chips, +protein). */
export function tap() {
  if (native) Haptics.selectionAsync().catch(() => {});
}

/** Stronger "done" feedback: a rest or hold finished, a workout completed. */
export function success() {
  if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

let audioModeSet = false;

/**
 * A short chime for the workout player. It follows the silent switch and mixes
 * with whatever the user is listening to instead of pausing it.
 */
export function useChime(enabled: boolean) {
  const player = useAudioPlayer(require('../../assets/sounds/chime.wav'));

  useEffect(() => {
    if (!enabled || audioModeSet || !native) return;
    audioModeSet = true;
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, [enabled]);

  return useCallback(() => {
    if (!enabled) return;
    try {
      player.seekTo(0);
      player.play();
    } catch {
      // A missed chime isn't worth interrupting a workout for.
    }
  }, [enabled, player]);
}
