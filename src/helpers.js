import {
	ARRAY,
	BINARY_POWERS,
	BIT,
	BITS,
	BYTE,
	BYTES,
	DECIMAL_POWERS,
	E,
	EMPTY,
	EXPONENT,
	IEC,
	INVALID_PRECISION,
	JEDEC,
	LOG_10_1000,
	LOG_2_1024,
	OBJECT,
	PERIOD,
	S,
	SI,
	SI_KBIT,
	SI_KBYTE,
	SPACE,
	STRING,
	STRINGS,
	ZERO,
} from "./constants.js";

// Cached configuration lookup for better performance
const STANDARD_CONFIGS = {
	[SI]: { isDecimal: true, ceil: 1000, actualStandard: JEDEC },
	[IEC]: { isDecimal: false, ceil: 1024, actualStandard: IEC },
	[JEDEC]: { isDecimal: false, ceil: 1024, actualStandard: JEDEC },
};

// Hoisted so calculateBigIntValue() does not rebuild them per call.
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const SHIFT = 10n ** 16n;

// Generate the exact thresholds once. Converting the number table to BigInt would lose precision at 10^24.
const BIGINT_DECIMAL_POWERS = DECIMAL_POWERS.map((_, e) => 1000n ** BigInt(e));
const BIGINT_BINARY_POWERS = BINARY_POWERS.map((_, e) => 1024n ** BigInt(e));

/**
 * Validates the precision option against the documented 1-100 range.
 * toPrecision() throws a raw RangeError outside that range, so normalize it to
 * the documented TypeError. Non-integer values are floored, which is what
 * toPrecision() would do silently.
 * @param {number} precision - Precision value to validate
 * @returns {number} The floored precision, safe to pass to toPrecision()
 * @throws {TypeError} When precision is not a finite number in the range 1-100
 */
export function validatePrecision(precision) {
	if (typeof precision !== "number" || isNaN(precision)) {
		throw new TypeError(INVALID_PRECISION);
	}
	precision = Math.floor(precision);
	if (precision < 1 || precision > 100) {
		throw new TypeError(INVALID_PRECISION);
	}

	return precision;
}

/**
 * Validates the output option against the supported format set.
 * Any other value would silently fall through to the string branch and produce
 * misleading output.
 * @param {string} output - Output format to validate
 * @returns {void}
 * @throws {TypeError} When output is not array, object, string, or exponent
 */
export function validateOutput(output) {
	if (output !== ARRAY && output !== OBJECT && output !== STRING && output !== EXPONENT) {
		throw new TypeError(`Invalid output: ${output}`);
	}
}

/**
 * Optimized base configuration lookup
 * @param {string} standard - Standard type
 * @param {number} base - Base number
 * @returns {Object} Configuration object
 */
export function getBaseConfiguration(standard, base) {
	// Case-normalize: the JSDoc advertises "SI, IEC, JEDEC", but the lookup
	// keys are lowercase; a wrong-case spelling of a valid standard must not
	// silently fall back to a different unit system. The parameter is a string
	// by contract (the caller destructures a "" default), so a non-string is
	// invalid input and fails fast right here. Unknown values keep the
	// existing fallback behavior.
	standard = standard.toLowerCase();

	// Use cached lookup table for better performance
	if (STANDARD_CONFIGS[standard]) {
		return STANDARD_CONFIGS[standard];
	}

	// Base override
	if (base === 2) {
		return { isDecimal: false, ceil: 1024, actualStandard: IEC };
	}

	// Default
	return { isDecimal: true, ceil: 1000, actualStandard: JEDEC };
}

/**
 * Optimized zero value handling
 * @param {number} precision - Precision value
 * @param {string} actualStandard - Standard to use
 * @param {boolean} bits - Whether to use bits
 * @param {Object} symbols - Custom symbols
 * @param {boolean} full - Whether to use full form
 * @param {Array} fullforms - Custom full forms
 * @param {string} output - Output format
 * @param {string} spacer - Spacer character
 * @param {boolean} pad - Whether to pad decimal places
 * @param {number} round - Number of decimal places for padding
 * @param {string} [symbol] - Symbol to use (defaults based on bits/standard)
 * @param {string|boolean} [locale=""] - Locale setting
 * @param {Object} [localeOptions={}] - Locale formatting options
 * @param {string} [separator=""] - Custom decimal separator
 * @returns {string|Array|Object|number} Formatted result
 * @throws {TypeError} When precision is out of range (1-100) or output is not a supported format
 */
