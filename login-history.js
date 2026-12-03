/* =========================================
   DAILY REPORT - LOGIN HISTORY
   ========================================= */

(() => {
  "use strict";

  const PAGE_SIZE = 4;

  let offset = 0;
  let loading = false;
  let hasLoaded = false;
  let requestNumber = 0;

  const byId = (id) => document.getElementById(id);

  const panel = byId("loginHistoryPanel");
  const form = byId("drLoginFilters");
  const rowsElement = byId("drLoginRows");
  const message = byId("drLoginMessage");
  const moreButton = byId("drLoginMore");

  if (!panel || !form || !rowsElement || !message || !moreButton) {
    return;
  }

  function formatTime(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Baghdad",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  }

  function addCell(row, label, value, className = "") {
    const td = document.createElement("td");

    td.dataset.label = label;

    if (className) {
      td.className = className;
    }

    if (value instanceof Node) {
      td.appendChild(value);
    } else {
      td.textContent = String(value ?? "—");
    }

    row.appendChild(td);
  }

  function renderRow(item) {
    const tr = document.createElement("tr");

    const deviceIcon =
      item.os_name === "Android"
        ? "🤖"
        : ["iOS", "macOS"].includes(item.os_name)
          ? "🍎"
          : item.os_name === "Windows"
            ? "🖥️"
            : "💻";

    const device =
      [item.os_name, item.browser_name]
        .filter((value) => value && value !== "unknown")
        .join(" / ") ||
      item.device_type ||
      "غير معروف";

    addCell(tr, "وقت الدخول", formatTime(item.login_at), "dr-login-time");

    addCell(tr, "اسم الموظف", item.full_name);
    addCell(tr, "Username", item.username, "dr-login-user");

    const method = document.createElement("span");

    method.className = "dr-login-method";

    if (item.login_method === "passkey") {
      method.classList.add("is-passkey");
      method.textContent = "🔑 Passkey";
    } else {
      method.textContent = "🔒 Password";
    }

    addCell(tr, "طريقة الدخول", method);

    addCell(tr, "الجهاز", deviceIcon + " " + device);

    rowsElement.appendChild(tr);
  }

  async function loadHistory(reset = true) {
    if (window.currentUserRole !== "admin") return;
    if (!panel.open) return;
    if (!reset && loading) return;

    const currentRequest = ++requestNumber;

    if (reset) {
      offset = 0;
      rowsElement.replaceChildren();
    }

    loading = true;
    moreButton.hidden = true;

    message.textContent = "جارٍ تحميل سجل الدخول...";

    try {
      const search = byId("drLoginSearch").value.trim();
      const date = byId("drLoginDate").value;
      const device = byId("drLoginDevice").value;

      const { data, error } = await supabaseClient.rpc(
        "admin_get_login_history",
        {
          p_search: search || null,
          p_date: date || null,
          p_device: device || null,
          p_limit: PAGE_SIZE + 1,
          p_offset: offset,
        },
      );

      if (currentRequest !== requestNumber) return;

      if (error) throw error;

      const results = data || [];
      const page = results.slice(0, PAGE_SIZE);

      page.forEach(renderRow);

      offset += page.length;
      hasLoaded = true;

      message.textContent = offset
        ? `عدد السجلات المعروضة: ${offset}`
        : "لا توجد نتائج مطابقة.";

      moreButton.hidden = results.length <= PAGE_SIZE;
    } catch (error) {
      if (currentRequest !== requestNumber) return;

      console.error("LOGIN HISTORY:", error);

      message.textContent = "تعذر تحميل السجل. تحقق من الصلاحيات والاتصال.";
    } finally {
      if (currentRequest === requestNumber) {
        loading = false;
      }
    }
  }

  panel.addEventListener("toggle", () => {
    if (panel.open && window.currentUserRole === "admin" && !hasLoaded) {
      loadHistory(true);
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    loadHistory(true);
  });

  byId("drLoginDate").addEventListener("change", () => {
    loadHistory(true);
  });

  byId("drLoginDevice").addEventListener("change", () => {
    loadHistory(true);
  });

  moreButton.addEventListener("click", () => {
    loadHistory(false);
  });

  byId("drLoginUpdateLink")?.addEventListener("click", (event) => {
    event.preventDefault();

    byId("systemUpdateCard")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
})();
