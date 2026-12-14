(() => {
  const booklet = document.querySelector(".booklet");
  if (!booklet) return;

  const folder = booklet.dataset.src.replace(/\/$/, "");
  const scanCount = Number(booklet.dataset.pages);
  const title = booklet.dataset.title || document.title;
  if (booklet.dataset.radius) booklet.style.setProperty("--radius", booklet.dataset.radius);

  const pages = Array.from({ length: scanCount }, (_, i) => i + 1);
  if (booklet.hasAttribute("data-repeat-cover")) pages.push(1);
  if (pages.length % 2) pages.push(null);

  const digits = Math.max(2, String(scanCount).length);
  const fileFor = (n) => `${folder}/${String(n).padStart(digits, "0")}.jpg`;
  const sheetCount = pages.length / 2;

  const makeButton = (className, label) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.setAttribute("aria-label", label);
    return button;
  };
  const prevButton = makeButton("booklet-prev", "Previous page");
  const nextButton = makeButton("booklet-next", "Next page");

  const stage = document.createElement("div");
  stage.className = "booklet-stage";
  booklet.append(prevButton, stage, nextButton);

  /* On phones (screens up to 600px wide) the booklet shows one page at a time,
     so the handwriting is big enough to read. */
  const onePage = window.matchMedia("(max-width: 600px)").matches;

  let next, prev;

  if (onePage) {
    booklet.classList.add("is-single");
    const singlePages = pages.filter((n) => n !== null);
    const img = document.createElement("img");
    img.className = "single-page";
    stage.append(img);
    let current = 0;

    const show = () => {
      img.src = fileFor(singlePages[current]);
      img.alt = `${title}, page ${current + 1} of ${singlePages.length}`;
      prevButton.disabled = current === 0;
      nextButton.disabled = current === singlePages.length - 1;
      document.documentElement.style.setProperty("--progress", current / (singlePages.length - 1));
      // load the next page in the background so it appears instantly
      if (current + 1 < singlePages.length) new Image().src = fileFor(singlePages[current + 1]);
    };
    next = () => {
      if (current < singlePages.length - 1) current++;
      show();
    };
    prev = () => {
      if (current > 0) current--;
      show();
    };
    show();
  } else {
    const book = document.createElement("div");
    book.className = "book";
    stage.append(book);

    const makeSide = (side, n, position) => {
      const face = document.createElement("div");
      face.className = `sheet-${side}`;
      if (n !== null) {
        const img = document.createElement("img");
        img.alt = `${title}, page ${position} of ${pages.length}`;
        img.dataset.src = fileFor(n);
        face.append(img);
      }
      return face;
    };

    const sheets = [];
    for (let i = 0; i < sheetCount; i++) {
      const sheet = document.createElement("div");
      sheet.className = "sheet";
      sheet.style.zIndex = sheetCount - i;
      sheet.append(makeSide("front", pages[i * 2], i * 2 + 1), makeSide("back", pages[i * 2 + 1], i * 2 + 2));
      book.append(sheet);
      sheets.push(sheet);
    }

    let current = 0;

    const loadNearby = () => {
      for (let i = Math.max(0, current - 1); i <= Math.min(sheetCount - 1, current + 2); i++) {
        sheets[i].querySelectorAll("img[data-src]").forEach((img) => {
          img.src = img.dataset.src;
          img.removeAttribute("data-src");
        });
      }
    };

    const update = () => {
      book.classList.toggle("is-open", current > 0 && current < sheetCount);
      book.classList.toggle("is-end", current === sheetCount);
      prevButton.disabled = current === 0;
      nextButton.disabled = current === sheetCount;
      document.documentElement.style.setProperty("--progress", current / sheetCount);
      loadNearby();
    };

    next = () => {
      if (current >= sheetCount) return;
      sheets[current].classList.add("is-flipped");
      sheets[current].style.zIndex = current + 1;
      current++;
      update();
    };

    prev = () => {
      if (current <= 0) return;
      current--;
      sheets[current].classList.remove("is-flipped");
      sheets[current].style.zIndex = sheetCount - current;
      update();
    };

    update();
  }

  prevButton.addEventListener("click", prev);
  nextButton.addEventListener("click", next);

  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") next();
    if (event.key === "ArrowLeft") prev();
  });

  let swipeStart = null;
  stage.addEventListener("pointerdown", (event) => {
    swipeStart = event.clientX;
  });
  stage.addEventListener("pointerup", (event) => {
    if (swipeStart === null) return;
    const distance = event.clientX - swipeStart;
    swipeStart = null;
    if (distance < -40) next();
    if (distance > 40) prev();
  });

  const firstScan = new Image();
  firstScan.onload = () => {
    booklet.style.setProperty("--ratio", firstScan.naturalHeight / firstScan.naturalWidth);
    booklet.classList.add("is-ready");
  };
  firstScan.onerror = () => booklet.classList.add("is-ready");
  firstScan.src = fileFor(pages[0]);
})();
