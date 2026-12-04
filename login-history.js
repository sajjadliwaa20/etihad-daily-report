/* DAILY REPORT - LOGIN HISTORY (ADMIN VIEW) */
(() => {
  "use strict";

  const PAGE_SIZE = 4;
  const byId = (id) => document.getElementById(id);

  function initLoginHistory() {
    const panel = byId("loginHistoryPanel");
    const filters = byId("drLoginFilters");
    const refresh = byId("drLoginRefresh");
    const tbody = byId("drLoginRows");
    const message = byId("drLoginMessage");
    const more = byId("drLoginMore");
    const search = byId("drLoginSearch");
    const date = byId("drLoginDate");
    const device = byId("drLoginDevice");

    if (
      ![
        panel,
        filters,
        refresh,
        tbody,
        message,
        more,
        search,
        date,
        device,
      ].every(Boolean)
    ) {
      console.error("LOGIN HISTORY: Missing HTML element(s)");
      return;
    }

    let offset = 0;
    let busy = false;

    function addCell(tr, label, content, extraClass = "") {
      const td = document.createElement("td");
      td.dataset.label = label;

      if (extraClass) td.className = extraClass;

      if (content instanceof Node) {
        td.appendChild(content);
      } else {
        td.textContent = String(content ?? "—");
      }

      tr.appendChild(td);
    }

    function render(item) {
      const tr = document.createElement("tr");
      tr.dataset.recordId = String(item.id);

      const time = new Date(item.login_at);

      const dateText = Number.isNaN(time.getTime())
        ? "—"
        : time.toLocaleString("en-GB", {
            timeZone: "Asia/Baghdad",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          });

      const deviceText =
        [item.os_name, item.browser_name]
          .filter((x) => x && x !== "unknown")
          .join(" / ") ||
        item.device_type ||
        "غير معروف";

      const method = document.createElement("span");

      method.className =
        "dr-login-method" +
        (item.login_method === "passkey" ? " is-passkey" : "");

      method.textContent =
        item.login_method === "passkey" ? "🔑 Passkey" : "🔒 Password";

      addCell(tr, "وقت الدخول", dateText, "dr-login-time");
      addCell(tr, "اسم الموظف", item.full_name);
      addCell(tr, "Username", item.username, "dr-login-user");
      addCell(tr, "طريقة الدخول", method);
      addCell(tr, "الجهاز", deviceText);

      tbody.appendChild(tr);
    }

    async function loadHistory(reset = true, quiet = false) {
      if (!panel.open || busy) return;

      if (quiet && (document.hidden || offset > PAGE_SIZE)) {
        return;
      }

      busy = true;

      if (!quiet) {
        message.textContent = "جارٍ تحديث سجل الدخول...";
      }

      try {
        if (typeof supabaseClient === "undefined") {
          throw new Error("Supabase client is not ready");
        }

        const { data, error } = await supabaseClient.rpc(
          "admin_get_login_history",
          {
            p_search: search.value.trim() || null,
            p_date: date.value || null,
            p_device: device.value || null,
            p_limit: PAGE_SIZE + 1,
            p_offset: reset ? 0 : offset,
          },
        );

        if (error) throw error;

        const results = Array.isArray(data) ? data : [];
        const page = results.slice(0, PAGE_SIZE);

        if (reset) {
          const existingIds = Array.from(tbody.children)
            .map((r) => r.dataset.recordId)
            .join("|");

          const incomingIds = page.map((r) => String(r.id)).join("|");

          if (!quiet || existingIds !== incomingIds) {
            tbody.replaceChildren();
            page.forEach(render);
          }

          offset = page.length;
        } else {
          page.forEach(render);
          offset += page.length;
        }

        more.hidden = results.length <= PAGE_SIZE;

        if (!quiet || reset) {
          message.textContent = offset
            ? `عدد السجلات المعروضة: ${offset}`
            : "لا توجد نتائج مطابقة";
        }
      } catch (error) {
        console.error("LOGIN HISTORY LOAD ERROR:", error);

        if (!quiet) {
          message.textContent =
            "فشل جلب السجل: " + (error.message || "خطأ غير معروف");
        }
      } finally {
        busy = false;
      }
    }

    // Works with DIV or FORM
    filters.addEventListener("submit", (event) => {
      event.preventDefault();
      loadHistory(true, false);
    });

    refresh.addEventListener("click", (event) => {
      event.preventDefault();
      loadHistory(true, false);
    });

    panel.addEventListener("toggle", () => {
      if (panel.open) {
        loadHistory(true, false);
      }
    });

    date.addEventListener("change", () => {
      loadHistory(true, false);
    });

    device.addEventListener("change", () => {
      loadHistory(true, false);
    });

    more.addEventListener("click", () => {
      loadHistory(false, false);
    });

    byId("drLoginUpdateLink")?.addEventListener("click", (event) => {
      event.preventDefault();

      byId("systemUpdateCard")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    // Manual diagnostic function
    window.drLoginHistoryRefresh = () => loadHistory(true, false);

    // Automatic update every 10 seconds
    setInterval(() => {
      if (panel.open && !document.hidden) {
        loadHistory(true, true);
      }
    }, 10000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLoginHistory, {
      once: true,
    });
  } else {
    initLoginHistory();
  }
})();
