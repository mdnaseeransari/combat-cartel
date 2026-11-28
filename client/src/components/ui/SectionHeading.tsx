interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  highlightWord?: string;
  as?: 'h1' | 'h2';
  tabIndex?: number;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  highlightWord,
  as = 'h2',
  tabIndex,
  className = '',
}: SectionHeadingProps) {
  const HeadingTag = as;
  const words = title.split(' ');

  return (
    <div className={`space-y-2 ${className}`}>
      <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">{eyebrow}</p>
      <HeadingTag
        tabIndex={tabIndex}
        className="font-display text-4xl sm:text-5xl tracking-wide text-text uppercase outline-none"
      >
        {words.map((word, index) => {
          const isHighlighted =
            highlightWord && word.toLowerCase() === highlightWord.toLowerCase();
          return (
            <span key={`${word}-${index}`}>
              {index > 0 ? ' ' : ''}
              <span className={isHighlighted ? 'text-primary' : undefined}>{word}</span>
            </span>
          );
        })}
      </HeadingTag>
    </div>
  );
}
