/**
 * Perhitungan IPK & analisis bobot penilaian RPS (F-16).
 *
 * Fungsi murni (tanpa I/O) agar mudah diuji dan dipakai di layar simulator
 * maupun riwayat. Bobot mengikuti huruf mutu umum di SIAKAD Indonesia.
 */

import { GRADE_POINTS, type GradeLetter, type IpkSimulationItem } from '../types'

export interface IpkSummary {
  /** Total SKS yang masuk simulasi. */
  totalSks: number
  /** SKS yang sudah punya huruf mutu (target atau hasil RPS). */
  sksGraded: number
  /** IPK hasil simulasi (0 bila belum ada nilai). */
  ipk: number
  /** IPK dari bobot RPS bila setiap item punya cukup komponen bernilai. */
  ipkFromRps: number | null
}

/** Nilai 0–100 → huruf mutu (ambang ala kampus kebanyakan jurusan). */
export function scoreToGrade(score: number): GradeLetter {
  if (score >= 85) return 'A'
  if (score >= 80) return 'AB'
  if (score >= 75) return 'B'
  if (score >= 70) return 'BC'
  if (score >= 60) return 'C'
  if (score >= 50) return 'D'
  return 'E'
}

/**
 * Nilai akhir prediksi dari bobot RPS: Σ(bobot% × nilai)/Σ(bobot).
 * Null bila belum ada komponen bernilai, atau bobot tidak valid.
 */
export function predictedScoreFromAssessments(
  item: IpkSimulationItem,
): number | null {
  const assessments = item.assessments ?? []
  const weighted = assessments.filter(
    (assessment) =>
      typeof assessment.score === 'number' &&
      Number.isFinite(assessment.score) &&
      assessment.weight > 0,
  )
  if (weighted.length === 0) return null

  const totalWeight = weighted.reduce((sum, assessment) => sum + assessment.weight, 0)
  if (totalWeight <= 0) return null

  const total = weighted.reduce(
    (sum, assessment) => sum + assessment.weight * (assessment.score ?? 0),
    0,
  )
  return Math.round((total / totalWeight) * 10) / 10
}

/** Huruf mutu efektif sebuah item: target pengguna, atau hasil RPS bila ada. */
export function effectiveGrade(item: IpkSimulationItem): GradeLetter | null {
  if (item.targetGrade) return item.targetGrade
  const score = predictedScoreFromAssessments(item)
  return score === null ? null : scoreToGrade(score)
}

/** Rekap IPK untuk satu simulasi (dipakai kartu ringkasan). */
export function summarizeSimulation(items: IpkSimulationItem[]): IpkSummary {
  const graded = items.filter((item) => item.sks > 0 && effectiveGrade(item) !== null)
  const totalSks = items.reduce((sum, item) => sum + Math.max(0, item.sks), 0)
  const sksGraded = graded.reduce((sum, item) => sum + Math.max(0, item.sks), 0)
  const points = graded.reduce(
    (sum, item) => sum + item.sks * GRADE_POINTS[effectiveGrade(item) as GradeLetter],
    0,
  )

  // IPK alternatif murni dari bobot RPS (hanya bila semua item punya nilai RPS).
  const rpsItems = items.filter(
    (item) => item.sks > 0 && predictedScoreFromAssessments(item) !== null,
  )
  const allItemsHaveRps = items.length > 0 && rpsItems.length === items.filter((item) => item.sks > 0).length
  const rpsPoints = rpsItems.reduce((sum, item) => {
    const score = predictedScoreFromAssessments(item) ?? 0
    return sum + item.sks * GRADE_POINTS[scoreToGrade(score)]
  }, 0)

  return {
    totalSks: Math.round(totalSks * 10) / 10,
    sksGraded: Math.round(sksGraded * 10) / 10,
    ipk: sksGraded > 0 ? Math.round((points / sksGraded) * 100) / 100 : 0,
    ipkFromRps: allItemsHaveRps && rpsItems.length > 0
      ? Math.round(
          ((rpsPoints / rpsItems.reduce((sum, item) => sum + item.sks, 0)) * 100),
        ) / 100
      : null,
  }
}

/** Sisa bobot yang belum terpakai (indikasi RPS belum lengkap). */
export function remainingWeight(item: IpkSimulationItem): number {
  return Math.max(
    0,
    100 - (item.assessments ?? []).reduce((sum, assessment) => sum + Math.max(0, assessment.weight), 0),
  )
}