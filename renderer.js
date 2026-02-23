const views = document.getElementById("views");
const urlInput = document.getElementById("url");
const tabsContainer = document.getElementById("tabs");
const { ipcRenderer } = require("electron");

function attachWebviewEvents(webview) {

  function updateTabTitle(url) {
    const index = tabs.indexOf(webview);
    if (index === -1) return;

    const tabButtons = Array.from(tabsContainer.children).slice(0, tabs.length);
    const tabBtn = tabButtons[index];
    if (!tabBtn) return;

    let title = "New Tab";

    try {
      if (!url || url.includes("home.html")) {
        title = "New Tab";
      } else {
        const urlObj = new URL(url);

        // If Google search → show search query
        if (urlObj.hostname.includes("google") && urlObj.searchParams.get("q")) {
          title = urlObj.searchParams.get("q");
        } else {
          // Otherwise show domain name only
          title = urlObj.hostname.replace("www.", "");
        }
      }
    } catch (e) {
      title = "New Tab";
    }

    tabBtn.querySelector("span").textContent = title;
  }

  webview.addEventListener("did-navigate", (e) => {
    if (tabs[activeTab] === webview) {
      urlInput.value = e.url.includes("home.html") ? "" : e.url;
    }
    updateTabTitle(e.url);
    saveHistory(e.url);
  });

  webview.addEventListener("did-navigate-in-page", (e) => {
    if (tabs[activeTab] === webview) {
      urlInput.value = e.url.includes("home.html") ? "" : e.url;
    }
    updateTabTitle(e.url);
    saveHistory(e.url);
  });
}

const HOME_PAGE = "home.html";

let tabs = [];
let activeTab = 0;

/* ---------------- INITIAL TAB SETUP ---------------- */

// Get the first webview already present in HTML
const firstWebView = views.querySelector("webview");
tabs.push(firstWebView);
attachWebviewEvents(firstWebView);


// Attach click handler to initial Tab 1 button
const firstTabBtn = tabsContainer.querySelector(".tab");
firstTabBtn.addEventListener("click", () => switchTab(0));

// Activate first tab
switchTab(0);

/* ---------------- TAB FUNCTIONS ---------------- */

 function addTab() {
  const index = tabs.length;

  const webview = document.createElement("webview");
  webview.src = HOME_PAGE;
  webview.style.display = "none";
  webview.setAttribute("allowpopups", "");
  attachWebviewEvents(webview);

  views.appendChild(webview);
  tabs.push(webview);

  const tabBtn = document.createElement("div");
  tabBtn.className = "tab";
  tabBtn.innerHTML = `
  <span>New Tab</span>
  <span class="close">×</span>
`;


  tabBtn.addEventListener("click", () => {
  const currentIndex = Array.from(tabsContainer.children)
    .slice(0, tabs.length)
    .indexOf(tabBtn);

  switchTab(currentIndex);
});


  const newTabBtn = document.getElementById("newTabBtn");
  tabsContainer.insertBefore(tabBtn, newTabBtn);

  const closeBtn = tabBtn.querySelector(".close");
 closeBtn.addEventListener("click", (e) => {
  e.stopPropagation();

  const currentIndex = Array.from(tabsContainer.children)
    .slice(0, tabs.length)
    .indexOf(tabBtn);

  if (tabs.length === 1) return;

  tabs[currentIndex].remove();
  tabs.splice(currentIndex, 1);
  tabBtn.remove();

  activeTab = Math.max(0, currentIndex - 1);
  switchTab(activeTab);
});


  switchTab(index);
}

function openHistoryInNewTab(url) {
  const index = tabs.length;

  const webview = document.createElement("webview");
  webview.style.display = "none";
  webview.setAttribute("allowpopups", "");

  attachWebviewEvents(webview);

  webview.src = url;

  views.appendChild(webview);
  tabs.push(webview);

  const tabBtn = document.createElement("div");
  tabBtn.className = "tab";
  tabBtn.innerHTML = `
    <span>New Tab</span>
    <span class="close">×</span>
  `;

  tabBtn.addEventListener("click", () => switchTab(index));

  const newTabBtn = document.getElementById("newTabBtn");
  tabsContainer.insertBefore(tabBtn, newTabBtn);

  switchTab(index);
}

function switchTab(index) {
  // Show correct webview
  tabs.forEach((tab, i) => {
    tab.style.display = i === index ? "flex" : "none";
  });

  // Activate correct tab button
  const tabButtons = Array.from(tabsContainer.children).slice(0, tabs.length);
  tabButtons.forEach((btn, i) => {
    btn.classList.toggle("active", i === index);
  });

  activeTab = index;

  const currentWebview = tabs[activeTab];

  if (!currentWebview) return;

  const currentURL = currentWebview.getURL ? currentWebview.getURL() : "";

  if (!currentURL || currentURL.includes("home.html")) {
  urlInput.value = "";
} else {
  urlInput.value = currentURL;
}

}

