import { ReactNode } from 'react';
import { useDesign } from './design';
import { money } from './money';

// Like the oval of chocolate on the shop's cakes
export function Plaque({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`plaque grid place-items-center font-display font-semibold ${className}`}>
      <span>{children}</span>
    </span>
  );
}

// The price on a picture, the same everywhere: a chocolate plaque, or a paper tag on a gift.
// The box around it needs "relative"
export function Price({ cents }: { cents: number }) {
  const { design } = useDesign();
  const price = <bdi>{money(cents)}</bdi>;
  return design === 'box' ? (
    <span className="tag absolute end-0 top-2 z-1 grid h-8 w-20 origin-right place-items-center ps-3 font-display text-base font-semibold transition-transform duration-200 group-hover:-rotate-4 sm:top-4 sm:h-10 sm:w-24 sm:text-lg">
      {price}
    </span>
  ) : (
    <Plaque className="absolute inset-x-0 -bottom-4 z-1 mx-auto h-10 w-24 transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-3">
      {price}
    </Plaque>
  );
}
