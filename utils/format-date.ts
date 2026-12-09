export const DEFAULT_TIMEZONE = 'America/Mexico_City';

export const isValidTimeZone = (timeZone: string): boolean => {
    try {
        new Intl.DateTimeFormat(undefined, { timeZone });
        return true;
    } catch {
        return false;
    }
};

const getSafeTimeZone = (timeZone?: string): string => {
    if (!timeZone) return DEFAULT_TIMEZONE;
    const trimmed = timeZone.trim();
    return isValidTimeZone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
};

const getTimeZoneOffsetMs = (date: Date, timeZone: string): number => {
    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    });

    const parts = formatter.formatToParts(date);
    let year = 0;
    let month = 0;
    let day = 0;
    let hour = 0;
    let minute = 0;
    let second = 0;

    for (const part of parts) {
        if (part.type === 'year') year = parseInt(part.value, 10);
        if (part.type === 'month') month = parseInt(part.value, 10);
        if (part.type === 'day') day = parseInt(part.value, 10);
        if (part.type === 'hour') hour = parseInt(part.value, 10);
        if (part.type === 'minute') minute = parseInt(part.value, 10);
        if (part.type === 'second') second = parseInt(part.value, 10);
    }

    if (hour === 24) hour = 0;

    const asUTC = Date.UTC(year, month - 1, day, hour, minute, second, date.getUTCMilliseconds());
    return asUTC - date.getTime();
};

const isValidCalendarDate = (year: number, month: number, day: number): boolean => {
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    const probe = new Date(Date.UTC(year, month - 1, day));
    return (
        probe.getUTCFullYear() === year &&
        probe.getUTCMonth() === month - 1 &&
        probe.getUTCDate() === day
    );
};

const zonedDateTimeToUTC = (
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
    millisecond: number,
    timeZone: string = DEFAULT_TIMEZONE
): Date => {
    if (!isValidCalendarDate(year, month, day)) {
        return new Date(Number.NaN);
    }
    const safeTz = getSafeTimeZone(timeZone);
    const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second, millisecond);
    const offset1 = getTimeZoneOffsetMs(new Date(utcGuess), safeTz);
    let adjusted = utcGuess - offset1;
    const offset2 = getTimeZoneOffsetMs(new Date(adjusted), safeTz);
    if (offset2 !== offset1) {
        adjusted = utcGuess - offset2;
    }
    return new Date(adjusted);
};

const parseCalendarParts = (
    value: string
): { year: number; month: number; day: number } | null => {
    const trimmed = value.trim();
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (ymdMatch) {
        const year = parseInt(ymdMatch[1], 10);
        const month = parseInt(ymdMatch[2], 10);
        const day = parseInt(ymdMatch[3], 10);
        return isValidCalendarDate(year, month, day) ? { year, month, day } : null;
    }

    const dmyMatch = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
    if (dmyMatch) {
        const day = parseInt(dmyMatch[1], 10);
        const month = parseInt(dmyMatch[2], 10);
        const year = parseInt(dmyMatch[3], 10);
        return isValidCalendarDate(year, month, day) ? { year, month, day } : null;
    }

    return null;
};

const parseLocalDateTimeParts = (
    value: string
): {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    millisecond: number;
} | null => {
    const trimmed = value.trim();
    const match =
        /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(
            trimmed
        );
    if (!match) return null;

    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const day = parseInt(match[3], 10);
    const hour = parseInt(match[4], 10);
    const minute = parseInt(match[5], 10);
    const second = match[6] ? parseInt(match[6], 10) : 0;
    const millisecond = match[7] ? parseInt(match[7].padEnd(3, '0'), 10) : 0;

    if (
        !isValidCalendarDate(year, month, day) ||
        hour < 0 ||
        hour > 23 ||
        minute < 0 ||
        minute > 59 ||
        second < 0 ||
        second > 59
    ) {
        return null;
    }

    return { year, month, day, hour, minute, second, millisecond };
};

