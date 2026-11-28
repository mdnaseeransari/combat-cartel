import { describe, expect, it } from 'vitest';
import { mapApiError } from '../src/lib/api';
import { formatInr, telLink, transformCloudinaryUrl, whatsappLink } from '../src/lib/links';
import {
  publicClassesResponseSchema,
  publicScheduleResponseSchema,
  publicSettingsSchema,
} from '../src/lib/schemas';

describe('links & currency helpers', () => {
  it('builds valid wa.me links from 10-15 digits only and encodes message text', () => {
    expect(whatsappLink('919876543210')).toBe('https://wa.me/919876543210');
    expect(whatsappLink('919876543210', 'Hi! Boxing & MMA?')).toBe(
      'https://wa.me/919876543210?text=Hi!%20Boxing%20%26%20MMA%3F',
    );

    expect(whatsappLink('+919876543210')).toBeNull();
    expect(whatsappLink('987654321')).toBeNull();
    expect(whatsappLink('javascript:alert(1)')).toBeNull();
  });

  it('builds safe tel: links and rejects invalid phone strings', () => {
    expect(telLink('+91 98765 43210')).toBe('tel:+919876543210');
    expect(telLink('9876543210')).toBe('tel:9876543210');
    expect(telLink('javascript:alert(1)')).toBeNull();
  });

  it('formats INR amounts with en-IN grouping and rupee symbol', () => {
    expect(formatInr(3500)).toBe('₹3,500');
    expect(formatInr(100000)).toBe('₹1,00,000');
    expect(formatInr(Number.NaN)).toBe('₹0');
  });
});

describe('API error mapper & SafeImage URL helper', () => {
  it('maps HTTP statuses and network errors to friendly messages', () => {
    expect(mapApiError(null)).toContain('connect');
    expect(mapApiError(400, 'Invalid phone number')).toBe('Invalid phone number');
    expect(mapApiError(400)).toContain('details');
    expect(mapApiError(403)).toContain('verified');
    expect(mapApiError(429)).toContain('Too many attempts');
    expect(mapApiError(503)).toContain('waking up');
    expect(mapApiError(500)).toContain('Something went wrong');
  });

  it('transforms res.cloudinary.com URLs only and leaves placeholders untouched', () => {
    expect(transformCloudinaryUrl('/placeholders/class.svg', 640)).toBe(
      '/placeholders/class.svg',
    );
    expect(
      transformCloudinaryUrl(
        'https://res.cloudinary.com/demo/image/upload/v1/combat-cartel/photo.jpg',
        800,
      ),
    ).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/v1/combat-cartel/photo.jpg',
    );
  });

  it('parses valid public settings, classes, and schedule schemas', () => {
    const settings = publicSettingsSchema.parse({
      gymName: '[PLACEHOLDER] Combat Cartel',
      tagline: '[PLACEHOLDER] Tagline',
      heroTitle: '[PLACEHOLDER] Hero',
      heroSubtitle: '[PLACEHOLDER] Sub',
      aboutText: '[PLACEHOLDER] About',
      phone: '+91 00000 00000',
      whatsappNumber: '910000000000',
      email: null,
      address: '[PLACEHOLDER] Address',
      mapEmbedUrl: null,
      instagramUrl: null,
      facebookUrl: null,
      youtubeUrl: null,
      openingHours: [{ day: 'Monday', open: '06:00', close: '21:30', isClosed: false }],
      stats: [{ label: 'Mats', value: '05' }],
      heroImageUrl: '/placeholders/hero.svg',
    });
    expect(settings?.gymName).toBe('[PLACEHOLDER] Combat Cartel');

    const classes = publicClassesResponseSchema.parse({
      items: [
        {
          id: 'cls_1',
          name: 'MMA',
          slug: 'mma',
          description: 'MMA training',
          imageUrl: '/placeholders/class.svg',
        },
      ],
    });
    expect(classes.items).toHaveLength(1);

    const schedule = publicScheduleResponseSchema.parse({
      days: [
        {
          dayOfWeek: 1,
          dayName: 'Monday',
          slots: [
            {
              id: 'slot_1',
              startTime: '06:30',
              endTime: '07:30',
              classType: { id: 'cls_1', name: 'MMA', slug: 'mma' },
              trainer: null,
            },
          ],
        },
      ],
    });
    expect(schedule.days[0]?.slots[0]?.trainer).toBeNull();
  });
});

import {
  filterScheduleByClass,
  formatTime12h,
  getKolkataDayOfWeek,
  isTodayInKolkata,
} from '../src/lib/schedule';

describe('schedule helpers', () => {
  it('formats HH:mm 24-hour times to 12-hour AM/PM', () => {
    expect(formatTime12h('00:00')).toBe('12:00 AM');
    expect(formatTime12h('06:30')).toBe('6:30 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('19:45')).toBe('7:45 PM');
  });

  it('computes today in Asia/Kolkata regardless of UTC date boundary', () => {
    // 2026-11-28T20:00:00Z is 2026-11-29 01:30 AM IST (Sunday = 0)
    const utcSaturdayNightIstSundayMorning = new Date('2026-11-28T20:00:00.000Z');
    expect(getKolkataDayOfWeek(utcSaturdayNightIstSundayMorning)).toBe(0);
    expect(isTodayInKolkata(0, utcSaturdayNightIstSundayMorning)).toBe(true);
    expect(isTodayInKolkata(6, utcSaturdayNightIstSundayMorning)).toBe(false);
  });

  it('filters schedule days by selected class id and omits empty days', () => {
    const days = [
      {
        dayOfWeek: 1,
        dayName: 'Monday',
        slots: [
          {
            id: 's1',
            startTime: '06:30',
            endTime: '07:30',
            classType: { id: 'c_mma', name: 'MMA', slug: 'mma' },
            trainer: null,
          },
          {
            id: 's2',
            startTime: '18:30',
            endTime: '19:30',
            classType: { id: 'c_box', name: 'Boxing', slug: 'boxing' },
            trainer: null,
          },
        ],
      },
      {
        dayOfWeek: 2,
        dayName: 'Tuesday',
        slots: [
          {
            id: 's3',
            startTime: '18:30',
            endTime: '19:30',
            classType: { id: 'c_box', name: 'Boxing', slug: 'boxing' },
            trainer: null,
          },
        ],
      },
    ];

    const all = filterScheduleByClass(days, null);
    expect(all).toHaveLength(2);

    const onlyMma = filterScheduleByClass(days, 'c_mma');
    expect(onlyMma).toHaveLength(1);
    expect(onlyMma[0]?.slots).toHaveLength(1);
    expect(onlyMma[0]?.slots[0]?.id).toBe('s1');
  });
});