export function handleZeroValue(
	precision,
	actualStandard,
	bits,
	symbols,
	full,
	fullforms,
	output,
	spacer,
	pad,
	round,
	symbol,
	locale = EMPTY,
	localeOptions = {},
	separator = EMPTY,
) {
	// Validate before any formatting. filesize() returns here early for a zero
	// input, so without these the documented TypeErrors would never be raised:
	// toPrecision() would throw a raw RangeError, and an unknown output would
	// fall through to the string branch below.
	if (precision > 0) {
		validatePrecision(precision);
	}
	validateOutput(output);

	let value;
	if (precision > 0) {
		value = (0).toPrecision(precision);
	} else if (pad && round > 0) {
		value = (0).toFixed(round);
	} else {
		value = 0;
	}

	if (output === EXPONENT) {
		return 0;
	}

	value = applyNumberFormatting(
		precision <= 0 && (locale === true || locale.length > 0) ? 0 : value,
		locale,
		localeOptions,
		separator,
		pad && precision <= 0,
		round,
		Math.round,
	);

	// Set default symbol if not provided
	if (!symbol) {
		symbol = bits
			? STRINGS.symbol[actualStandard].bits[0]
			: STRINGS.symbol[actualStandard].bytes[0];
	}
	const unit = symbol;

	// Apply symbol customization
	if (symbols[symbol]) {
		symbol = symbols[symbol];
	}

	// Apply full form
	if (full) {
		if (fullforms[0]) {
			symbol = fullforms[0];
		} else {
			symbol = STRINGS.fullform[actualStandard][0];
			if (bits) {
				symbol += BIT + S;
			} else {
				symbol += BYTE + S;
			}
		}
	}

	// Return in requested format
	if (output === ARRAY) {
		return [value, symbol];
	}

	if (output === OBJECT) {
		return { value, symbol, exponent: 0, unit };
	}

	return value + spacer + symbol;
}

/**
 * Optimized value calculation with bits handling
 * @param {number} num - Input number
 * @param {number} e - Exponent
 * @param {boolean} isDecimal - Whether to use decimal powers
 * @param {boolean} bits - Whether to calculate bits
 * @param {number} ceil - Ceiling value for auto-increment
 * @param {boolean} autoExponent - Whether exponent is auto (-1 or NaN)
 * @returns {Object} Object with result and e properties
 */
export function calculateOptimizedValue(num, e, isDecimal, bits, ceil, autoExponent = true) {
	let d;
	if (isDecimal) {
		d = DECIMAL_POWERS[e];
	} else {
		d = BINARY_POWERS[e];
	}
	let result = num / d;

	if (bits) {
		result *= 8;
		// Handle auto-increment for bits (only when exponent is auto)
		if (autoExponent && result >= ceil && e < 8) {
			result /= ceil;
			e++;
		}
	}

	return { result, e };
}

/**
 * Calculates the unit exponent for a bigint input using bigint comparisons
 * @param {bigint} num - Input file size in bytes
 * @param {number} e - Current exponent value
 * @param {number} exponent - Original user-provided exponent option (-1 for auto)
 * @param {boolean} isDecimal - Whether to use decimal (SI) base
 * @param {number} precision - Current precision value (modified when e > 8)
 * @returns {Object} Object with computed e value and possibly adjusted precision
 */
export function calculateBigIntExponent(num, e, exponent, isDecimal, precision) {
	if (typeof e === "string") {
		e = Number(e);
	}

	if (e === -1 || isNaN(e)) {
		const powers = isDecimal ? BIGINT_DECIMAL_POWERS : BIGINT_BINARY_POWERS;
		e = 0;
		while (e < 8 && num >= powers[e + 1]) {
			e++;
		}
	} else if (e < 0) {
		e = 0;
	} else {
		e = Math.floor(e);
	}

	if (e > 8) {
		if (precision > 0) {
			precision = validatePrecision(precision) + 8 - e;
		}
		return { e: 8, precision };
	}

	return { e, precision };
}

