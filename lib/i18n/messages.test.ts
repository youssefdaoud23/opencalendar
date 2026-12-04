import { describe, expect, it } from "vitest";
import { browserLocale, normalizeLocale, translate } from "./messages";

describe("French localization", () => {
  it("normalizes regional locales and rejects unknown locales", () => {
    expect(normalizeLocale("fr-FR")).toBe("fr");
    expect(normalizeLocale("TR-tr")).toBe("tr");
    expect(normalizeLocale("de")).toBeUndefined();
    expect(normalizeLocale("ru-RU")).toBe("ru");
    expect(browserLocale("ru-RU,en;q=0.8")).toBe("ru");
    expect(translate("ru", "Teams")).toBe("Команды");
    expect(translate("ru", "Unknown custom title")).toBe("Unknown custom title");
  });
  it("honors browser preferences and quality weights", () => {
    expect(browserLocale("en;q=0.5,fr-FR;q=0.9")).toBe("fr");
    expect(browserLocale("de,fr;q=0,en;q=0.5")).toBe("en");
    expect(browserLocale("de", "fr")).toBe("fr");
  });
  it("translates known French labels while preserving English and unknown strings", () => {
    expect(translate("fr", "Teams")).toBe("Équipes");
    expect(translate("en", "Teams")).toBe("Teams");
    expect(translate("tr", "Teams")).toBe("Teams");
    expect(translate("fr", "Customer-defined title")).toBe("Customer-defined title");
    expect(translate("fr", "__proto__")).toBe("__proto__");
  });
});
