import { useState } from 'react';
import { Reveal } from '../components/Reveal';
import { SafeImage } from '../components/SafeImage';
import { Seo } from '../components/Seo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { ErrorState } from '../components/ui/ErrorState';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../components/ui/Skeleton';
import { useClasses, useDelayedLoading, useSchedule } from '../hooks/usePublicApi';
import {
  filterScheduleByClass,
  formatTime12h,
  isTodayInKolkata,
} from '../lib/schedule';

export default function ClassesPage() {
  const classesQuery = useClasses();
  const scheduleQuery = useSchedule();
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);

  const isSlowLoading = useDelayedLoading(
    classesQuery.isLoading || scheduleQuery.isLoading,
  );

  const classes = classesQuery.data ?? [];
  const filteredDays = filterScheduleByClass(scheduleQuery.data ?? [], selectedClassId);

  return (
    <>
      <Seo
        title="Classes & Schedule"
        description="Explore MMA, Boxing, Muay Thai, Grappling, and Conditioning classes and view our weekly timetable."
        canonicalPath="/classes"
      />
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
        />
        <Container className="relative space-y-16">
          <div className="space-y-3">
            <SectionHeading
              as="h1"
              tabIndex={-1}
              eyebrow="Training"
              title="Classes & Weekly Schedule"
              highlightWord="Schedule"
            />
            <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
              Explore our training disciplines and filter the weekly timetable by class.
            </p>
          </div>

          <section aria-labelledby="classes-grid-heading" className="space-y-6">
            <h2
              id="classes-grid-heading"
              className="font-display text-3xl sm:text-4xl tracking-wide uppercase text-text"
            >
              Disciplines
            </h2>

            {classesQuery.isLoading ? (
              <div className="space-y-4">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  <Skeleton className="h-80 w-full rounded-xl" label="Loading class" />
                  <Skeleton className="h-80 w-full rounded-xl" label="Loading class" />
                  <Skeleton className="h-80 w-full rounded-xl" label="Loading class" />
                </div>
                <DelayedLoadingBanner visible={isSlowLoading} />
              </div>
            ) : classesQuery.isError ? (
              <ErrorState
                message="Could not load classes right now."
                onRetry={() => void classesQuery.refetch()}
              />
            ) : classes.length === 0 ? (
              <Card>
                <p className="text-sm text-text-muted">No classes are currently listed.</p>
              </Card>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {classes.map((cls, index) => {
                  const isPlaceholder = cls.imageUrl.startsWith('/placeholders/');
                  return (
                    <Reveal key={cls.id} delayIndex={index} className="h-full">
                      <Card className="group flex h-full flex-col justify-between gap-5 bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-5 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 hover:-translate-y-1 hover:border-primary/45">
                        <div className="space-y-3.5">
                          <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-primary/25 bg-bg">
                            {isPlaceholder ? (
                              <div
                                role="img"
                                aria-label={cls.name}
                                className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-primary)_18%,var(--color-surface))_0%,var(--color-bg)_78%)] ring-1 ring-inset ring-text/5 transition-transform duration-300 ease-out group-hover:scale-105"
                              >
                                <span className="select-none px-3 text-center font-display text-lg sm:text-xl tracking-[0.22em] text-primary/45 uppercase">
                                  [ COMBAT CARTEL ]
                                </span>
                              </div>
                            ) : (
                              <SafeImage
                                src={cls.imageUrl}
                                alt={cls.name}
                                width={800}
                                height={600}
                                className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                              />
                            )}
                          </div>
                          <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                            {cls.name}
                          </h3>
                          <p className="text-sm leading-relaxed text-text-muted">{cls.description}</p>
                        </div>
                        <Button to="/trial" variant="secondary" className="w-full">
                          Try This Class
                        </Button>
                      </Card>
                    </Reveal>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="timetable-heading" className="space-y-6">
            <Reveal>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <h2
                  id="timetable-heading"
                  className="font-display text-3xl sm:text-4xl tracking-wide uppercase text-text"
                >
                  Weekly Timetable
                </h2>

                {classes.length > 0 ? (
                  <div
                    role="group"
                    aria-label="Filter timetable by class"
                    className="flex flex-wrap gap-2"
                  >
                    <button
                      type="button"
                      aria-pressed={selectedClassId === null}
                      onClick={() => setSelectedClassId(null)}
                      className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.98] cursor-pointer ${
                        selectedClassId === null
                          ? 'bg-accent text-text-on-accent shadow-[var(--cta-shadow)]'
                          : 'bg-surface/65 backdrop-blur-md border border-text/10 text-text-muted hover:border-primary/50 hover:text-text'
                      }`}
                    >
                      All Classes
                    </button>
                    {classes.map((cls) => {
                      const active = selectedClassId === cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedClassId(active ? null : cls.id)}
                          className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.98] cursor-pointer ${
                            active
                              ? 'bg-accent text-text-on-accent shadow-[var(--cta-shadow)]'
                              : 'bg-surface/65 backdrop-blur-md border border-text/10 text-text-muted hover:border-primary/50 hover:text-text'
                          }`}
                        >
                          {cls.name}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            </Reveal>

            {scheduleQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-48 w-full rounded-xl" label="Loading weekly schedule" />
                <DelayedLoadingBanner visible={isSlowLoading} />
              </div>
            ) : scheduleQuery.isError ? (
              <ErrorState
                message="Could not load weekly timetable right now."
                onRetry={() => void scheduleQuery.refetch()}
              />
            ) : filteredDays.length === 0 ? (
              <Card>
                <p className="text-sm text-text-muted">
                  No scheduled sessions match the selected filter.
                </p>
              </Card>
            ) : (
              <>
                {/* Desktop table */}
                <Reveal delayIndex={1}>
                  <div className="hidden md:block overflow-x-auto rounded-2xl bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 themed-scrollbar">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-text/10 bg-surface-elevated/70 text-xs uppercase tracking-wider text-text-muted">
                        <tr>
                          <th scope="col" className="px-5 py-4">
                            Day
                          </th>
                          <th scope="col" className="px-5 py-4">
                            Time
                          </th>
                          <th scope="col" className="px-5 py-4">
                            Class
                          </th>
                          <th scope="col" className="px-5 py-4">
                            Coach
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-text/5">
                        {filteredDays.flatMap((day) => {
                          const today = isTodayInKolkata(day.dayOfWeek);
                          return day.slots.map((slot, slotIdx) => (
                            <tr
                              key={slot.id}
                              className={
                                today
                                  ? 'bg-primary/10 transition-colors hover:bg-primary/15'
                                  : 'transition-colors hover:bg-surface-elevated/40'
                              }
                            >
                              <td className="px-5 py-4 font-medium text-text whitespace-nowrap">
                                {slotIdx === 0 ? (
                                  <span className="inline-flex items-center gap-2">
                                    <span>{day.dayName}</span>
                                    {today ? (
                                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold uppercase text-text-on-accent">
                                        Today
                                      </span>
                                    ) : null}
                                  </span>
                                ) : null}
                              </td>
                              <td className="px-5 py-4 text-text-muted whitespace-nowrap">
                                {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                              </td>
                              <td className="px-5 py-4 font-medium text-text">
                                {slot.classType.name}
                              </td>
                              <td className="px-5 py-4 text-text-muted">
                                {slot.trainer ? slot.trainer.name : 'Coaching Team'}
                              </td>
                            </tr>
                          ));
                        })}
                      </tbody>
                    </table>
                  </div>
                </Reveal>

                {/* Mobile stacked day cards */}
                <div className="space-y-4 md:hidden">
                  {filteredDays.map((day, index) => {
                    const today = isTodayInKolkata(day.dayOfWeek);
                    return (
                      <Reveal key={day.dayOfWeek} delayIndex={index}>
                        <Card
                          className={`space-y-3 bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-5 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10 ${
                            today ? 'border-l-2 border-l-primary' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 border-b border-text/10 pb-2.5">
                            <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                              {day.dayName}
                            </h3>
                            {today ? (
                              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold uppercase text-text-on-accent">
                                Today
                              </span>
                            ) : null}
                          </div>

                          <ul className="space-y-3">
                            {day.slots.map((slot) => (
                              <li
                                key={slot.id}
                                className="flex flex-col gap-0.5 rounded-lg border border-text/5 bg-bg/80 p-3.5 text-sm"
                              >
                                <span className="font-semibold text-text">
                                  {slot.classType.name}
                                </span>
                                <span className="text-xs text-primary">
                                  {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                                </span>
                                <span className="text-xs text-text-muted">
                                  {slot.trainer ? slot.trainer.name : 'Coaching Team'}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </Card>
                      </Reveal>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </Container>
      </section>
    </>
  );
}
