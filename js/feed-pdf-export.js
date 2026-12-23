/* Feed & Premix executive PDF report.
 * Client-side, read-only export of the fields loaded for reportDateKey.
 * Does not query, insert, update, or delete any Supabase records.
 */
(function () {
  "use strict";

  var materialGroups = [
    {
      name: "الحبوب",
      color: "#2b8c75",
      items: [
        ["الذرة", "corn"],
        ["الحنطة", "wheat"],
        ["الطحين", "feed_flour"],
      ],
    },
    {
      name: "البروتينات والمرتجعات",
      color: "#d4a24b",
      items: [
        ["المرتجعات الداخلة بالخلطة", "rework"],
        ["كسبة الصويا", "soya"],
      ],
    },
    {
      name: "الزيوت والدهون",
      color: "#4687b6",
      items: [
        ["زيت الصويا", "soyaoil"],
        ["الزيت المخلوط", "mixedoil"],
        ["زيت الأولين", "oilenoil"],
      ],
    },
    {
      name: "الإضافات والمعادن",
      color: "#8a79b7",
      items: [
        ["المولاس", "molasses"],
        ["الفورمالين", "formaldyhade"],
        ["حجر الكلس الخشن", "coarselime"],
        ["حجر الكلس الناعم", "finelime"],
      ],
    },
  ];

  var stockFields = [
    ["الذرة المغربلة", "corn_clean"],
    ["الذرة غير المغربلة", "corn_unclean"],
    ["الحنطة", "corn_break"],
    ["كسبة الصويا", "soy_meal"],
    ["زيت الصويا", "soy_oil"],
  ];

  var noteFields = [
    ["ملاحظات مصنع الأعلاف", "feed_notes"],
    ["ملاحظات قسم الجودة", "feed_quality_notes"],
    ["ملاحظات السلامة", "feed_safety_notes"],
  ];

  function getRaw(id) {
    var element = document.getElementById(id);
    if (!element) return "";
    return String(
      "value" in element ? element.value : element.textContent || "",
    ).trim();
  }

  function numberOrNull(id) {
    var raw = getRaw(id);
    if (!raw) return null;
    var value = Number(raw.replace(/,/g, ""));
    return Number.isFinite(value) ? value : null;
  }

  function numeric(id) {
    var value = numberOrNull(id);
    return value === null ? 0 : value;
  }

  function fmt(value) {
    if (value === null || value === undefined || !Number.isFinite(value))
      return "—";
    return Number(value).toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(
      /[&<>"']/g,
      function (char) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[char];
      },
    );
  }

  function tableRow(cells, className) {
    return (
      "<tr" +
      (className ? ' class="' + className + '"' : "") +
      ">" +
      cells
        .map(function (v) {
          return "<td>" + v + "</td>";
        })
        .join("") +
      "</tr>"
    );
  }

  function kpi(label, value, unit, accent) {
    return (
      '<div class="feed-pdf-kpi" style="border-top-color:' +
      accent +
      '">' +
      '<div class="feed-pdf-kpi-label">' +
      escapeHtml(label) +
      "</div>" +
      '<div class="feed-pdf-kpi-value">' +
      fmt(value) +
      " <span>" +
      escapeHtml(unit) +
      "</span></div></div>"
    );
  }

  function percent(part, total) {
    return total > 0 ? Math.max(0, (part / total) * 100) : 0;
  }

  function collectReportData() {
    var date = getRaw("reportDateKey");
    var lines = [];
    for (var i = 1; i <= 6; i++) {
      var shifts = ["m", "e", "n"].map(function (shift) {
        return numberOrNull("feed_l" + i + "_" + shift);
      });
      var any = shifts.some(function (n) {
        return n !== null;
      });
      lines.push({
        name: "الخط " + i,
        shifts: shifts,
        total: any
          ? shifts.reduce(function (a, b) {
              return a + (b || 0);
            }, 0)
          : null,
        reason: getRaw("feed_l" + i + "_reason"),
      });
    }

    var groups = materialGroups.map(function (group) {
      var items = group.items.map(function (item) {
        return { name: item[0], value: numberOrNull(item[1]) };
      });
      var hasValues = items.some(function (item) {
        return item.value !== null;
      });
      return {
        name: group.name,
        color: group.color,
        items: items,
        total: hasValues
          ? items.reduce(function (sum, item) {
              return sum + (item.value || 0);
            }, 0)
          : null,
      };
    });

    var stock = stockFields.map(function (item) {
      return { name: item[0], value: numberOrNull(item[1]) };
    });
    var notes = noteFields
      .map(function (item) {
        return { name: item[0], value: getRaw(item[1]) };
      })
      .filter(function (item) {
        return Boolean(item.value);
      });

    var hasLineData = lines.some(function (line) {
      return line.total !== null;
    });
    var hasConsumption = groups.some(function (group) {
      return group.total !== null;
    });
    var gross = hasLineData
      ? lines.reduce(function (sum, line) {
          return sum + (line.total || 0);
        }, 0)
      : null;
    var returned = numberOrNull("returned_feed");
    var consumption = hasConsumption
      ? groups.reduce(function (sum, group) {
          return sum + (group.total || 0);
        }, 0)
      : null;
    var premix = numberOrNull("premix1_prod");
    var premixHours = numberOrNull("premix1_hours");
    var net = gross === null ? null : gross - (returned || 0);
    var stockKnown = stock.some(function (item) {
      return item.value !== null;
    });
    var totalStock = stockKnown
      ? stock.reduce(function (sum, item) {
          return sum + (item.value || 0);
        }, 0)
      : null;

    return {
      date: date,
      lines: lines,
      groups: groups,
      stock: stock,
      notes: notes,
      gross: gross,
      net: net,
      returned: returned,
      consumption: consumption,
      premix: premix,
      premixHours: premixHours,
      premixRate:
        premix !== null && premixHours > 0 ? premix / premixHours : null,
      totalStock: totalStock,
      hasData:
        hasLineData ||
        hasConsumption ||
        stockKnown ||
        premix !== null ||
        returned !== null ||
        notes.length > 0,
    };
  }

  function lineBars(lines) {
    var max = Math.max.apply(
      null,
      [1].concat(
        lines.map(function (line) {
          return line.total || 0;
        }),
      ),
    );
    return lines
      .map(function (line) {
        var width =
          line.total === null ? 0 : Math.max(0, percent(line.total, max));
        return (
          '<div class="feed-pdf-chart-row">' +
          '<div class="feed-pdf-chart-label">' +
          escapeHtml(line.name) +
          "</div>" +
          '<div class="feed-pdf-chart-track"><div class="feed-pdf-chart-fill" style="width:' +
          width.toFixed(2) +
          '%"></div></div>' +
          '<div class="feed-pdf-chart-number">' +
          fmt(line.total) +
          "</div></div>"
        );
      })
      .join("");
  }

  function shiftChart(lines) {
    var totals = [0, 0, 0];
    lines.forEach(function (line) {
      line.shifts.forEach(function (value, index) {
        totals[index] += value || 0;
      });
    });
    var all = totals.reduce(function (sum, value) {
      return sum + value;
    }, 0);

    var colors = ["#30d210", "#f59e0b", "#2c2cde"];

    var labels = ["الصباحي", "المسائي", "الليلي"];
    return (
      '<div class="feed-pdf-shift-track">' +
      totals
        .map(function (value, index) {
          return (
            '<div style="width:' +
            percent(value, all).toFixed(2) +
            "%;background:" +
            colors[index] +
            '"></div>'
          );
        })
        .join("") +
      '</div><div class="feed-pdf-shift-legend">' +
      totals
        .map(function (value, index) {
          return (
            '<span><i style="background:' +
            colors[index] +
            '"></i>' +
            labels[index] +
            ": <b>" +
            fmt(all ? value : null) +
            " طن</b></span>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function materialsChart(groups, consumption) {
    var positive = groups.filter(function (group) {
      return group.total !== null && group.total > 0;
    });
    if (!positive.length) {
      return '<div class="feed-pdf-empty">لا توجد كميات استهلاك مسجلة لهذا التاريخ.</div>';
    }
    return (
      '<div class="feed-pdf-group-track">' +
      positive
        .map(function (group) {
          return (
            '<div style="width:' +
            percent(group.total, consumption).toFixed(2) +
            "%;background:" +
            group.color +
            '"></div>'
          );
        })
        .join("") +
      '</div><div class="feed-pdf-group-legend">' +
      groups
        .map(function (group) {
          return (
            '<div><i style="background:' +
            group.color +
            '"></i>' +
            "<span>" +
            escapeHtml(group.name) +
            "</span>" +
            "<b>" +
            fmt(group.total) +
            " طن</b>" +
            "<small>" +
            (group.total === null
              ? "—"
              : percent(group.total, consumption).toFixed(1) + "%") +
            "</small></div>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  /* ==========================================
   ETIHAD — FEED SANKEY SYSTEM
   Website + PDF
========================================== */

  function drawFeedFlow(groups, total, dark = false) {
    const c = document.createElement("canvas");

    c.width = 1680;
    c.height = 1380;

    const p = c.getContext("2d");

    p.scale(2, 2);
    p.direction = "ltr";

    const bg = dark ? "#22343d" : "#ffffff";

    const ink = dark ? "#f4f9fa" : "#173f3b";

    const muted = dark ? "#bfd1d6" : "#476761";

    const palette = ["#eab454", "#72c5a8", "#72b5ee", "#c7abef"];

    /* تنسيق الأرقام */

    const num = (v) =>
      v == null
        ? "—"
        : v.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 3,
          });

    /* حساب النسبة */

    const pct = (v) => {
      if (v == null || !total) return "—";

      const n = (v * 100) / total;

      return n > 0 && n < 0.01 ? "<0.01%" : n.toFixed(2) + "%";
    };

    /* رسم النصوص */

    function text(s, x, y, w, size = 15, color = ink) {
      p.fillStyle = color;

      p.font = "bold " + size + "px Arial";

      p.textAlign = "center";

      p.fillText(s, x, y, w);
    }

    /* رسم الأعمدة */

    function bar(x, y, h, color) {
      p.fillStyle = color;

      p.fillRect(x, y, 8, h);
    }

    /* رسم مسارات التدفق */

    function band(x, y, X, Y, h, color) {
      if (!h) return;

      const m = (x + X) / 2;

      p.beginPath();

      p.moveTo(x, y);

      p.bezierCurveTo(m, y, m, Y, X, Y);

      p.lineTo(X, Y + h);

      p.bezierCurveTo(m, Y + h, m, y + h, x, y + h);

      p.closePath();

      p.fillStyle = color;

      p.globalAlpha = dark ? 0.58 : 0.43;

      p.fill();

      p.globalAlpha = 1;
    }

    /* الخلفية */

    p.fillStyle = bg;

    p.fillRect(0, 0, 840, 690);

    const rows = groups.flatMap((g) => g.items);

    /* التحقق من البيانات */

    if (
      rows.some((t) => t.value < 0) ||
      (total != null && !Number.isFinite(total))
    ) {
      text("راجع قيم الخامات قبل عرض المخطط", 420, 340, 650, 20);

      return c;
    }

    /* مقياس عرض التدفقات */

    const k = total > 0 ? 210 / total : 0;

    let y = 54;

    let dest = 234;

    /* عناوين الأعمدة */

    text("الخامة", 756, 27, 150);

    text("الحصة", 640, 27, 65);

    text("طن", 564, 27, 80);

    text("مجموعة الخامات", 267, 27, 175);

    text("الإجمالي", 58, 27, 110);

    /* إجمالي الاستهلاك */

    text(num(total), 58, 337, 103, 21);

    text("طن", 58, 361, 90, 16, muted);

    /* رسم المجموعات */

    groups.forEach((g, i) => {
      const color = dark ? palette[i] : g.color;

      const h = g.total * k;

      const mid = y + (30 * g.items.length + h) / 2;

      let destGroup = mid - h / 2;

      /* من المجموعة إلى الإجمالي */

      band(360, destGroup, 124, dest, h, color);

      bar(116, dest, h, color);

      bar(360, destGroup, h, color);

      dest += h;

      /* خلفية اسم المجموعة */

      p.fillStyle = bg;

      p.fillRect(177, mid - 24, 174, 48);

      text(g.name, 264, mid - 4, 165);

      text(
        num(g.total) + "  ·  " + pct(g.total),
        264,
        mid + 16,
        168,
        14,
        muted,
      );

      /* ترتيب المواد داخل كل مجموعة */

      const sortedItems = [...g.items].sort(
        (a, b) => (b.value ?? -1) - (a.value ?? -1),
      );

      for (const t of sortedItems) {
        const w = t.value * k;

        const cy = y + 15 + w / 2;

        /* من المادة إلى مجموعتها */

        band(510, y + 15, 368, destGroup, w, color);

        bar(510, y + 15, w, color);

        /* اسم المادة */

        text(t.name, 756, cy + 5, 156);

        /* النسبة */

        text(pct(t.value), 640, cy + 5, 61, 13, muted);

        /* الكمية */

        text(num(t.value), 564, cy + 5, 77, 14);

        destGroup += w;

        y += 30 + w;
      }

      y += 14;
    });

    /* توضيح القيم غير المسجلة */

    if (rows.some((t) => t.value == null)) {
      text(
        "— تعني غير مسجّل، والنسب محسوبة من الكميات المسجّلة فقط",
        420,
        678,
        790,
        14,
        muted,
      );
    }

    return c;
  }

  /* ==========================================
   FEED SANKEY — LIVE WEBSITE RENDERER
========================================== */

  const flowHost = document.getElementById("feedFlow");

  const rawTotal = document.getElementById("feedRawTotal");

  let flowFrame = 0;

  let lastFlow = "";

  function queueFeedFlow() {
    if (!flowHost || flowFrame) return;

    flowFrame = requestAnimationFrame(() => {
      flowFrame = 0;

      const { groups, consumption } = collectReportData();

      const key = JSON.stringify(groups);

      /* عدم إعادة الرسم عند ثبات البيانات */

      if (key === lastFlow) return;

      const c = drawFeedFlow(groups, consumption, true);

      c.style.cssText = `
      display: block;
      width: 100%;
      min-width: 760px;
    `;

      c.setAttribute("role", "img");

      c.setAttribute(
        "aria-label",
        "توزيع الخامات بالطن، الإجمالي " + (consumption ?? "غير مسجل"),
      );

      flowHost.replaceChildren(c);

      lastFlow = key;

      /* حركة ظهور احترافية */

      if (
        c.animate &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        c.animate([{ opacity: 0.76 }, { opacity: 1 }], {
          duration: 260,
          easing: "ease-out",
        });
      }
    });
  }

  /* مراقبة تحديث إجمالي الاستهلاك */

  if (flowHost && rawTotal) {
    new MutationObserver(queueFeedFlow).observe(rawTotal, {
      childList: true,

      characterData: true,

      subtree: true,
    });

    queueFeedFlow();
  }
  function materialsDashboard(groups, consumption) {
    const colors = [
      "#147d64",
      "#367db4",
      "#c99028",
      "#8559a7",
      "#b6654d",
      "#299f96",
    ];

    // استخراج المواد بصورة منفردة دون مسميات المجموعات
    const items = groups.flatMap((group) =>
      group.items.map((item) => ({
        name: item.name,
        value: item.value,
      })),
    );

    // ترتيب المواد من الأعلى استهلاكاً إلى الأقل
    items.sort((a, b) => (b.value ?? -1) - (a.value ?? -1));

    const recorded = items.filter(
      (item) => item.value !== null && item.value >= 0,
    );

    const maxValue = Math.max(1, ...recorded.map((item) => item.value));

    const topMaterial = recorded.find((item) => item.value > 0);

    let html =
      '<div class="feed-pdf-material-summary">' +
      "<div>" +
      "<span>إجمالي الاستهلاك</span>" +
      "<strong>" +
      fmt(consumption) +
      " طن</strong>" +
      "</div>" +
      "<div>" +
      "<span>المادة الأعلى استهلاكاً</span>" +
      "<strong>" +
      (topMaterial ? escapeHtml(topMaterial.name) : "—") +
      "</strong>" +
      "</div>" +
      "</div>";
    /* ======================================
       SANKEY — PDF EXPORT
    ====================================== */

    const chart = drawFeedFlow(groups, consumption, false);

    return (
      html +
      "<img " +
      'alt="تدفق الخامات" ' +
      'style="display:block;width:100%;height:auto" ' +
      'src="' +
      chart.toDataURL("image/png") +
      '">'
    );
  }

  async function captureFeedCumulative(reportDate) {
    let state = window.feedCumulativeState;

    // التأكد من أن المخطط يخص تاريخ التقرير المختار
    if (
      (!state || state.reportDate !== reportDate || !state.chart) &&
      typeof window.loadFeedProductionHistory === "function"
    ) {
      await window.loadFeedProductionHistory();
      state = window.feedCumulativeState;
    }

    if (
      !state ||
      state.reportDate !== reportDate ||
      !state.chart ||
      typeof window.Chart !== "function"
    ) {
      throw new Error(
        "المخطط التراكمي غير جاهز. انتظر تحميل المخطط ثم أعد التصدير.",
      );
    }

    // نسخ بيانات المخطط الفعلي الموجود بالموقع
    const source = state.chart.data;

    const labels = [...source.labels];

    const values = source.datasets[0].data.map(Number);

    if (!labels.length) {
      return null;
    }

    if (labels.length !== values.length) {
      throw new Error("بيانات المخطط التراكمي غير متطابقة");
    }

    // إنشاء مخطط مناسب لخلفية PDF البيضاء
    const canvas = document.createElement("canvas");

    canvas.width = 1100;
    canvas.height = 360;

    const chart = new window.Chart(canvas.getContext("2d"), {
      type: "line",

      data: {
        labels: labels,

        datasets: [
          {
            label: "الإنتاج التراكمي",
            data: values,

            borderColor: "#c79620",
            backgroundColor: "rgba(34,135,101,0.12)",

            fill: true,
            tension: 0.35,
            borderWidth: 3,

            pointRadius: 2.5,
            pointBackgroundColor: "#c79620",
          },
        ],
      },

      options: {
        responsive: false,
        animation: false,
        devicePixelRatio: 1,

        plugins: {
          legend: {
            display: false,
          },
        },

        scales: {
          x: {
            grid: {
              color: "#e4ebe9",
            },
            ticks: {
              color: "#526767",
              maxTicksLimit: 12,
            },
          },

          y: {
            beginAtZero: true,

            grid: {
              color: "#e4ebe9",
            },

            ticks: {
              color: "#526767",

              callback: (value) => Number(value).toLocaleString("en-US"),
            },
          },
        },
      },
    });

    const image = canvas.toDataURL("image/png");

    chart.destroy();

    return {
      image: image,
      period: getRaw("feedCumulativePeriod"),
      total: getRaw("feedCumulativeTotal"),
      average: getRaw("feedCumulativeAverage"),
      line: getRaw("feedCumulativeLineName"),
    };
  }

  function monthlyDashboard(chart) {
    if (!chart) {
      return (
        '<section class="feed-pdf-section">' +
        "<h2>الإنتاج التراكمي الشهري</h2>" +
        '<div class="feed-pdf-empty">' +
        "لا توجد أيام مكتملة لعرض الإنتاج التراكمي." +
        "</div></section>"
      );
    }

    return (
      '<section class="feed-pdf-section">' +
      "<h2>الإنتاج التراكمي الشهري</h2>" +
      '<p class="feed-pdf-section-sub">' +
      escapeHtml(chart.period) +
      "</p>" +
      '<div class="feed-pdf-monthly-kpis">' +
      "<span>الإجمالي التراكمي: <b>" +
      escapeHtml(chart.total) +
      " طن</b></span>" +
      "<span>المتوسط اليومي: <b>" +
      escapeHtml(chart.average) +
      " طن</b></span>" +
      "<span>الخط المعروض: <b>" +
      escapeHtml(chart.line) +
      "</b></span>" +
      "</div>" +
      '<img class="feed-pdf-monthly-image" src="' +
      chart.image +
      '" alt="الإنتاج التراكمي الشهري">' +
      "</section>"
    );
  }

  async function capturePremixCumulative(reportDate) {
    let state = window.premixCumulativeState;

    // التأكد من أن بيانات المخطط تخص تاريخ التقرير
    if (
      !state ||
      state.currentDate !== reportDate ||
      !Array.isArray(state.dates) ||
      !state.dailyProduction
    ) {
      if (typeof window.loadPremixCumulativeChart !== "function") {
        throw new Error("وظيفة تحميل مخطط البريمكس غير متاحة");
      }

      await window.loadPremixCumulativeChart();

      state = window.premixCumulativeState;
    }

    if (
      !state ||
      state.currentDate !== reportDate ||
      !Array.isArray(state.dates) ||
      !state.dailyProduction
    ) {
      throw new Error("بيانات المخطط التراكمي للبريمكس غير جاهزة");
    }

    // في بداية الشهر قد لا توجد أيام إنتاج مكتملة
    if (state.dates.length === 0) {
      return null;
    }

    if (typeof window.Chart !== "function") {
      throw new Error("Chart.js is not loaded");
    }

    // اعتماد حساب الإنتاج التراكمي نفسه الموجود بالموقع
    let cumulative = 0;

    const values = state.dates.map((date) => {
      cumulative += Number(state.dailyProduction[date]) || 0;

      return Number(cumulative.toFixed(2));
    });

    const labels = state.dates.map(
      (date) => date.slice(8, 10) + "/" + date.slice(5, 7),
    );

    const formatNumber = (value) =>
      Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    // رسم مخطط مناسب لخلفية PDF البيضاء
    const canvas = document.createElement("canvas");

    canvas.width = 1100;
    canvas.height = 420;

    const chart = new window.Chart(canvas.getContext("2d"), {
      type: "line",

      data: {
        labels: labels,

        datasets: [
          {
            label: "الإنتاج التراكمي للبريمكس",
            data: values,

            borderColor: "#c79620",
            backgroundColor: "rgba(245,197,66,0.12)",

            borderWidth: 3,
            fill: true,
            tension: 0.35,

            pointRadius: 3,
            pointBackgroundColor: "#c79620",
            pointBorderColor: "#ffffff",
            pointBorderWidth: 1,
          },
        ],
      },

      options: {
        responsive: false,
        animation: false,
        devicePixelRatio: 1,

        plugins: {
          legend: {
            display: false,
          },
        },

        scales: {
          x: {
            grid: {
              color: "#e7eeec",
            },
            ticks: {
              color: "#526767",
              maxTicksLimit: 12,
            },
          },

          y: {
            beginAtZero: true,

            grid: {
              color: "#e7eeec",
            },

            ticks: {
              color: "#526767",

              callback: (value) => Number(value).toLocaleString("en-US"),
            },
          },
        },
      },
    });
    let image;
    try {
      chart.update("none");
      image = canvas.toDataURL("image/png");
    } finally {
      chart.destroy();
    }
    return {
      image: image,
      period: getRaw("premixCumulativePeriod"),
      total: formatNumber(cumulative),
      average: formatNumber(cumulative / state.dates.length),
      lastDay: getRaw("premixCumulativeLastDay"),
    };
  }
  function premixMonthlyDashboard(chart) {
    if (!chart) {
      return (
        '<section class="feed-pdf-section">' +
        "<h2>الإنتاج التراكمي الشهري للبريمكس</h2>" +
        '<div class="feed-pdf-empty">' +
        "لا توجد أيام إنتاج مكتملة لهذا الشهر." +
        "</div>" +
        "</section>"
      );
    }
    return (
      '<section class="feed-pdf-section">' +
      "<h2>الإنتاج التراكمي الشهري للبريمكس</h2>" +
      '<p class="feed-pdf-section-sub">' +
      escapeHtml(chart.period) +
      "</p>" +
      '<div class="feed-pdf-monthly-kpis">' +
      "<span>الإنتاج التراكمي: <b>" +
      escapeHtml(chart.total) +
      " طن</b></span>" +
      "<span>المتوسط اليومي: <b>" +
      escapeHtml(chart.average) +
      " طن/يوم</b></span>" +
      "</div>" +
      "<img " +
      'class="feed-pdf-monthly-image" ' +
      'src="' +
      chart.image +
      '" ' +
      'alt="الإنتاج التراكمي الشهري للبريمكس">' +
      '<p class="feed-pdf-section-sub">' +
      escapeHtml(chart.lastDay) +
      "</p>" +
      "</section>"
    );
  }
  function buildDetailedLineTable(lines) {
    return (
      '<table class="feed-pdf-table"><thead><tr>' +
      "<th>خط الإنتاج</th><th>صباحي (طن)</th><th>مسائي (طن)</th>" +
      "<th>ليلي (طن)</th><th>الإجمالي (طن)</th></tr></thead><tbody>" +
      lines
        .map(function (line) {
          return tableRow(
            [escapeHtml(line.name)]
              .concat(line.shifts.map(fmt))
              .concat([fmt(line.total)]),
          );
        })
        .join("") +
      '<tr class="feed-pdf-total">' +
      "<td>الإجمالي</td>" +
      [0, 1, 2]
        .map(function (index) {
          var any = lines.some(function (line) {
            return line.shifts[index] !== null;
          });
          var sum = lines.reduce(function (acc, line) {
            return acc + (line.shifts[index] || 0);
          }, 0);
          return "<td>" + fmt(any ? sum : null) + "</td>";
        })
        .join("") +
      "<td>" +
      fmt(
        lines.some(function (line) {
          return line.total !== null;
        })
          ? lines.reduce(function (acc, line) {
              return acc + (line.total || 0);
            }, 0)
          : null,
      ) +
      "</td></tr></tbody></table>"
    );
  }
  function buildGroupsTable(groups) {
    return (
      '<table class="feed-pdf-table">' +
      "<thead><tr>" +
      "<th>المجموعة</th>" +
      "<th>الاستهلاك (طن)</th>" +
      "</tr></thead><tbody>" +
      groups
        .map(function (group) {
          return tableRow([escapeHtml(group.name), fmt(group.total)]);
        })
        .join("") +
      "</tbody></table>"
    );
  }
  function buildStockTable(stock) {
    return (
      '<table class="feed-pdf-table"><thead><tr>' +
      "<th>المادة الخام</th><th>الرصيد (طن)</th></tr></thead><tbody>" +
      stock
        .map(function (item) {
          return tableRow([escapeHtml(item.name), fmt(item.value)]);
        })
        .join("") +
      "</tbody></table>"
    );
  }
  function buildReasons(lines) {
    var withReasons = lines.filter(function (line) {
      return line.reason;
    });
    return withReasons.length
      ? '<section class="feed-pdf-section feed-pdf-break-avoid">' +
          "<h2>أسباب انخفاض إنتاج الخطوط</h2>" +
          '<table class="feed-pdf-table"><thead><tr><th>الخط</th><th>السبب المسجل</th></tr></thead><tbody>' +
          withReasons
            .map(function (line) {
              return tableRow([
                escapeHtml(line.name),
                '<div class="feed-pdf-wrap">' +
                  escapeHtml(line.reason).replace(/\n/g, "<br>") +
                  "</div>",
              ]);
            })
            .join("") +
          "</tbody></table></section>"
      : "";
  }
  function buildNotes(notes) {
    return notes
      .map(function (item) {
        return (
          '<div class="feed-pdf-note"><b>' +
          escapeHtml(item.name) +
          "</b>" +
          "<p>" +
          escapeHtml(item.value).replace(/\n/g, "<br>") +
          "</p></div>"
        );
      })
      .join("");
  }
  // Optional future photos: set window.feedReportImages = [{ src: "assets/feed/photo.jpg", caption: "..." }].
  // Only same-origin image URLs or user-approved inline data images are permitted.
  function buildPhotoGallery() {
    var input = Array.isArray(window.feedReportImages)
      ? window.feedReportImages
      : [];
    var safeImages = input.filter(function (photo) {
      if (!photo || !photo.src) return false;
      try {
        var url = new URL(photo.src, window.location.href);
        return (
          url.origin === window.location.origin ||
          /^data:image\/(png|jpeg|webp);base64,/i.test(String(photo.src))
        );
      } catch (error) {
        return false;
      }
    });
    if (!safeImages.length) return "";
    return (
      '<section class="feed-pdf-section"><h2>الصور والمرفقات التوضيحية</h2>' +
      '<div class="feed-pdf-photos">' +
      safeImages
        .map(function (photo) {
          return (
            '<figure><img crossorigin="anonymous" src="' +
            escapeHtml(photo.src) +
            '" alt="' +
            escapeHtml(photo.caption || "صورة من المصنع") +
            '">' +
            "<figcaption>" +
            escapeHtml(photo.caption || "صورة توضيحية") +
            "</figcaption></figure>"
          );
        })
        .join("") +
      "</div></section>"
    );
  }

  function reportHeader(date, subtitle) {
    return (
      '<header class="feed-pdf-header">' +
      '<div class="feed-pdf-brand"><img src="assets/logo.png" alt="شعار شركة الاتحاد">' +
      '<div><div class="feed-pdf-company">شركة الاتحاد للصناعات الغذائية</div>' +
      '<div class="feed-pdf-heading">التقرير التشغيلي — مصنع الأعلاف والبريمكس</div>' +
      '<div class="feed-pdf-subheading">' +
      escapeHtml(subtitle) +
      "</div></div></div>" +
      '<div class="feed-pdf-date"><span>تاريخ التقرير</span><b>' +
      escapeHtml(date) +
      "</b></div></header>"
    );
  }
  function reportFooter(date) {
    return (
      '<footer class="feed-pdf-footer">مصدر البيانات: حقول Daily Report المحمّلة للتاريخ المحدد' +
      "<span>مصنع الأعلاف والبريمكس · " +
      escapeHtml(date) +
      "</span></footer>"
    );
  }
  function renderReport(data, cumulative, premixCumulative) {
    const chartNote =
      data.gross !== null
        ? "الإنتاج حسب الخطوط الستة — طن يومياً"
        : "لا توجد بيانات إنتاج خطوط مسجلة";
    // الصفحة الأولى: المؤشرات والمخططات
    const firstPage =
      '<article class="feed-pdf-page">' +
      reportHeader(data.date, "EXECUTIVE OPERATIONS DASHBOARD") +
      '<div class="feed-pdf-kpi-grid">' +
      kpi("إنتاج الأعلاف الإجمالي", data.gross, "طن", "#187657") +
      kpi("إنتاج الأعلاف الصافي", data.net, "طن", "#239f8a") +
      kpi("استهلاك المواد الخام", data.consumption, "طن", "#d4a24b") +
      kpi("الأعلاف المرتجعة", data.returned, "طن", "#bb7c67") +
      kpi("إجمالي أرصدة المواد الأساسية", data.totalStock, "طن", "#7e71b3") +
      "</div>" +
      '<section class="feed-pdf-section">' +
      "<h2>مقارنة إنتاج الخطوط الستة</h2>" +
      '<p class="feed-pdf-section-sub">' +
      chartNote +
      "</p>" +
      '<div class="feed-pdf-chart">' +
      lineBars(data.lines) +
      "</div>" +
      "</section>" +
      '<section class="feed-pdf-section">' +
      "<h2>توزيع الإنتاج حسب النوبة</h2>" +
      shiftChart(data.lines) +
      "</section>" +
      monthlyDashboard(cumulative) +
      reportFooter(data.date) +
      "</article>";
    // الصفحة الثانية: استهلاك كل مادة
    const materialsPage =
      '<article class="feed-pdf-page">' +
      reportHeader(data.date, "RAW MATERIAL CONSUMPTION FLOW") +
      '<section class="feed-pdf-section">' +
      "<h2>استهلاك المواد الخام حسب المجموعة والمادة</h2>" +
      materialsDashboard(data.groups, data.consumption) +
      "</section>" +
      reportFooter(data.date) +
      "</article>";
    // الصفحة الثالثة: تفاصيل الإنتاج والمخزون
    const secondPage =
      '<article class="feed-pdf-page">' +
      reportHeader(data.date, "PRODUCTION & MATERIALS DETAIL") +
      '<section class="feed-pdf-section">' +
      "<h2>إنتاج خطوط الأعلاف حسب النوبات</h2>" +
      buildDetailedLineTable(data.lines) +
      "</section>" +
      '<section class="feed-pdf-section">' +
      "<h2>أرصدة المواد الخام</h2>" +
      buildStockTable(data.stock) +
      "</section>" +
      buildReasons(data.lines) +
      reportFooter(data.date) +
      "</article>";
    // صفحة مستقلة لمصنع البريمكس
    const premixPage =
      '<article class="feed-pdf-page">' +
      reportHeader(data.date, "PREMIX PRODUCTION & MONTHLY PERFORMANCE") +
      '<section class="feed-pdf-section">' +
      "<h2>مؤشرات تشغيل مصنع البريمكس</h2>" +
      '<div class="feed-pdf-kpi-grid">' +
      kpi("إنتاج البريمكس", data.premix, "طن", "#4687b6") +
      kpi("ساعات التشغيل", data.premixHours, "ساعة", "#187657") +
      kpi("معدل الإنتاجية", data.premixRate, "طن/ساعة", "#d4a24b") +
      "</div>" +
      "</section>" +
      premixMonthlyDashboard(premixCumulative) +
      reportFooter(data.date) +
      "</article>";
    // الصفحة الرابعة: الملاحظات والصور
    const imagesHtml = buildPhotoGallery();
    const notesPage =
      data.notes.length || imagesHtml
        ? '<article class="feed-pdf-page">' +
          reportHeader(data.date, "NOTES & SUPPORTING EVIDENCE") +
          '<section class="feed-pdf-section">' +
          "<h2>الملاحظات التشغيلية والجودة والسلامة</h2>" +
          (data.notes.length
            ? buildNotes(data.notes)
            : '<div class="feed-pdf-empty">' +
              "لا توجد ملاحظات مسجلة." +
              "</div>") +
          "</section>" +
          imagesHtml +
          reportFooter(data.date) +
          "</article>"
        : "";
    return firstPage + materialsPage + secondPage + premixPage + notesPage;
  }

  var pdfStyle = [
    ".feed-pdf-report .feed-pdf-monthly-kpis{display:flex;gap:9px;justify-content:space-between;flex-wrap:wrap;padding:9px 11px;background:#f1f7f4!important;border-radius:7px;margin-bottom:8px;font-size:10px;}",
    ".feed-pdf-report .feed-pdf-monthly-kpis b{color:#155644!important;}",
    ".feed-pdf-report .feed-pdf-monthly-image{display:block;width:100%;height:auto;background:#fff!important;border:1px solid #e0e9e5;border-radius:7px;}",
    ".feed-pdf-report .feed-pdf-material-summary{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:13px;}",
    ".feed-pdf-report .feed-pdf-material-summary>div{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px;background:#eaf5f0!important;border-radius:7px;}",
    ".feed-pdf-report .feed-pdf-material-summary span{color:#54726c!important;}",
    ".feed-pdf-report .feed-pdf-material-summary strong{color:#125d4c!important;font-size:13px;}",
    ".feed-pdf-report .feed-pdf-material-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}",
    ".feed-pdf-report .feed-pdf-material-card{padding:10px 12px;border:1px solid #dce8e3;border-radius:8px;background:#f8faf9!important;}",
    ".feed-pdf-report .feed-pdf-material-top{display:flex;justify-content:space-between;align-items:center;gap:8px;}",
    ".feed-pdf-report .feed-pdf-material-top strong{font-size:11px;color:#2b4741!important;}",
    ".feed-pdf-report .feed-pdf-material-top b{font:700 13px Arial,sans-serif!important;color:#154b3f!important;white-space:nowrap;}",
    ".feed-pdf-report .feed-pdf-material-top small{font-size:9px;color:#718a84!important;}",
    ".feed-pdf-report .feed-pdf-material-track{margin:9px 0 5px;height:9px;background:#e8eeeb!important;overflow:hidden;border-radius:9px;}",
    ".feed-pdf-report .feed-pdf-material-track>div{height:100%;border-radius:9px;}",
    ".feed-pdf-report .feed-pdf-material-share{font-size:9px;color:#758b84!important;}",

    ".feed-pdf-report,.feed-pdf-report *{box-sizing:border-box!important}",
    ".feed-pdf-report{width:190mm;max-width:none!important;background:#fff!important;color:#233548!important;direction:rtl!important;text-align:right!important;font-family:'IBM Plex Sans Arabic',Tahoma,Arial,sans-serif!important;font-size:10px!important;line-height:1.5!important;}",
    ".feed-pdf-report *{box-shadow:none!important;text-shadow:none!important;}",
    ".feed-pdf-report .feed-pdf-page{display:block;background:#fff!important;padding:0 1mm 0;page-break-after:always;break-after:page;}",
    ".feed-pdf-report .feed-pdf-page:last-child{page-break-after:auto;break-after:auto;}",
    ".feed-pdf-report .feed-pdf-header{display:flex;justify-content:space-between;align-items:center;gap:12px;background:#103e39!important;color:#fff!important;padding:15px 18px;border-radius:10px;margin-bottom:13px;}",
    ".feed-pdf-report .feed-pdf-brand{display:flex;align-items:center;gap:11px;min-width:0;}",
    ".feed-pdf-report .feed-pdf-brand img{width:42px;height:42px;object-fit:contain;}",
    ".feed-pdf-report .feed-pdf-company{font-size:12px;font-weight:700;color:#d1f1e4!important;}",
    ".feed-pdf-report .feed-pdf-heading{font-size:17px;font-weight:700;color:#fff!important;}",
    ".feed-pdf-report .feed-pdf-subheading{font:9px Arial,sans-serif!important;color:#b4d9cd!important;letter-spacing:.6px;}",
    ".feed-pdf-report .feed-pdf-date{display:flex;flex-direction:column;gap:4px;padding-right:13px;border-right:1px solid #658d80;color:#fff!important;white-space:nowrap;}",
    ".feed-pdf-report .feed-pdf-date span{font-size:10px;color:#bdd9d1!important;}",
    ".feed-pdf-report .feed-pdf-date b{font-size:15px;color:#fff!important;}",
    ".feed-pdf-report .feed-pdf-page-intro{font-size:11px;color:#657681!important;margin:0 1px 10px;}",
    ".feed-pdf-report .feed-pdf-kpi-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:0 0 14px;}",
    ".feed-pdf-report .feed-pdf-kpi{border:1px solid #dde8e5;border-top:4px solid #187657;border-radius:8px;background:#f7faf9!important;padding:10px 12px;min-height:72px;}",
    ".feed-pdf-report .feed-pdf-kpi-label{font-weight:600;color:#5d7372!important;font-size:10px;}",
    ".feed-pdf-report .feed-pdf-kpi-value{font:700 22px Arial,sans-serif!important;color:#173c35!important;margin-top:8px;direction:ltr;text-align:right;}",
    ".feed-pdf-report .feed-pdf-kpi-value span{font:11px Tahoma,sans-serif!important;color:#667d79!important;}",
    ".feed-pdf-report .feed-pdf-section{margin:0 0 12px;break-inside:avoid;page-break-inside:avoid;}",
    ".feed-pdf-report h2{font-size:12px!important;color:#165f51!important;background:#edf6f2!important;padding:7px 10px;border-right:4px solid #23836d;border-radius:3px;margin:0 0 9px;}",
    ".feed-pdf-report .feed-pdf-section-sub{color:#80908d!important;margin:-4px 0 9px;font-size:9px;}",
    ".feed-pdf-report .feed-pdf-chart{display:flex;flex-direction:column;gap:8px;margin:9px 5px;}",
    ".feed-pdf-report .feed-pdf-chart-row{display:grid;grid-template-columns:65px 1fr 75px;gap:10px;align-items:center;min-height:19px;}",
    ".feed-pdf-report .feed-pdf-chart-label{font-weight:600;color:#335451!important;}",
    ".feed-pdf-report .feed-pdf-chart-track{height:13px;border-radius:7px;overflow:hidden;background:#e9f1ee!important;direction:rtl;}",
    ".feed-pdf-report .feed-pdf-chart-fill{height:100%;border-radius:7px;background:linear-gradient(90deg,#46ae90,#126447)!important;}",
    ".feed-pdf-report .feed-pdf-chart-number{font:700 11px Arial,sans-serif!important;direction:ltr;text-align:left;color:#213d39!important;}",
    ".feed-pdf-report .feed-pdf-shift-track,.feed-pdf-report .feed-pdf-group-track{display:flex;width:100%;height:17px;overflow:hidden;border-radius:8px;background:#e8efed!important;margin:10px 0;direction:rtl;}",
    ".feed-pdf-report .feed-pdf-shift-legend{display:flex;gap:18px;flex-wrap:wrap;font-size:9px;}",
    ".feed-pdf-report .feed-pdf-shift-legend span{display:flex;align-items:center;gap:5px;}",
    ".feed-pdf-report .feed-pdf-shift-legend i,.feed-pdf-report .feed-pdf-group-legend i{width:10px;height:10px;border-radius:3px;display:inline-block;}",
    ".feed-pdf-report .feed-pdf-group-legend{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;margin:10px 2px;}",
    ".feed-pdf-report .feed-pdf-group-legend>div{display:flex;align-items:center;gap:7px;background:#f7faf9!important;padding:8px;border-radius:6px;font-size:10px;}",
    ".feed-pdf-report .feed-pdf-group-legend span{flex:1;}",
    ".feed-pdf-report .feed-pdf-group-legend b{white-space:nowrap;}",
    ".feed-pdf-report .feed-pdf-group-legend small{color:#879995!important;}",
    ".feed-pdf-report .feed-pdf-table{width:100%;border-collapse:collapse;table-layout:fixed;direction:rtl;font-size:10px;}",
    ".feed-pdf-report .feed-pdf-table th{background:#176350!important;color:#fff!important;padding:8px 5px;text-align:center;font-weight:700;}",
    ".feed-pdf-report .feed-pdf-table td{border:1px solid #dbe5e2;padding:7px 5px;text-align:center;color:#253b3a!important;background:#ffffff!important;overflow-wrap:anywhere;}",
    ".feed-pdf-report .feed-pdf-table tr:nth-child(even) td{background:#f7faf9!important;}",
    ".feed-pdf-report .feed-pdf-table tr{page-break-inside:avoid;break-inside:avoid;}",
    ".feed-pdf-report .feed-pdf-total td{background:#e5f1ed!important;font-weight:700;color:#176350!important;}",
    ".feed-pdf-report .feed-pdf-two-col{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start;}",
    ".feed-pdf-report .feed-pdf-mini-kpis{display:flex;gap:10px;justify-content:space-between;background:#f2f7f5!important;padding:13px 10px;border-radius:7px;}",
    ".feed-pdf-report .feed-pdf-mini-kpis span{font-size:10px;}",
    ".feed-pdf-report .feed-pdf-wrap{white-space:pre-wrap;overflow-wrap:anywhere;text-align:right;}",
    ".feed-pdf-report .feed-pdf-note{padding:10px 13px;margin:0 0 10px;border:1px solid #dce8e3;border-radius:6px;break-inside:avoid;page-break-inside:avoid;}",
    ".feed-pdf-report .feed-pdf-note b{font-size:11px;color:#13634f!important;}",
    ".feed-pdf-report .feed-pdf-note p{white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0 0;color:#2f4244!important;}",
    ".feed-pdf-report .feed-pdf-empty{padding:10px;color:#788b89!important;background:#f7faf9!important;border-radius:6px;}",
    ".feed-pdf-report .feed-pdf-photos{display:grid;grid-template-columns:1fr 1fr;gap:10px;}",
    ".feed-pdf-report .feed-pdf-photos figure{border:1px solid #dce8e3;padding:8px;margin:0;break-inside:avoid;}",
    ".feed-pdf-report .feed-pdf-photos img{display:block;width:100%;height:175px;object-fit:contain;}",
    ".feed-pdf-report .feed-pdf-photos figcaption{margin-top:5px;font-size:9px;color:#536968!important;text-align:center;}",
    ".feed-pdf-report .feed-pdf-footer{border-top:1px solid #e0e8e5;padding-top:8px;margin-top:14px;color:#84938f!important;font-size:9px;display:flex;justify-content:space-between;gap:8px;}",
    "@media print{.feed-pdf-report .feed-pdf-page{page-break-after:always;}.feed-pdf-report .feed-pdf-page:last-child{page-break-after:auto;}}",
  ].join("\n");

  async function exportFeedReportPDF() {
    var button = document.getElementById("exportFeedPdfButton");
    if (button && button.disabled) return;
    if (typeof html2pdf === "undefined") {
      alert("تعذّر تحميل مكتبة تصدير PDF. تحقق من اتصال الإنترنت.");
      return;
    }
    var data = collectReportData();
    if (!data.date) {
      alert("يرجى اختيار تاريخ التقرير أولاً.");
      return;
    }
    if (!data.hasData) {
      alert(
        "لا توجد بيانات أعلاف محمّلة لهذا التاريخ. افتح التقرير الصحيح وانتظر اكتمال تحميله.",
      );
      return;
    }

    var report = document.createElement("div");
    report.className = "feed-pdf-report";
    report.dir = "rtl";
    report.innerHTML = renderReport(data);
    report.style.cssText =
      "position:absolute;left:0;top:0;" +
      "width:190mm;max-width:none;" +
      "background:#ffffff;" +
      "visibility:hidden;" +
      "pointer-events:none;z-index:-1;";

    var style = document.createElement("style");
    style.textContent = pdfStyle;
    document.head.appendChild(style);
    document.body.appendChild(report);

    console.log("FEED PDF DIAGNOSTIC", {
      htmlLength: report.innerHTML.length,
      textLength: report.innerText.length,
      width: report.getBoundingClientRect().width,
      height: report.getBoundingClientRect().height,
      pageCount: report.querySelectorAll(".feed-pdf-page").length,
      visible: getComputedStyle(report).display,
      html2pdfLoaded: typeof html2pdf !== "undefined",
    });

    var previousLabel = button ? button.innerHTML : "";
    if (button) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      button.textContent = "جارٍ تجهيز التقرير...";
    }

    try {
      // المخطط التراكمي لمصنع الأعلاف
      const cumulative = await captureFeedCumulative(data.date);

      // المخطط التراكمي لمصنع البريمكس
      const premixCumulative = await capturePremixCumulative(data.date);

      // بناء التقرير بعد تجهيز المخططين
      report.innerHTML = renderReport(data, cumulative, premixCumulative);

      // انتظار تحميل الخطوط قبل تصوير PDF
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      var photos = Array.from(report.querySelectorAll("img"));
      await Promise.all(
        photos.map(function (img) {
          if (img.complete) return Promise.resolve();
          return new Promise(function (resolve) {
            img.onload = resolve;
            img.onerror = resolve;
          });
        }),
      );
      await new Promise(function (resolve) {
        requestAnimationFrame(resolve);
      });

      if (typeof window.html2canvas !== "function") {
        throw new Error("html2canvas library is not loaded");
      }

      if (!window.jspdf || !window.jspdf.jsPDF) {
        throw new Error("jsPDF library is not loaded");
      }

      const pdf = new window.jspdf.jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pages = Array.from(report.querySelectorAll(".feed-pdf-page"));

      if (!pages.length) {
        throw new Error("No report pages found");
      }

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const margin = 8;
      const maxWidth = pdfWidth - margin * 2;
      const maxHeight = pdfHeight - 25;

      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];

        const canvas = await window.html2canvas(page, {
          scale: /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
            ? 1
            : 1.5,

          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,

          onclone: function (clonedDocument) {
            const clonedReport =
              clonedDocument.querySelector(".feed-pdf-report");

            if (clonedReport) {
              clonedReport.style.visibility = "visible";
              clonedReport.style.opacity = "1";
              clonedReport.style.left = "0";
              clonedReport.style.top = "0";
              clonedReport.style.zIndex = "1";
            }
          },
        });

        if (!canvas.width || !canvas.height) {
          throw new Error("Page " + (i + 1) + " canvas is empty");
        }

        const context = canvas.getContext("2d", {
          willReadFrequently: true,
        });

        if (!context) {
          throw new Error("Canvas context unavailable");
        }

        const pixels = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        ).data;

        let hasContent = false;

        for (let p = 0; p < pixels.length; p += 40) {
          if (pixels[p] < 235 || pixels[p + 1] < 235 || pixels[p + 2] < 235) {
            hasContent = true;
            break;
          }
        }

        if (!hasContent) {
          throw new Error("Page " + (i + 1) + " rendered blank");
        }

        if (i > 0) {
          pdf.addPage();
        }

        let drawWidth = maxWidth;
        let drawHeight = (drawWidth * canvas.height) / canvas.width;

        if (drawHeight > maxHeight) {
          const ratio = maxHeight / drawHeight;
          drawWidth *= ratio;
          drawHeight *= ratio;
        }

        const x = (pdfWidth - drawWidth) / 2;

        pdf.addImage(
          canvas.toDataURL("image/jpeg", 0.96),
          "JPEG",
          x,
          margin,
          drawWidth,
          drawHeight,
        );

        pdf.setFontSize(9);
        pdf.setTextColor(120, 130, 135);

        pdf.text(`${i + 1} / ${pages.length}`, pdfWidth / 2, pdfHeight - 5, {
          align: "center",
        });

        console.log("FEED PDF PAGE CREATED:", i + 1);
      }

      pdf.save("تقرير-مصنع-الأعلاف-" + data.date + ".pdf");
    } catch (error) {
      console.error("FEED PDF EXPORT ERROR:", error);
      alert(
        "تعذر إنشاء تقرير الأعلاف PDF: " + (error.message || "خطأ غير معروف"),
      );
    } finally {
      report.remove();
      style.remove();
      if (button) {
        button.disabled = false;
        button.removeAttribute("aria-busy");
        button.innerHTML = previousLabel;
      }
    }
  }

  window.exportFeedReportPDF = exportFeedReportPDF;
})();
