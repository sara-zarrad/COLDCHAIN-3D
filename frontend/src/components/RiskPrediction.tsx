
import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Wifi,
  WifiOff,
} from 'lucide-react'
import './RiskPrediction.css'

const API_URL = 'http://localhost:8000'

interface RiskData {
  success: boolean
  status: string
  risk_level: string
  risk_score: number | null
  latest_temperature: number | null
  safe_range?: {
    minimum: number
    maximum: number
  }
  sensor_age_seconds?: number
  window_minutes?: number
  reading_count?: number
  breach_duration_seconds?: number
  breach_percentage?: number
  temperature_trend_c_per_minute?: number
  reasons?: string[]
  recommendation?: string
  message?: string
}

function RiskPrediction() {
  const [risk, setRisk] = useState<RiskData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => {
    let mounted = true

    const fetchRisk = async () => {
      try {
        const response = await fetch(`${API_URL}/api/risk/predict`)

        if (!response.ok) {
          throw new Error('Risk API unavailable')
        }

        const data: RiskData = await response.json()

        if (mounted) {
          setRisk(data)
          setError(false)
          setLastUpdated(new Date())
        }
      } catch (err) {
        console.error('Risk prediction error:', err)
        if (mounted) setError(true)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    fetchRisk()
    const interval = window.setInterval(fetchRisk, 3000)

    return () => {
      mounted = false
      window.clearInterval(interval)
    }
  }, [])

  const level = risk?.risk_level?.toUpperCase() ?? 'UNKNOWN'
  const score = risk?.risk_score
  const online = risk?.status === 'ONLINE'

  const riskClass = level.toLowerCase()

  const trend = risk?.temperature_trend_c_per_minute ?? 0

  const formatDuration = (seconds?: number) => {
    const value = Math.max(0, seconds ?? 0)
    const minutes = Math.floor(value / 60)
    const remainingSeconds = Math.round(value % 60)

    return minutes > 0
      ? `${minutes}m ${remainingSeconds}s`
      : `${remainingSeconds}s`
  }

  if (loading) {
    return (
      <div className="risk-page">
        <div className="risk-panel risk-loading">
          <Activity size={28} />
          <p>Loading cold-chain risk analysis...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="risk-page">
      <section className="risk-intro">
        <div>
          <div className="risk-eyebrow">INTELLIGENT MONITORING</div>
          <h2>Cold-Chain Risk Analysis</h2>
          <p>
            Continuous evaluation of temperature conditions and
            potential cold-chain excursions.
          </p>
        </div>

        <div className={`risk-connection ${online ? 'connected' : ''}`}>
          {online ? <Wifi size={16} /> : <WifiOff size={16} />}
          {online ? 'SENSOR ONLINE' : 'SENSOR OFFLINE'}
        </div>
      </section>

      {error ? (
        <div className="risk-panel risk-error">
          <AlertTriangle size={25} />
          <strong>Unable to retrieve risk analysis</strong>
          <span>Check that the FastAPI backend is running.</span>
        </div>
      ) : !risk ? (
        <div className="risk-panel risk-loading">
          No risk data available.
        </div>
      ) : (
        <>
          <section className="risk-overview">
            <div className={`risk-panel risk-score-card ${riskClass}`}>
              <div className="risk-card-heading">
                <span>OVERALL RISK SCORE</span>
                <ShieldAlert size={21} />
              </div>

              <div className="risk-score">
                {score === null || score === undefined ? '—' : score}
                <small>/100</small>
              </div>

              <div className={`risk-level-badge ${riskClass}`}>
                {level}
              </div>

              <div className="risk-progress">
                <div
                  style={{
                    width: `${Math.min(100, Math.max(0, score ?? 0))}%`,
                  }}
                />
              </div>

              <p>
                {risk.message ??
                  'Risk score calculated from recent temperature readings.'}
              </p>
            </div>

            <div className="risk-panel risk-temperature-card">
              <div className="risk-card-heading">
                <span>CURRENT TEMPERATURE</span>
                <Thermometer size={21} />
              </div>

              <div className="risk-temperature">
                {risk.latest_temperature === null
                  ? '—'
                  : `${risk.latest_temperature.toFixed(2)}°C`}
              </div>

              <div className="risk-safe-range">
                Safe range: {risk.safe_range?.minimum ?? 2}°C –{' '}
                {risk.safe_range?.maximum ?? 8}°C
              </div>

              <div className="risk-temperature-status">
                {online ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <AlertTriangle size={16} />
                )}
                {online ? 'Live sensor data' : 'Fresh data unavailable'}
              </div>
            </div>
          </section>

          <section className="risk-metrics">
            <div className="risk-panel risk-stat">
              <Clock size={20} />
              <span>CONTINUOUS BREACH</span>
              <strong>
                {formatDuration(risk.breach_duration_seconds)}
              </strong>
              <small>Outside safe temperature range</small>
            </div>

            <div className="risk-panel risk-stat">
              <AlertTriangle size={20} />
              <span>ABNORMAL READINGS</span>
              <strong>
                {(risk.breach_percentage ?? 0).toFixed(1)}%
              </strong>
              <small>
                {risk.reading_count ?? 0} readings analyzed
              </small>
            </div>

            <div className="risk-panel risk-stat">
              {trend > 0 ? (
                <TrendingUp size={20} />
              ) : (
                <TrendingDown size={20} />
              )}
              <span>TEMPERATURE TREND</span>
              <strong>
                {trend > 0 ? '+' : ''}
                {trend.toFixed(3)}°C/min
              </strong>
              <small>
                {trend < 0
                  ? 'Temperature decreasing'
                  : trend > 0
                    ? 'Temperature increasing'
                    : 'Temperature stable'}
              </small>
            </div>

            <div className="risk-panel risk-stat">
              <Activity size={20} />
              <span>ANALYSIS WINDOW</span>
              <strong>{risk.window_minutes ?? 5} min</strong>
              <small>Recent sensor history</small>
            </div>
          </section>

          <section className="risk-panel risk-reasons">
            <div className="risk-section-heading">
              <div>
                <h3>Risk Assessment</h3>
                <p>Factors influencing the current risk score</p>
              </div>
              <ShieldCheck size={21} />
            </div>

            {risk.reasons?.length ? (
              <ul>
                {risk.reasons.map((reason, index) => (
                  <li key={`${index}-${reason}`}>
                    <AlertTriangle size={15} />
                    {reason}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No risk factors reported.</p>
            )}
          </section>

          <section className="risk-panel risk-recommendation">
            <div className="risk-section-heading">
              <div>
                <h3>Recommended Action</h3>
                <p>System-generated operational recommendation</p>
              </div>
              <ShieldAlert size={21} />
            </div>

            <strong>
              {risk.recommendation ?? 'No recommendation available.'}
            </strong>
          </section>

          <div className="risk-disclaimer">
            This is a rule-based risk score derived from recent sensor
            readings. It is not a calibrated probability of cargo damage.
          </div>

          <div className="risk-last-updated">
            <Activity size={14} />
            Automatically refreshed every 3 seconds
            {lastUpdated && (
              <span>· Updated at {lastUpdated.toLocaleTimeString()}</span>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default RiskPrediction
