(() => {
  const root = document.querySelector(".booklet");
  if (!root) return;

  const folder = root.dataset.src.replace(/\/$/, "");
  const count = Number(root.dataset.pages);
  const title = root.dataset.title || document.title;
  const ext = root.dataset.ext || "jpg";
  const digits = Math.max(2, String(count).length);
  if (root.dataset.radius) root.style.setProperty("--radius", root.dataset.radius);

  const pageNumbers = Array.from({ length: count }, (_, i) => i + 1);
  if (root.hasAttribute("data-repeat-cover")) pageNumbers.push(1);
  if (pageNumbers.length % 2) pageNumbers.push(null);

  const fileFor = (n) => `${folder}/${String(n).padStart(digits, "0")}.${ext}`;
  const totalPages = pageNumbers.length;
  const sheetCount = totalPages / 2;

  const stage = document.createElement("div");
  stage.className = "booklet-stage";
  const book = document.createElement("div");
  book.className = "book";
  stage.append(book);

  const makePage = (side, n, position) => {
    const face = document.createElement("div");
    face.className = `page page-${side}`;
    if (n !== null) {
      const img = document.createElement("img");
      img.alt = `${title}, page ${position} of ${totalPages}`;
      img.dataset.src = fileFor(n);
      img.decoding = "async";
      face.append(img);
    }
    return face;
  };

  const sheets = [];
  for (let i = 0; i < sheetCount; i++) {
    const sheet = document.createElement("div");
    sheet.className = "paper";
    sheet.style.zIndex = sheetCount - i;
    sheet.append(
      makePage("front", pageNumbers[i * 2], i * 2 + 1),
      makePage("back", pageNumbers[i * 2 + 1], i * 2 + 2)
    );
    book.append(sheet);
    sheets.push(sheet);
  }

  const button = (cls, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.setAttribute("aria-label", label);
    return b;
  };
  const prevBtn = button("booklet-prev", "Previous page");
  const nextBtn = button("booklet-next", "Next page");
  let counter = document.querySelector("[data-booklet-counter]");
  if (!counter) {
    counter = document.createElement("p");
    counter.className = "booklet-counter";
    root.append(counter);
  }
  counter.setAttribute("aria-live", "polite");
  root.prepend(prevBtn, stage, nextBtn);

  let current = 0;

  const loadAround = (index) => {
    for (let i = Math.max(0, index - 1); i <= Math.min(sheetCount - 1, index + 2); i++) {
      sheets[i].querySelectorAll("img[data-src]").forEach((img) => {
        img.src = img.dataset.src;
        img.removeAttribute("data-src");
      });
    }
  };

  const render = () => {
    book.classList.toggle("is-open", current > 0 && current < sheetCount);
    book.classList.toggle("is-end", current === sheetCount);
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === sheetCount;
    document.documentElement.style.setProperty("--progress", current / sheetCount);
    if (current === 0) counter.textContent = `1 / ${totalPages}`;
    else if (current === sheetCount) counter.textContent = `${totalPages} / ${totalPages}`;
    else counter.textContent = `${current * 2}–${current * 2 + 1} / ${totalPages}`;
    loadAround(current);
  };

  const next = () => {
    if (current >= sheetCount) return;
    const sheet = sheets[current];
    sheet.classList.add("is-flipped");
    sheet.style.zIndex = current + 1;
    current++;
    render();
  };

  const prev = () => {
    if (current <= 0) return;
    current--;
    const sheet = sheets[current];
    sheet.classList.remove("is-flipped");
    sheet.style.zIndex = sheetCount - current;
    render();
  };

  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft") prev();
  });

  let startX = null;
  stage.addEventListener("pointerdown", (e) => {
    startX = e.clientX;
  });
  stage.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (dx < -40) next();
    if (dx > 40) prev();
  });

  const probe = new Image();
  const ready = () => root.classList.add("is-ready");
  probe.onload = () => {
    if (probe.naturalWidth) root.style.setProperty("--ratio", probe.naturalHeight / probe.naturalWidth);
    ready();
  };
  probe.onerror = ready;
  probe.src = fileFor(pageNumbers[0]);

  render();
})();
