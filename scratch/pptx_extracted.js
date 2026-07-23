async function _Y(e) {
  let t = new oY();
  ((t.layout = `LAYOUT_WIDE`),
    (t.title = jL.title),
    (t.author = `BSC Reporting`));
  let n = t.addSlide();
  ((n.background = { color: cY }),
    n.addShape(`rect`, { x: 0, y: 0, w: 13.33, h: 0.15, fill: { color: lY } }),
    n.addText(`EXECUTIVE REPORTING`, {
      x: 0.7,
      y: 2.3,
      w: 12,
      h: 0.4,
      fontSize: 14,
      color: lY,
      bold: !0,
      charSpacing: 4,
    }),
    n.addText(jL.title, {
      x: 0.7,
      y: 2.8,
      w: 12,
      h: 1.2,
      fontSize: 44,
      color: `FFFFFF`,
      bold: !0,
    }),
    n.addText(jL.subtitle, {
      x: 0.7,
      y: 4.1,
      w: 12,
      h: 0.5,
      fontSize: 20,
      color: `CFD8E3`,
    }),
    n.addText(
      [
        { text: `Cấp báo cáo: `, options: { color: `9AA6B8` } },
        { text: jL.department, options: { color: `FFFFFF`, bold: !0 } },
        { text: `     Năm: `, options: { color: `9AA6B8` } },
        { text: String(jL.year), options: { color: `FFFFFF`, bold: !0 } },
        { text: `     Kỳ: `, options: { color: `9AA6B8` } },
        { text: jL.period, options: { color: `FFFFFF`, bold: !0 } },
      ],
      { x: 0.7, y: 5, w: 12, h: 0.5, fontSize: 14 },
    ));
  let r = t.addSlide();
  (vY(r, `Tổng quan điều hành`),
    [
      {
        title: `ĐIỂM BSC TÍCH LŨY`,
        value: `${ML.totalWeight}%`,
        sub: `Trọng số quy đổi tổng viễn cảnh`,
      },
      {
        title: `ĐÁNH GIÁ RAG`,
        value: `Cảnh báo`,
        sub: `Đánh giá theo % hoàn thành TB`,
        valueColor: dY,
      },
      {
        title: `GIẢI NGÂN NGÂN SÁCH IT`,
        value: `${ML.budgetUsed}%`,
        sub: `Thực chi ${ML.budgetActual}M / ${ML.budgetPlan}M`,
      },
      {
        title: `HOÀN THÀNH TASK WBS`,
        value: `${ML.taskCompletion}%`,
        sub: `${ML.tasksDone} / ${ML.tasksTotal} nhiệm vụ`,
        valueColor: uY,
      },
    ].forEach((e, t) => {
      let n = 0.5 + t * 3.1;
      (r.addShape(`roundRect`, {
        x: n,
        y: 1.5,
        w: 2.9,
        h: 1.8,
        fill: { color: `FFFFFF` },
        line: { color: `E2E6EE`, width: 1 },
        rectRadius: 0.1,
      }),
        r.addText(e.title, {
          x: n + 0.2,
          y: 1.6,
          w: 2.6,
          h: 0.3,
          fontSize: 9,
          color: pY,
          bold: !0,
          charSpacing: 3,
        }),
        r.addText(e.value, {
          x: n + 0.2,
          y: 1.95,
          w: 2.6,
          h: 0.7,
          fontSize: 30,
          color: e.valueColor || sY,
          bold: !0,
        }),
        r.addText(e.sub, {
          x: n + 0.2,
          y: 2.75,
          w: 2.6,
          h: 0.4,
          fontSize: 10,
          color: pY,
        }));
    }),
    r.addShape(`roundRect`, {
      x: 0.5,
      y: 3.6,
      w: 6.1,
      h: 3.4,
      fill: { color: `FFFFFF` },
      line: { color: `E2E6EE`, width: 1 },
      rectRadius: 0.1,
    }),
    r.addText(`ĐIỂM TỔNG BSC`, {
      x: 0.7,
      y: 3.75,
      w: 5.5,
      h: 0.3,
      fontSize: 10,
      color: pY,
      bold: !0,
      charSpacing: 3,
    }),
    r.addText(`Kỳ ${jL.period} · ${jL.department}`, {
      x: 0.7,
      y: 4.05,
      w: 5.5,
      h: 0.4,
      fontSize: 14,
      color: sY,
      bold: !0,
    }),
    r.addText(`${ML.bscScore}%`, {
      x: 0.7,
      y: 4.6,
      w: 2.5,
      h: 1.2,
      fontSize: 54,
      color: sY,
      bold: !0,
    }),
    r.addText(`tổng KPI`, {
      x: 0.7,
      y: 5.85,
      w: 2.5,
      h: 0.3,
      fontSize: 12,
      color: pY,
    }),
    [
      { label: `Số KPI`, val: ML.kpiTotal, color: sY },
      { label: `Đạt chỉ tiêu`, val: ML.kpiAchieved, color: uY },
      { label: `Cảnh báo`, val: ML.kpiWarning, color: dY },
      { label: `Chưa đạt`, val: ML.kpiMissed, color: fY },
    ].forEach((e, t) => {
      let n = 4.65 + t * 0.55;
      (r.addShape(`ellipse`, {
        x: 3.4,
        y: n + 0.08,
        w: 0.18,
        h: 0.18,
        fill: { color: e.color },
        line: { color: e.color },
      }),
        r.addText(e.label, {
          x: 3.7,
          y: n,
          w: 1.8,
          h: 0.35,
          fontSize: 12,
          color: sY,
        }),
        r.addText(String(e.val), {
          x: 5.5,
          y: n,
          w: 0.9,
          h: 0.35,
          fontSize: 14,
          color: sY,
          bold: !0,
          align: `right`,
        }));
    }),
    r.addShape(`roundRect`, {
      x: 6.85,
      y: 3.6,
      w: 6,
      h: 3.4,
      fill: { color: `FFFFFF` },
      line: { color: `E2E6EE`, width: 1 },
      rectRadius: 0.1,
    }),
    r.addText(`TIẾN ĐỘ KPI`, {
      x: 7.05,
      y: 3.75,
      w: 5.5,
      h: 0.3,
      fontSize: 10,
      color: pY,
      bold: !0,
      charSpacing: 3,
    }),
    r.addText(`Tỷ lệ hoàn thành theo từng KPI`, {
      x: 7.05,
      y: 4.05,
      w: 5.5,
      h: 0.4,
      fontSize: 13,
      color: sY,
      bold: !0,
    }),
    NL.forEach((e, t) => {
      let n = 4.55 + t * 0.4;
      (r.addText(e.code, {
        x: 7.05,
        y: n,
        w: 0.7,
        h: 0.3,
        fontSize: 10,
        color: sY,
        bold: !0,
      }),
        r.addShape(`roundRect`, {
          x: 7.85,
          y: n + 0.06,
          w: 4.2,
          h: 0.2,
          fill: { color: mY },
          line: { color: mY },
          rectRadius: 0.05,
        }),
        r.addShape(`roundRect`, {
          x: 7.85,
          y: n + 0.06,
          w: (4.2 * e.progress) / 100,
          h: 0.2,
          fill: { color: hY(e.status) },
          line: { color: hY(e.status) },
          rectRadius: 0.05,
        }),
        r.addText(`${e.progress}%`, {
          x: 12.15,
          y: n,
          w: 0.7,
          h: 0.3,
          fontSize: 10,
          color: pY,
          align: `right`,
        }));
    }));
  let i = t.addSlide();
  (vY(i, `Cơ cấu ngân sách IT — Dự toán vs Thực chi`),
    i.addChart(
      t.ChartType.bar,
      [
        {
          name: `Dự toán cấp`,
          labels: PL.map((e) => e.name),
          values: PL.map((e) => e.budget),
        },
        {
          name: `Thực chi lũy kế`,
          labels: PL.map((e) => e.name),
          values: PL.map((e) => e.actual),
        },
      ],
      {
        x: 0.5,
        y: 1.3,
        w: 12.3,
        h: 5.8,
        barDir: `col`,
        chartColors: [`9AB2CC`, sY],
        showLegend: !0,
        legendPos: `t`,
        catAxisLabelFontSize: 9,
        valAxisLabelFontSize: 9,
        catAxisLabelRotate: -30,
        valAxisTitle: `Triệu VND`,
        showValAxisTitle: !0,
        valAxisTitleFontSize: 10,
      },
    ));
  let a = t.addSlide();
  vY(a, `Kết quả đánh giá theo tiêu chí KPI`);
  let o = [
    [
      `Mã`,
      `Nội dung KPI`,
      `Tỷ trọng`,
      `Chỉ tiêu`,
      `% hoàn thành`,
      `Điểm quy đổi`,
      `RAG`,
    ].map((e) => ({
      text: e,
      options: {
        bold: !0,
        color: `FFFFFF`,
        fill: { color: sY },
        fontSize: 11,
        align: `center`,
        valign: `middle`,
      },
    })),
    ...NL.map((e) => [
      {
        text: e.code,
        options: {
          bold: !0,
          color: sY,
          fontSize: 11,
          align: `center`,
          valign: `middle`,
        },
      },
      {
        text: e.title,
        options: { fontSize: 11, color: `1F2937`, valign: `middle` },
      },
      {
        text: `${e.weight}%`,
        options: { fontSize: 11, align: `center`, valign: `middle` },
      },
      {
        text: e.target,
        options: { fontSize: 11, align: `center`, valign: `middle` },
      },
      {
        text: `${e.progress}%`,
        options: { fontSize: 11, align: `center`, valign: `middle` },
      },
      {
        text: `${e.score.toFixed(2)}%`,
        options: { fontSize: 11, bold: !0, align: `center`, valign: `middle` },
      },
      {
        text: gY(e.status),
        options: {
          fontSize: 9,
          bold: !0,
          color: `FFFFFF`,
          fill: { color: hY(e.status) },
          align: `center`,
          valign: `middle`,
        },
      },
    ]),
  ];
  a.addTable(o, {
    x: 0.5,
    y: 1.3,
    w: 12.3,
    colW: [1, 4.6, 1.2, 1.4, 1.5, 1.5, 1.1],
    rowH: 0.5,
    border: { type: `solid`, color: `E2E6EE`, pt: 1 },
    fontFace: `Calibri`,
  });
  let s = t.addSlide();
  ((s.background = { color: cY }),
    s.addShape(`rect`, { x: 0, y: 0, w: 13.33, h: 0.15, fill: { color: lY } }),
    s.addText(`KẾT LUẬN`, {
      x: 0.7,
      y: 1.2,
      w: 12,
      h: 0.5,
      fontSize: 14,
      color: lY,
      bold: !0,
      charSpacing: 4,
    }),
    s.addText(`Điểm BSC ${ML.bscScore}% — Đạt mục tiêu tổng thể`, {
      x: 0.7,
      y: 1.7,
      w: 12,
      h: 0.9,
      fontSize: 32,
      color: `FFFFFF`,
      bold: !0,
    }),
    [
      `✓ ${ML.kpiAchieved}/${ML.kpiTotal} KPI đạt chỉ tiêu`,
      `⚠ ${ML.kpiWarning} KPI cần theo dõi (đào tạo nhân sự IT)`,
      `● Giải ngân ngân sách ${ML.budgetUsed}% — còn dư địa cho các hạng mục Q4`,
      `● Task WBS ${ML.tasksDone}/${ML.tasksTotal} — bám sát tiến độ`,
    ].forEach((e, t) => {
      s.addText(e, {
        x: 0.9,
        y: 2.9 + t * 0.7,
        w: 11.5,
        h: 0.6,
        fontSize: 18,
        color: `E4EAF3`,
      });
    }),
    await t.writeFile({ fileName: e }));
}
function vY(e, t) {
  ((e.background = { color: mY }),
    e.addShape(`rect`, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 0.9,
      fill: { color: cY },
      line: { color: cY },
    }),
    e.addShape(`rect`, {
      x: 0,
      y: 0.9,
      w: 13.33,
      h: 0.06,
      fill: { color: lY },
      line: { color: lY },
    }),
    e.addText(t, {
      x: 0.5,
      y: 0.15,
      w: 12,
      h: 0.6,
      fontSize: 20,
      color: `FFFFFF`,
      bold: !0,
    }),
    e.addText(`${jL.department} · ${jL.period}`, {
      x: 0.5,
      y: 7.1,
      w: 12,
      h: 0.3,
      fontSize: 9,
      color: pY,
      italic: !0,
    }));
}
var $ = o();
function yY() {
  let e = (0, h.useRef)(null),
    [t, n] = (0, h.useState)(null);
  async function r() {
    if (e.current) {
      n(`pdf`);
      try {
        await GK(e.current, `bao-cao-bsc-kpi-it-2026.pdf`);
      } finally {
        n(null);
      }
    }
  }
  async function i() {
    n(`pptx`);
    try {
      await _Y(`bao-cao-bsc-kpi-it-2026.pptx`);
    } finally {
      n(null);
    }
  }
  return (0, $.jsxs)(`div`, {
    className: `min-h-screen bg-background`,
    children: [
      (0, $.jsx)(`header`, {
        className: `border-b bg-card sticky top-0 z-30 backdrop-blur`,
        children: (0, $.jsxs)(`div`, {
          className: `mx-auto max-w-[1400px] px-6 py-4 flex items-center justify-between gap-4`,
          children: [
            (0, $.jsxs)(`div`, {
              className: `flex items-center gap-3`,
              children: [
                (0, $.jsx)(`div`, {
                  className: `h-10 w-10 rounded-lg bg-brand text-brand-foreground grid place-items-center font-bold`,
                  children: `BSC`,
                }),
                (0, $.jsxs)(`div`, {
                  children: [
                    (0, $.jsx)(`div`, {
                      className: `kicker`,
                      children: `Executive Reporting`,
                    }),
                    (0, $.jsx)(`h1`, {
                      className: `text-lg font-semibold text-foreground`,
                      children: jL.title,
                    }),
                  ],
                }),
              ],
            }),
            (0, $.jsxs)(`div`, {
              className: `flex items-center gap-2`,
              children: [
                (0, $.jsxs)(`button`, {
                  onClick: r,
                  disabled: t !== null,
                  className: `inline-flex items-center gap-2 rounded-lg border bg-card px-4 py-2 text-sm font-medium hover:bg-secondary transition disabled:opacity-60`,
                  children: [
                    (0, $.jsx)(TL, { className: `h-4 w-4` }),
                    t === `pdf` ? `Đang xuất...` : `Xuất PDF`,
                  ],
                }),
                (0, $.jsxs)(`button`, {
                  onClick: i,
                  disabled: t !== null,
                  className: `inline-flex items-center gap-2 rounded-lg bg-brand text-brand-foreground px-4 py-2 text-sm font-medium hover:opacity-90 transition disabled:opacity-60`,
                  children: [
                    (0, $.jsx)(DL, { className: `h-4 w-4` }),
                    t === `pptx` ? `Đang xuất...` : `Xuất PowerPoint`,
                  ],
                }),
              ],
            }),
          ],
        }),
      }),
      (0, $.jsxs)(`main`, {
        ref: e,
        className: `mx-auto max-w-[1400px] px-6 py-6 space-y-6`,
        children: [
          (0, $.jsxs)(`div`, {
            className: `kpi-card flex flex-wrap items-end gap-6 gap-y-4`,
            children: [
              (0, $.jsx)(bY, { label: `Cấp báo cáo`, value: jL.department }),
              (0, $.jsx)(bY, { label: `Năm báo cáo`, value: `Năm ${jL.year}` }),
              (0, $.jsx)(bY, { label: `Kỳ báo cáo`, value: jL.period }),
              (0, $.jsxs)(`div`, {
                className: `ml-auto text-xs text-muted-foreground`,
                children: [
                  `Cập nhật: `,
                  (0, $.jsx)(`span`, {
                    className: `font-medium text-foreground`,
                    children: `Tự động từ nguồn WBS`,
                  }),
                ],
              }),
            ],
          }),
          (0, $.jsxs)(`div`, {
            className: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4`,
            children: [
              (0, $.jsx)(xY, {
                icon: (0, $.jsx)(CL, { className: `h-5 w-5` }),
                title: `Điểm BSC tích lũy`,
                value: `${ML.totalWeight}%`,
                sub: `Trọng số quy đổi tổng viễn cảnh`,
                tone: `brand`,
              }),
              (0, $.jsx)(xY, {
                icon: (0, $.jsx)(kL, { className: `h-5 w-5` }),
                title: `Đánh giá RAG`,
                value: `Cảnh báo`,
                sub: `Đánh giá theo % hoàn thành trung bình`,
                tone: `warning`,
                badge: `RAG`,
              }),
              (0, $.jsx)(xY, {
                icon: (0, $.jsx)(AL, { className: `h-5 w-5` }),
                title: `Giải ngân ngân sách IT`,
                value: `${ML.budgetUsed}%`,
                sub: `Thực chi ${ML.budgetActual}M / ${ML.budgetPlan}M`,
                progress: ML.budgetUsed,
              }),
              (0, $.jsx)(xY, {
                icon: (0, $.jsx)(EL, { className: `h-5 w-5` }),
                title: `Hoàn thành Task WBS`,
                value: `${ML.taskCompletion}%`,
                sub: `${ML.tasksDone} / ${ML.tasksTotal} nhiệm vụ`,
                progress: ML.taskCompletion,
                tone: `success`,
              }),
            ],
          }),
          (0, $.jsxs)(`div`, {
            className: `grid grid-cols-1 lg:grid-cols-5 gap-4`,
            children: [
              (0, $.jsxs)(`section`, {
                className: `kpi-card lg:col-span-2`,
                children: [
                  (0, $.jsxs)(`div`, {
                    className: `flex items-center justify-between mb-4`,
                    children: [
                      (0, $.jsxs)(`div`, {
                        children: [
                          (0, $.jsx)(`div`, {
                            className: `kicker`,
                            children: `Điểm tổng BSC`,
                          }),
                          (0, $.jsxs)(`h2`, {
                            className: `text-lg font-semibold mt-1`,
                            children: [`Kỳ `, jL.period, ` · `, jL.department],
                          }),
                        ],
                      }),
                      (0, $.jsx)(`span`, {
                        className: `text-xs font-semibold rounded-full bg-success/15 text-success px-3 py-1`,
                        children: `ĐẠT MỤC TIÊU`,
                      }),
                    ],
                  }),
                  (0, $.jsxs)(`div`, {
                    className: `grid grid-cols-2 gap-4 items-center`,
                    children: [
                      (0, $.jsxs)(`div`, {
                        className: `relative h-52`,
                        children: [
                          (0, $.jsx)(Xc, {
                            children: (0, $.jsx)(fL, {
                              children: (0, $.jsxs)(RA, {
                                data: [
                                  { name: `score`, value: ML.bscScore },
                                  { name: `rest`, value: 100 - ML.bscScore },
                                ],
                                innerRadius: 62,
                                outerRadius: 82,
                                startAngle: 90,
                                endAngle: -270,
                                dataKey: `value`,
                                stroke: `none`,
                                children: [
                                  (0, $.jsx)(yE, { fill: `var(--brand)` }),
                                  (0, $.jsx)(yE, { fill: `var(--secondary)` }),
                                ],
                              }),
                            }),
                          }),
                          (0, $.jsx)(`div`, {
                            className: `absolute inset-0 grid place-items-center pointer-events-none`,
                            children: (0, $.jsxs)(`div`, {
                              className: `text-center`,
                              children: [
                                (0, $.jsxs)(`div`, {
                                  className: `text-3xl font-bold text-brand`,
                                  children: [ML.bscScore, `%`],
                                }),
                                (0, $.jsx)(`div`, {
                                  className: `text-xs text-muted-foreground`,
                                  children: `tổng KPI`,
                                }),
                              ],
                            }),
                          }),
                        ],
                      }),
                      (0, $.jsxs)(`div`, {
                        className: `space-y-2 text-sm`,
                        children: [
                          (0, $.jsx)(SY, {
                            dot: `var(--brand)`,
                            label: `Số KPI`,
                            value: ML.kpiTotal,
                          }),
                          (0, $.jsx)(SY, {
                            dot: `var(--success)`,
                            label: `Đạt chỉ tiêu`,
                            value: ML.kpiAchieved,
                          }),
                          (0, $.jsx)(SY, {
                            dot: `var(--warning)`,
                            label: `Cảnh báo`,
                            value: ML.kpiWarning,
                          }),
                          (0, $.jsx)(SY, {
                            dot: `var(--danger)`,
                            label: `Chưa đạt`,
                            value: ML.kpiMissed,
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              (0, $.jsxs)(`section`, {
                className: `kpi-card lg:col-span-3`,
                children: [
                  (0, $.jsxs)(`div`, {
                    className: `mb-3`,
                    children: [
                      (0, $.jsx)(`div`, {
                        className: `kicker`,
                        children: `Cơ cấu ngân sách IT`,
                      }),
                      (0, $.jsx)(`h2`, {
                        className: `text-lg font-semibold mt-1`,
                        children: `Dự toán vs Thực chi lũy kế`,
                      }),
                    ],
                  }),
                  (0, $.jsx)(`div`, {
                    className: `h-72`,
                    children: (0, $.jsx)(Xc, {
                      children: (0, $.jsxs)(KI, {
                        data: PL,
                        margin: { top: 8, right: 12, bottom: 60, left: 0 },
                        children: [
                          (0, $.jsx)(XM, {
                            stroke: `var(--border)`,
                            strokeDasharray: `3 3`,
                            vertical: !1,
                          }),
                          (0, $.jsx)(zP, {
                            dataKey: `name`,
                            tick: {
                              fontSize: 10,
                              fill: `var(--muted-foreground)`,
                            },
                            interval: 0,
                            angle: -30,
                            textAnchor: `end`,
                            height: 70,
                          }),
                          (0, $.jsx)(eF, {
                            tick: {
                              fontSize: 11,
                              fill: `var(--muted-foreground)`,
                            },
                            tickFormatter: (e) => `${e}M`,
                          }),
                          (0, $.jsx)(vE, {
                            formatter: (e) => `${e}M`,
                            contentStyle: {
                              background: `var(--card)`,
                              border: `1px solid var(--border)`,
                              borderRadius: 8,
                              fontSize: 12,
                            },
                          }),
                          (0, $.jsx)(cu, { wrapperStyle: { fontSize: 12 } }),
                          (0, $.jsx)(vP, {
                            dataKey: `budget`,
                            name: `Dự toán cấp`,
                            fill: `#9AB2CC`,
                            radius: [4, 4, 0, 0],
                          }),
                          (0, $.jsx)(vP, {
                            dataKey: `actual`,
                            name: `Thực chi lũy kế`,
                            fill: `var(--brand)`,
                            radius: [4, 4, 0, 0],
                          }),
                        ],
                      }),
                    }),
                  }),
                ],
              }),
            ],
          }),
          (0, $.jsxs)(`section`, {
            className: `kpi-card`,
            children: [
              (0, $.jsxs)(`div`, {
                className: `mb-4`,
                children: [
                  (0, $.jsx)(`div`, {
                    className: `kicker`,
                    children: `Tiến độ KPI`,
                  }),
                  (0, $.jsx)(`h2`, {
                    className: `text-lg font-semibold mt-1`,
                    children: `Biểu đồ tiến độ theo chỉ số KPI`,
                  }),
                  (0, $.jsx)(`p`, {
                    className: `text-sm text-muted-foreground`,
                    children: `Tỷ lệ hoàn thành nhiệm vụ theo từng mục tiêu chiến lược của IT`,
                  }),
                ],
              }),
              (0, $.jsx)(`div`, {
                className: `space-y-3`,
                children: NL.map((e) =>
                  (0, $.jsxs)(
                    `div`,
                    {
                      className: `flex items-center gap-3`,
                      children: [
                        (0, $.jsx)(`div`, {
                          className: `w-14 text-sm font-semibold text-brand`,
                          children: e.code,
                        }),
                        (0, $.jsx)(`div`, {
                          className: `flex-1 h-3 rounded-full bg-secondary overflow-hidden`,
                          children: (0, $.jsx)(`div`, {
                            className: `h-full rounded-full transition-all`,
                            style: {
                              width: `${e.progress}%`,
                              background:
                                e.status === `achieved`
                                  ? `var(--success)`
                                  : e.status === `warning`
                                    ? `var(--warning)`
                                    : `var(--danger)`,
                            },
                          }),
                        }),
                        (0, $.jsxs)(`div`, {
                          className: `w-12 text-right text-sm text-muted-foreground tabular-nums`,
                          children: [e.progress, `%`],
                        }),
                      ],
                    },
                    e.code,
                  ),
                ),
              }),
            ],
          }),
          (0, $.jsxs)(`section`, {
            className: `kpi-card`,
            children: [
              (0, $.jsxs)(`div`, {
                className: `flex items-center justify-between mb-4 gap-4 flex-wrap`,
                children: [
                  (0, $.jsxs)(`div`, {
                    children: [
                      (0, $.jsx)(`div`, {
                        className: `kicker`,
                        children: `Bảng kết quả`,
                      }),
                      (0, $.jsx)(`h2`, {
                        className: `text-lg font-semibold mt-1`,
                        children: `Kết quả đánh giá theo tiêu chí KPI`,
                      }),
                    ],
                  }),
                  (0, $.jsxs)(`div`, {
                    className: `flex items-center gap-2 text-xs text-muted-foreground`,
                    children: [
                      (0, $.jsx)(OL, { className: `h-4 w-4` }),
                      `Điểm BSC: `,
                      (0, $.jsxs)(`span`, {
                        className: `font-bold text-brand text-sm`,
                        children: [ML.bscScore, `%`],
                      }),
                    ],
                  }),
                ],
              }),
              (0, $.jsx)(`div`, {
                className: `overflow-x-auto`,
                children: (0, $.jsxs)(`table`, {
                  className: `w-full text-sm`,
                  children: [
                    (0, $.jsx)(`thead`, {
                      children: (0, $.jsxs)(`tr`, {
                        className: `text-left border-b bg-secondary/50`,
                        children: [
                          (0, $.jsx)(CY, { children: `Mã` }),
                          (0, $.jsx)(CY, { children: `Nội dung KPI` }),
                          (0, $.jsx)(CY, {
                            className: `text-center`,
                            children: `Tỷ trọng`,
                          }),
                          (0, $.jsx)(CY, {
                            className: `text-center`,
                            children: `Chỉ tiêu`,
                          }),
                          (0, $.jsx)(CY, {
                            className: `text-center`,
                            children: `% Hoàn thành`,
                          }),
                          (0, $.jsx)(CY, {
                            className: `text-center`,
                            children: `Điểm quy đổi`,
                          }),
                          (0, $.jsx)(CY, {
                            className: `text-center`,
                            children: `RAG`,
                          }),
                        ],
                      }),
                    }),
                    (0, $.jsx)(`tbody`, {
                      children: NL.map((e) => (0, $.jsx)(wY, { k: e }, e.code)),
                    }),
                    (0, $.jsx)(`tfoot`, {
                      children: (0, $.jsxs)(`tr`, {
                        className: `border-t bg-secondary/40 font-semibold`,
                        children: [
                          (0, $.jsx)(`td`, {
                            className: `px-3 py-3`,
                            colSpan: 2,
                            children: `Tổng điểm BSC`,
                          }),
                          (0, $.jsx)(`td`, {
                            className: `px-3 py-3 text-center`,
                            children: `100%`,
                          }),
                          (0, $.jsx)(`td`, { className: `px-3 py-3` }),
                          (0, $.jsx)(`td`, { className: `px-3 py-3` }),
                          (0, $.jsxs)(`td`, {
                            className: `px-3 py-3 text-center text-brand`,
                            children: [
                              NL.reduce((e, t) => e + t.score, 0).toFixed(2),
                              `%`,
                            ],
                          }),
                          (0, $.jsx)(`td`, {
                            className: `px-3 py-3 text-center`,
                            children: (0, $.jsx)(`span`, {
                              className: `text-xs font-semibold rounded-full bg-success/15 text-success px-2 py-1`,
                              children: `ĐẠT`,
                            }),
                          }),
                        ],
                      }),
                    }),
                  ],
                }),
              }),
            ],
          }),
          (0, $.jsxs)(`footer`, {
            className: `pt-2 pb-6 text-center text-xs text-muted-foreground`,
            children: [
              `© `,
              jL.year,
              ` BSC Reporting · Xuất báo cáo PDF/PowerPoint từ nút góc phải phía trên`,
            ],
          }),
        ],
      }),
    ],
  });
}
function bY({ label: e, value: t }) {
  return (0, $.jsxs)(`div`, {
    children: [
      (0, $.jsx)(`div`, { className: `kicker`, children: e }),
      (0, $.jsx)(`div`, {
        className: `mt-1 font-semibold text-foreground`,
        children: t,
      }),
    ],
  });
}
function xY({
  icon: e,
  title: t,
  value: n,
  sub: r,
  progress: i,
  tone: a = `default`,
  badge: o,
}) {
  return (0, $.jsxs)(`div`, {
    className: `kpi-card`,
    children: [
      (0, $.jsxs)(`div`, {
        className: `flex items-start justify-between mb-3`,
        children: [
          (0, $.jsx)(`div`, {
            className: `h-9 w-9 rounded-lg grid place-items-center ${a === `warning` ? `bg-warning/15 text-warning` : a === `success` ? `bg-success/15 text-success` : `bg-brand/10 text-brand`}`,
            children: e,
          }),
          o &&
            (0, $.jsx)(`span`, {
              className: `text-[10px] font-bold rounded-full bg-warning/15 text-warning px-2 py-0.5`,
              children: o,
            }),
        ],
      }),
      (0, $.jsx)(`div`, { className: `kicker`, children: t }),
      (0, $.jsx)(`div`, {
        className: `text-3xl font-bold mt-1 ${a === `warning` ? `text-warning` : a === `success` ? `text-success` : a === `brand` ? `text-brand` : `text-foreground`}`,
        children: n,
      }),
      (0, $.jsx)(`div`, {
        className: `text-xs text-muted-foreground mt-1`,
        children: r,
      }),
      typeof i == `number` &&
        (0, $.jsx)(`div`, {
          className: `mt-3 h-1.5 rounded-full bg-secondary overflow-hidden`,
          children: (0, $.jsx)(`div`, {
            className: `h-full rounded-full bg-brand`,
            style: { width: `${Math.min(100, i)}%` },
          }),
        }),
    ],
  });
}
function SY({ dot: e, label: t, value: n }) {
  return (0, $.jsxs)(`div`, {
    className: `flex items-center justify-between rounded-lg border px-3 py-2`,
    children: [
      (0, $.jsxs)(`span`, {
        className: `flex items-center gap-2`,
        children: [
          (0, $.jsx)(`span`, {
            className: `h-2 w-2 rounded-full`,
            style: { background: e },
          }),
          t,
        ],
      }),
      (0, $.jsx)(`span`, { className: `font-semibold`, children: n }),
    ],
  });
}
function CY({ children: e, className: t = `` }) {
  return (0, $.jsx)(`th`, {
    className: `px-3 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground ${t}`,
    children: e,
  });
}
function wY({ k: e }) {
  let [t, n] = (0, h.useState)(!1),
    r =
      e.status === `achieved`
        ? `bg-success/15 text-success`
        : e.status === `warning`
          ? `bg-warning/15 text-warning`
          : `bg-danger/15 text-danger`,
    i =
      e.status === `achieved`
        ? `ĐẠT`
        : e.status === `warning`
          ? `CẢNH BÁO`
          : `CHƯA ĐẠT`;
  return (0, $.jsxs)($.Fragment, {
    children: [
      (0, $.jsxs)(`tr`, {
        className: `border-b hover:bg-secondary/30 cursor-pointer transition`,
        onClick: () => n((e) => !e),
        children: [
          (0, $.jsx)(`td`, {
            className: `px-3 py-3 font-semibold text-brand`,
            children: e.code,
          }),
          (0, $.jsx)(`td`, { className: `px-3 py-3`, children: e.title }),
          (0, $.jsxs)(`td`, {
            className: `px-3 py-3 text-center`,
            children: [e.weight, `%`],
          }),
          (0, $.jsx)(`td`, {
            className: `px-3 py-3 text-center`,
            children: e.target,
          }),
          (0, $.jsx)(`td`, {
            className: `px-3 py-3 text-center`,
            children: (0, $.jsxs)(`div`, {
              className: `inline-flex items-center gap-2`,
              children: [
                (0, $.jsxs)(`span`, {
                  className: `tabular-nums`,
                  children: [e.progress, `%`],
                }),
                e.status === `achieved`
                  ? (0, $.jsx)(wL, { className: `h-4 w-4 text-success` })
                  : e.status === `warning`
                    ? (0, $.jsx)(kL, { className: `h-4 w-4 text-warning` })
                    : null,
              ],
            }),
          }),
          (0, $.jsxs)(`td`, {
            className: `px-3 py-3 text-center font-semibold text-brand`,
            children: [e.score.toFixed(2), `%`],
          }),
          (0, $.jsx)(`td`, {
            className: `px-3 py-3 text-center`,
            children: (0, $.jsx)(`span`, {
              className: `text-[10px] font-bold rounded-full px-2 py-1 ${r}`,
              children: i,
            }),
          }),
        ],
      }),
      t &&
        (0, $.jsx)(`tr`, {
          className: `border-b bg-secondary/20`,
          children: (0, $.jsxs)(`td`, {
            colSpan: 7,
            className: `px-3 py-3 text-sm text-muted-foreground`,
            children: [
              (0, $.jsx)(`span`, {
                className: `font-medium text-foreground`,
                children: `Mô tả: `,
              }),
              e.description,
            ],
          }),
        }),
    ],
  });
}
export { yY as component, u as t };