const hasExplicitTimeZone = (value: string): boolean => {
    return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value.trim());
};

export const parseDateTimeInTimeZone = (
    value: Date | string | null | undefined,
    timeZone: string = DEFAULT_TIMEZONE
): Date | null => {
    if (value == null) return null;

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    const trimmed = value.trim();
    if (!trimmed) return null;

    const safeTz = getSafeTimeZone(timeZone);

    if (hasExplicitTimeZone(trimmed)) {
        const parsed = new Date(trimmed);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    const calendar = parseCalendarParts(trimmed);
    if (calendar) {
        const parsed = zonedDateTimeToUTC(
            calendar.year,
            calendar.month,
            calendar.day,
            0,
            0,
            0,
            0,
            safeTz
        );
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    const localDateTime = parseLocalDateTimeParts(trimmed);
    if (localDateTime) {
        const parsed = zonedDateTimeToUTC(
            localDateTime.year,
            localDateTime.month,
            localDateTime.day,
            localDateTime.hour,
            localDateTime.minute,
            localDateTime.second,
            localDateTime.millisecond,
            safeTz
        );
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    const fallback = new Date(trimmed);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
};

const months = [
    'ene', 'feb', 'mar', 'abr', 'may', 'jun',
    'jul', 'ago', 'sep', 'oct', 'nov', 'dic'
];

// Sin zona: fecha de calendario (día UTC). Con zona: día local de un instante, p. ej. cuándo se envió algo.
export const formatDate = (date?: Date | string | null, timeZone?: string) => {
    if (!date) return '-';
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '-';

    const isoDate = timeZone
        ? new Intl.DateTimeFormat('en-CA', { timeZone: getSafeTimeZone(timeZone) }).format(d)
        : d.toISOString().split('T')[0];
    const [year, month, day] = isoDate.split('-');

    const formatted = `${day.padStart(2, '0')} ${months[parseInt(month) - 1]} ${year}`;
    return formatted;
};

export const formatTime = (date?: Date | string | null): string => {
    if (!date) return '';
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '';

    return new Intl.DateTimeFormat('es-MX', {
        timeZone: 'America/Mexico_City',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    }).format(d);
};

export const formatDateTimeLocalInTimeZone = (
    date: Date | string | null | undefined,
    timeZone: string = DEFAULT_TIMEZONE
): string => {
    if (!date) return '';
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '';

    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: getSafeTimeZone(timeZone),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    });

    const parts = formatter.formatToParts(d);
    let year = '', month = '', day = '', hour = '', minute = '';
    for (const part of parts) {
        if (part.type === 'year') year = part.value;
        if (part.type === 'month') month = part.value;
        if (part.type === 'day') day = part.value;
        if (part.type === 'hour') hour = part.value;
        if (part.type === 'minute') minute = part.value;
    }

    if (hour === '24') hour = '00';

    return `${year}-${month}-${day}T${hour}:${minute}`;
};

// Fecha y hora legibles en la zona del evento, p. ej. "sábado, 19 de diciembre de 2026, 20:00 hrs".
// Formato de 24 h: "p.m." chocaría con el punto final de los mensajes ("…el {fecha}.").
export const formatEventDateTime = (
    date: Date | string | null | undefined,
    timeZone: string = DEFAULT_TIMEZONE
): string => {
    if (!date) return '';
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '';

    const zone = getSafeTimeZone(timeZone);
    const day = new Intl.DateTimeFormat('es-MX', { timeZone: zone, dateStyle: 'full' }).format(d);
    const time = new Intl.DateTimeFormat('es-MX', {
        timeZone: zone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(d);

    return `${day}, ${time} hrs`;
};

export const formatInMexicoCity = (date: Date | string | null | undefined): string => {
    return formatDateTimeLocalInTimeZone(date, DEFAULT_TIMEZONE);
};

export const toDateTimeLocal = (date: Date | string) => {
    return formatInMexicoCity(date);
};

export const toMexicoCityISOString = (dateTimeLocalStr: string | null | undefined): string => {
    if (!dateTimeLocalStr) return '';
    // Limpiar posibles sufijos de zona horaria existentes
    const cleanStr = dateTimeLocalStr
        .trim()
        .replace(' ', 'T')
        .split('Z')[0]
        .split(/[+-]\d{2}:?\d{2}$/)[0]
        .slice(0, 16);
    const date = parseDateTimeInTimeZone(cleanStr, DEFAULT_TIMEZONE);
    if (!date) return '';
    return date.toISOString();
};

export const getMexicoCityTimeParts = (date: Date | string) => {
    const d = new Date(date);
    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Mexico_City',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false,
    });

    const parts = formatter.formatToParts(d);
    let year = 0, month = 0, day = 0, hour = 0, minute = 0;
    for (const part of parts) {
        if (part.type === 'year') year = parseInt(part.value, 10);
        if (part.type === 'month') month = parseInt(part.value, 10);
        if (part.type === 'day') day = parseInt(part.value, 10);
        if (part.type === 'hour') hour = parseInt(part.value, 10);
        if (part.type === 'minute') minute = parseInt(part.value, 10);
    }

    if (hour === 24) hour = 0;

    const localDate = new Date(year, month - 1, day);
    const dayOfWeek = localDate.getDay(); // 0 = Domingo, 6 = Sábado

    return {
        year,
        month,
        day,
        hour,
        minute,
        dayOfWeek,
    };
};

export const convertUTCToClinicLocal = (utcDateStr: string | Date): Date => {
    const clinicTimeStr = formatInMexicoCity(utcDateStr);
    if (!clinicTimeStr) {
        return new Date(Number.NaN);
    }
    return parseDateTimeInTimeZone(clinicTimeStr, DEFAULT_TIMEZONE) ?? new Date(Number.NaN);
};

export const toISODate = (date: Date | string) => {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) {
        return '';
    }

    const parts = getMexicoCityTimeParts(d);
    if (!parts.year) return '';

    return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
};

