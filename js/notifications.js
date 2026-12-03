// Уведомления в области уведомлений (Bootstrap Alerts).
// Исчезают автоматически через 5 секунд.

const NOTIFICATION_TIMEOUT = 5000;

// type: success | danger | warning | info (цвета Bootstrap)
function showNotification(message, type) {
    const area = document.getElementById("notifications");
    const alert = document.createElement("div");
    alert.className = "alert alert-" + (type || "info") +
        " alert-dismissible fade show shadow-sm";
    alert.setAttribute("role", "alert");

    const text = document.createElement("span");
    text.textContent = message;

    const close = document.createElement("button");
    close.type = "button";
    close.className = "btn-close";
    close.setAttribute("data-bs-dismiss", "alert");
    close.setAttribute("aria-label", "Закрыть");

    alert.append(text, close);
    area.append(alert);

    setTimeout(function () {
        const instance = bootstrap.Alert.getOrCreateInstance(alert);
        instance.close();
    }, NOTIFICATION_TIMEOUT);
}
