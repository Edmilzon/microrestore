import { useMemo } from 'react'
import type { Prediction } from '../services/microrestore'
import { matrixFrom } from '../services/trust'
import TrustFilter from './TrustFilter'
import ErrorDiagnostic from './ErrorDiagnostic'

// Las matrices llegan con la propia reconstrucción (format 'both'), sin pedirlas otra vez.
export default function UncertaintyTools({ result }: { result: Prediction }) {
  const matrix = useMemo(() => matrixFrom(result), [result])
  if (!matrix) return null
  return (
    <>
      <TrustFilter matrix={matrix} />
      {matrix.has_ground_truth && matrix.abs_error_image && <ErrorDiagnostic matrix={matrix} metrics={result.metrics} />}
    </>
  )
}
