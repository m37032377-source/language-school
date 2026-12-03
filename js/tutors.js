// Блок «Репетиторы»: поиск, фильтрация и выбор репетитора

const tutorsState = {
    all: [],
    selectedId: null,
    // Язык выбранного курса (репетиторы показываются под этот курс)
    courseLanguage: "",
    courseName: ""
};

function tutorElement(id) {
    return document.getElementById(id);
}

function getTutorFilters() {
    return {
        language: tutorElement("tutor-language").value,
        level: tutorElement("tutor-level").value,
        experience: parseInt(tutorElement("tutor-experience").value, 10) || 0
    };
}

// Пустые значения полей не влияют на фильтрацию
function filterTutors() {
    const filters = getTutorFilters();
    return tutorsState.all.filter(function (tutor) {
        const offered = tutor.languages_offered;
        if (filters.language && offered.indexOf(filters.language) === -1) {
            return false;
        }
        if (tutorsState.courseLanguage &&
            offered.indexOf(tutorsState.courseLanguage) === -1) {
            return false;
        }
        if (filters.level && tutor.language_level !== filters.level) {
            return false;
        }
        return tutor.work_experience >= filters.experience;
    });
}

function createTutorRow(tutor) {
    const row = document.createElement("tr");
    row.dataset.id = tutor.id;
    if (tutor.id === tutorsState.selectedId) {
        row.classList.add("table-success");
    }

    const photoCell = document.createElement("td");
    const photo = document.createElement("img");
    photo.src = "img/tutor.svg";
    photo.alt = "Фото репетитора";
    photo.className = "tutor-photo";
    photoCell.append(photo);

    const cells = [
        tutor.name,
        translateLevel(tutor.language_level),
        tutor.languages_spoken.map(translateLanguage).join(", "),
        tutor.work_experience,
        tutor.price_per_hour + " ₽"
    ].map(function (text) {
        const cell = document.createElement("td");
        cell.textContent = text;
        return cell;
    });

    const actionCell = document.createElement("td");
    const button = document.createElement("button");
    button.type = "button";
    const isSelected = tutor.id === tutorsState.selectedId;
    button.className = "btn btn-sm " +
        (isSelected ? "btn-success" : "btn-outline-success");
    button.textContent = isSelected ? "Выбран" : "Выбрать";
    button.dataset.tutorId = tutor.id;
    actionCell.append(button);

    row.append(photoCell);
    cells.forEach(function (cell) {
        row.append(cell);
    });
    row.append(actionCell);
    return row;
}

function renderTutors() {
    const body = tutorElement("tutors-body");
    const tutors = filterTutors();
    body.innerHTML = "";
    tutors.forEach(function (tutor) {
        body.append(createTutorRow(tutor));
    });
    tutorElement("tutors-empty").hidden = tutors.length > 0;

    const info = tutorElement("tutors-course-info");
    // У блока класс d-flex, поэтому скрываем его классом d-none
    info.classList.toggle("d-none", !tutorsState.courseName);
    tutorElement("tutors-course-name").textContent = tutorsState.courseName;

    const selected = tutors.some(function (tutor) {
        return tutor.id === tutorsState.selectedId;
    });
    tutorElement("tutor-order-button").disabled = !selected;
}

function getSelectedTutor() {
    return tutorsState.all.find(function (tutor) {
        return tutor.id === tutorsState.selectedId;
    });
}

// Показывает репетиторов, которые преподают язык выбранного курса
function showTutorsForCourse(language, courseName) {
    tutorsState.courseLanguage = language;
    tutorsState.courseName = courseName;
    renderTutors();
}

function fillTutorLanguages() {
    const select = tutorElement("tutor-language");
    const languages = [];
    tutorsState.all.forEach(function (tutor) {
        tutor.languages_offered.forEach(function (language) {
            if (languages.indexOf(language) === -1) {
                languages.push(language);
            }
        });
    });
    languages.sort().forEach(function (language) {
        const option = document.createElement("option");
        option.value = language;
        option.textContent = translateLanguage(language);
        select.append(option);
    });
}

function handleTutorTableClick(event) {
    const button = event.target.closest("button[data-tutor-id]");
    if (!button) {
        return;
    }
    const id = Number(button.dataset.tutorId);
    tutorsState.selectedId = tutorsState.selectedId === id ? null : id;
    renderTutors();
}

function handleTutorOrderClick() {
    const tutor = getSelectedTutor();
    if (!tutor) {
        showNotification("Сначала выберите репетитора.", "warning");
        return;
    }
    openOrderModal({mode: "create", type: "tutor", tutor: tutor});
}

function initTutors(tutors) {
    tutorsState.all = tutors;
    fillTutorLanguages();
    renderTutors();

    tutorElement("tutor-search-form").addEventListener("input", renderTutors);
    tutorElement("tutor-search-form").addEventListener("submit",
        function (event) {
            event.preventDefault();
        });
    tutorElement("tutors-body").addEventListener("click",
        handleTutorTableClick);
    tutorElement("tutor-order-button").addEventListener("click",
        handleTutorOrderClick);
    tutorElement("tutors-show-all").addEventListener("click", function () {
        showTutorsForCourse("", "");
    });
}
