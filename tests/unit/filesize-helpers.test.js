/**
 * Unit tests for exported helper functions
 * Tests the individual helper functions for better test coverage
 */

import assert from "node:assert";
import { describe, it } from "node:test";
import {
	getBaseConfiguration,
	handleZeroValue,
	calculateOptimizedValue,
	calculateBigIntExponent,
	applyPrecisionHandling,
	applyNumberFormatting,
	applyRounding,
	calculateExponent,
	resolveSymbol,
	decorateResult,
	formatOutput,
} from "../../src/helpers.js";

describe("Helper Functions", () => {
	describe("calculateBigIntExponent", () => {
		it("selects the next unit at the exact decimal and binary thresholds", () => {
			for (const base of [1000n, 1024n]) {
				const exponent = (num) => calculateBigIntExponent(num, -1, -1, base === 1000n, 0).e;
				for (let e = 1; e <= 8; e++) {
					const threshold = base ** BigInt(e);
					assert.strictEqual(exponent(threshold - 1n), e - 1);
					assert.strictEqual(exponent(threshold), e);
				}
			}
		});
	});

	describe("getBaseConfiguration", () => {
		it("should return SI configuration", () => {
			const config = getBaseConfiguration("si", -1);
			assert.deepStrictEqual(config, {
				isDecimal: true,
				ceil: 1000,
				actualStandard: "jedec",
			});
		});

		it("should return IEC configuration", () => {
			const config = getBaseConfiguration("iec", -1);
			assert.deepStrictEqual(config, {
				isDecimal: false,
				ceil: 1024,
				actualStandard: "iec",
			});
		});

		it("should return JEDEC configuration", () => {
			const config = getBaseConfiguration("jedec", -1);
			assert.deepStrictEqual(config, {
				isDecimal: false,
				ceil: 1024,
				actualStandard: "jedec",
			});
		});

		it("should handle base=2 override", () => {
			const config = getBaseConfiguration("", 2);
			assert.deepStrictEqual(config, {
				isDecimal: false,
				ceil: 1024,
				actualStandard: "iec",
			});
		});

		it("should return default configuration", () => {
			const config = getBaseConfiguration("", -1);
			assert.deepStrictEqual(config, {
				isDecimal: true,
				ceil: 1000,
				actualStandard: "jedec",
			});
		});
	});

	describe("handleZeroValue", () => {
		it("should handle zero with string output", () => {
			const result = handleZeroValue(0, "jedec", false, {}, false, [], "string", " ");
			assert.strictEqual(result, "0 B");
		});

		it("should handle zero with array output", () => {
			const result = handleZeroValue(0, "jedec", false, {}, false, [], "array", " ");
			assert.deepStrictEqual(result, [0, "B"]);
		});

		it("should handle zero with object output", () => {
			const result = handleZeroValue(0, "jedec", false, {}, false, [], "object", " ");
			assert.deepStrictEqual(result, {
				value: 0,
				symbol: "B",
				exponent: 0,
				unit: "B",
			});
		});

		it("should handle zero with exponent output", () => {
			const result = handleZeroValue(0, "jedec", false, {}, false, [], "exponent", " ");
			assert.strictEqual(result, 0);
		});

		it("should handle zero with bits", () => {
			const result = handleZeroValue(0, "jedec", true, {}, false, [], "string", " ");
			assert.strictEqual(result, "0 bit");
		});

		it("should handle zero with custom symbols", () => {
			const result = handleZeroValue(0, "jedec", false, { B: "Bytes" }, false, [], "string", " ");
			assert.strictEqual(result, "0 Bytes");
		});

		it("should handle zero with fullform", () => {
			const result = handleZeroValue(0, "jedec", false, {}, true, [], "string", " ");
			assert.strictEqual(result, "0 bytes");
		});

		it("should handle zero with precision", () => {
			const result = handleZeroValue(2, "jedec", false, {}, false, [], "string", " ");
			assert.strictEqual(result, "0.0 B");
		});
	});

	describe("calculateOptimizedValue", () => {
		it("should calculate value without bits", () => {
			const result = calculateOptimizedValue(1024, 1, false, false, 1024);
			assert.deepStrictEqual(result, { result: 1, e: 1 });
		});

		it("should calculate value with bits", () => {
			const result = calculateOptimizedValue(1024, 1, false, true, 1024);
			assert.deepStrictEqual(result, { result: 8, e: 1 });
		});

		it("should handle bits auto-increment", () => {
			const result = calculateOptimizedValue(128, 0, false, true, 1024);
			assert.deepStrictEqual(result, { result: 1, e: 1 });
		});

		it("should use decimal powers", () => {
			const result = calculateOptimizedValue(1000, 1, true, false, 1000);
			assert.deepStrictEqual(result, { result: 1, e: 1 });
		});

		it("should not increment when e >= 8", () => {
			// Use a proper YiB value for exponent 8
			const yibValue = Math.pow(1024, 8); // 1 YiB in bytes
			const resultObj = calculateOptimizedValue(yibValue, 8, false, true, 1024);
			assert.strictEqual(resultObj.e, 8);
			assert(resultObj.result >= 8); // Should be 8 bits (1 byte * 8)
		});
	});

	describe("applyPrecisionHandling", () => {
		it("should apply precision without scientific notation", () => {
			const result = applyPrecisionHandling(1.5, 2, 1, 1024, false, false, 1024, Math.round, 2, -1);
			assert.deepStrictEqual(result, { value: "1.5", e: 1 });
		});

		it("should handle scientific notation with increment when exponent is -1", () => {
			// Test with a large number that would produce scientific notation
			const result = applyPrecisionHandling(
				1000000000000,
				1,
				3,
				1e15,
				true,
				false,
				1000,
				Math.round,
				2,
				-1,
			);
			assert(typeof result.value === "string");
			assert(typeof result.e === "number");
		});

		it("should handle scientific notation with increment when exponent is NaN", () => {
			// Test that NaN also triggers auto-increment like -1
			const result = applyPrecisionHandling(
				1000000000000,
				1,
				3,
				1e15,
				true,
				false,
				1000,
				Math.round,
				2,
				NaN,
			);
			assert(typeof result.value === "string");
			assert(typeof result.e === "number");
		});

		it("should not increment when exponent is forced", () => {
			// Test that forced exponent prevents auto-increment
			const result = applyPrecisionHandling(
				1000000000000,
				1,
				3,
				1e15,
				true,
				false,
				1000,
				Math.round,
				2,
				5,
			);
			assert.deepStrictEqual(result, { value: "1e+12", e: 3 });
		});

		it("should not increment when e >= 8", () => {
			const result = applyPrecisionHandling(1.5, 2, 8, 1024, false, false, 1024, Math.round, 2, -1);
			assert.deepStrictEqual(result, { value: "1.5", e: 8 });
		});
	});

	describe("applyNumberFormatting", () => {
		it("should format with system locale", () => {
			const result = applyNumberFormatting(1.5, true, {}, "", false, 2, Math.round);
			assert(typeof result === "string");
		});

		it("should format with specific locale", () => {
			const result = applyNumberFormatting(1.5, "en-US", {}, "", false, 2, Math.round);
			assert(typeof result === "string");
		});

		it("should apply custom separator", () => {
			const result = applyNumberFormatting(1.5, "", {}, ",", false, 2, Math.round);
			assert.strictEqual(result, "1,5");
		});

		it("should apply padding", () => {
			const result = applyNumberFormatting(1, "", {}, "", true, 2, Math.round);
			assert.strictEqual(result, "1.00");
		});

		it("should apply padding with custom separator", () => {
			const result = applyNumberFormatting(1.5, "", {}, ",", true, 3, Math.round);
			assert.strictEqual(result, "1,500");
		});

		it("should handle no formatting", () => {
			const result = applyNumberFormatting(1.5, "", {}, "", false, 2, Math.round);
			assert.strictEqual(result, 1.5);
		});

		it("should handle padding with existing decimals", () => {
			const result = applyNumberFormatting(1.5, "", {}, "", true, 3, Math.round);
			assert.strictEqual(result, "1.500");
		});

		it("should handle padding with no round", () => {
			const result = applyNumberFormatting(1.5, "", {}, "", true, 0, Math.round);
			assert.strictEqual(result, 1.5);
		});

		it("should handle string value input without crashing", () => {
			const result = applyNumberFormatting("1.5", "en-US", {}, "", false, 2, Math.round);
			assert.strictEqual(result, "1.5");
		});
	});

	describe("applyRounding ceil boundary", () => {
		it("should trigger auto-increment when result equals ceil", () => {
			const result = applyRounding(1000, 1000, 0, 0, Math.round, true);
			assert.deepStrictEqual(result, { value: 1, e: 1 });
		});
	});
});

