
import { useEffect, useState } from 'react'
import type React from 'react'

import RiskPrediction from './components/RiskPrediction'
import FruitQualityAI, {
  type Prediction,
} from './components/FruitQualityAI'
import MapView from './components/MapView'
import History from './components/History'
import Alerts from './components/Alerts'
import { subscribeGPSUpdate, type GPSUpdate } from './components/gpsSync'
import TruckScene from './components/TruckScene'

import {
  Activity,
  Bell,
  Box,
  BrainCircuit,
  ChevronDown,
  Clock3,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Truck,
  Wifi,
  WifiOff,
} from 'lucide-react'

import './App.css'

const API_URL = 'http://localhost:8000'

type TemperatureMode = 'ESP32' | 'MANUAL'

interface SensorReading {
  _id: string
  device_id: string
  temperature: number
  latitude: number | null
  longitude: number | null
  timestamp: string
  received_at: string
  sensor_status: string
  temperature_status: string
  source?: string
}

interface LatestResponse {
  success: boolean
  data: SensorReading
}

interface RiskResponse {
  success: boolean
  status: string
  mode?: TemperatureMode
  risk_level: string
  risk_score: number | null
  recommendation?: string
}

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Live Monitoring', icon: Activity },
  { label: 'Transports', icon: Truck },
  { label: 'AI Prediction', icon: BrainCircuit },
  { label: 'Risk Prediction', icon: ShieldAlert },
  { label: 'History', icon: Clock3 },
  { label: 'Alerts', icon: Bell },
]

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [riskData, setRiskData] = useState<RiskResponse | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [latestPrediction, setLatestPrediction] =
    useState<Prediction | null>(null)

  const [gpsPosition, setGpsPosition] = useState<GPSUpdate | null>(null)
  const [latest, setLatest] = useState<SensorReading | null>(null)
  const [apiError, setApiError] = useState(false)

  // Temperature source control
  const [temperatureMode, setTemperatureMode] =
    useState<TemperatureMode>('ESP32')
  const [manualTemperature, setManualTemperature] = useState('5.2')
  const [manualSubmitted, setManualSubmitted] = useState(false)
  const [modeLoading, setModeLoading] = useState(false)
  const [manualLoading, setManualLoading] = useState(false)
  const [controlMessage, setControlMessage] = useState('')
  const [controlError, setControlError] = useState(false)

  // Subscribe to simulated GPS updates
  useEffect(() => {
    return subscribeGPSUpdate((position) => {
      setGpsPosition(position)
    })
  }, [])

  // Fetch cold-chain risk prediction
  useEffect(() => {
    let mounted = true

    const fetchRisk = async () => {
      try {
        const response = await fetch(`${API_URL}/api/risk/predict`)

        if (!response.ok) {
          throw new Error('Risk API unavailable')
        }

        const data: RiskResponse = await response.json()

        if (mounted) {
          setRiskData(data)

          if (data.mode) {
            setTemperatureMode(data.mode)
          }
        }
      } catch (error) {
        console.error('Risk API error:', error)
      }
    }

    fetchRisk()

    const interval = window.setInterval(fetchRisk, 3000)

    return () => {
      mounted = false
      window.clearInterval(interval)
    }
  }, [])

  // Fetch latest reading from the currently selected source
  useEffect(() => {
    let mounted = true

    const fetchLatest = async () => {
      try {
        const response = await fetch(`${API_URL}/api/sensor/latest`)

        if (!response.ok) {
          throw new Error('Unable to retrieve sensor data')
        }

        const result: LatestResponse = await response.json()

        if (mounted && result.data) {
          setLatest(result.data)
          setApiError(false)
        }
      } catch (error) {
        console.error('Sensor API error:', error)

        if (mounted) {
          setApiError(true)
        }
      }
    }

    fetchLatest()

    const interval = window.setInterval(fetchLatest, 2000)

    return () => {
      mounted = false
      window.clearInterval(interval)
    }
  }, [])

  // Change temperature source
  const changeTemperatureMode = async (mode: TemperatureMode) => {
    setModeLoading(true)
    setControlMessage('')
    setControlError(false)

    try {
      const response = await fetch(`${API_URL}/api/sensor/mode`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mode }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Unable to change temperature mode')
      }

      setTemperatureMode(mode)
      setManualSubmitted(false)

      setControlMessage(
        mode === 'MANUAL'
          ? 'Manual temperature mode activated.'
          : 'ESP32 sensor mode activated.'
      )

      // Clear the previous message after a short delay
      window.setTimeout(() => setControlMessage(''), 4000)
    } catch (error) {
      console.error('Mode change error:', error)
      setControlError(true)
      setControlMessage(
        error instanceof Error
          ? error.message
          : 'Unable to change temperature mode.'
      )
    } finally {
      setModeLoading(false)
    }
  }

  // Send a manual temperature reading
  const sendManualTemperature = async () => {
    const temperature = Number(manualTemperature)

    if (
      manualTemperature.trim() === '' ||
      !Number.isFinite(temperature) ||
      temperature < -50 ||
      temperature > 100
    ) {
      setControlError(true)
      setControlMessage('Enter a valid temperature between -50°C and 100°C.')
      return
    }

    setManualLoading(true)
    setControlMessage('')
    setControlError(false)

    try {
      // Make sure the backend is in MANUAL mode first
      if (temperatureMode !== 'MANUAL') {
        const modeResponse = await fetch(`${API_URL}/api/sensor/mode`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ mode: 'MANUAL' }),
        })

        if (!modeResponse.ok) {
          throw new Error('Unable to activate manual mode.')
        }

        setTemperatureMode('MANUAL')
      }

      const response = await fetch(
        `${API_URL}/api/sensor/manual-readings`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ temperature }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.detail || 'Unable to save manual temperature.'
        )
      }

      setTemperatureMode('MANUAL')
      setManualSubmitted(true)
      setLatest(result.data)

      setControlMessage(
        `Manual temperature updated to ${temperature.toFixed(2)}°C.`
      )

      window.setTimeout(() => setControlMessage(''), 4000)
    } catch (error) {
      console.error('Manual temperature error:', error)
      setControlError(true)
      setControlMessage(
        error instanceof Error
          ? error.message
          : 'Unable to send manual temperature.'
      )
    } finally {
      setManualLoading(false)
    }
  }

  // Keep the manual source fresh while manual simulation is active.
  // This sends one reading every 5 seconds after the user submits a value.
  useEffect(() => {
    if (temperatureMode !== 'MANUAL' || !manualSubmitted) {
      return
    }

    const interval = window.setInterval(async () => {
      try {
        const temperature = Number(manualTemperature)

        const response = await fetch(
          `${API_URL}/api/sensor/manual-readings`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ temperature }),
          }
        )

        if (!response.ok) {
          console.error('Manual temperature refresh failed')
        }
      } catch (error) {
        console.error('Manual temperature refresh error:', error)
      }
    }, 5000)

    return () => window.clearInterval(interval)
  }, [temperatureMode, manualSubmitted, manualTemperature])

  // Calculate sensor reading age
  const readingAge = latest
    ? Date.now() -
    new Date(
      latest.received_at.endsWith('Z')
        ? latest.received_at
        : `${latest.received_at}Z`
    ).getTime()
    : Infinity

  const sensorOnline =
    !apiError &&
    latest !== null &&
    readingAge < 18000

  const temperatureStatus = latest?.temperature_status ?? 'UNKNOWN'
  const isSafe = temperatureStatus === 'SAFE'

  const hasTemperatureAlert =
    latest !== null && !isSafe

  const formattedUpdate = latest
    ? new Date(
      latest.received_at.endsWith('Z')
        ? latest.received_at
        : `${latest.received_at}Z`
    ).toLocaleTimeString()
    : 'Waiting for data'

  const sourceLabel =
    temperatureMode === 'MANUAL' ? 'Manual temperature source' : 'ESP32 sensor'

  // GPS coordinates come from the frontend simulation
  const coordinates = gpsPosition
    ? `${gpsPosition.latitude.toFixed(5)}, ${gpsPosition.longitude.toFixed(5)}`
    : 'Waiting for GPS simulation'

  const gpsProgress = gpsPosition
    ? `${Math.round(gpsPosition.progress * 100)}%`
    : '0%'

  return (
    <div className="app-shell">
      {/* SIDEBAR */}
      <aside
        className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''} ${sidebarCollapsed ? 'sidebar-collapsed' : ''
          }`}
      >
        <div className="brand">
          <div className="brand-icon">
            <img
              src="/COLDCHAInwhite.png"
              alt="COLDCHAIN-3D Logo"
            />
          </div>
        </div>
        <div className="nav-caption">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              title={sidebarCollapsed ? label : undefined}
              className={`nav-item ${activePage === label ? 'active' : ''}`}
              onClick={() => {
                setActivePage(label)
                setSidebarOpen(false)
              }}
            >
              <Icon size={19} />

              <span>{label}</span>

              {label === 'Alerts' && hasTemperatureAlert && (
                <span className="nav-dot" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <div className="connection-icon">
              {sensorOnline ? (
                <Wifi size={18} />
              ) : (
                <WifiOff size={18} />
              )}
            </div>

            <div>
              <strong>
                {sensorOnline
                  ? temperatureMode === 'MANUAL'
                    ? 'Manual source active'
                    : 'Device online'
                  : 'Device offline'}
              </strong>

              <small>
                {sensorOnline
                  ? sourceLabel
                  : 'Waiting for fresh readings'}
              </small>
            </div>
          </div>

          <button className="nav-item">
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="sidebar-footer">
            COLDCHAIN 3D · VERSION 1.0
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header className="topbar">
          <button
            className="sidebar-toggle"
            aria-label="Toggle sidebar"
            title="Open or close sidebar"
            onClick={() => {
              if (window.innerWidth <= 700) {
                setSidebarOpen(!sidebarOpen)
              } else {
                setSidebarCollapsed(!sidebarCollapsed)
              }
            }}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen size={21} />
            ) : (
              <PanelLeftClose size={21} />
            )}
          </button>

          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="system-status">
              <span />
              SYSTEM {sensorOnline ? 'CONNECTED' : 'INITIALIZED'}
            </div>

            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
            </button>

            <div className="profile">
              <div className="profile-avatar">CC</div>

              <div>
                <strong>Administrator</strong>
                <small>Control Center</small>
              </div>

              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                INTELLIGENT COLD CHAIN PLATFORM
              </div>

              <h1>{activePage}</h1>

              <p>
                Monitor your refrigerated logistics operations in real time.
              </p>
            </div>

            <div className="date-chip">
              <Clock3 size={16} />
              Live operations
            </div>
          </section>

          {/* DASHBOARD */}
          {activePage === 'Dashboard' && (
            <>
              <section className="metrics-grid">
                <Metric
                  icon={<Thermometer />}
                  label="CURRENT TEMPERATURE"
                  value={latest ? latest.temperature.toFixed(2) : '—'}
                  unit="°C"
                  detail={
                    latest
                      ? `${temperatureStatus.replace('_', ' ')} · Range 2–8°C`
                      : 'Awaiting sensor data'
                  }
                />

                <Metric
                  icon={<Truck />}
                  label="ACTIVE TRANSPORTS"
                  value={sensorOnline ? '1' : '0'}
                  unit=""
                  detail={
                    sensorOnline
                      ? temperatureMode === 'MANUAL'
                        ? 'Manual test source active'
                        : 'ESP32 transport connected'
                      : 'No active transport'
                  }
                />

                <Metric
                  icon={<BrainCircuit />}
                  label="FRUIT QUALITY AI"
                  value={
                    latestPrediction
                      ? latestPrediction.prediction
                      : '—'
                  }
                  unit=""
                  detail={
                    latestPrediction
                      ? `${latestPrediction.confidence[latestPrediction.prediction]}% confidence · ${latestPrediction.model}`
                      : 'Waiting for AI prediction'
                  }
                />

                <Metric
                  icon={<ShieldCheck />}
                  label="SENSOR STATUS"
                  value={sensorOnline ? 'Online' : 'Offline'}
                  unit=""
                  detail={
                    sensorOnline
                      ? sourceLabel
                      : apiError
                        ? 'API connection error'
                        : 'Waiting for fresh readings'
                  }
                />

                <Metric
                  icon={<ShieldAlert />}
                  label="COLD-CHAIN RISK"
                  value={
                    riskData?.risk_score !== null &&
                      riskData?.risk_score !== undefined
                      ? `${riskData.risk_score}/100`
                      : '—'
                  }
                  unit=""
                  detail={
                    riskData
                      ? `${riskData.risk_level} · ${riskData.status}`
                      : 'Waiting for risk analysis'
                  }
                />
              </section>

              {/* OPERATIONS */}
              <section className="operations-grid">
                <div className="panel map-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>3D Fleet Preview</h3>
                      <p>
                        Interactive refrigerated vehicle digital twin
                      </p>
                    </div>

                    <span className="live-tag">
                      <span /> 3D VIEW
                    </span>
                  </div>

                  <TruckScene
                    temperature={latest?.temperature ?? null}
                    riskLevel={riskData?.risk_level ?? 'UNKNOWN'}
                    riskScore={riskData?.risk_score ?? null}
                  />
                  <MapView />

                  <div className="map-footer">
                    <div>
                      <small>VEHICLE</small>
                      <strong>
                        <Truck size={16} />
                        {sensorOnline
                          ? latest?.device_id
                          : 'No vehicle connected'}
                      </strong>
                    </div>

                    <div>
                      <small>GPS COORDINATES</small>
                      <strong>{coordinates}</strong>
                    </div>

                    <div>
                      <small>LAST UPDATE</small>
                      <strong>{formattedUpdate}</strong>
                    </div>
                  </div>
                </div>

                <div className="panel temperature-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Temperature Monitoring</h3>
                      <p>
                        Latest {temperatureMode === 'MANUAL' ? 'manual' : 'ESP32'} temperature measurement
                      </p>
                    </div>

                    <div className="sensor-icon">
                      <Thermometer size={19} />
                    </div>
                  </div>

                  <div className="temperature-empty">
                    <Activity size={30} />

                    {latest ? (
                      <>
                        <strong>
                          {latest.temperature.toFixed(2)} °C
                        </strong>

                        <span>
                          {temperatureStatus === 'SAFE'
                            ? 'Temperature within the safe range'
                            : temperatureStatus === 'TOO_HOT'
                              ? 'Warning: Temperature too high!'
                              : 'Warning: Temperature too low!'}
                        </span>
                      </>
                    ) : (
                      <>
                        <strong>
                          {apiError
                            ? 'API connection unavailable'
                            : 'No readings available'}
                        </strong>

                        <span>
                          Waiting for sensor measurements from FastAPI.
                        </span>
                      </>
                    )}
                  </div>

                  <div className="temperature-range">
                    <div>
                      <span className="range-dot safe" />
                      Safe range
                    </div>

                    <strong>2°C – 8°C</strong>
                  </div>
                </div>
              </section>

              {/* BOTTOM DASHBOARD */}
              <section className="bottom-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>3D Fleet Overview</h3>
                      <p>Refrigerated vehicle digital twin</p>
                    </div>

                    <Box size={19} className="muted-icon" />
                  </div>

                  <div className="truck-placeholder">
                    <div className="truck-graphic">
                      <Truck size={43} />
                    </div>

                    <strong>3D vehicle environment</strong>

                    <span>
                      The interactive truck preview is displayed above.
                    </span>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Recent Alerts</h3>
                      <p>Temperature and system notifications</p>
                    </div>

                    <Bell size={19} className="muted-icon" />
                  </div>

                  <div className="alerts-empty">
                    {hasTemperatureAlert ? (
                      <>
                        <Thermometer size={25} />

                        <strong>
                          {temperatureStatus.replace('_', ' ')}
                        </strong>

                        <span>
                          Current temperature: {latest?.temperature}°C
                        </span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={25} />

                        <strong>No active temperature alerts</strong>

                        <span>
                          {latest
                            ? 'The latest temperature is within the safe range.'
                            : 'Waiting for sensor readings.'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </section>

              <footer className="page-footer">
                <span>COLDCHAIN 3D © 2026</span>

                <span>
                  <Wifi size={14} />
                  {sensorOnline
                    ? 'Live temperature monitoring active'
                    : 'Waiting for sensor connection'}
                </span>
              </footer>
            </>
          )}

          {/* FRUIT QUALITY AI */}
          {activePage === 'AI Prediction' && (
            <FruitQualityAI
              onPrediction={(prediction) =>
                setLatestPrediction(prediction)
              }
            />
          )}

          {/* COLD-CHAIN RISK PREDICTION */}
          {activePage === 'Risk Prediction' && (
            <RiskPrediction />
          )}

          {/* HISTORY */}
          {activePage === 'History' && <History />}

          {/* ALERTS */}
          {activePage === 'Alerts' && <Alerts />}

          {/* LIVE MONITORING */}
          {activePage === 'Live Monitoring' && (
            <>
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Temperature Source Control</h3>
                    <p>
                      Select the source used for live monitoring and risk prediction.
                    </p>
                  </div>

                  <Thermometer size={20} />
                </div>

                <div className="temperature-mode-control">
                  <button
                    className={`mode-button ${temperatureMode === 'ESP32' ? 'mode-active' : ''}`}
                    onClick={() => changeTemperatureMode('ESP32')}
                    disabled={modeLoading || temperatureMode === 'ESP32'}
                  >
                    <Wifi size={18} />
                    ESP32 Sensor
                    {temperatureMode === 'ESP32' && (
                      <span className="mode-selected">ACTIVE</span>
                    )}
                  </button>

                  <button
                    className={`mode-button ${temperatureMode === 'MANUAL' ? 'mode-active' : ''}`}
                    onClick={() => changeTemperatureMode('MANUAL')}
                    disabled={modeLoading || temperatureMode === 'MANUAL'}
                  >
                    <Thermometer size={18} />
                    Manual Control
                    {temperatureMode === 'MANUAL' && (
                      <span className="mode-selected">ACTIVE</span>
                    )}
                  </button>
                </div>

                <div className="temperature-mode-info">
                  Current source:
                  <strong>
                    {temperatureMode === 'MANUAL'
                      ? ' MANUAL TEMPERATURE'
                      : ' ESP32 DS18B20 SENSOR'}
                  </strong>
                </div>

                {temperatureMode === 'MANUAL' && (
                  <div className="manual-temperature-control">
                    <div className="manual-control-heading">
                      <h3>Manual Temperature Input</h3>
                      <p>
                        Enter a test temperature to simulate cold-chain conditions.
                      </p>
                    </div>

                    <div className="manual-input-row">
                      <div className="manual-input-wrapper">
                        <label htmlFor="manual-temperature">
                          TEMPERATURE (°C)
                        </label>

                        <input
                          id="manual-temperature"
                          type="number"
                          step="0.1"
                          min="-50"
                          max="100"
                          value={manualTemperature}
                          onChange={(event) =>
                            setManualTemperature(event.target.value)
                          }
                          placeholder="Enter temperature"
                        />
                      </div>

                      <button
                        className="manual-submit-button"
                        onClick={sendManualTemperature}
                        disabled={manualLoading || modeLoading}
                      >
                        {manualLoading
                          ? 'Sending...'
                          : 'Apply Temperature'}
                      </button>
                    </div>

                    <p className="manual-help">
                      Example: 5.2°C is safe, 16°C is too hot, and 0°C is too cold.
                    </p>

                    {manualSubmitted && (
                      <p className="manual-active-message">
                        <span />
                        Manual temperature simulation is running.
                      </p>
                    )}
                  </div>
                )}

                {controlMessage && (
                  <div
                    className={`control-message ${controlError ? 'control-error' : 'control-success'}`}
                  >
                    {controlMessage}
                  </div>
                )}
              </div>

              <div className="panel live-reading-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Live Temperature Monitoring</h3>
                    <p>
                      Real-time readings from the selected temperature source.
                    </p>
                  </div>

                  {sensorOnline ? (
                    <Wifi size={20} />
                  ) : (
                    <WifiOff size={20} />
                  )}
                </div>

                <div className="temperature-empty">
                  <Thermometer size={30} />

                  <strong>
                    {latest
                      ? `${latest.temperature.toFixed(2)} °C`
                      : '—'}
                  </strong>

                  <span>
                    {latest
                      ? `${temperatureStatus.replace('_', ' ')} · Safe range 2–8°C`
                      : 'Waiting for temperature readings'}
                  </span>

                  <span>
                    {sensorOnline
                      ? temperatureMode === 'MANUAL'
                        ? 'Manual temperature source active'
                        : 'ESP32 sensor connected'
                      : 'Waiting for fresh readings'}
                  </span>

                  <span>
                    Last update: {formattedUpdate}
                  </span>
                </div>

                <div className="temperature-range">
                  <div>
                    <span className="range-dot safe" />
                    Safe temperature range
                  </div>

                  <strong>2°C – 8°C</strong>
                </div>
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Cold-Chain Risk Overview</h3>
                    <p>
                      Risk calculation based on the currently selected source.
                    </p>
                  </div>

                  <ShieldAlert size={20} />
                </div>

                <div className="temperature-empty">
                  <ShieldAlert size={30} />

                  <strong>
                    {riskData?.risk_score !== null &&
                      riskData?.risk_score !== undefined
                      ? `${riskData.risk_score}/100`
                      : '—'}
                  </strong>

                  <span>
                    {riskData
                      ? `${riskData.risk_level} · ${riskData.status}`
                      : 'Waiting for risk analysis'}
                  </span>

                  <span>
                    Mode: {riskData?.mode ?? temperatureMode}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* TRANSPORTS */}
          {activePage === 'Transports' && (
            <>
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Transport Management</h3>
                    <p>Refrigerated vehicle and GPS tracking</p>
                  </div>

                  <Truck size={20} />
                </div>

                <div className="temperature-empty">
                  <Truck size={30} />

                  <strong>
                    {sensorOnline
                      ? latest?.device_id
                      : 'Waiting for temperature readings'}
                  </strong>

                  <span>
                    {sensorOnline
                      ? sourceLabel
                      : 'No recent temperature reading'}
                  </span>

                  <span>
                    GPS: {gpsPosition
                      ? 'Simulation active'
                      : 'Initializing simulation'}
                  </span>
                </div>

                <div className="map-footer">
                  <div>
                    <small>GPS COORDINATES</small>
                    <strong>{coordinates}</strong>
                  </div>

                  <div>
                    <small>ROUTE PROGRESS</small>
                    <strong>{gpsProgress}</strong>
                  </div>

                  <div>
                    <small>TEMPERATURE</small>
                    <strong>
                      {latest
                        ? `${latest.temperature.toFixed(2)} °C`
                        : '—'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="panel map-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Live GPS Tracking</h3>
                    <p>
                      Simulated refrigerated vehicle route in Tunis
                    </p>
                  </div>

                  <span className="live-tag">
                    <span /> GPS TRACKING
                  </span>
                </div>

                <MapView />
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

// DASHBOARD METRIC COMPONENT
function Metric({
  icon,
  label,
  value,
  unit,
  detail,
}: {
  icon: React.ReactNode
  label: string
  value: string
  unit: string
  detail: string
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>

        <div className="metric-icon">
          {icon}
        </div>
      </div>

      <div className="metric-value">
        {value}
        <small>{unit}</small>
      </div>

      <div className="metric-detail">
        <span />
        {detail}
      </div>
    </div>
  )
}

export default App
