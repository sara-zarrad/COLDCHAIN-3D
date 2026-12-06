
import './FruitQualityAI.css'
import { useState } from 'react'
import { BrainCircuit, Loader2, Sparkles } from 'lucide-react'

const API_URL = 'http://localhost:8000'

export interface Prediction {
    success: boolean
    prediction: 'Good' | 'Bad'
    confidence: {
        Bad: number
        Good: number
    }
    model: string
}

interface FruitQualityAIProps {
    onPrediction?: (prediction: Prediction) => void
}

export default function FruitQualityAI({
    onPrediction,
}: FruitQualityAIProps) {
    const [fruit, setFruit] = useState('Orange')
    const [temperature, setTemperature] = useState('22')
    const [humidity, setHumidity] = useState('95')
    const [light, setLight] = useState('7.358649263')
    const [co2, setCo2] = useState('361')

    const [result, setResult] = useState<Prediction | null>(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    async function handlePrediction() {
        setLoading(true)
        setError('')
        setResult(null)

        try {
            const response = await fetch(`${API_URL}/api/ai/predict`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    fruit,
                    temp: Number(temperature),
                    humidity: Number(humidity),
                    light: Number(light),
                    co2: Number(co2),
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.detail || 'Prediction failed')
            }

            setResult(data)
            onPrediction?.(data)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to connect to AI service'
            )
        } finally {
            setLoading(false)
        }
    }

    const fields = [
        {
            label: 'Temperature (°C)',
            value: temperature,
            setter: setTemperature,
        },
        {
            label: 'Humidity (%)',
            value: humidity,
            setter: setHumidity,
        },
        {
            label: 'Light (Lux)',
            value: light,
            setter: setLight,
        },
        {
            label: 'CO₂ (ppm)',
            value: co2,
            setter: setCo2,
        },
    ]

    return (
        <section className="fruit-ai">
            <div className="fruit-ai-header">
                <div className="fruit-ai-icon">
                    <BrainCircuit size={23} />
                </div>

                <div>
                    <h2>Fruit Quality Intelligence</h2>
                    <p>AI-powered fruit quality classification</p>
                </div>

                <span className="fruit-ai-badge">RANDOM FOREST</span>
            </div>

            <div className="fruit-ai-form">
                <label>
                    Fruit type
                    <select
                        value={fruit}
                        onChange={(e) => setFruit(e.target.value)}
                    >
                        <option value="Orange">Orange</option>
                        <option value="Banana">Banana</option>
                        <option value="Pineapple">Pineapple</option>
                        <option value="Tomato">Tomato</option>
                    </select>
                </label>

                {fields.map((field) => (
                    <label key={field.label}>
                        {field.label}
                        <input
                            type="number"
                            step="any"
                            value={field.value}
                            onChange={(e) => field.setter(e.target.value)}
                        />
                    </label>
                ))}
            </div>

            <button
                className="fruit-ai-button"
                onClick={handlePrediction}
                disabled={loading}
            >
                {loading ? (
                    <>
                        <Loader2 size={18} className="fruit-ai-spinner" />
                        Analyzing...
                    </>
                ) : (
                    <>
                        <Sparkles size={18} />
                        Analyze Fruit Quality
                    </>
                )}
            </button>

            {error && (
                <div className="fruit-ai-error">
                    {error}
                </div>
            )}

            {result && (
                <div className={`fruit-ai-result ${result.prediction.toLowerCase()}`}>
                    <div className="fruit-ai-result-title">
                        <div>
                            <span>AI CLASSIFICATION</span>
                            <h3>
                                {result.prediction === 'Good'
                                    ? 'Good Quality'
                                    : 'Bad Quality'}
                            </h3>
                        </div>

                        <strong>
                            {result.confidence[result.prediction]}%
                        </strong>
                    </div>

                    <div className="fruit-ai-progress">
                        <div
                            className="fruit-ai-progress-fill"
                            style={{
                                width: `${result.confidence.Good}%`,
                            }}
                        />
                    </div>

                    <div className="fruit-ai-confidence">
                        <span>Good: {result.confidence.Good}%</span>
                        <span>Bad: {result.confidence.Bad}%</span>
                    </div>

                    <p>Model: {result.model}</p>
                </div>
            )}

            <p className="fruit-ai-note">
                Predictions use the five features from the fruit-quality
                dataset. They are separate from live cold-chain
                temperature alerts.
            </p>
        </section>
    )
}
