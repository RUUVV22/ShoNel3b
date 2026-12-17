import React, { useEffect } from 'react';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { soundService } from '../services/sounds';

const sources = {
  menuCard: require('../../assets/sounds/menuCard.wav'),
  menuPress: require('../../assets/sounds/menuPress.wav'),
  investigation: require('../../assets/sounds/investigation.mp3'),
  caseOpen: require('../../assets/sounds/caseOpen.wav'),
  woodLand: require('../../assets/sounds/woodLand.wav'),
  woodB: require('../../assets/sounds/woodB.wav'),
  woodA: require('../../assets/sounds/woodA.wav'),
  dice: require('../../assets/sounds/dice.wav'),
  close: require('../../assets/sounds/close.wav'),
  send: require('../../assets/sounds/send.wav'),
  tap: require('../../assets/sounds/tap.wav'),
  select: require('../../assets/sounds/select.wav'),
  turn: require('../../assets/sounds/turn.wav'),
  clue: require('../../assets/sounds/clue.wav'),
  correct: require('../../assets/sounds/correct.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  assassin: require('../../assets/sounds/assassin.wav'),
  victory: require('../../assets/sounds/victory.wav'),
  defeat: require('../../assets/sounds/defeat.wav'),
  join: require('../../assets/sounds/join.wav'),
  leave: require('../../assets/sounds/leave.wav'),
};

export function GameAudio() {
  const woodA = useAudioPlayer(sources.woodA);
  const woodB = useAudioPlayer(sources.woodB);
  const woodLand = useAudioPlayer(sources.woodLand);
  const investigation = useAudioPlayer(sources.investigation);
  const caseOpen = useAudioPlayer(sources.caseOpen);
  const menuPress = useAudioPlayer(sources.menuPress);
  const menuCard = useAudioPlayer(sources.menuCard);
  const tap = useAudioPlayer(sources.tap);
  const send = useAudioPlayer(sources.send);
  const close = useAudioPlayer(sources.close);
  const dice = useAudioPlayer(sources.dice);
  const select = useAudioPlayer(sources.select);
  const turn = useAudioPlayer(sources.turn);
  const clue = useAudioPlayer(sources.clue);
  const correct = useAudioPlayer(sources.correct);
  const wrong = useAudioPlayer(sources.wrong);
  const assassin = useAudioPlayer(sources.assassin);
  const victory = useAudioPlayer(sources.victory);
  const defeat = useAudioPlayer(sources.defeat);
  const join = useAudioPlayer(sources.join);
  const leave = useAudioPlayer(sources.leave);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => {});
  }, []);

  useEffect(() => {
    const players = { menuCard, menuPress, caseOpen, investigation, woodLand, woodB, woodA, tap, send, close, dice, select, turn, clue, correct, wrong, assassin, victory, defeat, join, leave };
    Object.entries(players).forEach(([name, player]) => soundService.register(name, player));
    return () => Object.entries(players).forEach(([name, player]) => soundService.unregister(name, player));
  }, [menuCard, menuPress, woodA, woodB, woodLand, caseOpen, investigation, tap, send, close, dice, assassin, clue, correct, defeat, join, leave, select, turn, victory, wrong]);

  return null;
}
