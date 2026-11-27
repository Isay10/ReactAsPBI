const money = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 })
const int = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

export const fmtMoney = (v: number) => `$ ${money.format(v)}`
export const fmtMoneyCompact = (v: number) => `$ ${compact.format(v)}`
export const fmtCompact = (v: number) => compact.format(v)
export const fmtInt = (v: number) => int.format(v)
