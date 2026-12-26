import { Bow } from './art';

// The top of every page after the home page, in the style of each home page:
// a band of lighter chocolate, or white paper with a ribbon and a bow
export function PageTop({ heading, text }: { heading: string; text?: string }) {
  return (
    <>
      <div className="wrap band box:justify-items-center box:bg-page box:pb-0 box:text-center box:text-text">
        <h1>{heading}</h1>
        {text && <p className="box:text-quiet">{text}</p>}
      </div>
      <div className="relative mt-4 overflow-x-clip chocolate:hidden">
        <div className="ribbon absolute inset-x-0 top-5 h-5 lg:h-6" />
        <Bow className="relative mx-auto block w-24 lg:w-28" />
      </div>
    </>
  );
}
