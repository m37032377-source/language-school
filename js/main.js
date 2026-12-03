// Главная страница: загрузка курсов и репетиторов, запуск всех блоков

async function loadMainPageData() {
    try {
        const data = await Promise.all([getCourses(), getTutors()]);
        initCourses(data[0]);
        initTutors(data[1]);
    } catch (error) {
        showNotification("Не удалось загрузить данные: " + error.message,
            "danger");
        document.getElementById("courses-empty").hidden = false;
        document.getElementById("courses-empty").textContent =
            "Курсы не загрузились. Обновите страницу позже.";
    }
}

initOrderModal();
loadMainPageData();
initResourcesMap();
