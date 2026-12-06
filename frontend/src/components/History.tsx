
import { useEffect, useState } from 'react'
import { Activity, Clock3, RefreshCw, Thermometer } from 'lucide-react'
import './History.css'

const API_URL = 'http://localhost:8000'

interface Reading {
  _id: string
  device_id: string
  temperature: number
  temperature_status: string
  received_at: string
  sensor_status: string
  source: string
}

interface HistoryResponse {
  success: boolean
  count: number
  data: Reading[]
}

export default function History() {
  const [readings, setReadings] = useState<Reading[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function fetchHistory() {
    try {
      setError('')
      const response = await fetch(`${API_URL}/api/sensor/history`)

      if (!response.ok) {
        throw new Error('Unable to retrieve history')
      }

      const result: HistoryResponse = await response.json()
      setReadings(result.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'History request failed')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHistory()
  }, [])

  const safeCount = readings.filter(
    (reading) => reading.temperature_status === 'SAFE'
  ).length

  const hotCount = readings.filter(
    (reading) => reading.temperature_status === 'TOO_HOT'
  ).length

  const coldCount = readings.filter(
    (reading) => reading.temperature_status === 'TOO_COLD'
  ).length

  function formatDate(value: string) {
    const date = new Date(
      value.endsWith('Z') ? value : `${value}Z`
    )

    return date.toLocaleString()
  }

  return (
    <section className="history-page">
      <div className="history-header">
        <div>
          <h2>Temperature History</h2>
          <p>Historical sensor readings stored in MongoDB</p>
        </div>

        <button
          className="history-refresh"
          onClick={() => {
            setLoading(true)
            fetchHistory()
          }}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="history-stats">
        <div className="history-stat">
          <Activity />
          <span>Total readings</span>
          <strong>{readings.length}</strong>
        </div>

        <div className="history-stat">
          <Thermometer />
          <span>Safe readings</span>
          <strong>{safeCount}</strong>
        </div>

        <div className="history-stat">
          <Thermometer />
          <span>Too hot</span>
          <strong>{hotCount}</strong>
        </div>

        <div className="history-stat">
          <Thermometer />
          <span>Too cold</span>
          <strong>{coldCount}</strong>
        </div>
      </div>

      <div className="history-table-panel">
        <div className="history-table-heading">
          <div>
            <h3>Sensor Records</h3>
            <p>Most recent records returned by the API</p>
          </div>

          <span>{readings.length} records</span>
        </div>

        {loading ? (
          <div className="history-message">Loading sensor history...</div>
        ) : error ? (
          <div className="history-message history-error">{error}</div>
        ) : readings.length === 0 ? (
          <div className="history-message">No readings available.</div>
        ) : (
          <div className="history-table-scroll">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date and time</th>
                  <th>Device</th>
                  <th>Temperature</th>
                  <th>Status</th>
                  <th>Connection</th>
                  <th>Source</th>
                </tr>
              </thead>

              <tbody>
                {readings.map((reading) => (
                  <tr key={reading._id}>
                    <td>
                      <Clock3 size={14} />
                      {formatDate(reading.received_at)}
                    </td>

                    <td>{reading.device_id}</td>

                    <td className="history-temperature">
                      {reading.temperature.toFixed(2)} °C
                    </td>

                    <td>
                      <span
                        className={`history-status ${reading.temperature_status.toLowerCase()}`}
                      >
                        {reading.temperature_status.replace('_', ' ')}
                      </span>
                    </td>

                    <td>{reading.sensor_status}</td>
                    <td>{reading.source || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
