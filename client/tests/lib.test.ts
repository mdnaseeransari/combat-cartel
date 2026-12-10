import { describe, expect, it } from 'vitest';
import { mapAdminApiError } from '../src/lib/adminApi';
import {
  achievementFormSchema,
  addStringListItem,
  classFormSchema,
  containsIframeMarkup,
  DAY_NAMES_BY_NUMBER,
  galleryFormSchema,
  gearFormSchema,
  highlightFormSchema,
  isStartBeforeEndTime,
  isValidFacebookUrl,
  isValidInstagramUrl,
  isValidYoutubeUrl,
  moveReorderId,
  OPENING_HOUR_DAYS,
  PLACEHOLDER_IMAGE_PATHS,
  pricingFormSchema,
  removeStringListItem,
  scheduleFormSchema,
  siteSettingsFormSchema,
  testimonialFormSchema,
  trainerFormSchema,
  validateUploadFile,
  WEEKDAY_OPTIONS_MON_FIRST,
} from '../src/lib/adminContentSchemas';
import {
  adminLoginSchema,
  buildLeadWhatsAppLink,
  createChangePasswordSchema,
  formatIstDateOnly,
  formatIstDateTime,
  truncateText,
} from '../src/lib/adminSchemas';
import { filterKnownFieldErrors, mapApiError } from '../src/lib/api';
import {
  addDaysToYmd,
  enquirySchema,
  getIstDateBounds,
  normalizeIndianPhone,
  toEnquiryPayload,
  toTrialBookingPayload,
  trialBookingSchema,
} from '../src/lib/formSchemas';
import {
  buildCloudinarySrcSet,
  formatInr,
  isValidEmailAddress,
  isValidMapEmbedUrl,
  mailtoLink,
  telLink,
  transformCloudinaryUrl,
  whatsappLink,
} from '../src/lib/links';
import { buildStructuredDataJsonLd, safeJsonLdStringify } from '../src/lib/seo';
import { normalizeSiteUrl, replaceSiteUrlPlaceholder } from '../scripts/siteUrlHelper.mjs';
import {
  publicAchievementsResponseSchema,
  publicClassesResponseSchema,
  publicGearResponseSchema,
  publicPricingResponseSchema,
  publicScheduleResponseSchema,
  publicSettingsSchema,
  publicTestimonialsResponseSchema,
  publicTrainersResponseSchema,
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
  it('maps HTTP statuses and only exposes allowlisted safe 400 messages', () => {
    expect(mapApiError(null)).toContain('connect');
    expect(mapApiError(400, 'Verification failed. Please try again.')).toBe(
      'Verification failed. Please try again.',
    );
    expect(mapApiError(400, 'Selected class is not available.')).toBe(
      'Selected class is not available.',
    );
    expect(mapApiError(400, 'Validation failed')).toContain('highlighted fields');
    expect(mapApiError(400, 'Unexpected raw database error')).toBe(
      'Please check your entered details and try again.',
    );
    expect(mapApiError(400)).toContain('details');
    expect(mapApiError(403)).toContain('verified');
    expect(mapApiError(429)).toContain('Too many attempts');
    expect(mapApiError(503)).toContain('waking up');
    expect(mapApiError(500)).toContain('Something went wrong');
  });

  it('filters 400 field errors to known fields and ignores unknown keys', () => {
    const filtered = filterKnownFieldErrors(
      {
        name: 'Name is required',
        phone: 'Invalid mobile number',
        website: 'Should not surface honeypot errors',
        unexpectedKey: 'Raw server key',
      },
      ['name', 'phone', 'email'] as const,
    );
    expect(filtered).toEqual({
      name: 'Name is required',
      phone: 'Invalid mobile number',
    });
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
  formatDuration,
  formatTime12h,
  getKolkataDayOfWeek,
  getShiftForStartTime,
  groupSlotsByShift,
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

  it('computes slot durations cleanly and returns null on invalid or inverted ranges', () => {
    expect(formatDuration('06:30', '07:15')).toBe('45 min');
    expect(formatDuration('06:30', '07:30')).toBe('1 hr');
    expect(formatDuration('07:30', '09:00')).toBe('90 min');
    expect(formatDuration('09:00', '11:00')).toBe('2 hrs');
    expect(formatDuration('10:00', '12:15')).toBe('2 hr 15 min');

    expect(formatDuration('09:00', '09:00')).toBeNull();
    expect(formatDuration('10:00', '09:00')).toBeNull();
    expect(formatDuration('25:00', '26:00')).toBeNull();
    expect(formatDuration('bad', '08:00')).toBeNull();
  });

  it('derives shifts from 24-hour startTime and groups non-empty shifts including boundary slots', () => {
    expect(getShiftForStartTime('06:30')).toBe('Morning');
    expect(getShiftForStartTime('11:59')).toBe('Morning');
    expect(getShiftForStartTime('12:00')).toBe('Afternoon');
    expect(getShiftForStartTime('16:59')).toBe('Afternoon');
    expect(getShiftForStartTime('17:00')).toBe('Evening');
    expect(getShiftForStartTime('22:00')).toBe('Evening');
    expect(getShiftForStartTime('99:00')).toBeNull();

    const grouped = groupSlotsByShift([
      { id: 'slot_cross_noon', startTime: '11:30', endTime: '12:30' },
      { id: 'slot_cross_evening', startTime: '16:30', endTime: '17:30' },
      { id: 'slot_night', startTime: '19:00', endTime: '20:00' },
      { id: 'slot_bad', startTime: 'invalid', endTime: '20:00' },
    ]);

    expect(grouped.map((g) => g.shift)).toEqual(['Morning', 'Afternoon', 'Evening']);
    expect(grouped[0]?.slots.map((s) => s.id)).toEqual(['slot_cross_noon']);
    expect(grouped[1]?.slots.map((s) => s.id)).toEqual(['slot_cross_evening']);
    expect(grouped[2]?.slots.map((s) => s.id)).toEqual(['slot_night']);

    // Omits empty shifts
    const eveningOnly = groupSlotsByShift([{ id: 's1', startTime: '18:30', endTime: '19:30' }]);
    expect(eveningOnly).toEqual([
      { shift: 'Evening', slots: [{ id: 's1', startTime: '18:30', endTime: '19:30' }] },
    ]);
  });
});

describe('map embed URL & email validation helpers', () => {
  it('accepts valid https www.google.com/maps/embed URLs', () => {
    expect(
      isValidMapEmbedUrl('https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.0!2d77.6!3d12.9'),
    ).toBe(true);
    expect(
      isValidMapEmbedUrl('https://www.google.com/maps/embed/v1/place?key=test&q=Combat+Cartel'),
    ).toBe(true);
  });

  it('rejects non-https, wrong host, lookalike host, credentials, wrong path, or oversized map URLs', () => {
    expect(isValidMapEmbedUrl('http://www.google.com/maps/embed?pb=1')).toBe(false);
    expect(isValidMapEmbedUrl('javascript:alert(1)')).toBe(false);
    expect(isValidMapEmbedUrl('https://maps.google.com/maps/embed?pb=1')).toBe(false);
    expect(isValidMapEmbedUrl('https://www.google.com.evil.example/maps/embed?pb=1')).toBe(false);
    expect(isValidMapEmbedUrl('https://www.google.com/maps/search?q=gym')).toBe(false);
    expect(isValidMapEmbedUrl('https://user:pass@www.google.com/maps/embed?pb=1')).toBe(false);
    expect(isValidMapEmbedUrl('https://www.google.com:8443/maps/embed?pb=1')).toBe(false);
    expect(isValidMapEmbedUrl(`https://www.google.com/maps/embed?pb=${'a'.repeat(2000)}`)).toBe(false);
    expect(isValidMapEmbedUrl(null)).toBe(false);
  });

  it('validates email addresses before building mailto links', () => {
    expect(isValidEmailAddress('coach@combatcartel.example')).toBe(true);
    expect(mailtoLink('  coach@combatcartel.example  ')).toBe('mailto:coach@combatcartel.example');
    expect(mailtoLink('not-an-email')).toBeNull();
    expect(mailtoLink('user@example.com?subject=inject')).toBeNull();
    expect(mailtoLink(null)).toBeNull();
    expect(mailtoLink('')).toBeNull();
  });
});

describe('public form schemas & IST booking helpers', () => {
  it('normalizes valid 10-digit Indian mobile numbers and rejects invalid ones', () => {
    expect(normalizeIndianPhone('9876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('+91 98765-43210')).toBe('+919876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('5876543210')).toBeNull();
    expect(normalizeIndianPhone('12345')).toBeNull();
  });

  it('computes 60-day trial date bounds using Asia/Kolkata', () => {
    // 2026-11-28T20:00:00Z = 2026-11-29 01:30 IST
    const { minDate, maxDate } = getIstDateBounds(new Date('2026-11-28T20:00:00.000Z'));
    expect(minDate).toBe('2026-11-29');
    expect(maxDate).toBe(addDaysToYmd('2026-11-29', 60));
  });

  it('validates trial booking form values and omits blank optional fields from payload', () => {
    const valid = trialBookingSchema.safeParse({
      name: '  Aarav   Sharma  ',
      phone: '98765 43210',
      email: '',
      classTypeId: 'cls_mma',
      preferredDate: '',
      message: '  First session  ',
      consent: true,
      website: '',
      turnstileToken: 'test-token',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(toTrialBookingPayload(valid.data)).toEqual({
        name: 'Aarav Sharma',
        phone: '+919876543210',
        classTypeId: 'cls_mma',
        message: 'First session',
        consent: true,
        website: '',
        turnstileToken: 'test-token',
      });
    }

    const outOfRangeDate = trialBookingSchema.safeParse({
      name: 'Aarav Sharma',
      phone: '9876543210',
      email: '',
      classTypeId: '',
      preferredDate: '2099-01-01',
      message: '',
      consent: true,
      website: '',
      turnstileToken: 'test-token',
    });
    expect(outOfRangeDate.success).toBe(false);
  });

  it('validates enquiry form message minimum/maximum lengths and consent requirement', () => {
    const tooShort = enquirySchema.safeParse({
      name: 'Meera Nair',
      phone: '9876543210',
      email: 'MEERA@example.com',
      message: 'Too short',
      consent: true,
      website: '',
      turnstileToken: 'test-token',
    });
    expect(tooShort.success).toBe(false);

    const valid = enquirySchema.safeParse({
      name: 'Meera Nair',
      phone: '9876543210',
      email: 'MEERA@example.com',
      message: '  Looking for beginner Muay Thai timings in the evening.  ',
      consent: true,
      website: '',
      turnstileToken: 'test-token',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(toEnquiryPayload(valid.data)).toEqual({
        name: 'Meera Nair',
        phone: '+919876543210',
        email: 'meera@example.com',
        message: 'Looking for beginner Muay Thai timings in the evening.',
        consent: true,
        website: '',
        turnstileToken: 'test-token',
      });
    }
  });
});

describe('admin error mapping, auth schemas & lead helpers', () => {
  it('maps admin login, change-password, 429 Retry-After, and session expiry errors safely', () => {
    expect(mapAdminApiError(401, 'Invalid email or password', null, 'login')).toBe(
      'Invalid email or password',
    );
    expect(mapAdminApiError(400, 'Validation failed', null, 'login')).toBe(
      'Invalid email or password',
    );
    expect(mapAdminApiError(429, 'Too many attempts. Try again later.', 90, 'login')).toBe(
      'Too many attempts. Please try again later. Wait about 2 minutes.',
    );
    expect(mapAdminApiError(429, 'Too many attempts. Try again later.', null, 'login')).toBe(
      'Too many attempts. Please try again later.',
    );

    expect(
      mapAdminApiError(401, 'Current password is incorrect', null, 'change-password'),
    ).toBe('Current password is incorrect.');
    expect(mapAdminApiError(401, 'Authentication required', null, 'change-password')).toBe(
      'Your session has expired. Please log in again.',
    );
    expect(
      mapAdminApiError(
        400,
        'Password is too common; choose a stronger passphrase',
        null,
        'change-password',
      ),
    ).toContain('too common');
    expect(mapAdminApiError(400, 'Unexpected stack details', null, 'change-password')).toBe(
      'Please check your password details and try again.',
    );
  });

  it('validates admin login and change-password schemas according to server policy', () => {
    expect(
      adminLoginSchema.safeParse({
        email: '  Admin@CombatCartel.example ',
        password: 'some-password',
      }).success,
    ).toBe(true);
    expect(
      adminLoginSchema.safeParse({ email: 'bad-email', password: 'abc' }).success,
    ).toBe(false);

    const cpSchema = createChangePasswordSchema('owner@combatcartel.example');

    expect(
      cpSchema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'short',
        confirmNewPassword: 'short',
      }).success,
    ).toBe(false);

    expect(
      cpSchema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'owner@combatcartel.example',
        confirmNewPassword: 'owner@combatcartel.example',
      }).success,
    ).toBe(false);

    expect(
      cpSchema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'password1234',
        confirmNewPassword: 'password1234',
      }).success,
    ).toBe(false);

    expect(
      cpSchema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'old-strong-passphrase',
        confirmNewPassword: 'old-strong-passphrase',
      }).success,
    ).toBe(false);

    expect(
      cpSchema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'New!Unique#Passphrase99',
        confirmNewPassword: 'Mismatch!Passphrase99',
      }).success,
    ).toBe(false);

    expect(
      cpSchema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'New!Unique#Passphrase99',
        confirmNewPassword: 'New!Unique#Passphrase99',
      }).success,
    ).toBe(true);
  });

  it('builds encoded WhatsApp lead links and returns null for invalid phone numbers', () => {
    const url = buildLeadWhatsAppLink('+91 98765 43210', 'Aarav & Co');
    expect(url).toBe(
      'https://wa.me/919876543210?text=Hi%20Aarav%20%26%20Co%2C%20this%20is%20Combat%20Cartel%20reaching%20out%20about%20your%20request.',
    );

    expect(buildLeadWhatsAppLink('9876543210', 'Meera')).toContain('https://wa.me/919876543210');
    expect(buildLeadWhatsAppLink('javascript:alert(1)', 'Attacker')).toBeNull();
    expect(buildLeadWhatsAppLink('12345', 'Short')).toBeNull();
  });

  it('formats timestamps in Asia/Kolkata IST and truncates long text cleanly', () => {
    const formatted = formatIstDateTime('2026-11-28T20:00:00.000Z');
    expect(formatted).toContain('29 Nov 2026');
    expect(formatted).toContain('IST');
    expect(formatIstDateTime('not-a-date')).toBe('—');

    expect(formatIstDateOnly('2026-12-01T00:00:00.000Z')).toContain('Dec 2026');
    expect(formatIstDateOnly(null)).toBe('—');

    expect(truncateText('Short note', 40)).toEqual({ text: 'Short note', isTruncated: false });
    const long = truncateText('This is a long trial booking note that exceeds the preview width.', 25);
    expect(long.isTruncated).toBe(true);
    expect(long.text.endsWith('...')).toBe(true);
    expect(long.text.length).toBeLessThanOrEqual(25);
  });
});