/**
 * Calculates the value for a bigint input using bigint arithmetic
 * @param {bigint} num - Input file size in bytes
 * @param {number} e - Current exponent
 * @param {boolean} isDecimal - Whether using decimal base
 * @param {boolean} bits - Whether to calculate bits
 * @param {number} ceil - Ceiling value for auto-increment
 * @param {boolean} autoExponent - Whether exponent is auto (-1 or NaN)
 * @returns {Object} Object with result and e properties
 */
export function calculateBigIntValue(num, e, isDecimal, bits, ceil, autoExponent = true) {
	// e is clamped to 0..8 by calculateBigIntExponent(), so the pre-computed
	// power tables cover every exponent this function can receive.
	let result;
	if (num <= MAX_SAFE_BIGINT) {
		// The input is exactly representable as a number, and so is every
		// table entry (Number(1024n ** BigInt(e)) === table[e] for e <= 8).
		// A single division is therefore correctly rounded and bit-identical
		// to the number path in calculateOptimizedValue(). The scaled division
		// below rounds twice and turns an exact 59033 into 59032.99999999999,
		// which Math.floor then drops to 59032.
		result = Number(num) / (isDecimal ? DECIMAL_POWERS[e] : BINARY_POWERS[e]);
	} else {
		// Above Number.MAX_SAFE_INTEGER the input is not exactly representable,
		// so scale before dividing to keep ~16 significant digits instead of
		// collapsing to a float.
		const power = isDecimal ? BIGINT_DECIMAL_POWERS[e] : BIGINT_BINARY_POWERS[e];
		result = Number((num * SHIFT) / power) / Number(SHIFT);
	}

	if (bits) {
		result *= 8;
		// Handle auto-increment for bits (only when exponent is auto)
		if (autoExponent && result >= ceil && e < 8) {
			result /= ceil;
			e++;
		}
	}

	return { result, e };
}

/**
 * Optimized precision handling with scientific notation correction
 * @param {number} value - Current value
 * @param {number} precision - Precision to apply
 * @param {number} e - Current exponent
 * @param {number} num - Original number
 * @param {boolean} isDecimal - Whether using decimal base
 * @param {boolean} bits - Whether calculating bits
 * @param {number} ceil - Ceiling value
 * @param {Function} roundingFunc - Rounding function (Math.round, Math.floor, Math.ceil)
 * @param {number} round - Round value
 * @param {number} exponent - Forced exponent (-1 for auto)
 * @returns {Object} Object with value and e properties
 * @remarks When precision pushes the value into scientific notation, the
 *   exponent is incremented and the value is reformatted with toPrecision(),
 *   which always rounds to nearest. For floor/ceil, the value is first cut to
 *   its significant digits with applyRounding() so roundingMethod holds in the
 *   next unit too; with round the output is unchanged.
 */
export function applyPrecisionHandling(
	value,
	precision,
	e,
	num,
	isDecimal,
	bits,
	ceil,
	roundingFunc,
	round,
	exponent,
) {
	if (typeof value === "string") {
		value = parseFloat(value);
	}

	// Validate precision range. toPrecision() throws a raw RangeError for
	// values outside 1-100; normalize to a clean TypeError and floor any
	// non-integer value (which toPrecision would otherwise truncate silently).
	precision = validatePrecision(precision);

	let result = value.toPrecision(precision);

	const autoExponent = exponent === -1 || isNaN(exponent);

	// Handle scientific notation by recalculating with incremented exponent
	if (result.includes(E) && e < 8 && autoExponent) {
		e++;
		// Apply precision to the unrounded value; rounding to `round` decimals
		// first would round twice and discard significant digits.
		const { result: valueResult } = calculateOptimizedValue(num, e, isDecimal, bits, ceil);
		let rounded = valueResult;
		// toPrecision() rounds to nearest; cut to the significant digits with
		// floor or ceil first so roundingMethod holds in the next unit too.
		if (roundingFunc !== Math.round) {
			const decimals = Math.max(0, precision - 1 - Math.floor(Math.log10(valueResult)));
			rounded = applyRounding(valueResult, ceil, e, decimals, roundingFunc, false).value;
		}
		result = rounded.toPrecision(precision);
	}

	return { value: result, e };
}

