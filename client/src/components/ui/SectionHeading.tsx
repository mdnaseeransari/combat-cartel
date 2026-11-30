interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  highlightWord?: string;
  highlightTone?: 'primary' | 'accent';
  align?: 'left' | 'center';
  as?: 'h1' | 'h2';
  tabIndex?: number;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  highlightWord,
  highlightTone = 'primary',
  align = 'left',
  as = 'h2',
  tabIndex,
  className = '',
}: SectionHeadingProps) {
  const HeadingTag = as;
  const words = title.split(' ');
  const highlightClass = highlightTone === 'accent' ? 'text-accent' : 'text-primary';

  return (
    <div className={`space-y-2.5 ${align === 'center' ? 'text-center' : ''} ${className}`}>
      <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">{eyebrow}</p>
      <HeadingTag
        tabIndex={tabIndex}
        className="font-display text-4xl sm:text-5xl leading-[0.98] tracking-wide text-text uppercase outline-none"
      >
        {words.map((word, index) => {
          const isHighlighted =
            highlightWord && word.toLowerCase() === highlightWord.toLowerCase();
          return (
            <span key={`${word}-${index}`}>
              {index > 0 ? ' ' : ''}
              <span className={isHighlighted ? highlightClass : undefined}>{word}</span>
            </span>
          );
        })}
      </HeadingTag>
    </div>
  );
}
