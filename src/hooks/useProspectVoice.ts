import { useEffect, useState } from 'react';

export function useProspectVoice(ageStr: string | null, genderStr: string | null, voiceId?: string | null) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    window.speechSynthesis.cancel(); // stop any current speech

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Default rate based on age
    let rate = 1.0;
    const age = parseInt(ageStr || '40', 10);
    if (!isNaN(age)) {
      if (age > 55) rate = 0.85;
      else if (age < 30) rate = 1.1;
    }
    utterance.rate = rate;

    // Default pitch based on gender
    let pitch = 1.0;
    const gender = (genderStr || 'Male').toLowerCase();
    if (gender === 'female') {
      pitch = 1.2;
    } else {
      pitch = 0.8;
    }
    utterance.pitch = pitch;

    // Voice selection
    if (voices.length > 0) {
      const preferredVoices = voices.filter(v => v.lang.startsWith('en-'));
      let finalVoice: SpeechSynthesisVoice | undefined;

      // Priority 1: Match by voice_id if provided
      if (voiceId) {
        const vid = voiceId.toLowerCase();
        finalVoice = preferredVoices.find(v => v.name.toLowerCase().includes(vid));
      }

      // Priority 2: Match by gender heuristic
      if (!finalVoice) {
        const genderMatch = preferredVoices.filter(v => 
          gender === 'female' 
            ? (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('samantha')) 
            : (v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('mark'))
        );
        
        if (genderMatch.length > 1 && age > 50) {
          finalVoice = genderMatch.find(v => v.name.includes('Natural')) || genderMatch[genderMatch.length - 1];
        } else if (genderMatch.length > 0) {
          finalVoice = genderMatch[0];
        }
      }

      // Priority 3: Any English voice
      if (!finalVoice && preferredVoices.length > 0) {
        finalVoice = preferredVoices[0];
      }

      if (finalVoice) {
        utterance.voice = finalVoice;
      }
    }

    window.speechSynthesis.speak(utterance);
  };

  return { speak };
}
