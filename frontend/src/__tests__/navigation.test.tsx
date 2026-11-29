import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { ErrorNote } from "../components/ErrorNote";
import { ViewPanel } from "../components/ViewPanel";
import { AMBULANCE, EMERGENCY, basicHandoff } from "../lib/emergency";
import { DEFAULT_PLACE, parsePlace, placeKey } from "../lib/place";
import { STORAGE_KEYS, migrateLegacyStorage } from "../lib/storage";
import { VIEWS, isViewId, viewFor, viewInfo } from "../lib/views";
import { AIR } from "./fixtures";

describe("views", () => {
  it("maps old anchors and demo targets to the tab that holds them", () => {
    expect(viewFor("#sos")).toBe("family");
    expect(viewFor("records")).toBe("history");
    expect(viewFor("routine")).toBe("ask");
    expect(viewFor("")).toBe("today");
    expect(viewFor("#nowhere")).toBe("today");
  });

  it("tells whole views from sections inside them", () => {
    expect(isViewId("history")).toBe(true);
    expect(isViewId("sos")).toBe(false);
  });

  it("has unique ids and a title for every view", () => {
    const ids = VIEWS.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(viewInfo(id).title).toBeTruthy();
  });
});

describe("parsePlace", () => {
  it("keeps a valid stored place and trims long names", () => {
    const place = parsePlace({ name: "x".repeat(200), latitude: 12.97, longitude: 77.59 });
    expect(place).toEqual({ name: "x".repeat(80), latitude: 12.97, longitude: 77.59 });
    expect(placeKey(place)).toBe("12.97,77.59");
  });

  it.each([null, "Delhi", { name: "Nowhere", latitude: 91, longitude: 0 }, { name: 4, latitude: 1, longitude: 1 }])(
    "falls back to the default place for %j",
    (raw) => {
      expect(parsePlace(raw)).toBe(DEFAULT_PLACE);
    },
  );
});

describe("basicHandoff", () => {
  it("quotes the live air numbers when a report is available", () => {
    const text = basicHandoff(AIR);
    expect(text).toContain(`NAQI ${AIR.naqi.value}`);
    expect(text).toContain(AIR.naqi.category);
  });

  it("still gives a usable script offline", () => {
    expect(basicHandoff(null)).toMatch(/trouble breathing.*what to do/);
  });

  it("uses the Indian emergency numbers", () => {
    expect([AMBULANCE, EMERGENCY]).toEqual(["108", "112"]);
  });
});

describe("ViewPanel and ErrorNote", () => {
  it("shows only the open view, as a labelled region", async () => {
    const ref = vi.fn();
    const { container } = render(
      <>
        <ViewPanel view="today" current="today" label="Today" panelRef={ref}>
          <p>Today content</p>
        </ViewPanel>
        <ViewPanel view="history" current="today" label="History" panelRef={ref}>
          <p>History content</p>
        </ViewPanel>
      </>,
    );
    expect(screen.getByRole("region", { name: "Today" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "History" })).toBeNull();
    expect(ref).toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("announces errors", () => {
    render(<ErrorNote>Could not load the air.</ErrorNote>);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load the air.");
  });
});

describe("migrateLegacyStorage", () => {
  it("moves values saved under the old name without overwriting newer ones", () => {
    window.localStorage.setItem("saanssafe.place", '{"name":"Pune","latitude":18.52,"longitude":73.86}');
    window.localStorage.setItem("saanssafe.theme", "light");
    window.localStorage.setItem(STORAGE_KEYS.theme, "dark");
    migrateLegacyStorage();
    expect(window.localStorage.getItem(STORAGE_KEYS.place)).toContain("Pune");
    expect(window.localStorage.getItem(STORAGE_KEYS.theme)).toBe("dark");
    expect(window.localStorage.getItem("saanssafe.place")).toBeNull();
    expect(window.localStorage.getItem("saanssafe.theme")).toBeNull();
  });
});
