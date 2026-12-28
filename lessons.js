/* The exercises on the skills page.
   seq: "note:beats" separated by spaces; join notes with + for a chord; r is a rest.
   Extras after a slash: finger number, s = staccato, v1-v9 = loudness, x = text mark. */
const LESSONS = {
  skills: [
    {t:'Five-finger position', d:'A rounded hand, one finger per key', time:[4,4], bpm:80,
     say:'Curve your fingers as if holding a small orange. Rest the thumb on middle C and one finger on each white key. Let your wrist float level with the keys.',
     seq:'C4:1/1 D4:1/2 E4:1/3 F4:1/4 G4:1/5 F4:1/4 E4:1/3 D4:1/2 C4:4/1'},
    {t:'Passing the thumb under', d:'The secret of smooth scales', time:[4,4], bpm:84,
     say:'You have five fingers and eight notes. After finger 3 plays E, slide the thumb quietly beneath it to reach F. Keep the elbow still so nobody can hear the change.',
     seq:'C4:1/1 D4:1/2 E4:1/3 F4:1/1 G4:1/2 A4:1/3 B4:1/4 C5:1/5'},
    {t:'Smooth and short', d:'Legato, then staccato', time:[4,4], bpm:96,
     say:'For legato, hold each key until the next one sounds. A dot means staccato: touch the key and spring away, as though it were warm. Play the same five notes both ways.',
     seq:'C4:1/1 D4:1/2 E4:1/3 F4:1/4 G4:4/5 C4:1/1s D4:1/2s E4:1/3s F4:1/4s G4:4/5'},
    {t:'Soft to loud', d:'Shaping a phrase with dynamics', time:[4,4], bpm:88,
     say:'Piano is Italian for soft, and forte for loud. Use more arm weight for a louder sound; never hit the key. Grow towards the top note, then let the phrase fade.',
     seq:'C4:1/1v2xp D4:1/2v3 E4:1/3v5 F4:1/4v7 G4:2/5v9xf G4:2/5v8 F4:1/4v6 E4:1/3v5 D4:1/2v3 D4:1/2v3 C4:4/1v2xp'},
    {t:'Broken chords', d:'A rolling pattern to loosen the wrist', time:[4,4], bpm:76,
     say:'Play a chord one note at a time, from the bottom to the top and back. Let your wrist draw a small circle over each group so that the hand stays loose.',
     seq:'C4:.5/1 E4:.5/2 G4:.5/3 C5:.5/5 G4:.5/3 E4:.5/2 C4:1/1 F4:.5/1 A4:.5/2 C5:.5/3 F5:.5/5 C5:.5/3 A4:.5/2 F4:1/1 C4:.5/1 E4:.5/2 G4:.5/3 C5:.5/5 C4+E4+G4:2'},
    {t:'Chord changes with pedal', d:'Joining chords your fingers cannot', time:[4,4], bpm:66, pedal:true,
     say:'Play the chord, then press the right pedal. As the next chord sounds, lift the pedal and press it again straight after. Listen for a clean join with no blur.',
     seq:'C4+E4+G4:4 C4+F4+A4:4 B3+F4+G4:4 C4+E4+G4:4'}
  ]
};
