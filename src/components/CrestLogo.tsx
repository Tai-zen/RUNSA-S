interface CrestLogoProps {
  className?: string;
}

export function CrestLogo({ className = 'w-10 h-10' }: CrestLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="RUNSA Crest"
    >
      <path
        d="M32 4L56 12V31C56 46.2 45.6 55.6 32 60C18.4 55.6 8 46.2 8 31V12L32 4Z"
        fill="#0B2D6B"
        stroke="#D4AF37"
        strokeWidth="2.5"
      />
      <path
        d="M32 9L51 15.5V30.5C51 43 42.5 50.8 32 54.6C21.5 50.8 13 43 13 30.5V15.5L32 9Z"
        fill="#133E87"
        stroke="#F7E8B5"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {/* Open Book symbolizing academic excellence */}
      <path
        d="M19 37.5C23 35.5 28.5 36 32 39C35.5 36 41 35.5 45 37.5V46C41 44 35.5 44.5 32 47C28.5 44.5 23 44 19 46V37.5Z"
        fill="#FFFFFF"
        stroke="#D4AF37"
        strokeWidth="1.4"
      />
      <line x1="32" y1="39" x2="32" y2="47" stroke="#0B2D6B" strokeWidth="1.4" />
      {/* Dove silhouette symbolizing peace and faith */}
      <path
        d="M32 18C34.5 18 36.2 19.6 36.5 21.6C39 20.6 42.5 20.8 44.8 22.8C42.2 24.4 39.2 25.2 36.8 25.2C36 28.5 33.4 31.4 30.2 32.5C28.4 33.1 25.8 33 23.8 32C25.5 30.4 26.8 28.5 27.2 26.6C24.5 26 21.8 24.5 20.2 22.4C23.1 21.8 26 22.4 28.2 23.6C28.4 20.4 29.8 18 32 18Z"
        fill="#F7E8B5"
      />
    </svg>
  );
}
