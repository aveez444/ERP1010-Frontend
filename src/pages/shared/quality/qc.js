// pages/shared/quality/qc.js — constants and hooks shared by the quality screens.
import { useEffect, useState } from 'react'
import api from '../../../api/axios'

export const STAGES = [['INCOMING', 'Incoming'], ['IN_PROCESS', 'In-process'], ['FINAL', 'Final']]
export const STAGE_LABEL = Object.fromEntries(STAGES)
export const KINDS = [['MEASURE', 'Measurement'], ['ATTRIBUTE', 'OK / not OK'], ['PRESSURE', 'Pressure / leak test'], ['TEXT', 'Remark / document']]
export const KIND_LABEL = Object.fromEntries(KINDS)
export const CERT_TYPES = [
  ['EN10204_31', 'EN 10204 3.1 inspection certificate'], ['EN10204_22', 'EN 10204 2.2 test report'],
  ['HYDRO', 'Hydrostatic / pressure test certificate'], ['COC', 'Certificate of conformity'],
]
export const CERT_LABEL = Object.fromEntries(CERT_TYPES)
export const NCR_CATEGORIES = [['MATERIAL', 'Material / casting'], ['DIMENSIONAL', 'Dimensional'], ['LEAKAGE', 'Leakage / pressure test'],
  ['SURFACE', 'Surface / visual'], ['DOCUMENTATION', 'Documents / marking'], ['OTHER', 'Other']]
export const DISPOSITIONS = [['SCRAP', 'Scrap'], ['REWORK', 'Rework'], ['USE_AS_IS', 'Use as is (concession)'], ['RETURN_TO_VENDOR', 'Return to vendor']]

export function useInstruments() {
  const [list, setList] = useState([])
  useEffect(() => { api.get('/quality/instruments/', { params: { active: 'true' } }).then(r => setList(r.data || [])).catch(() => setList([])) }, [])
  return list
}

export const n = v => Number(v || 0)

export function samplingText(p) {
  if (p.sampling === 'FIXED') return `${Number(p.sample_value)} pcs per lot`
  if (p.sampling === 'PERCENT') return `${Number(p.sample_value)}% of lot`
  return '100%'
}
