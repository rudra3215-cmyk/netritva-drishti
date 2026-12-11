/** A booth is flagged on roll watch when its roll changes reach this share of its electors, in percent. */
export const FLAG_SHARE = 3;

/** Changes as a share of electors, one decimal, in percent. */
export const rollShare = (change: number, electors: number | null) => (electors ? Math.round((change / electors) * 1000) / 10 : 0);
