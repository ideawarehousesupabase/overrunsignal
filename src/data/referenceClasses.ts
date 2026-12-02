// Reference-Class Library: outcome distributions by project type, region, procurement route and country.
// All figures are ILLUSTRATIVE sample data for the prototype, not published reference-class data.
export interface ReferenceClass {
  id: string
  projectType: string
  region: string
  procurementRoute: string
  country: string
  projects: number
  costMedian: number // % cost overrun at completion
  costP80: number
  timeMedian: number // % time overrun at completion
  timeP80: number
  distribution: { band: string; share: number }[] // share of projects by cost-overrun band
}

function dist(shares: number[]) {
  const bands = ['< 0%', '0–5%', '5–10%', '10–20%', '20–30%', '> 30%']
  return bands.map((band, i) => ({ band, share: shares[i] }))
}

export const REFERENCE_CLASSES: ReferenceClass[] = [
  { id: 'RC-01', projectType: 'Primary school', region: 'Scotland', procurementRoute: 'Design and build', country: 'United Kingdom', projects: 24, costMedian: 7, costP80: 16, timeMedian: 9, timeP80: 21, distribution: dist([8, 21, 29, 25, 12, 5]) },
  { id: 'RC-02', projectType: 'Primary school', region: 'North of England', procurementRoute: 'Design and build', country: 'United Kingdom', projects: 41, costMedian: 6, costP80: 14, timeMedian: 8, timeP80: 18, distribution: dist([10, 24, 28, 22, 11, 5]) },
  { id: 'RC-03', projectType: 'Primary school', region: 'Scotland', procurementRoute: 'Traditional', country: 'United Kingdom', projects: 17, costMedian: 9, costP80: 19, timeMedian: 11, timeP80: 24, distribution: dist([6, 18, 26, 28, 15, 7]) },
  { id: 'RC-04', projectType: 'Secondary school', region: 'Scotland', procurementRoute: 'Design and build', country: 'United Kingdom', projects: 19, costMedian: 10, costP80: 22, timeMedian: 12, timeP80: 26, distribution: dist([5, 15, 25, 29, 17, 9]) },
  { id: 'RC-05', projectType: 'Health centre', region: 'Scotland', procurementRoute: 'Design and build', country: 'United Kingdom', projects: 14, costMedian: 12, costP80: 25, timeMedian: 14, timeP80: 30, distribution: dist([4, 12, 22, 31, 20, 11]) },
  { id: 'RC-06', projectType: 'University teaching building', region: 'Scotland', procurementRoute: 'Traditional', country: 'United Kingdom', projects: 12, costMedian: 11, costP80: 23, timeMedian: 10, timeP80: 22, distribution: dist([5, 14, 24, 30, 18, 9]) },
  { id: 'RC-07', projectType: 'Leisure centre', region: 'North of England', procurementRoute: 'Design and build', country: 'United Kingdom', projects: 16, costMedian: 13, costP80: 27, timeMedian: 15, timeP80: 31, distribution: dist([3, 11, 21, 31, 22, 12]) },
  { id: 'RC-08', projectType: 'Housing regeneration phase', region: 'North of England', procurementRoute: 'Design and build', country: 'United Kingdom', projects: 22, costMedian: 8, costP80: 18, timeMedian: 13, timeP80: 28, distribution: dist([7, 19, 27, 26, 14, 7]) },
]

export const RC_FILTERS = {
  projectType: [...new Set(REFERENCE_CLASSES.map((r) => r.projectType))],
  region: [...new Set(REFERENCE_CLASSES.map((r) => r.region))],
  procurementRoute: [...new Set(REFERENCE_CLASSES.map((r) => r.procurementRoute))],
  country: [...new Set(REFERENCE_CLASSES.map((r) => r.country))],
}
