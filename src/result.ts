/**
 * @file src/result.ts
 * @desc Result and error shapes. Functions here return errors as values, never throw them.
 * @author David @dvhsh (https://dvh.sh)
 * @created Wed Dec 16, 2026
 * @modified Wed Dec 16, 2026
 */

/** Why a call was refused. */
export type AnalysisErrorCode = "bad-input" | "empty";

/** A refusal: a code to switch on and a message for logs. */
export type AnalysisError = { code: AnalysisErrorCode; message: string };

/** Either the value or the reason it was refused. */
export type Result<T> = { ok: true; value: T } | { ok: false; error: AnalysisError };

/**
 * @function ok
 * @param value {T} the result
 * @returns {Result<T>} a success
 */
export const ok = <T>(value: T): Result<T> => ({ ok: true, value });

/**
 * @function fail
 * @param code {AnalysisErrorCode} why
 * @param message {string} for logs
 * @returns {Result<T>} a refusal
 */
export const fail = <T>(code: AnalysisErrorCode, message: string): Result<T> => ({
  ok: false,
  error: { code, message },
});
