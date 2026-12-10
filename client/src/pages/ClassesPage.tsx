import { useState } from 'react';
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
  formatDuration,
  formatTime12h,
  groupSlotsByShift,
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
      <Container className="py-14 space-y-14">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow="Training"
          title="Classes & Weekly Schedule"
          highlightWord="Schedule"
        />

        <section aria-labelledby="classes-grid-heading" className="space-y-6">
          <h2
            id="classes-grid-heading"
            className="font-display text-3xl tracking-wide uppercase text-text"
          >
            Disciplines
          </h2>

          {classesQuery.isLoading ? (
            <div className="space-y-4">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-72 w-full" label="Loading class" />
                <Skeleton className="h-72 w-full" label="Loading class" />
                <Skeleton className="h-72 w-full" label="Loading class" />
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
              {classes.map((cls) => (
                <Card key={cls.id} className="flex flex-col justify-between gap-4 p-5">
                  <div className="space-y-3">
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-bg">
                      <SafeImage
                        src={cls.imageUrl}
                        alt={cls.name}
                        width={800}
                        height={600}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                      {cls.name}
                    </h3>
                    <p className="text-sm text-text-muted">{cls.description}</p>
                  </div>
                  <Button to="/trial" variant="secondary" className="w-full">
                    Try This Class
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="timetable-heading" className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2
              id="timetable-heading"
              className="font-display text-3xl tracking-wide uppercase text-text"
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
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    selectedClassId === null
                      ? 'bg-accent text-text-on-accent'
                      : 'border border-border bg-surface text-text-muted hover:text-text'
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
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-accent text-text-on-accent'
                          : 'border border-border bg-surface text-text-muted hover:text-text'
                      }`}
                    >
                      {cls.name}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {scheduleQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-48 w-full" label="Loading weekly schedule" />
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
              {/* Desktop timetable grouped by day & shift */}
              <div className="hidden md:block space-y-6">
                {filteredDays.map((day) => {
                  const today = isTodayInKolkata(day.dayOfWeek);
                  const shifts = groupSlotsByShift(day.slots);
                  return (
                    <Card key={day.dayOfWeek} className={`space-y-5 p-6 ${today ? 'border-primary/60' : ''}`}>
                      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                        <h3 className="font-display text-3xl tracking-wide uppercase text-text">
                          {day.dayName}
                        </h3>
                        {today ? (
                          <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-semibold uppercase text-text-on-accent">
                            Today
                          </span>
                        ) : null}
                      </div>

                      <div className="space-y-5">
                        {shifts.map((group) => (
                          <div key={group.shift} className="space-y-2.5">
                            <h4 className="text-xs font-semibold tracking-[0.16em] text-accent uppercase">
                              {group.shift}
                            </h4>
                            <div className="overflow-x-auto rounded-lg border border-border bg-bg">
                              <table className="w-full text-left text-sm">
                                <thead className="border-b border-border bg-surface-elevated text-xs uppercase tracking-wider text-text-muted">
                                  <tr>
                                    <th scope="col" className="px-4 py-2.5">
                                      Time
                                    </th>
                                    <th scope="col" className="px-4 py-2.5">
                                      Duration
                                    </th>
                                    <th scope="col" className="px-4 py-2.5">
                                      Class
                                    </th>
                                    <th scope="col" className="px-4 py-2.5">
                                      Coach
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {group.slots.map((slot) => {
                                    const duration = formatDuration(slot.startTime, slot.endTime);
                                    return (
                                      <tr key={slot.id}>
                                        <td className="px-4 py-3 text-text-muted whitespace-nowrap">
                                          {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                                        </td>
                                        <td className="px-4 py-3 text-xs font-medium text-primary whitespace-nowrap">
                                          {duration ?? '—'}
                                        </td>
                                        <td className="px-4 py-3 font-medium text-text">
                                          {slot.classType.name}
                                        </td>
                                        <td className="px-4 py-3 text-text-muted">
                                          {slot.trainer ? slot.trainer.name : 'Coaching Team'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Mobile stacked day cards */}
              <div className="space-y-4 md:hidden">
                {filteredDays.map((day) => {
                  const today = isTodayInKolkata(day.dayOfWeek);
                  const shifts = groupSlotsByShift(day.slots);
                  return (
                    <Card
                      key={day.dayOfWeek}
                      className={`space-y-4 p-5 ${today ? 'border-primary/60' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                        <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                          {day.dayName}
                        </h3>
                        {today ? (
                          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold uppercase text-text-on-accent">
                            Today
                          </span>
                        ) : null}
                      </div>

                      <div className="space-y-4">
                        {shifts.map((group) => (
                          <div key={group.shift} className="space-y-2">
                            <h4 className="text-xs font-semibold tracking-wider text-accent uppercase">
                              {group.shift}
                            </h4>
                            <ul className="space-y-2.5">
                              {group.slots.map((slot) => {
                                const duration = formatDuration(slot.startTime, slot.endTime);
                                return (
                                  <li
                                    key={slot.id}
                                    className="flex flex-col gap-0.5 rounded-lg bg-bg p-3 text-sm"
                                  >
                                    <span className="font-semibold text-text">
                                      {slot.classType.name}
                                    </span>
                                    <span className="text-xs text-primary">
                                      {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                                      {duration ? ` · ${duration}` : ''}
                                    </span>
                                    <span className="text-xs text-text-muted">
                                      {slot.trainer ? slot.trainer.name : 'Coaching Team'}
                                    </span>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </Container>
    </>
  );
}
