// The gold band with the page's name, the same on every page after the home page
export function PageTop({ heading, text }: { heading: string; text?: string }) {
  return (
    <div className="wrap band">
      <h1>{heading}</h1>
      {text && <p>{text}</p>}
    </div>
  );
}
