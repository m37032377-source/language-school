// Модальное окно заявки: одно окно для создания и редактирования.
// Заявка оформляется либо на курс, либо на занятия с репетитором.

const TUTOR_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

// Текущее состояние окна
const orderState = {
    mode: "create",
    type: "course",
    course: null,
    tutor: null,
    orderId: null,
    onSaved: null
};

function orderElement(id) {
    return document.getElementById(id);
}

function fillSelect(select, items, placeholder) {
    select.innerHTML = "";
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = placeholder;
    select.append(empty);
    items.forEach(function (item) {
        const option = document.createElement("option");
        option.value = item.value;
        option.textContent = item.text;
        select.append(option);
    });
}

// Даты начала курса из API (без прошедших), в формате YYYY-MM-DD
function getCourseDates(course, keepDate) {
    const today = toIsoDate(todayDate());
    const dates = [];
    course.start_dates.forEach(function (value) {
        const date = value.slice(0, 10);
        const isActual = date >= today || date === keepDate;
        if (isActual && dates.indexOf(date) === -1) {
            dates.push(date);
        }
    });
    if (keepDate && dates.indexOf(keepDate) === -1) {
        dates.push(keepDate);
    }
    return dates.sort();
}

// Время занятий: начало из API и вычисленное окончание
function getCourseTimes(course, date, keepTime) {
    const times = [];
    course.start_dates.forEach(function (value) {
        if (value.slice(0, 10) === date) {
            times.push(value.slice(11, 16));
        }
    });
    if (keepTime && times.indexOf(keepTime) === -1) {
        times.push(keepTime);
    }
    return times.sort().map(function (time) {
        const end = timeToMinutes(time) + course.week_length * 60;
        return {value: time, text: time + " – " + minutesToTime(end)};
    });
}

function getTutorTimes() {
    return TUTOR_HOURS.map(function (hour) {
        const time = pad(hour) + ":00";
        return {value: time, text: time};
    });
}

function getSelectedDate() {
    return orderState.type === "course" ?
        orderElement("order-date-select").value :
        orderElement("order-date-input").value;
}

function getPersons() {
    return parseInt(orderElement("order-persons").value, 10) || 0;
}

function getTutorHours() {
    return parseInt(orderElement("order-hours").value, 10) || 0;
}

function getUserOptions() {
    const options = {};
    ["supplementary", "personalized", "excursions", "assessment",
        "interactive"].forEach(function (name) {
        options[name] = orderElement("opt-" + name).checked;
    });
    return options;
}

function getPriceParams() {
    const params = {
        dateStart: getSelectedDate(),
        timeStart: orderElement("order-time").value,
        persons: getPersons(),
        options: getUserOptions()
    };
    if (orderState.type === "course") {
        const course = orderState.course;
        params.feePerHour = course.course_fee_per_hour;
        params.hours = course.total_length * course.week_length;
        params.hoursPerWeek = course.week_length;
        params.weeks = course.total_length;
    } else {
        // Занятия с репетитором считаем как одну неделю обучения
        params.feePerHour = orderState.tutor.price_per_hour;
        params.hours = getTutorHours();
        params.hoursPerWeek = getTutorHours();
        params.weeks = 1;
    }
    return params;
}

// Продолжительность курса и дата последнего занятия
function updateCourseDuration() {
    const course = orderState.course;
    const output = orderElement("order-duration");
    const date = getSelectedDate();
    let text = course.total_length + " нед. (" + course.week_length +
        " ч в неделю)";
    if (date) {
        const lastDay = addDays(parseIsoDate(date),
            (course.total_length - 1) * 7);
        text += ", последнее занятие " + formatDate(lastDay);
    }
    output.value = text;
}

function updatePrice() {
    const result = calculatePrice(getPriceParams());
    ["early_registration", "group_enrollment", "intensive_course"]
        .forEach(function (name) {
            orderElement("opt-" + name).checked = result.options[name];
        });
    orderElement("order-price").textContent = result.total ?
        formatMoney(result.total) : "—";
    if (orderState.type === "course") {
        updateCourseDuration();
    }
    return result;
}

function updateTimeOptions(keepTime) {
    const select = orderElement("order-time");
    const date = getSelectedDate();
    if (!date) {
        fillSelect(select, [], "Сначала выберите дату");
        select.disabled = true;
        return;
    }
    const times = orderState.type === "course" ?
        getCourseTimes(orderState.course, date, keepTime) :
        getTutorTimes();
    fillSelect(select, times, "Выберите время");
    select.disabled = false;
    if (keepTime) {
        select.value = keepTime;
    }
}