// Number.prototype.toLocaleString() builds a new Intl.NumberFormat on every call, which costs more than the rest of
// filesize(). The formatters are kept by locale and options instead. A list of locales, or an option whose value is an
// object or a function, is not kept. The map is emptied when full, so locales taken from user input cannot grow it.
// Runtimes without the Intl global (QuickJS, Node built without ICU) still have toLocaleString(), so they keep it.
const LOCALE_FORMATTERS = new Map();
const LOCALE_FORMATTERS_LIMIT = 100;

/**
 * Formats a value like value.toLocaleString(locale, options), reusing the Intl.NumberFormat of earlier calls
 * @param {number|string} value - Value to format
 * @param {string|string[]} locale - Locale
 * @param {Object} options - Intl.NumberFormat options
 * @returns {string} Formatted value
 */
function formatLocale(value, locale, options) {
	if (typeof value !== "number" || typeof locale !== "string" || typeof Intl === "undefined") {
		return value.toLocaleString(locale, options);
	}

	let key = locale;

	for (const name in options) {
		const option = options[name];

		if ((typeof option === "object" && option !== null) || typeof option === "function") {
			return value.toLocaleString(locale, options);
		}

		key += `\u0000${name}=${typeof option}:${String(option)}`;
	}

	let formatter = LOCALE_FORMATTERS.get(key);

	if (formatter === undefined) {
		if (LOCALE_FORMATTERS.size >= LOCALE_FORMATTERS_LIMIT) {
			LOCALE_FORMATTERS.clear();
		}

		formatter = new Intl.NumberFormat(locale, options);
		LOCALE_FORMATTERS.set(key, formatter);
	}

	return formatter.format(value);
}

/**
 * Optimized number formatting with locale, separator, and padding
 * @param {number|string} value - Value to format
 * @param {string|boolean} locale - Locale setting
 * @param {Object} localeOptions - Locale options
 * @param {string} separator - Custom separator
 * @param {boolean} pad - Whether to pad
 * @param {number} round - Round value
 * @returns {string|number} Formatted value
 */