/* ---------------- NAVIGATION ---------------- */

function loadURL() {
  let input = urlInput.value.trim();
  if (!input) return;

  let url = input.includes(".")
    ? (input.startsWith("http") ? input : "https://" + input)
    : "https://www.google.com/search?q=" + encodeURIComponent(input);

  tabs[activeTab].loadURL(url);
}

function goBack() {
  const tab = tabs[activeTab];
  if (tab.canGoBack()) tab.goBack();
  else tab.loadURL(HOME_PAGE);
}

function goForward() {
  if (tabs[activeTab].canGoForward()) tabs[activeTab].goForward();
}

function reload() {
  tabs[activeTab].reload();
}

/* ---------------- EVENTS ---------------- */

// Enter key in address bar
urlInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    searchDropdown.style.display = "none";  // ✅ hide dropdown
    loadURL();
    urlInput.blur();                        // ✅ remove focus
  }
});


// + New tab button
document.getElementById("newTabBtn").addEventListener("click", addTab);
document.addEventListener("keydown", (e) => {
  // Ctrl + T → New Tab
  if (e.ctrlKey && e.key === "t") {
    e.preventDefault();
    addTab();
  }

  // Ctrl + L → Focus address bar
  if (e.ctrlKey && e.key === "l") {
    e.preventDefault();
    urlInput.focus();
    urlInput.select();
  }

  // Ctrl + R → Reload
  if (e.ctrlKey && e.key === "r") {
    e.preventDefault();
    reload();
  }

  // Ctrl + W → Close current tab (basic version)
  if (e.ctrlKey && e.key === "w") {
    e.preventDefault();
    if (tabs.length > 1) {
      tabs[activeTab].remove();
      tabs.splice(activeTab, 1);

      // Remove tab button
      const tabButtons = Array.from(tabsContainer.children).slice(0, tabs.length + 1);
      tabButtons[activeTab].remove();

      activeTab = Math.max(0, activeTab - 1);
      switchTab(activeTab);
    }
  }
});

window.addEventListener("message", (e) => {
  if (e.data?.type === "open-url") {
    openHistoryInNewTab(e.data.url);
  }
});
function openBookmarkInNewTab(url) {
  const index = tabs.length;

  const webview = document.createElement("webview");
  webview.style.display = "none";
  webview.setAttribute("allowpopups", "");
  attachWebviewEvents(webview);

  webview.src = url;

  views.appendChild(webview);
  tabs.push(webview);

  const tabBtn = document.createElement("div");
  tabBtn.className = "tab";
  tabBtn.innerHTML = `
    <span>New Tab</span>
    <span class="close">×</span>
  `;

  tabBtn.addEventListener("click", () => switchTab(index));

  const newTabBtn = document.getElementById("newTabBtn");
  tabsContainer.insertBefore(tabBtn, newTabBtn);

  const closeBtn = tabBtn.querySelector(".close");
  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (tabs.length === 1) return;

    tabs[index].remove();
    tabs.splice(index, 1);
    tabBtn.remove();

    activeTab = Math.max(0, activeTab - 1);
    switchTab(activeTab);
  });

  switchTab(index);
}
async function takeScreenshot() {
    const webview = document.querySelector("webview");

    try {
        const image = await webview.capturePage();
        const dataURL = image.toDataURL();

        const link = document.createElement("a");
        link.href = dataURL;
        link.download = "screenshot.png";
        link.click();
    } catch (err) {
        console.error("Screenshot failed:", err);
    }
}
function addIncognitoTab() {
  const index = tabs.length;

  const webview = document.createElement("webview");
  webview.src = "home.html";
  webview.style.display = "none";
  webview.setAttribute("allowpopups", "");
  webview.setAttribute("partition", "temp:incognito");

  webview.style.backgroundColor = "#111"; // dark hint

  views.appendChild(webview);
  tabs.push(webview);

  const tabBtn = document.createElement("div");
  tabBtn.className = "tab incognito";
  tabBtn.innerHTML = `
    <span>🕵️ Incognito</span>
    <span class="close">×</span>
  `;

  tabBtn.addEventListener("click", () => switchTab(index));

  const newTabBtn = document.getElementById("newTabBtn");
  tabsContainer.insertBefore(tabBtn, newTabBtn);

  const closeBtn = tabBtn.querySelector(".close");
  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    webview.remove();
    tabs.splice(index, 1);
    tabBtn.remove();
    switchTab(Math.max(0, index - 1));
  });

  switchTab(index);
}

 
async function summarizePage() {
  console.log("Summarize clicked");

  openAIPanel();  // make panel open FIRST

  try {
    const webview = tabs[activeTab];

    const pageText = await webview.executeJavaScript(
      "document.body.innerText"
    );

    const summary = await ipcRenderer.invoke(
      "summarize-page",
      pageText
    );

    displayAIMessage(summary);

  } catch (err) {
    console.error("AI Error:", err);
    displayAIMessage("⚠️ AI request failed. Check console.");
  }
}
function openAIPanel() {
  const panel = document.getElementById("aiPanel");
  panel.classList.add("active");
}

