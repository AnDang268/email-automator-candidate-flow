const i18next = require("i18next");

const resources = {
  vi: {
    translation: {
      bodReport: {
        quarterLabel: "Quý {{quarter}}, {{year}}",
      },
    },
  },
};

i18next
  .init({
    lng: "vi",
    resources,
  })
  .then(() => {
    console.log(
      "Q1:",
      i18next.t("bodReport.quarterLabel", { quarter: 1, year: 2026 }),
    );
    console.log(
      "Q2:",
      i18next.t("bodReport.quarterLabel", { quarter: 2, year: 2026 }),
    );
    console.log(
      "Q3:",
      i18next.t("bodReport.quarterLabel", { quarter: 3, year: 2026 }),
    );
    console.log(
      "Q4:",
      i18next.t("bodReport.quarterLabel", { quarter: 4, year: 2026 }),
    );
  });
