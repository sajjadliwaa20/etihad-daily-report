// =====================================================
// ETIHAD — OIL DAILY REPORT PDF
// =====================================================

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  const allowed = () =>
    ["admin", "executive"].includes(window.currentUserRole) ||
    (window.currentUserRole === "oil" && !window.currentUserSubsection);

  const dateKey = () => $("reportDateKey")?.value;

  const green = "#124938";
  const blue = "#105569";
  const amber = "#a4510d";
  const ink = "#142e38";

  const fmt = (x) =>
    x == null
      ? "—"
      : x.toLocaleString("en-US", {
          maximumFractionDigits: 3,
        });

  const pct = (x) => (x == null ? "—" : Number(x.toFixed(2)) + "%");

  const ratio = (v, d) => (v == null || !d ? null : pct((100 * v) / d));

  // =====================================================
  // إنشاء التقرير
  // =====================================================

  function draw(rows, day, key) {
    const raw = new Map(
      rows.map((r) => [r.field_name, String(r.field_value ?? "").trim()]),
    );

    // قراءة القيم الرقمية

    const n = (id) => {
      const s = raw.get(id);

      if (!s) return null;

      const clean = s
        .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
        .replace(/٫/g, ".")
        .replace(/٬/g, ",")
        .replace(/%|٪/g, "")
        .trim();

      if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(clean)) {
        throw Error("تحقق من القيمة الرقمية في " + id);
      }

      return Number(clean.replace(/,/g, ""));
    };

    const sum = (values) =>
      values.every((v) => v == null)
        ? null
        : values.reduce((a, b) => a + (b ?? 0), 0);

    const total = (ids) => sum(ids.map(n));

    // =====================================================
    // إعداد صفحة A4
    // =====================================================

    const canvas = document.createElement("canvas");

    canvas.width = 2400;
    canvas.height = 3394;

    const c = canvas.getContext("2d");

    c.scale(2, 2);

    // رسم المستطيلات

    const box = (x, y, w, h, color, r = 0) => {
      c.fillStyle = color;

      c.beginPath();

      if (r && c.roundRect) {
        c.roundRect(x, y, w, h, r);
      } else {
        c.rect(x, y, w, h);
      }

      c.fill();
    };

    // الخطوط

    const font = (s) =>
      "700 " +
      s +
      'px "IBM Plex Sans Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif';

    // رسم النصوص العربية والإنجليزية

    function label(v, x, y, w, s = 19, color = ink) {
      const t = String(v ?? "—");

      c.direction = /[\u0600-\u06ff]/.test(t) ? "rtl" : "ltr";

      c.font = font(s);

      c.fillStyle = color;

      c.textAlign = "center";

      c.textBaseline = "middle";

      c.fillText(t, x, y, w);
    }

    // =====================================================
    // إنشاء الجداول
    // =====================================================

    function table(
      x,
      y,
      w,
      title,
      heads,
      data,
      parts,
      color = green,
      h = 49,
      highlight = false,
    ) {
      box(x, y, w, 54, color, 13);

      box(x, y + 30, w, 24, color);

      label(title, x + w / 2, y + 26, w - 22, 22, "white");

      y += 54;

      [heads, ...data].forEach((row, i) => {
        let pos = x + w;

        row.forEach((v, j) => {
          const width = w * parts[j];

          pos -= width;

          const bold = highlight && i === data.length;

          box(pos, y, width, h, "#cddbdc");

          box(
            pos + 1,
            y + 1,
            width - 2,
            h - 2,
            !i ? "#e7eef2" : bold ? "#ddf4e8" : i % 2 ? "#ffffff" : "#f4f8f9",
          );

          const isPct = String(v).endsWith("%");

          const shade =
            isPct && parseFloat(v) === 0
              ? "#f0f2f3"
              : isPct && parseFloat(v) > 100
                ? "#fff0d2"
                : "#e4f3ed";

          if (isPct) {
            box(pos + width * 0.08, y + 8, width * 0.84, h - 16, shade, 8);
          }

          label(
            v,
            pos + width / 2,
            y + h / 2,
            width - 12,

            i === 0 ? 16 : j === 0 ? 17 : 19,

            !i
              ? "#425463"
              : bold || isPct
                ? green
                : v === "—"
                  ? "#809499"
                  : ink,
          );
        });

        y += h;
      });
    }

    // =====================================================
    // رأس التقرير
    // =====================================================

    box(0, 0, 1200, 1697, "white");

    box(32, 32, 1136, 114, green, 18);

    label("ETIHAD", 1040, 81, 186, 34, "#ffffff");

    label("الصناعات الغذائية", 1040, 115, 192, 16, "#d5e6d9");

    label(
      "التقرير اليومي لمصنع تكرير الزيوت النباتية",
      598,
      76,
      655,
      31,
      "white",
    );

    label(
      "VEGETABLE OIL REFINERY    /    DAILY PRODUCTION",
      598,
      117,
      630,
      15,
      "#e6ca80",
    );

    // تاريخ الإنتاج

    box(49, 48, 194, 82, "#fff8e8", 12);

    label("تاريخ الإنتاج", 146, 69, 180, 16, amber);

    label(day.split("-").reverse().join("."), 146, 104, 182, 24);

    // =====================================================
    // قسم التكرير
    // =====================================================

    const oils = ["زهرة الشمس", "الأولين", "السمن النباتي", "الشورتنينغ"];

    const lineNames = [...oils.slice(0, 3), "الستيارين", oils[3]];

    const line1 = ["sunflower", "olein", "ghee", "stearin", "shortening"].map(
      (k) => n("refinery1_" + k),
    );

    const a = sum(line1);

    const b = n("refinery2");

    const names = lineNames.filter((_, i) => line1[i] > 0);

    const combined = a == null || b == null ? null : a + b;

    // =====================================================
    // أرصدة الزيوت الخام
    // =====================================================

    table(
      794,
      170,
      374,

      "أرصدة الزيوت الخام",

      ["نوع الزيت", "طن"],

      ["sunflower", "olein", "palm", "stearin"].map((k, i) => [
        ["عباد الشمس", "الأولين", "النخيل", "الستيارين"][i],

        fmt(n("raw_" + k + "_stock")),
      ]),

      [0.57, 0.43],

      green,

      53,
    );

    // =====================================================
    // جدول إنتاج التكرير والكفاءة
    // =====================================================

    table(
      32,
      170,
      740,

      "قسم التكرير",

      ["الخط", "المنتج", "الإنتاج (طن)", "الكفاءة"],

      [
        [
          "الأول",

          names.length > 1 ? "عدة منتجات" : names[0] || "—",

          fmt(a),

          ratio(a, 1200),
        ],

        ["الثاني", "زهرة الشمس", fmt(b), ratio(b, 1500)],

        ["الإجمالي", "الخطّان", fmt(combined), ratio(combined, 2700)],
      ],

      [0.19, 0.36, 0.23, 0.22],

      green,

      53,

      true,
    );

    // تفاصيل منتجات الخط الأول

    label(
      "الخط الأول   |   " +
        lineNames.map((k, i) => k + " " + fmt(line1[i])).join("   •   "),

      402,
      463,
      730,
      16,
      green,
    );

    // =====================================================
    // مصنع اللدائن
    // =====================================================

    const machines = (keys, labels) =>
      keys.map((k, i) => [
        labels[i],

        fmt(n("plastic_" + k + "_qty")),

        pct(n("plastic_" + k + "_eff")),
      ]);

    const mh = ["الماكينة", "الإنتاج (عدد)", "الكفاءة"];

    table(
      610,
      513,
      558,

      "مصنع اللدائن",

      mh,

      machines(
        ["bottle1", "bottle2", "spout1", "spout2", "cap"],

        ["الأمبولة 1", "الأمبولة 2", "Spout 1", "Spout 2", "Cap"],
      ),

      [0.39, 0.35, 0.26],

      green,
    );

    // =====================================================
    // التجميع والسداد المعدني
    // =====================================================

    table(
      32,
      513,
      558,

      "التجميع والسداد المعدني",

      mh,

      machines(
        ["assembly1", "assembly2", "metalcap", "ust", "welding"],

        ["التجميع 1", "التجميع 2", "السداد المعدني", "UST", "اللحام"],
      ),

      [0.39, 0.35, 0.26],

      blue,
    );

    // =====================================================
    // منتجات خط الرونو
    // =====================================================

    const products = [
      ...new Set(
        ["a", "b", "c"]

          .filter((k) => n("short" + k) > 0)

          .map((k) => raw.get("short" + k + "_product"))

          .filter(Boolean),
      ),
    ];

    const runo =
      products.length === 1
        ? "الرونو • " + products[0]
        : products.length
          ? "الرونو • متنوع"
          : "الرونو";

    // =====================================================
    // خطوط التعبئة
    // =====================================================

    const pack = ["krones1", "krones2", "krones3", "gea", "short"].map(
      (k, i) => {
        const ids = ["a", "b", "c"].map((s) => k + s);

        const v = ids.map(n);

        const qty = sum(v);

        const target =
          i < 3
            ? 18000 * v.filter((t) => t != null).length
            : i === 3
              ? 19200
              : 6480;

        return [
          ["كرونس 1", "كرونس 2", "كرونس 3", "السمنة", runo][i],

          i === 3 ? "علبة" : "كارتون",

          ...v.map(fmt),

          fmt(qty),

          ratio(qty, target),
        ];
      },
    );

    table(
      32,
      884,
      1136,

      "إنتاج خطوط التعبئة حسب الوردية",

      ["الخط", "الوحدة", "صباحي", "مسائي", "ليلي", "المجموع", "تحقيق الهدف"],

      pack,

      [0.17, 0.12, 0.14, 0.14, 0.14, 0.15, 0.14],

      green,

      44,
    );

    // =====================================================
    // أرصدة ومبيعات الزيوت المعبأة فقط
    // =====================================================

    const sun = ["1_1lirq", "1l", "1_1l15", "900", "750"];

    const groups = [
      sun,

      ["18l_big", "20kg"],

      ["5l", "6l", "10l", "12l", "14l", "18l"],

      ["20kg"],
    ];

    const packed = groups.map((sizes, i) => {
      const prefix = ["sun", "olein", "ghee", "shortening"][i];

      return [
        oils[i],

        fmt(
          total(
            sizes.map((k) => prefix + "_" + k.replace("_big", "") + "_stock"),
          ),
        ),

        fmt(total(sizes.map((k) => prefix + "_sales_" + k))),
      ];
    });

    table(
      610,
      1224,
      558,

      "أرصدة ومبيعات المعبّأ (طن)",

      ["المنتج", "الرصيد", "المبيعات"],

      packed,

      [0.4, 0.3, 0.3],

      amber,

      47,
    );

    // =====================================================
    // تفاصيل مبيعات زهرة الشمس
    // =====================================================

    table(
      32,
      1224,
      558,

      "مبيعات زهرة الشمس (طن)",

      ["العبوة", "المبيعات"],

      sun.map((k, i) => [
        ["1 لتر وزارة", "1 لتر", "1 لتر × 15", "900 مل", "750 مل"][i],

        fmt(n("sun_sales_" + k)),
      ]),

      [0.58, 0.42],

      blue,

      39,
    );

    // =====================================================
    // الملاحظات العامة
    // =====================================================

    box(32, 1530, 1136, 98, "#fff5e8", 12);

    label("الملاحظات", 1074, 1578, 155, 19, amber);

    const note = raw.get("oil_notes") || "—";

    c.font = font(17);

    const lines = [];

    for (const para of note.split(/\r?\n/)) {
      let line = "";

      for (const ch of para) {
        if (c.measureText(line + ch).width > 913) {
          lines.push(line);

          line = "";
        }

        line += ch;
      }

      lines.push(line);
    }

    for (let i = 0; i < Math.min(lines.length, 3); i++) {
      label(
        lines[i],

        516,

        1578 + 26 * (i - (Math.min(lines.length, 3) - 1) / 2),

        920,

        17,
      );
    }

    // =====================================================
    // تذييل التقرير
    // =====================================================

    label(
      rows.some((r) => r.carried)
        ? "مسودة • تشمل قيماً من أيام سابقة • المبيعات للمعبأ فقط"
        : "بيانات التاريخ المحدد • المبيعات للمعبأ فقط",

      600,
      1650,
      1120,
      15,
      green,
    );

    label(
      "ETIHAD   /   OIL     •     " + key + "     /     01",

      600,
      1680,
      1100,
      13,
      "#607a80",
    );

    // =====================================================
    // إنشاء ملف PDF
    // =====================================================

    const pdf = new window.jspdf.jsPDF("p", "mm", "a4");

    const add = () =>
      pdf.addImage(
        canvas.toDataURL("image/jpeg", 0.96),

        "JPEG",

        0,
        0,
        210,
        297,
      );

    add();

    // صفحات إضافية للملاحظات الطويلة

    for (let i = 3; i < lines.length; i += 40) {
      pdf.addPage();

      box(0, 0, 1200, 1697, "white");

      box(32, 32, 1136, 94, green, 15);

      label(
        "تتمة ملاحظات مصنع الزيت  •  " + day,

        600,
        79,
        1100,
        25,
        "white",
      );

      lines.slice(i, i + 40).forEach((t, j) => {
        label(t, 600, 176 + j * 36, 1110, 20);
      });

      add();
    }

    return pdf;
  }

  // =====================================================
  // وظيفة تصدير التقرير
  // =====================================================

  let busy = false;

  window.exportOilReportPDF = async function () {
    if (busy || !allowed()) return;

    const btn = $("oilPdfBtn");

    const key = dateKey();

    if (!key || !window.jspdf?.jsPDF) {
      return alert("تحقق من اختيار التاريخ وتحميل مكتبة PDF.");
    }

    if (window.isHistoricalEditMode) {
      return alert("احفظ تعديلات التقرير أولاً.");
    }

    busy = true;

    if (btn) {
      btn.textContent = "جارٍ إعداد التقرير…";
    }

    try {
      // تاريخ الإنتاج السابق

      const d = new Date(key + "T00:00:00Z");

      d.setUTCDate(d.getUTCDate() - 1);

      const day = d.toISOString().slice(0, 10);

      // جلب بيانات مصنع الزيت فقط

      const { data, error } = await supabaseClient

        .from("daily_reports")

        .select("field_name,field_value")

        .eq("factory", "oil")

        .eq("report_date", key);

      if (error) {
        throw Error("تعذر تحميل بيانات الزيت. تحقق من الاتصال والصلاحيات.");
      }

      // دمج البيانات الموروثة الظاهرة في الموقع

      const carried = window.oilCarry;

      if (carried?.key === key && !window.isHistoricalEditMode) {
        const saved = new Set(data.map((r) => r.field_name));

        for (const row of carried.rows) {
          const el = document.getElementById(row.field_name);

          const value = String(row.field_value ?? "").trim();

          if (!value || saved.has(row.field_name)) {
            continue;
          }

          if (!el?.closest("#oil") || el.value.trim() !== value) {
            continue;
          }

          if (window.dailyReportDirtyFields?.has(el.id)) {
            continue;
          }

          data.push({
            ...row,
            carried: true,
          });
        }
      }

      console.log("OIL PDF DATA:", {
        reportDate: key,

        totalFields: data.length,

        inheritedFields: data.filter((r) => r.carried).length,
      });

      // التأكد من وجود بيانات

      if (
        !data?.some(
          (r) =>
            String(r.field_value ?? "").trim() &&
            document.getElementById(r.field_name)?.closest("#oil, #sales_oil"),
        )
      ) {
        throw Error("لا توجد بيانات زيت محفوظة متاحة لهذا التاريخ.");
      }

      // انتظار تحميل الخطوط

      await document.fonts?.ready;

      // التأكد من عدم تغيير الحساب أو التاريخ

      if (!allowed() || dateKey() !== key) {
        throw Error("تغيّر الحساب أو التاريخ. أعد التصدير.");
      }

      // تنزيل التقرير

      draw(data, day, key).save("Etihad-Oil-" + day + ".pdf");
    } catch (e) {
      console.error("Oil PDF", e);

      alert(e.message);
    } finally {
      busy = false;

      if (btn) {
        btn.textContent = "تصدير تقرير الزيت PDF";
      }
    }
  };

  // =====================================================
  // التحكم بظهور زر التصدير حسب الصلاحيات
  // =====================================================

  const btn = $("oilPdfBtn");

  if (btn) {
    const sync = () => {
      btn.hidden = !allowed();

      btn.style.setProperty(
        "display",

        allowed() ? "inline-flex" : "none",

        "important",
      );
    };

    sync();

    const oilSection = $("oil");

    if (oilSection) {
      new MutationObserver(sync).observe(oilSection, {
        attributes: true,

        attributeFilter: ["class", "style"],
      });
    }

    window.addEventListener("pageshow", sync);

    document.addEventListener("visibilitychange", sync);

    window.addEventListener("oil-role-ready", sync);
  }
})();
