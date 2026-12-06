
import { useEffect, useState } from 'react'
import { AlertTriangle, RefreshCw, Thermometer } from 'lucide-react'
import './Alerts.css'

const API_URL = 'http://localhost:8000'

interface Reading {
  _id: string
  temperature: number
  temperature_status: string
  received_at: string
  device_id: string
  source: string
}

interface HistoryResponse {
  success: boolean
  data: Reading[]
}

export default function Alerts() {
  const [alerts, setAlerts] = useState<Reading[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function fetchAlerts() {
    try {
      setError('')
      const response = await fetch(`${API_URL}/api/sensor/history`)
      if (!response.ok) throw new Error('Unable to retrieve alerts')

      const result: HistoryResponse = await response.json()

      setAlerts(
        (result.data || []).filter(
          reading => reading.temperature_status !== 'SAFE'
        )
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Alerts request failed')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAlerts()
  }, [])

  function formatDate(value: string) {
    const date = new Date(value.endsWith('Z') ? value : `${value}Z`)
    return date.toLocaleString()
  }

  return (
    <section className="alerts-page">
      <div className="alerts-header">
        <div>
          <h2>Temperature Alerts</h2>
          <p>Detected temperature violations from sensor readings</p>
        </div>

        <button
          className="alerts-refresh"
          onClick={() => {
            setLoading(true)
            fetchAlerts()
          }}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="alerts-summary">
        <AlertTriangle size={24} />
        <div>
          <span>Detected violations</span>
          <strong>{alerts.length}</strong>
        </div>
      </div>

      <div className="alerts-list-panel">
        <h3>Recent Temperature Alerts</h3>
        <p>Readings outside the safe range of 2°C to 8°C</p>

        {loading ? (
          <div className="alerts-message">Loading alerts...</div>
        ) : error ? (
          <div className="alerts-message alerts-error">{error}</div>
        ) : alerts.length === 0 ? (
          <div className="alerts-message">No temperature violations detected.</div>
        ) : (
          <div className="alerts-list">
            {alerts.map(alert => (
              <article className="alert-item" key={alert._id}>
                <div className="alert-icon">
                  <Thermometer size={21} />
                </div>

                <div className="alert-details">
                  <strong>
                    {alert.temperature_status === 'TOO_HOT'
                      ? 'High temperature detected'
                      : 'Low temperature detected'}
                  </strong>
                  <span>{alert.device_id}</span>
                  <small>{formatDate(alert.received_at)}</small>
                </div>

                <div className="alert-value">
                  <strong>{alert.temperature.toFixed(2)}°C</strong>
                  <span>
                    {alert.temperature_status.replace('_', ' ')}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
