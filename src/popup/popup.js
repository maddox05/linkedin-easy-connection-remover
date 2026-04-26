const CONNECTIONS_URL =
  "https://www.linkedin.com/mynetwork/invite-connect/connections/";

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("open-connections");
  btn?.addEventListener("click", () => {
    chrome.tabs.create({ url: CONNECTIONS_URL });
    window.close();
  });
});
