import type { Household } from "./household";

/**
 * Shown only during the guided demo; never saved over the family's own data.
 * Same people, in the same order, as the server's demo family (Member_1 = Dadi...).
 */
export const DEMO_HOUSEHOLD: Household = {
  members: [
    {
      id: "demo-dadi",
      name: "Dadi",
      ageGroup: "senior",
      sensitivities: ["copd"],
      careNote: "Dr. Sharma: keep the nebulizer ready in winter and skip the morning walk.",
    },
    {
      id: "demo-aarav",
      name: "Aarav",
      ageGroup: "child",
      sensitivities: ["asthma"],
      careNote: "Rescue inhaler in school bag.",
    },
    { id: "demo-meera", name: "Meera", ageGroup: "adult", sensitivities: ["pregnancy"], careNote: "" },
    { id: "demo-raj", name: "Raj", ageGroup: "adult", sensitivities: [], careNote: "" },
  ],
  doctorPhone: "",
  hospitalPhone: "",
};
