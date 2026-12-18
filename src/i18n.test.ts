// Regression tests for: i18next@25.7.3 upgrade
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
});

describe("i18next document language synchronization", () => {
    it("updates the document language after changing languages", async () => {
        const document = { documentElement: { lang: "" } };
        vi.stubGlobal("document", document);

        const { default: i18n } = await import("./i18n");
        await i18n.changeLanguage("fr");

        expect(document.documentElement.lang).toBe("fr");
    });
});