describe("handleZeroValue with explicit symbol", () => {
	it("should use provided symbol for string output", () => {
		const result = handleZeroValue(
			0,
			"jedec",
			false,
			{},
			false,
			[],
			"string",
			" ",
			false,
			2,
			"CustomB",
		);
		assert.strictEqual(result, "0 CustomB");
	});

	it("should use provided symbol for array output", () => {
		const result = handleZeroValue(
			0,
			"jedec",
			false,
			{},
			false,
			[],
			"array",
			" ",
			false,
			2,
			"CustomB",
		);
		assert.deepStrictEqual(result, [0, "CustomB"]);
	});

	it("should use provided symbol for object output", () => {
		const result = handleZeroValue(
			0,
			"jedec",
			false,
			{},
			false,
			[],
			"object",
			" ",
			false,
			2,
			"CustomB",
		);
		assert.deepStrictEqual(result, { value: 0, symbol: "CustomB", exponent: 0, unit: "CustomB" });
	});

	it("should use provided symbol for exponent output", () => {
		const result = handleZeroValue(
			0,
			"jedec",
			false,
			{},
			false,
			[],
			"exponent",
			" ",
			false,
			2,
			"CustomB",
		);
		assert.strictEqual(result, 0);
	});
});

describe("applyPrecisionHandling with string value", () => {
	it("should parse string value and apply precision", () => {
		const result = applyPrecisionHandling("1.5", 2, 1, 1024, false, false, 1024, Math.round, 2, -1);
		assert.deepStrictEqual(result, { value: "1.5", e: 1 });
	});

	it("should handle string from toPrecision output", () => {
		const result = applyPrecisionHandling(
			"1.2345",
			3,
			1,
			1024,
			false,
			false,
			1024,
			Math.round,
			2,
			-1,
		);
		assert.strictEqual(typeof result.value, "string");
		assert.strictEqual(typeof result.e, "number");
	});
});

