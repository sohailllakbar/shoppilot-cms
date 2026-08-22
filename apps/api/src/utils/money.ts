/**
 * Every monetary value in this codebase is stored and computed as a decimal
 * major-unit number (e.g. `19.99`, not `1999` minor units). A full
 * integer-minor-units storage migration was evaluated for this (F02) and
 * rejected: Mongoose's getter/setter transforms that would make it
 * transparent to application code only apply to hydrated documents (e.g.
 * `.find()`) — every `.aggregate()` pipeline (the majority of
 * analytics.service.ts, and several summary aggregates elsewhere) reads raw
 * stored BSON values and never runs them, so a silent storage-format change
 * would make every aggregated revenue figure on the dashboard wrong by a
 * factor of 100 the moment it shipped. That's a worse failure mode than the
 * one being fixed.
 *
 * Instead: every function that computes a monetary result rounds it to the
 * nearest 0.01 immediately via this shared helper, so floating-point drift
 * can never accumulate across a chain of calculations (checkout subtotal ->
 * discount -> delivery fee -> total; tax -> fees -> grand total; ...).
 * `+ Number.EPSILON` before rounding corrects the classic
 * `Math.round(1.005 * 100) / 100 === 1` binary-floating-point failure.
 * Storage stays exact decimal values, never a drifted approximation.
 *
 * Assumes 2 decimal places — the minor-unit count for the large majority of
 * ISO 4217 currencies, including every currency currently configurable in
 * Settings.currency. A store trading in a zero-decimal currency (JPY, ...)
 * isn't supported by this platform independent of this helper.
 */
export const roundMoney = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;