function closeAI() {
  const panel = document.getElementById("aiPanel");
  panel.classList.remove("active");
}
function displayAIMessage(message) {
  const container = document.getElementById("aiMessages");
  const messagesDiv = document.getElementById("aiMessages");
messagesDiv.scrollTop = messagesDiv.scrollHeight;


  const msgDiv = document.createElement("div");
  msgDiv.style.padding = "10px";
  msgDiv.style.borderBottom = "1px solid #333";
  msgDiv.style.fontSize = "13px";
  msgDiv.innerText = message;

  container.appendChild(msgDiv);
  container.scrollTop = container.scrollHeight;
}
async function sendAIMessage() {
  const input = document.getElementById("aiInput");
  const message = input.value.trim();
  if (!message) return;

  displayAIMessage("🧑 You: " + message);
  input.value = "";

  try {
    const response = await ipcRenderer.invoke(
      "summarize-page",
      message
    );

    displayAIMessage("🤖 AI: " + response);
  } catch (err) {
    console.error(err);
    displayAIMessage("⚠️ AI failed.");
  }
}


const searchDropdown = document.getElementById("searchDropdown");

/* ---------------- SHOW HISTORY WHEN CLICK ---------------- */


function showHistorySuggestions() {
  let history = JSON.parse(localStorage.getItem("browserHistory")) || [];

  searchDropdown.innerHTML = "";
  if (history.length === 0) return;

  history.slice(0, 8).forEach(item => {
    if (!item.url || item.url.includes("home.html")) return;

    let displayText = item.url;

    try {
      const urlObj = new URL(item.url);

      // If Google search → extract search query
      if (urlObj.hostname.includes("google") && urlObj.searchParams.get("q")) {
        displayText = urlObj.searchParams.get("q");
      } else {
        // Otherwise show domain only
        displayText = urlObj.hostname.replace("www.", "");
      }

    } catch (e) {}

 const div = document.createElement("div");
div.className = "search-item";

const textSpan = document.createElement("span");
textSpan.textContent = displayText;
textSpan.onclick = () => {
  urlInput.value = displayText;
  searchDropdown.style.display = "none";
  loadURL();
  urlInput.blur();
};

const removeBtn = document.createElement("div");
removeBtn.textContent = "✕";
removeBtn.className = "remove-btn";
 removeBtn.onmousedown = (e) => {
  e.preventDefault();   // ✅ prevents input blur
};

removeBtn.onclick = (e) => {
  e.stopPropagation();

  let history = JSON.parse(localStorage.getItem("browserHistory")) || [];
  history = history.filter(h => h.url !== item.url);
  localStorage.setItem("browserHistory", JSON.stringify(history));

  showHistorySuggestions(); // refresh dropdown
};


div.appendChild(textSpan);
div.appendChild(removeBtn);


    searchDropdown.appendChild(div);
  });

  searchDropdown.style.display = "block";
}

/* ---------------- LIVE GOOGLE SUGGESTIONS ---------------- */

urlInput.addEventListener("input", async () => {
  const query = urlInput.value.trim();
  if (!query) {
    showHistorySuggestions();
    return;
  }

  try {
    const response = await fetch(
      `https://suggestqueries.google.com/complete/search?client=firefox&q=${query}`
    );

    const data = await response.json();
    const suggestions = data[1];

    searchDropdown.innerHTML = "";

    suggestions.forEach(text => {
      const div = document.createElement("div");
      div.className = "search-item";
      div.textContent = text;
      div.onclick = () => {
  urlInput.value = text;
  searchDropdown.style.display = "none";
  loadURL();
  urlInput.blur();   // ✅ THIS LINE FIXES IT
};

      searchDropdown.appendChild(div);
    });

    searchDropdown.style.display = "block";

  } catch (err) {
    console.error("Suggestion error:", err);
  }
});

/* ---------------- HIDE DROPDOWN ---------------- */

urlInput.addEventListener("focus", () => {
  setTimeout(() => {
    if (urlInput.value.trim() === "") {
      showHistorySuggestions();
    }
  }, 50);
});

urlInput.addEventListener("blur", () => {
  // small delay so clicking suggestion still works
  setTimeout(() => {
    searchDropdown.style.display = "none";
  }, 150);
});

