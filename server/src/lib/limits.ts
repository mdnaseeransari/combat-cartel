export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 80;
export const NAME_RAW_MAX_LENGTH = 160;

export const PHONE_RAW_MAX_LENGTH = 24;
export const EMAIL_MAX_LENGTH = 254;
export const CLASS_TYPE_ID_MAX_LENGTH = 64;

export const TRIAL_MESSAGE_MAX_LENGTH = 500;
export const ENQUIRY_MESSAGE_MIN_LENGTH = 10;
export const ENQUIRY_MESSAGE_MAX_LENGTH = 1000;

export const HONEYPOT_MAX_LENGTH = 500;
export const TURNSTILE_TOKEN_MAX_LENGTH = 4096;
export const TURNSTILE_TIMEOUT_MS = 5000;

export const BOOKING_MAX_DAYS_AHEAD = 60;
export const IST_TIMEZONE = 'Asia/Kolkata';

export const DAILY_PHONE_SUBMISSION_LIMIT = 3;
export const ROLLING_CAP_WINDOW_MS = 24 * 60 * 60 * 1000;

export const PUBLIC_CACHE_TTL_MS = 60 * 1000;
export const HEALTH_CACHE_TTL_MS = 30 * 1000;

export const FORM_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const FORM_RATE_LIMIT_MAX = 5;

export const HEALTH_RATE_LIMIT_WINDOW_MS = 60 * 1000;
export const HEALTH_RATE_LIMIT_MAX = 60;

export const ADMIN_EMAIL_MAX_LENGTH = 254;
export const ADMIN_PASSWORD_MIN_LENGTH = 12;
export const ADMIN_PASSWORD_MAX_LENGTH = 200;

export const ADMIN_LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const ADMIN_LOGIN_RATE_LIMIT_MAX = 10;

export const THROTTLE_PAIR_THRESHOLD = 5;
export const THROTTLE_IP_THRESHOLD = 15;
export const THROTTLE_ACCOUNT_THRESHOLD = 30;
export const THROTTLE_BASE_LOCK_MS = 30 * 1000;
export const THROTTLE_MAX_LOCK_MS = 15 * 60 * 1000;
export const THROTTLE_STALE_WINDOW_MS = 24 * 60 * 60 * 1000;

export const SESSION_LAST_SEEN_TOUCH_MS = 60 * 1000;
export const SESSION_USER_AGENT_MAX_LENGTH = 200;

export const ADMIN_CSRF_HEADER = 'x-requested-with';
export const ADMIN_CSRF_VALUE = 'cc-admin';

export const ADMIN_COOKIE_NAME_DEV = 'cc_admin';
export const ADMIN_COOKIE_NAME_PROD = '__Host-cc_admin';

export const ADMIN_WRITE_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const ADMIN_WRITE_RATE_LIMIT_MAX = 120;

export const ADMIN_UPLOAD_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
export const ADMIN_UPLOAD_RATE_LIMIT_MAX = 30;

export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const UPLOAD_MAX_DIMENSION = 2000;

export const URL_MAX_LENGTH = 2000;
export const ADMIN_PAGE_DEFAULT = 1;
export const ADMIN_PAGE_SIZE_DEFAULT = 20;
export const ADMIN_PAGE_SIZE_MAX = 50;
export const ADMIN_SEARCH_MAX_LENGTH = 50;

export const LEAD_PURGE_MIN_DAYS = 30;
export const LEAD_PURGE_MAX_DAYS = 3650;
