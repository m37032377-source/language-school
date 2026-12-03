// Блок «Курсы»: загрузка, поиск по названию и уровню, пагинация

const coursesState = {
    all: [],
    page: 1,
    selectedId: null
};

// Ключевые слова в названии курса -> язык курса
const COURSE_LANGUAGE_WORDS = [
    ["Russian", "Russian"],
    ["Spanish", "Spanish"],
    ["French", "French"],
    ["Japanese", "Japanese"],
    ["Italian", "Italian"],
    ["German", "German"],
    ["Mandarin", "Chinese"],
    ["Chinese", "Chinese"],
    ["English", "English"],
    ["IELTS", "English"],
    ["TOEFL", "English"]
];

function courseElement(id) {
    return document.getElementById(id);
}

function getCourseLanguage(course) {
    const found = COURSE_LANGUAGE_WORDS.find(function (pair) {
        return course.name.indexOf(pair[0]) !== -1;
    });
    return found ? found[1] : "";
}

function filterCourses() {
    const name = courseElement("course-search-name").value.trim()
        .toLowerCase();
    const level = courseElement("course-search-level").value;
    return coursesState.all.filter(function (course) {
        const matchesName = !name ||
            course.name.toLowerCase().indexOf(name) !== -1;
        const matchesLevel = !level || course.level === level;
        return matchesName && matchesLevel;
    });
}

function createTextCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
}

function createCourseRow(course) {
    const row = document.createElement("tr");
    row.dataset.id = course.id;
    if (course.id === coursesState.selectedId) {
        row.classList.add("table-primary");
    }

    // Длинное описание — во всплывающей подсказке
    const nameCell = document.createElement("td");
    const name = document.createElement("span");
    name.className = "course-name";
    name.textContent = course.name;
    name.setAttribute("data-bs-toggle", "tooltip");
    name.setAttribute("data-bs-title", course.description);
    name.tabIndex = 0;
    nameCell.append(name);

    const actions = document.createElement("td");
    actions.className = "text-nowrap";
    const tutorsButton = document.createElement("button");
    tutorsButton.type = "button";
    tutorsButton.className = "btn btn-sm btn-outline-primary me-1";
    tutorsButton.textContent = "Выбрать";
    tutorsButton.dataset.action = "select";
    const orderButton = document.createElement("button");
    orderButton.type = "button";
    orderButton.className = "btn btn-sm btn-primary";
    orderButton.textContent = "Подать заявку";
    orderButton.dataset.action = "order";
    actions.append(tutorsButton, orderButton);

    row.append(
        nameCell,
        createTextCell(translateLevel(course.level)),
        createTextCell(course.teacher),
        createTextCell(course.total_length + " нед. × " +
            course.week_length + " ч"),
        createTextCell(course.course_fee_per_hour + " ₽"),
        actions
    );
    return row;
}

function initTooltips(container) {
    container.querySelectorAll("[data-bs-toggle=\"tooltip\"]")
        .forEach(function (element) {
            bootstrap.Tooltip.getOrCreateInstance(element);
        });
}

function renderCourses() {
    const body = courseElement("courses-body");
    const courses = filterCourses();
    const pages = getPageCount(courses.length);
    coursesState.page = Math.min(coursesState.page, pages);

    body.querySelectorAll("[data-bs-toggle=\"tooltip\"]")
        .forEach(function (element) {
            const tooltip = bootstrap.Tooltip.getInstance(element);
            if (tooltip) {
                tooltip.dispose();
            }
        });
    body.innerHTML = "";
    getPageItems(courses, coursesState.page).forEach(function (course) {
        body.append(createCourseRow(course));
    });
    initTooltips(body);

    courseElement("courses-empty").hidden = courses.length > 0;
    renderPagination(courseElement("courses-pagination"), courses.length,
        coursesState.page, function (page) {
            coursesState.page = page;
            renderCourses();
        });
}

function findCourse(id) {
    return coursesState.all.find(function (course) {
        return course.id === id;
    });
}

function selectCourse(course) {
    coursesState.selectedId = course.id;
    renderCourses();
    showTutorsForCourse(getCourseLanguage(course), course.name);
    courseElement("selected-course-name").textContent = course.name;
    courseElement("course-order-button").disabled = false;
}

function openCourseOrder(course) {
    openOrderModal({mode: "create", type: "course", course: course});
}

function handleCoursesClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) {
        return;
    }
    const course = findCourse(Number(button.closest("tr").dataset.id));
    if (button.dataset.action === "select") {
        selectCourse(course);
    } else {
        selectCourse(course);
        openCourseOrder(course);
    }
}

function initCourses(courses) {
    coursesState.all = courses;
    renderCourses();

    const form = courseElement("course-search-form");
    form.addEventListener("input", function () {
        coursesState.page = 1;
        renderCourses();
    });
    form.addEventListener("submit", function (event) {
        event.preventDefault();
    });
    courseElement("courses-body").addEventListener("click",
        handleCoursesClick);
    courseElement("course-order-button").addEventListener("click",
        function () {
            const course = findCourse(coursesState.selectedId);
            if (course) {
                openCourseOrder(course);
            }
        });
}
