(function () {
  "use strict";

  const root = document.getElementById("legalMainContent");

  if (!root) return;

  /* ========================================
       LEGAL TASK STATUS
    ======================================== */

  const statuses = {
    not_started: "لم يتم البدء بها",
    pending: "معلقة",
    in_progress: "قيد العمل",
    near_completion: "شارفت على الانتهاء",
    completed: "منجزة",
  };

  let archiveMode = false;
  let currentPage = 0;
  let requestId = 0;
  let writing = false;
  let sectionOpened = false;

  const pageSize = 30;

  /* ========================================
       USER ACCESS
    ======================================== */

  const priorities = {
    normal: "عادية",
    important: "مهمة",
    urgent: "عاجلة",
  };

  function hasAccess() {
    return (
      document.body.classList.contains("dr-legal-access") &&
      ["management", "coordinator", "lawyer"].includes(
        window.currentLegalAccessLevel,
      )
    );
  }

  function isCoordinator() {
    return hasAccess() && window.currentLegalAccessLevel === "coordinator";
  }

  function isLegalUser() {
    return (
      hasAccess() &&
      ["coordinator", "lawyer"].includes(window.currentLegalAccessLevel)
    );
  }

  function isSectionOpen() {
    return hasAccess() && document.body.classList.contains("dr-legal-open");
  }

  /* ========================================
       MAIN INTERFACE
    ======================================== */

  root.innerHTML = `
        <div class="legal-workspace">

            <div class="legal-toolbar">

                <button type="button" id="legalActiveTab">
                    المتابعات النشطة
                </button>

                <button type="button" id="legalArchiveTab">
                    الأرشيف
                </button>

                <button type="button" id="legalRefreshBtn">
                    تحديث
                </button>

                <button type="button" id="legalNewTaskBtn" hidden>
                    + متابعة جديدة
                </button>

            </div>
<div class="legal-overview-label">
    ملخص جميع المتابعات ضمن صلاحيتك
</div>

<div id="legalStats" class="legal-stats"></div>

<details id="legalWorkload" class="legal-workload" hidden>

    <summary>توزيع المهام على المحامين</summary>

    <div id="legalWorkloadList"
         class="legal-workload-list">
    </div>

</details>
            <form id="legalTaskForm" class="legal-form" hidden>

                <h3>إضافة متابعة قانونية</h3>

                <label for="legalTaskTitle">
                    عنوان الموضوع
                </label>

                <input
                    id="legalTaskTitle"
                    type="text"
                    maxlength="300"
                    required
                    placeholder="أدخل عنوان الموضوع"
                >

                <label for="legalTaskEntity">
                    الجهة المعنية
                </label>

                <input
                    id="legalTaskEntity"
                    type="text"
                    maxlength="300"
                    required
                    placeholder="اسم الجهة المعنية"
                >
<div class="legal-editor-grid">
    <label>مستوى الأهمية
        <select id="legalTaskPriority">
            <option value="normal">عادية</option>
            <option value="important">مهمة</option>
            <option value="urgent">عاجلة</option>
        </select>
    </label>

    <label>موعد الاستحقاق (اختياري)
        <input type="date" id="legalTaskDueDate">
    </label>
</div>

<label>المحامون المكلفون</label>

<div id="legalNewAssignees"
     class="legal-assignee-picker">
</div>
                <div class="legal-form-actions">

                    <button type="submit" id="legalSaveTaskBtn">
                        إضافة المتابعة
                    </button>

                    <button type="button" id="legalCancelTaskBtn">
                        إلغاء
                    </button>

                </div>

            </form>

            <div class="legal-searchbar">

                <select id="legalSearchField">
                    <option value="title">عنوان الموضوع</option>
                    <option value="related_entity">الجهة المعنية</option>
                   <option value="created_by_name">منشئ المتابعة</option>
                </select>

                <input
                    type="search"
                    id="legalSearchInput"
                    placeholder="البحث في المتابعات..."
                    maxlength="150"
                >

                <select id="legalStatusFilter">
                    <option value="">جميع الحالات النشطة</option>
                    <option value="not_started">لم يتم البدء بها</option>
                    <option value="pending">معلقة</option>
                    <option value="in_progress">قيد العمل</option>
                    <option value="near_completion">شارفت على الانتهاء</option>
                </select>
<select id="legalPriorityFilter" aria-label="مستوى الأهمية">
    <option value="">جميع الأولويات</option>
    <option value="normal">عادية</option>
    <option value="important">مهمة</option>
    <option value="urgent">عاجلة</option>
</select>

<select id="legalAssigneeFilter"
        aria-label="المحامي المكلف"
        hidden>

    <option value="">جميع المحامين</option>
    <option value="unassigned">غير موزعة</option>

</select>
            </div>


<div id="legalArchiveDates"
     class="legal-archive-dates"
     hidden>

    <div class="legal-date-field">

        <label for="legalDateFrom">
            تاريخ الإنجاز — من
        </label>

        <input
            type="date"
            id="legalDateFrom"
        >

    </div>

    <div class="legal-date-field">

        <label for="legalDateTo">
            تاريخ الإنجاز — إلى
        </label>

        <input
            type="date"
            id="legalDateTo"
        >

    </div>

    <button
        type="button"
        id="legalClearDates"
    >
        مسح التواريخ
    </button>

</div>


<div id="legalLiveStatus"
     class="legal-live-status"
     role="status">

    جاري الاتصال بالتحديث اللحظي...

</div>

            <div id="legalResultCount"
                 class="legal-result-count">
            </div>

            <div id="legalMessage"
                 class="legal-message"
                 role="status"
                 hidden>
            </div>

            <div id="legalTaskList"
                 class="legal-task-list">
            </div>

            <div class="legal-pagination">

                <button type="button" id="legalPreviousBtn">
                    السابق
                </button>

                <span id="legalPageNumber">1</span>

                <button type="button" id="legalNextBtn">
                    التالي
                </button>

            </div>

        </div>
    `;

  const el = (id) => document.getElementById(id);

  /* ========================================
       NOTIFICATIONS
    ======================================== */

  function notify(message, type = "success") {
    const box = el("legalMessage");

    box.textContent = message;
    box.dataset.type = type;
    box.hidden = false;
  }

  function clearMessage() {
    el("legalMessage").hidden = true;
  }

  /* ========================================
       DATE FORMAT
    ======================================== */

  function formatDate(value) {
    if (!value) return "—";

    return new Date(value).toLocaleString("ar-IQ", {
      timeZone: "Asia/Baghdad",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function renderLegalDashboard(summary, workload) {
    const stats = el("legalStats");

    const isSupervisor = ["management", "coordinator"].includes(
      window.currentLegalAccessLevel,
    );

    const items = [
      ["active", "متابعات نشطة", "blue"],
      ["urgent", "عاجلة ونشطة", "red"],
      ["overdue", "متأخرة", "amber"],
      ["completed", "منجزة", "green"],
    ];

    if (isSupervisor) {
      items.push(["unassigned", "غير موزعة ونشطة", "slate"]);
    }

    stats.replaceChildren();

    items.forEach(([key, label, color]) => {
      const card = createElement("div", "legal-stat-card");

      card.dataset.color = color;

      card.append(
        createElement("span", "legal-stat-label", label),
        createElement("strong", "legal-stat-number", String(summary[key] ?? 0)),
      );

      stats.appendChild(card);
    });

    const panel = el("legalWorkload");
    const list = el("legalWorkloadList");
    const filter = el("legalAssigneeFilter");

    panel.hidden = !isSupervisor;
    filter.hidden = !isSupervisor;

    list.replaceChildren();

    if (!isSupervisor) {
      filter.value = "";
      return;
    }

    const oldValue = filter.value;

    const oldLabel = filter.selectedOptions[0]?.textContent || "محامٍ سابق";

    filter.replaceChildren(
      new Option("جميع المحامين", ""),
      new Option("غير موزعة", "unassigned"),
    );

    for (const lawyer of workload || []) {
      const name =
        lawyer.assignee_name + (lawyer.is_active ? "" : " (غير نشط)");

      filter.add(new Option(name, lawyer.assignee_id));

      const row = createElement("div", "legal-workload-row");

      const nameBtn = createElement("button", "legal-workload-name", name);

      nameBtn.type = "button";

      nameBtn.addEventListener("click", () => {
        if (writing) return;

        filter.value = lawyer.assignee_id;
        currentPage = 0;

        loadTasks();
      });

      const totals = createElement("div", "legal-workload-values");

      const parts = [
        ["active", "نشطة"],
        ["not_started", "لم تبدأ"],
        ["pending", "معلقة"],
        ["in_progress", "قيد العمل"],
        ["near_completion", "قاربت الإنجاز"],
        ["completed", "منجزة"],
        ["overdue", "متأخرة"],
      ];

      parts.forEach(([key, label]) => {
        const cell = createElement(
          "span",
          "legal-workload-chip",
          `${label}: ${lawyer[key] ?? 0}`,
        );

        cell.dataset.metric = key;
        totals.appendChild(cell);
      });

      row.append(nameBtn, totals);
      list.appendChild(row);
    }

    if (!list.childElementCount) {
      list.textContent = "لا توجد حسابات محامين أو تكليفات.";
    }

    if (
      oldValue &&
      !Array.from(filter.options).some((o) => o.value === oldValue)
    ) {
      filter.add(new Option(oldLabel, oldValue));
    }

    filter.value = oldValue;
  }

  async function loadTasks() {
    if (!isSectionOpen()) return;

    const thisRequest = ++requestId;

    el("legalTaskList").textContent = "جاري تحميل المتابعات...";

    el("legalPreviousBtn").disabled = true;
    el("legalNextBtn").disabled = true;

    const dateFrom = archiveMode ? el("legalDateFrom").value : "";

    const dateTo = archiveMode ? el("legalDateTo").value : "";

    if (dateFrom && dateTo && dateFrom > dateTo) {
      el("legalTaskList").textContent = "الفترة الزمنية غير صحيحة.";

      el("legalResultCount").textContent = "";
      el("legalPageNumber").textContent = "—";

      notify("تاريخ البداية يجب أن يسبق تاريخ النهاية.", "error");

      return;
    }

    try {
      const from = currentPage * pageSize;

      const isSupervisor = ["management", "coordinator"].includes(
        window.currentLegalAccessLevel,
      );

      const { data, error } = await supabaseClient.rpc("dr_legal_task_page", {
        p_archive: archiveMode,

        p_status: archiveMode ? null : el("legalStatusFilter").value || null,

        p_priority: el("legalPriorityFilter").value || null,

        p_assignee: isSupervisor
          ? el("legalAssigneeFilter").value || null
          : null,

        p_search_field: el("legalSearchField").value,
        p_search: el("legalSearchInput").value.trim(),

        p_date_from: dateFrom || null,
        p_date_to: dateTo || null,

        p_offset: from,
        p_limit: pageSize,
      });

      if (thisRequest !== requestId || !isSectionOpen()) return;

      if (error) throw error;

      const total = Number(data.total || 0);

      if (currentPage > 0 && from >= total) {
        currentPage = Math.max(0, Math.ceil(total / pageSize) - 1);

        return loadTasks();
      }

      renderLegalDashboard(data.summary || {}, data.workload || []);

      renderTasks(data.tasks || []);

      el("legalResultCount").textContent = `عدد المتابعات: ${total}`;

      el("legalPageNumber").textContent = `${currentPage + 1} / ${Math.max(
        1,
        Math.ceil(total / pageSize),
      )}`;

      el("legalPreviousBtn").disabled = currentPage === 0;

      el("legalNextBtn").disabled = from + pageSize >= total;
    } catch (error) {
      if (thisRequest !== requestId || !isSectionOpen()) return;

      console.error("LEGAL LOAD ERROR:", error);

      el("legalTaskList").textContent = "تعذر تحميل المتابعات القانونية.";

      el("legalResultCount").textContent = "";

      el("legalStats").textContent = "تعذر تحميل الإحصائيات.";

      el("legalWorkloadList").replaceChildren();

      notify("فشل تحميل المتابعات. حاول التحديث.", "error");
    }
  }
  /* ========================================
       SAFE ELEMENT CREATION
    ======================================== */

  function createElement(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;

    if (text !== undefined) {
      node.textContent = text;
    }

    return node;
  }

  /* ========================================
       RENDER TASK CARDS
    ======================================== */

  function renderTasks(tasks) {
    const list = el("legalTaskList");

    list.replaceChildren();

    if (!tasks.length) {
      list.appendChild(
        createElement(
          "div",
          "legal-empty",
          archiveMode
            ? "لا توجد متابعات منجزة مطابقة"
            : "لا توجد متابعات نشطة مطابقة",
        ),
      );

      return;
    }

    tasks.forEach((task) => {
      const card = createElement("article", "legal-task-card");

      card.dataset.status = task.status;

      const heading = createElement("div", "legal-card-heading");

      heading.appendChild(createElement("h3", "legal-task-title", task.title));

      const priority = task.priority || "normal";

      const badge = createElement(
        "span",
        "legal-priority-badge",
        priorities[priority] || priorities.normal,
      );

      badge.dataset.priority = priority;
      heading.appendChild(badge);
      card.appendChild(heading);

      const details = createElement("div", "legal-task-details");

      details.appendChild(
        createElement("div", "", `الجهة المعنية: ${task.related_entity}`),
      );

      details.appendChild(
        createElement("div", "", `أنشأها: ${task.created_by_name}`),
      );

      details.appendChild(createElement("div", "", "المحامون المكلفون:"));

      const chips = createElement("div", "legal-assignee-chips");
      const assignments = task.assignments || [];

      if (!assignments.length) {
        chips.appendChild(
          createElement("span", "legal-unassigned", "غير موزعة"),
        );
      } else {
        assignments.forEach((a) => {
          const chip = createElement(
            "span",
            "legal-assignee-chip",
            a.assignee_name,
          );

          if (
            ["management", "coordinator"].includes(
              window.currentLegalAccessLevel,
            )
          ) {
            const btn = createElement("button", "legal-wa", "واتساب");

            btn.type = "button";

            btn.setAttribute("aria-label", "فتح واتساب " + a.assignee_name);

            btn.onclick = async (event) => {
              event.stopPropagation();

              const tab = window.open("about:blank", "_blank");

              if (tab) tab.opener = null;

              btn.disabled = true;

              try {
                const { data, error } = await supabaseClient.rpc(
                  "dr_legal_whatsapp",
                  {
                    p_task: task.id,
                    p_lawyer: a.assignee_id,
                  },
                );

                if (error) throw error;

                if (!/^9647[0-9]{9}$/.test(data || "")) {
                  tab?.close();

                  notify("لا يوجد رقم صالح أو لم يعد التكليف متاحاً.", "error");

                  return;
                }

                const url = "https://wa.me/" + data;

                if (tab) {
                  tab.location.replace(url);
                } else {
                  window.location.assign(url);
                }
              } catch {
                tab?.close();

                notify("تعذر فتح واتساب. أعد المحاولة.", "error");
              } finally {
                btn.disabled = false;
              }
            };

            chip.appendChild(btn);
          }

          chips.appendChild(chip);
        });
      }

      details.appendChild(chips);

      if (task.due_date) {
        details.appendChild(
          createElement("div", "", `موعد الاستحقاق: ${task.due_date}`),
        );
      }

      details.appendChild(
        createElement(
          "div",
          "",
          `تاريخ الإنشاء: ${formatDate(task.created_at)}`,
        ),
      );

      if (task.status === "completed") {
        details.appendChild(
          createElement(
            "div",
            "legal-completion-info",
            `أنجزها: ${task.completed_by_name || "—"}`,
          ),
        );

        details.appendChild(
          createElement(
            "div",
            "legal-completion-info",
            `تاريخ الإنجاز: ${formatDate(task.completed_at)}`,
          ),
        );
      }

      card.appendChild(details);

      card.appendChild(buildLegalAttachments(task));

      card.appendChild(buildLegalHistory(task));

      if (isCoordinator()) {
        card.appendChild(buildTaskEditor(task));
      }

      const footer = createElement("div", "legal-task-footer");

      footer.appendChild(createElement("span", "", "حالة المتابعة"));

      const select = createElement("select", "legal-status-select");

      Object.entries(statuses).forEach(([value, label]) => {
        const option = document.createElement("option");

        option.value = value;
        option.textContent = label;

        select.appendChild(option);
      });

      select.value = task.status;
      if (
        task.status === "completed" &&
        window.currentLegalAccessLevel === "lawyer"
      ) {
        select.disabled = true;
      }

      select.addEventListener("change", () => updateStatus(task, select));

      footer.appendChild(select);

      card.appendChild(footer);

      list.appendChild(card);
    });
  }

  /* ========================================
   LEGAL ATTACHMENTS ENGINE
======================================== */

  const legalBucket = "legal-attachments";

  const legalMaxFileSize = 20 * 1024 * 1024;

  const legalPendingUploads = new Map();

  const legalFileTypes = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };

  function legalFileSize(bytes) {
    if (bytes >= 1024 * 1024) {
      return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    }

    return Math.ceil(bytes / 1024) + " KB";
  }

  /* ========================================
   DOWNLOAD ATTACHMENT
======================================== */

  async function downloadLegalAttachment(file) {
    if (!isSectionOpen()) return;

    const { data, error } = await supabaseClient.storage
      .from(legalBucket)
      .download(file.storage_path);

    if (error) throw error;

    const url = URL.createObjectURL(data);

    const link = document.createElement("a");

    link.href = url;
    link.download = file.file_name;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  /* ========================================
   LEGAL TASK HISTORY
======================================== */

  function buildLegalHistory(task) {
    const panel = createElement("details", "legal-history-panel");

    const summary = createElement(
      "summary",
      "legal-history-summary",
      "سجل العمليات",
    );

    const content = createElement("div", "legal-history-content");

    const list = createElement("div", "legal-history-list");

    panel.appendChild(summary);
    panel.appendChild(content);

    content.appendChild(list);

    const pagination = createElement("div", "legal-history-pagination");

    const previous = createElement("button", "", "السابق");

    const next = createElement("button", "", "التالي");

    const pageInfo = createElement("span", "");

    previous.type = "button";
    next.type = "button";

    previous.disabled = true;
    next.disabled = true;

    pagination.append(previous, pageInfo, next);

    content.appendChild(pagination);

    let page = 0;
    let historyRequest = 0;

    const historyPageSize = 20;

    async function loadHistory() {
      if (!isSectionOpen() || !panel.open) {
        return;
      }

      const currentRequest = ++historyRequest;

      list.textContent = "جاري تحميل سجل العمليات...";

      previous.disabled = true;
      next.disabled = true;

      try {
        const from = page * historyPageSize;

        const { data: result, error } = await supabaseClient.rpc(
          "dr_legal_get_history",
          {
            p_task_id: task.id,
            p_offset: from,
            p_limit: historyPageSize,
          },
        );

        const data = result?.events || [];
        const count = Number(result?.total || 0);

        if (error) throw error;

        if (
          currentRequest !== historyRequest ||
          !panel.isConnected ||
          !panel.open ||
          !isSectionOpen()
        )
          return;

        list.replaceChildren();

        summary.textContent = `سجل العمليات (${count || 0})`;

        if (!data.length) {
          list.textContent = "لا توجد عمليات مسجلة.";
        }

        data.forEach((event) => {
          const meta = event.event_data || {};

          const row = createElement("div", "legal-history-row");

          row.dataset.event = event.event_type;

          if (meta.new_status) {
            row.dataset.status = meta.new_status;
          }

          let label = "عملية";
          let description = "";

          switch (event.event_type) {
            case "task_created":
              label = "إنشاء";
              description = "إنشاء المتابعة";
              break;

            case "status_changed":
              label = statuses[meta.new_status] || "تحديث الحالة";

              description = `تغيير الحالة من ${statuses[meta.old_status] || "—"} إلى ${label}`;

              break;

            case "assignee_added":
              label = "تكليف";

              description = `تكليف المحامي: ${meta.assignee_name || "—"}`;

              break;

            case "assignee_removed":
              label = "سحب تكليف";

              description = `سحب تكليف المحامي: ${meta.assignee_name || "—"}`;

              break;

            case "attachment_added":
              label = "مرفق";

              description = `إضافة ملف: ${meta.file_name || "—"}`;

              break;

            case "task_updated": {
              label = "تعديل";

              const fields = {
                title: "العنوان",
                related_entity: "الجهة",
                priority: "الأهمية",
                due_date: "الاستحقاق",
              };

              const before = meta.before || {};
              const after = meta.after || {};

              const display = (key, value) =>
                key === "priority"
                  ? priorities[value] || value || "—"
                  : value || "—";

              const changes = Object.entries(fields)

                .filter(([key]) => before[key] !== after[key])

                .map(
                  ([key, name]) =>
                    `${name}: من ${display(key, before[key])} إلى ${display(key, after[key])}`,
                );

              description = changes.join(" | ") || "تعديل معلومات المتابعة";

              break;
            }
          }

          row.append(
            createElement(
              "strong",
              "legal-history-name",
              event.actor_name || "—",
            ),

            createElement("div", "legal-history-description", description),

            createElement("span", "legal-history-status", label),

            createElement(
              "small",
              "legal-history-date",
              formatDate(event.occurred_at),
            ),
          );

          list.appendChild(row);
        });

        pageInfo.textContent = `${page + 1} / ${Math.max(
          1,
          Math.ceil((count || 0) / historyPageSize),
        )}`;

        previous.disabled = page === 0;

        next.disabled = from + historyPageSize >= (count || 0);
      } catch (error) {
        if (currentRequest !== historyRequest) {
          return;
        }

        console.error("LEGAL HISTORY ERROR:", error);

        list.textContent = "تعذر تحميل سجل العمليات. أغلق النافذة وأعد فتحها.";

        previous.disabled = page === 0;
      }
    }

    previous.addEventListener("click", () => {
      if (page > 0) {
        page--;

        loadHistory();
      }
    });

    next.addEventListener("click", () => {
      page++;

      loadHistory();
    });

    panel.addEventListener("toggle", () => {
      if (panel.open) {
        page = 0;

        loadHistory();
      } else {
        historyRequest++;
      }
    });

    return panel;
  }

  /* ========================================
   BUILD ATTACHMENT PANEL
======================================== */

  function buildLegalAttachments(task) {
    const panel = createElement("details", "legal-attachments-panel");

    const summary = createElement(
      "summary",
      "legal-attachments-summary",
      "المرفقات والملفات",
    );

    panel.appendChild(summary);

    const content = createElement("div", "legal-attachments-content");

    panel.appendChild(content);

    const message = createElement("div", "legal-attachment-message");

    content.appendChild(message);

    const filesList = createElement("div", "legal-files-list");

    content.appendChild(filesList);

    const canUpload = isLegalUser() && task.status !== "completed";

    let uploadButton;
    let retryButton;
    let fileInput;

    function showMessage(text, type = "info") {
      message.textContent = text;
      message.dataset.type = type;
    }

    function getPending() {
      return legalPendingUploads.get(task.id) || [];
    }

    function refreshRetryButton() {
      if (!retryButton) return;

      retryButton.hidden = getPending().length === 0;

      retryButton.textContent = `إعادة محاولة رفع أو تسجيل الملفات (${getPending().length})`;
    }

    /* Load registered attachments */

    async function loadAttachments() {
      if (!isSectionOpen()) return;

      filesList.textContent = "جاري تحميل المرفقات...";

      try {
        const { data, error } = await supabaseClient
          .from("legal_attachments")
          .select(
            "id,file_name,storage_path,file_type,file_size,uploaded_by_name,uploaded_at",
          )
          .eq("task_id", task.id)
          .order("uploaded_at", {
            ascending: false,
          });

        if (error) throw error;

        if (!panel.isConnected || !isSectionOpen()) return;

        filesList.replaceChildren();

        summary.textContent = `المرفقات والملفات (${data.length})`;

        if (!data.length) {
          filesList.appendChild(
            createElement("div", "legal-no-files", "لا توجد مرفقات"),
          );
        }

        data.forEach((file) => {
          const row = createElement("div", "legal-file-row");

          const info = createElement("div", "legal-file-info");

          info.appendChild(
            createElement("strong", "legal-file-name", file.file_name),
          );

          info.appendChild(
            createElement(
              "small",
              "",
              legalFileSize(file.file_size) + " | " + file.uploaded_by_name,
            ),
          );

          info.appendChild(
            createElement("small", "", formatDate(file.uploaded_at)),
          );

          const download = createElement(
            "button",
            "legal-file-download",
            "تنزيل",
          );

          download.type = "button";

          download.addEventListener("click", async () => {
            download.disabled = true;

            try {
              await downloadLegalAttachment(file);
            } catch (error) {
              console.error("LEGAL DOWNLOAD ERROR:", error);

              showMessage("تعذر تنزيل الملف.", "error");
            } finally {
              download.disabled = false;
            }
          });

          row.appendChild(info);
          row.appendChild(download);

          filesList.appendChild(row);
        });
      } catch (error) {
        console.error("LEGAL ATTACHMENTS LOAD ERROR:", error);

        filesList.textContent = "تعذر تحميل المرفقات.";
      }
    }

    /* Upload and register files */

    async function processAttachments(newFiles = []) {
      if (!canUpload || !isLegalUser() || !isSectionOpen() || writing) return;

      writing = true;

      uploadButton.disabled = true;
      retryButton.disabled = true;

      try {
        const {
          data: { user },
          error: authError,
        } = await supabaseClient.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          throw new Error("No authenticated user");
        }

        const queue = [...getPending()];

        const prepared = [];

        for (const file of newFiles) {
          const extension = file.name.split(".").pop().toLowerCase();

          const mime = legalFileTypes[extension];

          if (!Object.hasOwn(legalFileTypes, extension)) {
            throw new Error("نوع الملف غير مسموح: " + file.name);
          }

          if (file.size <= 0 || file.size > legalMaxFileSize) {
            throw new Error("حجم الملف غير مسموح: " + file.name);
          }

          if (file.name.length > 255 || /[\x00-\x1F\x7F/\\]/.test(file.name)) {
            throw new Error("اسم الملف غير صالح.");
          }

          prepared.push({
            ownerId: user.id,
            file: file,
            fileName: file.name.trim(),
            mime: mime,
            path: task.id + "/" + crypto.randomUUID() + "." + extension,
            uploaded: false,
          });
        }

        queue.push(...prepared);

        legalPendingUploads.set(task.id, queue);

        fileInput.value = "";

        let successCount = 0;
        const failed = [];

        for (let i = 0; i < queue.length; i++) {
          const item = queue[i];

          showMessage(`معالجة الملف ${i + 1} من ${queue.length}...`);

          if (item.ownerId !== user.id) {
            failed.push(item);
            continue;
          }

          try {
            let uploadError = null;

            if (!item.uploaded) {
              try {
                const result = await supabaseClient.storage
                  .from(legalBucket)
                  .upload(item.path, item.file, {
                    contentType: item.mime,
                    upsert: false,
                    cacheControl: "0",
                  });

                if (result.error) {
                  uploadError = result.error;
                } else {
                  item.uploaded = true;
                  item.file = null;
                }
              } catch (error) {
                uploadError = error;
              }
            }

            const { error: registerError } = await supabaseClient.rpc(
              "dr_legal_register_attachment",
              {
                p_task_id: task.id,
                p_storage_path: item.path,
                p_file_name: item.fileName,
              },
            );

            if (registerError) {
              throw uploadError || registerError;
            }

            successCount++;
          } catch (error) {
            console.error("LEGAL UPLOAD ERROR:", error);

            failed.push(item);
          }
        }

        if (failed.length) {
          legalPendingUploads.set(task.id, failed);
        } else {
          legalPendingUploads.delete(task.id);
        }

        await loadAttachments();

        if (failed.length) {
          showMessage(
            `تم تسجيل ${successCount} ملف، وتعذر تسجيل أو رفع ${failed.length} ملف. استخدم زر إعادة المحاولة.`,
            "error",
          );
        } else {
          showMessage(`تمت إضافة ${successCount} ملف بنجاح.`, "success");
        }
      } catch (error) {
        console.error("LEGAL ATTACHMENT ERROR:", error);

        showMessage(error.message || "تعذر إضافة المرفقات.", "error");
      } finally {
        writing = false;

        uploadButton.disabled = false;
        retryButton.disabled = false;

        refreshRetryButton();
      }
    }

    /* Upload controls for lawyers only */

    if (canUpload) {
      const actions = createElement("div", "legal-attachment-actions");

      fileInput = document.createElement("input");

      fileInput.type = "file";
      fileInput.multiple = true;
      fileInput.hidden = true;

      fileInput.accept = ".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx";

      uploadButton = createElement(
        "button",
        "legal-upload-button",
        "+ إضافة مرفقات",
      );

      uploadButton.type = "button";

      uploadButton.addEventListener("click", () => fileInput.click());

      fileInput.addEventListener("change", () => {
        const files = Array.from(fileInput.files);

        if (files.length) {
          processAttachments(files);
        }
      });

      retryButton = createElement(
        "button",
        "legal-retry-button",
        "إعادة المحاولة",
      );

      retryButton.type = "button";

      retryButton.addEventListener("click", () => processAttachments());

      actions.appendChild(fileInput);
      actions.appendChild(uploadButton);
      actions.appendChild(retryButton);

      content.appendChild(actions);

      content.appendChild(
        createElement(
          "small",
          "legal-attachment-hint",
          "الحد الأقصى لكل ملف: 20 MB",
        ),
      );

      refreshRetryButton();
    }

    /* Load files only when panel is opened */

    panel.addEventListener("toggle", () => {
      if (panel.open) {
        refreshRetryButton();
        loadAttachments();
      }
    });

    return panel;
  }

  function selectedLawyers(container) {
    return Array.from(
      container.querySelectorAll('input[type="checkbox"]:checked'),
      (item) => item.value,
    );
  }

  async function loadLawyerChoices(container, selected = []) {
    container.dataset.ready = "false";
    container.textContent = "جاري تحميل المحامين...";

    try {
      const { data, error } = await supabaseClient.rpc("dr_legal_list_lawyers");

      if (error) throw error;

      if (!container.isConnected || !isSectionOpen() || !isCoordinator())
        return false;

      container.replaceChildren();

      for (const lawyer of data || []) {
        const label = createElement("label", "legal-lawyer-option");
        const input = document.createElement("input");

        input.type = "checkbox";
        input.value = lawyer.assignee_id;
        input.checked = selected.includes(lawyer.assignee_id);

        label.append(input, createElement("span", "", lawyer.assignee_name));

        container.appendChild(label);
      }

      if (!(data || []).length) {
        container.textContent = "لا توجد حسابات محامين نشطة.";
      }

      if (
        selected.some((id) => !(data || []).some((l) => l.assignee_id === id))
      ) {
        container.appendChild(
          createElement(
            "small",
            "",
            "بعض المكلفين غير نشطين؛ حفظ التكليفات الجديدة سيسحب تكليفهم.",
          ),
        );
      }

      container.dataset.ready = "true";
      return true;
    } catch (error) {
      console.error("LEGAL LAWYERS ERROR:", error);
      container.textContent = "تعذر تحميل قائمة المحامين. أعد فتح النموذج.";
      return false;
    }
  }

  async function saveEditorAction(button, rpcName, params, message) {
    if (!isCoordinator() || !isSectionOpen() || writing) return;

    writing = true;
    button.disabled = true;
    clearMessage();

    try {
      const { error } = await supabaseClient.rpc(rpcName, params);

      if (error) throw error;

      await loadTasks();
      notify(message);
    } catch (error) {
      console.error("LEGAL EDIT ERROR:", error);

      notify("تعذر حفظ التعديل. تحقق من البيانات وحاول مجدداً.", "error");
    } finally {
      writing = false;
      button.disabled = false;
    }
  }

  function buildTaskEditor(task) {
    const panel = createElement("details", "legal-edit-panel");

    panel.innerHTML = `
    <summary>إدارة وتعديل المتابعة</summary>

    <form class="legal-editor-form" data-editor="details">

      <label>عنوان الموضوع
        <input name="task_title"
               type="text"
               maxlength="300"
               required>
      </label>

      <label>الجهة المعنية
        <input name="task_entity"
               type="text"
               maxlength="300"
               required>
      </label>

      <div class="legal-editor-grid">

        <label>الأهمية
          <select name="task_priority">
            <option value="normal">عادية</option>
            <option value="important">مهمة</option>
            <option value="urgent">عاجلة</option>
          </select>
        </label>

        <label>موعد الاستحقاق
          <input type="date" name="task_due">
        </label>

      </div>

      <button type="submit">حفظ معلومات المتابعة</button>

    </form>

    <form class="legal-editor-form" data-editor="assignments">

      <strong>توزيع التكليفات</strong>

      <div class="legal-assignee-picker"></div>

      <button type="submit" disabled>حفظ التكليفات</button>

    </form>
  `;

    const detailsForm = panel.querySelector('[data-editor="details"]');

    const assignmentsForm = panel.querySelector('[data-editor="assignments"]');

    const picker = assignmentsForm.querySelector(".legal-assignee-picker");

    const detailsButton = detailsForm.querySelector('button[type="submit"]');

    const assignmentsButton = assignmentsForm.querySelector(
      'button[type="submit"]',
    );

    detailsForm.elements.namedItem("task_title").value = task.title;

    detailsForm.elements.namedItem("task_entity").value = task.related_entity;

    detailsForm.elements.namedItem("task_priority").value =
      task.priority || "normal";

    detailsForm.elements.namedItem("task_due").value = task.due_date || "";

    panel.addEventListener("toggle", async () => {
      if (!panel.open || !isCoordinator()) return;

      assignmentsButton.disabled = true;

      const ids = (task.assignments || []).map((a) => a.assignee_id);

      assignmentsButton.disabled = !(await loadLawyerChoices(picker, ids));
    });

    detailsForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const values = new FormData(detailsForm);

      saveEditorAction(
        detailsButton,
        "dr_legal_update_task_details",
        {
          p_task_id: task.id,
          p_title: String(values.get("task_title")).trim(),
          p_related_entity: String(values.get("task_entity")).trim(),
          p_priority: values.get("task_priority"),
          p_due_date: values.get("task_due") || null,
        },
        "تم تعديل معلومات المتابعة.",
      );
    });

    assignmentsForm.addEventListener("submit", (event) => {
      event.preventDefault();

      if (picker.dataset.ready !== "true") return;

      const ids = selectedLawyers(picker);

      if (!ids.length && !confirm("هل تريد سحب جميع التكليفات؟")) return;

      saveEditorAction(
        assignmentsButton,
        "dr_legal_set_assignments",
        {
          p_task_id: task.id,
          p_assignee_ids: ids,
        },
        "تم تحديث التكليفات.",
      );
    });

    return panel;
  }

  async function createTask(event) {
    event.preventDefault();

    if (!isSectionOpen() || !isCoordinator() || writing) return;

    const title = el("legalTaskTitle").value.trim();
    const entity = el("legalTaskEntity").value.trim();
    const picker = el("legalNewAssignees");
    const ids = selectedLawyers(picker);

    if (!title || !entity || picker.dataset.ready !== "true" || !ids.length) {
      notify(
        "يرجى إدخال العنوان والجهة واختيار محامٍ واحد على الأقل.",
        "error",
      );
      return;
    }

    writing = true;
    el("legalSaveTaskBtn").disabled = true;
    clearMessage();

    try {
      const { error } = await supabaseClient.rpc("dr_legal_create_task", {
        p_title: title,
        p_related_entity: entity,
        p_priority: el("legalTaskPriority").value,
        p_due_date: el("legalTaskDueDate").value || null,
        p_assignee_ids: ids,
      });

      if (error) throw error;

      el("legalTaskForm").reset();
      el("legalTaskForm").hidden = true;

      el("legalSearchInput").value = "";
      el("legalStatusFilter").value = "";
      el("legalPriorityFilter").value = "";
      el("legalAssigneeFilter").value = "";
      switchTab(false);

      notify("تم إنشاء المتابعة وتوزيع التكليفات بنجاح.");
    } catch (error) {
      console.error("LEGAL CREATE ERROR:", error);
      notify("تعذر إنشاء المتابعة القانونية.", "error");
    } finally {
      writing = false;
      el("legalSaveTaskBtn").disabled = false;
    }
  }

  /* ========================================
       UPDATE STATUS
    ======================================== */

  async function updateStatus(task, select) {
    const newStatus = select.value;

    if (writing || !isSectionOpen() || !Object.hasOwn(statuses, newStatus)) {
      select.value = task.status;

      return;
    }

    if (newStatus === task.status) return;

    writing = true;

    select.disabled = true;

    clearMessage();

    try {
      const { error } = await supabaseClient
        .from("legal_tasks")
        .update({
          status: newStatus,
        })
        .eq("id", task.id)
        .eq("status", task.status)
        .select("id")
        .single();

      if (error) throw error;

      if (newStatus === "completed") {
        notify("تم إنجاز المتابعة ونقلها إلى الأرشيف.");
      } else if (task.status === "completed") {
        notify("تمت إعادة المتابعة إلى القائمة النشطة.");
      } else {
        notify("تم تحديث حالة المتابعة.");
      }

      await loadTasks();
    } catch (error) {
      console.error("LEGAL STATUS ERROR:", error);

      await loadTasks();

      notify("تعذر تحديث الحالة. ربما تم تحديثها من حساب آخر.", "error");
    } finally {
      writing = false;

      select.disabled = false;
    }
  }

  /* ========================================
       ACTIVE / ARCHIVE TABS
    ======================================== */

  function switchTab(showArchive) {
    archiveMode = showArchive;

    currentPage = 0;

    el("legalActiveTab").classList.toggle("legal-tab-active", !archiveMode);

    el("legalArchiveTab").classList.toggle("legal-tab-active", archiveMode);

    el("legalStatusFilter").hidden = archiveMode;
    el("legalArchiveDates").hidden = !archiveMode;

    el("legalNewTaskBtn").hidden = archiveMode || !isCoordinator();

    el("legalTaskForm").hidden = true;

    clearMessage();

    loadTasks();
  }

  /* ========================================
       EVENT LISTENERS
    ======================================== */

  el("legalTaskForm").addEventListener("submit", createTask);

  el("legalNewTaskBtn").addEventListener("click", async () => {
    if (!isCoordinator() || writing) return;

    el("legalTaskForm").reset();
    el("legalTaskForm").hidden = false;
    el("legalSaveTaskBtn").disabled = true;

    el("legalTaskTitle").focus();

    el("legalSaveTaskBtn").disabled = !(await loadLawyerChoices(
      el("legalNewAssignees"),
    ));
  });

  el("legalCancelTaskBtn").addEventListener("click", () => {
    el("legalTaskForm").hidden = true;
  });

  el("legalActiveTab").addEventListener("click", () => switchTab(false));

  el("legalArchiveTab").addEventListener("click", () => switchTab(true));

  el("legalRefreshBtn").addEventListener("click", () => {
    if (writing) {
      notify("انتظر انتهاء عملية الحفظ أو رفع الملفات.", "error");

      return;
    }

    clearTimeout(legalLiveTimer);

    legalLiveTimer = null;
    legalLiveDirty = false;

    renderLegalLiveStatus();

    clearMessage();

    loadTasks();
  });

  el("legalPreviousBtn").addEventListener("click", () => {
    if (currentPage > 0) {
      currentPage--;

      loadTasks();
    }
  });

  el("legalNextBtn").addEventListener("click", () => {
    currentPage++;

    loadTasks();
  });

  /* ========================================
   LEGAL ARCHIVE DATE FILTERS
======================================== */

  ["legalDateFrom", "legalDateTo"].forEach((id) => {
    el(id).addEventListener("change", () => {
      if (!archiveMode) return;
      currentPage = 0;
      clearMessage();
      loadTasks();
    });
  });

  el("legalClearDates").addEventListener("click", () => {
    el("legalDateFrom").value = "";
    el("legalDateTo").value = "";

    currentPage = 0;

    clearMessage();

    loadTasks();
  });

  let searchTimer;

  el("legalSearchInput").addEventListener("input", () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
      currentPage = 0;

      loadTasks();
    }, 350);
  });

  [
    "legalSearchField",
    "legalStatusFilter",
    "legalPriorityFilter",
    "legalAssigneeFilter",
  ].forEach((id) => {
    el(id).addEventListener("change", () => {
      currentPage = 0;

      loadTasks();
    });
  });

  /* ========================================
   LEGAL REALTIME ENGINE
======================================== */

  let legalLiveChannel = null;
  let legalLiveTimer = null;
  let legalLiveDirty = false;
  let legalLiveConnected = false;

  /* Connection indicator */

  function renderLegalLiveStatus() {
    const indicator = el("legalLiveStatus");

    if (!indicator) return;

    if (!legalLiveConnected) {
      indicator.dataset.state = "offline";

      indicator.textContent = "التحديث اللحظي غير متصل — يمكنك التحديث يدوياً";
    } else if (legalLiveDirty) {
      indicator.dataset.state = "pending";

      indicator.textContent = "توجد تحديثات جديدة — ستظهر بعد انتهاء عملك";
    } else {
      indicator.dataset.state = "connected";

      indicator.textContent = "التحديث اللحظي متصل";
    }
  }

  /* Check whether the user is busy */

  function isLegalInterfaceBusy() {
    const active = document.activeElement;

    const editing =
      active &&
      root.contains(active) &&
      active.matches("input, textarea, select");

    const openPanel = root.querySelector(".legal-task-card details[open]");

    const openForm = !el("legalTaskForm").hidden;

    return Boolean(writing || editing || openPanel || openForm);
  }

  /* Schedule a safe refresh */

  function queueLegalRefresh() {
    if (!isSectionOpen()) return;

    legalLiveDirty = true;

    renderLegalLiveStatus();

    clearTimeout(legalLiveTimer);

    legalLiveTimer = setTimeout(runLegalLiveRefresh, 700);
  }

  /* Refresh only when the interface is idle */

  function runLegalLiveRefresh() {
    legalLiveTimer = null;

    if (!isSectionOpen() || !legalLiveDirty) return;

    if (document.hidden || !navigator.onLine) return;

    if (isLegalInterfaceBusy()) {
      legalLiveTimer = setTimeout(runLegalLiveRefresh, 1500);

      return;
    }

    legalLiveDirty = false;

    renderLegalLiveStatus();

    loadTasks();
  }

  /* Start legal realtime subscription */

  function startLegalRealtime() {
    if (!isSectionOpen() || legalLiveChannel) return;

    legalLiveConnected = false;

    renderLegalLiveStatus();

    const channel = supabaseClient.channel("legal-live-" + crypto.randomUUID());

    legalLiveChannel = channel;

    const handleChange = () => {
      if (legalLiveChannel !== channel) {
        return;
      }

      queueLegalRefresh();
    };

    channel

      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "legal_tasks",
        },
        handleChange,
      )

      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "legal_tasks",
        },
        handleChange,
      )

      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "legal_attachments",
        },
        handleChange,
      )

      .subscribe((status, error) => {
        if (legalLiveChannel !== channel) {
          return;
        }

        legalLiveConnected = status === "SUBSCRIBED";

        renderLegalLiveStatus();

        if (legalLiveConnected) {
          queueLegalRefresh();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("Legal Realtime:", status, error);
        }
      });
  }

  /* Stop realtime when leaving legal section */

  function stopLegalRealtime() {
    clearTimeout(legalLiveTimer);

    legalLiveTimer = null;

    legalLiveDirty = false;
    legalLiveConnected = false;

    const channel = legalLiveChannel;

    legalLiveChannel = null;

    if (channel) {
      supabaseClient.removeChannel(channel).catch((error) => {
        console.warn("Legal channel removal:", error);
      });
    }

    renderLegalLiveStatus();
  }

  /* Refresh after returning to the application */

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && isSectionOpen()) {
      queueLegalRefresh();
    }
  });

  window.addEventListener("online", () => {
    if (isSectionOpen()) {
      queueLegalRefresh();
    }
  });

  /* ========================================
       DETECT LEGAL SECTION OPENING
    ======================================== */

  function syncLegalSection() {
    const opened = isSectionOpen();

    if (opened && !sectionOpened) {
      sectionOpened = true;

      switchTab(false);

      startLegalRealtime();
    } else if (!opened && sectionOpened) {
      sectionOpened = false;

      stopLegalRealtime();

      requestId++;

      el("legalTaskList").replaceChildren();
      el("legalStats").replaceChildren();
      el("legalWorkloadList").replaceChildren();

      el("legalWorkload").hidden = true;

      el("legalAssigneeFilter").value = "";
      el("legalAssigneeFilter").hidden = true;

      el("legalPriorityFilter").value = "";
      el("legalTaskForm").reset();

      el("legalTaskForm").hidden = true;

      clearMessage();
    }
  }

  const observer = new MutationObserver(syncLegalSection);

  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });

  syncLegalSection();

  console.log("Legal Affairs module loaded");
})();
