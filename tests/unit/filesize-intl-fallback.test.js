/**
 * Unit tests for locale formatting on runtimes without the Intl global
 * QuickJS and Node built with --without-intl have toLocaleString() but no Intl
 */

import assert from "node:assert";
import { describe, it } from "node:test";

describe("locale formatting without Intl", () => {
	it("should fall back to toLocaleString when Intl is unavailable", async () => {
		const saved = globalThis.Intl;
		delete globalThis.Intl;
		try {
			const { filesize } = await import("../../src/filesize.js");
			assert.strictEqual(filesize(1536, { locale: "de" }), "1,54 kB");
		} finally {
			globalThis.Intl = saved;
		}
	});
});
