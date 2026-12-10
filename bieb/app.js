const CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTba4BJ12nLYFFH1k0_3txIurgzkLseP_oq6UjqCzNsuJZXFUvocM_Lxso5mUG2pU0enrYAdSGlATbG/pub?gid=816262098&single=true&output=csv";
const LIBRARY_EMAIL = "textsbybees@gmail.com";

let allBooks = [];

async function loadBooks() {
  const response = await fetch(CSV_URL);
  if (!response.ok) {
    throw new Error("De catalogus kon niet worden geladen (status " + response.status + ")");
  }
  const text = await response.text();
  return csvToBooks(text);
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (insideQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        insideQuotes = false;
      } else {
        field += char;
      }
    } else {
      if (char === '"') {
        insideQuotes = true;
      } else if (char === ",") {
        row.push(field);
        field = "";
      } else if (char === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else if (char !== "\r") {
        field += char;
      }
    }
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function csvToBooks(text) {
  const rows = parseCSV(text);
  const headers = rows[0].map(header => header.trim().toLowerCase());
  const books = [];

  for (const row of rows.slice(1)) {
    if (row.every(cell => cell.trim() === "")) {
      continue;
    }
    const book = {};
    headers.forEach((header, index) => {
      book[header] = (row[index] || "").trim();
    });
    books.push(book);
  }

  return books;
}

function isOnLoan(book) {
  return (book.status || "").toLowerCase() === "uitgeleend";
}

function makeRequestLink(book) {
  const subject = "Leenaanvraag: " + book.nummer + " " + book.titel;
  const body =
    "Hallo,\n\n" +
    "Ik wil graag " + book.nummer + " \"" + book.titel + "\" lenen.\n\n" +
    "Naam:\n\n" +
    "Alvast bedankt!";

  return "mailto:" + LIBRARY_EMAIL +
    "?subject=" + encodeURIComponent(subject) +
    "&body=" + encodeURIComponent(body);
}

function addCell(tr, text) {
  const td = document.createElement("td");
  td.textContent = text;
  tr.appendChild(td);
  return td;
}

function renderTable(books) {
  const tbody = document.querySelector("#catalogue tbody");
  tbody.replaceChildren();

  for (const book of books) {
    const tr = document.createElement("tr");

    addCell(tr, book.categorie);
    addCell(tr, book.nummer);
    addCell(tr, book.titel);
    addCell(tr, book.auteur);
    addCell(tr, book.isbn);
    addCell(tr, book.jaar);

    const statusCell = addCell(tr, "");
    const label = document.createElement("span");
    if (isOnLoan(book)) {
      label.textContent = book.terug ? "Uitgeleend tot " + book.terug : "Uitgeleend";
      label.className = "status status--on-loan";
    } else {
      label.textContent = "Aanwezig";
      label.className = "status status--available";
    }
    statusCell.appendChild(label);

    const actionCell = addCell(tr, "");
    if (!isOnLoan(book)) {
      const link = document.createElement("a");
      link.href = makeRequestLink(book);
      link.textContent = "Aanvragen";
      link.className = "request";
      actionCell.appendChild(link);
    }

    tbody.appendChild(tr);
  }
}

function showMessage(text) {
  const message = document.querySelector("#message");
  message.textContent = text;
  message.hidden = (text === "");
}

function fillCategoryDropdown(books) {
  const categories = new Set(books.map(book => book.categorie));
  const select = document.querySelector("#categorie");

  for (const categorie of categories) {
    if (categorie === "") continue;
    const option = document.createElement("option");
    option.value = categorie;
    option.textContent = categorie;
    select.appendChild(option);
  }
}

function applyFilters() {
  const query = document.querySelector("#search").value.trim().toLowerCase();
  const categorie = document.querySelector("#categorie").value;
  const availableOnly = document.querySelector("#available-only").checked;

  const visibleBooks = allBooks.filter(book => {
    const searchable = (book.nummer + " " + book.titel + " " + book.auteur + " " + book.isbn).toLowerCase();
    const matchesSearch = searchable.includes(query);
    const matchesCategory = (categorie === "" || book.categorie === categorie);
    const matchesAvailability = (!availableOnly || !isOnLoan(book));
    return matchesSearch && matchesCategory && matchesAvailability;
  });

  renderTable(visibleBooks);
  showMessage(visibleBooks.length === 0 ? "Geen resultaten gevonden." : "");
}

async function start() {
  const footerEmail = document.querySelector("#footer-email");
  footerEmail.href = "mailto:" + LIBRARY_EMAIL;
  footerEmail.textContent = LIBRARY_EMAIL;

  try {
    allBooks = await loadBooks();
  } catch (error) {
    showMessage("Sorry, de catalogus kon niet worden geladen. Probeer het later opnieuw.");
    console.error(error);
    return;
  }

  fillCategoryDropdown(allBooks);
  document.querySelector("#catalogue").hidden = false;
  applyFilters();

  document.querySelector("#search").addEventListener("input", applyFilters);
  document.querySelector("#categorie").addEventListener("change", applyFilters);
  document.querySelector("#available-only").addEventListener("change", applyFilters);
}

start();
