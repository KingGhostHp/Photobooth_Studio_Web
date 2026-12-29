export function Wordmark({ reverse = false }) {
  return (
    <img
      className="aura-wordmark"
      src={reverse ? "/brand/aura-wordmark.svg#reverse" : "/brand/aura-wordmark.svg"}
      width="463"
      height="138"
      alt="Aura Studio"
    />
  );
}

export function BrandIcon({ size = 24, className }) {
  return (
    <img
      className={className}
      src="/brand/aura-icon.svg"
      width={size}
      height={size}
      alt=""
    />
  );
}