describe("handleZeroValue with fullform and custom fullforms", () => {
	it("should use custom fullforms for string output", () => {
		const result = handleZeroValue(0, "jedec", false, {}, true, ["my byte"], "string", " ");
		assert.strictEqual(result, "0 my byte");
	});

	it("should use custom fullforms for object output", () => {
		const result = handleZeroValue(0, "jedec", false, {}, true, ["my byte"], "object", " ");
		assert.deepStrictEqual(result, { value: 0, symbol: "my byte", exponent: 0, unit: "B" });
	});
});

describe("applyNumberFormatting padding with separator bug fix", () => {
	it("should truncate excess decimal places when separator and pad are both set", () => {
		// applyNumberFormatting only replaces the decimal separator and pads —
		// it does NOT add grouping separators to the integer part.
		const result = applyNumberFormatting(1234.567, "", {}, ",", true, 2, Math.round);
		assert.strictEqual(result, "1234,57");
	});

	it("should truncate multiple excess decimal places with separator and pad", () => {
		const result = applyNumberFormatting(1234.5678, "", {}, ",", true, 2, Math.round);
		assert.strictEqual(result, "1234,57");
	});

	it("should pad with fewer decimals than round when separator and pad are set", () => {
		const result = applyNumberFormatting(1234.5, "", {}, ",", true, 2, Math.round);
		assert.strictEqual(result, "1234,50");
	});

	it("should not change value when decimals match round with separator and pad", () => {
		const result = applyNumberFormatting(1234.56, "", {}, ",", true, 2, Math.round);
		assert.strictEqual(result, "1234,56");
	});

	it("should still pad without separator (existing behavior preserved)", () => {
		const result = applyNumberFormatting(1234.5, "", {}, "", true, 2, Math.round);
		assert.strictEqual(result, "1234.50");
	});

	it("should still replace separator without pad (existing behavior preserved)", () => {
		// Without pad, the function only replaces the decimal separator — no rounding.
		const result = applyNumberFormatting(1234.567, "", {}, ",", false, 2, Math.round);
		assert.strictEqual(result, "1234,567");
	});
});

