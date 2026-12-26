window.testDashboard = true;

async function showCurrentUser() {
  const {
    data: { user },
  } = await supabaseClient.auth.getUser();

  if (!user) return;

  const { data } = await supabaseClient
    .from("users")
    .select("*")
    .eq("email", user.email)
    .single();

  if (!data) return;

  document.getElementById("currentUserBox").innerHTML =
    "👤 " + data.name + " | " + data.role;
}

/* ========== QUALITY SUBACCOUNTS ========== */

const QUALITY_FACTORIES = ["sugar", "oil", "flour", "feed"];

const SUGAR_QUALITY_FIELDS = {
  dryer_temp: "حرارة السكر",
  dryer_ph: "PH",
  dryer_color: "لون المنتج",
  dryer_cv: "CV",
  dryer_ma: "MA",
  dryer_dust: "DUST",
  dryer_oversize: "Oversize",
};

function isSugarQualityField(fieldId) {
  return Object.prototype.hasOwnProperty.call(SUGAR_QUALITY_FIELDS, fieldId);
}

function qualityReportFieldIds(factory) {
  return [
    factory + "_quality_notes",
    ...(factory === "sugar" ? Object.keys(SUGAR_QUALITY_FIELDS) : []),
  ];
}

function isQualityReportField(fieldId) {
  return (
    isSugarQualityField(fieldId) ||
    /^(sugar|oil|flour|feed)_quality_notes$/.test(fieldId)
  );
}

function applySugarQualityFieldPermissions() {
  const isSugarQuality =
    window.currentUserRole === "sugar" && isQualitySubaccount();

  const reportDate = document.getElementById("reportDateKey")?.value;

  const editable =
    isSugarQuality &&
    !!reportDate &&
    window.sugarQualityLoadedDate === reportDate &&
    !window.sugarQualityApprovalRunning;

  Object.keys(SUGAR_QUALITY_FIELDS).forEach((id) => {
    const field = document.getElementById(id);

    if (field) {
      field.readOnly = !editable;
    }
  });

  if (isSugarQuality) {
    const notes = document.getElementById("sugar_quality_notes");

    const button = document.getElementById("approve_sugar_quality");

    if (notes) notes.readOnly = !editable;
    if (button) button.disabled = !editable;
  }
}

function mountSugarQualityFields(card) {
  if (document.getElementById("sugarQualityDryerFields")) {
    return;
  }

  const panel = document.createElement("div");

  panel.id = "sugarQualityDryerFields";
  panel.className = "sugar-quality-dryer-fields";

  const heading = document.createElement("h3");

  heading.textContent = "تحاليل جودة السكر";

  panel.appendChild(heading);

  const grid = document.createElement("div");

  grid.className = "sugar-quality-dryer-grid";

  Object.entries(SUGAR_QUALITY_FIELDS).forEach(([fieldId, fieldLabel]) => {
    const field = document.getElementById(fieldId);

    if (!field) return;

    const label = document.createElement("label");

    label.htmlFor = fieldId;

    const title = document.createElement("span");

    title.textContent = fieldLabel;

    label.appendChild(title);
    label.appendChild(field);

    grid.appendChild(label);
  });

  panel.appendChild(grid);

  const notes = document.getElementById("sugar_quality_notes");

  card.insertBefore(panel, notes);
}

function isQualitySubaccount(
  role = window.currentUserRole,
  subsection = window.currentUserSubsection,
) {
  return (
    QUALITY_FACTORIES.includes(role) &&
    String(subsection || "")
      .trim()
      .toLowerCase() === "quality"
  );
}

function applyQualityAccountView(factory) {
  if (!isQualitySubaccount(factory)) return;

  const section = document.getElementById(factory);
  const field = document.getElementById(factory + "_quality_notes");

  if (!section || !field) {
    console.error("QUALITY SECTION NOT FOUND:", factory);
    return;
  }

  const selectors = {
    sugar: ".sugar-qc-card.quality",
    oil: ".plastic-quality-card",
    flour: ".quality-safety-card.quality-card",
    feed: ".feed-qc-card:not(.safety)",
  };

  const card = field.closest(selectors[factory]);

  if (!card || !section.contains(card)) {
    console.error("QUALITY CARD NOT FOUND:", factory);
    return;
  }

  if (factory === "sugar") {
    mountSugarQualityFields(card);
  }

  // إخفاء جميع الأقسام أولاً
  document.querySelectorAll(".section").forEach((section) => {
    section.style.setProperty("display", "none", "important");
  });

  // إظهار البطاقة العلوية المشتركة لجميع المستخدمين
  const home = document.getElementById("home");

  if (home) {
    home.style.setProperty("display", "block", "important");
  }

  // منع ظهور أدوات الإدارة لحساب الجودة
  const adminTools = document.getElementById("adminTools");

  if (adminTools) {
    adminTools.style.setProperty("display", "none", "important");
  }

  // منع ظهور إشعارات المدير
  const pushNotificationBtn = document.getElementById("pushNotificationBtn");

  if (pushNotificationBtn) {
    pushNotificationBtn.style.setProperty("display", "none", "important");
  }

  // إظهار قسم المصنع المرتبط بحساب الجودة
  section.style.setProperty("display", "block", "important");

  // إبقاء بطاقة الجودة ومسارها داخل المصنع فقط
  let node = card;

  while (node && node !== section) {
    const parent = node.parentElement;
    if (!parent) break;

    Array.from(parent.children).forEach((sibling) => {
      if (sibling === node || sibling.tagName === "SUMMARY") return;
      sibling.style.setProperty("display", "none", "important");
    });

    if (parent.tagName === "DETAILS") parent.open = true;
    if (parent.classList?.contains("collapsed")) {
      parent.classList.remove("collapsed");
    }

    node = parent;
  }

  // إخفاء اعتمادات الأقسام الأخرى
  section
    .querySelectorAll(
      ".sugar-approval-area, .oil-approval-area, " +
        ".feed-approval-area, .flour-approval-area, " +
        "[data-subsection-approval]",
    )
    .forEach((el) => {
      el.style.setProperty("display", "none", "important");
    });

  const area = document.getElementById("qualityApproval_" + factory);
  const button = document.getElementById("approve_" + factory + "_quality");

  if (area) {
    area.hidden = false;
    area.style.setProperty("display", "flex", "important");
  }

  if (button) {
    button.hidden = false;
    button.disabled = false;
  }

  if (factory === "sugar") {
    applySugarQualityFieldPermissions();
  }

  // قائمة المصنع المسموح فقط
  document.querySelectorAll('[id^="menu_"]').forEach((menu) => {
    menu.style.setProperty("display", "none", "important");
  });

  const factoryMenu = document.getElementById("menu_" + factory);

  if (factoryMenu) {
    factoryMenu.style.setProperty("display", "block", "important");
  }

  // إبقاء عرض الصفحة من الأعلى
  window.history.replaceState(
    null,
    "",
    window.location.pathname + window.location.search + "#home",
  );

  window.scrollTo({
    top: 0,
    behavior: "auto",
  });
}

/* الملفات المختارة لا ترفع قبل الاعتماد */
window.qualityPendingFiles = window.qualityPendingFiles || new Map();

function queueQualityFiles(input) {
  const factory = window.currentUserRole;
  const reportDate = document.getElementById("reportDateKey")?.value;

  if (
    !isQualitySubaccount() ||
    input.dataset.factory !== factory ||
    input.dataset.field !== factory + "_quality_notes" ||
    !reportDate
  ) {
    showNotification("لا تملك صلاحية إرفاق هذا الملف", "error");
    input.value = "";
    return;
  }

  const files = [...input.files];
  if (!files.length) return;

  const key = reportDate + "|" + factory;
  const previous = window.qualityPendingFiles.get(key) || [];

  window.qualityPendingFiles.set(key, previous.concat(files));

  input.value = "";

  showNotification("تم تجهيز الملفات. ستُرفع عند اعتماد الجودة", "success");
}

async function uploadQueuedQualityFiles(factory, reportDate, email) {
  const key = reportDate + "|" + factory;
  const files = window.qualityPendingFiles.get(key) || [];

  if (!files.length) return true;

  const fieldName = factory + "_quality_notes";

  while (files.length) {
    const file = files[0];

    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      showNotification("يُسمح بالصور وملفات PDF فقط", "error");
      return false;
    }

    const extension = (file.name.split(".").pop() || "bin")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase();

    const path =
      `${reportDate}/${factory}/${fieldName}/` +
      `${Date.now()}_${Math.random().toString(36).slice(2)}.${extension}`;

    const { error: uploadError } = await supabaseClient.storage
      .from("daily-report-images")
      .upload(path, file, { upsert: false });

    if (uploadError) {
      console.error("QUALITY UPLOAD ERROR:", uploadError);
      showNotification("فشل رفع أحد ملفات الجودة", "error");
      return false;
    }

    const { data: urlData } = supabaseClient.storage
      .from("daily-report-images")
      .getPublicUrl(path);

    const { error: insertError } = await supabaseClient
      .from("note_images")
      .insert({
        report_date: reportDate,
        factory,
        field_name: fieldName,
        image_url: urlData.publicUrl,
        storage_path: path,
        uploaded_by: email,
      });

    if (insertError) {
      console.error("QUALITY IMAGE RECORD ERROR:", insertError);

      await supabaseClient.storage.from("daily-report-images").remove([path]);

      showNotification("فشل تسجيل أحد المرفقات", "error");
      return false;
    }

    files.shift();
  }

  window.qualityPendingFiles.delete(key);
  return true;
}

/* حالة الاعتماد */
async function refreshQualityApprovalStatus(factory, reportDate) {
  if (!isQualitySubaccount(factory)) return;

  const button = document.getElementById("approve_" + factory + "_quality");

  if (!button || !reportDate) return;

  button.textContent = "✓ اعتماد تقرير الجودة";

  const { data, error } = await supabaseClient
    .from("section_approvals")
    .select("approved_at")
    .eq("report_date", reportDate)
    .eq("section_name", factory + "_quality")
    .order("approved_at", { ascending: false })
    .limit(1);

  if (error) {
    console.error("QUALITY APPROVAL STATUS:", error);
    return;
  }

  if (data?.length) {
    button.textContent = "✓ تم الاعتماد — يمكن إعادة الاعتماد";
  }
}

/* إظهار حالة وجود تعديلات جديدة */
document.addEventListener("input", (event) => {
  const factory = window.currentUserRole;

  if (
    !isQualitySubaccount() ||
    !qualityReportFieldIds(factory).includes(event.target?.id)
  ) {
    return;
  }

  if (factory === "sugar") {
    window.dailyReportDirtyFields?.add(event.target.id);
  }

  const button = document.getElementById("approve_" + factory + "_quality");

  if (button && !button.disabled) {
    button.textContent = "✓ اعتماد التعديلات";
  }
});

async function approveQualitySubsection(factory) {
  if (!isQualitySubaccount(factory)) {
    showNotification("الاعتماد مخصص لمسؤول الجودة", "error");
    return;
  }

  const reportDate = document.getElementById("reportDateKey")?.value;

  const notes = document.getElementById(factory + "_quality_notes");

  const button = document.getElementById("approve_" + factory + "_quality");

  if (!reportDate || !notes || !button || button.disabled) {
    return;
  }

  const sugarQuality = factory === "sugar";

  const metricFields = sugarQuality
    ? Object.keys(SUGAR_QUALITY_FIELDS).map((id) => document.getElementById(id))
    : [];

  if (
    sugarQuality &&
    (metricFields.some((field) => !field) ||
      window.sugarQualityLoadedDate !== reportDate ||
      window.sugarQualityApprovalRunning)
  ) {
    showNotification("انتظر اكتمال تحميل بيانات الجودة", "warning");
    return;
  }

  const pending =
    window.qualityPendingFiles.get(reportDate + "|" + factory) || [];

  const hasMetrics = metricFields.some((field) => field.value.trim() !== "");

  const hasChanges =
    sugarQuality &&
    qualityReportFieldIds(factory).some((id) =>
      window.dailyReportDirtyFields?.has(id),
    );

  if (!notes.value.trim() && !pending.length && !hasMetrics && !hasChanges) {
    showNotification(
      "أدخل بيانات أو ملاحظات أو اختر ملفاً قبل الاعتماد",
      "error",
    );
    return;
  }

  if (sugarQuality) {
    window.sugarQualityApprovalRunning = true;
    applySugarQualityFieldPermissions();
  }

  button.disabled = true;
  button.textContent = "جارٍ اعتماد الجودة...";

  try {
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      throw new Error("يجب تسجيل الدخول مجدداً");
    }

    const uploaded = await uploadQueuedQualityFiles(
      factory,
      reportDate,
      user.email,
    );

    if (!uploaded) return;

    const params = {
      p_report_date: reportDate,
      p_notes: notes.value,
    };

    let rpcName = "approve_quality_report";

    if (sugarQuality) {
      rpcName = "approve_sugar_quality_report";

      params.p_fields = Object.fromEntries(
        metricFields.map((field) => [field.id, field.value]),
      );
    }

    const { error } = await supabaseClient.rpc(rpcName, params);

    if (error) throw error;

    [notes, ...metricFields].forEach((field) => {
      const key = fieldStateKey(factory, field.id);

      if (window.fieldLastSavedValues instanceof Map) {
        window.fieldLastSavedValues.set(key, normalizeFieldValue(field));
      }

      if (sugarQuality) {
        window.dailyReportDirtyFields?.delete(field.id);
      }
    });

    button.textContent = "✓ تم الاعتماد — يمكن إعادة الاعتماد";

    showNotification("تم اعتماد تقرير الجودة بنجاح", "success");
  } catch (error) {
    console.error("QUALITY APPROVAL FAILED:", error);

    button.textContent = "✓ إعادة محاولة الاعتماد";

    showNotification(error.message || "فشل اعتماد تقرير الجودة", "error");
  } finally {
    if (sugarQuality) {
      window.sugarQualityApprovalRunning = false;

      applySugarQualityFieldPermissions();
    } else {
      button.disabled = false;
    }
  }
}

