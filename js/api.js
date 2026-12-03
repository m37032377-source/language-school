// Запросы к API языковой школы (fetch + JSON)

function buildUrl(path) {
    return API_URL + path + "?api_key=" + encodeURIComponent(API_KEY);
}

// Выполняет запрос; при ошибке выбрасывает исключение с текстом от сервера
async function apiRequest(method, path, body) {
    const options = {method: method, headers: {}};
    if (body) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(buildUrl(path), options);
    } catch (networkError) {
        throw new Error("сервер недоступен, проверьте подключение");
    }

    const text = await response.text();
    let data = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch (parseError) {
        data = null;
    }

    if (!response.ok || (data && data.error)) {
        const message = data && data.error ? data.error :
            "ошибка сервера (" + response.status + ")";
        throw new Error(message);
    }
    return data;
}

function getCourses() {
    return apiRequest("GET", "/courses");
}

function getTutors() {
    return apiRequest("GET", "/tutors");
}

function getCourse(id) {
    return apiRequest("GET", "/courses/" + id);
}

function getTutor(id) {
    return apiRequest("GET", "/tutors/" + id);
}

function getOrders() {
    return apiRequest("GET", "/orders");
}

function createOrder(order) {
    return apiRequest("POST", "/orders", order);
}

function updateOrder(id, order) {
    return apiRequest("PUT", "/orders/" + id, order);
}

function deleteOrder(id) {
    return apiRequest("DELETE", "/orders/" + id);
}