function setupCourseFields(order) {
    const course = orderState.course;
    const keepDate = order ? order.date_start : "";
    const dates = getCourseDates(course, keepDate).map(function (date) {
        return {value: date, text: formatDate(date)};
    });

    orderElement("order-subject-label").textContent = "Название курса";
    orderElement("order-subject").value = course.name;
    orderElement("order-teacher").value = course.teacher;
    fillSelect(orderElement("order-date-select"), dates, "Выберите дату");
    orderElement("order-date-select").value = keepDate;
    orderElement("course-date-group").hidden = false;
    orderElement("tutor-date-group").hidden = true;
    orderElement("course-duration-group").hidden = false;
    orderElement("tutor-hours-group").hidden = true;
    orderElement("order-date-select").required = true;
    orderElement("order-date-input").required = false;
    orderElement("order-hours").required = false;
}

function setupTutorFields(order) {
    const tutor = orderState.tutor;
    orderElement("order-subject-label").textContent = "Занятия";
    orderElement("order-subject").value = "Индивидуальные занятия: " +
        tutor.languages_offered.map(translateLanguage).join(", ");
    orderElement("order-teacher").value = tutor.name;
    orderElement("order-date-input").min = toIsoDate(addDays(todayDate(), 1));
    orderElement("order-date-input").value = order ? order.date_start : "";
    orderElement("order-hours").value = order ? order.duration : 1;
    orderElement("course-date-group").hidden = true;
    orderElement("tutor-date-group").hidden = false;
    orderElement("course-duration-group").hidden = true;
    orderElement("tutor-hours-group").hidden = false;
    orderElement("order-date-select").required = false;
    orderElement("order-date-input").required = true;
    orderElement("order-hours").required = true;
}

/*
 * Открывает окно.
 * settings: mode ("create" | "edit"), type ("course" | "tutor"),
 *           course, tutor, order (для редактирования), onSaved
 */
function openOrderModal(settings) {
    const order = settings.order || null;
    orderState.mode = settings.mode;
    orderState.type = settings.type;
    orderState.course = settings.course || null;
    orderState.tutor = settings.tutor || null;
    orderState.orderId = order ? order.id : null;
    orderState.onSaved = settings.onSaved;

    const form = orderElement("order-form");
    form.reset();
    form.classList.remove("was-validated");

    orderElement("order-modal-title").textContent =
        settings.mode === "edit" ? "Редактирование заявки" :
            "Оформление заявки";
    orderElement("order-submit").textContent =
        settings.mode === "edit" ? "Сохранить" : "Отправить";

    if (settings.type === "course") {
        setupCourseFields(order);
    } else {
        setupTutorFields(order);
    }

    orderElement("order-persons").value = order ? order.persons : 1;
    ["supplementary", "personalized", "excursions", "assessment",
        "interactive"].forEach(function (name) {
        orderElement("opt-" + name).checked = order ? order[name] : false;
    });

    updateTimeOptions(order ? order.time_start.slice(0, 5) : "");
    updatePrice();
    bootstrap.Modal.getOrCreateInstance(orderElement("order-modal")).show();
}

// Тело запроса POST/PUT. Логические поля передаются всегда:
// их отсутствие сервер считает значением false.
function buildOrderBody(result) {
    const body = {
        date_start: getSelectedDate(),
        time_start: orderElement("order-time").value,
        persons: getPersons(),
        price: result.total
    };
    if (orderState.type === "course") {
        body.course_id = orderState.course.id;
        body.duration = orderState.course.total_length *
            orderState.course.week_length;
    } else {
        body.tutor_id = orderState.tutor.id;
        body.duration = getTutorHours();
    }
    OPTION_NAMES.forEach(function (name) {
        body[name] = Boolean(result.options[name]);
    });
    return body;
}

async function handleOrderSubmit(event) {
    event.preventDefault();
    const form = event.target;
    form.classList.add("was-validated");
    if (!form.checkValidity()) {
        return;
    }

    const result = updatePrice();
    const body = buildOrderBody(result);
    const button = orderElement("order-submit");
    button.disabled = true;

    try {
        if (orderState.mode === "edit") {
            await updateOrder(orderState.orderId, body);
            showNotification("Заявка успешно изменена.", "success");
        } else {
            await createOrder(body);
            showNotification("Заявка успешно отправлена. Посмотреть её " +
                "можно в личном кабинете.", "success");
        }
        bootstrap.Modal.getInstance(orderElement("order-modal")).hide();
        form.reset();
        if (orderState.onSaved) {
            orderState.onSaved();
        }
    } catch (error) {
        showNotification("Не удалось сохранить заявку: " + error.message,
            "danger");
    } finally {
        button.disabled = false;
    }
}

function handleOrderFormChange(event) {
    const id = event.target.id;
    if (id === "order-date-select" || id === "order-date-input") {
        updateTimeOptions("");
    }
    updatePrice();
}

function initOrderModal() {
    const form = orderElement("order-form");
    form.addEventListener("submit", handleOrderSubmit);
    form.addEventListener("change", handleOrderFormChange);
    form.addEventListener("input", function () {
        updatePrice();
    });
}