function applySubsectionPermissions(role, subsection) {
  console.log("SUBSECTION PERMISSIONS:", role, subsection);
  if (isQualitySubaccount(role, subsection)) {
    applyQualityAccountView(role);
    return;
  }

  const normalizedSubsection = String(subsection || "")
    .trim()
    .toLowerCase()
    .replace(/^sales\//, "");

  console.log("NORMALIZED SUBSECTION:", normalizedSubsection);

  const feedSection = document.getElementById("feed");

  const oilSection = document.getElementById("oil");

  const salesMarketing = document.getElementById("salesMarketing");

  /* =====================================================
       أدوات مساعدة
       ===================================================== */

  function hideAllDetails(section) {
    if (!section) return;

    section.querySelectorAll(":scope > details").forEach((detail) => {
      detail.style.display = "none";
      detail.open = false;
    });
  }

  function showDetails(section, ids) {
    if (!section) return;

    ids.forEach((id) => {
      const detail = document.getElementById(id);

      if (detail && section.contains(detail)) {
        detail.style.display = "block";
      }
    });
  }

  function hideSalesProducts() {
    if (!salesMarketing) return;

    salesMarketing.querySelectorAll(".sales-product-card").forEach((detail) => {
      detail.style.display = "none";

      if (detail.tagName === "DETAILS") {
        detail.open = false;
      }
    });
  }

  /* =====================================================
       FEED
       ===================================================== */

  if (
    role === "feed" &&
    (normalizedSubsection === "raw_stock" ||
      normalizedSubsection === "feed_raw_stock")
  ) {
    feedSection.style.display = "block";

    hideAllDetails(feedSection);

    showDetails(feedSection, ["feedRawStockDetails"]);

    hideSalesProducts();
    hideSalesExecutive();

    const dashboard = document.getElementById("feedDashboardContent");

    if (dashboard) {
      dashboard.style.display = "none";
    }

    window.location.hash = "feed";

    return;
  }

  if (role === "feed") {
    if (!feedSection) return;

    /* -----------------------------------------------
           إنتاج الأعلاف
           ----------------------------------------------- */

    if (subsection === "production" || subsection === "feed_production") {
      feedSection.style.display = "block";

      hideAllDetails(feedSection);

      showDetails(feedSection, [
        "feedProductionDetails",
        "feedReturnedDetails",
        "feedConsumptionDetails",
        "feedGeneralNotesDetails",
      ]);

      hideSalesProducts();

      const dashboard = document.getElementById("salesDashboardContent");

      if (dashboard) {
        dashboard.style.display = "none";
      }

      window.location.hash = "feed";

      return;
    }

    /* -----------------------------------------------
           البريمكس
           ----------------------------------------------- */

    if (subsection === "premix" || subsection === "feed_premix") {
      feedSection.style.display = "block";

      hideAllDetails(feedSection);

      showDetails(feedSection, ["feedPremixDetails"]);

      hideSalesProducts();

      const dashboard = document.getElementById("salesDashboardContent");

      if (dashboard) {
        dashboard.style.display = "none";
      }

      window.location.hash = "feed";

      return;
    }

    /* -----------------------------------------------
           مبيعات الأعلاف
    ----------------------------------------------- */

    if (
      normalizedSubsection === "sales" ||
      normalizedSubsection === "feed_sales"
    ) {
      /* إخفاء مصنع الأعلاف */
      if (feedSection) {
        feedSection.style.display = "none";
      }

      hideAllDetails(feedSection);

      /* =========================================
     إظهار قسم المبيعات بالقوة
  ========================================= */

      if (salesMarketing) {
        salesMarketing.style.setProperty("display", "block", "important");
      }

      const salesDashboardContent = document.getElementById(
        "salesDashboardContent",
      );

      if (salesDashboardContent) {
        salesDashboardContent.classList.remove("collapsed");

        salesDashboardContent.style.setProperty(
          "display",
          "block",
          "important",
        );

        salesDashboardContent.style.setProperty(
          "max-height",
          "none",
          "important",
        );

        salesDashboardContent.style.setProperty("height", "auto", "important");

        salesDashboardContent.style.setProperty("opacity", "1", "important");

        salesDashboardContent.style.setProperty(
          "visibility",
          "visible",
          "important",
        );

        salesDashboardContent.style.setProperty(
          "overflow",
          "visible",
          "important",
        );

        salesDashboardContent.style.setProperty(
          "pointer-events",
          "auto",
          "important",
        );
      }

      /* =========================================
     إخفاء كل منتجات المبيعات
  ========================================= */

      hideSalesProducts();

      /* =========================================
     إظهار مبيعات الأعلاف فقط
  ========================================= */

      const feedSales = document.getElementById("sales_feed");

      if (feedSales) {
        feedSales.style.setProperty("display", "block", "important");

        feedSales.style.setProperty("visibility", "visible", "important");

        feedSales.style.setProperty("height", "auto", "important");

        feedSales.style.setProperty("opacity", "1", "important");

        feedSales.open = true;
      }

      window.location.hash = "salesMarketing";

      return;
    }
  }

  /* =====================================================
       OIL
       ===================================================== */

  if (role === "oil") {
    if (!oilSection) return;

    /* -----------------------------------------------
           إنتاج الزيت
           ----------------------------------------------- */

    if (subsection === "production" || subsection === "oil_production") {
      oilSection.style.display = "block";

      hideAllDetails(oilSection);

      showDetails(oilSection, [
        "oilRawStockDetails",
        "oilRefineryDetails",
        "oilSeparationDetails",
        "oilGeneralNotesDetails",
      ]);

      hideSalesProducts();

      const dashboard = document.getElementById("salesDashboardContent");

      if (dashboard) {
        dashboard.style.display = "none";
      }

      window.location.hash = "oil";

      return;
    }

    /* --------------------------------------------
           مبيعات الزيت
    -------------------------------------------- */

    if (
      normalizedSubsection === "sales" ||
      normalizedSubsection === "oil_sales"
    ) {
      /* إخفاء مصنع الزيت */
      if (oilSection) {
        oilSection.style.display = "none";
      }

      hideAllDetails(oilSection);

      /* =========================================
     إظهار قسم المبيعات بالقوة
  ========================================= */

      if (salesMarketing) {
        salesMarketing.style.setProperty("display", "block", "important");
      }

      const salesDashboardContent = document.getElementById(
        "salesDashboardContent",
      );

      if (salesDashboardContent) {
        salesDashboardContent.classList.remove("collapsed");

        salesDashboardContent.style.setProperty(
          "display",
          "block",
          "important",
        );

        salesDashboardContent.style.setProperty(
          "max-height",
          "none",
          "important",
        );

        salesDashboardContent.style.setProperty("height", "auto", "important");

        salesDashboardContent.style.setProperty("opacity", "1", "important");

        salesDashboardContent.style.setProperty(
          "visibility",
          "visible",
          "important",
        );

        salesDashboardContent.style.setProperty(
          "overflow",
          "visible",
          "important",
        );

        salesDashboardContent.style.setProperty(
          "pointer-events",
          "auto",
          "important",
        );
      }

      /* =========================================
     إخفاء كل منتجات المبيعات
  ========================================= */

      hideSalesProducts();

      /* =========================================
     إظهار مبيعات الزيت فقط
  ========================================= */

      const oilSales = document.getElementById("sales_oil");

      if (oilSales) {
        oilSales.style.setProperty("display", "block", "important");

        oilSales.style.setProperty("visibility", "visible", "important");

        oilSales.style.setProperty("height", "auto", "important");

        oilSales.style.setProperty("opacity", "1", "important");

        oilSales.open = true;
      }

      window.location.hash = "salesMarketing";

      return;
    }
  }
}

/* =========================================================
   الحسابات الفرعية للسكر والطحين
========================================================= */

function applySugarFlourSubsectionPermissions(role, subsection) {
  const sub = String(subsection || "")
    .trim()
    .toLowerCase();

  const home = document.getElementById("home");

  const archive = document.getElementById("archive");

  const archiveMenu = document.getElementById("menu_archive");

  const salesMarketing = document.getElementById("salesMarketing");

  const salesMenu = document.getElementById("menu_sales_marketing");

  const sugarSection = document.getElementById("sugar");

  const flourSection = document.getElementById("flour");

  const sugarMenu = document.getElementById("menu_sugar");

  const flourMenu = document.getElementById("menu_flour");

  /* =====================================================
     أدوات عامة
  ===================================================== */

  const hide = (el) => {
    if (el) {
      el.style.setProperty("display", "none", "important");
    }
  };

  const show = (el, display = "block") => {
    if (el) {
      el.style.setProperty("display", display, "important");
    }
  };

  /* =====================================================
     الأرشيف + الرئيسية
  ===================================================== */

  show(home);
  show(archive);
  show(archiveMenu, "block");

  /* =====================================================
     إخفاء أزرار المصانع غير المطلوبة
  ===================================================== */

  hide(sugarMenu);
  hide(flourMenu);
  hide(salesMenu);

  /* =====================================================
     إخفاء مناطق الاعتماد الجديدة أولاً
  ===================================================== */

  const sugarPackingApproval = document.getElementById(
    "sugarPackingApprovalArea",
  );

  const flourPackingApproval = document.getElementById(
    "flourPackingApprovalArea",
  );

  hide(sugarPackingApproval);
  hide(flourPackingApproval);

  /* =====================================================
     حساب مبيعات السكر
  ===================================================== */

  if (role === "sugar" && sub === "sugar_sales") {
    show(sugarSection);

    show(sugarMenu);

    show(salesMenu);

    show(salesMarketing);

    /* ---------------------------------------------
       إخفاء Dashboard السكر
    --------------------------------------------- */

    const sugarDashboard = document.getElementById("sugarDashboardContent");

    hide(sugarDashboard);

    /* ---------------------------------------------
       إخفاء اعتماد السكر الكامل
    --------------------------------------------- */

    const sugarMainApproval = document.querySelector(
      "#sugar .sugar-approval-area.sugar-only-area",
    );

    hide(sugarMainApproval);

    /* ---------------------------------------------
       قسم البيانات التفصيلية
    --------------------------------------------- */

    const sugarLegacy = sugarSection?.querySelector(".sugar-legacy-details");

    if (sugarLegacy) {
      show(sugarLegacy);

      sugarLegacy.open = true;

      /*
         أخفِ جميع الأقسام الداخلية أولاً
      */

      sugarLegacy
        .querySelectorAll(".details-content > details")
        .forEach((detail) => {
          hide(detail);

          detail.open = false;
        });

      /*
         أظهر التعبئة فقط
      */

      const packing = document.getElementById("sugarPackingDetails");

      if (packing) {
        show(packing);

        packing.open = true;
      }
    }

    /* ---------------------------------------------
       زر اعتماد التعبئة
    --------------------------------------------- */

    if (sugarPackingApproval) {
      show(sugarPackingApproval, "flex");
    }

    /* ---------------------------------------------
       إظهار مبيعات السكر فقط
    --------------------------------------------- */

    showSalesCardForSubsection("sales_sugar");

    window.location.hash = "salesMarketing";

    return;
  }

  /* =====================================================
     حساب إنتاج السكر
  ===================================================== */

  if (role === "sugar" && sub === "sugar_process") {
    show(sugarSection);

    show(sugarMenu);

    hide(salesMenu);

    hide(salesMarketing);

    /* ---------------------------------------------
       Dashboard السكر ظاهر
    --------------------------------------------- */

    const sugarDashboard = document.getElementById("sugarDashboardContent");

    show(sugarDashboard);

    /* =====================================================
   لوحة مؤشرات السكر تبدأ مطوية
===================================================== */

    if (sugarDashboard) {
      sugarDashboard.classList.add("collapsed");

      const sugarDashboardHeader = document.getElementById(
        "sugarDashboardHeader",
      );

      if (sugarDashboardHeader) {
        sugarDashboardHeader.classList.add("collapsed");

        sugarDashboardHeader.setAttribute("aria-expanded", "false");
      }
    }

    /* ---------------------------------------------
       البيانات التفصيلية
    --------------------------------------------- */

    const sugarLegacy = sugarSection?.querySelector(".sugar-legacy-details");

    if (sugarLegacy) {
      show(sugarLegacy);

      sugarLegacy.open = true;

      /*
         أظهر جميع الأقسام الداخلية
         ما عدا التعبئة
      */

      sugarLegacy
        .querySelectorAll(".details-content > details")
        .forEach((detail) => {
          if (detail.id === "sugarPackingDetails") {
            hide(detail);

            detail.open = false;
          } else {
            show(detail);

            detail.open = true;
          }
        });
    }

    hideSalesProductsForSubsection();

    window.location.hash = "sugar";

    return;
  }

  /* =====================================================
     حساب مبيعات الطحين
  ===================================================== */

  if (role === "flour" && sub === "flour_sales") {
    show(flourSection);

    show(flourMenu);

    show(salesMenu);

    show(salesMarketing);

    /* ---------------------------------------------
       إخفاء Dashboard المطحنة
    --------------------------------------------- */

    const flourDashboard = document.getElementById("flourDashboardContent");

    hide(flourDashboard);

    /* ---------------------------------------------
       إخفاء اعتماد المطحنة الكامل
    --------------------------------------------- */

    const flourMainApproval = document.querySelector(
      "#flour .flour-approval-area:not(.flour-packing-approval-area)",
    );

    hide(flourMainApproval);

    /* ---------------------------------------------
       إخفاء كل أقسام الطحين
    --------------------------------------------- */

    flourSection?.querySelectorAll(":scope > details").forEach((detail) => {
      hide(detail);

      detail.open = false;
    });

    /* ---------------------------------------------
       إظهار التعبئة فقط
    --------------------------------------------- */

    const flourPacking = document.getElementById("flourPackagingDetails");

    if (flourPacking) {
      show(flourPacking);

      flourPacking.open = true;
    }

    /* ---------------------------------------------
       زر اعتماد التعبئة
    --------------------------------------------- */

    if (flourPackingApproval) {
      show(flourPackingApproval, "flex");
    }

    /* ---------------------------------------------
       إظهار مبيعات الطحين فقط
    --------------------------------------------- */

    showSalesCardForSubsection("sales_flour");

    window.location.hash = "salesMarketing";

    return;
  }

  /* =====================================================
     حساب إنتاج الطحين
  ===================================================== */

  if (role === "flour" && sub === "flour_production") {
    show(flourSection);

    show(flourMenu);

    hide(salesMenu);

    hide(salesMarketing);

    /* ---------------------------------------------
       Dashboard المطحنة
    --------------------------------------------- */

    const flourDashboard = document.getElementById("flourDashboardContent");

    show(flourDashboard);

    /* ---------------------------------------------
       إظهار جميع أقسام الإنتاج
       عدا التعبئة
    --------------------------------------------- */

    flourSection?.querySelectorAll(":scope > details").forEach((detail) => {
      if (detail.id === "flourPackagingDetails") {
        hide(detail);

        detail.open = false;
      } else {
        show(detail);

        detail.open = true;
      }
    });

    hideSalesProductsForSubsection();

    window.location.hash = "flour";

    return;
  }
}

/* =========================================================
   عرض بطاقة مبيعات واحدة للحساب الفرعي
========================================================= */

function showSalesCardForSubsection(targetId) {
  const salesMarketing = document.getElementById("salesMarketing");

  const target = document.getElementById(targetId);

  if (!salesMarketing || !target) {
    console.error("SALES SUBSECTION TARGET NOT FOUND:", targetId);

    return;
  }

  salesMarketing.style.setProperty("display", "block", "important");

  /* أخفِ البطاقات الموجودة داخل قسم المبيعات */

  salesMarketing.querySelectorAll(".sales-product-card").forEach((card) => {
    card.style.setProperty("display", "none", "important");

    if (card.tagName === "DETAILS") {
      card.open = false;
    }
  });

  /* =====================================================
     الحاوية المستقلة
  ===================================================== */

  let standalone = document.getElementById("salesSubsectionStandalone");

  if (!standalone) {
    standalone = document.createElement("div");

    standalone.id = "salesSubsectionStandalone";

    standalone.className = "sales-dashboard-content";

    standalone.style.setProperty("display", "grid", "important");

    standalone.style.setProperty("width", "100%", "important");

    standalone.style.setProperty("height", "auto", "important");

    standalone.style.setProperty("max-height", "none", "important");

    standalone.style.setProperty("overflow", "visible", "important");

    standalone.style.setProperty("opacity", "1", "important");

    const header = salesMarketing.querySelector(".sales-command-header");

    if (header) {
      header.insertAdjacentElement("afterend", standalone);
    } else {
      salesMarketing.appendChild(standalone);
    }
  }

  /* =====================================================
     أخفِ أي بطاقة قديمة موجودة في الحاوية المستقلة
  ===================================================== */

  standalone.querySelectorAll(".sales-product-card").forEach((card) => {
    if (card !== target) {
      card.style.setProperty("display", "none", "important");

      card.open = false;
    }
  });

  /* نقل البطاقة المطلوبة */

  standalone.appendChild(target);

  target.style.setProperty("display", "block", "important");

  target.style.setProperty("visibility", "visible", "important");

  target.style.setProperty("opacity", "1", "important");

  target.style.setProperty("height", "auto", "important");

  target.style.setProperty("max-height", "none", "important");

  target.style.setProperty("overflow", "visible", "important");

  target.open = true;
}

/* =========================================================
   إخفاء بطاقات المبيعات للحسابات الإنتاجية
========================================================= */

function hideSalesProductsForSubsection() {
  const salesMarketing = document.getElementById("salesMarketing");

  if (!salesMarketing) return;

  salesMarketing.querySelectorAll(".sales-product-card").forEach((card) => {
    card.style.setProperty("display", "none", "important");

    if (card.tagName === "DETAILS") {
      card.open = false;
    }
  });

  const standalone = document.getElementById("salesSubsectionStandalone");

  if (standalone) {
    standalone.querySelectorAll(".sales-product-card").forEach((card) => {
      card.style.setProperty("display", "none", "important");

      card.open = false;
    });
  }
}

/*
 * =========================================================
 * 🔒 حماية مخطط المبيعات التفاعلي
 * =========================================================
 *
 * المخطط وبطاقات Dashboard المبيعات:
 *
 * salesDashboardContent
 *
 * تظهر فقط:
 * - admin
 * - executive
 *
 * جميع حسابات المبيعات مخفية عنها بالكامل.
 * =========================================================
 */

function hideSalesInteractiveDashboard() {
  const dashboard = document.querySelector(".sales-executive-dashboard");

  if (dashboard) {
    dashboard.style.display = "none";
  }
}

/*
 * =========================================================
 * إظهار Dashboard المبيعات للإدارة فقط
 * =========================================================
 */

function applySalesDashboardPermissions(role, subsection = null) {
  const salesDashboard = document.querySelector(".sales-executive-dashboard");

  if (!salesDashboard) return;

  const isManagement = role === "admin" || role === "executive";

  if (isManagement) {
    /* الإدارة ترى Dashboard المبيعات */
    salesDashboard.style.display = "";
  } else {
    /*
     * جميع الحسابات غير الإدارية:
     * إخفاء Dashboard التفاعلي فقط
     *
     * ولا نخفي salesDashboardContent
     * لأن بداخله بطاقات وجداول المبيعات.
     */
    salesDashboard.style.display = "none";
  }
}

async function goToHomeByRole() {
  console.log("🏠 GO HOME BY ROLE");

  const role = window.currentUserRole;
  const subsection = window.currentUserSubsection;

  // Legal account home page

  if (role === "legal") {
    allowSectionNavigation("legal");
    return;
  }

  document.body.classList.remove("dr-legal-open");

  console.log("ROLE =", role);
  console.log("SUBSECTION =", subsection);

  if (!role) {
    console.error("❌ currentUserRole غير موجود");
    return;
  }

  /*
   * ==========================================
   * إخفاء جميع الأقسام أولاً
   * ==========================================
   */

  document.querySelectorAll(".section").forEach((section) => {
    section.style.display = "none";
  });

  /*
   * ==========================================
   * الرئيسية تظهر للجميع
   * ==========================================
   */

  const home = document.getElementById("home");

  if (home) {
    home.style.display = "block";
  }

  /* =====================================================
   📚 الأرشيف متاح لجميع الحسابات
===================================================== */

  const archive = document.getElementById("archive");
  const archiveMenu = document.getElementById("menu_archive");

  if (archive) {
    archive.style.display = "block";
  }

  if (archiveMenu) {
    archiveMenu.style.display = "block";
  }
  /*
   * ==========================================
   * ADMIN
   * ==========================================
   */

  if (role === "admin") {
    showAllSections();

    window.location.hash = "home";

    return;
  }

  /*
   * ==========================================
   * EXECUTIVE
   * ==========================================
   */

  if (role === "executive") {
    showAllSections();

    window.location.hash = "home";

    return;
  }

  /*
   * ==========================================
   * POWER
   * ==========================================
   */

  if (role === "power") {
    const power = document.getElementById("powerstation");
    const blackoil = document.getElementById("blackoil");

    if (power) {
      power.style.display = "block";
    }

    if (blackoil) {
      blackoil.style.display = "block";
    }

    window.location.hash = "home";

    return;
  }

  /*
   * ==========================================
   * SUGAR
   * ==========================================
   */

  if (role === "sugar") {
    const sugar = document.getElementById("sugar");

    if (sugar) {
      sugar.style.display = "block";
    }

    if (subsection) {
      applySubsectionPermissions("sugar", subsection);

      /* حساب إنتاج السكر */
      const sub = String(subsection).trim().toLowerCase();

      if (sub === "process" || sub === "sugar_process") {
        initializeSugarDashboard();
      }
    } else {
      /* حساب السكر الرئيسي */
      initializeSugarDashboard();
    }

    window.location.hash = "home";

    return;
  }

  /*
   * ==========================================
   * FLOUR
   * ==========================================
   */

  if (role === "flour") {
    if (subsection) {
      applySugarFlourSubsectionPermissions("flour", subsection);

      applySugarFlourSubsectionApprovalPermissions("flour", subsection);

      window.location.hash = "home";

      return;
    }
    const flour = document.getElementById("flour");

    if (flour) {
      flour.style.display = "block";
    }

    window.location.hash = "home";

    return;
  }

  /*
   * ==========================================
   * WATER FILTRATION
   * ==========================================
   */

  if (role === "waterfiltration") {
    const water = document.getElementById("waterfiltration");

    if (water) {
      water.style.display = "block";
    }

    window.location.hash = "home";

    return;
  }

  /*
   * ==========================================
   * OIL
   * ==========================================
   */

  if (role === "oil") {
    const oil = document.getElementById("oil");

    if (oil) {
      oil.style.display = "block";
    }

    /*
     * إذا كان الحساب فرعياً
     * نعيد تطبيق صلاحيات الفرع
     */

    if (subsection) {
      applySubsectionPermissions("oil", subsection);
    }

    window.location.hash = "home";

    return;
  }

  /*
   * ==========================================
   * FEED
   * ==========================================
   */

  if (role === "feed") {
    const feed = document.getElementById("feed");

    if (feed) {
      feed.style.display = "block";
    }

    /*
     * إذا كان الحساب فرعياً
     * نعيد تطبيق صلاحيات الفرع
     */

    if (subsection) {
      applySubsectionPermissions("feed", subsection);
    }

    window.location.hash = "home";

    return;
  }

  console.warn("⚠️ لم يتم تعريف صلاحيات العودة للرئيسية لهذا الدور:", role);

  window.location.hash = "home";
}

/* =========================================================
   🛢️ صلاحيات اعتماد مصنع الزيت
   يظهر لحساب الزيت فقط
   ========================================================= */

function applyOilDashboardPermissions(role) {
  console.log("🛢️ OIL APPROVAL PERMISSIONS:", role);

  /* -----------------------------------------------------
     زر اعتماد تقرير الزيت
     يظهر لحساب الزيت فقط
     ----------------------------------------------------- */

  const oilApproveArea = document.querySelector(".oil-approval-area");

  if (oilApproveArea) {
    oilApproveArea.style.display = role === "oil" ? "flex" : "none";
  }

  /* -----------------------------------------------------
     حماية إضافية لزر الاعتماد نفسه
     ----------------------------------------------------- */

  const oilApproveBtn = document.getElementById("OilBtn");

  if (oilApproveBtn) {
    oilApproveBtn.style.display = role === "oil" ? "inline-flex" : "none";
  }
}

function applySugarDashboardPermissions(role) {
  console.log("🍬 SUGAR DASHBOARD PERMISSIONS:", role);

  /* -----------------------------------------------------
       البيانات التفصيلية
       تظهر لحساب السكر فقط
       ----------------------------------------------------- */

  document.querySelectorAll('[data-sugar-only="true"]').forEach((el) => {
    if (role === "sugar") {
      el.style.display = "";
    } else {
      el.style.display = "none";
    }
  });

  /* -----------------------------------------------------
       زر اعتماد تقرير السكر
       يظهر لحساب السكر فقط
       ----------------------------------------------------- */

  const sugarApproveArea = document.querySelector(".sugar-approval-area");

  if (sugarApproveArea) {
    if (role === "sugar") {
      sugarApproveArea.style.display = "flex";
    } else {
      sugarApproveArea.style.display = "none";
    }
  }

  /* -----------------------------------------------------
       حماية إضافية لزر الاعتماد نفسه
       ----------------------------------------------------- */

  const sugarApproveBtn = document.getElementById("SugarBtn");

  if (sugarApproveBtn) {
    sugarApproveBtn.style.display = role === "sugar" ? "inline-flex" : "none";
  }
}
function applyApprovalPermissions(role) {
  /* =====================================================
       إخفاء جميع مناطق الاعتماد أولاً
       ===================================================== */

  const approvalAreas = [
    ".power-approval-area",
    ".flour-approval-area",
    ".sugar-approval-area",
    ".oil-approval-area",
    ".feed-approval-area",
    ".water-approval-area",
  ];

  approvalAreas.forEach((selector) => {
    const area = document.querySelector(selector);

    if (area) {
      area.style.display = "none";
    }
  });

  /* =====================================================
       إخفاء جميع أزرار الاعتماد أولاً
       ===================================================== */

  const approvalButtons = [
    "approvePowerBtn",
    "approveFlourBtn",
    "SugarBtn",
    "OilBtn",
    "approveFeedBtn",
    "approvewaterBtn",
  ];

  approvalButtons.forEach((id) => {
    const button = document.getElementById(id);

    if (button) {
      button.style.display = "none";
    }
  });

  /* =====================================================
       الطاقة
       ===================================================== */

  if (role === "power") {
    const area = document.querySelector(".power-approval-area");
    const button = document.getElementById("approvePowerBtn");

    if (area) area.style.display = "flex";
    if (button) button.style.display = "inline-flex";
  }

  /* =====================================================
       المطحنة
       ===================================================== */

  if (role === "flour") {
    const area = document.querySelector(".flour-approval-area");
    const button = document.getElementById("approveFlourBtn");

    if (area) area.style.display = "flex";
    if (button) button.style.display = "inline-flex";
  }

  /* =====================================================
       السكر
       ===================================================== */

  if (role === "sugar") {
    const area = document.querySelector(".sugar-approval-area");
    const button = document.getElementById("SugarBtn");

    if (area) area.style.display = "flex";
    if (button) button.style.display = "inline-flex";
  }

  /* =====================================================
       الزيت
       ===================================================== */

  if (role === "oil") {
    const area = document.querySelector(".oil-approval-area");
    const button = document.getElementById("OilBtn");

    if (area) area.style.display = "flex";
    if (button) button.style.display = "inline-flex";
  }

  /* =====================================================
       الأعلاف
       ===================================================== */

  if (role === "feed") {
    const area = document.querySelector(".feed-approval-area");
    const button = document.getElementById("approveFeedBtn");

    if (area) area.style.display = "flex";
    if (button) button.style.display = "inline-flex";
  }

  /* =====================================================
       التصفية
       يظهر لحساب التصفية فقط
       ===================================================== */

  if (role === "waterfiltration") {
    const area = document.querySelector(".water-approval-area");
    const button = document.getElementById("approvewaterBtn");

    if (area) area.style.display = "flex";
    if (button) button.style.display = "inline-flex";
  }

  /* =====================================================
   الإدارة لا ترى أزرار/مناطق الاعتماد
===================================================== */

  if (role === "admin" || role === "executive") {
    document
      .querySelectorAll(
        `
    .power-approval-area,
    .flour-approval-area,
    .sugar-approval-area,
    .oil-approval-area,
    .feed-approval-area,
    .water-approval-area,
    #feedProductionApprovalArea,
    #feedPremixApprovalArea,
    #feedRawStockApprovalArea,
    #oilProductionApprovalArea,
    #oilSalesApprovalArea,
    #sugarPackingApprovalArea,
    #flourPackingApprovalArea
  `,
      )
      .forEach((el) => {
        el.style.setProperty("display", "none", "important");
      });

    document
      .querySelectorAll(
        `
    #approvePowerBtn,
    #approveFlourBtn,
    #SugarBtn,
    #OilBtn,
    #approveFeedBtn,
    #approvewaterBtn,
    #approveFeedProductionBtn,
    #approveFeedPremixBtn,
    #approveFeedRawStockBtn,
    #approveOilProductionBtn,
    #approveOilSalesBtn,
    #approveSugarPackingBtn,
    #approveFlourPackingBtn
  `,
      )
      .forEach((btn) => {
        btn.style.setProperty("display", "none", "important");
      });
  }
}
async function applyPermissions() {
  console.log("applyPermissions started");

  // إخفاء الأقسام الحساسة فوراً وقبل الاتصال بـ Supabase
  document.querySelectorAll(".section").forEach((section) => {
    section.style.display = "none";
  });

  // إخفاء قوائم المصانع وأدوات الإدارة مؤقتاً
  const protectedElements = [
    "adminTools",
    "editModeBtn",
    "approvalsDashboard",
    "lateFieldsDashboard",
    "remindersBox",
    "menu_power",
    "menu_sugar",
    "menu_oil",
    "menu_flour",
    "menu_feed",
    "menu_waterfiltration",
    "menu_sales_marketing",
  ];

  protectedElements.forEach((id) => {
    const element = document.getElementById(id);
    if (element) {
      element.style.display = "none";
    }
  });

  const {
    data: { user },
  } = await supabaseClient.auth.getUser();

  if (!user) {
    window.location = "login.html";
    return;
  }

  const userEmail = user.email;
  if (!userEmail) {
    window.location = "login.html";
    return;
  }

  const { data, error } = await supabaseClient
    .from("users")
    .select("*")
    .eq("email", userEmail)
    .single();

  if (error || !data) {
    window.location = "login.html";
    return;
  }

  const role = data.role;

  const pushNotificationBtn = document.getElementById("pushNotificationBtn");

  if (pushNotificationBtn) {
    pushNotificationBtn.style.setProperty("display", "none", "important");
  }

  const subsection = data.subsection || null;

  window.currentUserRole = role;
  window.currentUserSubsection = subsection;
  window.dispatchEvent(new Event("oil-role-ready"));
  // ========================================
  // LEGAL AFFAIRS PERMISSIONS
  // ========================================

  window.currentLegalAccessLevel = null;

  const legalCandidate =
    role === "admin" ||
    role === "legal" ||
    (role === "executive" &&
      userEmail.toLowerCase() === "ali.helal@etihad.local");

  if (data.is_active === true && legalCandidate) {
    const { data: level, error: legalError } = await supabaseClient.rpc(
      "dr_legal_access_level",
    );

    if (
      !legalError &&
      ["management", "coordinator", "lawyer"].includes(level)
    ) {
      window.currentLegalAccessLevel = level;
    } else if (legalError) {
      console.error("LEGAL ACCESS ERROR:", legalError);
    }
  }

  const legalAccess = window.currentLegalAccessLevel !== null;

  document.body.classList.toggle("dr-legal-access", legalAccess);

  document.body.classList.toggle("dr-legal-user", role === "legal");

  document.body.classList.remove("dr-legal-open");

  const legalCurrentUser = document.getElementById("legalCurrentUser");

  if (legalCurrentUser) {
    const legalLabels = {
      management: "إدارة المصانع",
      coordinator: "المنسق القانوني",
      lawyer: "محامٍ",
    };

    legalCurrentUser.textContent = legalAccess
      ? `${data.name || userEmail} | ${legalLabels[window.currentLegalAccessLevel]}`
      : "";
  }

  if (role === "legal") {
    if (!legalAccess) {
      await goToLogin();
      return;
    }

    allowSectionNavigation("legal");

    return;
  }

  // LOGIN HISTORY - ADMIN PERMISSION

  const loginHistoryPanel = document.getElementById("loginHistoryPanel");

  if (loginHistoryPanel) {
    loginHistoryPanel.hidden = role !== "admin";
  }

  // صلاحيات تحرير ملاحظات الجودة
  QUALITY_FACTORIES.forEach((factory) => {
    const notes = document.getElementById(factory + "_quality_notes");

    const permitted = isQualitySubaccount(role, subsection) && role === factory;

    if (notes) notes.readOnly = !permitted;

    const uploadLabel = document.querySelector(
      'label[for="' + factory + '_quality_notes_image"]',
    );

    if (uploadLabel) {
      uploadLabel.style.display = permitted ? "" : "none";
    }
  });
  applySugarQualityFieldPermissions();
  applySalesDashboardPermissions(role, subsection);

  /* =========================================================
     🍬 صلاحيات Dashboard السكر
     ========================================================= */

  applySugarDashboardPermissions(role);

  console.log("ROLE =", role);
  console.log("SUBSECTION =", subsection);

  console.log("ROLE FROM DATABASE =", JSON.stringify(role));
  const adminTools = document.getElementById("adminTools");

  const editBtn = document.getElementById("editModeBtn");

  if (adminTools) {
    adminTools.style.display = "none";
  }

  if (editBtn) {
    editBtn.style.display = "none";
  }
  console.log("EMAIL =", userEmail);
  console.log("ROLE =", role);
  console.log(data);

  /* اخفاء جميع الأقسام أولاً */

  document.querySelectorAll(".section").forEach((section) => {
    section.style.display = "none";
  });

  document.getElementById("menu_power").style.display = "none";
  document.getElementById("menu_sugar").style.display = "none";
  document.getElementById("menu_oil").style.display = "none";
  document.getElementById("menu_flour").style.display = "none";
  document.getElementById("menu_feed").style.display = "none";
  document.getElementById("menu_waterfiltration").style.display = "none";
  document.getElementById("menu_archive").style.display = "none";

  /* =========================================================
   📚 الأرشيف متاح لجميع الحسابات
========================================================= */

  const globalArchiveMenu = document.getElementById("menu_archive");
  const globalArchiveSection = document.getElementById("archive");

  if (globalArchiveMenu) {
    globalArchiveMenu.style.display = "block";
  }

  if (globalArchiveSection) {
    globalArchiveSection.style.display = "block";
  }

  document.getElementById("menu_sales_marketing").style.display = "none";
  document.getElementById("approvalsDashboard").style.display = "none";

  document.getElementById("lateFieldsDashboard").style.display = "none";

  document.getElementById("remindersBox").style.display = "none";

  const buttons = document.querySelectorAll("button");

  buttons.forEach((btn) => {
    // إشعارات المدير: تظهر لحساب admin فقط
    if (btn.id === "pushNotificationBtn") {
      btn.style.setProperty(
        "display",
        role === "admin" ? "inline-flex" : "none",
        "important",
      );
      return;
    }

    if (
      btn.id === "approvewaterBtn" ||
      btn.id === "approvePowerBtn" ||
      btn.id === "approveFlourBtn" ||
      btn.id === "SugarBtn" ||
      btn.id === "OilBtn" ||
      btn.id === "approveFeedBtn"
    ) {
      return;
    }

    btn.style.display = "inline-block";
  });

  /* =========================================================
     صلاحيات الاعتماد الأساسية
     ========================================================= */

  applyApprovalPermissions(role);

  /* =========================================================
     صلاحيات الاعتماد الفرعية
     يجب أن تكون آخر شيء حتى لا يتم تجاوزها
     ========================================================= */

  applyFeedApprovalPermissions(role, subsection);

  applyOilSubsectionApprovalPermissions(role, subsection);

  applySugarFlourSubsectionApprovalPermissions(role, subsection);
  if (isQualitySubaccount(role, subsection)) {
    applyQualityAccountView(role);
    return;
  }

  /* =========================================================
   الحسابات الفرعية للسكر والطحين
========================================================= */

  if (subsection && (role === "sugar" || role === "flour")) {
    applySugarFlourSubsectionPermissions(role, subsection);

    return;
  }

  /* =========================================================
   الحسابات الفرعية للزيت والأعلاف
   ========================================================= */

  /* =========================================================
   الحسابات الفرعية للزيت والأعلاف
   ========================================================= */

  if (subsection && (role === "feed" || role === "oil")) {
    const normalizedSubsection = String(subsection).trim().toLowerCase();

    const isFeedSales =
      role === "feed" &&
      (normalizedSubsection === "sales" ||
        normalizedSubsection === "feed_sales" ||
        normalizedSubsection === "sales/feed_sales");

    const isOilSales =
      role === "oil" &&
      (normalizedSubsection === "sales" ||
        normalizedSubsection === "oil_sales" ||
        normalizedSubsection === "sales/oil_sales");

    console.log("FINAL SUBSECTION MODE:", {
      role,
      subsection,
      normalizedSubsection,
      isFeedSales,
      isOilSales,
    });

    /* =====================================================
     حساب المبيعات
     ===================================================== */

    if (isFeedSales || isOilSales) {
      /* الصفحة الرئيسية */
      const home = document.getElementById("home");

      if (home) {
        home.style.display = "block";
      }

      /* الأرشيف */
      const archive = document.getElementById("archive");

      if (archive) {
        archive.style.display = "block";
      }

      const archiveMenu = document.getElementById("menu_archive");

      if (archiveMenu) {
        archiveMenu.style.display = "block";
      }

      /* =====================================================
   صلاحيات خاصة بحساب مبيعات الزيت
   يرى بعض أقسام مصنع الزيت + المبيعات
===================================================== */

      if (isOilSales) {
        const oilSection = document.getElementById("oil");

        if (oilSection) {
          /* إظهار مصنع الزيت */
          oilSection.style.setProperty("display", "block", "important");

          /*
       إخفاء كل أقسام مصنع الزيت أولاً
       ثم نظهر فقط الأقسام المسموح بها
    */
          oilSection.querySelectorAll(":scope > details").forEach((detail) => {
            detail.style.display = "none";
            detail.open = false;
          });

          /* ---------------------------------------------
       1. موقف خطوط التعبئة
    --------------------------------------------- */

          const packing = document.getElementById("oilPackingDetails");

          if (packing) {
            packing.style.setProperty("display", "block", "important");

            packing.open = true;
          }

          /* ---------------------------------------------
       2. خطوط مصنع اللدائن
    --------------------------------------------- */

          const plastic = document.getElementById("oilPlasticDetails");

          if (plastic) {
            plastic.style.setProperty("display", "block", "important");

            plastic.open = true;
          }

          /* ---------------------------------------------
       3. ماكينات التجميع والسداد المعدني
    --------------------------------------------- */

          const assembly = document.getElementById("oilAssemblyDetails");

          if (assembly) {
            assembly.style.setProperty("display", "block", "important");

            assembly.open = true;
          }
        }
      } else {
        /* الحسابات الأخرى لا ترى مصنع الإنتاج */
        const factorySection = document.getElementById(role);

        if (factorySection) {
          factorySection.style.display = "none";
        }
      }

      /* قسم المبيعات */
      const salesMarketing = document.getElementById("salesMarketing");

      if (!salesMarketing) {
        console.error("SALES MARKETING NOT FOUND");
        return;
      }

      salesMarketing.style.setProperty("display", "block", "important");

      /* البطاقة المطلوبة */
      const targetId = isFeedSales ? "sales_feed" : "sales_oil";

      const target = document.getElementById(targetId);

      console.log("TARGET SALES CARD:", targetId, target);

      if (!target) {
        console.error("SALES CARD NOT FOUND:", targetId);
        return;
      }

      /* أخفِ كل بطاقات المبيعات */
      salesMarketing.querySelectorAll(".sales-product-card").forEach((card) => {
        card.style.setProperty("display", "none", "important");

        if (card.tagName === "DETAILS") {
          card.open = false;
        }
      });

      /* الحاوية القابلة للطي */
      const collapseContainer = document.getElementById(
        "salesDashboardContent",
      );

      /*
       الحاوية التنفيذية القديمة لن تظهر
       للحساب الفرعي
    */
      if (collapseContainer) {
        collapseContainer.style.setProperty("display", "none", "important");
      }

      /* أنشئ حاوية مستقلة للجدول */
      let standalone = document.getElementById("salesSubsectionStandalone");

      if (!standalone) {
        standalone = document.createElement("div");

        standalone.id = "salesSubsectionStandalone";

        standalone.className = "sales-dashboard-content";

        standalone.style.setProperty("display", "grid", "important");

        standalone.style.setProperty("width", "100%", "important");

        standalone.style.setProperty("height", "auto", "important");

        standalone.style.setProperty("max-height", "none", "important");

        standalone.style.setProperty("overflow", "visible", "important");

        standalone.style.setProperty("opacity", "1", "important");

        const header = salesMarketing.querySelector(".sales-command-header");

        if (header) {
          header.insertAdjacentElement("afterend", standalone);
        } else {
          salesMarketing.appendChild(standalone);
        }
      }

      /* انقل الجدول خارج الحاوية القابلة للطي */
      standalone.appendChild(target);

      /* أظهر الجدول */
      target.style.setProperty("display", "block", "important");

      target.style.setProperty("visibility", "visible", "important");

      target.style.setProperty("opacity", "1", "important");

      target.style.setProperty("height", "auto", "important");

      target.style.setProperty("max-height", "none", "important");

      target.style.setProperty("overflow", "visible", "important");

      target.open = true;

      window.location.hash = "salesMarketing";

      console.log("✅ SALES TABLE MOVED OUTSIDE COLLAPSE:", targetId);

      return;
    }

    /* =====================================================
     بقية الحسابات الفرعية
     ===================================================== */

    document.getElementById("menu_archive").style.display = "block";

    document.getElementById("archive").style.display = "block";

    document.getElementById("home").style.display = "block";

    document.getElementById(role).style.display = "block";

    document.getElementById("menu_sales_marketing").style.display = "none";

    applySubsectionPermissions(role, subsection);

    console.log("SUBSECTION MODE ACTIVE:", role, subsection);

    return;
  }

  if (role === "power") {
    const salesMarketing = document.getElementById("salesMarketing");
    const home = document.getElementById("home");
    const powerstation = document.getElementById("powerstation");
    const blackoil = document.getElementById("blackoil");

    const menuPower = document.getElementById("menu_power");
    const menuArchive = document.getElementById("menu_archive");
    const archive = document.getElementById("archive");

    const darkModeBtn = document.getElementById("darkModeBtn");

    const printBtn = document.querySelector("button[onclick='window.print()']");

    const loginBtn = document.querySelector("button[onclick='goToLogin()']");

    if (salesMarketing) {
      salesMarketing.style.display = "none";
    }

    if (home) {
      home.style.display = "block";
    }

    if (powerstation) {
      powerstation.style.display = "block";
    }

    if (blackoil) {
      blackoil.style.display = "block";
    }

    if (menuPower) {
      menuPower.style.display = "block";
    }

    if (menuArchive) {
      menuArchive.style.display = "block";
    }

    if (archive) {
      archive.style.display = "block";
    }

    if (darkModeBtn) {
      darkModeBtn.style.display = "inline-block";
    }

    if (printBtn) {
      printBtn.style.display = "inline-block";
    }

    if (loginBtn) {
      loginBtn.style.display = "inline-block";
    }

    window.location.hash = "powerstation";

    return;
  }

  if (role === "executive") {
    applyExecutiveMode();
    document.getElementById("menu_archive").style.display = "block";
    window.location.hash = "home";

    return;
  }

  /* صلاحيات الإدارة */

  if (role === "admin") {
    applyReadOnlyMode();

    showAllMenus();

    showAdminTools();

    const pushNotificationBtn = document.getElementById("pushNotificationBtn");

    if (pushNotificationBtn) {
      pushNotificationBtn.style.setProperty(
        "display",
        "inline-flex",
        "important",
      );
    }

    document.getElementById("adminTools").style.display = "block";

    document.getElementById("editModeBtn").style.display = "inline-block";

    document.getElementById("approvalsDashboard").style.display = "block";

    document.getElementById("lateFieldsDashboard").style.display = "block";

    document.getElementById("remindersBox").style.display = "block";
    document.getElementById("menu_waterfiltration").style.display = "block";
    document.getElementById("menu_power").style.display = "block";
    document.getElementById("menu_sugar").style.display = "block";
    document.getElementById("menu_oil").style.display = "block";
    document.getElementById("menu_flour").style.display = "block";
    document.getElementById("menu_feed").style.display = "block";
    document.getElementById("menu_waterfiltration").style.display = "block";
    document.getElementById("menu_archive").style.display = "block";
    document.getElementById("menu_sales_marketing").style.display = "block";

    document.querySelectorAll(".section").forEach((section) => {
      section.style.display = "block";
    });

    applySugarDashboardPermissions(role);

    const refineryProductFilter = document.getElementById(
      "refineryCumulativeProduct",
    );

    if (refineryProductFilter) {
      refineryProductFilter.disabled = false;
    }

    window.location.hash = "home";

    return;
  }

  /* مدير السكر */

  if (role === "sugar") {
    document.getElementById("menu_sugar").style.display = "block";
    document.getElementById("menu_archive").style.display = "block";
    document.getElementById("archive").style.display = "block";
    document.getElementById("home").style.display = "block";
    document.getElementById("sugar").style.display = "block";

    /* =====================================================
   لوحة مؤشرات السكر تبدأ مطوية
===================================================== */

    const sugarDashboard = document.getElementById("sugarDashboardContent");

    if (sugarDashboard) {
      sugarDashboard.classList.add("collapsed");

      const sugarDashboardHeader = document.getElementById(
        "sugarDashboardHeader",
      );

      if (sugarDashboardHeader) {
        sugarDashboardHeader.classList.add("collapsed");

        sugarDashboardHeader.setAttribute("aria-expanded", "false");
      }
    }

    let salesSugar = document.getElementById("sales_sugar");
    if (salesSugar) {
      salesSugar.style.display = "block";
    }

    let salesOil = document.getElementById("sales_oil");
    if (salesOil) {
      salesOil.style.display = "none";
    }

    let salesFlour = document.getElementById("sales_flour");
    if (salesFlour) {
      salesFlour.style.display = "none";
    }

    let salesFeed = document.getElementById("sales_feed");
    if (salesFeed) {
      salesFeed.style.display = "none";
    }
  }

  /* مدير الزيت */

  if (role === "oil") {
    document.getElementById("menu_oil").style.display = "block";
    document.getElementById("menu_archive").style.display = "block";
    document.getElementById("archive").style.display = "block";
    document.getElementById("home").style.display = "block";
    document.getElementById("oil").style.display = "block";

    let salesOil = document.getElementById("sales_oil");
    if (salesOil) {
      salesOil.style.display = "block";
    }

    let salesSugar = document.getElementById("sales_sugar");
    if (salesSugar) {
      salesSugar.style.display = "none";
    }

    let salesFlour = document.getElementById("sales_flour");
    if (salesFlour) {
      salesFlour.style.display = "none";
    }

    let salesFeed = document.getElementById("sales_feed");
    if (salesFeed) {
      salesFeed.style.display = "none";
    }
  }

  /* مدير الطحين */

  if (role === "flour") {
    document.getElementById("menu_flour").style.display = "block";
    document.getElementById("menu_archive").style.display = "block";
    document.getElementById("archive").style.display = "block";
    document.getElementById("home").style.display = "block";
    document.getElementById("flour").style.display = "block";

    let salesFlour = document.getElementById("sales_flour");
    if (salesFlour) {
      salesFlour.style.display = "block";
    }

    let salesSugar = document.getElementById("sales_sugar");
    if (salesSugar) {
      salesSugar.style.display = "none";
    }

    let salesOil = document.getElementById("sales_oil");
    if (salesOil) {
      salesOil.style.display = "none";
    }

    let salesFeed = document.getElementById("sales_feed");
    if (salesFeed) {
      salesFeed.style.display = "none";
    }
  }

  /* مدير الأعلاف */

  if (role === "feed") {
    document.getElementById("menu_feed").style.display = "block";
    document.getElementById("menu_archive").style.display = "block";
    document.getElementById("archive").style.display = "block";
    document.getElementById("home").style.display = "block";
    document.getElementById("feed").style.display = "block";

    let salesFeed = document.getElementById("sales_feed");
    if (salesFeed) {
      salesFeed.style.display = "block";
    }

    let salesSugar = document.getElementById("sales_sugar");
    if (salesSugar) {
      salesSugar.style.display = "none";
    }

    let salesOil = document.getElementById("sales_oil");
    if (salesOil) {
      salesOil.style.display = "none";
    }

    let salesFlour = document.getElementById("sales_flour");
    if (salesFlour) {
      salesFlour.style.display = "none";
    }
  }

  /* مسؤول محطات التصفية */

  if (role === "waterfiltration") {
    console.log("ROLE WATERFILTRATION");

    console.log(document.getElementById("waterfiltration"));
    document.getElementById("home").style.display = "block";
    document.getElementById("waterfiltration").style.display = "block";
    document.getElementById("salesMarketing").style.display = "none";
    document.getElementById("menu_archive").style.display = "block";
    document.getElementById("archive").style.display = "block";
    document.getElementById("menu_waterfiltration").style.display = "block";
    document.getElementById("darkModeBtn").style.display = "inline-block";
    document.querySelector("button[onclick='window.print()']").style.display =
      "inline-block";

    document.querySelector("button[onclick='goToLogin()']").style.display =
      "inline-block";

    window.location.hash = "waterfiltration";

    return;
  }
}

function applyFeedApprovalPermissions(role, subsection = null) {
  const factoryArea = document.querySelector(".feed-only-area");

  const factoryButton = document.getElementById("approveFeedBtn");

  const feedProductionArea = document.getElementById(
    "feedProductionApprovalArea",
  );

  const feedPremixArea = document.getElementById("feedPremixApprovalArea");

  const feedRawStockArea = document.getElementById("feedRawStockApprovalArea");

  /* -----------------------------------------
       إخفاء أزرار الاعتماد الفرعية أولاً
       ----------------------------------------- */

  if (feedProductionArea) {
    feedProductionArea.style.display = "none";
  }

  if (feedPremixArea) {
    feedPremixArea.style.display = "none";
  }

  if (feedRawStockArea) {
    feedRawStockArea.style.display = "none";
  }

  /* -----------------------------------------
       زر اعتماد المصنع الكامل
       يظهر فقط للحساب الرئيسي
       ----------------------------------------- */

  const isMainFeedAccount = role === "feed" && !subsection;

  if (factoryArea) {
    factoryArea.style.display = isMainFeedAccount ? "flex" : "none";
  }

  if (factoryButton) {
    factoryButton.style.display = isMainFeedAccount ? "inline-flex" : "none";
  }

  /* -----------------------------------------
       حساب إنتاج الأعلاف
       ----------------------------------------- */

  if (
    role === "feed" &&
    (subsection === "production" || subsection === "feed_production")
  ) {
    if (feedProductionArea) {
      feedProductionArea.style.display = "flex";
    }

    return;
  }

  /* -----------------------------------------
       حساب البريمكس
       ----------------------------------------- */

  if (
    role === "feed" &&
    (subsection === "premix" || subsection === "feed_premix")
  ) {
    if (feedPremixArea) {
      feedPremixArea.style.display = "flex";
    }

    return;
  }

  if (
    role === "feed" &&
    (subsection === "raw_stock" || subsection === "feed_raw_stock")
  ) {
    if (feedRawStockArea) {
      feedRawStockArea.style.display = "flex";
    }

    return;
  }
}

function applyOilSubsectionApprovalPermissions(role, subsection = null) {
  const factoryArea = document.querySelector(".oil-approval-area");

  const factoryButton = document.getElementById("OilBtn");

  const oilProductionArea = document.getElementById(
    "oilProductionApprovalArea",
  );

  const oilSalesApprovalArea = document.getElementById("oilSalesApprovalArea");

  /* -----------------------------------------
       إخفاء زر الاعتماد الفرعي أولاً
       ----------------------------------------- */

  if (oilProductionArea) {
    oilProductionArea.style.display = "none";
  }

  if (oilSalesApprovalArea) {
    oilSalesApprovalArea.style.display = "none";
  }

  /* -----------------------------------------
       زر المصنع الكامل
       للحساب الرئيسي فقط
       ----------------------------------------- */

  const isMainOilAccount = role === "oil" && !subsection;

  if (factoryArea) {
    factoryArea.style.display = isMainOilAccount ? "flex" : "none";
  }

  if (factoryButton) {
    factoryButton.style.display = isMainOilAccount ? "inline-flex" : "none";
  }

  /* -----------------------------------------
   حساب مبيعات الزيت
   ----------------------------------------- */

  if (
    role === "oil" &&
    (subsection === "sales" ||
      subsection === "oil_sales" ||
      subsection === "sales/oil_sales")
  ) {
    if (oilSalesApprovalArea) {
      oilSalesApprovalArea.style.display = "flex";
    }

    return;
  }

  /* -----------------------------------------
       حساب إنتاج الزيت
       ----------------------------------------- */

  if (
    role === "oil" &&
    (subsection === "production" || subsection === "oil_production")
  ) {
    if (oilProductionArea) {
      oilProductionArea.style.display = "flex";
    }

    return;
  }
}

function applySugarFlourSubsectionApprovalPermissions(role, subsection = null) {
  const sugarPackingArea = document.getElementById("sugarPackingApprovalArea");

  const flourPackingArea = document.getElementById("flourPackingApprovalArea");

  /* إخفاء الزرين أولاً */

  if (sugarPackingArea) {
    sugarPackingArea.style.display = "none";
  }

  if (flourPackingArea) {
    flourPackingArea.style.display = "none";
  }

  /* Sugar Sales → اعتماد التعبئة */

  if (role === "sugar" && subsection === "sugar_sales") {
    if (sugarPackingArea) {
      sugarPackingArea.style.display = "flex";
    }

    return;
  }

  /* Flour Sales → اعتماد التعبئة */

  if (role === "flour" && subsection === "flour_sales") {
    if (flourPackingArea) {
      flourPackingArea.style.display = "flex";
    }

    return;
  }
}

function resetHistoricalApprovalButton(button, text) {
  if (!button) return;

  button.disabled = false;
  button.style.display = "inline-flex";
  button.style.cursor = "pointer";
  button.style.opacity = "1";
  button.style.background = "";
  button.innerHTML = text;
}

/* =========================================================
   🔄 إعادة تفعيل اعتماد التقرير السابق بعد تعديله
========================================================= */

function refreshHistoricalApprovalUI(affectedApprovals = []) {
  const role = String(window.currentUserRole || "")
    .trim()
    .toLowerCase();

  const subsection = String(window.currentUserSubsection || "")
    .trim()
    .toLowerCase();

  /* الإدارة والتنفيذي لا يعرض لهما اعتماد التقرير */
  if (role === "admin" || role === "executive") {
    return;
  }

  /* ---------------------------------------------------------
     أولاً: إخفاء جميع مناطق وأزرار الاعتماد
  --------------------------------------------------------- */

  const approvalAreas = [
    ".power-approval-area",
    ".flour-approval-area",
    ".sugar-approval-area",
    ".oil-approval-area",
    ".feed-approval-area",
    ".water-approval-area",

    "#feedProductionApprovalArea",
    "#feedPremixApprovalArea",
    "#feedRawStockApprovalArea",
    "#oilProductionApprovalArea",
    "#oilSalesApprovalArea",
    "#sugarPackingApprovalArea",
    "#flourPackingApprovalArea",
  ];

  approvalAreas.forEach((selector) => {
    document.querySelectorAll(selector).forEach((el) => {
      el.style.display = "none";
    });
  });

  /* ---------------------------------------------------------
     أزرار الاعتماد
  --------------------------------------------------------- */

  const approvalButtons = [
    "approvePowerBtn",
    "approveFlourBtn",
    "SugarBtn",
    "OilBtn",
    "approveFeedBtn",
    "approvewaterBtn",

    "approveFeedProductionBtn",
    "approveFeedPremixBtn",
    "approveFeedRawStockBtn",
    "approveOilProductionBtn",
    "approveOilSalesBtn",
    "approveSugarPackingBtn",
    "approveFlourPackingBtn",
  ];

  approvalButtons.forEach((id) => {
    const btn = document.getElementById(id);

    if (!btn) return;

    btn.style.display = "none";
    btn.disabled = false;
    btn.style.cursor = "pointer";
    btn.style.opacity = "1";
  });

  /* ---------------------------------------------------------
     إذا لم نرسل affectedApprovals،
     نستخدم دور المستخدم الحالي
  --------------------------------------------------------- */

  let approvals = Array.isArray(affectedApprovals)
    ? affectedApprovals.map((x) =>
        String(x || "")
          .trim()
          .toLowerCase(),
      )
    : [];

  if (!approvals.length) {
    if (role === "power") {
      approvals = ["powerstation"];
    } else if (role === "oil" && !subsection) {
      approvals = ["oil"];
    } else if (role === "flour" && !subsection) {
      approvals = ["flour"];
    } else if (role === "sugar" && !subsection) {
      approvals = ["sugar"];
    } else if (role === "feed" && !subsection) {
      approvals = ["feed"];
    } else if (role === "waterfiltration") {
      approvals = ["waterfiltration"];
    } else if (
      role === "oil" &&
      (subsection === "production" || subsection === "oil_production")
    ) {
      approvals = ["oil_production"];
    } else if (
      role === "oil" &&
      (subsection === "sales" ||
        subsection === "oil_sales" ||
        subsection === "sales/oil_sales")
    ) {
      approvals = ["oil_sales"];
    } else if (
      role === "feed" &&
      (subsection === "production" || subsection === "feed_production")
    ) {
      approvals = ["feed_production"];
    } else if (
      role === "feed" &&
      (subsection === "premix" || subsection === "feed_premix")
    ) {
      approvals = ["feed_premix"];
    } else if (role === "sugar" && subsection === "sugar_sales") {
      approvals = ["sugar_packing"];
    } else if (role === "flour" && subsection === "flour_sales") {
      approvals = ["flour_packing"];
    }
  }

  /* ---------------------------------------------------------
     إعادة إظهار الزر المتأثر فقط
  --------------------------------------------------------- */

  approvals.forEach((approval) => {
    switch (approval) {
      case "powerstation": {
        const area = document.querySelector(".power-approval-area");
        const btn = document.getElementById("approvePowerBtn");

        if (area) area.style.display = "flex";

        resetHistoricalApprovalButton(
          btn,
          "<span>✓</span><span>اعتماد القسم</span>",
        );

        break;
      }

      case "oil": {
        const area = document.querySelector(
          ".oil-approval-area:not(#oilSalesApprovalArea)",
        );
        const btn = document.getElementById("OilBtn");

        if (area) area.style.display = "flex";

        resetHistoricalApprovalButton(btn, "✓ اعتماد تقرير الزيت");

        break;
      }

      case "flour": {
        const area = document.querySelector(
          ".flour-approval-area:not(#flourPackingApprovalArea)",
        );
        const btn = document.getElementById("approveFlourBtn");

        if (area) area.style.display = "flex";

        resetHistoricalApprovalButton(btn, "✓ اعتماد تقرير الطحين");

        break;
      }

      case "sugar": {
        const area = document.querySelector(
          ".sugar-approval-area.sugar-only-area",
        );
        const btn = document.getElementById("SugarBtn");

        if (area) area.style.display = "flex";

        resetHistoricalApprovalButton(btn, "✓ اعتماد تقرير السكر");

        break;
      }

      case "feed": {
        const area = document.querySelector(".feed-only-area");
        const btn = document.getElementById("approveFeedBtn");

        if (area) area.style.display = "flex";

        resetHistoricalApprovalButton(btn, "✓ اعتماد تقرير الأعلاف");

        break;
      }
      case "feed_raw_stock": {
        const area = document.getElementById("feedRawStockApprovalArea");

        const btn = document.getElementById("approveFeedRawStockBtn");

        if (area) {
          area.style.display = "flex";
        }

        resetHistoricalApprovalButton(btn, "✓ اعتماد أرصدة المواد الخام");

        break;
      }

      case "waterfiltration": {
        const area = document.querySelector(".water-approval-area");
        const btn = document.getElementById("approvewaterBtn");

        if (area) area.style.display = "flex";

        resetHistoricalApprovalButton(btn, "✅ اعتماد قسم التصفية");

        break;
      }

      case "feed_production": {
        const area = document.getElementById("feedProductionApprovalArea");
        const btn = document.getElementById("approveFeedProductionBtn");
        if (area) area.style.display = "flex";
        resetHistoricalApprovalButton(btn, "✓ اعتماد إنتاج الأعلاف");

        break;
      }

      case "feed_premix": {
        const area = document.getElementById("feedPremixApprovalArea");
        const btn = document.getElementById("approveFeedPremixBtn");
        if (area) area.style.display = "flex";
        resetHistoricalApprovalButton(btn, "✓ اعتماد تقرير البريمكس");

        break;
      }

      case "oil_production": {
        const area = document.getElementById("oilProductionApprovalArea");
        const btn = document.querySelector(
          '[data-subsection-approval="oil_production"]',
        );
        if (area) area.style.display = "flex";
        resetHistoricalApprovalButton(btn, "✓ اعتماد إنتاج الزيت");

        break;
      }

      case "oil_sales": {
        const area = document.getElementById("oilSalesApprovalArea");
        const btn = document.getElementById("approveOilSalesBtn");
        if (area) area.style.display = "flex";
        resetHistoricalApprovalButton(btn, "✓ اعتماد مبيعات الزيت");

        break;
      }

      case "sugar_packing": {
        const area = document.getElementById("sugarPackingApprovalArea");
        const btn = document.getElementById("approveSugarPackingBtn");
        if (area) area.style.display = "flex";
        resetHistoricalApprovalButton(btn, "✓ اعتماد تعبئة السكر");

        break;
      }

      case "flour_packing": {
        const area = document.getElementById("flourPackingApprovalArea");
        const btn = document.getElementById("approveFlourPackingBtn");
        if (area) area.style.display = "flex";
        resetHistoricalApprovalButton(btn, "✓ اعتماد تعبئة الطحين");

        break;
      }
    }
  });

  console.log("🔄 HISTORICAL APPROVAL UI REFRESHED:", approvals);
}

window.refreshHistoricalApprovalUI = refreshHistoricalApprovalUI;

function showOnlySection(sectionId) {
  // Handle legal navigation separately

  if (sectionId === "legal" || window.currentUserRole === "legal") {
    allowSectionNavigation(sectionId);
    return false;
  }

  const role = String(window.currentUserRole || "")
    .trim()
    .toLowerCase();

  const subsection = String(window.currentUserSubsection || "")
    .trim()
    .toLowerCase();
  if (isQualitySubaccount(role, subsection)) {
    applyQualityAccountView(role);
    return false;
  }

  console.log("SIDEBAR NAVIGATION:", {
    role,
    subsection,
    requestedSection: sectionId,
  });

  /* =====================================================
     الإدارة والتنفيذي
     يسمح لهما بكل شيء
  ===================================================== */

  if (role === "admin" || role === "executive") {
    allowSectionNavigation(sectionId);
    return false;
  }

  /* =====================================================
     تحديد الأقسام المسموح بها
  ===================================================== */

  let allowedSections = ["home", "archive"];

  /* =====================================================
     مدير السكر
  ===================================================== */

  if (role === "sugar") {
    allowedSections.push("sugar");
  } else if (role === "oil" && !subsection) {
    /* =====================================================
     مدير الزيت الرئيسي
  ===================================================== */
    allowedSections.push("oil");
  } else if (role === "flour") {
    /* =====================================================
     مدير الطحين
  ===================================================== */
    allowedSections.push("flour");
  } else if (role === "feed") {
    /* =====================================================
     مدير الأعلاف
  ===================================================== */
    allowedSections.push("feed");
  } else if (role === "power") {
    /* =====================================================
     محطة الطاقة
  ===================================================== */
    allowedSections.push("powerstation", "blackoil");
  } else if (role === "waterfiltration") {
    /* =====================================================
     محطات التصفية
  ===================================================== */
    allowedSections.push("waterfiltration");
  }

  /* =====================================================
     مبيعات الأعلاف
  ===================================================== */

  if (
    role === "feed" &&
    (subsection === "sales" ||
      subsection === "feed_sales" ||
      subsection === "sales/feed_sales")
  ) {
    allowedSections = ["home", "archive", "salesMarketing"];
  }

  /* =====================================================
     مبيعات الزيت

     يستطيع الوصول إلى:
     - مصنع الزيت
     - قسم المبيعات
  ===================================================== */

  if (
    role === "oil" &&
    (subsection === "sales" ||
      subsection === "oil_sales" ||
      subsection === "sales/oil_sales")
  ) {
    allowedSections = ["home", "archive", "oil", "salesMarketing"];
  }

  /* =====================================================
   مبيعات السكر
===================================================== */

  if (role === "sugar" && subsection === "sugar_sales") {
    allowedSections = ["home", "archive", "sugar", "salesMarketing"];
  }

  /* =====================================================
   إنتاج السكر
===================================================== */

  if (role === "sugar" && subsection === "sugar_process") {
    allowedSections = ["home", "archive", "sugar"];
  }

  /* =====================================================
   مبيعات الطحين
===================================================== */

  if (role === "flour" && subsection === "flour_sales") {
    allowedSections = ["home", "archive", "flour", "salesMarketing"];
  }

  /* =====================================================
   إنتاج الطحين
===================================================== */

  if (role === "flour" && subsection === "flour_production") {
    allowedSections = ["home", "archive", "flour"];
  }

  /* =====================================================
     التحقق النهائي
  ===================================================== */

  if (!allowedSections.includes(sectionId)) {
    console.warn("🚫 NAVIGATION BLOCKED:", {
      role,
      subsection,
      requestedSection: sectionId,
      allowedSections,
    });

    /*
       إعادة الحساب إلى الصفحة المسموحة
    */

    goToHomeByRole();

    return false;
  }

  /* =====================================================
     التنقل المسموح
  ===================================================== */

  allowSectionNavigation(sectionId);

  return false;
}

/* =========================================================
   تنفيذ التنقل بعد التأكد من الصلاحية
========================================================= */

function allowSectionNavigation(sectionId) {
  // Legal navigation access guard

  if (window.currentUserRole === "legal") {
    sectionId = "legal";
  }

  if (
    sectionId === "legal" &&
    !document.body.classList.contains("dr-legal-access")
  ) {
    console.warn("Legal navigation denied");
    return;
  }

  document.body.classList.toggle("dr-legal-open", sectionId === "legal");

  if (isQualitySubaccount()) {
    applyQualityAccountView(window.currentUserRole);
    return;
  }
  /* إخفاء جميع الأقسام */
  document.querySelectorAll(".section").forEach((section) => {
    section.style.display = "none";
  });

  const target = document.getElementById(sectionId);

  if (target) {
    target.style.display = "block";

    if (
      target.animate &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      target.animate(
        [
          {
            opacity: 0.75,
          },
          {
            opacity: 1,
          },
        ],
        {
          duration: 180,
          easing: "ease-out",
        },
      );
    }
  }

  /* =====================================================
     تحديث الزر النشط
  ===================================================== */

  document.querySelectorAll(".sidebar-menu-item").forEach((item) => {
    item.classList.remove("active");
  });

  let activeMenu = document.getElementById("menu_" + sectionId);

  if (sectionId === "salesMarketing") {
    activeMenu = document.getElementById("menu_sales_marketing");
  }

  if (activeMenu) {
    activeMenu.classList.add("active");
  }

  /* =====================================================
     الرابط
  ===================================================== */

  window.location.hash = sectionId;

  /* =====================================================
     أعلى الصفحة
  ===================================================== */

  window.scrollTo({
    top: 0,
    behavior: "instant",
  });
}

function showAllSections() {
  document.querySelectorAll(".section").forEach((section) => {
    section.style.display = "block";
  });

  window.location.hash = "home";

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

let remindersLoading = false;

async function loadReminders() {
  if (remindersLoading) return;

  remindersLoading = true;

  try {
    // جميع حاويات التذكيرات
    const reminderTargets = [
      "sugar",
      "oil",
      "flour",
      "feed",
      "waterfiltration",
      "power",
      "sales-oil",
      "sales-feed",
      "sales-sugar",
      "sales-flour",
    ];

    const containers = {};
    const groups = {};

    // العثور على الحاويات الموجودة في الصفحة
    reminderTargets.forEach((target) => {
      const container = document.getElementById(`reminders-${target}`);

      if (container) {
        containers[target] = container;
      }
    });

    // التحقق من المستخدم الحالي
    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    // السماح للأدمن فقط
    const { data: userInfo, error: userError } = await supabaseClient
      .from("users")
      .select("role")
      .eq("email", user.email)
      .single();

    if (userError || userInfo?.role !== "admin") return;

    // جلب الحسابات التي لديها أرقام هاتف
    const { data: users, error } = await supabaseClient
      .from("users")
      .select("email, name, role, subsection, phone")
      .not("phone", "is", null)
      .neq("role", "admin")
      .order("name", { ascending: true });

    if (error) {
      console.error("LOAD WHATSAPP USERS ERROR:", error);
      return;
    }

    // تجهيز مجموعات التذكيرات
    reminderTargets.forEach((target) => {
      const container = containers[target];

      if (!container) return;

      container.innerHTML = "";
      container.hidden = false;

      const group = document.createElement("div");
      group.className = "reminders-group";

      container.appendChild(group);

      groups[target] = group;
    });

    // توزيع الحسابات على المصانع وأقسام المبيعات
    (users || []).forEach((userData) => {
      const role = String(userData.role || "")
        .trim()
        .toLowerCase();

      const subsection = String(userData.subsection || "")
        .trim()
        .toLowerCase();
      let target = role;

      // حسابات مبيعات الزيت
      if (
        role === "oil" &&
        ["sales", "oil_sales", "sales/oil_sales"].includes(subsection)
      ) {
        target = "sales-oil";
      }

      // حسابات مبيعات الأعلاف
      else if (
        role === "feed" &&
        ["sales", "feed_sales", "sales/feed_sales"].includes(subsection)
      ) {
        target = "sales-feed";
      }

      // حسابات مبيعات السكر
      else if (
        role === "sugar" &&
        ["sales", "sugar_sales", "sales/sugar_sales"].includes(subsection)
      ) {
        target = "sales-sugar";
      }

      // حسابات مبيعات الطحين
      else if (
        role === "flour" &&
        ["sales", "flour_sales", "sales/flour_sales"].includes(subsection)
      ) {
        target = "sales-flour";
      }
      const group = groups[target];

      if (!group) return;

      const phone = String(userData.phone || "").replace(/\D/g, "");

      if (!phone) return;

      const button = document.createElement("button");

      button.type = "button";
      button.className = "reminders-whatsapp-btn";

      const icon = document.createElement("span");
      icon.className = "wa-icon";
      icon.textContent = "💬";

      const name = document.createElement("span");
      name.textContent = userData.name || userData.email || "مستخدم";

      button.append(icon, name);

      button.addEventListener("click", (event) => {
        event.stopPropagation();

        const message = encodeURIComponent("تذكير بتحديث التقرير اليومي");

        window.open(
          `https://wa.me/${phone}?text=${message}`,
          "_blank",
          "noopener,noreferrer",
        );
      });

      group.appendChild(button);
    });

    // إظهار رسالة عند عدم وجود حسابات في القسم
    reminderTargets.forEach((target) => {
      const container = containers[target];
      const group = groups[target];

      if (!container) return;

      if (!group || !group.hasChildNodes()) {
        container.innerHTML =
          '<div class="reminders-empty">لا توجد حسابات تحتوي على أرقام هاتف</div>';
      }
    });
  } catch (error) {
    console.error("LOAD REMINDERS ERROR:", error);
  } finally {
    remindersLoading = false;
  }
}

async function loadApprovalsDashboard() {
  const reportDate = document.getElementById("reportDateKey")?.value;

  if (!reportDate) return;

  const box = document.getElementById("approvalsDashboard");

  if (!box) return;

  box.innerHTML = "";

  const factories = [
    {
      role: "sugar",
      name: "السكر",
    },

    {
      role: "oil",
      name: "الزيت",
    },

    {
      role: "flour",
      name: "الطحين",
    },

    {
      role: "feed",
      name: "الأعلاف",
    },

    {
      role: "waterfiltration",
      name: "محطات التصفية والمعالجة",
    },
  ];

  let html = "";

  let approvedCount = 0;

  for (const factory of factories) {
    const { data } = await supabaseClient
      .from("section_approvals")
      .select("*")
      .eq("report_date", reportDate)
      .eq("section_name", factory.role);

    if (data && data.length > 0) {
      approvedCount++;

      html += `
<div style="
color:green;
font-weight:bold;
margin:5px;
">

🟢 ${factory.name}
معتمد

</div>
`;
    } else {
      html += `
<div style="
color:red;
font-weight:bold;
margin:5px;
">

🔴 ${factory.name}
غير معتمد

</div>
`;
    }
  }

  html += `
<hr>

<b>

المعتمد:

${approvedCount}

من

5

</b>
`;

  document.getElementById("approvalStatusList").innerHTML = html;
}
async function refreshAdminTools() {
  await loadApprovalsDashboard();

  await loadReminders();
}

async function goToLogin() {
  await supabaseClient.auth.signOut();

  window.location = "login.html";
}

console.log("showNotification loaded");

function showNotification(message, type = "success") {
  const icons = {
    success: "✅",
    error: "❌",
    warning: "⚠️",
    info: "ℹ️",
  };

  const container = document.getElementById("notification-container");

  const notification = document.createElement("div");

  notification.className = `notification ${type}`;

  notification.innerHTML = `
    <div class="icon">${icons[type] || "ℹ️"}</div>

    <div class="message">${message}</div>

    <button class="close-btn">&times;</button>

    <div class="progress"></div>
`;

  container.appendChild(notification);

  const closeBtn = notification.querySelector(".close-btn");

  closeBtn.onclick = () => {
    notification.classList.add("hide");

    setTimeout(() => {
      notification.remove();
    }, 350);
  };

  setTimeout(() => {
    notification.classList.add("hide");

    setTimeout(() => {
      notification.remove();
    }, 350);
  }, 3000);
}

document.querySelectorAll("table.wide-table").forEach((table) => {
  const wrapper = document.createElement("div");

  wrapper.className = "table-scroll";

  table.parentNode.insertBefore(wrapper, table);

  wrapper.appendChild(table);
  table - scroll;
});

window.applyPermissions = applyPermissions;
window.showCurrentUser = showCurrentUser;
window.applyExecutiveMode = applyExecutiveMode;

/* =========================================================
   نظام متابعة تحديث الحقول
   - يحتفظ بآخر قيمة معروفة
   - يحتفظ بوقت آخر تغيير حقيقي
   - يلوّن الحقل بعد 24 ساعة
========================================================= */

window.fieldLastSavedValues = window.fieldLastSavedValues || new Map();

window.fieldLastUpdatedAt = window.fieldLastUpdatedAt || new Map();

window.fieldFactoryById = window.fieldFactoryById || new Map();

window.fieldHistoryTimers = window.fieldHistoryTimers || new Map();

function fieldStateKey(factory, fieldId) {
  return `${factory}::${fieldId}`;
}

/* القيمة التي سنستخدمها للمقارنة */
function normalizeFieldValue(el) {
  if (!el) return "";

  const raw = String(el.value ?? "").trim();

  /* الأرقام:
       5 و 5.0 يعتبران نفس القيمة */
  if (el.type === "number" && raw !== "") {
    const numberValue = Number(raw);

    if (Number.isFinite(numberValue)) {
      return String(numberValue);
    }
  }

  return raw;
}

/* تاريخ اليوم حسب الجهاز */
function getTodayLocalDate() {
  const now = new Date();

  return (
    now.getFullYear() +
    "-" +
    String(now.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(now.getDate()).padStart(2, "0")
  );
}

/* هل الصفحة تعرض تقرير اليوم؟ */
function isCurrentReportDate() {
  const dateElement = document.getElementById("reportDateKey");

  if (!dateElement) return false;

  return dateElement.value === getTodayLocalDate();
}

/* تطبيق لون التأخير على حقل واحد */
function updateFieldStaleStyle(el, factory) {
  if (!el) return;

  const key = fieldStateKey(factory, el.id);

  /* لا نلوّن الأرشيف */
  if (!isCurrentReportDate()) {
    el.classList.remove("field-stale");

    return;
  }

  const currentValue = normalizeFieldValue(el);

  /* الحقل الفارغ ليس "قيمة قديمة" */
  if (!currentValue) {
    el.classList.remove("field-stale");

    return;
  }

  const lastUpdated = window.fieldLastUpdatedAt.get(key);

  /* لا يوجد تاريخ معروف */
  if (!lastUpdated) {
    el.classList.remove("field-stale");

    return;
  }

  const lastUpdateTime = new Date(lastUpdated).getTime();

  if (!Number.isFinite(lastUpdateTime)) {
    el.classList.remove("field-stale");

    return;
  }

  const age = Date.now() - lastUpdateTime;

  const twentyFourHours = 24 * 60 * 60 * 1000;

  if (age >= twentyFourHours) {
    el.classList.add("field-stale");
  } else {
    el.classList.remove("field-stale");
  }
}

/* تحديث كل الحقول الموجودة حاليًا */
function refreshAllFieldStaleStyles() {
  document.querySelectorAll("[data-save]").forEach((el) => {
    const factory = window.fieldFactoryById.get(el.id);

    if (!factory) return;

    updateFieldStaleStyle(el, factory);
  });
}

/* تحميل آخر تاريخ تحديث للحقول */
async function loadFieldHistoryForFactory(factory, fieldIds) {
  const ids = [...new Set(fieldIds.filter(Boolean))];

  if (!ids.length) return;

  let from = 0;

  const pageSize = 1000;

  const found = new Set();

  while (true) {
    const { data, error } = await supabaseClient
      .from("field_history")
      .select("field_name,field_value,updated_at")
      .eq("factory", factory)
      .in("field_name", ids)
      .order("updated_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) {
      console.error("FIELD HISTORY LOAD ERROR:", error);

      return;
    }

    if (!data || !data.length) {
      break;
    }

    data.forEach((row) => {
      const key = fieldStateKey(factory, row.field_name);

      /* بما أن النتائج مرتبة من الأحدث
               إلى الأقدم، أول سجل هو الأحدث */
      if (!window.fieldLastUpdatedAt.has(key)) {
        window.fieldLastUpdatedAt.set(key, row.updated_at);

        window.fieldLastSavedValues.set(
          key,
          String(row.field_value ?? "").trim(),
        );

        found.add(row.field_name);
      }
    });

    /* إذا وجدنا آخر سجل لكل الحقول المطلوبة */
    if (found.size >= ids.length) {
      break;
    }

    if (data.length < pageSize) {
      break;
    }

    from += pageSize;
  }
}

/* =====================================================
   DAILY REPORT - SAFE FAST FIELD HISTORY V2

   OFF by default.
   Keeps the original loading function as fallback.
   Does not modify stored report values.
===================================================== */

window.DR_FAST_HISTORY_FOR_ALL = true;

async function loadFieldHistorySafely(factory, fieldIds) {
  /* تفعيل تجريبي لجهاز واحد */
  const useFast =
    window.DR_FAST_HISTORY_FOR_ALL === true ||
    sessionStorage.getItem("DR_FAST_HISTORY_TEST_V2") === "1";

  const dateElement = document.getElementById("reportDateKey");

  const isToday = dateElement?.value === getTodayLocalDate();

  /* =========================================
       الحفاظ على الطريقة القديمة عند:
       - تعطيل التسريع
       - فتح الأرشيف
       - تعديل تقرير تاريخي
    ========================================= */

  if (!useFast || !isToday || window.isHistoricalEditMode === true) {
    return loadFieldHistoryForFactory(factory, fieldIds);
  }

  const ids = [...new Set((fieldIds || []).filter(Boolean))];

  if (!ids.length) {
    return;
  }

  const startedAt = performance.now();

  try {
    /* قراءة أحدث سجل لكل حقل */

    const { data, error } = await supabaseClient.rpc(
      "dr_latest_field_history_v2",
      {
        p_factory: factory,
        p_field_ids: ids,
      },
    );

    if (error) {
      throw error;
    }

    if (!Array.isArray(data)) {
      throw new Error("Invalid field history response");
    }

    /* إذا لم نسترجع أي سجل،
           نستخدم الطريقة الأصلية */

    if (data.length === 0) {
      throw new Error("No history rows - fallback");
    }

    /* التحقق من أن النتائج تخص
           الحقول المطلوبة فقط */

    const requested = new Set(ids);

    for (const row of data) {
      if (!requested.has(row.field_name)) {
        throw new Error("Unexpected history field");
      }
    }

    /* =========================================
           تحديث ذاكرة الحقول بنفس
           سلوك الدالة الأصلية
        ========================================= */

    for (const row of data) {
      const key = fieldStateKey(factory, row.field_name);

      /* لا نستبدل قيمة موجودة */

      if (!window.fieldLastUpdatedAt.has(key)) {
        window.fieldLastUpdatedAt.set(key, row.updated_at);

        window.fieldLastSavedValues.set(
          key,
          String(row.field_value ?? "").trim(),
        );
      }
    }

    console.info(
      "FIELD HISTORY FAST:",
      factory,
      Math.round(performance.now() - startedAt),
      "ms",
    );
  } catch (error) {
    /* =========================================
           الرجوع للطريقة القديمة
           في حال فشل الطريقة السريعة
        ========================================= */

    console.warn("FIELD HISTORY FAST FAILED, fallback:", error);

    return loadFieldHistoryForFactory(factory, fieldIds);
  }
}

/* تسجيل تغيير حقيقي */
async function saveFieldHistoryIfChanged(fieldId, factory, value, email) {
  const el = document.getElementById(fieldId);

  if (!el) return;

  const key = fieldStateKey(factory, fieldId);

  const newValue = normalizeFieldValue(el);

  const hasPrevious = window.fieldLastSavedValues.has(key);

  const previousValue = window.fieldLastSavedValues.get(key);

  /* لم تتغير القيمة */
  if (hasPrevious && newValue === previousValue) {
    updateFieldStaleStyle(el, factory);

    return;
  }

  /* أول قيمة وهي فارغة:
       لا نسجلها كتحديث */
  if (!hasPrevious && !newValue) {
    return;
  }

  const now = new Date().toISOString();

  const { error } = await supabaseClient.from("field_history").insert([
    {
      field_name: fieldId,

      field_value: el.value || "",

      updated_by: email,

      factory: factory,

      updated_at: now,
    },
  ]);

  if (error) {
    console.error("FIELD HISTORY SAVE ERROR:", error);

    return;
  }

  window.fieldLastSavedValues.set(key, newValue);

  window.fieldLastUpdatedAt.set(key, now);

  updateFieldStaleStyle(el, factory);
}

/* حفظ تاريخ الحقول */
function scheduleFieldHistoryUpdate(fieldId, factory, value, email) {
  const key = fieldStateKey(factory, fieldId);

  if (window.fieldHistoryTimers.has(key)) {
    clearTimeout(window.fieldHistoryTimers.get(key));
  }

  const timer = setTimeout(async () => {
    try {
      await saveFieldHistoryIfChanged(fieldId, factory, value, email);
    } finally {
      window.fieldHistoryTimers.delete(key);
    }
  }, 800);

  window.fieldHistoryTimers.set(key, timer);
}

/* الحفظ التلقائي */
window.autoSaveTimers =
  window.autoSaveTimers instanceof Map ? window.autoSaveTimers : new Map();

/* تتبع الحقول التي لم يتأكد حفظها */
window.dailyReportDirtyFields =
  window.dailyReportDirtyFields instanceof Set
    ? window.dailyReportDirtyFields
    : new Set();

/* تسجيل مستمع واحد عند تحميل الصفحة */
if (!window.dailyReportAutoSaveListenerInstalled) {
  window.dailyReportAutoSaveListenerInstalled = true;

  document.addEventListener("input", (event) => {
    const field = event.target;

    if (!field?.matches?.("[data-save]") || !field.id) {
      return;
    }

    if (field.readOnly || field.disabled || window.isHistoricalEditMode) {
      return;
    }

    if (isQualityReportField(field.id)) {
      return;
    }

    if (typeof isQualitySubaccount === "function" && isQualitySubaccount()) {
      return;
    }

    window.dailyReportDirtyFields.add(field.id);
    scheduleDailyReportAutoSave(field.id);
  });
}

function scheduleDailyReportAutoSave(fieldId) {
  const field = document.getElementById(fieldId);

  if (!field) return;

  // ملاحظات الجودة تحفظ بالاعتماد فقط
  if (/^(sugar|oil|flour|feed)_quality_notes$/.test(fieldId)) {
    return;
  }

  // حساب الجودة لا يحفظ حقولاً أخرى
  if (isQualitySubaccount()) {
    return;
  }

  if (window.isHistoricalEditMode) return;

  if (field.readOnly || field.disabled) return;

  const reportDateElement = document.getElementById("reportDateKey");

  if (!reportDateElement?.value) return;

  const factory =
    window.fieldFactoryById instanceof Map
      ? window.fieldFactoryById.get(fieldId)
      : null;

  if (!factory) {
    console.warn("AUTO SAVE: factory not found for", fieldId);
    return;
  }

  const key = fieldStateKey(factory, fieldId);

  if (window.autoSaveTimers.has(key)) {
    clearTimeout(window.autoSaveTimers.get(key));
  }

  const timer = setTimeout(async () => {
    try {
      const {
        data: { user },
      } = await supabaseClient.auth.getUser();

      if (!user) return;

      const reportDate = reportDateElement.value;
      const value = field.value ?? "";

      const { error } = await supabaseClient.from("daily_reports").upsert(
        {
          report_date: reportDate,
          factory: factory,
          field_name: fieldId,
          field_value: value,
          updated_by: user.email,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "report_date,factory,field_name",
        },
      );

      if (error) {
        console.error("AUTO SAVE ERROR:", error);
        return;
      }

      if (
        window.dailyReportDirtyFields instanceof Set &&
        field.value === value &&
        reportDateElement.value === reportDate
      ) {
        window.dailyReportDirtyFields.delete(fieldId);
      }

      console.log("AUTO SAVED:", factory, fieldId, value);

      scheduleFieldHistoryUpdate(fieldId, factory, value, user.email);
    } catch (error) {
      console.error("AUTO SAVE FAILED:", error);
    } finally {
      window.autoSaveTimers.delete(key);
    }
  }, 800);

  window.autoSaveTimers.set(key, timer);
}

function updateRefineryTotals() {
  /* =====================================
       منتجات خط التكرير 1
    ===================================== */

  const products = [
    {
      id: "refinery1_sunflower",
      color: "#f5c542",
      percentId: "refinery1PercentSunflower",
    },

    {
      id: "refinery1_olein",
      color: "#f28c28",
      percentId: "refinery1PercentOlein",
    },

    {
      id: "refinery1_ghee",
      color: "#ffe08a",
      percentId: "refinery1PercentGhee",
    },

    {
      id: "refinery1_stearin",
      color: "#aeb8c4",
      percentId: "refinery1PercentStearin",
    },

    {
      id: "refinery1_shortening",
      color: "#d9b36c",
      percentId: "refinery1PercentShortening",
    },
  ];

  /* =====================================
       قراءة الكميات
    ===================================== */

  const values = products.map((product) => {
    const element = document.getElementById(product.id);

    return {
      ...product,

      value: parseFloat(element?.value) || 0,
    };
  });

  /* =====================================
       مجموع خط 1
    ===================================== */

  const refinery1Total = values.reduce((sum, item) => sum + item.value, 0);

  /* =====================================
       تحديث مجموع خط 1
    ===================================== */

  const refinery1 = document.getElementById("refinery1");

  if (refinery1) {
    refinery1.value = refinery1Total.toFixed(2);
  }

  /* =====================================
       حساب النسب
    ===================================== */

  let currentAngle = 0;

  const gradientParts = [];

  values.forEach((item) => {
    let percentage = 0;

    if (refinery1Total > 0) {
      percentage = (item.value / refinery1Total) * 100;
    }

    /* تحديث النسبة بجانب الاسم */

    const percentElement = document.getElementById(item.percentId);

    if (percentElement) {
      percentElement.textContent = percentage.toFixed(1) + "%";
    }

    /* =================================
           بناء قطاع الحلقة
        ================================= */

    if (percentage > 0) {
      const start = currentAngle;

      const end = currentAngle + percentage * 3.6;

      gradientParts.push(`${item.color} ${start}deg ${end}deg`);

      currentAngle = end;
    }
  });

  /* =====================================
       تحديث الحلقة
    ===================================== */

  const ring = document.getElementById("refinery1Ring");

  if (ring) {
    if (refinery1Total > 0) {
      ring.style.background = `conic-gradient(
                    ${gradientParts.join(",")}
                )`;
    } else {
      ring.style.background = "conic-gradient(#303640 0deg 360deg)";
    }
  }

  /* =====================================
       إجمالي خط 2
    ===================================== */

  const refinery2 =
    parseFloat(document.getElementById("refinery2")?.value) || 0;

  /* =====================================
   تحديث لوحة خط التكرير 2
===================================== */

  const refinery2Display = document.getElementById("refinery2Display");

  const refinery2Progress = document.getElementById("refinery2Progress");

  const refinery2Percent = document.getElementById("refinery2Percent");

  const refinery2Percentage = Math.min((refinery2 / 1500) * 100, 100);

  if (refinery2Display) {
    refinery2Display.textContent = refinery2.toFixed(2);
  }

  if (refinery2Progress) {
    refinery2Progress.style.width = refinery2Percentage + "%";
  }

  if (refinery2Percent) {
    refinery2Percent.textContent = refinery2Percentage.toFixed(1) + "%";
  }

  /* =====================================
       إجمالي الخطين
    ===================================== */

  const grandTotal = refinery1Total + refinery2;

  /* الحقل الأصلي */

  const refineryTotal = document.getElementById("refinery_total");

  if (refineryTotal) {
    refineryTotal.value = grandTotal.toFixed(2);
  }

  /* الرقم الظاهر */

  const grandTotalDisplay = document.getElementById(
    "refineryGrandTotalDisplay",
  );

  if (grandTotalDisplay) {
    grandTotalDisplay.textContent = grandTotal.toFixed(2);
  }

  /* =====================================
       الرقم داخل الحلقة
    ===================================== */

  const ringTotal = document.getElementById("refinery1RingTotal");

  if (ringTotal) {
    ringTotal.textContent = refinery1Total.toFixed(2);
  }

  updateRefineryProductionVisuals();

  /* =====================================
       تحديث Dashboard الحالي
    ===================================== */

  if (typeof updateDashboard === "function") {
    updateDashboard();
  }
}

function updateOilStockDashboard() {
  const oils = [
    {
      input: "raw_sunflower_stock",
      display: "sunflowerStockDisplay",
      liquid: "sunflowerLiquid",
    },

    {
      input: "raw_olein_stock",
      display: "oleinStockDisplay",
      liquid: "oleinLiquid",
    },

    {
      input: "raw_palm_stock",
      display: "palmStockDisplay",
      liquid: "palmLiquid",
    },

    {
      input: "raw_stearin_stock",
      display: "stearinStockDisplay",
      liquid: "stearinLiquid",
    },
  ];

  oils.forEach((oil) => {
    const input = document.getElementById(oil.input);

    const display = document.getElementById(oil.display);

    const liquid = document.getElementById(oil.liquid);

    if (!input || !display || !liquid) {
      return;
    }

    const value = parseFloat(input.value) || 0;

    display.textContent = value.toLocaleString("en-US", {
      maximumFractionDigits: 3,
    });

    /*
     * المستوى البصري للخزان
     *
     * حاليًا:
     * 0 طن = 0%
     * 10000 طن أو أكثر = 100%
     *
     * يمكن تغيير 10000 لاحقًا
     * حسب السعة الحقيقية للخزانات.
     */

    const MAX_STOCK = 10000;

    let percentage = (value / MAX_STOCK) * 100;

    percentage = Math.max(0, Math.min(100, percentage));

    liquid.style.height = percentage + "%";
  });
}

function updateExtractionGauge(value) {
  const gauge = document.querySelector(".extraction-gauge");

  if (!gauge) return;

  let percentage = parseFloat(value) || 0;

  percentage = Math.max(0, Math.min(100, percentage));

  const degree = percentage * 3.6;

  gauge.style.background = `conic-gradient(
            #37b878 0deg,
            #37b878 ${degree}deg,
            rgba(255,255,255,0.08) ${degree}deg,
            rgba(255,255,255,0.08) 360deg
        )`;
}

/* =========================================
   Production Stop Dashboard
========================================= */

/* تحديث حالة بطاقة التوقف */

/* =========================================================
   FLOUR — PRODUCTION STOP STATUS
   ========================================================= */

function updateStopCard(element) {
  if (!element) return;

  /* يدعم بطاقات الطحين الجديدة */
  const card =
    element.closest(".flour-stop-card") || element.closest(".stop-card");

  if (!card) return;

  const durationInput =
    card.querySelector('input[id$="stoptime"]') ||
    card.querySelector(".flour-stop-duration input") ||
    card.querySelector(".stop-duration-box input");

  const dot =
    card.querySelector(".flour-stop-status-dot") ||
    card.querySelector(".stop-status-dot");

  const statusText =
    card.querySelector(".flour-stop-status-text") ||
    card.querySelector(".stop-status-text");

  const minutes = parseFloat(durationInput?.value);

  /* إزالة الحالات السابقة */
  card.classList.remove("stop-normal", "stop-warning", "stop-danger");

  /* =====================================================
       لا يوجد توقف
       فقط عندما تكون القيمة 0 أو فارغة
       ===================================================== */

  if (!Number.isFinite(minutes) || minutes === 0) {
    if (dot) {
      dot.style.background = "#6c757d";
    }

    if (statusText) {
      statusText.textContent = "لا يوجد توقف";
    }

    return;
  }

  /* =====================================================
       توقف مسجل
       ===================================================== */

  if (minutes > 0 && minutes < 30) {
    card.classList.add("stop-normal");

    if (dot) {
      dot.style.background = "#49b86b";
    }

    if (statusText) {
      statusText.textContent = `توقف قصير • ${minutes} دقيقة`;
    }
  } else if (minutes >= 30 && minutes < 120) {
    card.classList.add("stop-warning");

    if (dot) {
      dot.style.background = "#e7b84b";
    }

    if (statusText) {
      statusText.textContent = `يحتاج متابعة • ${minutes} دقيقة`;
    }
  } else if (minutes >= 120) {
    card.classList.add("stop-danger");

    if (dot) {
      dot.style.background = "#e45757";
    }

    if (statusText) {
      statusText.textContent = `توقف طويل • ${minutes} دقيقة`;
    }
  }
}

/* =========================================
   أزرار أسباب التوقف
========================================= */

function setStopCause(textareaId, prefix) {
  const textarea = document.getElementById(textareaId);

  if (!textarea) return;

  const current = textarea.value.trim();

  /*
       إذا كان الحقل فارغًا
       نضع التصنيف مباشرة.
    */

  if (!current) {
    textarea.value = prefix;
  } else {
    /*
       إذا كان يحتوي نصًا،
       لا نمسحه.
    */
    /*
           إذا لم يكن التصنيف موجودًا
           نضيفه في البداية.
        */

    if (!current.startsWith(prefix)) {
      textarea.value = prefix + current;
    }
  }

  textarea.focus();

  /*
       مهم جدًا:
       حتى يتعرف نظام الحفظ الحالي
       على أن قيمة الحقل تغيرت.
    */

  textarea.dispatchEvent(
    new Event("input", {
      bubbles: true,
    }),
  );
}

/* =========================================
   تحديث مؤشر موقف التعبئة
========================================= */

function updatePackagingStockVisual(type) {
  let input;
  let bar;

  if (type === "flour") {
    input = document.getElementById("flour_packaging_stock");

    bar = document.getElementById("flour_packaging_stock_bar");
  } else if (type === "bran") {
    input = document.getElementById("bran_packaging_stock");

    bar = document.getElementById("bran_packaging_stock_bar");
  }

  if (!input || !bar) {
    return;
  }

  const value = parseFloat(input.value) || 0;

  /*
       الحد المرجعي للمؤشر البصري.
       يمكن تغييره لاحقًا حسب سعة المخزن الحقيقية.
    */

  const referenceStock = 1000;

  let percentage = (value / referenceStock) * 100;

  percentage = Math.max(0, Math.min(percentage, 100));

  bar.style.width = percentage + "%";
}

/* =====================================================
   تحديث Dashboard المواد الخام - المطحنة
===================================================== */

function updateFlourRawDashboard() {
  /* =========================
       استهلاك الحنطة
    ========================= */

  const australian =
    parseFloat(document.getElementById("aus_wheat_use")?.value) || 0;

  const iraqi =
    parseFloat(document.getElementById("iraq_wheat_use")?.value) || 0;

  const russian =
    parseFloat(document.getElementById("rus_wheat_use")?.value) || 0;

  const total = australian + iraqi + russian;

  const totalElement = document.getElementById("flour_wheat_consumption_total");

  if (totalElement) {
    totalElement.textContent = total.toFixed(2);
  }

  /* =========================
       أرصدة المواد الخام
    ========================= */

  updateFlourStockCard("auseti", "aus_stock_fill", "aus_stock_status");

  updateFlourStockCard("ruseti", "rus_stock_fill", "rus_stock_status");
}

/* =====================================================
   تحديث بطاقة المخزون
===================================================== */

function updateFlourStockCard(inputId, fillId, statusId) {
  const input = document.getElementById(inputId);

  const fill = document.getElementById(fillId);

  const status = document.getElementById(statusId);

  if (!input || !fill || !status) {
    return;
  }

  const value = parseFloat(input.value) || 0;

  /*
       هنا نعتبر 10000 طن مستوى مرجعي
       للمؤشر البصري فقط.

       لا يغيّر القيمة الحقيقية
       ولا يدخل في الحسابات.
    */

  const reference = 10000;

  let percentage = (value / reference) * 100;

  percentage = Math.max(0, Math.min(100, percentage));

  fill.style.width = percentage + "%";

  /* حالة المخزون */

  if (value <= 0) {
    status.textContent = "نفاد المخزون";

    status.className = "stock-status stock-empty";
  } else if (value < 1000) {
    status.textContent = "مخزون منخفض";

    status.className = "stock-status stock-low";
  } else {
    status.textContent = "متوفر";

    status.className = "stock-status stock-good";
  }
}

function toggleSeparationStation() {
  const status = document.getElementById("separation_status")?.value;

  const card = document.getElementById("separationStatusCard");
  const statusText = document.getElementById("separationStatusText");
  const statusIcon = document.getElementById("separationStatusIcon");
  const modeDisplay = document.getElementById("stationModeDisplay");

  const acidOil = document.getElementById("separation_acid_oil");
  const notes = document.getElementById("separation_notes");

  /* =====================================
     تعطيل / تفعيل حقول محطة الفصل
  ===================================== */

  const disabled = status !== "running";

  if (acidOil) {
    acidOil.disabled = disabled;
  }

  if (notes) {
    notes.disabled = disabled;
  }

  /* =====================================
     تحديث المظهر والحالة
  ===================================== */

  if (!card || !statusText || !statusIcon || !modeDisplay) {
    return;
  }

  /* إزالة الحالات السابقة */

  card.classList.remove("running", "stopped");

  /* =====================================
     المحطة بالـخدمة
  ===================================== */

  if (status === "running") {
    card.classList.add("running");

    statusIcon.textContent = "⚙️";

    statusText.textContent = "المحطة بالـخدمة";

    modeDisplay.textContent = "بالـخدمة";

    modeDisplay.style.color = "#62d989";

    modeDisplay.style.borderColor = "rgba(72,190,105,0.45)";

    modeDisplay.style.background = "rgba(40,130,70,0.15)";
  } else if (status === "stopped") {
    /* =====================================
     المحطة خارج الخدمة
  ===================================== */
    card.classList.add("stopped");

    statusIcon.textContent = "⛔";

    statusText.textContent = "المحطة خارج الخدمة";

    modeDisplay.textContent = "خارج الخدمة";

    modeDisplay.style.color = "#ff7777";

    modeDisplay.style.borderColor = "rgba(220,80,80,0.45)";

    modeDisplay.style.background = "rgba(150,45,45,0.15)";

    /* تصفير إنتاج المحطة عند إيقافها */

    if (acidOil) {
      acidOil.value = "";
    }
  } else {
    /* =====================================
     لم يتم تحديد الحالة
  ===================================== */
    statusIcon.textContent = "⚙️";

    statusText.textContent = "لم يتم تحديد الحالة";

    modeDisplay.textContent = "غير محدد";

    modeDisplay.style.color = "#b7bec2";

    modeDisplay.style.borderColor = "#586572";

    modeDisplay.style.background = "#343d47";
  }

  /* =====================================
     تحديث Dashboard
  ===================================== */

  updateSeparationDashboard();
}

function updateSeparationDashboard() {
  const acidOil = document.getElementById("separation_acid_oil")?.value;

  /*
   * هذه الدالة حالياً مخصصة لتحديث
   * واجهة محطة الفصل.
   *
   * ويمكننا لاحقاً إضافة:
   * - نسبة التشغيل
   * - مقارنة الإنتاج
   * - مؤشرات الأداء
   * - تنبيهات
   */
}

document.addEventListener("input", function (e) {
  if (e.target.matches("[data-save], input, textarea")) {
    updateSugarTankCards();
  }
});

function updateNovasepColor(input) {
  const sourceField = document.getElementById("novasep_color");

  if (!sourceField || input.disabled) {
    return;
  }

  sourceField.value = input.value;

  /* حفظ القيمة */

  if (typeof saveSalesField === "function") {
    saveSalesField("novasep_color", "sugar");
  }

  /* حفظ عام إذا كان مستخدمًا في النظام */

  sourceField.dispatchEvent(
    new Event("change", {
      bubbles: true,
    }),
  );
}

function updateNovasepDashboard() {
  const colorInput = document.getElementById("novasep_color");

  const statusInput = document.getElementById("novasep_status");

  const qualityCircle = document.getElementById("novasepQualityCircle");

  const statusCircle = document.getElementById("novasepStatusCircle");

  const statusText = document.getElementById("novasepStatusText");

  if (!colorInput || !statusInput) return;

  const color = colorInput.value.trim();

  const status = statusInput.value;

  // =================================================
  // 🔴 خارج الخدمة
  // =================================================

  if (status === "out_of_service") {
    // منع إدخال اللون
    colorInput.readOnly = true;

    // تغيير مظهر حقل اللون
    colorInput.classList.add("novasep-disabled");

    // البطاقة - ICUMSA
    if (qualityCircle) {
      qualityCircle.innerHTML = `
                <span style="font-size:16px;">
                    OFF
                </span>
            `;

      qualityCircle.classList.add("station-off");
    }

    // البطاقة - الحالة
    if (statusCircle) {
      statusCircle.innerHTML = "🔴";

      statusCircle.classList.add("station-off");
    }

    if (statusText) {
      statusText.textContent = "خارج الخدمة";
    }
  }

  // =================================================
  // 🟡 صيانة
  // =================================================
  else if (status === "maintenance") {
    // أثناء الصيانة لا نسمح بإدخال اللون
    colorInput.readOnly = true;

    colorInput.classList.add("novasep-disabled");

    // البطاقة - ICUMSA
    if (qualityCircle) {
      qualityCircle.innerHTML = `
                <span style="font-size:16px;">
                    N/A
                </span>
            `;

      qualityCircle.classList.add("station-off");
    }

    // البطاقة - الحالة
    if (statusCircle) {
      statusCircle.innerHTML = "🟡";

      statusCircle.classList.remove("station-off");
    }

    if (statusText) {
      statusText.textContent = "صيانة";
    }
  }

  // =================================================
  // 🟢 تعمل
  // =================================================
  else if (status === "running") {
    // السماح بإدخال اللون
    colorInput.readOnly = false;

    colorInput.classList.remove("novasep-disabled");

    // عرض اللون
    if (qualityCircle) {
      qualityCircle.innerHTML = color || "0";

      qualityCircle.classList.remove("station-off");
    }

    // الحالة
    if (statusCircle) {
      statusCircle.innerHTML = "🟢";

      statusCircle.classList.remove("station-off");
    }

    if (statusText) {
      statusText.textContent = "تعمل";
    }
  }

  // =================================================
  // ⚪ لم يتم اختيار الحالة
  // =================================================
  else {
    colorInput.readOnly = true;

    colorInput.classList.add("novasep-disabled");

    if (qualityCircle) {
      qualityCircle.innerHTML = "—";

      qualityCircle.classList.remove("station-off");
    }

    if (statusCircle) {
      statusCircle.innerHTML = "⚪";

      statusCircle.classList.remove("station-off");
    }

    if (statusText) {
      statusText.textContent = "غير محددة";
    }
  }
}

/* =========================================================
   🍲 COOKER DASHBOARD
   ========================================================= */

function updateCookerDashboard() {
  /* =====================================================
     قراءة القيم من الحقول الأصلية
     ===================================================== */

  const brix =
    parseFloat(document.getElementById("cooker_in_brix")?.value) || 0;

  const molassesQty =
    parseFloat(document.getElementById("molasses_qty")?.value) || 0;

  const molassesBrix =
    parseFloat(document.getElementById("molasses_brix")?.value) || 0;

  const molassesPurity =
    parseFloat(document.getElementById("molasses_purity")?.value) || 0;

  /* =====================================================
     تحديث الأرقام
     ===================================================== */

  const dashBrix = document.getElementById("dashCookerBrix");

  const dashQty = document.getElementById("dashMolassesQty");

  const dashMolassesBrix = document.getElementById("dashMolassesBrix");

  const dashPurity = document.getElementById("dashMolassesPurity");

  if (dashBrix) {
    dashBrix.textContent = brix.toFixed(1);
  }

  if (dashQty) {
    dashQty.textContent = molassesQty.toFixed(1);
  }

  if (dashMolassesBrix) {
    dashMolassesBrix.textContent = molassesBrix.toFixed(1);
  }

  if (dashPurity) {
    dashPurity.textContent = molassesPurity.toFixed(1);
  }

  /* =====================================================
     تحديث الحلقات
     ===================================================== */

  updateCookerDonut(0, brix);

  updateCookerDonut(1, molassesBrix);

  updateCookerDonut(2, molassesPurity);

  /* =====================================================
     تحديث خزان المولاس
     ===================================================== */

  updateMolassesLevel(molassesQty);
}

/* =========================================================
   DONUT UPDATE
   ========================================================= */

function updateCookerDonut(index, value) {
  const donuts = document.querySelectorAll(".cooker-donut");

  const donut = donuts[index];

  if (!donut) return;

  const progress = donut.querySelector(".donut-progress");

  if (!progress) return;

  /* منع القيم من تجاوز 0 - 100 */

  let percentage = Math.max(0, Math.min(100, Number(value) || 0));

  /*
       محيط الدائرة:
       2 × π × 48 = 301.59
    */

  const circumference = 301.59;

  const offset = circumference - (percentage / 100) * circumference;

  progress.style.strokeDashoffset = offset;

  /* اللون */

  const color = donut.dataset.color || "#38d9a9";

  progress.style.stroke = color;

  progress.style.filter = `drop-shadow(0 0 6px ${color}55)`;
}

/* =========================================================
   🍯 MOLASSES TANK
   MIN = 15 TON
   MAX = 60 TON
   ========================================================= */

function updateMolassesLevel(value) {
  const fill = document.getElementById("molassesTankFill");

  if (!fill) return;

  const MIN = 15;

  const MAX = 60;

  const qty = Number(value) || 0;

  let percentage = ((qty - MIN) / (MAX - MIN)) * 100;

  percentage = Math.max(0, Math.min(100, percentage));

  fill.style.height = percentage + "%";
}

/* =================================================
   🌡️ تحديث بطاقة محطة التجفيف
   ================================================= */

function updateDryerDashboard() {
  /* =========================================
       قراءة الحقول الأصلية
       ========================================= */

  const temp = parseFloat(document.getElementById("dryer_temp")?.value) || 0;

  const ph = parseFloat(document.getElementById("dryer_ph")?.value) || 0;

  const color = parseFloat(document.getElementById("dryer_color")?.value) || 0;

  const dust = parseFloat(document.getElementById("dryer_dust")?.value) || 0;

  const qty = parseFloat(document.getElementById("dryer_qty")?.value) || 0;

  /* =========================================
       عرض القيم
       ========================================= */

  const tempDisplay = document.getElementById("dashDryerTemp2");

  const phDisplay = document.getElementById("dashDryerPH2");

  const colorDisplay = document.getElementById("dashDryerColor");

  const dustDisplay = document.getElementById("dashDryerDust");

  const qtyDisplay = document.getElementById("dashDryerQty");

  if (tempDisplay) tempDisplay.textContent = temp;

  if (phDisplay) phDisplay.textContent = ph;

  if (colorDisplay) colorDisplay.textContent = color;

  if (dustDisplay) dustDisplay.textContent = dust;

  if (qtyDisplay) qtyDisplay.textContent = qty.toFixed(2) + " طن";

  updateSugarProductTemperature();

  /* =========================================
       تحديث الـ Donut Charts
       ========================================= */

  const donuts = document.querySelectorAll(".dryer-donut");

  donuts.forEach((donut) => {
    const source = donut.dataset.source;

    const min = parseFloat(donut.dataset.min) || 0;

    const max = parseFloat(donut.dataset.max) || 100;

    const value = parseFloat(document.getElementById(source)?.value) || 0;

    const progress = donut.querySelector(".dryer-donut-progress");

    if (!progress) return;

    /* ===============================
           حساب النسبة
           =============================== */

    let percentage = ((value - min) / (max - min)) * 100;

    percentage = Math.max(0, Math.min(100, percentage));

    /* ===============================
           محيط الدائرة
           =============================== */

    const circumference = 2 * Math.PI * 48;

    const offset = circumference - (percentage / 100) * circumference;

    progress.style.strokeDasharray = circumference;

    progress.style.strokeDashoffset = offset;

    /* ===============================
           لون الحلقة
           =============================== */

    progress.style.stroke = donut.dataset.color || "#38d9a9";

    /* ===============================
           حفظ القيمة
           =============================== */

    donut.dataset.value = value;
  });

  /* =========================================
       كمية السكر المجفف
       Range = 0 → 6000 طن
       ========================================= */

  const maxProduction = 6000;

  let productionPercentage = (qty / maxProduction) * 100;

  productionPercentage = Math.max(0, Math.min(100, productionPercentage));

  const productionFill = document.getElementById("dryerProductionFill");

  if (productionFill) {
    productionFill.style.width = productionPercentage + "%";
  }

  /* =========================================
       تحديث 0 / 6000 TON
       ========================================= */

  const productionHeader = document.querySelector(
    ".dryer-production-header > span",
  );

  if (productionHeader) {
    productionHeader.textContent = qty.toFixed(2) + " / 6000 TON";
  }
}

function updateLimeDashboard() {
  const limeField = document.getElementById("carb_lime");

  const limeValue = parseFloat(limeField?.value) || 0;

  /* =========================================
       قيمة البطاقة
       ========================================= */

  const dashboardValue = document.getElementById("dashLimeStock");

  if (dashboardValue) {
    dashboardValue.textContent = limeValue.toFixed(2);
  }

  /* =========================================
       مستوى الخزان
       ========================================= */

  const fill = document.getElementById("limeTankFill");

  if (fill) {
    /*
           عدّل MAX حسب السعة الفعلية للخزان
        */

    const maxLime = 100;

    let percentage = (limeValue / maxLime) * 100;

    percentage = Math.max(0, Math.min(100, percentage));

    fill.style.width = percentage + "%";
  }
}

function updateCarbLimeDashboard() {
  const source = document.getElementById("carb_lime");

  const dashboard = document.getElementById("dashCarbLime");

  if (!source || !dashboard) return;

  const value = parseFloat(source.value) || 0;

  dashboard.textContent = value.toFixed(2);
}

/* =========================================================
   🔄 REFRESH ALL DASHBOARDS
   تشغيل جميع مؤشرات الداشبورد بعد تحميل البيانات
   ========================================================= */

function refreshAllDashboards() {
  try {
    if (typeof updateSugarCommandCenter === "function") {
      updateSugarCommandCenter();
    }
  } catch (e) {
    console.error("Sugar Command Center:", e);
  }

  try {
    if (typeof updateSugarTankCards === "function") {
      updateSugarTankCards();
    }
  } catch (e) {
    console.error("Sugar Tank Cards:", e);
  }

  try {
    if (typeof updateSugarTank === "function") {
      updateSugarTank();
    }
  } catch (e) {
    console.error("White Sugar Tank:", e);
  }

  try {
    if (typeof updateNovasepDashboard === "function") {
      updateNovasepDashboard();
    }
  } catch (e) {
    console.error("Novasep Dashboard:", e);
  }

  try {
    if (typeof updateCookerDashboard === "function") {
      updateCookerDashboard();
    }
  } catch (e) {
    console.error("Cooker Dashboard:", e);
  }

  try {
    if (typeof updateDryerDashboard === "function") {
      updateDryerDashboard();
    }

    try {
      if (typeof updateSugarProductTemperature === "function") {
        updateSugarProductTemperature();
      }
    } catch (e) {
      console.error("Sugar Product Temperature:", e);
    }
  } catch (e) {
    console.error("Dryer Dashboard:", e);
  }

  try {
    if (typeof updateLimeDashboard === "function") {
      updateLimeDashboard();
    }
  } catch (e) {
    console.error("Lime Dashboard:", e);
  }

  try {
    if (typeof updateCarbLimeDashboard === "function") {
      updateCarbLimeDashboard();
    }
  } catch (e) {
    console.error("Carb Lime Dashboard:", e);
  }

  /* تحديث إجمالي البريكوت أولاً */
  try {
    if (typeof updatePKFBriquetteTotal === "function") {
      updatePKFBriquetteTotal();
    }
  } catch (e) {
    console.error("PKF Briquette:", e);
  }

  /* إعادة تحديث بطاقات السكر بعد الحسابات */
  try {
    if (typeof updateSugarTankCards === "function") {
      updateSugarTankCards();
    }
  } catch (e) {
    console.error("Sugar Tank Cards Final:", e);
  }
}

function toggleSugarDashboard() {
  const header = document.getElementById("sugarDashboardHeader");

  const content = document.getElementById("sugarDashboardContent");

  if (!header || !content) return;

  const isCollapsed = content.classList.toggle("collapsed");

  header.classList.toggle("collapsed", isCollapsed);

  header.setAttribute("aria-expanded", String(!isCollapsed));
}

function initializeSugarDashboard() {
  const header = document.getElementById("sugarDashboardHeader");

  const content = document.getElementById("sugarDashboardContent");

  if (!header || !content) return;

  /* =====================================================
     لوحة المؤشرات تبدأ مطوية
  ===================================================== */

  content.classList.add("collapsed");

  header.classList.add("collapsed");

  header.setAttribute("aria-expanded", "false");

  /* =====================================================
     البيانات التفصيلية تبدأ مفتوحة
  ===================================================== */

  const details = document.querySelector("#sugar .sugar-legacy-details");

  if (details) {
    details.open = true;
  }
}

function updateRefineryProductionVisuals() {
  /* =====================================
     خط التكرير 2
     الطاقة القصوى = 1500 طن
  ===================================== */

  const refinery2 =
    parseFloat(document.getElementById("refinery2")?.value) || 0;

  const maxCapacity = 1500;

  const progress = Math.min(Math.max(refinery2 / maxCapacity, 0), 1) * 100;

  const progressBar = document.getElementById("refinery2ProgressBar");

  const progressPercent = document.getElementById("refinery2ProgressPercent");

  if (progressBar) {
    progressBar.style.width = progress + "%";
  }

  if (progressPercent) {
    progressPercent.textContent = progress.toFixed(0) + "%";
  }

  /* حالة الإنتاج */

  const status = document.getElementById("refinery2ProductionStatus");

  const statusText = document.getElementById("refinery2ProductionStatusText");

  if (statusText) {
    if (refinery2 <= 0) {
      statusText.textContent = "لا يوجد إنتاج";
    } else if (refinery2 < 500) {
      statusText.textContent = "إنتاج منخفض";
    } else if (refinery2 < 1000) {
      statusText.textContent = "إنتاج متوسط";
    } else if (refinery2 < 1350) {
      statusText.textContent = "إنتاج جيد";
    } else if (refinery2 <= 1500) {
      statusText.textContent = "إنتاج مرتفع";
    } else {
      statusText.textContent = "تجاوز الطاقة التصميمية";
    }
  }

  /* =====================================
     إجمالي الخطين
  ===================================== */

  const refinery1 =
    parseFloat(document.getElementById("refinery1")?.value) || 0;

  const grandTotal = refinery1 + refinery2;

  const grandCapacity = 3000;

  const grandProgress =
    Math.min(Math.max(grandTotal / grandCapacity, 0), 1) * 100;

  const grandBar = document.getElementById("refineryGrandTotalBar");

  const grandStatus = document.getElementById("refineryGrandTotalStatus");

  if (grandBar) {
    grandBar.style.width = grandProgress + "%";
  }

  if (grandStatus) {
    grandStatus.textContent =
      grandProgress.toFixed(1) + "% من الطاقة الإجمالية";
  }
}

/* =========================================================
   REFINERY — MONTHLY CUMULATIVE PRODUCTION
========================================================= */

const REFINERY_CUMULATIVE_PRODUCTS = {
  all: {
    label: "كل المنتجات",

    fields: [
      "refinery1_sunflower",
      "refinery1_olein",
      "refinery1_ghee",
      "refinery1_stearin",
      "refinery1_shortening",
      "refinery2",
    ],
  },

  sunflower: {
    label: "زيت عباد الشمس",

    fields: ["refinery1_sunflower", "refinery2"],
  },

  olein: {
    label: "زيت الأولين",

    fields: ["refinery1_olein"],
  },

  ghee: {
    label: "السمنة",

    fields: ["refinery1_ghee"],
  },

  stearin: {
    label: "زيت الستيارين",

    fields: ["refinery1_stearin"],
  },

  shortening: {
    label: "الشورتنينغ",

    fields: ["refinery1_shortening"],
  },
};

/* =========================================================
   حالة لوحة التراكمي
========================================================= */

window.refineryCumulativeState = {
  currentDate: null,

  dates: [],

  dailyByField: {},

  chart: null,
};

/* =========================================================
   تحميل الإنتاج التراكمي الشهري
   ملاحظة:
   report_date = تاريخ التقرير
   production_date = report_date - يوم واحد
========================================================= */

async function loadRefineryProductionComparison() {
  const dateElement = document.getElementById("reportDateKey");

  if (!dateElement?.value) return;

  const currentReportDate = dateElement.value;

  const factory = "oil";

  /* =====================================================
     تاريخ بداية شهر الإنتاج المطلوب
     مثال:
     تقرير 06/10 → شهر الإنتاج = أكتوبر
  ====================================================== */

  const monthStart = currentReportDate.slice(0, 8) + "01";

  /* =====================================================
     تاريخ آخر إنتاج مكتمل

     تقرير 06/10
     ↓
     آخر إنتاج مكتمل = 05/10
  ====================================================== */

  const productionEndObject = new Date(currentReportDate + "T00:00:00");

  productionEndObject.setDate(productionEndObject.getDate() - 1);

  const productionEndDate =
    productionEndObject.getFullYear() +
    "-" +
    String(productionEndObject.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(productionEndObject.getDate()).padStart(2, "0");

  /* =====================================================
     إذا كان أول يوم من الشهر:

     تقرير 01/10
     ↓
     آخر إنتاج مكتمل = 30/09

     بالتالي لا يوجد إنتاج مكتمل من أكتوبر حتى الآن.
  ====================================================== */

  const dates = [];

  const start = new Date(monthStart + "T00:00:00");

  const end = new Date(productionEndDate + "T00:00:00");

  if (end >= start) {
    for (
      let date = new Date(start);
      date <= end;
      date.setDate(date.getDate() + 1)
    ) {
      const dateString =
        date.getFullYear() +
        "-" +
        String(date.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(date.getDate()).padStart(2, "0");

      dates.push(dateString);
    }
  }

  /* =====================================================
     جميع حقول إنتاج التكرير
  ====================================================== */

  const productionFields = [
    "refinery1_sunflower",
    "refinery1_olein",
    "refinery1_ghee",
    "refinery1_stearin",
    "refinery1_shortening",
    "refinery2",
  ];

  /* =====================================================
     إنشاء مصفوفة يومية لكل حقل

     المفتاح هنا هو production_date
     وليس report_date
  ====================================================== */

  const dailyByField = {};

  dates.forEach((productionDate) => {
    dailyByField[productionDate] = {};

    productionFields.forEach((field) => {
      dailyByField[productionDate][field] = 0;
    });
  });

  /* =====================================================
     جلب البيانات من Supabase

     بما أن:
     production_date = report_date - 1

     فإن:
     إنتاج 01/10 ← تقرير 02/10
     إنتاج 05/10 ← تقرير 06/10

     لذلك نحتاج تقارير:
     02/10 → 06/10
  ====================================================== */

  if (dates.length > 0) {
    const reportStartObject = new Date(monthStart + "T00:00:00");

    reportStartObject.setDate(reportStartObject.getDate() + 1);

    const reportStartDate =
      reportStartObject.getFullYear() +
      "-" +
      String(reportStartObject.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(reportStartObject.getDate()).padStart(2, "0");

    const reportEndObject = new Date(productionEndDate + "T00:00:00");

    reportEndObject.setDate(reportEndObject.getDate() + 1);

    const reportEndDate =
      reportEndObject.getFullYear() +
      "-" +
      String(reportEndObject.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(reportEndObject.getDate()).padStart(2, "0");

    const { data, error } = await supabaseClient
      .from("daily_reports")
      .select("report_date,field_name,field_value")
      .eq("factory", factory)
      .gte("report_date", reportStartDate)
      .lte("report_date", reportEndDate)
      .in("field_name", productionFields);

    if (error) {
      console.error("REFINERY CUMULATIVE ERROR:", error);

      return;
    }

    /* =================================================
       تحويل report_date إلى production_date

       مثال:
       report_date 06/10
       ↓
       production_date 05/10
    ================================================= */

    (data || []).forEach((row) => {
      if (!row.report_date) return;

      const productionDateObject = new Date(row.report_date + "T00:00:00");

      productionDateObject.setDate(productionDateObject.getDate() - 1);

      const productionDate =
        productionDateObject.getFullYear() +
        "-" +
        String(productionDateObject.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(productionDateObject.getDate()).padStart(2, "0");

      /* ===============================================
         تجاهل أي يوم خارج الفترة المطلوبة
      =============================================== */

      if (!dailyByField[productionDate]) {
        return;
      }

      if (
        !Object.prototype.hasOwnProperty.call(
          dailyByField[productionDate],
          row.field_name,
        )
      ) {
        return;
      }

      dailyByField[productionDate][row.field_name] =
        parseFloat(row.field_value) || 0;
    });
  }

  /* =====================================================
     حفظ الحالة العامة
  ====================================================== */

  window.refineryCumulativeState = {
    currentDate: currentReportDate,

    dates,

    dailyByField,

    chart: window.refineryCumulativeState?.chart || null,
  };

  /* =====================================================
     تحديث الفترة الظاهرة للمستخدم
  ====================================================== */

  const periodElement = document.getElementById("refineryCumulativePeriod");

  if (periodElement) {
    const currentDateObject = new Date(currentReportDate + "T00:00:00");

    const month = String(currentDateObject.getMonth() + 1).padStart(2, "0");

    const year = currentDateObject.getFullYear();

    if (dates.length > 0) {
      const firstDate = dates[0];
      const lastDate = dates[dates.length - 1];

      const firstObject = new Date(firstDate + "T00:00:00");

      const lastObject = new Date(lastDate + "T00:00:00");

      const firstDay = String(firstObject.getDate()).padStart(2, "0");

      const firstMonth = String(firstObject.getMonth() + 1).padStart(2, "0");

      const lastDay = String(lastObject.getDate()).padStart(2, "0");

      const lastMonth = String(lastObject.getMonth() + 1).padStart(2, "0");

      periodElement.textContent = `من ${firstDay}/${firstMonth}/${year} إلى ${lastDay}/${lastMonth}/${year}`;
    } else {
      periodElement.textContent = `لا يوجد إنتاج مكتمل في شهر ${month}/${year} حتى الآن`;
    }
  }

  /* =====================================================
     إعادة رسم التراكمي
  ====================================================== */

  renderRefineryCumulativeChart();
}

/* =========================================================
   فلترة المنتج
========================================================= */

function updateRefineryCumulativeFilter(productKey) {
  if (!REFINERY_CUMULATIVE_PRODUCTS[productKey]) {
    productKey = "all";
  }

  const state = window.refineryCumulativeState;

  const product = REFINERY_CUMULATIVE_PRODUCTS[productKey];

  /* =====================================================
     حساب الإنتاج اليومي للمنتج المختار
  ====================================================== */

  const dailyValues = {};

  state.dates.forEach((date) => {
    let total = 0;

    product.fields.forEach((field) => {
      total += state.dailyByField[date]?.[field] || 0;
    });

    dailyValues[date] = total;
  });

  /* =====================================================
     حساب التراكمي
  ====================================================== */

  let cumulative = 0;

  const cumulativeValues = state.dates.map((date) => {
    cumulative += dailyValues[date] || 0;

    return Number(cumulative.toFixed(2));
  });

  /* =====================================================
     الإجمالي
  ====================================================== */

  const total = cumulativeValues.length
    ? cumulativeValues[cumulativeValues.length - 1]
    : 0;

  /* =====================================================
     متوسط الإنتاج اليومي
  ====================================================== */

  const daysCount = state.dates.length || 1;

  const average = total / daysCount;

  /* =====================================================
     إجمالي كل المنتجات
  ====================================================== */

  let allProductsTotal = 0;

  const allProduct = REFINERY_CUMULATIVE_PRODUCTS.all;

  state.dates.forEach((date) => {
    allProduct.fields.forEach((field) => {
      allProductsTotal += state.dailyByField[date]?.[field] || 0;
    });
  });

  /* =====================================================
     نسبة مساهمة المنتج
  ====================================================== */

  let contribution = 100;

  if (productKey !== "all" && allProductsTotal > 0) {
    contribution = (total / allProductsTotal) * 100;
  }

  /* =====================================================
     تحديث KPI
  ====================================================== */

  const totalElement = document.getElementById("refineryCumulativeTotal");

  const averageElement = document.getElementById("refineryCumulativeAverage");

  const productNameElement = document.getElementById(
    "refineryCumulativeProductName",
  );

  const contributionElement = document.getElementById(
    "refineryCumulativeContribution",
  );

  if (totalElement) {
    totalElement.textContent = total.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  if (averageElement) {
    averageElement.textContent = average.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  if (productNameElement) {
    productNameElement.textContent = product.label;
  }

  if (contributionElement) {
    if (productKey === "all") {
      contributionElement.textContent = "100% من إجمالي التكرير";
    } else {
      contributionElement.textContent = `${contribution.toFixed(1)}% من إجمالي التكرير`;
    }
  }

  /* =====================================================
     آخر يوم
  ====================================================== */

  const lastDayElement = document.getElementById("refineryCumulativeLastDay");

  if (lastDayElement) {
    const lastDate = state.currentDate.split("-");

    lastDayElement.textContent = `حتى ${lastDate[2]}/${lastDate[1]}/${lastDate[0]}`;
  }

  /* =====================================================
     تحديث الرسم
  ====================================================== */

  const canvas = document.getElementById("refineryCumulativeChart");

  if (!canvas || typeof Chart === "undefined") {
    return;
  }

  const labels = state.dates.map((date) => {
    const parts = date.split("-");

    return `${parts[2]}/${parts[1]}`;
  });

  /* =====================================================
     حذف الرسم السابق
  ====================================================== */

  if (state.chart) {
    state.chart.destroy();

    state.chart = null;
  }

  /* =====================================================
     إنشاء الرسم
  ====================================================== */

  const ctx = canvas.getContext("2d");

  state.chart = new Chart(ctx, {
    type: "line",

    data: {
      labels,

      datasets: [
        {
          label: `الإنتاج التراكمي — ${product.label}`,

          data: cumulativeValues,

          borderColor: "#f5c542",

          backgroundColor: "rgba(245, 197, 66, 0.12)",

          borderWidth: 3,

          fill: true,

          tension: 0.35,

          pointRadius: 3,

          pointHoverRadius: 6,

          pointBackgroundColor: "#f5c542",

          pointBorderColor: "#ffffff",

          pointBorderWidth: 2,
        },
      ],
    },

    options: {
      responsive: true,

      maintainAspectRatio: false,

      interaction: {
        mode: "index",

        intersect: false,
      },

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          rtl: true,

          textDirection: "rtl",

          displayColors: false,

          callbacks: {
            label: function (context) {
              return (
                "التراكمي: " +
                context.parsed.y.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }) +
                " طن"
              );
            },
          },
        },
      },

      scales: {
        x: {
          grid: {
            color: "rgba(255,255,255,0.05)",
          },

          ticks: {
            color: "rgba(255,255,255,0.45)",

            font: {
              size: 10,
            },
          },
        },

        y: {
          beginAtZero: true,

          grid: {
            color: "rgba(255,255,255,0.06)",
          },

          ticks: {
            color: "rgba(255,255,255,0.45)",

            font: {
              size: 10,
            },

            callback: function (value) {
              return Number(value).toLocaleString("en-US");
            },
          },
        },
      },
    },
  });
}

/* =========================================================
   الرسم عند التحميل
========================================================= */

function renderRefineryCumulativeChart() {
  const select = document.getElementById("refineryCumulativeProduct");

  const selectedProduct = select?.value || "all";

  updateRefineryCumulativeFilter(selectedProduct);
}

function updateRefinery2Visual(value) {
  const MAX = 1500;

  value = parseFloat(value) || 0;

  /* =====================================
       حساب النسبة
    ===================================== */

  const percentage = (value / MAX) * 100;

  const visualPercentage = Math.min(Math.max(percentage, 0), 100);

  /* =====================================
       الرقم الحالي
    ===================================== */

  const display = document.getElementById("refinery2Display");

  if (display) {
    display.textContent = value.toFixed(2);
  }

  /* =====================================
       النسبة
    ===================================== */

  const percent = document.getElementById("refinery2ProgressPercent");

  if (percent) {
    percent.textContent = percentage.toFixed(0) + "%";
  }

  /* =====================================
       شريط الإنتاج
    ===================================== */

  const progress = document.getElementById("refinery2ProgressBar");

  if (progress) {
    progress.style.setProperty("width", visualPercentage + "%", "important");

    progress.style.setProperty("display", "block", "important");
  }
}

function updatePlasticProductionDashboard() {
  const lines = [
    {
      name: "الأمبولة 1",
      qty: "plastic_bottle1_qty",
      eff: "plastic_bottle1_eff",
      missing: "plastic_bottle1_missing",
      stop: "plastic_bottle1_stop",

      cardQty: "plasticBottle1CardQty",
      ring: "plasticBottle1Ring",
      ringValue: "plasticBottle1RingValue",
      bar: "plasticBottle1Bar",
      stopCard: "plasticBottle1StopCard",
      missingCard: "plasticBottle1MissingCard",
    },

    {
      name: "الأمبولة 2",
      qty: "plastic_bottle2_qty",
      eff: "plastic_bottle2_eff",
      missing: "plastic_bottle2_missing",
      stop: "plastic_bottle2_stop",

      cardQty: "plasticBottle2CardQty",
      ring: "plasticBottle2Ring",
      ringValue: "plasticBottle2RingValue",
      bar: "plasticBottle2Bar",
      stopCard: "plasticBottle2StopCard",
      missingCard: "plasticBottle2MissingCard",
    },

    {
      name: "Spout 1",
      qty: "plastic_spout1_qty",
      eff: "plastic_spout1_eff",
      missing: "plastic_spout1_missing",
      stop: "plastic_spout1_stop",

      cardQty: "plasticSpout1CardQty",
      ring: "plasticSpout1Ring",
      ringValue: "plasticSpout1RingValue",
      bar: "plasticSpout1Bar",
      stopCard: "plasticSpout1StopCard",
      missingCard: "plasticSpout1MissingCard",
    },

    {
      name: "Spout 2",
      qty: "plastic_spout2_qty",
      eff: "plastic_spout2_eff",
      missing: "plastic_spout2_missing",
      stop: "plastic_spout2_stop",

      cardQty: "plasticSpout2CardQty",
      ring: "plasticSpout2Ring",
      ringValue: "plasticSpout2RingValue",
      bar: "plasticSpout2Bar",
      stopCard: "plasticSpout2StopCard",
      missingCard: "plasticSpout2MissingCard",
    },

    {
      name: "CAP",
      qty: "plastic_cap_qty",
      eff: "plastic_cap_eff",
      missing: "plastic_cap_missing",
      stop: "plastic_cap_stop",

      cardQty: "plasticCapCardQty",
      ring: "plasticCapRing",
      ringValue: "plasticCapRingValue",
      bar: "plasticCapBar",
      stopCard: "plasticCapStopCard",
      missingCard: "plasticCapMissingCard",
    },
  ];

  let totalProduction = 0;

  let totalEfficiency = 0;

  let efficiencyCount = 0;

  let totalDowntime = 0;

  let bestLine = null;

  lines.forEach((line) => {
    const qty = parseFloat(document.getElementById(line.qty)?.value) || 0;

    const eff = parseFloat(document.getElementById(line.eff)?.value) || 0;

    const missing =
      parseFloat(document.getElementById(line.missing)?.value) || 0;

    const stop = parseFloat(document.getElementById(line.stop)?.value) || 0;

    totalProduction += qty;

    totalDowntime += stop;

    if (eff > 0) {
      totalEfficiency += eff;

      efficiencyCount++;
    }

    if (!bestLine || eff > bestLine.eff) {
      if (eff > 0) {
        bestLine = {
          name: line.name,
          eff: eff,
        };
      }
    }

    /* =========================
       بطاقة الخط
    ========================= */

    const cardQty = document.getElementById(line.cardQty);

    if (cardQty) {
      cardQty.textContent = formatPlasticNumber(qty);
    }

    const ring = document.getElementById(line.ring);

    const ringValue = document.getElementById(line.ringValue);

    const safeEff = Math.max(0, Math.min(eff, 100));

    if (ring) {
      ring.style.setProperty("--eff", safeEff + "%");
    }

    if (ringValue) {
      ringValue.textContent = safeEff.toFixed(0) + "%";
    }

    const bar = document.getElementById(line.bar);

    if (bar) {
      bar.style.width = safeEff + "%";
    }

    const stopCard = document.getElementById(line.stopCard);

    if (stopCard) {
      stopCard.textContent = formatPlasticNumber(stop);
    }

    const missingCard = document.getElementById(line.missingCard);

    if (missingCard) {
      missingCard.textContent = formatPlasticNumber(missing);
    }
  });

  /* =================================================
     إجمالي الإنتاج
  ================================================= */

  const totalElement = document.getElementById("plasticTotalProduction");

  if (totalElement) {
    totalElement.textContent = formatPlasticNumber(totalProduction);
  }

  /* =================================================
     متوسط الكفاءة
  ================================================= */

  const averageEfficiency =
    efficiencyCount > 0 ? totalEfficiency / efficiencyCount : 0;

  const averageElement = document.getElementById("plasticAverageEfficiency");

  if (averageElement) {
    averageElement.textContent = averageEfficiency.toFixed(1) + "%";
  }

  /* =================================================
     إجمالي التوقف
  ================================================= */

  const downtimeElement = document.getElementById("plasticTotalDowntime");

  if (downtimeElement) {
    downtimeElement.textContent = formatPlasticNumber(totalDowntime);
  }

  /* =================================================
     أفضل خط
  ================================================= */

  const bestLineElement = document.getElementById("plasticBestLine");

  const bestLineEfficiency = document.getElementById(
    "plasticBestLineEfficiency",
  );

  if (bestLine) {
    if (bestLineElement) {
      bestLineElement.textContent = bestLine.name;
    }

    if (bestLineEfficiency) {
      bestLineEfficiency.textContent = "كفاءة " + bestLine.eff.toFixed(1) + "%";
    }
  } else {
    if (bestLineElement) {
      bestLineElement.textContent = "—";
    }

    if (bestLineEfficiency) {
      bestLineEfficiency.textContent = "لا توجد بيانات";
    }
  }
}

/* =========================================================
   تنسيق الأرقام
   ========================================================= */

function formatPlasticNumber(value) {
  return Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 0,
  });
}

function setPlasticProductionDetailsByRole(role) {
  const details = document.getElementById("plasticProductionDetails");

  if (!details) return;

  if (role === "admin" || role === "executive") {
    details.open = false;
    return;
  }

  if (role === "plastic") {
    details.open = true;
    return;
  }

  details.open = false;
}

/* =========================================================
   أهداف خطوط التعبئة
   عدّل هذه الأرقام لاحقًا حسب أهدافك الفعلية
========================================================= */

const packingTargets = {
  krones1: 18000,

  krones2: 18000,

  krones3: 18000,

  gea: 19200,

  runo: 6480,
};

/* =========================================================
   قراءة رقم بأمان
========================================================= */

function packingNumber(id) {
  const element = document.getElementById(id);

  if (!element) {
    return 0;
  }

  const rawValue = String(element.value ?? "")
    .replace(/,/g, "")
    .trim();

  if (rawValue === "") {
    return 0;
  }

  const value = Number(rawValue);

  return Number.isFinite(value) ? value : 0;
}

/* =========================================================
   PREMIX — MONTHLY CUMULATIVE PRODUCTION
   report_date = production_date + 1 day
========================================================= */

window.premixCumulativeState = {
  currentDate: null,
  dates: [],
  dailyProduction: {},
  chart: null,
};

async function loadPremixCumulativeChart() {
  const dateElement = document.getElementById("reportDateKey");

  if (!dateElement?.value) return;

  const currentReportDate = dateElement.value;

  // آخر يوم إنتاج مكتمل = تاريخ التقرير ناقص يوم
  const productionEndObject = new Date(currentReportDate + "T00:00:00");

  productionEndObject.setDate(productionEndObject.getDate() - 1);

  const formatDate = (date) =>
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

  const productionEndDate = formatDate(productionEndObject);

  // بداية شهر الإنتاج حسب تاريخ آخر يوم مكتمل
  const monthStart = currentReportDate.slice(0, 8) + "01";

  const dates = [];

  const start = new Date(monthStart + "T00:00:00");
  const end = new Date(productionEndDate + "T00:00:00");

  if (end >= start) {
    for (
      let date = new Date(start);
      date <= end;
      date.setDate(date.getDate() + 1)
    ) {
      dates.push(formatDate(date));
    }
  }

  // تهيئة إنتاج كل يوم بصفر، بما فيها الأيام التي لا إنتاج فيها
  const dailyProduction = {};

  dates.forEach((date) => {
    dailyProduction[date] = 0;
  });

  if (dates.length > 0) {
    // تقارير اليوم التالي تحتوي على إنتاج اليوم السابق
    const reportStartObject = new Date(monthStart + "T00:00:00");

    reportStartObject.setDate(reportStartObject.getDate() + 1);

    const reportStartDate = formatDate(reportStartObject);

    const reportEndObject = new Date(productionEndDate + "T00:00:00");

    reportEndObject.setDate(reportEndObject.getDate() + 1);

    const reportEndDate = formatDate(reportEndObject);

    const { data, error } = await supabaseClient
      .from("daily_reports")
      .select("report_date, field_name, field_value")
      .eq("factory", "feed")
      .eq("field_name", "premix1_prod")
      .gte("report_date", reportStartDate)
      .lte("report_date", reportEndDate);

    if (error) {
      console.error("PREMIX CUMULATIVE ERROR:", error);
      return;
    }

    // ربط كل تقرير بتاريخ الإنتاج السابق
    (data || []).forEach((row) => {
      if (!row.report_date) return;

      const reportDateObject = new Date(row.report_date + "T00:00:00");

      reportDateObject.setDate(reportDateObject.getDate() - 1);

      const productionDate = formatDate(reportDateObject);

      if (
        !Object.prototype.hasOwnProperty.call(dailyProduction, productionDate)
      ) {
        return;
      }

      // استخدام آخر قيمة للسجل إذا تكرر نفس الحقل والتاريخ
      dailyProduction[productionDate] = Number.parseFloat(row.field_value) || 0;
    });
  }

  window.premixCumulativeState = {
    currentDate: currentReportDate,
    productionEndDate,
    dates,
    dailyProduction,
    chart: window.premixCumulativeState?.chart || null,
  };

  renderPremixCumulativeChart();
}

function renderPremixCumulativeChart() {
  const state = window.premixCumulativeState;

  if (!state) return;

  // حساب الإنتاج التراكمي لكل يوم
  let cumulative = 0;

  const cumulativeValues = state.dates.map((date) => {
    cumulative += state.dailyProduction[date] || 0;
    return Number(cumulative.toFixed(2));
  });

  const total = cumulativeValues.length
    ? cumulativeValues[cumulativeValues.length - 1]
    : 0;

  // المتوسط يشمل جميع الأيام المعروضة، بما فيها أيام الصفر
  const average = state.dates.length ? total / state.dates.length : 0;

  const formatNumber = (value) =>
    value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const totalElement = document.getElementById("premixCumulativeTotal");

  const averageElement = document.getElementById("premixCumulativeAverage");

  const periodElement = document.getElementById("premixCumulativePeriod");

  const lastDayElement = document.getElementById("premixCumulativeLastDay");

  if (totalElement) {
    totalElement.textContent = formatNumber(total);
  }

  if (averageElement) {
    averageElement.textContent = formatNumber(average);
  }

  if (periodElement) {
    if (state.dates.length > 0) {
      const firstDate = state.dates[0];
      const lastDate = state.dates[state.dates.length - 1];

      periodElement.textContent =
        `من ${firstDate.slice(8, 10)}/${firstDate.slice(5, 7)}` +
        ` إلى ${lastDate.slice(8, 10)}/${lastDate.slice(5, 7)}`;
    } else {
      periodElement.textContent = "لا يوجد إنتاج مكتمل في هذا الشهر حتى الآن";
    }
  }

  if (lastDayElement) {
    lastDayElement.textContent = state.productionEndDate
      ? `حتى ${state.productionEndDate.slice(8, 10)}/${state.productionEndDate.slice(5, 7)}/${state.productionEndDate.slice(0, 4)}`
      : "لا يوجد يوم إنتاج مكتمل";
  }

  const canvas = document.getElementById("premixCumulativeChart");

  if (!canvas || typeof Chart === "undefined") return;

  if (state.chart) {
    state.chart.destroy();
    state.chart = null;
  }

  const labels = state.dates.map(
    (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}`,
  );

  state.chart = new Chart(canvas.getContext("2d"), {
    type: "line",

    data: {
      labels,

      datasets: [
        {
          label: "الإنتاج التراكمي للبريمكس",
          data: cumulativeValues,
          borderColor: "#f5c542",
          backgroundColor: "rgba(245, 197, 66, 0.12)",
          borderWidth: 3,
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: "#f5c542",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      interaction: {
        mode: "index",
        intersect: false,
      },

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          rtl: true,
          textDirection: "rtl",
          displayColors: false,

          callbacks: {
            label(context) {
              return "التراكمي: " + formatNumber(context.parsed.y) + " طن";
            },
          },
        },
      },

      scales: {
        x: {
          grid: {
            color: "rgba(255,255,255,0.05)",
          },

          ticks: {
            color: "rgba(255,255,255,0.45)",
            font: {
              size: 10,
            },
          },
        },

        y: {
          beginAtZero: true,

          grid: {
            color: "rgba(255,255,255,0.06)",
          },

          ticks: {
            color: "rgba(255,255,255,0.45)",
            font: {
              size: 10,
            },

            callback(value) {
              return Number(value).toLocaleString("en-US");
            },
          },
        },
      },
    },
  });
}

/* =========================================================
   تحديث لوحة التعبئة
========================================================= */

function updatePackingDashboard() {
  /* =======================================================
     كرونس
  ======================================================= */

  const krones1 =
    packingNumber("krones1a") +
    packingNumber("krones1b") +
    packingNumber("krones1c");

  const krones2 =
    packingNumber("krones2a") +
    packingNumber("krones2b") +
    packingNumber("krones2c");

  const krones3 =
    packingNumber("krones3a") +
    packingNumber("krones3b") +
    packingNumber("krones3c");

  /* =======================================================
     السمنة
  ======================================================= */

  const gea =
    packingNumber("geaa") + packingNumber("geab") + packingNumber("geac");

  /* =======================================================
     الرونو
  ======================================================= */

  const runo =
    packingNumber("shorta") + packingNumber("shortb") + packingNumber("shortc");

  /* =======================================================
     إجمالي الخطوط
  ======================================================= */

  const grandTotal = krones1 + krones2 + krones3 + gea + runo;

  /* =======================================================
     تحديث إجماليات الخطوط
  ======================================================= */

  setPackingText("krones1Total", krones1);
  setPackingText("krones2Total", krones2);
  setPackingText("krones3Total", krones3);

  setPackingText("geaTotal", gea);
  setPackingText("runoTotal", runo);

  /* =======================================================
     الأهداف
  ======================================================= */

  // تحديد عدد الورديات المدخلة لكل خط
  const krones1Shifts = ["krones1a", "krones1b", "krones1c"];

  const krones2Shifts = ["krones2a", "krones2b", "krones2c"];

  const krones3Shifts = ["krones3a", "krones3b", "krones3c"];

  // حساب الهدف حسب عدد الورديات المدخلة
  function getKronesDailyTarget(shiftIds) {
    const activeShifts = shiftIds.filter((id) => {
      const input = document.getElementById(id);
      return input && input.value.trim() !== "";
    }).length;

    return activeShifts * 18000;
  }

  updatePackingTarget("krones1", krones1, getKronesDailyTarget(krones1Shifts));

  updatePackingTarget("krones2", krones2, getKronesDailyTarget(krones2Shifts));

  updatePackingTarget("krones3", krones3, getKronesDailyTarget(krones3Shifts));

  updatePackingTarget("gea", gea);

  updatePackingTarget("runo", runo);

  /* =======================================================
     إجمالي التعبئة
  ======================================================= */

  setPackingText("packingGrandTotal", grandTotal);

  setPackingText("packingGrandTotalLarge", grandTotal);

  updateKronesProductionSummary();

  /* =======================================================
     الخطوط ذات الإنتاج
  ======================================================= */

  const lines = [
    {
      name: "كرونس 1",
      value: krones1,
      status: "krones1Status",
    },

    {
      name: "كرونس 2",
      value: krones2,
      status: "krones2Status",
    },

    {
      name: "كرونس 3",
      value: krones3,
      status: "krones3Status",
    },

    {
      name: "خط السمنة",
      value: gea,
      status: "geaStatus",
    },

    {
      name: "خط الرونو",
      value: runo,
      status: "runoStatus",
    },
  ];

  const activeLines = lines.filter((line) => line.value > 0).length;

  setPackingText("packingActiveLines", activeLines);

  /* =======================================================
     أعلى خط
  ======================================================= */

  const topLine = [...lines].sort((a, b) => b.value - a.value)[0];

  if (topLine && topLine.value > 0) {
    setPackingText("packingTopLine", topLine.name);

    setPackingText(
      "packingTopLineValue",
      formatPackingNumber(topLine.value) + " وحدة",
    );
  } else {
    setPackingText("packingTopLine", "—");

    setPackingText("packingTopLineValue", "0 وحدة");
  }

  /* =======================================================
     إجمالي شفتات كرونس فقط
  ======================================================= */

  const morning =
    packingNumber("krones1a") +
    packingNumber("krones2a") +
    packingNumber("krones3a");

  const evening =
    packingNumber("krones1b") +
    packingNumber("krones2b") +
    packingNumber("krones3b");

  const night =
    packingNumber("krones1c") +
    packingNumber("krones2c") +
    packingNumber("krones3c");

  setPackingText("kronesMorningTotal", morning);

  setPackingText("kronesEveningTotal", evening);

  setPackingText("kronesNightTotal", night);

  /* =======================================================
     حفظ الإجمالي في الحقل الأصلي إن وجد
  ======================================================= */

  const packingTotalField = document.getElementById("packing_total");

  if (packingTotalField) {
    packingTotalField.value = grandTotal.toFixed(2);
  }

  /* =======================================================
     تشغيل نظامك الحالي
  ======================================================= */

  if (typeof updateDashboard === "function") {
    updateDashboard();
  }
}

/* =========================================================
   تحديث الهدف
========================================================= */

/* =========================================================
   تحديث هدف خط التعبئة
   تحويل الهدف والإنتاج إلى أرقام آمنة
========================================================= */

function updatePackingTarget(line, value, targetOverride = null) {
  /* =======================================================
     تحويل الإنتاج والهدف إلى أرقام مؤكدة
  ======================================================= */

  const rawTarget = targetOverride ?? packingTargets[line];

  const target = Number(
    String(rawTarget ?? "")
      .replace(/,/g, "")
      .trim(),
  );

  const production = Number(
    String(value ?? "")
      .replace(/,/g, "")
      .trim(),
  );

  const safeTarget = Number.isFinite(target) && target > 0 ? target : 0;

  const safeProduction = Number.isFinite(production) ? production : 0;

  /* =======================================================
     حساب النسبة
  ======================================================= */

  const percent = safeTarget > 0 ? (safeProduction / safeTarget) * 100 : 0;

  const safePercent = Number.isFinite(percent) ? percent : 0;

  const displayPercent = Math.max(0, Math.min(safePercent, 100));

  /* =======================================================
     عرض النسبة
  ======================================================= */

  setPackingText(line + "TargetPercent", safePercent.toFixed(1) + "%");

  /* =======================================================
     عرض الهدف
  ======================================================= */

  setPackingText(line + "TargetValue", safeTarget);

  /* =======================================================
     شريط التقدم
  ======================================================= */

  const bar = document.getElementById(line + "Progress");

  if (bar) {
    bar.style.width = displayPercent + "%";
  }

  /* =======================================================
     حالة الخط
  ======================================================= */

  const status = document.getElementById(
    line === "gea"
      ? "geaStatus"
      : line === "runo"
        ? "runoStatus"
        : line + "Status",
  );

  if (!status) {
    return;
  }

  if (safeProduction <= 0) {
    status.style.background = "#666";

    status.style.boxShadow = "0 0 0 4px rgba(255,255,255,.025)";
  } else if (safePercent < 70) {
    status.style.background = "#e5a93d";

    status.style.boxShadow = "0 0 0 4px rgba(229,169,61,.10)";
  } else {
    status.style.background = "#62d989";

    status.style.boxShadow = "0 0 0 4px rgba(98,217,137,.10)";
  }
}

/* =========================================================
   أدوات
========================================================= */

function setPackingText(id, value) {
  const element = document.getElementById(id);

  if (!element) return;

  /* =========================================
     إذا كانت القيمة رقمًا حقيقيًا
     يتم تنسيقها كرقم
  ========================================= */

  if (typeof value === "number") {
    if (Number.isFinite(value)) {
      element.textContent = value.toLocaleString("en-US", {
        maximumFractionDigits: 2,
      });
    } else {
      element.textContent = "0";
    }

    return;
  }

  /* =========================================
     إذا كانت القيمة نصًا
     نعرضها كما هي
     
     مهم جدًا للنسب:
     31.5%
     
     والأسماء:
     كرونس 1
  ========================================= */

  if (value === null || value === undefined) {
    element.textContent = "0";
    return;
  }

  element.textContent = String(value);
}

/* =========================================================
   تنسيق الأرقام فقط
========================================================= */

function formatPackingNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return number.toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });
}

function updateKronesProductionSummary() {
  const morning =
    (parseFloat(document.getElementById("krones1a")?.value) || 0) +
    (parseFloat(document.getElementById("krones2a")?.value) || 0) +
    (parseFloat(document.getElementById("krones3a")?.value) || 0);

  const evening =
    (parseFloat(document.getElementById("krones1b")?.value) || 0) +
    (parseFloat(document.getElementById("krones2b")?.value) || 0) +
    (parseFloat(document.getElementById("krones3b")?.value) || 0);

  const night =
    (parseFloat(document.getElementById("krones1c")?.value) || 0) +
    (parseFloat(document.getElementById("krones2c")?.value) || 0) +
    (parseFloat(document.getElementById("krones3c")?.value) || 0);

  const dailyTotal = morning + evening + night;

  const morningElement = document.getElementById("kronesMorningTotal");

  const eveningElement = document.getElementById("kronesEveningTotal");

  const nightElement = document.getElementById("kronesNightTotal");

  const dailyElement = document.getElementById("kronesDailyTotal");

  if (morningElement) {
    morningElement.textContent = morning.toLocaleString("en-US");
  }

  if (eveningElement) {
    eveningElement.textContent = evening.toLocaleString("en-US");
  }

  if (nightElement) {
    nightElement.textContent = night.toLocaleString("en-US");
  }

  if (dailyElement) {
    dailyElement.textContent = dailyTotal.toLocaleString("en-US");
  }
}

function toggleSalesDashboard() {
  const content = document.getElementById("salesDashboardContent");

  const header = document.querySelector(".sales-command-header");

  const chevron = document.getElementById("salesDashboardChevron");

  if (!content || !header) return;

  const isCollapsed = content.classList.contains("collapsed");

  if (isCollapsed) {
    content.classList.remove("collapsed");

    header.classList.remove("collapsed");

    header.setAttribute("aria-expanded", "true");

    if (chevron) {
      chevron.textContent = "▼";
    }
  } else {
    content.classList.add("collapsed");

    header.classList.add("collapsed");

    header.setAttribute("aria-expanded", "false");

    if (chevron) {
      chevron.textContent = "◀";
    }
  }
}

/* =========================================================
   POWER DASHBOARD COLLAPSE
   ========================================================= */

function togglePowerDashboard() {
  const content = document.getElementById("powerDashboardContent");

  const header = document.querySelector(".power-command-header");

  const chevron = document.getElementById("powerDashboardChevron");

  if (!content || !header) return;

  const collapsed = content.classList.contains("collapsed");

  if (collapsed) {
    content.classList.remove("collapsed");
    header.classList.remove("collapsed");

    header.setAttribute("aria-expanded", "true");

    if (chevron) {
      chevron.textContent = "▼";
    }
  } else {
    content.classList.add("collapsed");
    header.classList.add("collapsed");

    header.setAttribute("aria-expanded", "false");

    if (chevron) {
      chevron.textContent = "◀";
    }
  }
}

/* =========================================================
   BLACK OIL TOTAL VISUAL
   ========================================================= */

/* =========================================================
   ELECTRICAL LOAD VISUAL
   ========================================================= */

function updateElectricalLoadVisual() {
  const minField = document.getElementById("min_electrical_load");

  const maxField = document.getElementById("max_electrical_load");

  const range = document.getElementById("electricalLoadRange");

  if (!minField || !maxField || !range) {
    return;
  }

  const min = Number(minField.value) || 0;

  const max = Number(maxField.value) || 0;

  if (max <= 0) {
    range.style.width = "0%";
    return;
  }

  const ratio = Math.max(0, Math.min(min / max, 1));

  range.style.width = `${ratio * 100}%`;
}

/* =========================================================
   POWER DASHBOARD VISUAL REFRESH
   ========================================================= */

function refreshPowerDashboardVisuals() {
  try {
    if (typeof updateBlackOilStockTotals === "function") {
      updateBlackOilStockTotals();
    }
  } catch (e) {
    console.warn("Black oil stock total update failed:", e);
  }

  try {
    updateElectricalLoadVisual();
  } catch (e) {
    console.warn("Electrical load visual update failed:", e);
  }
}

/* =========================================================
   FLOUR MILL — COMMAND CENTER
========================================================= */

function toggleFlourDashboard() {
  const content = document.getElementById("flourDashboardContent");
  const header = document.querySelector(".flour-command-header");
  const button = document.querySelector(".flour-command-toggle");

  if (!content || !header) return;

  const collapsed = content.classList.toggle("collapsed");

  header.classList.toggle("collapsed", collapsed);

  if (button) {
    button.setAttribute("aria-expanded", collapsed ? "false" : "true");
  }
}

function updateFlourDashboardKPIs() {
  /* =========================================
     استهلاك الحنطة اليومي
     المصدر الحقيقي = الحقول الأصلية
     ========================================= */

  const australian =
    Number(document.getElementById("aus_wheat_use")?.value) || 0;

  const iraqi = Number(document.getElementById("iraq_wheat_use")?.value) || 0;

  const russian = Number(document.getElementById("rus_wheat_use")?.value) || 0;

  const wheatTotal = australian + iraqi + russian;

  /* =========================================
     تحديث الإجمالي الأصلي
     ========================================= */

  const originalTotal = document.getElementById(
    "flour_wheat_consumption_total",
  );

  if (originalTotal) {
    originalTotal.textContent = wheatTotal.toFixed(2);
  }

  /* =========================================
     الإنتاج الكلي
     ========================================= */

  const production =
    Number(document.getElementById("flour_grand_total")?.value) || 0;

  /* =========================================
     كفاءة الاستخراج
     ========================================= */

  const efficiency =
    Number(document.getElementById("extraction_eff")?.value) || 0;

  /* =========================================
     إجمالي إنتاج التعبئة
     = الطحين + النخالة
     ========================================= */

  const flourPackaging =
    Number(document.getElementById("flour_packaging_stock")?.value) || 0;

  const branPackaging =
    Number(document.getElementById("bran_packaging_stock")?.value) || 0;

  const totalPackaging = flourPackaging + branPackaging;

  /* =========================================
     تحديث بطاقات الـDashboard
     ========================================= */

  const wheatEl = document.getElementById("flourDashConsumption");

  const productionEl = document.getElementById("flourDashProduction");

  const efficiencyEl = document.getElementById("flourDashEfficiency");

  const packagingEl = document.getElementById("flourDashStock");

  if (wheatEl) {
    wheatEl.textContent = wheatTotal.toFixed(2);
  }

  if (productionEl) {
    productionEl.textContent = production.toFixed(2);
  }

  if (efficiencyEl) {
    efficiencyEl.textContent = efficiency.toFixed(2);
  }

  if (packagingEl) {
    packagingEl.textContent = totalPackaging.toFixed(2);
  }
}

/* =========================
   تحديث مزيج الإنتاج
========================= */

function updateFlourDashboardOutput() {
  const f1 = Number(document.getElementById("flour_total_f1")?.value) || 0;

  const f3 = Number(document.getElementById("flour_total_f3")?.value) || 0;

  const bran = Number(document.getElementById("flour_total_wbran")?.value) || 0;

  const total = f1 + f3 + bran;

  const f1El = document.getElementById("flourDashF1");
  const f3El = document.getElementById("flourDashF3");
  const branEl = document.getElementById("flourDashBran");

  if (f1El) f1El.textContent = `${f1.toFixed(2)} طن`;
  if (f3El) f3El.textContent = `${f3.toFixed(2)} طن`;
  if (branEl) branEl.textContent = `${bran.toFixed(2)} طن`;

  const f1Bar = document.getElementById("flourDashF1Bar");
  const f3Bar = document.getElementById("flourDashF3Bar");
  const branBar = document.getElementById("flourDashBranBar");

  if (f1Bar) {
    f1Bar.style.width =
      total > 0 ? `${Math.min((f1 / total) * 100, 100)}%` : "0%";
  }

  if (f3Bar) {
    f3Bar.style.width =
      total > 0 ? `${Math.min((f3 / total) * 100, 100)}%` : "0%";
  }

  if (branBar) {
    branBar.style.width =
      total > 0 ? `${Math.min((bran / total) * 100, 100)}%` : "0%";
  }
}

/* =========================
   تحديث أرصدة الحنطة
========================= */

function updateFlourDashboardStock() {
  const aus = Number(document.getElementById("auseti")?.value) || 0;

  const rus = Number(document.getElementById("ruseti")?.value) || 0;

  const total = aus + rus;

  const ausEl = document.getElementById("flourDashAusStock");

  const rusEl = document.getElementById("flourDashRusStock");

  if (ausEl) {
    ausEl.textContent = `${aus.toFixed(2)} طن`;
  }

  if (rusEl) {
    rusEl.textContent = `${rus.toFixed(2)} طن`;
  }

  const ausBar = document.getElementById("flourDashAusStockBar");

  const rusBar = document.getElementById("flourDashRusStockBar");

  if (ausBar) {
    ausBar.style.width =
      total > 0 ? `${Math.min((aus / total) * 100, 100)}%` : "0%";
  }

  if (rusBar) {
    rusBar.style.width =
      total > 0 ? `${Math.min((rus / total) * 100, 100)}%` : "0%";
  }
}

/* =========================
   تحديث لوحة المطحنة كاملة
========================= */

function refreshFlourDashboard() {
  updateFlourDashboardKPIs();
  updateFlourDashboardOutput();
  updateFlourDashboardStock();
}

/* =========================
   التهيئة
========================= */

function initializeFlourDashboard() {
  const content = document.getElementById("flourDashboardContent");

  const header = document.querySelector(".flour-command-header");

  if (!content || !header) return;

  /* Dashboard مفتوح افتراضيًا */
  content.classList.remove("collapsed");
  header.classList.remove("collapsed");

  refreshFlourDashboard();
}

/* =========================================================
   FLOUR — RAW MATERIAL CONSUMPTION DASHBOARD
========================================================= */

function updateFlourRawDashboard() {
  const aus = Number(document.getElementById("aus_wheat_use")?.value) || 0;

  const iraq = Number(document.getElementById("iraq_wheat_use")?.value) || 0;

  const rus = Number(document.getElementById("rus_wheat_use")?.value) || 0;

  const total = aus + iraq + rus;

  /* =========================
     الإجمالي الأصلي للنظام
  ========================== */

  const originalTotal = document.getElementById(
    "flour_wheat_consumption_total",
  );

  if (originalTotal) {
    /*
      الحقل قد يكون input أو span
    */

    if ("value" in originalTotal) {
      originalTotal.value = total.toFixed(2);
    } else {
      originalTotal.textContent = total.toFixed(2);
    }
  }

  /* =========================
     Dashboard total
  ========================== */

  const dashboardTotal = document.getElementById("flourRawDashboardTotal");

  if (dashboardTotal) {
    dashboardTotal.textContent = total.toFixed(2);
  }

  /* =========================
     نسب الأنواع
  ========================== */

  const ausBar = document.getElementById("flourRawAusBar");

  const iraqBar = document.getElementById("flourRawIraqBar");

  const rusBar = document.getElementById("flourRawRusBar");

  if (ausBar) {
    ausBar.style.width =
      total > 0 ? `${Math.min((aus / total) * 100, 100)}%` : "0%";
  }

  if (iraqBar) {
    iraqBar.style.width =
      total > 0 ? `${Math.min((iraq / total) * 100, 100)}%` : "0%";
  }

  if (rusBar) {
    rusBar.style.width =
      total > 0 ? `${Math.min((rus / total) * 100, 100)}%` : "0%";
  }

  /*
    تحديث لوحة الـ Command Center
  */

  if (typeof refreshFlourDashboard === "function") {
    refreshFlourDashboard();
  }
}

/* =========================================================
   FLOUR — RAW MATERIAL STOCK DASHBOARD
========================================================= */

function updateFlourStockDashboard() {
  const aus = Number(document.getElementById("auseti")?.value) || 0;

  const iraq = Number(document.getElementById("iraqeti")?.value) || 0;

  const rus = Number(document.getElementById("ruseti")?.value) || 0;

  const total = aus + iraq + rus;

  /* =========================
     إجمالي المخزون
  ========================== */

  const totalEl = document.getElementById("flourStockDashboardTotal");

  if (totalEl) {
    totalEl.textContent = total.toFixed(2);
  }

  /* =========================
     نسب المخزون
     مقارنة بين الأنواع الثلاثة
  ========================== */

  const ausPercent = total > 0 ? (aus / total) * 100 : 0;

  const iraqPercent = total > 0 ? (iraq / total) * 100 : 0;

  const rusPercent = total > 0 ? (rus / total) * 100 : 0;

  /* =========================
     الأشرطة
  ========================== */

  const ausBar = document.getElementById("aus_stock_fill");

  const iraqBar = document.getElementById("iraq_stock_fill");

  const rusBar = document.getElementById("rus_stock_fill");

  if (ausBar) {
    ausBar.style.width = `${Math.min(ausPercent, 100)}%`;
  }

  if (iraqBar) {
    iraqBar.style.width = `${Math.min(iraqPercent, 100)}%`;
  }

  if (rusBar) {
    rusBar.style.width = `${Math.min(rusPercent, 100)}%`;
  }

  /* =========================
     النسب الرقمية
  ========================== */

  const ausPercentEl = document.getElementById("flourAusStockPercent");

  const iraqPercentEl = document.getElementById("flourIraqStockPercent");

  const rusPercentEl = document.getElementById("flourRusStockPercent");

  if (ausPercentEl) {
    ausPercentEl.textContent = `${ausPercent.toFixed(0)}%`;
  }

  if (iraqPercentEl) {
    iraqPercentEl.textContent = `${iraqPercent.toFixed(0)}%`;
  }

  if (rusPercentEl) {
    rusPercentEl.textContent = `${rusPercent.toFixed(0)}%`;
  }

  /* =========================
     حالات المخزون
  ========================== */

  updateFlourStockStatus("aus_stock_status", aus);

  updateFlourStockStatus("iraq_stock_status", iraq);

  updateFlourStockStatus("rus_stock_status", rus);

  /* =========================
     تحديث Dashboard الرئيسي
  ========================== */

  if (typeof refreshFlourDashboard === "function") {
    refreshFlourDashboard();
  }
}

/* =========================================================
   حالة المخزون
========================================================= */

function updateFlourStockStatus(elementId, value) {
  const el = document.getElementById(elementId);

  if (!el) return;

  if (value <= 0) {
    el.textContent = "نفاد المخزون";

    el.style.background = "rgba(220,53,69,.13)";

    el.style.borderColor = "rgba(220,53,69,.20)";

    el.style.color = "#ff8f9a";
  } else {
    el.textContent = "متوفر";

    el.style.background = "rgba(75,190,125,.12)";

    el.style.borderColor = "rgba(75,190,125,.15)";

    el.style.color = "#8ee0b2";
  }
}

/* =========================================================
   FLOUR — AUTOMATIC EXTRACTION EFFICIENCY
   ========================================================= */

function updateFlourExtractionEfficiency() {
  /* =========================
       إجمالي F1
       ========================= */

  const f1 = Number(document.getElementById("flour_total_f1")?.value) || 0;

  /* =========================
       الحنطة المطحونة
       ========================= */

  const groundWheat =
    Number(document.getElementById("flour_total_ground_wheat")?.value) || 0;

  /* =========================
       الحساب
       F1 ÷ الحنطة المطحونة × 100
       ========================= */

  let efficiency = 0;

  if (groundWheat > 0) {
    efficiency = (f1 / groundWheat) * 100;
  }

  /* =========================
       حماية
       ========================= */

  efficiency = Math.max(0, Math.min(efficiency, 100));

  /* =========================
       حفظ القيمة في الحقل الأصلي
       ========================= */

  const originalField = document.getElementById("extraction_eff");

  if (originalField) {
    originalField.value = efficiency.toFixed(2);
  }

  /* =========================
       الرقم داخل الحلقة
       ========================= */

  const display = document.getElementById("extractionEfficiencyDisplay");

  if (display) {
    display.textContent = efficiency.toFixed(2);
  }

  /* =========================
       تحريك الحلقة
       ========================= */

  const ring = document.getElementById("extractionRingProgress");

  if (ring) {
    const radius = 48;

    const circumference = 2 * Math.PI * radius;

    const offset = circumference - (efficiency / 100) * circumference;

    ring.style.strokeDasharray = circumference;

    ring.style.strokeDashoffset = offset;
  }

  /* =========================
       تحديث Dashboard العلوي
       ========================= */

  const dashboardDisplay = document.getElementById(
    "flourDashboardExtractionEfficiencyDisplay",
  );

  if (dashboardDisplay) {
    dashboardDisplay.textContent = efficiency.toFixed(2);
  }

  const dashboardRing = document.getElementById(
    "flourDashboardExtractionRingProgress",
  );

  if (dashboardRing) {
    const radius = 48;

    const circumference = 2 * Math.PI * radius;

    const offset = circumference - (efficiency / 100) * circumference;

    dashboardRing.style.strokeDasharray = circumference;

    dashboardRing.style.strokeDashoffset = offset;
  }
}

/* =========================================================
   FLOUR — PRODUCTION STOP VISUAL STATUS
   تحديث الحالة تلقائيًا عند التحميل أو التعديل
========================================================= */

function updateFlourStopVisualStatus() {
  const stops = [
    {
      line: "A",
      time: "astoptime",
      cause: "astopcause",
      status: "flourStopStatusA",
    },
    {
      line: "B",
      time: "bstoptime",
      cause: "bstopcause",
      status: "flourStopStatusB",
    },
    {
      line: "C",
      time: "cstoptime",
      cause: "cstopcause",
      status: "flourStopStatusC",
    },
    {
      line: "D",
      time: "dstoptime",
      cause: "dstopcause",
      status: "flourStopStatusD",
    },
    {
      line: "E",
      time: "estoptime",
      cause: "estopcause",
      status: "flourStopStatusE",
    },
    {
      line: "F",
      time: "fstoptime",
      cause: "fstopcause",
      status: "flourStopStatusF",
    },
  ];

  stops.forEach((stop) => {
    const timeEl = document.getElementById(stop.time);

    const causeEl = document.getElementById(stop.cause);

    const statusEl = document.getElementById(stop.status);

    const card = document.querySelector(
      `.flour-stop-card[data-line="${stop.line}"]`,
    );

    if (!card) return;

    /*
     * قراءة مدة التوقف الحالية
     */

    const minutes = parseFloat(timeEl?.value);

    /*
     * إزالة الحالات السابقة
     */

    card.classList.remove(
      "stop-normal",
      "stop-warning",
      "stop-danger",
      "has-stop",
    );

    /*
     * ==========================================
     * لا يوجد توقف
     * فقط عندما تكون القيمة:
     * فارغة أو 0
     * ==========================================
     */

    if (!Number.isFinite(minutes) || minutes <= 0) {
      if (statusEl) {
        statusEl.textContent = "لا يوجد توقف";
      }

      return;
    }

    /*
     * ==========================================
     * توقف قصير
     * أكثر من 0 وأقل من 30 دقيقة
     * ==========================================
     */

    if (minutes > 0 && minutes < 30) {
      card.classList.add("stop-normal", "has-stop");

      if (statusEl) {
        statusEl.textContent = `توقف قصير • ${minutes} دقيقة`;
      }

      return;
    }

    /*
     * ==========================================
     * توقف يحتاج متابعة
     * 30 إلى أقل من 120 دقيقة
     * ==========================================
     */

    if (minutes >= 30 && minutes < 120) {
      card.classList.add("stop-warning", "has-stop");

      if (statusEl) {
        statusEl.textContent = `يحتاج متابعة • ${minutes} دقيقة`;
      }

      return;
    }

    /*
     * ==========================================
     * توقف طويل
     * 120 دقيقة فأكثر
     * ==========================================
     */

    if (minutes >= 120) {
      card.classList.add("stop-danger", "has-stop");

      if (statusEl) {
        statusEl.textContent = `توقف طويل • ${minutes} دقيقة`;
      }
    }
  });
}

function initializeFlourStopVisuals() {
  const fields = [
    "astoptime",
    "astopcause",
    "bstoptime",
    "bstopcause",
    "cstoptime",
    "cstopcause",
    "dstoptime",
    "dstopcause",
    "estoptime",
    "estopcause",
    "fstoptime",
    "fstopcause",
  ];

  fields.forEach((id) => {
    const field = document.getElementById(id);

    if (!field) return;

    field.addEventListener("input", updateFlourStopVisualStatus);

    field.addEventListener("change", updateFlourStopVisualStatus);
  });

  updateFlourStopVisualStatus();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeFlourStopVisuals);
} else {
  initializeFlourStopVisuals();
}

/* =========================================================
   FLOUR — PACKAGING STATUS
========================================================= */

function updateFlourPackagingStatus() {
  const flour =
    Number(document.getElementById("flour_packaging_stock")?.value) || 0;

  const bran =
    Number(document.getElementById("bran_packaging_stock")?.value) || 0;

  const flourStatus = document.getElementById("flourPackagingStatus");

  const branStatus = document.getElementById("branPackagingStatus");

  updatePackagingStatusElement(flourStatus, flour);

  updatePackagingStatusElement(branStatus, bran);
}

function updatePackagingStatusElement(element, value) {
  if (!element) return;

  if (value <= 0) {
    element.textContent = "نفاد المخزون";

    element.style.color = "#ff9188";
  } else {
    element.textContent = "متوفر";

    element.style.color = "#8ee0b2";
  }
}
const originalUpdatePackagingStockVisual = window.updatePackagingStockVisual;

window.updatePackagingStockVisual = function (type) {
  if (typeof originalUpdatePackagingStockVisual === "function") {
    originalUpdatePackagingStockVisual(type);
  }

  updateFlourPackagingStatus();
};

/* =========================================================
   FLOUR — PRODUCTION HISTORY
   اليوم + آخر 3 أيام
========================================================= */

/* ---------------------------------------------------------
   حساب التاريخ السابق
--------------------------------------------------------- */

function getFlourPreviousDate(dateString, daysAgo) {
  const date = new Date(`${dateString}T00:00:00`);

  date.setDate(date.getDate() - daysAgo);

  return (
    date.getFullYear() +
    "-" +
    String(date.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(date.getDate()).padStart(2, "0")
  );
}

/* ---------------------------------------------------------
   تنسيق التاريخ للعرض
--------------------------------------------------------- */

function formatFlourHistoryDate(dateString, index) {
  if (index === 3) {
    return "اليوم";
  }

  const date = new Date(`${dateString}T00:00:00`);

  return (
    String(date.getDate()).padStart(2, "0") +
    "/" +
    String(date.getMonth() + 1).padStart(2, "0")
  );
}

/* =========================================================
   FLOUR — PRODUCTION HISTORY
   اليوم + آخر 3 أيام
========================================================= */

window.flourProductionHistoryChartInstance = null;

/* ---------------------------------------------------------
   الحصول على تاريخ سابق
--------------------------------------------------------- */

function getFlourPreviousDate(dateString, daysAgo) {
  const date = new Date(dateString + "T00:00:00");

  date.setDate(date.getDate() - daysAgo);

  return (
    date.getFullYear() +
    "-" +
    String(date.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(date.getDate()).padStart(2, "0")
  );
}

/* ---------------------------------------------------------
   قراءة إنتاج اليوم مباشرة من الشاشة
   المصدر الحقيقي = flour_grand_total
--------------------------------------------------------- */

function getFlourProductionFromScreen() {
  const totalEl = document.getElementById("flour_grand_total");

  if (!totalEl) {
    return 0;
  }

  const value = parseFloat(totalEl.value);

  return Number.isFinite(value) ? value : 0;
}

/* ---------------------------------------------------------
   حساب إنتاج يوم قديم من daily_reports
--------------------------------------------------------- */

function calculateFlourProductionFromRows(rows) {
  let sourceTotal = 0;
  let hasSourceData = false;

  /* ==========================================
     الحقول الأصلية لإنتاج الخطوط A → F
     ========================================== */

  for (let i = 1; i <= 6; i++) {
    const fields = [`line${i}_f1`, `line${i}_f3`, `line${i}_bran`];

    fields.forEach((fieldName) => {
      const row = rows.find((item) => item.field_name === fieldName);

      if (!row) {
        return;
      }

      const value = parseFloat(row.field_value);

      if (Number.isFinite(value)) {
        sourceTotal += value;
        hasSourceData = true;
      }
    });
  }

  /* ==========================================
     إذا كانت الحقول الأصلية موجودة
     نستخدمها لأنها المصدر الحقيقي
     ========================================== */

  if (hasSourceData) {
    return sourceTotal;
  }

  /* ==========================================
     توافق مع البيانات القديمة
     إذا كان هناك grand total محفوظ سابقًا
     ========================================== */

  let total = null;

  let f1 = null;
  let f3 = null;
  let bran = null;

  rows.forEach((row) => {
    const value = parseFloat(row.field_value);

    if (!Number.isFinite(value)) {
      return;
    }

    if (row.field_name === "flour_grand_total") {
      total = value;
    }

    if (row.field_name === "flour_total_f1") {
      f1 = value;
    }

    if (row.field_name === "flour_total_f3") {
      f3 = value;
    }

    if (row.field_name === "flour_total_wbran") {
      bran = value;
    }
  });

  if (total !== null) {
    return total;
  }

  return (f1 || 0) + (f3 || 0) + (bran || 0);
}
async function getFlourRowsForDate(date) {
  const { data, error } = await supabaseClient
    .from("daily_reports")
    .select("report_date,field_name,field_value")
    .eq("factory", "flour")
    .eq("report_date", date)
    .in("field_name", [
      "line1_f1",
      "line1_f3",
      "line1_bran",

      "line2_f1",
      "line2_f3",
      "line2_bran",

      "line3_f1",
      "line3_f3",
      "line3_bran",

      "line4_f1",
      "line4_f3",
      "line4_bran",

      "line5_f1",
      "line5_f3",
      "line5_bran",

      "line6_f1",
      "line6_f3",
      "line6_bran",

      /* دعم البيانات القديمة */
      "flour_grand_total",
      "flour_total_f1",
      "flour_total_f3",
      "flour_total_wbran",
    ]);

  if (error) {
    console.error("FLOUR DATE LOAD ERROR:", error);

    return [];
  }

  return data || [];
}
/* ==============================================
   FLOUR — MONTHLY CUMULATIVE PRODUCTION
   F1 + F3 + W.Bran
============================================== */

async function loadFlourProductionHistory() {
  const dateInput = document.getElementById("reportDateKey");
  const canvas = document.getElementById("flourCumulativeChart");

  if (!dateInput?.value || !canvas) return;

  const selectedDate = dateInput.value;
  const firstDate = selectedDate.slice(0, 7) + "-01";
  const lastDate = getFlourPreviousDate(selectedDate, 1);

  const requestId = (window.flourCumulativeRequestId || 0) + 1;
  window.flourCumulativeRequestId = requestId;

  // تكوين تواريخ الأيام المكتملة
  const dates = [];

  if (lastDate >= firstDate) {
    const cursor = new Date(firstDate + "T12:00:00");
    const end = new Date(lastDate + "T12:00:00");

    while (cursor <= end) {
      dates.push(
        cursor.getFullYear() +
          "-" +
          String(cursor.getMonth() + 1).padStart(2, "0") +
          "-" +
          String(cursor.getDate()).padStart(2, "0"),
      );

      cursor.setDate(cursor.getDate() + 1);
    }
  }

  // الحقول الأصلية لجميع الخطوط الستة
  const productionFields = [];

  for (let i = 1; i <= 6; i++) {
    productionFields.push(`line${i}_f1`, `line${i}_f3`, `line${i}_bran`);
  }

  // دعم التقارير القديمة
  productionFields.push(
    "flour_total_f1",
    "flour_total_f3",
    "flour_total_wbran",
    "flour_grand_total",
  );

  const dailyData = {};

  dates.forEach((date) => {
    dailyData[date] = {
      f1: 0,
      f3: 0,
      bran: 0,
      seen: {
        f1: false,
        f3: false,
        bran: false,
      },
      legacy: {},
      grand: null,
      unallocated: 0,
    };
  });

  if (dates.length) {
    const { data, error } = await supabaseClient
      .from("daily_reports")
      .select("report_date,field_name,field_value")
      .eq("factory", "flour")
      .gte("report_date", firstDate)
      .lte("report_date", lastDate)
      .in("field_name", productionFields)
      .limit(1000);

    if (error) {
      console.error("FLOUR CUMULATIVE ERROR:", error);
      return;
    }

    if (
      requestId !== window.flourCumulativeRequestId ||
      dateInput.value !== selectedDate
    )
      return;

    (data || []).forEach((row) => {
      const day = dailyData[row.report_date];

      if (!day) return;

      const value = Number(row.field_value);

      if (
        !Number.isFinite(value) ||
        String(row.field_value ?? "").trim() === ""
      )
        return;

      // البيانات الأصلية للخطوط الستة
      const match = /^line[1-6]_(f1|f3|bran)$/.exec(row.field_name);

      if (match) {
        const product = match[1];

        day[product] += value;
        day.seen[product] = true;

        return;
      }

      // الإجماليات التاريخية البديلة
      const legacyMap = {
        flour_total_f1: "f1",
        flour_total_f3: "f3",
        flour_total_wbran: "bran",
      };

      const product = legacyMap[row.field_name];

      if (product) {
        day.legacy[product] = value;
      }

      if (row.field_name === "flour_grand_total") {
        day.grand = value;
      }
    });
  }

  // استخدام الإجماليات القديمة فقط إذا لم تتوفر
  // بيانات المصدر الأصلي لنفس المنتج
  dates.forEach((date) => {
    const day = dailyData[date];

    let hasBreakdown = false;

    ["f1", "f3", "bran"].forEach((product) => {
      if (day.seen[product]) {
        hasBreakdown = true;
      } else if (Number.isFinite(day.legacy[product])) {
        day[product] = day.legacy[product];
        hasBreakdown = true;
      }
    });

    // دعم الأيام القديمة التي تحتوي فقط على إجمالي عام
    if (!hasBreakdown && Number.isFinite(day.grand)) {
      day.unallocated = day.grand;
    }
  });

  if (
    requestId !== window.flourCumulativeRequestId ||
    dateInput.value !== selectedDate
  )
    return;

  window.flourCumulativeState = {
    dates,
    dailyData,
    selectedDate,
  };

  const formatDate = (date) => date.split("-").reverse().join("/");

  const period = document.getElementById("flourCumulativePeriod");

  if (period) {
    period.textContent = dates.length
      ? `من ${formatDate(dates[0])} إلى ${formatDate(dates[dates.length - 1])}`
      : "لا توجد أيام مكتملة لهذا الشهر بعد";
  }

  updateFlourCumulativeFilter(
    document.getElementById("flourCumulativeProduct")?.value || "all",
  );
}

/* ==============================================
   FILTER + KPI + MONTHLY CHART
============================================== */

function updateFlourCumulativeFilter(productKey) {
  const state = window.flourCumulativeState;

  if (!state?.dates || !state.dailyData) return;

  const labels = {
    all: "كل المنتجات",
    f1: "F1",
    f3: "F3",
    bran: "W.Bran",
  };

  if (!Object.prototype.hasOwnProperty.call(labels, productKey)) {
    productKey = "all";
  }

  const format = (number) =>
    Number(number).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const getDailyValue = (date, key) => {
    const day = state.dailyData[date];

    if (!day) return 0;

    if (key === "all") {
      return day.f1 + day.f3 + day.bran + day.unallocated;
    }

    return day[key] || 0;
  };

  let cumulative = 0;

  const points = state.dates.map((date) => {
    cumulative += getDailyValue(date, productKey);
    return Number(cumulative.toFixed(2));
  });

  const total = points.length ? points[points.length - 1] : 0;

  const average = state.dates.length ? total / state.dates.length : 0;

  const allTotal = state.dates.reduce(
    (sum, date) => sum + getDailyValue(date, "all"),
    0,
  );

  const contribution =
    productKey === "all" ? 100 : allTotal > 0 ? (total / allTotal) * 100 : 0;

  const hasUnknownBreakdown = state.dates.some(
    (date) => state.dailyData[date]?.unallocated !== 0,
  );

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };

  setText("flourCumulativeTotal", format(total));

  setText("flourCumulativeAverage", format(average));

  setText("flourCumulativeProductName", labels[productKey]);

  const contributionText =
    productKey === "all"
      ? "100% من إجمالي إنتاج المطحنة"
      : hasUnknownBreakdown
        ? `${contribution.toFixed(1)}% من الإجمالي المسجل (توجد أيام قديمة دون تفصيل)`
        : `${contribution.toFixed(1)}% من إجمالي إنتاج المطحنة`;

  setText("flourCumulativeContribution", contributionText);

  const lastDate = state.dates[state.dates.length - 1];

  setText(
    "flourCumulativeLastDay",
    lastDate
      ? `حتى ${lastDate.split("-").reverse().join("/")}`
      : "لا توجد أيام مكتملة",
  );

  // الرسم التراكمي
  const canvas = document.getElementById("flourCumulativeChart");

  if (!canvas || typeof Chart === "undefined") return;

  if (
    window.flourProductionHistoryChartInstance &&
    typeof window.flourProductionHistoryChartInstance.destroy === "function"
  ) {
    window.flourProductionHistoryChartInstance.destroy();
  }

  window.flourProductionHistoryChartInstance = new Chart(
    canvas.getContext("2d"),
    {
      type: "line",

      data: {
        labels: state.dates.map(
          (date) => date.slice(8, 10) + "/" + date.slice(5, 7),
        ),

        datasets: [
          {
            label: `الإنتاج التراكمي — ${labels[productKey]}`,
            data: points,

            borderColor: "#f5c542",
            backgroundColor: "rgba(245,197,66,0.12)",

            borderWidth: 3,
            fill: true,
            tension: 0.35,

            pointRadius: 3,
            pointHoverRadius: 6,
            pointBackgroundColor: "#f5c542",
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2,
          },
        ],
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,

        interaction: {
          mode: "index",
          intersect: false,
        },

        plugins: {
          legend: {
            display: false,
          },

          tooltip: {
            rtl: true,
            textDirection: "rtl",
            displayColors: false,

            callbacks: {
              label: (context) => `التراكمي: ${format(context.parsed.y)} طن`,
            },
          },
        },

        scales: {
          x: {
            grid: {
              color: "rgba(255,255,255,0.05)",
            },

            ticks: {
              color: "rgba(255,255,255,0.45)",
              font: { size: 10 },
            },
          },

          y: {
            beginAtZero: true,

            grid: {
              color: "rgba(255,255,255,0.06)",
            },

            ticks: {
              color: "rgba(255,255,255,0.45)",
              callback: (value) => Number(value).toLocaleString("en-US"),
            },
          },
        },
      },
    },
  );

  // ضبط الرسم إذا كان القسم قد ظهر للتو
  setTimeout(() => {
    const chart = window.flourProductionHistoryChartInstance;

    if (chart?.canvas === canvas && canvas.isConnected) {
      chart.resize();
      chart.update();
    }
  }, 100);
}

function refreshFlourProductionHistory() {
  clearTimeout(window.flourProductionHistoryTimer);

  window.flourProductionHistoryTimer = setTimeout(() => {
    loadFlourProductionHistory();
  }, 500);
}

/* =========================================================
   FEED — FULL DASHBOARD REFRESH
   ========================================================= */

function refreshFeedDashboard() {
  updateNetFeedProduction();

  refreshFeedConsumption();

  updatePremixRate();

  updateFeedDashboardKPIs();
}

/* =========================================================
   FEED — PRODUCTION HISTORY
   ========================================================= */

function getFeedPreviousDate(dateString, daysAgo) {
  const date = new Date(`${dateString}T00:00:00`);

  date.setDate(date.getDate() - daysAgo);

  return (
    date.getFullYear() +
    "-" +
    String(date.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(date.getDate()).padStart(2, "0")
  );
}

function getFeedCurrentGrossProduction() {
  let gross = 0;

  for (let i = 1; i <= 6; i++) {
    gross += Number(document.getElementById(`feed_l${i}_total`)?.value) || 0;
  }

  return gross;
}

window.feedProductionComparisonChartInstance = null;

/* ============================================
   FEED — MONTHLY CUMULATIVE PRODUCTION
============================================ */

window.feedCumulativeState = window.feedCumulativeState || { chart: null };

async function loadFeedProductionHistory() {
  const dateInput = document.getElementById("reportDateKey");
  const canvas = document.getElementById("feedCumulativeChart");

  if (!dateInput?.value || !canvas) return;

  const reportDate = dateInput.value;
  const firstDay = reportDate.slice(0, 7) + "-01";
  const lastDay = getFeedPreviousDate(reportDate, 1);

  const dates = [];

  // تحديد أيام الشهر المكتملة فقط
  if (lastDay >= firstDay) {
    const cursor = new Date(firstDay + "T12:00:00");
    const end = new Date(lastDay + "T12:00:00");

    while (cursor <= end) {
      dates.push(
        cursor.getFullYear() +
          "-" +
          String(cursor.getMonth() + 1).padStart(2, "0") +
          "-" +
          String(cursor.getDate()).padStart(2, "0"),
      );

      cursor.setDate(cursor.getDate() + 1);
    }
  }

  // مصفوفة إنتاج الخطوط الستة لكل يوم
  const dailyByLine = {};

  dates.forEach((date) => {
    dailyByLine[date] = [0, 0, 0, 0, 0, 0];
  });

  // منع نتائج طلب قديم من الكتابة فوق تاريخ أحدث
  const requestId = (window.feedCumulativeRequestId || 0) + 1;
  window.feedCumulativeRequestId = requestId;

  if (dates.length) {
    const productionFields = [];

    for (let i = 1; i <= 6; i++) {
      productionFields.push(`feed_l${i}_m`, `feed_l${i}_e`, `feed_l${i}_n`);
    }

    const { data, error } = await supabaseClient
      .from("daily_reports")
      .select("report_date,field_name,field_value")
      .eq("factory", "feed")
      .gte("report_date", firstDay)
      .lte("report_date", lastDay)
      .in("field_name", productionFields);

    if (error) {
      console.error("FEED CUMULATIVE ERROR:", error);
      return;
    }

    if (
      requestId !== window.feedCumulativeRequestId ||
      document.getElementById("reportDateKey")?.value !== reportDate
    )
      return;

    (data || []).forEach((row) => {
      const match = /^feed_l([1-6])_[men]$/.exec(row.field_name || "");

      if (
        !match ||
        !Object.prototype.hasOwnProperty.call(dailyByLine, row.report_date)
      )
        return;

      const lineIndex = Number(match[1]) - 1;

      dailyByLine[row.report_date][lineIndex] += Number(row.field_value) || 0;
    });
  }

  if (
    requestId !== window.feedCumulativeRequestId ||
    document.getElementById("reportDateKey")?.value !== reportDate
  )
    return;

  window.feedCumulativeState = {
    ...window.feedCumulativeState,
    reportDate,
    dates,
    dailyByLine,
  };

  // تحديث فترة التقرير
  const period = document.getElementById("feedCumulativePeriod");

  if (period) {
    const display = (date) => date.split("-").reverse().join("/");

    period.textContent = dates.length
      ? `من ${display(dates[0])} إلى ${display(dates[dates.length - 1])}`
      : "لا توجد أيام مكتملة لهذا الشهر بعد";
  }

  updateFeedCumulativeFilter(
    document.getElementById("feedCumulativeLine")?.value || "all",
  );
}

/* ============================================
   FILTER + KPIs + CUMULATIVE CHART
============================================ */

function updateFeedCumulativeFilter(lineKey) {
  const state = window.feedCumulativeState;

  if (!state?.dates || !state.dailyByLine) return;

  const groups = {
    all: [1, 2, 3, 4, 5, 6],
    line1: [1],
    line2: [2],
    line3: [3],
    line4: [4],
    line5: [5],
    line6: [6],
  };

  if (!groups[lineKey]) lineKey = "all";

  let running = 0;

  const points = state.dates.map((date) => {
    const lineValues = state.dailyByLine[date] || [];

    const dailyTotal = groups[lineKey].reduce(
      (sum, line) => sum + (lineValues[line - 1] || 0),
      0,
    );

    running += dailyTotal;

    return Number(running.toFixed(2));
  });

  const total = points.length ? points[points.length - 1] : 0;

  const average = state.dates.length ? total / state.dates.length : 0;

  const allTotal = state.dates.reduce(
    (sum, date) =>
      sum + (state.dailyByLine[date] || []).reduce((a, b) => a + b, 0),
    0,
  );

  const percentage =
    lineKey === "all" ? 100 : allTotal ? (total / allTotal) * 100 : 0;

  const label = lineKey === "all" ? "كل الخطوط" : `الخط ${groups[lineKey][0]}`;

  const format = (value) =>
    Number(value).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };

  setText("feedCumulativeTotal", format(total));
  setText("feedCumulativeAverage", format(average));
  setText("feedCumulativeLineName", label);

  setText(
    "feedCumulativeContribution",
    `${percentage.toFixed(1)}% من إجمالي إنتاج الأعلاف`,
  );

  const last = state.dates[state.dates.length - 1];

  setText(
    "feedCumulativeLastDay",
    last ? `حتى ${last.split("-").reverse().join("/")}` : "لا توجد أيام مكتملة",
  );

  // رسم الخط التراكمي
  const canvas = document.getElementById("feedCumulativeChart");

  if (!canvas || typeof Chart === "undefined") return;

  if (state.chart) {
    state.chart.destroy();
    state.chart = null;
  }

  state.chart = new Chart(canvas.getContext("2d"), {
    type: "line",

    data: {
      labels: state.dates.map(
        (date) => date.slice(8, 10) + "/" + date.slice(5, 7),
      ),

      datasets: [
        {
          label: `الإنتاج التراكمي — ${label}`,
          data: points,

          borderColor: "#f5c542",
          backgroundColor: "rgba(245, 197, 66, 0.12)",

          borderWidth: 3,
          fill: true,
          tension: 0.35,

          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: "#f5c542",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      interaction: {
        mode: "index",
        intersect: false,
      },

      plugins: {
        legend: { display: false },

        tooltip: {
          rtl: true,
          textDirection: "rtl",
          displayColors: false,

          callbacks: {
            label: (ctx) => `التراكمي: ${format(ctx.parsed.y)} طن`,
          },
        },
      },

      scales: {
        x: {
          grid: {
            color: "rgba(255,255,255,0.05)",
          },
          ticks: {
            color: "rgba(255,255,255,0.45)",
            font: { size: 10 },
          },
        },

        y: {
          beginAtZero: true,
          grid: {
            color: "rgba(255,255,255,0.06)",
          },
          ticks: {
            color: "rgba(255,255,255,0.45)",
            font: { size: 10 },
            callback: (value) => Number(value).toLocaleString("en-US"),
          },
        },
      },
    },
  });
}

function refreshFeedProductionHistory() {
  clearTimeout(window.feedProductionHistoryTimer);

  window.feedProductionHistoryTimer = setTimeout(() => {
    loadFeedProductionHistory();
  }, 350);
}

/* =========================================================
   FEED — INITIALIZATION
   ========================================================= */

function initializeFeedDashboard() {
  const section = document.getElementById("feed");

  if (!section) return;

  /*
   * حساب الإنتاج
   */

  calculateFeed();

  /*
   * حساب المرتجع والصافي
   */

  updateNetFeedProduction();

  /*
   * حساب الاستهلاك
   */

  refreshFeedConsumption();

  /*
   * تحديث Dashboard
   */

  updateFeedDashboardKPIs();

  /*
   * تحميل الرسم التاريخي
   */

  loadFeedProductionHistory();

  updatePremixRate();
}

/* =========================================================
   PREMIX — PRODUCTION RATE
   ========================================================= */
function updatePremixRate() {
  const productionEl = document.getElementById("premix1_prod");

  const hoursEl = document.getElementById("premix1_hours");

  const rateEl = document.getElementById("premix1_rate");

  if (!productionEl || !hoursEl || !rateEl) {
    console.warn("PREMIX: elements not found");
    return;
  }

  const production = parseFloat(productionEl.value) || 0;

  const hours = parseFloat(hoursEl.value) || 0;

  const rate = hours > 0 ? production / hours : 0;

  console.log(
    "PREMIX RATE CALC:",
    "production =",
    production,
    "hours =",
    hours,
    "rate =",
    rate,
  );

  rateEl.value = rate.toFixed(1);
}

function applyFeedDashboardPermissions(role) {
  const feedApproveArea = document.querySelector(".feed-approval-area");

  const feedApproveBtn = document.getElementById("approveFeedBtn");

  const canApprove = role === "feed";

  if (feedApproveArea) {
    feedApproveArea.style.display = canApprove ? "flex" : "none";
  }

  if (feedApproveBtn) {
    feedApproveBtn.style.display = canApprove ? "inline-flex" : "none";
  }
}

function applyWaterApprovalPermissions(role) {
  const area = document.querySelector(".water-approval-area");
  const button = document.getElementById("approvewaterBtn");

  const isWaterFiltration =
    String(role).trim().toLowerCase() === "waterfiltration";

  if (area) {
    area.style.display = isWaterFiltration ? "flex" : "none";
  }

  if (button) {
    button.style.display = isWaterFiltration ? "inline-flex" : "none";
  }
}

function updateSugarProductTemperature() {
  const sourceEl = document.getElementById("dryer_temp");
  const dashboardEl = document.getElementById("sugartempratureDash");

  if (!sourceEl || !dashboardEl) return;

  const value = parseFloat(sourceEl.value);

  dashboardEl.textContent = Number.isFinite(value) ? value.toFixed(1) : "0.0";
}

/* =========================================================
   FLOUR — AUTOMATIC EXTRACTION EFFICIENCY
   F1 ÷ الحنطة المطحونة × 100
   ========================================================= */

function updateFlourExtractionEfficiency() {
  /* =========================
     إجمالي F1
  ========================== */

  const f1 = Number(document.getElementById("flour_total_f1")?.value) || 0;

  /* =========================
     الحنطة المطحونة
  ========================== */

  const groundWheat =
    Number(document.getElementById("flour_total_ground_wheat")?.value) || 0;

  /* =========================
     الحساب
  ========================== */

  let efficiency = 0;

  if (groundWheat > 0) {
    efficiency = (f1 / groundWheat) * 100;
  }

  /* =========================
     حماية
  ========================== */

  efficiency = Math.max(0, Math.min(efficiency, 100));

  /* =========================
     الحقل الأصلي
  ========================== */

  const originalField = document.getElementById("extraction_eff");

  if (originalField) {
    originalField.value = efficiency.toFixed(2);
  }

  /* =========================
     الحلقة الرئيسية
  ========================== */

  const dashboardDisplay = document.getElementById(
    "flourDashboardExtractionEfficiencyDisplay",
  );

  if (dashboardDisplay) {
    dashboardDisplay.textContent = efficiency.toFixed(2);
  }

  const dashboardRing = document.getElementById(
    "flourDashboardExtractionRingProgress",
  );

  if (dashboardRing) {
    const circumference = 2 * Math.PI * 48;

    const offset = circumference - (efficiency / 100) * circumference;

    dashboardRing.style.strokeDasharray = circumference;

    dashboardRing.style.strokeDashoffset = offset;
  }

  /* =========================
     الحلقة التفصيلية
  ========================== */

  const detailDisplay = document.getElementById("extractionEfficiencyDisplay");

  if (detailDisplay) {
    detailDisplay.textContent = efficiency.toFixed(2);
  }

  const detailRing = document.getElementById("extractionRingProgress");

  if (detailRing) {
    const circumference = 2 * Math.PI * 48;

    const offset = circumference - (efficiency / 100) * circumference;

    detailRing.style.strokeDasharray = circumference;

    detailRing.style.strokeDashoffset = offset;
  }
}

async function exportFlourReportPDF() {
  if (typeof html2pdf === "undefined") {
    alert("مكتبة PDF غير محمّلة. تحقق من اتصال الإنترنت.");
    return;
  }

  const reportDate =
    document.getElementById("reportDateKey")?.value ||
    new Date().toLocaleDateString("en-CA");

  const isMobileExport =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    window.matchMedia("(max-width: 700px) and (pointer: coarse)").matches;

  const getValue = (id) => {
    const el = document.getElementById(id);
    return Number(el?.value ?? el?.textContent) || 0;
  };

  const getText = (id) =>
    document.getElementById(id)?.value?.trim() ||
    document.getElementById(id)?.textContent?.trim() ||
    "";

  const fmt = (v) =>
    Number(v).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );

  const totalWheat =
    getValue("aus_wheat_use") +
    getValue("iraq_wheat_use") +
    getValue("rus_wheat_use");

  const production = getValue("flour_grand_total");
  const efficiency = getValue("extraction_eff");
  const flourPacked = getValue("flour_packaging_stock");
  const branPacked = getValue("bran_packaging_stock");

  const lineRows = [];

  let totalLineWheatInput = 0;

  for (let i = 1; i <= 6; i++) {
    const f1 = getValue(`line${i}_f1`);
    const f3 = getValue(`line${i}_f3`);
    const bran = getValue(`line${i}_bran`);

    const wheatInput = getValue(`line${i}_wheat_input`);

    const extractionField = document.getElementById(`line${i}_extraction`);

    const extraction = extractionField?.value || "—";

    totalLineWheatInput += wheatInput;

    lineRows.push(`
    <tr>
      <td>${String.fromCharCode(64 + i)}</td>
      <td>${fmt(wheatInput)}</td>
      <td>${esc(extraction === "—" ? "—" : extraction + "%")}</td>
      <td>${fmt(f1)}</td>
      <td>${fmt(f3)}</td>
      <td>${fmt(bran)}</td>
      <td>${fmt(f1 + f3 + bran)}</td>
    </tr>
    `);
  }

  const stopData = [
    ["A", "astoptime", "astopcause"],
    ["B", "bstoptime", "bstopcause"],
    ["C", "cstoptime", "cstopcause"],
    ["D", "dstoptime", "dstopcause"],
    ["E", "estoptime", "estopcause"],
    ["F", "fstoptime", "fstopcause"],
  ];

  const stopRows = stopData
    .map(([line, timeId, causeId]) => {
      const time = getValue(timeId);
      const cause = getText(causeId);
      if (time <= 0 && !cause) return "";

      return `
      <tr>
        <td>${line}</td>
        <td>${fmt(time)}</td>
        <td class="cause">
  <div class="cause-text" dir="auto">
    ${esc(cause || "—").replace(/\n/g, "<br>")}
  </div>
</td>
      </tr>
    `;
    })
    .join("");

  const notesData = [
    ["الجودة", "flour_quality_notes"],
    ["السلامة", "flour_safety_notes"],
    ["ملاحظات عامة", "flour_notes"],
  ];

  const notesHtml = notesData
    .map(([label, id]) => {
      const value = getText(id);
      if (!value) return "";
      return `
      <div class="note">
        <strong>${label}</strong>
        <div>${esc(value).replace(/\n/g, "<br>")}</div>
      </div>
    `;
    })
    .join("");

  const report = document.createElement("div");
  report.className = "flour-pdf-report";
  report.dir = "rtl";

  report.innerHTML = `
  <header class="report-header">
    <div class="report-brand">
      <img class="company-logo" src="${new URL("assets/logo.png", window.location.href).href}" alt="شعار الشركة">
      <div>
        <div class="company">شركة الاتحاد للصناعات الغذائية</div>
        <div class="report-title">التقرير اليومي — مصنع المطحنة</div>
        <div class="report-date">تاريخ التقرير: ${esc(reportDate)}</div>
      </div>
    </div>
  </header>

  <section>
    <h2>المؤشرات التشغيلية الرئيسية</h2>
    <table>
      <thead>
        <tr><th>المؤشر</th><th>القيمة</th><th>الوحدة</th></tr>
      </thead>
      <tbody>
        <tr><td>استهلاك  الحنطة</td><td>${fmt(totalWheat)}</td><td>طن</td></tr>
        <tr><td>الإنتاج  الكلي</td><td>${fmt(production)}</td><td>طن</td></tr>
        <tr><td>كفاءة   الاستخراج</td><td>${fmt(efficiency)}</td><td>%</td></tr>
        <tr><td>الطحين  المعبأ</td><td>${fmt(flourPacked)}</td><td>طن</td></tr>
        <tr><td>النخالة  المعبأة</td><td>${fmt(branPacked)}</td><td>طن</td></tr>
      </tbody>
    </table>
  </section>

  <section>
    <h2>جدول الإنتاج التفصيلي حسب خطوط المطحنة</h2>
    <table>
      <thead>
  <tr>
    <th>الخط</th>
    <th>الحنطة الداخلة (طن)</th>
    <th>نسبة الاستخراج (%)</th>
    <th>F1 (طن)</th>
    <th>F3 (طن)</th>
    <th>النخالة (طن)</th>
    <th>الإجمالي (طن)</th>
</tr>
</thead>
      <tbody>
        ${lineRows.join("")}
  <tr class="total-row">
    <th>الإجمالي</th>
    <th>${fmt(totalLineWheatInput)}</th>
    <th>—</th>
    <th>${fmt(getValue("flour_total_f1"))}</th>
    <th>${fmt(getValue("flour_total_f3"))}</th>
    <th>${fmt(getValue("flour_total_wbran"))}</th>
    <th>${fmt(production)}</th>
</tr>
      </tbody>
    </table>
  </section>

  <section>
    <h2>جدول استهلاك الحنطة وأرصدة المواد الخام</h2>
    <table>
      <thead>
        <tr><th>نوع الحنطة</th><th>الاستهلاك (طن)</th><th>الرصيد (طن)</th></tr>
      </thead>
      <tbody>
        <tr><td>الأسترالية</td><td>${fmt(getValue("aus_wheat_use"))}</td><td>${fmt(getValue("auseti"))}</td></tr>
        <tr><td>العراقية</td><td>${fmt(getValue("iraq_wheat_use"))}</td><td>${fmt(getValue("iraqeti"))}</td></tr>
        <tr><td>الروسية</td><td>${fmt(getValue("rus_wheat_use"))}</td><td>${fmt(getValue("ruseti"))}</td></tr>
      </tbody>
    </table>
  </section>

  ${
    stopRows
      ? `
    <section>
      <h2>جدول توقفات خطوط الإنتاج وأسبابها</h2>
      <table class="stop-table">
        <thead><tr><th>الخط</th><th>المدة (دقيقة)</th><th>سبب التوقف</th></tr></thead>
        <tbody>${stopRows}</tbody>
      </table>
    </section>
  `
      : ""
  }

  ${
    notesHtml
      ? `
    <section>
      <h2>الملاحظات التشغيلية والجودة والسلامة</h2>
      ${notesHtml}
    </section>
  `
      : ""
  }

  <footer>التقرير اليومي للمصانع | مصنع المطحنة</footer>
`;

  const style = document.createElement("style");
  style.textContent = `
    
.flour-pdf-report {
  box-sizing: border-box;
  width: ${isMobileExport ? "273mm" : "186mm"};
  margin: 0 auto;
  padding: 0;
  background: #ffffff !important;
  color: #243447 !important;
  font-family: Tahoma, Arial, sans-serif;
  font-size: 12pt;
  line-height: 1.5;
  direction: rtl;
  text-align: right;
  color-scheme: light;
}

.flour-pdf-report,
.flour-pdf-report * {
  box-sizing: border-box;
  opacity: 1 !important;
  text-shadow: none !important;
  box-shadow: none !important;
}

.flour-pdf-report * {
  color: #243447;
}

.flour-pdf-report .report-header {
  padding: 3mm 0 4mm;
  margin-bottom: 5mm;
  border-bottom: 2px solid #176b52;
  background: #ffffff !important;
}

.flour-pdf-report .report-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5mm;
  text-align: center;
}

.flour-pdf-report .company-logo {
  width: 24mm;
  height: 24mm;
  object-fit: contain;
}

.flour-pdf-report .company {
  font-size: 16pt;
  font-weight: 700;
  color: #176b52 !important;
}

.flour-pdf-report .report-title {
  font-size: 12pt;
  font-weight: 700;
  margin: 2mm 0;
  color: #243447 !important;
}

.flour-pdf-report .report-date {
  font-size: 9pt;
  color: #526477 !important;
}

.flour-pdf-report section {
  display: block;
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 auto 5mm !important;
  float: none !important;
  background: #ffffff !important;
}

.flour-pdf-report h2 {
  display: block;
  width: 100% !important;
  font-size: 11pt;
  margin: 0 0 2mm;
  padding: 2.5mm 3mm;
  background: #e8f3ee !important;
  color: #176b52 !important;
  border-right: 3px solid #176b52;
  text-align: right;
  break-after: avoid;
}



.flour-pdf-report table {
  display: table !important;
  width: 100% !important;
  min-width: 100% !important;
  max-width: 100% !important;
  margin: 0 auto 4mm !important;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9pt;
  background: #ffffff !important;
  direction: rtl;
  float: none !important;
  position: static !important;
  inset-inline: auto !important;
  transform: none !important;
  clear: both !important;
}



/* تنسيق جدول التوقفات فقط */
.flour-pdf-report table.stop-table {
  width: 100% !important;
  table-layout: fixed !important; 
}

.flour-pdf-report table.stop-table th:nth-child(1),
.flour-pdf-report table.stop-table td:nth-child(1) {
  width: 7% !important;
}

.flour-pdf-report table.stop-table th:nth-child(2),
.flour-pdf-report table.stop-table td:nth-child(2) {
  width: 15% !important;
}

.flour-pdf-report table.stop-table th:nth-child(3),
.flour-pdf-report table.stop-table td:nth-child(3) {
  width: 78% !important;
  white-space: normal !important;
  overflow-wrap: anywhere;
  word-break: normal;
  text-align: right;
}



.flour-pdf-report thead {
  display: table-header-group;
}

.flour-pdf-report tr {
  break-inside: avoid;
  page-break-inside: avoid;
}

.flour-pdf-report th,
.flour-pdf-report td {
  border: 1px solid #b9c9c2 !important;
  padding: 2mm 1.5mm;
  text-align: center;
  vertical-align: middle;
  overflow-wrap: anywhere;
  background: #ffffff !important;
  color: #243447 !important;
  font-weight: 400;
}

.flour-pdf-report thead th {
  background: #176b52 !important;
  color: #ffffff !important;
  font-weight: 700;
}

.flour-pdf-report .total-row th,
.flour-pdf-report .total-row td {
  background: #e8f3ee !important;
  color: #176b52 !important;
  font-weight: 700;
}

.flour-pdf-report .cause {
  text-align: right !important;
  direction: rtl;
  white-space: normal !important;
  vertical-align: middle;
  padding: 3mm 2.5mm !important;
}

.flour-pdf-report .cause-text {
  display: block;
  width: 100%;
  max-width: 100%;
  direction: auto;
  unicode-bidi: plaintext;
  text-align: start;
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: normal !important;
  line-height: 1.8;
  font-size: 9pt;
  box-sizing: border-box;
}

.flour-pdf-report .note {
  display: block;
  border: 1px solid #d4dce3;
  padding: 2mm 3mm;
  margin-bottom: 2mm;
  background: #ffffff !important;
  color: #243447 !important;
  break-inside: avoid;
}

.flour-pdf-report .note strong {
  color: #176b52 !important;
  display: block;
  margin-bottom: 1mm;
}

.flour-pdf-report footer {
  display: block;
  text-align: center;
  border-top: 1px solid #d4dce3;
  padding-top: 2mm;
  margin-top: 4mm;
  font-size: 8pt;
  color: #526477 !important;
  background: #ffffff !important;
}

  `;

  document.head.appendChild(style);

  report.style.position = "absolute";
  report.style.left = "0";
  report.style.top = "0";
  report.style.zIndex = "99999";
  report.style.width = isMobileExport ? "273mm" : "186mm";
  report.style.background = "#ffffff";
  report.style.transform = "none";

  document.body.appendChild(report);

  report.style.display = "block";
  report.style.visibility = "visible";
  report.style.opacity = "1";
  report.style.height = "auto";
  report.style.minHeight = "100px";
  report.style.maxHeight = "none";
  report.style.overflow = "visible";
  report.style.contain = "none";
  report.style.transform = "none";
  report.style.position = "relative";
  report.style.marginLeft = "auto";
  report.style.marginRight = "auto";
  report.style.width = isMobileExport ? "273mm" : "186mm";
  report.style.zIndex = "auto";

  /* =========================================
   MOBILE PDF - STABLE DOCUMENT LAYOUT
========================================= */

  report.querySelectorAll("section, table, header, footer").forEach((el) => {
    el.style.display = "block";
    el.style.visibility = "visible";
    el.style.height = "auto";
    el.style.overflow = "visible";
  });

  /* ==========================================
   MOBILE PDF EXPORT - INDEPENDENT ROUTE
   Desktop export remains unchanged
========================================== */

  const DR_USE_MOBILE_PDF_V2 = true;

  if (isMobileExport && DR_USE_MOBILE_PDF_V2) {
    try {
      await exportFlourPdfMobileIsolated(report, reportDate);
    } catch (error) {
      console.error("MOBILE FLOUR PDF ERROR:", error);

      alert("تعذر إنشاء PDF على الهاتف: " + (error.message || "خطأ غير معروف"));
    } finally {
      report.remove();
      style.remove();
    }

    return;
  }

  await new Promise((resolve) => setTimeout(resolve, 300));

  console.log("FLOUR PDF DIAGNOSTIC", {
    reportExists: document.body.contains(report),
    textLength: report.innerText.length,
    width: report.getBoundingClientRect().width,
    height: report.getBoundingClientRect().height,
    html2pdfLoaded: typeof html2pdf !== "undefined",
    logoLoaded: report.querySelector(".company-logo")?.naturalWidth,
  });

  console.log(
    "FLOUR PDF LAYOUT:",
    [...report.querySelectorAll("section, h2, table")].map((el) => ({
      tag: el.tagName,
      text: el.innerText.slice(0, 35),
      width: Math.round(el.getBoundingClientRect().width),
      left: Math.round(el.getBoundingClientRect().left),
      right: Math.round(el.getBoundingClientRect().right),
      parentWidth: Math.round(el.parentElement.getBoundingClientRect().width),
    })),
  );

  console.table(
    [...report.querySelectorAll("section, h2, table")].map((el, i) => {
      const r = el.getBoundingClientRect();
      const p = el.parentElement.getBoundingClientRect();

      return {
        index: i,
        element: el.tagName,
        text: el.innerText.slice(0, 25),
        width: Math.round(r.width),
        left: Math.round(r.left),
        right: Math.round(r.right),
        parentWidth: Math.round(p.width),
      };
    }),
  );

  try {
    const pdfOptions = {
      margin: [7, 7, 7, 7],
      filename: `تقرير-المطحنة-${reportDate}.pdf`,
      image: { type: "jpeg", quality: 0.98 },

      html2canvas: {
        scale: isMobileExport ? 1 : 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: true,
        scrollX: 0,
        scrollY: 0,
      },

      jsPDF: {
        unit: "mm",
        format: "a4",
        orientation: isMobileExport ? "landscape" : "portrait",
      },

      pagebreak: {
        mode: ["css", "legacy"],
        avoid: isMobileExport
          ? ["tr", ".note"]
          : ["section", "tr", ".kpi", ".note"],
      },
    };

    const worker = html2pdf().set(pdfOptions).from(report).toCanvas();

    const canvas = await worker.get("canvas");

    console.log("FLOUR PDF CANVAS:", {
      width: canvas.width,
      height: canvas.height,
      hasPixels: canvas.width > 0 && canvas.height > 0,
    });

    if (!canvas.width || !canvas.height) {
      throw new Error("PDF canvas is empty");
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Canvas context unavailable");
    }

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

    let contentSamples = 0;

    // فحص عينة من البكسلات لتجنب الحمل الزائد
    for (let i = 0; i < pixels.length; i += 128) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      const a = pixels[i + 3];

      if (a > 180 && (r < 235 || g < 235 || b < 235)) {
        contentSamples++;
      }
    }

    console.log("FLOUR PDF CONTENT CHECK:", {
      width: canvas.width,
      height: canvas.height,
      contentSamples,
    });

    if (contentSamples < 25) {
      throw new Error("PDF canvas appears blank on this device");
    }

    await worker.toPdf().save();
  } catch (error) {
    console.error("PDF EXPORT ERROR:", error);
    console.error("PDF EXPORT STACK:", error?.stack);
    alert("فشل تصدير PDF. افتح Console وانسخ الخطأ الأحمر.");
  } finally {
    report.remove();
    style.remove();
  }
}

/* ===============================================
   FLOUR PDF - MOBILE ISOLATED RENDERER
   Does not modify the desktop export
=============================================== */

async function exportFlourPdfMobileIsolated(sourceReport, reportDate) {
  /* Load mobile-only PDF libraries */

  const loadLibrary = async (url, isReady) => {
    if (isReady()) return;

    await new Promise((resolve, reject) => {
      const script = document.createElement("script");

      script.src = url;
      script.onload = resolve;
      script.onerror = () =>
        reject(new Error("تعذر تحميل مكتبة PDF على الهاتف"));

      document.head.appendChild(script);
    });

    if (!isReady()) {
      throw new Error("مكتبة PDF لم تصبح جاهزة");
    }
  };

  await loadLibrary(
    "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js",
    () => typeof window.html2canvas === "function",
  );

  await loadLibrary(
    "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js",
    () => typeof window.jspdf?.jsPDF === "function",
  );

  /* Create independent desktop-width report */

  const WIDTH = 1068;

  const host = document.createElement("div");

  host.id = "drFlourMobilePdfHost";

  host.style.cssText =
    "position:fixed!important;" +
    "left:0!important;top:0!important;" +
    `width:${WIDTH}px!important;` +
    "direction:ltr!important;" +
    "z-index:-1!important;" +
    "pointer-events:none!important;" +
    "overflow:visible!important;" +
    "background:#fff!important;";

  const copy = sourceReport.cloneNode(true);

  copy.id = "drFlourMobilePdfCopy";
  copy.dir = "rtl";

  copy.style.cssText =
    "position:relative!important;" +
    "left:0!important;top:0!important;" +
    "display:block!important;" +
    "visibility:visible!important;" +
    `width:${WIDTH}px!important;` +
    `min-width:${WIDTH}px!important;` +
    `max-width:${WIDTH}px!important;` +
    "margin:0!important;" +
    "transform:none!important;" +
    "overflow:visible!important;" +
    "background:#fff!important;" +
    "direction:rtl!important;";

  host.appendChild(copy);
  document.body.appendChild(host);

  try {
    /* Wait for fonts and images */

    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    await Promise.all(
      Array.from(copy.querySelectorAll("img"), (img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });

              img.addEventListener("error", resolve, { once: true });
            }),
      ),
    );

    /* Measure the entire report */

    const height = Math.ceil(copy.scrollHeight);

    if (height < 100 || height > 6500) {
      throw new Error("ارتفاع التقرير غير متوقع: " + height);
    }

    const reportBounds = copy.getBoundingClientRect();

    const boundaries = Array.from(copy.querySelectorAll("tr, h2, footer"))
      .map((el) =>
        Math.round(el.getBoundingClientRect().bottom - reportBounds.top),
      )
      .filter((v) => v > 0 && v <= height)
      .sort((a, b) => a - b);

    /* Render entire report independently */

    const canvas = await window.html2canvas(copy, {
      scale: 1,
      useCORS: true,
      backgroundColor: "#ffffff",

      scrollX: 0,
      scrollY: 0,

      x: 0,
      y: 0,

      width: WIDTH,
      height: height,

      windowWidth: 1280,
      windowHeight: Math.max(900, height),

      logging: false,
    });

    /* Validate canvas dimensions */

    if (canvas.width < WIDTH || canvas.height < 100) {
      throw new Error("صورة التقرير غير مكتملة");
    }

    /* Detect blank PDF captures */

    const probe = document.createElement("canvas");

    probe.width = 48;
    probe.height = 48;

    const probeCtx = probe.getContext("2d");

    probeCtx.drawImage(canvas, 0, 0, 48, 48);

    const sample = probeCtx.getImageData(0, 0, 48, 48).data;

    let colored = 0;

    for (let i = 0; i < sample.length; i += 4) {
      if (sample[i] < 225 || sample[i + 1] < 225 || sample[i + 2] < 225) {
        colored++;
      }
    }

    if (colored < 12) {
      throw new Error("التقرير المصور فارغ");
    }

    /* Create A4 landscape PDF */

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const usableW = 283;
    const usableH = 196;

    const maxSlice = Math.floor((canvas.width * usableH) / usableW);

    const scaleFactor = canvas.height / height;

    const cuts = boundaries.map((v) => Math.round(v * scaleFactor));

    /* Split image into separate pages */

    let start = 0;
    let page = 0;

    while (start < canvas.height) {
      const limit = Math.min(start + maxSlice, canvas.height);

      let end = limit;

      if (limit < canvas.height) {
        const suitable = cuts.filter(
          (v) => v > start + maxSlice * 0.7 && v <= limit,
        );

        if (suitable.length) {
          end = suitable[suitable.length - 1];
        }
      }

      const sliceHeight = end - start;

      if (sliceHeight <= 0) {
        throw new Error("تعذر تقسيم صفحات التقرير");
      }

      const slice = document.createElement("canvas");

      slice.width = canvas.width;
      slice.height = sliceHeight;

      const ctx = slice.getContext("2d");

      ctx.fillStyle = "#ffffff";

      ctx.fillRect(0, 0, slice.width, slice.height);

      ctx.drawImage(
        canvas,
        0,
        start,
        canvas.width,
        sliceHeight,
        0,
        0,
        canvas.width,
        sliceHeight,
      );

      if (page > 0) {
        pdf.addPage();
      }

      pdf.addImage(
        slice.toDataURL("image/jpeg", 0.94),
        "JPEG",
        7,
        7,
        usableW,
        (sliceHeight * usableW) / canvas.width,
      );

      start = end;
      page++;
    }

    console.info("FLOUR MOBILE PDF OK", {
      pages: page,
      width: canvas.width,
      height: canvas.height,
    });

    /* Download PDF */

    pdf.save(`تقرير-المطحنة-${reportDate}.pdf`);
  } finally {
    /* Always remove temporary mobile report */

    host.remove();
  }
}

/* =========================================================
   MILL — AUTOMATIC LINE EXTRACTION
   Extraction = F1 / Wheat Input × 100
========================================================= */

function updateLineExtractionForLine(line) {
  const f1Field = document.getElementById(`line${line}_f1`);
  const wheatField = document.getElementById(`line${line}_wheat_input`);
  const extractionField = document.getElementById(`line${line}_extraction`);

  if (!f1Field || !wheatField || !extractionField) return;

  const f1 = Number(f1Field.value);
  const wheat = Number(wheatField.value);

  let extraction = null;

  if (
    wheatField.value.trim() !== "" &&
    Number.isFinite(wheat) &&
    wheat > 0 &&
    Number.isFinite(f1) &&
    f1 >= 0
  ) {
    extraction = (f1 / wheat) * 100;
  }

  if (extraction === null) {
    extractionField.value = "—";

    updateLineExtractionRing(line, 0);

    return;
  }

  extractionField.value = extraction.toFixed(2);

  updateLineExtractionRing(line, extraction);
}

/* =========================================================
   تحديث الدونات
========================================================= */

function updateLineExtractionRing(line, value) {
  const ring = document.getElementById(`lineExtractionRing${line}`);

  if (!ring) return;

  const number = Number(value);

  const percent = Number.isFinite(number)
    ? Math.max(0, Math.min(number, 100))
    : 0;

  const circumference = 2 * Math.PI * 42;

  ring.style.strokeDasharray = circumference;

  ring.style.strokeDashoffset = circumference * (1 - percent / 100);
}

/* =========================================================
   تهيئة نسب الاستخراج عند تحميل الصفحة
========================================================= */

for (let line = 1; line <= 6; line++) {
  updateLineExtractionForLine(line);
}

for (let line = 1; line <= 6; line++) {
  const input = document.getElementById(`line${line}_extraction`);

  if (input) {
    updateLineExtractionRing(line, input.value);
  }
}

/* يبدأ فحص الحقول كل دقيقة */
setInterval(refreshAllFieldStaleStyles, 60 * 1000);
/* =====================================================
   ETIHAD — SMART KPI MOTION
   VERSION 1.0
===================================================== */

(() => {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const values = new Map();

  const effects = new WeakMap();

  let frame = 0;

  /* قراءة القيمة الحالية */

  const read = (element) => element.textContent.trim().replace(/,/g, "");

  /* تحديث المؤشرات المتغيرة فقط */

  function update() {
    frame = 0;

    for (const [element, oldValue] of values) {
      const newValue = read(element);

      if (oldValue === newValue) {
        continue;
      }

      values.set(element, newValue);

      /* تجاهل التغيرات الشكلية للأرقام */

      if (!newValue || !oldValue || Number(oldValue) === Number(newValue)) {
        continue;
      }

      /* تجاهل العناصر غير المعروضة */

      if (
        document.hidden ||
        reduced.matches ||
        !element.animate ||
        !element.isConnected ||
        !element.getClientRects().length
      ) {
        continue;
      }

      /* إيقاف التأثير السابق عند وصول قيمة أحدث */

      effects.get(element)?.cancel();

      const animation = element.animate(
        [
          {
            opacity: 0.65,
            backgroundColor: "rgba(53,190,135,0.20)",
          },

          {
            opacity: 1,
            backgroundColor: "transparent",
          },
        ],

        {
          duration: 360,
          easing: "ease-out",
        },
      );

      effects.set(element, animation);
    }
  }

  /* تجميع التحديثات المتزامنة */

  const watch = new MutationObserver(() => {
    if (!frame) {
      frame = requestAnimationFrame(update);
    }
  });

  /* تحديد المؤشرات التي تتم مراقبتها */

  function init() {
    const selectors = [
      ".feed-kpi-body strong",

      ".flour-kpi-value strong",

      ".sugar-stat strong",

      "#feedRawTotal",

      "#salesDashboardTotal",

      ".feed-material-group-title strong",
    ];

    document.querySelectorAll(selectors.join(",")).forEach((element) => {
      values.set(element, read(element));

      watch.observe(element, {
        childList: true,

        characterData: true,

        subtree: true,
      });
    });
  }

  /* تشغيل النظام */

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
