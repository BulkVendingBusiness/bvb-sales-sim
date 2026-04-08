import { useRef, useCallback } from 'react';

export function useProspectVoice(ageStr: string | null, genderStr: string | null, voiceId?: string | null) {
  const audioContextRef = useRef<AudioContext | null>(null);

  const speak = useCallback(async (text: string) => {
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          gender: genderStr || 'Male'
        })
      });

      if (!response.ok) {
        console.error('Failed to synthesize speech:', await response.text());
        return;
      }

      const { audioContent } = await response.json();
      
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const audioCtx = audioContextRef.current;
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      // Decode base64 
      const binaryString = atob(audioContent);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const audioBuffer = await audioCtx.decodeAudioData(bytes.buffer);
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);
      source.start();
      
    } catch (error) {
      console.error('Error during TTS playback:', error);
    }
  }, [genderStr]);

  return { speak };
}
