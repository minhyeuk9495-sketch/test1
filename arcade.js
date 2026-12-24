const CATEGORY_LABELS = {
    all: "모든 게임",
    arcade: "아케이드",
    puzzle: "퍼즐",
    card: "카드",
};

function initArcadePortal() {
    const searchInput = document.querySelector("#search-input");
    const categoryBtns = document.querySelectorAll(".category-btn");
    const tiles = document.querySelectorAll(".tile");
    const sectionTitle = document.querySelector("#section-title");
    const emptyMessage = document.querySelector("#empty-message");

    let currentCategory = "all";
    let currentQuery = "";

    function applyFilter() {
        const keyword = currentQuery.trim().toLowerCase();
        let visibleCount = 0;

        tiles.forEach((tile) => {
            const category = tile.dataset.category || "";
            const titleText = (tile.dataset.title || "").toLowerCase();
            const matchesCategory = currentCategory === "all" || category === currentCategory;
            const matchesQuery = !keyword || titleText.includes(keyword);
            const isVisible = matchesCategory && matchesQuery;

            tile.hidden = !isVisible;
            if (isVisible) {
                visibleCount += 1;
            }
        });

        sectionTitle.textContent = CATEGORY_LABELS[currentCategory] || "모든 게임";
        emptyMessage.hidden = visibleCount > 0;
    }

    categoryBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            currentCategory = btn.dataset.category || "all";
            categoryBtns.forEach((item) => {
                item.classList.toggle("active", item === btn);
            });
            applyFilter();
        });
    });

    searchInput.addEventListener("input", () => {
        currentQuery = searchInput.value;
        applyFilter();
    });

    applyFilter();
}

if (typeof document !== "undefined") {
    initArcadePortal();
}
