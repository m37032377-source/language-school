// Пагинация на стороне клиента (стандартный компонент Bootstrap)

function getPageCount(itemsCount) {
    return Math.max(1, Math.ceil(itemsCount / PAGE_SIZE));
}

function getPageItems(items, page) {
    const start = (page - 1) * PAGE_SIZE;
    return items.slice(start, start + PAGE_SIZE);
}

function createPageItem(text, page, isDisabled, isActive, label) {
    const item = document.createElement("li");
    item.className = "page-item" + (isDisabled ? " disabled" : "") +
        (isActive ? " active" : "");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "page-link";
    button.textContent = text;
    button.dataset.page = page;
    if (label) {
        button.setAttribute("aria-label", label);
    }
    if (isActive) {
        button.setAttribute("aria-current", "page");
    }
    item.append(button);
    return item;
}

// Рисует кнопки страниц; onChange(номер) вызывается при выборе страницы
function renderPagination(list, itemsCount, currentPage, onChange) {
    const pages = getPageCount(itemsCount);
    list.innerHTML = "";
    list.hidden = itemsCount <= PAGE_SIZE;

    list.append(createPageItem("«", currentPage - 1, currentPage === 1,
        false, "Предыдущая страница"));
    for (let page = 1; page <= pages; page += 1) {
        list.append(createPageItem(String(page), page, false,
            page === currentPage));
    }
    list.append(createPageItem("»", currentPage + 1, currentPage === pages,
        false, "Следующая страница"));

    list.onclick = function (event) {
        const button = event.target.closest("button[data-page]");
        if (!button || button.parentElement.classList.contains("disabled")) {
            return;
        }
        onChange(Number(button.dataset.page));
    };
}
