// @ts-nocheck
const minute = 60_000
const day = 1_440 * minute
const lunarCalendar = new Intl.DateTimeFormat('en-u-ca-chinese', {
  timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric',
})

const stamp = (date: Date) => date.toISOString().slice(0, 16).replace('T', ' ')

function parts(formatter: Intl.DateTimeFormat, date: Date) {
  return Object.fromEntries(formatter.formatToParts(date).map(part => [part.type as string, part.value]))
}

export function solarToLunar(date: string) {
  const p = parts(lunarCalendar, new Date(`${date}T12:00:00Z`))
  return {
    date: [p.relatedYear, p.month.replace('bis', '').padStart(2, '0'), p.day.padStart(2, '0')].join('-'),
    leap: p.month.endsWith('bis'),
  }
}

export function lunarToSolar(date: string, leap: boolean): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) return null
  const [, y, m, d] = match
  const year = Number(y), month = Number(m), dateOfMonth = Number(d)
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || dateOfMonth < 1 || dateOfMonth > 30) return null
  const last = Date.UTC(year + 1, 2, 1)
  for (let time = Date.UTC(year, 0, 1); time < last; time += day) {
    const p = parts(lunarCalendar, new Date(time))
    if (p.relatedYear === y && p.month === `${month}${leap ? 'bis' : ''}` && Number(p.day) === dateOfMonth) {
      return stamp(new Date(time)).slice(0, 10)
    }
  }
  return null
}

export function zonedClock(date: Date, timeZone: string) {
  const p = parts(new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }), date)
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

export function calibrate({ date, time, longitude, zone, deductDst, trueSolar, earlyZi }: {
  date: string; time: string; longitude: number; zone: 'Asia/Shanghai' | 'Asia/Taipei'; deductDst: boolean; trueSolar: boolean; earlyZi: boolean;
}) {
  const input = `${date} ${time}`
  const wall = new Date(`${date}T${time}:00Z`)
  if (!Number.isFinite(+wall) || stamp(wall) !== input || !Number.isFinite(longitude)) return null
  const year = wall.getUTCFullYear()
  const supported = (zone === 'Asia/Shanghai' ? year >= 1986 : year >= 1946) && year <= 2100
  const validAt = (offset: number) => {
    const display = zonedClock(new Date(+wall - offset * minute), zone)
    return display.date === date && display.time === time
  }
  const daylight = supported && validAt(540)
  const standard = supported && validAt(480)
  const gap = supported && !daylight && !standard
  const ambiguous = daylight && standard
  const dstMinutes = deductDst && daylight ? -60 : 0
  const standardClock = new Date(+wall + dstMinutes * minute)
  const y = standardClock.getUTCFullYear()
  const elapsed = (+standardClock - Date.UTC(y, 0, 1)) / day
  const gamma = 2 * Math.PI / ((Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / day) * (elapsed - .5)
  const equation = 229.18 * (.000075 + .001868 * Math.cos(gamma) - .032077 * Math.sin(gamma) - .014615 * Math.cos(2 * gamma) - .040849 * Math.sin(2 * gamma))
  const longitudeMinutes = 4 * (longitude - 120)
  const solarMinutes = trueSolar ? Math.round(equation + longitudeMinutes) : 0
  const corrected = new Date(+standardClock + solarMinutes * minute)
  const hour = corrected.getUTCHours()
  const hourBranch = Math.floor(((hour + 1) % 24) / 2)
  const chartDate = new Date(+corrected + (earlyZi && hour === 23 ? day : 0))
  return {
    corrected: stamp(corrected), chartDate: stamp(chartDate).slice(0, 10), hourBranch, supported, daylight,
    gap, ambiguous, dstMinutes, solarMinutes, longitudeMinutes, equation,
  }
}
