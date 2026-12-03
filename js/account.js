// Личный кабинет: список заявок, просмотр, изменение, удаление

const accountState = {
    orders: [],
    courses: [],
    tutors: [],
    page: 1,
    currentOrder: null
};

function accountElement(id) {
    return document.getElementById(id);
}

function findById(list, id) {
    return list.find(function (item) {
        return item.id === id;
    });
}

function getOrderCourse(order) {
    return order.course_id ? findById(accountState.courses, order.course_id) :
        null;
}

function getOrderTutor(order) {
    return order.tutor_id ? findById(accountState.tutors, order.tutor_id) :
        null;
}

function getOrderTitle(order) {
    const course = getOrderCourse(order);
    if (course) {
        return course.name;
    }
    const tutor = getOrderTutor(order);
    return tutor ? "Занятия с репетитором: " + tutor.name :
        "Курс не найден";
}

// Порядковый номер заявки в общем списке
function getOrderNumber(order) {
    return accountState.orders.indexOf(order) + 1;
}

function createCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
}

function createActionButton(action, icon, text, style) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-sm " + style;
    button.dataset.action = action;
    const iconElement = document.createElement("i");
    iconElement.className = "bi " + icon + " me-1";
    button.append(iconElement, document.createTextNode(text));
    return button;
}

function renderOrders() {
    const body = accountElement("orders-body");
    const orders = accountState.orders;
    accountState.page = Math.min(accountState.page,
        getPageCount(orders.length));
    body.innerHTML = "";

    getPageItems(orders, accountState.page).forEach(function (order) {
        const row = document.createElement("tr");
        row.dataset.id = order.id;
        const actions = document.createElement("td");
        actions.className = "d-flex flex-wrap gap-1";
        actions.append(
            createActionButton("details", "bi-eye", "Подробнее",
                "btn-outline-primary"),
            createActionButton("edit", "bi-pencil", "Изменить",
                "btn-outline-secondary"),
            createActionButton("delete", "bi-trash", "Удалить",
                "btn-outline-danger")
        );
        row.append(
            createCell(getOrderNumber(order)),
            createCell(getOrderTitle(order)),
            createCell(formatDate(order.date_start) + " " +
                order.time_start.slice(0, 5)),
            createCell(formatMoney(order.price)),
            actions
        );
        body.append(row);
    });

    accountElement("orders-loading").hidden = true;
    accountElement("orders-empty").hidden = orders.length > 0;
    renderPagination(accountElement("orders-pagination"), orders.length,
        accountState.page, function (page) {
            accountState.page = page;
            renderOrders();
        });
}

async function loadOrders() {
    const orders = await getOrders();
    accountState.orders = (orders || []).slice().sort(function (a, b) {
        return a.id - b.id;
    });
    renderOrders();
}

// Повторяет расчёт стоимости, чтобы показать скидки и надбавки
function getPriceLines(order) {
    const course = getOrderCourse(order);
    const tutor = getOrderTutor(order);
    const options = {};
    OPTION_NAMES.forEach(function (name) {
        options[name] = order[name];
    });
    const params = {
        dateStart: order.date_start,
        timeStart: order.time_start.slice(0, 5),
        persons: order.persons,
        options: options
    };
    if (course) {
        params.feePerHour = course.course_fee_per_hour;
        params.hours = course.total_length * course.week_length;
        params.hoursPerWeek = course.week_length;
        params.weeks = course.total_length;
    } else if (tutor) {
        params.feePerHour = tutor.price_per_hour;
        params.hours = order.duration;
        params.hoursPerWeek = order.duration;
        params.weeks = 1;
    } else {
        return [];
    }
    return calculatePrice(params).lines;
}

function addDetail(list, title, value) {
    const term = document.createElement("dt");
    term.className = "col-sm-5";
    term.textContent = title;
    const description = document.createElement("dd");
    description.className = "col-sm-7";
    description.textContent = value;
    list.append(term, description);
}

function openDetails(order) {
    const course = getOrderCourse(order);
    const tutor = getOrderTutor(order);
    const list = accountElement("details-list");
    list.innerHTML = "";

    accountElement("details-title").textContent = "Заявка №" +
        getOrderNumber(order);
    addDetail(list, "Название", getOrderTitle(order));
    if (course) {
        addDetail(list, "Описание", course.description);
        addDetail(list, "Преподаватель", course.teacher);
        addDetail(list, "Уровень", translateLevel(course.level));
        addDetail(list, "Продолжительность", course.total_length +
            " нед., " + order.duration + " ч");
    }
    if (tutor) {
        addDetail(list, "Языки", tutor.languages_offered
            .map(translateLanguage).join(", "));
        addDetail(list, "Продолжительность", order.duration + " ч");
    }
    addDetail(list, "Дата начала", formatDate(order.date_start));
    addDetail(list, "Время", order.time_start.slice(0, 5));
    addDetail(list, "Студентов", order.persons);

    const lines = accountElement("details-price-lines");
    lines.innerHTML = "";
    getPriceLines(order).forEach(function (text) {
        const item = document.createElement("li");
        item.textContent = text;
        lines.append(item);
    });
    accountElement("details-price").textContent = formatMoney(order.price);
    bootstrap.Modal.getOrCreateInstance(accountElement("details-modal"))
        .show();
}

function openEdit(order) {
    const course = getOrderCourse(order);
    const tutor = getOrderTutor(order);
    if (!course && !tutor) {
        showNotification("Курс или репетитор этой заявки не найден.",
            "warning");
        return;
    }
    openOrderModal({
        mode: "edit",
        type: course ? "course" : "tutor",
        course: course,
        tutor: tutor,
        order: order,
        onSaved: loadOrders
    });
}

async function handleDeleteConfirm() {
    const order = accountState.currentOrder;
    const button = accountElement("delete-confirm");
    button.disabled = true;
    try {
        await deleteOrder(order.id);
        bootstrap.Modal.getInstance(accountElement("delete-modal")).hide();
        showNotification("Заявка удалена.", "success");
        await loadOrders();
    } catch (error) {
        showNotification("Не удалось удалить заявку: " + error.message,
            "danger");
    } finally {
        button.disabled = false;
    }
}

function handleOrdersClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }
    const order = findById(accountState.orders,
        Number(button.closest("tr").dataset.id));
    accountState.currentOrder = order;

    if (button.dataset.action === "details") {
        openDetails(order);
    } else if (button.dataset.action === "edit") {
        openEdit(order);
    } else {
        bootstrap.Modal.getOrCreateInstance(accountElement("delete-modal"))
            .show();
    }
}

async function initAccount() {
    initOrderModal();
    accountElement("orders-body").addEventListener("click",
        handleOrdersClick);
    accountElement("delete-confirm").addEventListener("click",
        handleDeleteConfirm);
    try {
        const data = await Promise.all([getCourses(), getTutors()]);
        accountState.courses = data[0];
        accountState.tutors = data[1];
        await loadOrders();
    } catch (error) {
        accountElement("orders-loading").textContent =
            "Не удалось загрузить заявки.";
        showNotification("Не удалось загрузить заявки: " + error.message,
            "danger");
    }
}

initAccount();