export function applyNumberFormatting(
	value,
	locale,
	localeOptions,
	separator,
	pad,
	round,
	roundingFunc,
) {
	let result = value;

	// `locale: false` means no locale, like the default "". Normalize it so
	// the length checks below see a string; `false.length` is undefined,
	// which silently skipped the manual padding at the end.
	if (locale === false) {
		locale = EMPTY;
	}

	// decorateResult passes a negative value that rounds to zero as "-0" so its
	// sign survives. It must still get the locale, padding and separator that
	// any other zero gets.
	const negativeZero = result === "-0";

	// When padding alongside a locale, let the locale formatter emit the fixed
	// number of fraction digits. The manual string padding below cannot tell a
	// locale-inserted grouping separator from the decimal separator, so it
	// dropped digits (e.g. "1,234,500" became "1,234").
	const localePad =
		pad && round > 0 ? { minimumFractionDigits: round, maximumFractionDigits: round } : undefined;

	// A precision result arrives as a string (e.g. "1.200") whose fraction
	// digits are the significant digits the caller asked for. Parsing it for
	// the locale formatter drops trailing zeros, and a zero string used to
	// skip the locale entirely, so count the digits and ask the formatter to
	// keep at least that many (or the pad width, when that is larger, which
	// is what the non-locale padding below does). Scientific notation keeps
	// the existing expansion behavior, and a style or notation in
	// localeOptions keeps its own fraction-digit defaults.
	let precisionDigits;
	if (
		(locale === true || locale.length > 0) &&
		typeof value === "string" &&
		!value.includes(E) &&
		(locale === true || (!localeOptions.style && !localeOptions.notation))
	) {
		const dot = value.indexOf(PERIOD);
		precisionDigits = dot === -1 ? 0 : value.length - dot - 1;
		if (pad && round > precisionDigits) {
			precisionDigits = round;
		}
		// An explicit maximum in localeOptions still wins; cap the minimum
		// at it so the formatter does not throw for minimum > maximum.
		const maximum = locale === true ? undefined : localeOptions.maximumFractionDigits;
		if (maximum !== undefined && precisionDigits > maximum) {
			precisionDigits = maximum;
		}
	}
	const precisionOptions =
		precisionDigits === undefined ? undefined : { minimumFractionDigits: precisionDigits };

	// Strings from toPrecision ignore toLocaleString, so parse them for the
	// locale formatter; precisionOptions above keeps their trailing zeros.
	// "-0" becomes the number -0, which the locale formatter prints with its
	// own minus sign.
	if ((locale === true || locale.length > 0) && typeof result === "string") {
		result = parseFloat(result);
	}

	// The locale formatter keeps 3 fraction digits by default, which cuts the
	// digits that a larger round or precision asked for. Raise the limit only
	// when one of them asks for more (a precision arrives here as a string) and
	// the value has more, so any other call formats as before. A style or
	// notation in localeOptions has its own default, which stays.
	const localeDigits =
		(round > 3 || typeof value === "string") &&
		(locale === true || (locale.length > 0 && !localeOptions.style && !localeOptions.notation)) &&
		typeof result === "number" &&
		Math.round(result * 1000) / 1000 !== result
			? { maximumFractionDigits: 20 }
			: undefined;

	// Apply locale formatting. precisionOptions already accounts for the pad
	// width, so localePad (which also caps the maximum at round) must not
	// override it and truncate the precision digits again.
	if (locale === true) {
		result = result.toLocaleString(undefined, precisionOptions || localePad || localeDigits);
	} else if (locale.length > 0) {
		result = formatLocale(result, locale, {
			...localeDigits,
			...precisionOptions,
			...localeOptions,
			...(precisionOptions ? undefined : localePad),
		});
	} else {
		// Round before separator replacement to ensure excess decimal places
		// are truncated when pad is also set (fixes padding + separator bug).
		// Skipped for "-0": the arithmetic would turn it into -0, whose string
		// form "0" drops the sign.
		if (separator.length > 0 && pad && round > 0 && !negativeZero) {
			const p = Math.pow(10, round);
			const numeric = Number(result);
			const scaled = numeric * p;
			// Scaling 1.15 by 100 falls just short of 115. Skip a second rounding
			// for integers or when the nearest multiple gives back the exact input.
			const nearest = Math.round(scaled) / p;
			result =
				Number.isInteger(numeric) || nearest === numeric ? numeric : roundingFunc(scaled) / p;
		}

		// Expand scientific notation to full decimal so pathological values like
		// Number.MAX_VALUE don't leak "e+284" into the output. Also handles the
		// string results from toPrecision in the precision path, which can
		// produce "1.00e+6" at the exponent ceiling. Only applies when the
		// value's string form uses exponent notation. It runs before the
		// separator is applied so a custom separator can't leave "1e-9" behind,
		// and keeps up to 20 fraction digits so small values such as 1e-9
		// aren't truncated to "0" (the Intl default is 3).
		if (
			(typeof result === "string" && result.includes(E)) ||
			(typeof result === "number" && isFinite(result) && result.toString().includes(E))
		) {
			result = Number(result).toLocaleString("en-US", {
				useGrouping: false,
				maximumFractionDigits: 20,
			});
		}

		if (separator.length > 0) {
			result = result.toString().replace(PERIOD, separator);
		}
	}

	// Apply padding for the non-locale paths, where the string has a single
	// decimal separator and no grouping is inserted.
	if (pad && round > 0 && locale !== true && locale.length === 0) {
		const resultStr = result.toString();
		const x = separator || PERIOD;
		const tmp = resultStr.split(x);
		const s = tmp[1] || EMPTY;

		result = `${tmp[0]}${x}${s.padEnd(round, ZERO)}`;
	}

	return result;
}

/**
 * Calculates exponent from the input value using pre-computed log values and clamps to supported range
 * Also adjusts precision when exponent exceeds the lookup table bounds
 * @param {number} num - Input file size in bytes
 * @param {number} e - Current exponent value
 * @param {number} exponent - Original user-provided exponent option (-1 for auto)
 * @param {boolean} isDecimal - Whether to use decimal (SI) base
 * @param {number} precision - Current precision value (modified when e > 8)
 * @returns {Object} Object with computed e value and possibly adjusted precision
 */
