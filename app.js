const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const allButton = document.getElementById("allButton");
const resultsDiv = document.getElementById("results");
const resultCount = document.getElementById("resultCount");

/** @type {{id?: string, title: string, author: string, text: string}[]} */
let poems = [];

function normalizeTR(value) {
  return String(value ?? "").toLocaleLowerCase("tr-TR");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function highlightHtml(text, query) {
  const safeText = escapeHtml(text);
  const q = String(query ?? "").trim();
  if (!q) return safeText;

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "giu");
  return safeText.replace(regex, "<mark>$1</mark>");
}

function renderEmpty(message) {
  resultsDiv.innerHTML = `<div class="empty">${escapeHtml(message)}</div>`;
}

function renderMatches(matches, query) {
  resultsDiv.innerHTML = "";

  for (const p of matches) {
    const poemEl = document.createElement("div");
    poemEl.className = "poem";

    poemEl.innerHTML = `
      <div class="poem-title">${highlightHtml(p.title, query)}</div>
      <div class="poem-author">${highlightHtml(p.author, query)}</div>
      <div class="poem-text">${highlightHtml(p.text, query)}</div>
    `;

    resultsDiv.appendChild(poemEl);
  }
}

function renderIndex(matches) {
  resultsDiv.innerHTML = "";

  const listEl = document.createElement("div");
  listEl.className = "index-list";

  matches.forEach((p, i) => {
    const item = document.createElement("div");
    item.className = "index-item";
    const number = i + 1;
    const title = escapeHtml(p.title || "Başlıksız Şiir");
    const author = escapeHtml(p.author || "Bilinmeyen");
    item.innerHTML = `
      <span class="index-number">${number}.</span>
      <span class="index-title">${title}</span>
      <span class="index-author">${author}</span>
    `;
    item.addEventListener("click", () => {
      resultCount.textContent = `1 şiir gösteriliyor: ${p.title} — ${p.author}`;
      renderMatches([p], "");
    });
    listEl.appendChild(item);
  });

  resultsDiv.appendChild(listEl);
}

function searchPoems() {
  const query = searchInput.value.trim();
  resultCount.textContent = "";

  if (!query) {
    renderEmpty("Lütfen bir kelime yazın veya 'Tüm Şiirler (Dizin)' düğmesine tıklayın.");
    return;
  }

  const q = normalizeTR(query);
  const matches = poems.filter((p) => {
    return (
      normalizeTR(p.title).includes(q) ||
      normalizeTR(p.author).includes(q) ||
      normalizeTR(p.text).includes(q)
    );
  });

  if (matches.length === 0) {
    resultCount.textContent = "Hiç şiir bulunamadı.";
    renderEmpty("Bu kelimeyi içeren bir şiir yok.");
    return;
  }

  resultCount.textContent = `${matches.length} şiir bulundu.`;
  renderMatches(matches, query);
}

async function loadPoems() {
  resultCount.textContent = "";
  renderEmpty("Şiirler yükleniyor...");

  const res = await fetch("./poems.json", { cache: "no-store" });
  if (!res.ok) throw new Error(`poems.json okunamadı (HTTP ${res.status})`);

  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("poems.json bir dizi (array) olmalı.");

  poems = data
    .filter(Boolean)
    .map((p) => ({
      id: p.id,
      title: String(p.title ?? ""),
      author: String(p.author ?? ""),
      text: String(p.text ?? "")
    }))
    .filter((p) => p.title || p.author || p.text);

  // Başlangıçta hiçbir şiir gösterme; kullanıcı arama yapınca veya "Tüm Şiirler" düğmesine basınca göster
  resultCount.textContent = "";
  renderEmpty("Arama yaparak veya 'Tüm Şiirler (Dizin)' düğmesine tıklayarak şiirleri keşfet.");
}

searchButton.addEventListener("click", searchPoems);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchPoems();
});

function showAllIndex() {
  resultCount.textContent = "";
  if (!poems.length) {
    renderEmpty("Henüz eklenmiş bir şiir yok.");
    return;
  }

  const sorted = [...poems].sort((a, b) =>
    normalizeTR(a.title).localeCompare(normalizeTR(b.title), "tr-TR")
  );

  resultCount.textContent = `Toplam ${sorted.length} şiir listelendi.`;
  renderIndex(sorted);
}

if (allButton) {
  allButton.addEventListener("click", showAllIndex);
}

loadPoems().catch((err) => {
  resultCount.textContent = "Yükleme hatası.";
  renderEmpty(
    "Şiirler yüklenemedi. GitHub Pages'te yayımladığında dosya adlarının doğru olduğundan emin ol (poems.json)."
  );
  // Hata ayrıntısı tarayıcı konsolunda görülsün
  console.error(err);
});

