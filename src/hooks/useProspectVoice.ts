import { useEffect, useState } from 'react';

export function useProspectVoice(ageStr: string | null, genderStr: string | null) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  const speak = (text: string) => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel(); // stop any current speech

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Default rate
    let rate = 1.0;
    const age = parseInt(ageStr || '40', 10);
    if (!isNaN(age)) {
      if (age > 55) rate = 0.85;
      else if (age < 30) rate = 1.1;
    }
    utterance.rate = rate;

    // Default pitch
    let pitch = 1.0;
    const gender = (genderStr || 'Male').toLowerCase();
    if (gender === 'female') {
      pitch = 1.2;
    } else {
      pitch = 0.8;
    }
    utterance.pitch = pitch;

    // Try to find a matching voice if possible
    if (voices.length > 0) {
      const preferredVoices = voices.filter(v => v.lang.startsWith('en-'));
      // Basic heuristic for gendered voices if the OS supports it
      const matchingVoice = preferredVoices.find(v => 
        gender === 'female' ? v.name.toLowerCase().includes('female') : 
        gender === 'male' ? v.name.toLowerCase().includes('male') : false
      );
      
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      } else if (preferredVoices.length > 0) {
        utterance.voice = preferredVoices[0];
      }
    }

    window.speechSynthesis.speak(utterance);
  };

  return { speak };
}