export function calculateExponent(num, e, exponent, isDecimal, precision) {
	// A string exponent (e.g. "1") must be coerced to a number before the
	// strict `e === 1` checks below; otherwise it indexes the symbol tables
	// with a string and misses the SI special case in resolveSymbol.
	if (typeof e === "string") {
		e = Number(e);
	}

	if (e === -1 || isNaN(e)) {
		if (isDecimal) {
			e = Math.floor(Math.log(num) / LOG_10_1000);
		} else {
			e = Math.floor(Math.log(num) / LOG_2_1024);
		}
		if (e < 0) {
			e = 0;
		}
		// The quotient of logs can round up to the next integer for a value just
		// below a unit (999999999999999 gives 5, PB), which floor rounding then
		// shows as 0.99 PB; check the exponent against the unit it picked.
		const powers = isDecimal ? DECIMAL_POWERS : BINARY_POWERS;
		if (e > 0 && e < powers.length && num < powers[e]) {
			e--;
		}
	} else if (e < 0) {
		// A forced exponent below the auto sentinel (-1) has no meaning and
		// would otherwise index the power-of-ten/two lookup tables out of
		// bounds (producing NaN). Clamp to 0, mirroring the e > 8 clamp below.
		e = 0;
	} else {
		// A non-integer positive exponent (e.g. 1.5) would index the
		// power-of-ten/two lookup tables out of bounds (producing NaN).
		// Floor it to the nearest valid integer, mirroring the clamps above.
		e = Math.floor(e);
	}

	if (e > 8) {
		if (precision > 0) {
			precision = validatePrecision(precision) + 8 - e;
		}
		return { e: 8, precision };
	}

	return { e, precision };
}

/**
 * Applies rounding to the raw calculated value and handles auto-increment ceiling
 * @param {number} val - Raw value before rounding
 * @param {number} ceil - Ceiling threshold (1000 for SI, 1024 for IEC)
 * @param {number} e - Current exponent value
 * @param {number} round - Number of decimal places
 * @param {Function} roundingFunc - Rounding method (Math.round, Math.floor, Math.ceil)
 * @param {boolean} autoExponent - Whether exponent is auto-calculated (-1 or NaN)
 * @returns {Object} Object with rounded value and possibly incremented exponent
 */
export function applyRounding(val, ceil, e, round, roundingFunc, autoExponent) {
	let p;
	if (round < 0 || (e > 0 && round > 0)) {
		p = Math.pow(10, round);
	} else {
		p = 1;
	}
	let r;
	// Scaling an integer to round its fractional digits can overflow even when the value is finite.
	// Note: for large integers this passthrough preserves the true value, while the scaled
	// path below introduces a last-digit error because `val * p` loses low-order digits to
	// float precision at large magnitudes (e.g. Number.MAX_VALUE with standard "iec" and
	// round 1: the scaled path yields ...827e+284, the true value is ...829e+284).
	if (p === 1 || (p > 1 && Number.isInteger(val))) {
		r = roundingFunc(val);
	} else {
		let scaled = val * p;
		// `val * p` can land a few ulps off a whole number (8.11 * 1000 is 8109.999999999999),
		// which floor and ceil would turn into the wrong last digit
		const nearest = Math.round(scaled);
		if (Math.abs(scaled - nearest) <= 4 * Number.EPSILON * Math.abs(scaled)) {
			scaled = nearest;
		} else {
			// It can land just below a half as well (1.005 * 100 is 100.49999999999999),
			// which round would then round down. Use the same ulp tolerance as the
			// whole-number guard above so a genuine half is detected even when the
			// scaled value lands a few ulps off it.
			const half = Math.floor(scaled) + 0.5;
			if (Math.abs(scaled - half) <= 4 * Number.EPSILON * Math.abs(scaled)) {
				scaled = half;
			}
		}
		r = roundingFunc(scaled) / p;
	}

	if (r === ceil && e < 8 && autoExponent) {
		r = 1;
		e++;
	}

	return { value: r, e };
}

/**
 * Resolves the unit symbol for the given standard, bits mode, and exponent
 * Handles SI standard special case where exponent 1 always uses "kB" or "kbit"
 * @param {string} actualStandard - The resolved standard (iec, jedec)
 * @param {boolean} bits - Whether formatting bit values
 * @param {number} e - Current exponent index
 * @param {boolean} isDecimal - Whether using decimal (SI) base
 * @returns {string} The resolved unit symbol string
 */
