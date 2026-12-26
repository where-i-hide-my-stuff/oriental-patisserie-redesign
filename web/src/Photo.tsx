import cake from './photos/chocolate-cake.webp';
import cakeSmall from './photos/chocolate-cake-640.webp';
import cortina from './photos/cortina.webp';
import cortinaSmall from './photos/cortina-640.webp';
import croissants from './photos/croissants.webp';
import croissantsSmall from './photos/croissants-640.webp';
import kitchen from './photos/kitchen.webp';
import kitchenSmall from './photos/kitchen-640.webp';

const photos = {
  cake: { large: cake, small: cakeSmall, width: 1200, height: 1496 },
  cortina: { large: cortina, small: cortinaSmall, width: 900, height: 900 },
  croissants: { large: croissants, small: croissantsSmall, width: 900, height: 900 },
  kitchen: { large: kitchen, small: kitchenSmall, width: 1300, height: 1300 },
};

type Props = { name: keyof typeof photos; alt: string; sizes: string; first?: boolean; className?: string };

// A photo of the shop. The browser takes the small file when that is enough for the screen.
// first: seen right away, so it is loaded before everything else
export function Photo({ name, alt, sizes, first, className }: Props) {
  const { large, small, width, height } = photos[name];
  return (
    <img
      src={large}
      srcSet={`${small} 640w, ${large} ${width}w`}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      loading={first ? undefined : 'lazy'}
      fetchPriority={first ? 'high' : undefined}
      className={className}
    />
  );
}