describe('admin content schemas, upload/reorder helpers & day mapping', () => {
  it('maps 409 conflicts, 413 payload-too-large, and 503 upload configuration errors safely', () => {
    expect(
      mapAdminApiError(
        409,
        'Cannot delete a class that still has schedule slots. Deactivate it instead.',
        null,
      ),
    ).toBe('Cannot delete a class that still has schedule slots. Deactivate it instead.');
    expect(
      mapAdminApiError(409, 'Trainer already has an overlapping schedule slot on this day', null),
    ).toBe('Trainer already has an overlapping schedule slot on this day');
    expect(mapAdminApiError(409, 'Unknown internal DB constraint', null)).toBe(
      'This change conflicts with an existing record.',
    );
    expect(mapAdminApiError(413, 'Payload too large', null, 'upload')).toContain('5 MB');
    expect(mapAdminApiError(503, 'Image uploads are not configured', null, 'upload')).toBe(
      'Image uploads are not configured.',
    );
  });

  it('validates upload files strictly by JPEG/PNG/WebP MIME type and 5 MB limit', () => {
    expect(validateUploadFile({ type: 'image/jpeg', size: 1024 })).toEqual({ ok: true });
    expect(validateUploadFile({ type: 'image/png', size: 5 * 1024 * 1024 })).toEqual({ ok: true });
    expect(validateUploadFile({ type: 'image/webp', size: 50_000 })).toEqual({ ok: true });

    expect(validateUploadFile({ type: 'image/svg+xml', size: 1000 }).ok).toBe(false);
    expect(validateUploadFile({ type: 'application/pdf', size: 1000 }).ok).toBe(false);
    expect(validateUploadFile({ type: 'image/jpeg', size: 0 }).ok).toBe(false);
    expect(validateUploadFile({ type: 'image/png', size: 5 * 1024 * 1024 + 1 }).ok).toBe(false);
  });

  it('validates Instagram, Facebook, and YouTube host allowlists and detects iframe paste', () => {
    expect(isValidInstagramUrl('https://www.instagram.com/combatcartel')).toBe(true);
    expect(isValidInstagramUrl('https://instagram.com.evil.example/combat')).toBe(false);
    expect(isValidInstagramUrl('http://instagram.com/combat')).toBe(false);

    expect(isValidFacebookUrl('https://m.facebook.com/combatcartel')).toBe(true);
    expect(isValidFacebookUrl('https://fb.com/combatcartel')).toBe(true);
    expect(isValidFacebookUrl('https://facebook.com.evil.example/page')).toBe(false);

    expect(isValidYoutubeUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(true);
    expect(isValidYoutubeUrl('https://www.youtube.com/@combatcartel')).toBe(true);
    expect(isValidYoutubeUrl('https://youtube.com.evil.example/@combat')).toBe(false);

    expect(containsIframeMarkup('<iframe src="https://www.google.com/maps/embed?pb=1"></iframe>')).toBe(
      true,
    );
    expect(containsIframeMarkup('https://www.google.com/maps/embed?pb=1')).toBe(false);
  });

  it('moves full ID lists up and down and respects first/last bounds', () => {
    const ids = ['c1', 'c2', 'c3'];
    expect(moveReorderId(ids, 0, 'up')).toBeNull();
    expect(moveReorderId(ids, 2, 'down')).toBeNull();
    expect(moveReorderId(ids, 0, 'down')).toEqual(['c2', 'c1', 'c3']);
    expect(moveReorderId(ids, 2, 'up')).toEqual(['c1', 'c3', 'c2']);
    expect(ids).toEqual(['c1', 'c2', 'c3']);
  });

  it('adds and removes items in string-list helpers within count and length limits', () => {
    const added = addStringListItem(['Boxing'], '  Muay   Thai  ', 2, 20);
    expect(added).toEqual({ ok: true, items: ['Boxing', 'Muay Thai'] });

    expect(addStringListItem(['Boxing', 'MMA'], 'BJJ', 2, 20).ok).toBe(false);
    expect(addStringListItem([], 'TooLongEntry', 5, 5).ok).toBe(false);
    expect(addStringListItem([], '   ', 5, 20).ok).toBe(false);
    expect(removeStringListItem(['Boxing', 'MMA', 'BJJ'], 1)).toEqual(['Boxing', 'BJJ']);
  });

  it('checks 24h start-before-end times and matches server day-of-week numbering', () => {
    expect(isStartBeforeEndTime('06:30', '07:30')).toBe(true);
    expect(isStartBeforeEndTime('18:00', '18:00')).toBe(false);
    expect(isStartBeforeEndTime('19:00', '18:00')).toBe(false);
    expect(isStartBeforeEndTime('invalid', '08:00')).toBe(false);

    expect(DAY_NAMES_BY_NUMBER[0]).toBe('Sunday');
    expect(DAY_NAMES_BY_NUMBER[1]).toBe('Monday');
    expect(DAY_NAMES_BY_NUMBER[6]).toBe('Saturday');
    expect(WEEKDAY_OPTIONS_MON_FIRST.map((d) => d.value)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(OPENING_HOUR_DAYS).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
  });

  it('validates content schemas mirroring server constraints', () => {
    expect(
      highlightFormSchema.safeParse({ title: 'Elite Coaches', text: 'Train daily.', isActive: true })
        .success,
    ).toBe(true);

    expect(
      classFormSchema.safeParse({
        name: 'MMA',
        description: 'Mixed martial arts training',
        imageUrl: PLACEHOLDER_IMAGE_PATHS.class,
        imagePublicId: null,
        isActive: true,
      }).success,
    ).toBe(true);

    expect(
      trainerFormSchema.safeParse({
        name: 'Coach Vikram',
        title: 'Head Coach',
        bio: 'Ten years of coaching experience.',
        specialties: ['MMA', 'Wrestling'],
        achievements: ['National Amateur Gold', 'BJJ Brown Belt'],
        photoUrl: PLACEHOLDER_IMAGE_PATHS.trainer,
        photoPublicId: null,
        isActive: true,
      }).success,
    ).toBe(true);

    expect(
      trainerFormSchema.safeParse({
        name: 'Coach Vikram',
        title: 'Head Coach',
        bio: 'Ten years of coaching experience.',
        specialties: ['MMA'],
        achievements: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'],
        photoUrl: PLACEHOLDER_IMAGE_PATHS.trainer,
        photoPublicId: null,
        isActive: true,
      }).success,
    ).toBe(false);

    expect(
      achievementFormSchema.safeParse({
        title: 'State Championship Gold',
        description: 'Top podium finish in grappling.',
        year: '2024',
        isActive: true,
      }).success,
    ).toBe(true);
    expect(
      achievementFormSchema.safeParse({
        title: 'State Championship Gold',
        description: '',
        year: '',
        isActive: true,
      }).success,
    ).toBe(true);
    expect(
      achievementFormSchema.safeParse({
        title: 'State Championship Gold',
        description: '',
        year: '1900',
        isActive: true,
      }).success,
    ).toBe(false);

    expect(
      testimonialFormSchema.safeParse({
        name: 'Rohan Verma',
        detail: 'Member since 2024',
        quote: 'Structured coaching that builds fundamentals week over week.',
        isActive: true,
      }).success,
    ).toBe(true);
    expect(
      testimonialFormSchema.safeParse({
        name: 'Rohan Verma',
        detail: '',
        quote: 'Too short',
        isActive: true,
      }).success,
    ).toBe(false);

    expect(
      scheduleFormSchema.safeParse({
        classTypeId: 'cm1234567890123456789012',
        trainerId: '',
        dayOfWeek: 1,
        startTime: '06:30',
        endTime: '07:30',
        isActive: true,
      }).success,
    ).toBe(true);
    expect(
      scheduleFormSchema.safeParse({
        classTypeId: 'cm1234567890123456789012',
        trainerId: '',
        dayOfWeek: 1,
        startTime: '09:00',
        endTime: '08:00',
        isActive: true,
      }).success,
    ).toBe(false);

    expect(
      pricingFormSchema.safeParse({
        name: 'Monthly Unlimited',
        priceInr: '3500',
        periodLabel: 'per month',
        description: 'Unlimited mat sessions.',
        features: ['All classes'],
        isHighlighted: true,
        isActive: true,
      }).success,
    ).toBe(true);
    expect(
      pricingFormSchema.safeParse({
        name: 'Monthly',
        priceInr: '0',
        periodLabel: 'per month',
        description: 'Invalid zero price.',
        features: [],
        isHighlighted: false,
        isActive: true,
      }).success,
    ).toBe(false);

    // Gallery rejects placeholder paths and requires a real uploaded photo
    expect(
      galleryFormSchema.safeParse({
        url: PLACEHOLDER_IMAGE_PATHS.gallery1,
        publicId: null,
        caption: 'Mat area',
        isActive: true,
      }).success,
    ).toBe(false);
    expect(
      galleryFormSchema.safeParse({
        url: 'https://res.cloudinary.com/demo/image/upload/v1/combat-cartel-dev/photo.jpg',
        publicId: 'combat-cartel-dev/photo',
        caption: 'Mat area',
        isActive: true,
      }).success,
    ).toBe(true);

    expect(
      gearFormSchema.safeParse({
        name: 'Hand Wraps',
        description: '4.5m cotton boxing hand wraps.',
        priceInr: '',
        imageUrl: PLACEHOLDER_IMAGE_PATHS.gear,
        imagePublicId: null,
        isAvailable: true,
        isActive: true,
      }).success,
    ).toBe(true);

    const invalidIframeSettings = siteSettingsFormSchema.safeParse({
      gymName: 'Combat Cartel',
      tagline: 'Train Hard',
      heroTitle: 'Step Onto The Mat',
      heroSubtitle: 'Structured MMA training.',
      aboutText: 'Serious combat sports training academy.',
      phone: '+91 98765 43210',
      whatsappNumber: '919876543210',
      email: '',
      address: '123 Fight Street, Bengaluru',
      mapEmbedUrl: '<iframe src="https://www.google.com/maps/embed?pb=1"></iframe>',
      instagramUrl: '',
      facebookUrl: '',
      youtubeUrl: '',
      openingHours: [{ day: 'Monday', open: '06:00', close: '21:00', isClosed: false }],
      stats: [],
      heroImageUrl: PLACEHOLDER_IMAGE_PATHS.hero,
      heroImagePublicId: null,
    });
    expect(invalidIframeSettings.success).toBe(false);
  });
});

describe('SEO helpers, Cloudinary srcset, sitemap replacement & password rules', () => {
  it('builds Cloudinary responsive srcSet and ignores non-Cloudinary URLs', () => {
    expect(buildCloudinarySrcSet('/placeholders/hero.svg')).toBeUndefined();
    const srcSet = buildCloudinarySrcSet(
      'https://res.cloudinary.com/demo/image/upload/v1/combat-cartel/hero.jpg',
    );
    expect(srcSet).toContain('w_320,c_limit/v1/combat-cartel/hero.jpg 320w');
    expect(srcSet).toContain('w_1280,c_limit/v1/combat-cartel/hero.jpg 1280w');
  });

  it('builds ExerciseGym JSON-LD from existing fields only and escapes < as \\u003c', () => {
    expect(buildStructuredDataJsonLd(null, 'https://www.example.com')).toBeNull();

    const ld = buildStructuredDataJsonLd(
      {
        gymName: 'Combat Cartel </script><script>alert(1)',
        tagline: 'Structured MMA gym',
        heroTitle: 'Hero',
        heroSubtitle: 'Sub',
        aboutText: 'About',
        phone: '+91 98765 43210',
        whatsappNumber: '919876543210',
        email: null,
        address: 'Indiranagar, Bengaluru',
        mapEmbedUrl: null,
        instagramUrl: 'https://www.instagram.com/combatcartel',
        facebookUrl: 'http://insecure.example.com',
        youtubeUrl: null,
        openingHours: [
          { day: 'Monday', open: '06:00', close: '21:30', isClosed: false },
          { day: 'Sunday', open: '00:00', close: '00:00', isClosed: true },
        ],
        stats: [],
        heroImageUrl: '/placeholders/hero.svg',
      },
      'https://www.example.com',
    );

    expect(ld).not.toBeNull();
    expect(ld?.['@type']).toBe('ExerciseGym');
    expect(ld?.sameAs).toEqual(['https://www.instagram.com/combatcartel']);
    expect(ld?.openingHoursSpecification).toHaveLength(1);
    expect(ld?.url).toBe('https://www.example.com');
    expect(ld?.image).toBe('https://www.example.com/placeholders/hero.svg');

    const serialized = safeJsonLdStringify(ld);
    expect(serialized).not.toContain('<');
    expect(serialized).toContain('\\u003c/script>');
  });

  it('validates HTTPS site origin and replaces __SITE_URL__ in robots/sitemap content', () => {
    expect(normalizeSiteUrl('https://www.example.com/')).toBe('https://www.example.com');
    expect(normalizeSiteUrl('http://www.example.com')).toBeNull();
    expect(normalizeSiteUrl('https://user:pass@www.example.com')).toBeNull();
    expect(normalizeSiteUrl('https://www.example.com/path')).toBeNull();
    expect(normalizeSiteUrl('')).toBeNull();

    const replaced = replaceSiteUrlPlaceholder(
      'Sitemap: __SITE_URL__/sitemap.xml\n<loc>__SITE_URL__/classes</loc>',
      'https://www.example.com',
    );
    expect(replaced).toBe(
      'Sitemap: https://www.example.com/sitemap.xml\n<loc>https://www.example.com/classes</loc>',
    );
  });

  it('rejects email local part and brand terms in client change-password schema', () => {
    const schema = createChangePasswordSchema('headcoach@example.com');
    expect(
      schema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'MyHeadCoachPass99!',
        confirmNewPassword: 'MyHeadCoachPass99!',
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'StrongCombatPass99!',
        confirmNewPassword: 'StrongCombatPass99!',
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'StrongCartelPass99!',
        confirmNewPassword: 'StrongCartelPass99!',
      }).success,
    ).toBe(false);
    expect(
      schema.safeParse({
        currentPassword: 'old-strong-passphrase',
        newPassword: 'Strong!Kettlebell#2027',
        confirmNewPassword: 'Strong!Kettlebell#2027',
      }).success,
    ).toBe(true);
  });

  it('parses achievements, testimonials, trainer achievements, and price-free public pricing/gear schemas', () => {
    const achievements = publicAchievementsResponseSchema.parse({
      items: [{ id: 'a1', title: 'Regional Gold', description: null, year: 2024 }],
    });
    expect(achievements.items[0]?.year).toBe(2024);

    const testimonials = publicTestimonialsResponseSchema.parse({
      items: [{ id: 't1', name: 'Ananya', detail: 'Member since 2024', quote: 'Great coaching.' }],
    });
    expect(testimonials.items[0]?.name).toBe('Ananya');

    const trainers = publicTrainersResponseSchema.parse({
      items: [
        {
          id: 'tr1',
          name: 'Coach One',
          title: 'Head Coach',
          bio: 'Experienced MMA coach.',
          specialties: ['MMA'],
          achievements: ['National Gold'],
          photoUrl: '/placeholders/trainer.svg',
        },
      ],
    });
    expect(trainers.items[0]?.achievements).toEqual(['National Gold']);

    const pricing = publicPricingResponseSchema.parse({
      items: [
        {
          id: 'p1',
          name: 'Unlimited',
          periodLabel: 'per month',
          description: 'All sessions',
          features: ['Daily mats'],
          isHighlighted: true,
          priceInr: 5000,
        },
      ],
    });
    expect('priceInr' in (pricing.items[0] ?? {})).toBe(false);

    const gear = publicGearResponseSchema.parse({
      items: [
        {
          id: 'g1',
          name: 'Gloves',
          description: 'Training gloves',
          imageUrl: '/placeholders/gear.svg',
          isAvailable: true,
          priceInr: 2500,
        },
      ],
    });
    expect('priceInr' in (gear.items[0] ?? {})).toBe(false);
  });
});