export function resolveSymbol(actualStandard, bits, e, isDecimal) {
	const symbolTable = STRINGS.symbol[actualStandard][bits ? BITS : BYTES];
	let result;
	if (isDecimal && e === 1) {
		if (bits) {
			result = SI_KBIT;
		} else {
			result = SI_KBYTE;
		}
	} else {
		result = symbolTable[e];
	}
	return result;
}

/**
 * Decorates the result: applies negation, custom symbols, number formatting, and full form names
 * Mutates the result array in-place for both value (index 0) and symbol (index 1)
 * @param {Array} result - Result array with numeric value at [0] and string symbol at [1]
 * @param {boolean} neg - Whether the original input was negative
 * @param {Object} symbols - Custom symbol override map
 * @param {string|boolean} locale - Locale string for formatting
 * @param {Object} localeOptions - Additional locale formatting options
 * @param {string} separator - Custom decimal separator
 * @param {boolean} pad - Whether zero-pad decimals
 * @param {number} round - Target decimal count for padding
 * @param {boolean} full - Whether to use full unit names
 * @param {Array} fullforms - Custom full unit name overrides
 * @param {string} actualStandard - Unit standard for full form lookup
 * @param {number} e - Current exponent index
 * @param {boolean} bits - Whether formatting bit values
 * @returns {void} Mutates result array in place
 */
export function decorateResult(
	result,
	neg,
	symbols,
	locale,
	localeOptions,
	separator,
	pad,
	round,
	full,
	fullforms,
	actualStandard,
	e,
	bits,
	roundingFunc,
) {
	if (neg) {
		// `precision` leaves the value as a string from toPrecision (e.g. "1.50").
		// Negating that arithmetically coerces it back to a number and drops the
		// trailing zeros the option asked for, so prefix the sign instead.
		if (typeof result[0] === "string") {
			result[0] = `-${result[0]}`;
		} else if (result[0] === 0) {
			// A negative value that rounds to zero (e.g. -0.4) becomes -0, which
			// stringifies to "0" and drops the sign. Emit the string "-0" so the
			// sign is preserved consistently with the precision path.
			result[0] = "-0";
		} else {
			result[0] = -result[0];
		}
	}

	if (symbols[result[1]]) {
		result[1] = symbols[result[1]];
	}

	// Capture the numeric value before formatting; a comma decimal separator
	// (via separator or a locale such as de-DE) would otherwise make parseFloat
	// read "1,5" as 1 and select the singular unit name.
	let numericValue;
	if (typeof result[0] === "string") {
		numericValue = parseFloat(result[0]);
	} else {
		numericValue = result[0];
	}

	result[0] = applyNumberFormatting(
		result[0],
		locale,
		localeOptions,
		separator,
		pad,
		round,
		roundingFunc,
	);

	if (full) {
		let unit;
		if (bits) {
			unit = BIT;
		} else {
			unit = BYTE;
		}
		// Determine singular/plural suffix. Use Math.abs so a negative value
		// of exactly 1 (e.g. -1) selects the singular unit name.
		let suffix;
		if (Math.abs(numericValue) === 1) {
			suffix = EMPTY;
		} else {
			suffix = S;
		}
		// Determine symbol — custom fullforms are the complete name, defaults get unit+suffix
		if (fullforms[e]) {
			result[1] = fullforms[e];
		} else {
			result[1] = STRINGS.fullform[actualStandard][e] + unit + suffix;
		}
	}
}

/**
 * Formats the computed result array into the requested output type
 * @param {Array} result - Result array with formatted value at [0] and symbol at [1]
 * @param {number} e - Current exponent
 * @param {string} u - Original resolved symbol (before custom override)
 * @param {string} output - Output type (ARRAY, OBJECT, STRING)
 * @param {string} spacer - String separator between value and unit
 * @returns {string|Array|Object|number} Formatted result in requested type
 */
export function formatOutput(result, e, u, output, spacer) {
	// Validate the output option. Any value other than the supported set
	// (array, object, string, exponent) would silently fall through to the
	// string branch below and produce misleading output.
	validateOutput(output);

	if (output === ARRAY) {
		return result;
	}

	if (output === OBJECT) {
		return {
			value: result[0],
			symbol: result[1],
			exponent: e,
			unit: u,
		};
	}

	let formatted;
	if (spacer === SPACE) {
		formatted = `${result[0]} ${result[1]}`;
	} else {
		formatted = result.join(spacer);
	}
	return formatted;
}
