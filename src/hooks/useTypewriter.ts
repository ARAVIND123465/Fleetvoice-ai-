import { useEffect, useState } from 'react';

export interface UseTypewriterOptions {
  words: ReadonlyArray<string>;
  typeSpeedMs?: number;
  deleteSpeedMs?: number;
  pauseMs?: number;
  reducedMotion?: boolean;
}

export function useTypewriter({
  words,
  typeSpeedMs = 72,
  deleteSpeedMs = 36,
  pauseMs = 1500,
  reducedMotion = false,
}: UseTypewriterOptions): string {
  const firstWord = words[0] ?? '';
  const [wordIndex, setWordIndex] = useState<number>(0);
  const [charCount, setCharCount] = useState<number>(firstWord.length);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);

  useEffect(() => {
    if (reducedMotion || words.length <= 1) {
      setWordIndex(0);
      setCharCount(firstWord.length);
      setIsDeleting(false);
      return;
    }

    const currentWord = words[wordIndex] ?? '';
    let delay = isDeleting ? deleteSpeedMs : typeSpeedMs;

    if (!hasStarted) {
      delay = pauseMs;
    } else if (!isDeleting && charCount === currentWord.length) {
      delay = pauseMs;
    } else if (isDeleting && charCount === 0) {
      delay = 320;
    }

    const timer = window.setTimeout(() => {
      if (!hasStarted) {
        setHasStarted(true);
        setIsDeleting(true);
        return;
      }

      if (!isDeleting) {
        if (charCount < currentWord.length) {
          setCharCount((count) => count + 1);
        } else {
          setIsDeleting(true);
        }
      } else if (charCount > 0) {
        setCharCount((count) => count - 1);
      } else {
        setIsDeleting(false);
        setWordIndex((index) => (index + 1) % words.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    words,
    firstWord,
    wordIndex,
    charCount,
    isDeleting,
    hasStarted,
    typeSpeedMs,
    deleteSpeedMs,
    pauseMs,
    reducedMotion,
  ]);

  if (reducedMotion) return firstWord;
  const currentWord = words[wordIndex] ?? firstWord;
  return currentWord.slice(0, charCount);
}
