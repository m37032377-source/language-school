// Справочники, работа с датами и расчёт стоимости заявки

const LEVELS = {
    Beginner: "Начальный",
    Intermediate: "Средний",
    Advanced: "Продвинутый"
};

const LANGUAGES = {
    English: "Английский",
    Russian: "Русский",
    Spanish: "Испанский",
    French: "Французский",
    German: "Немецкий",
    Italian: "Итальянский",
    Japanese: "Японский",
    Chinese: "Китайский"
};

// Нерабочие праздничные дни РФ (месяц-день)
const HOLIDAYS = [
    "01-01", "01-02", "01-03", "01-04", "01-05", "01-06", "01-07", "01-08",
    "02-23", "03-08", "05-01", "05-09", "06-12", "11-04"
];

// Названия дополнительных опций заявки
const OPTION_TITLES = {
    early_registration: "Скидка за раннюю регистрацию (−10%)",
    group_enrollment: "Скидка за групповую запись (−15%)",
    intensive_course: "Интенсивный курс (+20%)",
    supplementary: "Дополнительные учебные материалы (+2000 ₽ за студента)",
    personalized: "Индивидуальные занятия (+1500 ₽ за неделю)",
    excursions: "Культурные экскурсии (+25%)",
    assessment: "Оценка уровня владения языком (+300 ₽)",
    interactive: "Интерактивная онлайн-платформа (+50%)"
};

const OPTION_NAMES = Object.keys(OPTION_TITLES);

function translateLevel(level) {
    return LEVELS[level] || level;
}

function translateLanguage(language) {
    return LANGUAGES[language] || language;
}

function pad(number) {
    return String(number).padStart(2, "0");
}

// "2027-01-15" -> объект Date (локальное время, полночь)
function parseIsoDate(value) {
    const parts = value.slice(0, 10).split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function toIsoDate(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" +
        pad(date.getDate());
}

function formatDate(value) {
    const date = typeof value === "string" ? parseIsoDate(value) : value;
    return pad(date.getDate()) + "." + pad(date.getMonth() + 1) + "." +
        date.getFullYear();
}

function addDays(date, days) {
    const result = new Date(date.getTime());
    result.setDate(result.getDate() + days);
    return result;
}

function todayDate() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

// Сколько полных дней осталось до даты
function daysUntil(isoDate) {
    const msInDay = 24 * 60 * 60 * 1000;
    return Math.round((parseIsoDate(isoDate) - todayDate()) / msInDay);
}

function timeToMinutes(time) {
    const parts = time.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
}

function minutesToTime(minutes) {
    return pad(Math.floor(minutes / 60) % 24) + ":" + pad(minutes % 60);
}

function isWeekendOrHoliday(isoDate) {
    const date = parseIsoDate(isoDate);
    const day = date.getDay();
    const monthDay = isoDate.slice(5, 10);
    return day === 0 || day === 6 || HOLIDAYS.indexOf(monthDay) !== -1;
}

// Доплата за утренние занятия (с 9:00 до 12:00)
function getMorningSurcharge(time) {
    const minutes = timeToMinutes(time);
    return minutes >= 9 * 60 && minutes < 12 * 60 ? 400 : 0;
}

// Доплата за вечерние занятия (с 18:00 до 20:00)
function getEveningSurcharge(time) {
    const minutes = timeToMinutes(time);
    return minutes >= 18 * 60 && minutes < 20 * 60 ? 1000 : 0;
}

// Опции, которые применяются автоматически
function getAutoOptions(params) {
    return {
        early_registration: Boolean(params.dateStart) &&
            daysUntil(params.dateStart) >= 30,
        group_enrollment: params.persons >= 5,
        intensive_course: params.hoursPerWeek >= 5
    };
}

function formatMoney(value) {
    return Math.round(value).toLocaleString("ru-RU") + " ₽";
}

/*
 * Расчёт стоимости по формуле из задания:
 * ((courseFeePerHour × durationInHours × isWeekendOrHoliday) +
 *   morningSurcharge + eveningSurcharge) × studentsNumber,
 * затем применяются опции: проценты умножают базовую стоимость,
 * фиксированные доплаты прибавляются после этого.
 *
 * params: feePerHour, hours, hoursPerWeek, weeks, dateStart, timeStart,
 *         persons, options (опции, выбранные пользователем)
 */
function calculatePrice(params) {
    const auto = getAutoOptions(params);
    const options = Object.assign({}, params.options, auto);
    const lines = [];

    if (!params.dateStart || !params.timeStart || !params.persons) {
        return {total: 0, options: options, lines: lines};
    }

    const dayMultiplier = isWeekendOrHoliday(params.dateStart) ? 1.5 : 1;
    const morning = getMorningSurcharge(params.timeStart);
    const evening = getEveningSurcharge(params.timeStart);
    let total = (params.feePerHour * params.hours * dayMultiplier +
        morning + evening) * params.persons;

    lines.push("Базовая стоимость: " + params.feePerHour + " ₽ × " +
        params.hours + " ч" +
        (dayMultiplier > 1 ? " × 1,5 (выходной/праздник)" : "") +
        (morning ? " + 400 ₽ (утро)" : "") +
        (evening ? " + 1000 ₽ (вечер)" : "") +
        " × " + params.persons + " чел. = " + formatMoney(total));

    const percents = [
        ["early_registration", 0.9],
        ["group_enrollment", 0.85],
        ["intensive_course", 1.2],
        ["excursions", 1.25],
        ["interactive", 1.5]
    ];
    percents.forEach(function (item) {
        if (options[item[0]]) {
            total *= item[1];
            lines.push(OPTION_TITLES[item[0]]);
        }
    });

    if (options.supplementary) {
        total += 2000 * params.persons;
        lines.push(OPTION_TITLES.supplementary);
    }
    if (options.personalized) {
        total += 1500 * params.weeks;
        lines.push(OPTION_TITLES.personalized);
    }
    if (options.assessment) {
        total += 300;
        lines.push(OPTION_TITLES.assessment);
    }

    return {total: Math.round(total), options: options, lines: lines};
}