describe("calculateExponent edge cases", () => {
	it("should coerce a string exponent to a number", () => {
		assert.strictEqual(calculateExponent(1000, "1", "1", true, 0).e, 1);
		assert.strictEqual(calculateBigIntExponent(1000n, "1", "1", true, 0).e, 1);
	});

	it("should floor a non-integer positive exponent", () => {
		const result = calculateExponent(1000, 1.5, 1.5, true, 0);
		assert.strictEqual(result.e, 1);
	});

	it("should clamp a negative exponent to zero", () => {
		const result = calculateExponent(1024, -2, -2, false, 0);
		assert.strictEqual(result.e, 0);
	});

	it("should clamp an exponent above 8 and adjust precision", () => {
		const result = calculateExponent(1e30, 12, 12, true, 2);
		assert.strictEqual(result.e, 8);
		assert.strictEqual(result.precision, -2);
	});

	it("should keep a value just below a unit in the unit below it", () => {
		// Math.log(num) / Math.log(1000) rounds up to the next integer for these
		assert.strictEqual(calculateExponent(999999999999.9999, -1, -1, true, 0).e, 3);
		assert.strictEqual(calculateExponent(999999999999999, -1, -1, true, 0).e, 4);
		assert.strictEqual(calculateExponent(999999999999999900, -1, -1, true, 0).e, 5);
		assert.strictEqual(calculateExponent(1125899906842622, -1, -1, false, 0).e, 4);
	});

	it("should keep a value at a unit in that unit", () => {
		for (let e = 0; e <= 8; e++) {
			assert.strictEqual(calculateExponent(1000 ** e, -1, -1, true, 0).e, e);
			assert.strictEqual(calculateExponent(1024 ** e, -1, -1, false, 0).e, e);
		}
	});
});

describe("resolveSymbol edge cases", () => {
	it("should use SI special case for exponent 1", () => {
		assert.strictEqual(resolveSymbol("jedec", false, 1, true), "kB");
	});

	it("should use SI special case for bits exponent 1", () => {
		assert.strictEqual(resolveSymbol("jedec", true, 1, true), "kbit");
	});

	it("should use the symbol table for non-SI exponent 1", () => {
		assert.strictEqual(resolveSymbol("iec", false, 1, false), "KiB");
	});

	it("should use the symbol table for exponent 0", () => {
		assert.strictEqual(resolveSymbol("jedec", false, 0, true), "B");
	});
});

describe("decorateResult edge cases", () => {
	it("should preserve sign when a negative value rounds to zero", () => {
		const result = [0, "B"];
		decorateResult(
			result,
			true,
			{},
			"",
			{},
			"",
			false,
			2,
			false,
			[],
			"jedec",
			0,
			false,
			Math.round,
		);
		assert.strictEqual(result[0], "-0");
	});

	it("should use singular fullform for negative one", () => {
		const result = [-1, "B"];
		decorateResult(result, true, {}, "", {}, "", false, 2, true, [], "jedec", 0, false, Math.round);
		assert.strictEqual(result[1], "byte");
	});

	it("should use plural fullform for negative values other than one", () => {
		const result = [-2, "B"];
		decorateResult(result, true, {}, "", {}, "", false, 2, true, [], "jedec", 0, false, Math.round);
		assert.strictEqual(result[1], "bytes");
	});
});

describe("formatOutput edge cases", () => {
	it("should throw TypeError for invalid output", () => {
		assert.throws(() => formatOutput([1, "kB"], 1, "kB", "foo", " "), TypeError);
	});

	it("should return array for array output", () => {
		const result = formatOutput([1, "kB"], 1, "kB", "array", " ");
		assert.deepStrictEqual(result, [1, "kB"]);
	});

	it("should return object for object output", () => {
		const result = formatOutput([1, "kB"], 1, "kB", "object", " ");
		assert.deepStrictEqual(result, { value: 1, symbol: "kB", exponent: 1, unit: "kB" });
	});

	it("should return string for string output", () => {
		const result = formatOutput([1, "kB"], 1, "kB", "string", " ");
		assert.strictEqual(result, "1 kB");
	});
});

describe("applyPrecisionHandling validation", () => {
	it("should throw TypeError for out-of-range precision", () => {
		assert.throws(
			() => applyPrecisionHandling(1.5, 101, 1, 1024, false, false, 1024, Math.round, 2, -1),
			TypeError,
		);
	});

	it("should throw TypeError for non-numeric precision", () => {
		assert.throws(
			() => applyPrecisionHandling(1.5, "foo", 1, 1024, false, false, 1024, Math.round, 2, -1),
			TypeError,
		);
	});

	it("should floor non-integer precision", () => {
		const result = applyPrecisionHandling(1.5, 2.5, 1, 1024, false, false, 1024, Math.round, 2, -1);
		assert.strictEqual(result.value, "1.5");
	});
});
