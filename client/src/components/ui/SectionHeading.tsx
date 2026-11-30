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
    <div className={`space-y-2.5 ${className}`}>
      <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.22em] text-accent uppercase">
        <span aria-hidden="true" className="h-px w-6 bg-accent" />
        <span>{eyebrow}</span>
      </p>
      <HeadingTag
        tabIndex={tabIndex}
        className="font-display text-4xl sm:text-5xl leading-[1.02] tracking-wide text-text uppercase outline-none"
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