export const formatShiftDateTime = (
    start: Date | string | null,
    end: Date | string | null
) => {
    if (!start || !end) {
        return {
            date: 'Fecha no disponible',
            startTime: '',
            endTime: '',
            endDate: '',
            crossesDay: false,
        };
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime())
    ) {
        return {
            date: 'Fecha no disponible',
            startTime: '',
            endTime: '',
            endDate: '',
            crossesDay: false,
        };
    }

    const dateFormatter = new Intl.DateTimeFormat('es-MX', {
        timeZone: 'America/Mexico_City',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    const timeFormatter = new Intl.DateTimeFormat('es-MX', {
        timeZone: 'America/Mexico_City',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });

    const normalizeDate = (date: Date) => {
        const formatted = dateFormatter.format(date).replace(',', '');
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }

    const formattedStartDate = normalizeDate(startDate);
    const formattedEndDate = normalizeDate(endDate);
    const crossesDay = formattedStartDate !== formattedEndDate;
    return {
        date: formattedStartDate,
        endDate: formattedEndDate,
        crossesDay,
        startTime: timeFormatter.format(startDate),
        endTime: timeFormatter.format(endDate),
    };
};

export const DAY_NAMES_MAP: Record<number, string> = {
    1: 'Lunes',
    2: 'Martes',
    3: 'Miércoles',
    4: 'Jueves',
    5: 'Viernes',
    6: 'Sábado',
    0: 'Domingo',
};

export const DAY_NAMES_SHORT_MAP: Record<number, string> = {
    1: 'Lun',
    2: 'Mar',
    3: 'Mié',
    4: 'Jue',
    5: 'Vie',
    6: 'Sáb',
    0: 'Dom',
};

export const WEEK_DAYS_OPTIONS = [
    { label: 'Lun', value: 1 },
    { label: 'Mar', value: 2 },
    { label: 'Mié', value: 3 },
    { label: 'Jue', value: 4 },
    { label: 'Vie', value: 5 },
    { label: 'Sáb', value: 6 },
    { label: 'Dom', value: 0 },
];

export const formatRecurrenceDays = (days: number[]): string => {
    if (!days || days.length === 0) return '';
    const sorted = [...days].sort((a, b) => {
        const orderA = a === 0 ? 7 : a;
        const orderB = b === 0 ? 7 : b;
        return orderA - orderB;
    });
    const names = sorted.map((d) => DAY_NAMES_MAP[d]).filter(Boolean);
    if (names.length === 0) return '';
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} y ${names[1]}`;
    return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
};

export const startOfDayMexicoCity = (
    value: string,
    timeZone: string = DEFAULT_TIMEZONE
): Date => {
    const safeTz = getSafeTimeZone(timeZone);
    const calendar = parseCalendarParts(value);
    if (calendar) {
        return zonedDateTimeToUTC(
            calendar.year,
            calendar.month,
            calendar.day,
            0,
            0,
            0,
            0,
            safeTz
        );
    }
    return parseDateTimeInTimeZone(value, safeTz) ?? new Date(Number.NaN);
};

export const endOfDayMexicoCity = (
    value: string,
    timeZone: string = DEFAULT_TIMEZONE
): Date => {
    const safeTz = getSafeTimeZone(timeZone);
    const calendar = parseCalendarParts(value);
    if (calendar) {
        return zonedDateTimeToUTC(
            calendar.year,
            calendar.month,
            calendar.day,
            23,
            59,
            59,
            999,
            safeTz
        );
    }
    return parseDateTimeInTimeZone(value, safeTz) ?? new Date(Number.NaN);
};

export const buildDateRangeFilter = (
    startDate?: string,
    endDate?: string,
    timeZone: string = DEFAULT_TIMEZONE
): { gte?: Date; lte?: Date } | undefined => {
    const safeTz = getSafeTimeZone(timeZone);
    const filter: { gte?: Date; lte?: Date } = {};

    if (startDate && startDate.trim()) {
        const parsedStart = startOfDayMexicoCity(startDate, safeTz);
        if (!Number.isNaN(parsedStart.getTime())) {
            filter.gte = parsedStart;
        }
    }

    if (endDate && endDate.trim()) {
        const parsedEnd = endOfDayMexicoCity(endDate, safeTz);
        if (!Number.isNaN(parsedEnd.getTime())) {
            filter.lte = parsedEnd;
        }
    }

    return filter.gte || filter.lte ? filter : undefined;
};

export const formatKidAge = (
    birthdate?: Date | string | null,
    ageYears?: number | null
): string => {
    if (birthdate) {
        const birth = new Date(birthdate);
        if (!Number.isNaN(birth.getTime())) {
            const now = new Date();
            let years = now.getFullYear() - birth.getFullYear();
            let months = now.getMonth() - birth.getMonth();

            if (now.getDate() < birth.getDate()) {
                months--;
            }

            if (months < 0) {
                years--;
                months += 12;
            }

            if (years <= 0) {
                if (months <= 0) {
                    const diffTime = Math.abs(now.getTime() - birth.getTime());
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    return diffDays <= 1 ? '1 día' : `${diffDays} días`;
                }
                return months === 1 ? '1 mes' : `${months} meses`;
            }

            if (months === 0) {
                return years === 1 ? '1 año' : `${years} años`;
            }

            const yearLabel = years === 1 ? '1 año' : `${years} años`;
            const monthLabel = months === 1 ? '1 mes' : `${months} meses`;
            return `${yearLabel}, ${monthLabel}`;
        }
    }

    if (ageYears !== null && ageYears !== undefined) {
        if (ageYears === 0) return 'Menor de 1 año';
        return ageYears === 1 ? '1 año' : `${ageYears} años`;
    }

    return '-';
};
