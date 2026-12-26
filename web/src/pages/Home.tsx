import { useState } from 'react';
import { useDesign } from '../design';
import { useLanguage } from '../language';
import { localText } from '../item';
import { useMenu } from '../useMenu';
import { HomeBox } from './HomeBox';
import { HomeChocolate } from './HomeChocolate';

// Both designs show the same parts with the same words, so only the look is compared
export function useHome() {
  const { language, t } = useLanguage();
  const { items } = useMenu();
  const cakes = (items ?? [])
    .filter((item) => item.category === 'CAKE' && item.priceCents)
    .slice(0, 4)
    .map((item) => ({ ...item, ...localText(item, language) }));
  return { t, cakes };
}

export type HomeProps = ReturnType<typeof useHome> & { words: string; setWords: (words: string) => void };

export function Home() {
  const { design } = useDesign();
  const home = useHome();
  // Kept here, so the words on the cake survive a change of design
  const [words, setWords] = useState('');
  const Design = design === 'box' ? HomeBox : HomeChocolate;
  return <Design {...home} words={words} setWords={setWords} />;
}
