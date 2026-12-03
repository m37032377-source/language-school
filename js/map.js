// Дополнительное задание: интерактивная карта учебных ресурсов
// (JavaScript API Яндекс Карт 2.1)

const MOSCOW_CENTER = [55.7558, 37.6173];
const MAP_LOAD_TIMEOUT = 15000;

const mapState = {
    map: null,
    placemarks: []
};

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function getEnabledTypes() {
    const types = [];
    document.querySelectorAll(".map-filter:checked").forEach(function (box) {
        types.push(box.value);
    });
    return types;
}

// Ресурс подходит, если его тип включён и текст поиска найден
// в названии, описании, адресе или тегах
function filterResources() {
    const query = document.getElementById("map-search").value.trim()
        .toLowerCase();
    const types = getEnabledTypes();
    return RESOURCES.filter(function (resource) {
        if (types.indexOf(resource.type) === -1) {
            return false;
        }
        if (!query) {
            return true;
        }
        const text = [resource.name, resource.description, resource.address]
            .concat(resource.tags).join(" ").toLowerCase();
        return text.indexOf(query) !== -1;
    });
}

function getBalloonBody(resource) {
    return "<p class=\"mb-1\"><b>Тип:</b> " +
        escapeHtml(RESOURCE_TYPES[resource.type].title) + "</p>" +
        "<p class=\"mb-1\"><b>Адрес:</b> " + escapeHtml(resource.address) +
        "</p>" +
        "<p class=\"mb-1\"><b>Часы работы:</b> " +
        escapeHtml(resource.hours) + "</p>" +
        "<p class=\"mb-1\"><b>Контакты:</b> " +
        escapeHtml(resource.contacts) + "</p>" +
        "<p class=\"mb-0\">" + escapeHtml(resource.description) + "</p>";
}

function openResource(index) {
    const placemark = mapState.placemarks[index];
    if (!mapState.map || !placemark) {
        return;
    }
    mapState.map.setCenter(RESOURCES[index].coords, 14, {duration: 300})
        .then(function () {
            placemark.balloon.open();
        });
}

function renderResourceList(resources) {
    const list = document.getElementById("map-results");
    list.innerHTML = "";
    resources.forEach(function (resource) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "list-group-item list-group-item-action";
        item.dataset.index = RESOURCES.indexOf(resource);

        const title = document.createElement("div");
        title.className = "fw-semibold";
        title.textContent = resource.name;
        const address = document.createElement("small");
        address.className = "text-body-secondary";
        address.textContent = resource.address;
        item.append(title, address);
        list.append(item);
    });
    document.getElementById("map-empty").hidden = resources.length > 0;
    document.getElementById("map-count").textContent = resources.length;
}

function updateMapResources() {
    const resources = filterResources();
    renderResourceList(resources);
    if (!mapState.map) {
        return;
    }
    mapState.map.geoObjects.removeAll();
    resources.forEach(function (resource) {
        const index = RESOURCES.indexOf(resource);
        mapState.map.geoObjects.add(mapState.placemarks[index]);
    });
}

function createMap() {
    mapState.map = new ymaps.Map("resources-map", {
        center: MOSCOW_CENTER,
        zoom: 11,
        controls: ["zoomControl", "fullscreenControl"]
    });
    mapState.placemarks = RESOURCES.map(function (resource) {
        return new ymaps.Placemark(resource.coords, {
            balloonContentHeader: escapeHtml(resource.name),
            balloonContentBody: getBalloonBody(resource),
            hintContent: escapeHtml(resource.name)
        }, {
            preset: RESOURCE_TYPES[resource.type].preset
        });
    });
    document.getElementById("map-status").hidden = true;
    updateMapResources();
}

function showMapError(text) {
    const status = document.getElementById("map-status");
    status.className = "alert alert-warning m-0";
    status.textContent = text;
    status.hidden = false;
}

// Подключает скрипт Яндекс Карт; ключ берётся из config.js
function loadYandexMaps() {
    const script = document.createElement("script");
    let url = "https://api-maps.yandex.ru/2.1/?lang=ru_RU";
    if (YANDEX_MAPS_API_KEY) {
        url += "&apikey=" + encodeURIComponent(YANDEX_MAPS_API_KEY);
    }
    script.src = url;

    const timer = setTimeout(function () {
        if (!mapState.map) {
            showMapError("Яндекс Карта не загрузилась. Список мест ниже " +
                "работает без карты.");
        }
    }, MAP_LOAD_TIMEOUT);

    script.addEventListener("load", function () {
        ymaps.ready(function () {
            clearTimeout(timer);
            createMap();
        });
    });
    script.addEventListener("error", function () {
        clearTimeout(timer);
        showMapError("Не удалось подключить API Яндекс Карт. Список мест " +
            "ниже работает без карты.");
    });
    document.body.append(script);
}

function fillSearchTerms() {
    const list = document.getElementById("map-search-terms");
    RESOURCE_SEARCH_TERMS.forEach(function (term) {
        const option = document.createElement("option");
        option.value = term;
        list.append(option);
    });
}

function initResourcesMap() {
    fillSearchTerms();
    renderResourceList(filterResources());

    document.getElementById("map-controls")
        .addEventListener("input", updateMapResources);
    document.getElementById("map-controls")
        .addEventListener("submit", function (event) {
            event.preventDefault();
        });
    document.getElementById("map-results")
        .addEventListener("click", function (event) {
            const item = event.target.closest("[data-index]");
            if (item) {
                openResource(Number(item.dataset.index));
            }
        });

    loadYandexMaps();
}
